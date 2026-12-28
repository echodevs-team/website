#!/usr/bin/env node
/**
 * Tier 1 release-guard harnesses over the 18 localized base documents
 * (published work details are dynamic and owner-managed, not fixed routes).
 *
 *   node scripts/audit-documents.ts --check=a11y
 *   node scripts/audit-documents.ts --check=analytics
 *   node scripts/audit-documents.ts --check=perf
 *   node scripts/audit-documents.ts --check=all --json
 *
 * Starts its own production build on a random loopback port, fetches every
 * localized document, runs the requested checks and always stops the child
 * server. It never targets a remote origin and never installs a browser.
 * The pure check functions are exported so `npm test` can exercise the rules
 * against fixtures without a server.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { JSDOM } from "jsdom";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROUTES = [
  "", "/services", "/work", "/about", "/contact", "/privacy",
] as const;
const LOCALES = ["fa", "en", "ar"] as const;
type Locale = (typeof LOCALES)[number];

export interface Violation {
  rule: string;
  path: string;
  detail: string;
}

/**
 * Recommended guard ceilings — PROPOSED, not an approved performance contract.
 *
 * Remeasured 2026-12-26 on the current production build (baseline d3747c7):
 * worst-case per-document gzip payload is 214,339 B client JS on the 15
 * documents /fa, /en, /ar × /, /services, /about, /contact and /privacy; CSS
 * is 17,868 B on all 27 documents measured before dynamic owner-managed work
 * details; the six self-hosted WOFF2 faces total 113,452 B. Work list/detail
 * documents were 177,330 B client JS. Re-measure after the next build.
 *
 * Headroom over that measurement:
 *   client JS   245,760 B = +14.66% (+31,421 B)
 *   client CSS   20,480 B = +14.62% (+2,612 B) — tighter than F2a's proposed
 *                32,768 B, which left +83.39%, not the "15–30 %" its comment said
 *   fonts       147,456 B = +29.97% (+34,004 B) — room for one reviewed face
 *
 * None of these is approved. The owner must confirm or replace them and
 * `PERF-BUNDLE-BUDGET` stays unregistered until then; see
 * docs/QA-PERF-BUDGET-PROPOSAL.md.
 */
export const PROPOSED_BUDGETS = {
  clientJsBytes: 245_760,
  clientCssBytes: 20_480,
  fontBytes: 147_456,
} as const;

const ANALYTICS_MARKERS = [
  "googletagmanager", "google-analytics", "gtag(", "ga(\"", "datalayer",
  "plausible.io", "umami.is", "matomo", "posthog", "hotjar", "clarity.ms",
  "connect.facebook.net", "fbevents", "segment.com", "segment.io",
  "mixpanel", "amplitude", "cloudflareinsights", "sendbeacon(",
] as const;

const EXTERNAL_ASSET_SELECTOR = "script[src],link[href],img[src],iframe[src],source[src],video[src],audio[src]";

function isExternal(url: string): boolean {
  return /^(?:https?:)?\/\//iu.test(url.trim());
}

function textOf(element: Element | null): string {
  return element?.textContent?.trim() ?? "";
}

/** Resolve an accessible name using only server-rendered markup. */
export function accessibleName(element: Element, document: Document): string {
  const ariaLabel = element.getAttribute("aria-label")?.trim();
  if (ariaLabel) return ariaLabel;
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    const text = labelledBy.split(/\s+/u)
      .map((id) => textOf(document.getElementById(id)))
      .filter(Boolean).join(" ").trim();
    if (text) return text;
  }
  const id = element.getAttribute("id");
  if (id) {
    const label = [...document.querySelectorAll("label")].find((candidate) => candidate.getAttribute("for") === id);
    const text = textOf(label ?? null);
    if (text) return text;
  }
  const wrapped = element.closest("label");
  if (wrapped && textOf(wrapped)) return textOf(wrapped);
  const title = element.getAttribute("title")?.trim();
  if (title) return title;
  const image = element.querySelector("img[alt]");
  const alt = image?.getAttribute("alt")?.trim();
  if (alt) return alt;
  // Links, buttons, summaries and SVG <title> expose their own text content.
  return textOf(element);
}

