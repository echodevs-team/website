#!/usr/bin/env node
/**
 * Tier 1 secrets-hygiene guard.
 *
 *   node scripts/audit-secrets.ts [--root .] [--build .next] [--env .local/dev-pg/app.env]
 *
 * Scans the tracked working tree (`git ls-files`) and, when a production build
 * is present, its client output, for material that must never be committed or
 * shipped: private keys, credentialed database URLs, provider tokens, key files
 * and tracked environment files. It also fails if a value from the local
 * environment file reappears inside the build output.
 *
 * Findings name the rule, file and line only. Matched text is never printed,
 * logged or stored, so a true positive cannot leak the secret it reports.
 * The pure helpers are exported for `npm test` fixtures; the CLI only reads.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(resolve(fileURLToPath(import.meta.url), "..", ".."));

export interface SecretFinding {
  rule: string;
  path: string;
  line: number;
  detail: string;
}

/** Text file size ceiling; anything larger is not a plausible hand-written secret carrier. */
const MAX_SCAN_BYTES = 2 * 1024 * 1024;
const BINARY_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".ico", ".svgz",
  ".zip", ".gz", ".tgz", ".bz2", ".xz", ".7z", ".tar",
  ".woff", ".woff2", ".ttf", ".otf", ".eot",
  ".pdf", ".mp4", ".webm", ".mp3", ".wasm", ".db", ".sqlite",
]);

/** Environment names that screen on a key name never hold a secret. */
const NON_SECRET_KEY = /(?:^|_)(?:ENABLED|DISABLED|TIMEOUT|PORT|HOST|HOSTNAME|DATABASE|DB|USER|USERNAME|NAME|DIR|PATH|URL|URI|ORIGIN|MODE|LEVEL|REGION|LOCALE|LANG|SCHEMA|VERSION|SIZE|LIMIT|INTERVAL|HOURS|MINUTES|SECONDS|TTL|COUNT|LOG)$/iu;
const CREDENTIALED_URL = /:\/\/[^/\s]+:[^@\s]+@/u;
const HIGH_ENTROPY = /^[A-Za-z0-9_+/=-]{16,}$/u;

// Assembled from fragments so the guard's own tracked source does not contain
// the header it searches for; otherwise a repository-wide scan fails on itself.
const PRIVATE_KEY_HEADER = ["-----BEGIN ", "(?:[A-Z]+ )?PRIVATE KEY-----"].join("");
const OPENSSH_PRIVATE_KEY_HEADER = ["-----BEGIN ", "OPENSSH PRIVATE KEY-----"].join("");

