import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { evaluateWorkflow } from "../../scripts/audit-ci-workflow.ts";
import {
  evaluateText, evaluateTrackedPath, extractSecretValues, findLeakedValues,
} from "../../scripts/audit-secrets.ts";
import {
  auditA11y, auditAnalyticsDocument, accessibleName, collectAssetUrls, evaluateBundleBudgets,
} from "../../scripts/audit-documents.ts";

/**
 * Fixtures for the release-guard CLIs. The guards must fail on a real defect and
 * stay quiet on the reviewed baseline, so every rule is exercised in both
 * directions here; the live checks run the exported functions against the
 * shipped repository, not these strings.
 */

const manifest = { engines: { node: ">=24 <25" }, packageManager: "npm@11.19.0" };

const workflow = `name: CI
on: [push, pull_request]
permissions:
  contents: read
jobs:
  checks:
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
        with:
          persist-credentials: false
      - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
        with:
          node-version: '24.21.0'
      - run: |
          test "$(node --version)" = 'v24.21.0'
          test "$(npm --version)" = '11.19.0'
          npm run qa:validate
          npm run verify:reference
          node --test tests/standalone/inquiry-hosted.test.mjs
          node scripts/check-standalone-ci-failures.mjs
`;

const rules = (text: string) => evaluateWorkflow(text, manifest).map((violation) => violation.rule);

describe("CI workflow guard", () => {
  it("accepts a reviewed, pinned and guarded workflow", () => {
    expect(evaluateWorkflow(workflow, manifest)).toEqual([]);
  });

  it("rejects an unpinned action", () => {
    expect(rules(workflow.replace(/actions\/checkout@[0-9a-f]{40}/u, "actions/checkout@v4"))).toContain("CI-ACTION-PIN");
  });

  it("rejects pull_request_target and elevated permissions", () => {
    expect(rules(workflow.replace("on: [push, pull_request]", "on: [push, pull_request_target]"))).toContain("CI-EVENT-TRIGGER");
    expect(rules(workflow.replace("  contents: read", "  contents: write"))).toContain("CI-TOKEN-PERMISSIONS");
    expect(rules(workflow.replace("    timeout-minutes: 10", "    timeout-minutes: 10\n    permissions:\n      contents: write"))).toContain("CI-TOKEN-PERMISSIONS");
  });

  it("rejects expressions, fail-open steps and continue-on-error", () => {
    expect(rules(workflow.replace("          npm run qa:validate", "          echo \${{ github.head_ref }}"))).toContain("CI-RUN-INTERPOLATION");
    expect(rules(workflow.replace("          npm run qa:validate", "          npm run qa:validate || true"))).toContain("CI-RUN-FAIL-OPEN");
    expect(rules(workflow.replace("    timeout-minutes: 10", "    timeout-minutes: 10\n    continue-on-error: true"))).toContain("CI-RUN-FAIL-OPEN");
  });

  it("rejects a job without a timeout", () => {
    expect(rules(workflow.replace("    timeout-minutes: 10\n", ""))).toContain("CI-JOB-TIMEOUT");
  });

  it("rejects missing QA, reference and standalone inquiry guards", () => {
    expect(rules(workflow.replace("          npm run qa:validate\n", ""))).toContain("CI-REQUIRED-GUARD");
    expect(rules(workflow.replace("          npm run verify:reference\n", ""))).toContain("CI-REQUIRED-GUARD");
    expect(rules(workflow.replace("          node --test tests/standalone/inquiry-hosted.test.mjs\n", ""))).toContain("CI-REQUIRED-GUARD");
    expect(rules(workflow.replace("          node scripts/check-standalone-ci-failures.mjs\n", ""))).toContain("CI-REQUIRED-GUARD");
  });

  it("rejects an unverifiable runtime pin", () => {
    expect(rules(workflow.replace("node-version: '24.21.0'", "node-version: '24'"))).toContain("CI-NODE-PIN");
    expect(rules(workflow.replace("test \"$(npm --version)\" = '11.19.0'", "true"))).toContain("CI-NPM-PIN");
    expect(evaluateWorkflow(workflow, { ...manifest, engines: { node: ">=22 <25" } }).map(({ rule }) => rule)).toContain("CI-NODE-PIN");
  });
});