function hiddenFromAssistiveTech(element: Element): boolean {
  return element.closest('[aria-hidden="true"], [hidden]') !== null;
}

function attributeReferences(document: Document): Violation[] {
  const violations: Violation[] = [];
  for (const element of document.querySelectorAll("[aria-describedby],[aria-labelledby],[aria-controls]")) {
    for (const attribute of ["aria-describedby", "aria-labelledby", "aria-controls"]) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      for (const id of value.split(/\s+/u).filter(Boolean)) {
        if (!document.getElementById(id)) violations.push({ rule: "A11Y-REFERENCE", path: "", detail: `${attribute}="${id}" has no target` });
      }
    }
  }
  return violations;
}

/** Document-level accessibility contract (subset of WCAG; not a compliance claim). */
export function auditA11y(document: Document, path: string, locale: Locale): Violation[] {
  const violations: Violation[] = [];
  const report = (rule: string, detail: string) => violations.push({ rule, path, detail });
  const root = document.documentElement;
  if (root.getAttribute("lang") !== locale) report("A11Y-LANG", `html lang is "${root.getAttribute("lang")}"`);
  const expectedDirection = locale === "en" ? "ltr" : "rtl";
  if (root.getAttribute("dir") !== expectedDirection) report("A11Y-DIR", `html dir is "${root.getAttribute("dir")}"`);

  const headings = document.querySelectorAll("h1");
  if (headings.length !== 1) report("A11Y-H1", `${headings.length} h1 elements`);

  const mains = document.querySelectorAll("main");
  if (mains.length !== 1) report("A11Y-MAIN", `${mains.length} main elements`);
  const main = document.querySelector("main#main");
  if (!main) report("A11Y-MAIN-ID", "no main#main target");
  if (main && main.getAttribute("tabindex") !== "-1") report("A11Y-MAIN-TABINDEX", "main#main must be programmatically focusable (-1)");

  const ids = [...document.querySelectorAll("[id]")].map((element) => element.getAttribute("id")!);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicates.length > 0) report("A11Y-DUPLICATE-ID", [...new Set(duplicates)].join(", "));

  for (const element of document.querySelectorAll("[tabindex]")) {
    const value = Number(element.getAttribute("tabindex"));
    if (Number.isFinite(value) && value > 0) report("A11Y-TABINDEX", `positive tabindex=${value} on <${element.tagName.toLowerCase()}>`);
  }

  const skip = document.querySelector("a.skip-link");
  if (!skip) report("A11Y-SKIP", "no skip link");
  else {
    const href = skip.getAttribute("href");
    if (!href || !href.startsWith("#") || !document.getElementById(href.slice(1))) report("A11Y-SKIP-TARGET", `skip target ${href} does not exist`);
    const order = [...document.querySelectorAll("body *")];
    const header = document.querySelector("header, nav");
    if (header && order.indexOf(skip) > order.indexOf(header)) report("A11Y-SKIP-ORDER", "skip link does not precede the header");
  }

  for (const control of document.querySelectorAll("input, select, textarea")) {
    if (hiddenFromAssistiveTech(control)) continue;
    if (control.getAttribute("type") === "hidden") continue;
    if (!accessibleName(control, document)) report("A11Y-CONTROL-NAME", `<${control.tagName.toLowerCase()} name="${control.getAttribute("name") ?? ""}">`);
  }

  for (const image of document.querySelectorAll("img, svg, canvas")) {
    if (hiddenFromAssistiveTech(image)) continue;
    if (image.tagName === "IMG") {
      if (!image.hasAttribute("alt")) report("A11Y-IMAGE-ALT", image.outerHTML.slice(0, 80));
      continue;
    }
    if (image.getAttribute("role") !== "img") report("A11Y-GRAPHIC-ROLE", `<${image.tagName.toLowerCase()}> is not aria-hidden and has no role="img"`);
    else if (!accessibleName(image, document)) report("A11Y-GRAPHIC-NAME", `<${image.tagName.toLowerCase()}> role="img" has no name`);
  }

  for (const anchor of document.querySelectorAll("a[href]")) {
    if (hiddenFromAssistiveTech(anchor)) continue;
    if (!accessibleName(anchor, document)) report("A11Y-LINK-NAME", `link ${anchor.getAttribute("href")}`);
    const href = anchor.getAttribute("href") ?? "";
    if (href.startsWith("#") && href.length > 1 && !document.getElementById(href.slice(1))) report("A11Y-FRAGMENT", `fragment ${href} has no target`);
  }

  for (const button of document.querySelectorAll("button")) {
    if (hiddenFromAssistiveTech(button)) continue;
    if (!accessibleName(button, document)) report("A11Y-BUTTON-NAME", button.outerHTML.slice(0, 80));
  }

  for (const form of document.querySelectorAll("form")) {
    if (!accessibleName(form, document)) report("A11Y-FORM-NAME", "form has no accessible name");
    const describedBy = form.getAttribute("aria-describedby");
    if (describedBy) {
      for (const id of describedBy.split(/\s+/u).filter(Boolean)) {
        if (!document.getElementById(id)) report("A11Y-FORM-DESCRIPTION", `aria-describedby="${id}" has no target`);
      }
    }
    if (!document.querySelector('[role="status"][aria-live]')) report("A11Y-LIVE-REGION", "form has no live status region");
    // The validation summary is inserted only after a client-side failure, so it
    // cannot be asserted from server HTML. tests/unit/inquiry-form.test.tsx owns
    // the role="alert"/aria-invalid/aria-describedby error-state contract.
  }

  violations.push(...attributeReferences(document).map((violation) => ({ ...violation, path })));
  return violations;
}