const TEXT_RULES: Array<{ rule: string; detail: string; pattern: RegExp }> = [
  {
    rule: "SECRET-PRIVATE-KEY",
    detail: "private key material",
    pattern: new RegExp(PRIVATE_KEY_HEADER, "u"),
  },
  {
    rule: "SECRET-PRIVATE-KEY",
    detail: "private key material",
    pattern: new RegExp(OPENSSH_PRIVATE_KEY_HEADER, "u"),
  },
  {
    rule: "SECRET-DATABASE-CREDENTIALS",
    detail: "database URL with an embedded password",
    // The password must look like URL-safe credential material: prose and
    // typographic placeholders such as `postgres://…:…@` are not findings.
    pattern: /postgres(?:ql)?:\/\/[A-Za-z0-9._~%-]+:[A-Za-z0-9._~%!$&'()*+,;=-]{4,}@(?!localhost\b|127\.0\.0\.1\b|\[::1\]\b)/u,
  },
  {
    rule: "SECRET-PROVIDER-TOKEN",
    detail: "provider token with a known prefix",
    pattern: /\b(?:sk-[A-Za-z0-9]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|glpat-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|npm_[A-Za-z0-9]{30,})\b/u,
  },
  {
    rule: "SECRET-PROVIDER-TOKEN",
    detail: "Stripe-style live key",
    pattern: /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/u,
  },
  {
    rule: "SECRET-AUTH-HEADER",
    detail: "inline bearer/basic credential",
    pattern: /\bAuthorization\s*[:=]\s*["']?(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{20,}/iu,
  },
];

const KEY_FILE_PATTERN = /(?:^id_(?:rsa|dsa|ecdsa|ed25519)|\.(?:pem|key|p12|pfx|jks|keystore|asc|gpg))$/iu;
const ENV_FILE_PATTERN = /(?:^|\/)\.env(?:\.|$)/u;

export function isBinaryPath(path: string): boolean {
  return BINARY_EXTENSIONS.has(extname(path).toLowerCase());
}

function isProbablyBinary(buffer: Buffer): boolean {
  const window = buffer.subarray(0, 8_000);
  return window.includes(0);
}

/** Commit-time rules: file names that must never be tracked. */
export function evaluateTrackedPath(path: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  const name = basename(path);
  if (KEY_FILE_PATTERN.test(name)) {
    findings.push({ rule: "SECRET-KEY-FILE", path, line: 0, detail: "private key or keystore file is tracked" });
  }
  if (ENV_FILE_PATTERN.test(path) && name !== ".env.example") {
    findings.push({ rule: "SECRET-TRACKED-ENV", path, line: 0, detail: "environment file is tracked; keep only .env.example" });
  }
  return findings;
}

/** Content rules over one already-decoded text file. */
export function evaluateText(path: string, text: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  const lines = text.split(/\r?\n/u);
  for (const [index, line] of lines.entries()) {
    for (const rule of TEXT_RULES) {
      if (rule.pattern.test(line)) {
        // One finding per rule per line keeps the report stable and quiet.
        findings.push({ rule: rule.rule, path, line: index + 1, detail: rule.detail });
        break;
      }
    }
  }
  return findings;
}

/** Values from a local environment file that are long enough to be secret material. */
export function extractSecretValues(text: string): string[] {
  const values: string[] = [];
  for (const raw of text.split(/\r?\n/u)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/u.exec(line);
    if (!match) continue;
    const [, key, rawValue] = match;
    const value = rawValue.replace(/^(['"])(.*)\1$/u, "$2").trim();
    if (value.length < 12) continue;
    if (/^(?:true|false|null|undefined|\d+|https?:\/\/[^\s@]*)$/iu.test(value)) continue;
    const sensitive = CREDENTIALED_URL.test(value) || HIGH_ENTROPY.test(value);
    if (NON_SECRET_KEY.test(key) && !sensitive) continue;
    values.push(value);
  }
  return values;
}

/** Any occurrence of a local environment value in build output is a leak. */
export function findLeakedValues(path: string, text: string, values: readonly string[]): SecretFinding[] {
  const findings: SecretFinding[] = [];
  for (const [index, line] of text.split(/\r?\n/u).entries()) {
    if (values.some((value) => line.includes(value))) {
      findings.push({ rule: "SECRET-BUILD-LEAK", path, line: index + 1, detail: "local environment value present in build output" });
    }
  }
  return findings;
}

function readText(path: string): string | null {
  try {
    if (statSync(path).size > MAX_SCAN_BYTES) return null;
    const buffer = readFileSync(path);
    return isProbablyBinary(buffer) ? null : buffer.toString("utf8");
  } catch {
    return null;
  }
}

function walk(directory: string, extensions: ReadonlySet<string>): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "cache") continue;
      files.push(...walk(path, extensions));
    } else if (extensions.has(extname(entry.name))) files.push(path);
  }
  return files;
}

function trackedFiles(root: string): string[] {
  const output = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return output.split("\0").filter(Boolean);
}

export interface ScanOptions {
  root: string;
  buildDirectory?: string;
  envFile?: string;
  files?: readonly string[];
}

export function scanRepository(options: ScanOptions): { findings: SecretFinding[]; scanned: number; buildScanned: number } {
  const files = options.files ?? trackedFiles(options.root);
  const findings: SecretFinding[] = [];
  let scanned = 0;
  for (const relative of files) {
    findings.push(...evaluateTrackedPath(relative));
    if (isBinaryPath(relative)) continue;
    const text = readText(join(options.root, relative));
    if (text === null) continue;
    scanned += 1;
    findings.push(...evaluateText(relative, text));
  }

  let buildScanned = 0;
  const buildDirectory = options.buildDirectory;
  if (buildDirectory && existsSync(buildDirectory)) {
    const envValues = options.envFile && existsSync(options.envFile)
      ? extractSecretValues(readFileSync(options.envFile, "utf8"))
      : [];
    for (const absolute of walk(buildDirectory, new Set([".js", ".mjs", ".css", ".json", ".txt", ".map", ".html"]))) {
      const text = readText(absolute);
      if (text === null) continue;
      buildScanned += 1;
      const relative = join(basename(buildDirectory), absolute.slice(buildDirectory.length + 1));
      findings.push(...evaluateText(relative, text));
      if (envValues.length > 0) findings.push(...findLeakedValues(relative, text, envValues));
    }
  }
  return { findings, scanned, buildScanned };
}

function main(): number {
  const argv = process.argv.slice(2);
  const options: ScanOptions = { root: ROOT };
  let build = join(ROOT, ".next", "static");
  let env = join(ROOT, ".local", "dev-pg", "app.env");
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--root") options.root = resolve(argv[++index] ?? "");
    else if (argv[index] === "--build") build = resolve(argv[++index] ?? "");
    else if (argv[index] === "--env") env = resolve(argv[++index] ?? "");
    else if (argv[index] === "--no-build") build = "";
    else {
      console.error(`Unknown argument: ${argv[index]}`);
      return 2;
    }
  }
  options.buildDirectory = build;
  options.envFile = env;

  const { findings, scanned, buildScanned } = scanRepository(options);
  for (const finding of findings) {
    const location = finding.line > 0 ? `${finding.path}:${finding.line}` : finding.path;
    console.log(`FAIL ${finding.rule} ${location} — ${finding.detail}`);
  }
  const buildNote = buildScanned > 0 ? `${buildScanned} build output files` : "no build output (skipped)";
  if (findings.length === 0) {
    console.log(`PASS secrets: ${scanned} tracked text files and ${buildNote} clean`);
    return 0;
  }
  console.log(`FAIL secrets: ${findings.length} violation(s) across ${scanned} tracked text files and ${buildNote}`);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main();
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