const privateKey = ["-----BEGIN", "RSA PRIVATE KEY-----"].join(" ");
const token = ["ghp_", "a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8"].join("");
const databaseUrl = `postgres://echo_app:${"s3cretPassw0rd"}@db.internal.example.com:5432/echo`;

describe("secrets guard", () => {
  it("accepts ordinary source and the example environment file", () => {
    expect(evaluateTrackedPath(".env.example")).toEqual([]);
    expect(evaluateText("src/app/page.tsx", "export default function Page() { return null; }")).toEqual([]);
    expect(evaluateText("docs/INQUIRY-OPERATIONS.md", "Use `postgres://…:…@host/db` in documentation only.")).toEqual([]);
  });

  it("rejects private keys, credentialed URLs, tokens and inline authorization", () => {
    // Assembled at runtime so this fixture file is not itself a finding when the
    // guard scans the tracked tree, while the scanner still sees a real header.
    const authorization = ['Authorization: "Bea', 'rer abcdefghijklmnopqrstuvwxyz012345"'].join("");
    const findings = evaluateText("src/config.ts", [
      privateKey,
      "MIIEowIBAAKCAQEA",
      databaseUrl,
      token,
      `headers: { ${authorization} },`,
    ].join("\n"));
    expect(findings.map(({ rule, line }) => `${rule}:${line}`)).toEqual([
      "SECRET-PRIVATE-KEY:1",
      "SECRET-DATABASE-CREDENTIALS:3",
      "SECRET-PROVIDER-TOKEN:4",
      "SECRET-AUTH-HEADER:5",
    ]);
  });

  it("never echoes the matched value", () => {
    const findings = evaluateText("leak.ts", databaseUrl);
    expect(JSON.stringify(findings)).not.toContain("s3cretPassw0rd");
  });

  it("rejects tracked environment and key files", () => {
    expect(evaluateTrackedPath(".env.local").map(({ rule }) => rule)).toEqual(["SECRET-TRACKED-ENV"]);
    expect(evaluateTrackedPath("deploy/server.pem").map(({ rule }) => rule)).toEqual(["SECRET-KEY-FILE"]);
    expect(evaluateTrackedPath("deploy/id_ed25519").map(({ rule }) => rule)).toEqual(["SECRET-KEY-FILE"]);
  });

  it("selects only secret-shaped local environment values", () => {
    const values = extractSecretValues([
      "APP_DATABASE_URL=postgres://echo_app:localSecretValue@127.0.0.1:5432/echo",
      "COOKIE_SECRET=0123456789abcdef",
      "CI=true",
      "PORT=5432",
      "NEXT_PUBLIC_SITE_ORIGIN=http://localhost:3000",
      "# PASSWORD=commentedOut",
    ].join("\n"));
    expect(values).toEqual(["postgres://echo_app:localSecretValue@127.0.0.1:5432/echo", "0123456789abcdef"]);
  });

  it("fails when a local value reaches build output", () => {
    expect(findLeakedValues(".next/static/chunks/app.js", "var x = 1;", ["0123456789abcdef"])).toEqual([]);
    const leaked = findLeakedValues(".next/static/chunks/app.js", "x\nvar y = '0123456789abcdef';", ["0123456789abcdef"]);
    expect(leaked).toEqual([{ rule: "SECRET-BUILD-LEAK", path: ".next/static/chunks/app.js", line: 2, detail: expect.any(String) }]);
  });
});

const documentHtml = `<!doctype html><html lang="en" dir="ltr"><head><title>Fixture</title></head><body>
<a class="skip-link" href="#main">Skip to content</a>
<header><nav><a href="/en">Home</a></nav></header>
<main id="main" tabindex="-1"><h1>Fixture</h1>
<form aria-label="Contact" aria-describedby="form-note">
  <p id="form-note">One of email or phone is required.</p>
  <label for="email">Email</label><input id="email" name="email" type="email">
  <button type="submit">Send</button>
  <div role="status" aria-live="polite"></div>
</form>
</main>
</body></html>`;