/** Current no-tracker posture: no third-party or analytics resource anywhere. */
export function auditAnalyticsDocument(document: Document, html: string, path: string): Violation[] {
  const violations: Violation[] = [];
  const report = (rule: string, detail: string) => violations.push({ rule, path, detail });
  for (const element of document.querySelectorAll(EXTERNAL_ASSET_SELECTOR)) {
    const url = element.getAttribute("src") ?? element.getAttribute("href") ?? "";
    if (isExternal(url)) report("ANALYTICS-EXTERNAL-RESOURCE", `<${element.tagName.toLowerCase()}> ${url.slice(0, 80)}`);
  }
  for (const script of document.querySelectorAll("script:not([src])")) {
    const code = script.textContent?.toLowerCase() ?? "";
    for (const marker of ANALYTICS_MARKERS) {
      if (code.includes(marker)) report("ANALYTICS-INLINE-SCRIPT", marker);
    }
  }
  const lowered = html.toLowerCase();
  for (const marker of ANALYTICS_MARKERS) {
    if (lowered.includes(marker)) report("ANALYTICS-MARKER", marker);
  }
  return violations;
}

/** Script and stylesheet URLs referenced by one server-rendered document. */
export function collectAssetUrls(html: string): { scripts: string[]; stylesheets: string[] } {
  const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/gu)].map((match) => match[1]);
  const stylesheets = [...html.matchAll(/<link[^>]*\srel="stylesheet"[^>]*\shref="([^"]+)"/gu)].map((match) => match[1]);
  return { scripts: [...new Set(scripts)], stylesheets: [...new Set(stylesheets)] };
}

export interface DocumentBudgetSample {
  path: string;
  jsBytes: number;
  cssBytes: number;
}

