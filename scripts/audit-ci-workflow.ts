#!/usr/bin/env node
/**
 * Tier 1 CI workflow integrity guard.
 *
 *   node scripts/audit-ci-workflow.ts [--file .github/workflows/ci.yml] [--package package.json]
 *
 * Parses the single reviewed workflow with a deliberately small, line-oriented
 * reader instead of adding a YAML dependency. It asserts the security and
 * reproducibility properties this repository actually relies on; it is not a
 * general workflow linter. Rules are exported for `npm test` fixtures.
 */
import { readFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export interface WorkflowViolation {
  rule: string;
  line: number;
  detail: string;
}

interface PackageManifest {
  engines?: { node?: string };
  packageManager?: string;
}

function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

function isContent(line: string): boolean {
  return line.trim() !== "" && !line.trimStart().startsWith("#");
}

/** Read a workflow with the checks that keep CI reviewed, pinned and read-only. */
export function evaluateWorkflow(workflow: string, manifest: PackageManifest): WorkflowViolation[] {
  const violations: WorkflowViolation[] = [];
  const lines = workflow.split(/\r?\n/u);
  const report = (rule: string, index: number, detail: string) => violations.push({ rule, line: index + 1, detail });

  if (/\bpull_request_target\b/u.test(workflow)) {
    const index = lines.findIndex((line) => /\bpull_request_target\b/u.test(line));
    report("CI-EVENT-TRIGGER", index, "pull_request_target grants write-capable context to untrusted code");
  }

  // Every action must be pinned to a full 40-hex commit SHA.
  lines.forEach((line, index) => {
    const match = /^\s*(?:-\s+)?uses:\s*([^\s#]+)/u.exec(line);
    if (!match) return;
    const value = match[1].replace(/^['"]|['"]$/gu, "");
    if (!/@[0-9a-f]{40}$/u.test(value)) report("CI-ACTION-PIN", index, `${value} is not pinned to a 40-character commit SHA`);
  });

  // Top-level token permissions: contents: read only. No nested elevation.
  const permissionsIndex = lines.findIndex((line) => /^permissions:\s*(?:#.*)?$/u.test(line));
  if (permissionsIndex === -1) report("CI-TOKEN-PERMISSIONS", 0, "no top-level permissions block");
  else {
    for (let index = permissionsIndex + 1; index < lines.length; index += 1) {
      const line = lines[index];
      if (!isContent(line)) continue;
      if (indentOf(line) === 0) break;
      const entry = /^\s*([\w-]+):\s*([\w-]+)/u.exec(line);
      if (!entry) report("CI-TOKEN-PERMISSIONS", index, "unparseable permissions entry");
      else if (entry[1] !== "contents" || entry[2] !== "read") report("CI-TOKEN-PERMISSIONS", index, `${entry[1]}: ${entry[2]} is broader than contents: read`);
    }
  }
  lines.forEach((line, index) => {
    if (/^\s{2,}permissions:/u.test(line)) report("CI-TOKEN-PERMISSIONS", index, "job-level permissions require explicit review");
  });

  // Run blocks must not interpolate untrusted context or fail open.
  lines.forEach((line, index) => {
    const start = /^(\s*)(?:-\s+)?run:\s*(.*)$/u.exec(line);
    if (!start) return;
    const baseIndent = start[1].length;
    const inline = start[2].trim();
    const body: string[] = [];
    if (inline && !/^[|>][+-]?$/u.test(inline)) body.push(inline);
    else {
      for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
        const candidate = lines[cursor];
        if (!isContent(candidate)) continue;
        if (indentOf(candidate) <= baseIndent) break;
        body.push(candidate);
      }
    }
    const code = body.join("\n");
    if (code.includes("${{")) report("CI-RUN-INTERPOLATION", index, "workflow expression inside a run block");
    if (/\|\|\s*true\b/u.test(code) || /\bset\s+\+e\b/u.test(code)) report("CI-RUN-FAIL-OPEN", index, "run block can swallow a failure");
  });

  lines.forEach((line, index) => {
    if (/continue-on-error:\s*true/u.test(line)) report("CI-RUN-FAIL-OPEN", index, "continue-on-error: true");
  });

  // Jobs need an explicit timeout.
  const jobsIndex = lines.findIndex((line) => /^jobs:\s*$/u.test(line));
  if (jobsIndex === -1) report("CI-JOBS", 0, "no jobs block");
  else {
    const jobs: Array<{ name: string; start: number; end: number }> = [];
    for (let index = jobsIndex + 1; index < lines.length; index += 1) {
      if (isContent(lines[index]) && indentOf(lines[index]) === 0) break;
      const job = /^ {2}([A-Za-z0-9_-]+):\s*(?:#.*)?$/u.exec(lines[index]);
      if (job) jobs.push({ name: job[1], start: index, end: lines.length });
    }
    jobs.forEach((job, position) => { if (position + 1 < jobs.length) job.end = jobs[position + 1].start; });
    for (const job of jobs) {
      const block = lines.slice(job.start, job.end);
      if (!block.some((line) => /timeout-minutes:\s*\d+/u.test(line))) report("CI-JOB-TIMEOUT", job.start, `job ${job.name} has no timeout-minutes`);
    }
    if (jobs.length === 0) report("CI-JOBS", jobsIndex, "no job definitions");
  }

  // Runtime pins must be exact and must agree with the reviewed manifest.
  const nodePin = /node-version:\s*['"]?(\d+\.\d+\.\d+)/u.exec(workflow)?.[1];
  if (!nodePin) report("CI-NODE-PIN", 0, "no exact node-version pin");
  else {
    const guard = new RegExp(`test "\\$\\(node --version\\)" = 'v${nodePin.replaceAll(".", "\\.")}'`, "u");
    if (!guard.test(workflow)) report("CI-NODE-PIN", 0, `no runtime equality guard for v${nodePin}`);
    const range = manifest.engines?.node ?? "";
    const lower = /(?:>=|\^)\s*(\d+)/u.exec(range)?.[1];
    const upper = /<\s*(\d+)/u.exec(range)?.[1];
    const major = nodePin.split(".")[0];
    if (!lower || !upper || major !== lower || Number(major) + 1 !== Number(upper)) {
      report("CI-NODE-PIN", 0, `pinned ${nodePin} cannot be verified against engines.node "${range}"`);
    }
  }

  const packageManager = manifest.packageManager ?? "";
  const npmPin = /npm@(\d+\.\d+\.\d+)/u.exec(packageManager)?.[1];
  if (!npmPin) report("CI-NPM-PIN", 0, "packageManager must pin an exact npm version");
  else {
    const guard = new RegExp(`test "\\$\\(npm --version\\)" = '${npmPin.replaceAll(".", "\\.")}'`, "u");
    if (!guard.test(workflow)) report("CI-NPM-PIN", 0, `no runtime equality guard for npm ${npmPin}`);
  }

  if (/actions\/checkout@/u.test(workflow) && !/persist-credentials:\s*false/u.test(workflow)) {
    report("CI-CHECKOUT-CREDENTIALS", 0, "checkout must not persist credentials");
  }

  // The QA registry, reference hashes and standalone hosted-inquiry checks must be guarded in the pipeline.
  for (const [command, label] of [
    ["npm run qa:validate", "qa:validate"],
    ["npm run verify:reference", "verify:reference"],
    ["node --test tests/standalone/inquiry-hosted.test.mjs", "standalone hosted-inquiry tests"],
    ["node scripts/check-standalone-ci-failures.mjs", "standalone failure-propagation check"],
  ] as const) {
    const single = new RegExp(`^\\s+(?:-\\s+)?(?:run:\\s+)?${command.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}\\s*$`, "mu");
    if (!single.test(workflow)) report("CI-REQUIRED-GUARD", 0, `workflow has no ${label} step`);
  }

  return violations;
}

function main(): number {
  const argv = process.argv.slice(2);
  let workflowPath = join(ROOT, ".github", "workflows", "ci.yml");
  let manifestPath = join(ROOT, "package.json");
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--file") workflowPath = resolve(argv[++index] ?? "");
    else if (argv[index] === "--package") manifestPath = resolve(argv[++index] ?? "");
    else { console.error(`Unknown argument: ${argv[index]}`); return 2; }
  }
  const violations = evaluateWorkflow(
    readFileSync(workflowPath, "utf8"),
    JSON.parse(readFileSync(manifestPath, "utf8")) as PackageManifest,
  );
  for (const violation of violations) console.log(`FAIL ${violation.rule} ${workflowPath}:${violation.line} — ${violation.detail}`);
  if (violations.length === 0) { console.log(`PASS ci-workflow: ${workflowPath} satisfies every reviewed rule`); return 0; }
  console.log(`FAIL ci-workflow: ${violations.length} violation(s)`);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(); }
  catch (error: unknown) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 2; }
}