const parse = (html: string) => new JSDOM(html).window.document;

describe("document accessibility guard", () => {
  it("accepts a document that satisfies the contract", () => {
    expect(auditA11y(parse(documentHtml), "/en", "en")).toEqual([]);
  });

  it("resolves an accessible name from label, aria-label and text", () => {
    const document = parse(documentHtml);
    expect(accessibleName(document.getElementById("email")!, document)).toBe("Email");
    expect(accessibleName(document.querySelector("form")!, document)).toBe("Contact");
    expect(accessibleName(document.querySelector("button")!, document)).toBe("Send");
  });

  it("reports structure, reference and control defects", () => {
    const broken = documentHtml
      .replace('<h1>Fixture</h1>', "<h1>Fixture</h1><h1>Second</h1>")
      .replace('tabindex="-1"', 'tabindex="2"')
      .replace('aria-describedby="form-note"', 'aria-describedby="missing-note"')
      .replace('<label for="email">Email</label>', "")
      .replace('dir="ltr"', 'dir="rtl"');
    const found = auditA11y(parse(broken), "/en", "en").map(({ rule }) => rule);
    expect(found).toEqual(expect.arrayContaining([
      "A11Y-H1", "A11Y-TABINDEX", "A11Y-FORM-DESCRIPTION", "A11Y-CONTROL-NAME", "A11Y-DIR",
    ]));
  });

  it("reports a missing skip link, main target and live region", () => {
    const stripped = documentHtml
      .replace(/<a class="skip-link"[^>]*>Skip to content<\/a>/u, "")
      .replace(' id="main"', ' id="content"')
      .replace('<div role="status" aria-live="polite"></div>', "");
    const found = auditA11y(parse(stripped), "/en", "en").map(({ rule }) => rule);
    expect(found).toEqual(expect.arrayContaining(["A11Y-SKIP", "A11Y-MAIN-ID", "A11Y-LIVE-REGION"]));
  });
});

describe("analytics document guard", () => {
  it("accepts the reviewed document and asset list", () => {
    expect(auditAnalyticsDocument(parse(documentHtml), documentHtml, "/en")).toEqual([]);
    expect(collectAssetUrls('<script src="/a.js"></script><script src="/a.js"></script><link rel="stylesheet" href="/a.css">'))
      .toEqual({ scripts: ["/a.js"], stylesheets: ["/a.css"] });
  });

  it("reports external resources, inline markers and tracker hosts", () => {
    const html = documentHtml.replace("</main>", "<script async src=\"https://www.googletagmanager.com/gtag/js\"></script></main>");
    expect(auditAnalyticsDocument(parse(html), html, "/en").map(({ rule }) => rule)).toContain("ANALYTICS-EXTERNAL-RESOURCE");
    const inline = documentHtml.replace("</main>", "<script>window.dataLayer = [];</script></main>");
    expect(auditAnalyticsDocument(parse(inline), inline, "/en").map(({ rule }) => rule)).toContain("ANALYTICS-INLINE-SCRIPT");
  });
});

describe("bundle budget guard", () => {
  const budgets = { clientJsBytes: 1_000, clientCssBytes: 500, fontBytes: 2_000 };

  it("accepts payloads at the budget", () => {
    expect(evaluateBundleBudgets([{ path: "/en", jsBytes: 1_000, cssBytes: 500 }], 2_000, budgets)).toEqual([]);
  });

  it("reports each over-budget dimension", () => {
    const violations = evaluateBundleBudgets([{ path: "/en", jsBytes: 1_001, cssBytes: 501 }], 2_001, budgets);
    expect(violations.map(({ rule, path }) => `${rule}:${path}`)).toEqual([
      "PERF-CLIENT-JS:/en", "PERF-CLIENT-CSS:/en", "PERF-FONT-BYTES:public/fonts",
    ]);
  });
});