/** Compare measured payloads with the proposed budgets; returns violations. */
export function evaluateBundleBudgets(
  samples: readonly DocumentBudgetSample[],
  fontBytes: number,
  budgets: { clientJsBytes: number; clientCssBytes: number; fontBytes: number } = PROPOSED_BUDGETS,
): Violation[] {
  const violations: Violation[] = [];
  for (const sample of samples) {
    if (sample.jsBytes > budgets.clientJsBytes) violations.push({ rule: "PERF-CLIENT-JS", path: sample.path, detail: `${sample.jsBytes} B gzip > ${budgets.clientJsBytes} B` });
    if (sample.cssBytes > budgets.clientCssBytes) violations.push({ rule: "PERF-CLIENT-CSS", path: sample.path, detail: `${sample.cssBytes} B gzip > ${budgets.clientCssBytes} B` });
  }
  if (fontBytes > budgets.fontBytes) violations.push({ rule: "PERF-FONT-BYTES", path: "public/fonts", detail: `${fontBytes} B > ${budgets.fontBytes} B` });
  return violations;
}

/** Source-level tracker and third-party dependency scan (no document needed). */
export function auditAnalyticsSource(root: string): Violation[] {
  const violations: Violation[] = [];
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
  const packages = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
  for (const name of packages) {
    if (/analytics|gtag|plausible|umami|matomo|posthog|hotjar|mixpanel|amplitude|segment|clarity/iu.test(name)) {
      violations.push({ rule: "ANALYTICS-DEPENDENCY", path: "package.json", detail: name });
    }
  }
  const hosts = [...ANALYTICS_MARKERS].filter((marker) => !marker.endsWith("("));
  for (const directory of ["src", "public"]) {
    for (const file of textFiles(join(root, directory))) {
      const text = readFileSync(file, "utf8").toLowerCase();
      for (const host of hosts) {
        if (text.includes(host)) violations.push({ rule: "ANALYTICS-SOURCE-REFERENCE", path: file.slice(root.length + 1), detail: host });
      }
    }
  }
  return violations;
}

function textFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...textFiles(path));
    else if (/\.(?:tsx?|jsx?|mjs|css|html|json|txt|md|svg)$/u.test(entry.name)) files.push(path);
  }
  return files;
}

interface Options {
  check: "a11y" | "analytics" | "perf" | "all";
  json: boolean;
}

function parseOptions(argv: string[]): Options {
  let check: Options["check"] = "all";
  let json = false;
  for (const argument of argv) {
    const match = /^--check=(a11y|analytics|perf|all)$/u.exec(argument);
    if (match) check = match[1] as Options["check"];
    else if (argument === "--json") json = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }
  return { check, json };
}

async function reservePort(): Promise<number> {
  const reservation = createServer();
  reservation.listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const address = reservation.address();
  const port = typeof address === "object" && address ? address.port : 0;
  await new Promise<void>((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
  if (!port) throw new Error("Could not reserve a loopback port");
  return port;
}

async function withProductionServer<T>(run: (origin: string) => Promise<T>): Promise<T> {
  if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) throw new Error("Production build missing: run npm run build");
  const port = await reservePort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    // A detached process group lets the cleanup below stop the server next
    // forks as well as the CLI wrapper, so no listener outlives the audit.
    detached: true,
    env: { ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1", INQUIRIES_ENABLED: "false" },
  });
  const exited = once(child, "exit").catch(() => undefined);
  let logs = "";
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`Server startup timed out\n${logs.slice(-2000)}`)), 30_000);
      const ready = (data: Buffer) => {
        logs = (logs + data.toString()).slice(-8000);
        if (logs.includes("Ready in")) { clearTimeout(timeout); resolve(); }
      };
      child.stdout?.on("data", ready);
      child.stderr?.on("data", ready);
      child.once("error", (error) => { clearTimeout(timeout); reject(error); });
      child.once("exit", (code) => { clearTimeout(timeout); reject(new Error(`Server exited ${code}\n${logs.slice(-2000)}`)); });
    });
    return await run(origin);
  } finally {
    await stopProcessGroup(child, exited);
  }
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Stop the CLI wrapper and every server process it started. */
export async function stopProcessGroup(child: ChildProcess, exited: Promise<unknown>): Promise<void> {
  const pid = child.pid;
  if (!pid) return;
  const signal = (name: NodeJS.Signals) => {
    try { process.kill(-pid, name); }
    catch { try { child.kill(name); } catch { /* already gone */ } }
  };
  signal("SIGTERM");
  await Promise.race([exited, pause(5_000)]);
  if (child.exitCode === null && child.signalCode === null) {
    signal("SIGKILL");
    await Promise.race([exited, pause(5_000)]);
  }
}

function documentPath(locale: Locale, route: string): string {
  return `/${locale}${route}`;
}

async function fetchDocuments(origin: string): Promise<Array<{ path: string; locale: Locale; html: string }>> {
  const documents: Array<{ path: string; locale: Locale; html: string }> = [];
  for (const locale of LOCALES) {
    for (const route of ROUTES) {
      const path = documentPath(locale, route);
      const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(20_000) });
      if (response.status !== 200) throw new Error(`${path} returned ${response.status}`);
      documents.push({ path, locale, html: await response.text() });
    }
  }
  return documents;
}

function gzipSize(path: string): number {
  return gzipSync(readFileSync(path)).length;
}

function assetPath(url: string): string | null {
  const prefix = "/_next/static/";
  return url.startsWith(prefix) ? join(ROOT, ".next", "static", url.slice(prefix.length)) : null;
}

function fontBytes(): number {
  const directory = join(ROOT, "public", "fonts");
  return readdirSync(directory).filter((name) => name.endsWith(".woff2"))
    .reduce((total, name) => total + statSync(join(directory, name)).size, 0);
}

async function main(): Promise<number> {
  let options: Options;
  try { options = parseOptions(process.argv.slice(2)); }
  catch (error) { console.error((error as Error).message); return 2; }
  try {
    const violations = await withProductionServer(async (origin) => {
      const documents = await fetchDocuments(origin);
      const found: Violation[] = [];
      if (options.check === "a11y" || options.check === "all") {
        for (const item of documents) {
          found.push(...auditA11y(new JSDOM(item.html).window.document, item.path, item.locale));
        }
      }
      if (options.check === "analytics" || options.check === "all") {
        for (const item of documents) {
          found.push(...auditAnalyticsDocument(new JSDOM(item.html).window.document, item.html, item.path));
        }
        found.push(...auditAnalyticsSource(ROOT));
      }
      if (options.check === "perf" || options.check === "all") {
        const sizes = new Map<string, number>();
        const samples = documents.map((item) => {
          const assets = collectAssetUrls(item.html);
          const total = (urls: string[]) => urls.reduce((sum, url) => {
            const file = assetPath(url);
            if (!file || !existsSync(file)) return sum;
            if (!sizes.has(file)) sizes.set(file, gzipSize(file));
            return sum + (sizes.get(file) ?? 0);
          }, 0);
          return { path: item.path, jsBytes: total(assets.scripts), cssBytes: total(assets.stylesheets) };
        });
        found.push(...evaluateBundleBudgets(samples, fontBytes()));
        if (!options.json) {
          for (const sample of samples) console.log(`MEASURED ${sample.path.padEnd(19)} js ${sample.jsBytes} B  css ${sample.cssBytes} B`);
          console.log(`MEASURED fonts ${fontBytes()} B (proposed budgets: js ${PROPOSED_BUDGETS.clientJsBytes}, css ${PROPOSED_BUDGETS.clientCssBytes}, fonts ${PROPOSED_BUDGETS.fontBytes})`);
        }
      }
      return found;
    });

    if (options.json) console.log(JSON.stringify({ check: options.check, violations }, null, 2));
    else {
      for (const violation of violations) console.log(`FAIL ${violation.rule} ${violation.path} — ${violation.detail}`);
      console.log(violations.length === 0
        ? `PASS documents (${options.check}): ${ROUTES.length * LOCALES.length} localized documents checked`
        : `FAIL documents (${options.check}): ${violations.length} violation(s)`);
    }
    return violations.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`Document audit unavailable: ${(error as Error).message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => { process.exitCode = code; }).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  });
}
