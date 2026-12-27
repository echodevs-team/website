# F2a handoff — Tier 1 release guards and executable baseline

**Task:** F2a (lane F — QA / accessibility / browser acceptance) · **Status:**
COMPLETE for the authorized scope; registration and result recording remain with
the coordinator · **Branch/worktree:** `parallel/f2a` at
`~/projects/echodevs-f2a`, forked from `main` `7fccd96` ·
**Date:** 2026-11-18 · **Author:** Agent 1.

This handoff delivers what F2a was authorized to own: the approved Tier 1
harnesses under `scripts/**` and `tests/**`, the `scripts/qa.ts` selection
correction with regression tests, an extended real-HTTP inquiry contract, the
exact registry definition text for the ten approved cases, and real local runs
of both PostgreSQL suites. It registers nothing. `qa/registry.json`,
`qa/results/**`, `qa/evidence/**`, `src/**`, `package.json`, lockfiles,
`.github/**`, `next.config.ts`, shared planning docs and every other handoff are
**unmodified**. No push, merge, tag or deployment was performed.

Legend: **[V]** executed or verified in this session · **[P]** proposal, not
registered · **[U]** not verifiable in this environment.

## 1. What was executed, with results

All commands ran in `~/projects/echodevs-f2a` on Node v24.21.0. `npm ci
--ignore-scripts --no-audit --no-fund` installed 462 packages from
`package-lock.json`; nothing global was installed.

| # | Command | Result |
|---|---|---:|
| 1 | `npm run lint` | exit 0 **[V]** |
| 2 | `npm run typecheck` | exit 0 **[V]** |
| 3 | `npm test` | exit 0 — 38 files, 420 tests passed **[V]** |
| 4 | `npm run build` | exit 0, route table printed; re-run after the harness commits **[V]** |
| 5 | `npm run test:inquiries` | exit 0 — 3 files passed, 1 skipped, 39 tests **[V]** |
| 6 | `npm run test:inquiries -- --http` | exit 0 — 4 files, 40 tests, `PASS database log privacy check` **[V]** |
| 7 | `npm run test:operations` | exit 0 — 1 file, 14 tests, `PASS database log privacy check` **[V]** |
| 8 | `node scripts/audit-documents.ts --check=a11y` | `PASS … 27 localized documents` **[V]** |
| 9 | `node scripts/audit-documents.ts --check=analytics` | `PASS … 27 localized documents` **[V]** |
| 10 | `node scripts/audit-documents.ts --check=perf` | `PASS`, every route measured (table in §3.3) **[V]** |
| 11 | `node scripts/audit-documents.ts --check=all` | exit 0, 27 documents, no leftover listener **[V]** |
| 12 | `node scripts/audit-secrets.ts` | `PASS secrets: 251 tracked text files and 13 build output files clean` **[V]** |
| 13 | `node scripts/audit-ci-workflow.ts` | exit 1 — 2 × `CI-REQUIRED-GUARD` (§5.1) **[V]** |
| 14 | `npx vitest run tests/unit/tokens.test.ts` | 12 tests passed **[V]** |
| 15 | `npm run qa:validate` | `Registry OK: 31 tests (12 manual), 15 suites, 31 unique ids` **[V]** |
| 16 | `npm run qa:status` | 7 PASS / 0 FAIL / 1 BLOCKED / 11 STALE / 12 NOT_RUN (§5.3) **[V]** |
| 17 | `python3 docs/parallel/check-plan.py` | exit 0 **[V]** |
| 18 | `git diff --check` | clean **[V]** |

Baseline reproduction matched the accepted snapshot exactly before any edit: 31
cases / 15 suites, 14 PASS / 0 FAIL / 1 BLOCKED / 4 STALE / 12 NOT_RUN, release
readiness **NO**. Nothing in this handoff records a QA result; items 8–14 are
direct command runs, not `qa:run` records.

## 2. Delivered files

| File | Purpose |
|---|---|
| `scripts/audit-documents.ts` | One crawl of the 27 localized documents from the existing production build; `--check=a11y\|analytics\|perf\|all`, `--json`. Starts its own loopback server and stops the whole process group. |
| `scripts/audit-secrets.ts` | Tracked-tree and built-output secrets scan; prints rule, path and line only. |
| `scripts/audit-ci-workflow.ts` | Line-oriented review of `.github/workflows/ci.yml`; no YAML dependency. |
| `scripts/lib/jsdom.d.ts` | 14-line ambient type for the existing jsdom devDependency; no new package. |
| `tests/unit/privacy-parity.test.ts` | Claim-to-code parity for the FA/EN/AR disclosure (13 tests). |
| `tests/unit/a11y-motion.test.ts` | Static reduced-motion contract plus its own failing fixtures (24 tests). |
| `tests/unit/audit-guards.test.ts` | Fixtures for all three CLIs, both directions (21 tests). |
| `tests/unit/qa-registry.test.ts` | +2 selection regressions, one against the shipped registry. |
| `tests/integration/inquiry-http.test.ts` | +52 lines of real-HTTP contract. |
| `qa/lib/registry.ts`, `scripts/qa.ts` | `describeEmptySelection()` and its use before the empty-selection error. |

Commits on `parallel/f2a` (all local, none pushed):

| Revision | Subject |
|---|---|
| `3bea71f` | `test(F2a): extend HTTP inquiry end-to-end contract` |
| `cdede5e` | `fix(F2a): explain an empty selection that only matched opt-in cases` |
| `a9028f8` | `test(F2a): add the approved Tier 1 release guards` |
| *(this file)* | `docs(F2a): hand off Tier 1 guards, runs and proposed registration` |

## 3. What each guard proves — and what it does not

### 3.1 Document crawl (a11y, analytics, perf)

`auditA11y` asserts, per document: `html[lang]`/`html[dir]` match the locale,
exactly one `h1`, exactly one `main#main` with `tabindex="-1"`, no duplicate
ids, no positive `tabindex`, a resolvable skip link that precedes the header,
an accessible name on every visible control/link/button/form, an `alt` or
`aria-hidden` policy for `img`/`svg`/`canvas`, resolvable
`aria-describedby`/`aria-labelledby`/`aria-controls`, and a live status region
inside the inquiry form.

**Deliberate scope decision [V]:** an initial version also required
`role="alert"` inside every form and failed all 6 non-privacy documents. That
assertion is wrong for a server-rendered crawl: the validation summary is
inserted client-side after a failed submit, so SSR HTML cannot contain it.
`tests/unit/inquiry-form.test.tsx` owns that contract. The over-strict rule was
removed rather than the documents being changed. Recorded here so the
coordinator does not re-add it as a defect.

### 3.2 Analytics

Rendered documents are checked for external `script`/`link`/`img`/`iframe`/
`source`/`video`/`audio` URLs, inline tracker markers and 14 known provider
hosts; application source and dependencies are scanned separately
(`auditAnalyticsSource`). Result: no analytics dependency, host, inline script
or external asset in any document. This proves **absence**; it does not verify
a future opt-in implementation.

### 3.3 Performance

Measured 2026-11-18 on the production build (gzip, per document):

| Group | Client JS | CSS |
|---|---:|---:|
| `/fa`, `/fa/services`, `/fa/about`, `/fa/contact`, `/fa/privacy` (+ `en`, `ar`) | 213,403 B | 17,303 B |
| `/…/work` and `/…/work/{analytics,chat,booking}` | 177,157 B | 17,303 B |
| Self-hosted WOFF2 total | — | 113,452 B |

PROPOSED budgets are 245,760 B JS, 32,768 B CSS, 147,456 B fonts (≈15–30 %
headroom). They are **not approved thresholds**; the coordinator must confirm or
replace them in the registered case before the guard counts as acceptance.
This is a bundle-size assertion, not the ECHO-602 lab Lighthouse run.

### 3.4 Secrets

Rules: private-key blocks, key/keystore files, database URLs with a plausible
embedded password (documentation placeholders such as `postgres://…:…@` do not
match), provider token prefixes, inline bearer/basic credentials, tracked
`.env*` other than `.env.example`, and any value from
`.local/dev-pg/app.env` reappearing in `.next/static`. Findings never contain
the matched text; a test asserts that.

### 3.5 CI workflow

Assertions: 40-hex action pins, top-level `contents: read` only, no job-level
permissions, exact `node-version`/npm equality guards consistent with
`engines.node` and `packageManager`, a job `timeout-minutes`, no
`pull_request_target`, no `${{ }}` inside `run:`, no `|| true`/`set +e`/
`continue-on-error`, `persist-credentials: false`, and `qa:validate` plus
`verify:reference` steps.

### 3.6 Privacy parity

The test holds a reviewed **claim table** (eight claims × three locales) and
asserts both directions: the sentence still exists in every locale, and the code
still implements it (`localePreferenceMaxAge === 31_536_000`, `echo_locale`,
`echo_theme`, description 20–5000 enforced by the real schema, `32768` body cap,
budget accepted by the schema and absent from the form, `/xx` and `/xx/contact`
only, `GRANT INSERT ON inquiries TO echo_app` with no `SELECT`/`UPDATE`/`DELETE`
on that table, `REVOKE ALL ON ALL TABLES … FROM echo_app`, and no
schedule/cron/`pg_cron` anywhere). A copy edit that changes a promise must
update the table in the same commit; that is the case, not incidental breakage.

### 3.7 Reduced motion

Static contract over `src/styles/*.css` plus the animated backdrop component:
a motion-bearing `transition`/`animation` in base CSS needs a `reduce` override
for the same selector; content gated on `no-preference` needs a `reduce`
counterpart; `scroll-behavior: smooth` may only appear inside `no-preference`;
the canvas checks the media query before starting, stops on a runtime change and
server-renders a static SVG. Color-only and shadow-only transitions are exempt.
A mutation test removes the real `reduce` block from `homepage.css` and expects
the violation, so the shipped files are not parsed vacuously.

## 4. Runner fix (F1-W10) and the F1-W11 correction

`--only postgres --dry-run` and `--only PG-INQUIRY-INTEGRATION --dry-run` both
exited 2 with "No automated tests selected", which reads as an unknown token.
Measured: the suite token **does** match; `selectTests` returns the case in
`skippedOptIn`. The runner now prints the skipped cases first and then:

```
Skipped opt-in tests (use --include-opt-in): PG-INQUIRY-INTEGRATION
No automated tests selected. Matching automated cases are in opt-in suites (PG-INQUIRY-INTEGRATION); re-run with --include-opt-in.
```

`--only nope` still reports `Unknown selection: nope`. **F1-W11's premise is
therefore wrong**: selection by suite name works. The remaining defect is that
`docs/QA-SYSTEM.md` does not say a matched suite can be entirely opt-in; exact
correction proposed in §6.4.

## 5. Findings

### 5.1 CI workflow fails the approved guard (E4)

```
FAIL CI-REQUIRED-GUARD .github/workflows/ci.yml:1 — workflow has no qa:validate step
FAIL CI-REQUIRED-GUARD .github/workflows/ci.yml:1 — workflow has no verify:reference step
```

Every other rule passes (pinned SHAs, `contents: read`, Node/npm pins, timeout,
no fail-open). `CI-WORKFLOW-INTEGRITY` cannot be registered as PASS until E4 adds
those two steps; the harness is correct and `.github/**` is out of F2a's write
scope. **The case must be registered as NOT_RUN, not PASS.**

### 5.2 The crawl initially leaked servers

The first version killed only the `next start` wrapper; two `next-server`
children survived on loopback ports. Found by checking `ss -ltnp` after a run,
not by the exit code. Fixed by spawning `next` detached and stopping the process
group (TERM, 5 s, then KILL). Verified twice: no `next-server` process and no
listener after `--check=a11y` and after `--check=all`. The inquiry HTTP test
spawns the same wrapper without a process group; it left nothing behind in two
observed runs **[V]**, but the same hardening would make it robust under a
killed run **[P]**.

### 5.3 Seven recorded results will go STALE — expected, not a defect

Adding files under watched paths moves content for exactly these seven cases:
`LINT`, `TYPECHECK`, `UNIT-SUITE`, `BUILD`, `HTTP-SMOKE`,
`REFERENCE-INTEGRITY`, `HARNESS-EVIDENCE-METADATA`. Measured before commit:
14 PASS → 7 PASS, 4 STALE → 11 STALE; after commit the reason becomes
`watched paths changed after the result`. This is the freshness policy working
as designed — the harnesses changed, so those results must be re-earned. It is
**not** the `W1/W4` hash effect F1 warned about, and none of the seven is a new
failure. Re-run order is in §8.

### 5.4 The `postgres` suite is reported BLOCKED although it runs

```
▶ postgres: npm run test:inquiries
BLOCKED postgres         required path is unavailable: .local/dev-pg/app.env
```

while `npm run test:inquiries` itself exits 0 with `.local` empty, because
`scripts/test-inquiries.mjs` provisions a disposable embedded cluster. F1-W5 is
confirmed and reproducible; the prerequisite is the reviewed native binary, not
a hand-made env file.

### 5.5 F1-W6 confirmed, and deliberately not fixed by editing `postgres`

The registered `postgres` command never passes `--http`, so the route test is
skipped. Because `definitionHash` covers only the test object (F1-W12), editing
the shared suite command would silently re-point an existing PASS. The proposal
therefore adds **new** suites `postgres-http` and `postgres-operations` and
leaves `postgres`'s command untouched.

## 6. Proposed registry changes (definition text only — coordinator registers)

Validated on a copy: merging the block below into the shipped document gives
`validateRegistry → []`, **41 tests / 25 suites / 41 unique ids**, no id
collisions with the 31 registered cases.

### 6.1 Suites

```json
"ci-workflow": { "command": "node scripts/audit-ci-workflow.ts", "timeoutMs": 120000, "note": "Line-oriented review of the single workflow: pinned action SHAs, contents: read only, exact Node/npm pins matching engines and packageManager, per-job timeout, no pull_request_target, no expression interpolation or fail-open in run blocks, and required qa:validate plus verify:reference steps. No YAML dependency, no network." },
"secrets": { "command": "node scripts/audit-secrets.ts", "timeoutMs": 300000, "note": "Read-only scan of tracked files; additionally scans .next/static when a build exists and reports the scan as skipped when it does not. Findings name rule, path and line only, never the matched text." },
"privacy-parity": { "command": "npx vitest run tests/unit/privacy-parity.test.ts", "timeoutMs": 300000, "note": "Static claim-to-code parity for the FA/EN/AR privacy disclosure; no build, browser or database." },
"a11y-dom": { "command": "node scripts/audit-documents.ts --check=a11y", "timeoutMs": 600000, "requiresPath": [".next/BUILD_ID"], "note": "Starts its own production server on a random loopback port, crawls the 27 localized documents with jsdom and stops the whole process group afterwards. No browser and no remote origin." },
"a11y-contrast": { "command": "npx vitest run tests/unit/tokens.test.ts", "timeoutMs": 300000, "note": "Contrast computed from the declared token palette in both themes, including modeled glass surfaces; not a rendered-pixel measurement." },
"a11y-motion": { "command": "npx vitest run tests/unit/a11y-motion.test.ts", "timeoutMs": 300000, "note": "Static reduced-motion contract over src/styles and the animated backdrop component; no browser emulation." },
"perf-budget": { "command": "node scripts/audit-documents.ts --check=perf", "timeoutMs": 600000, "requiresPath": [".next/BUILD_ID"], "note": "Gzip-summed per-document client JS/CSS and total self-hosted font bytes of the existing production build, compared with the thresholds recorded in the case definition. Not a lab Lighthouse run." },
"analytics": { "command": "node scripts/audit-documents.ts --check=analytics", "timeoutMs": 600000, "requiresPath": [".next/BUILD_ID"], "note": "Same document crawl, asserting no analytics, advertising, social or third-party resource in rendered HTML or application source." },
"postgres-http": { "command": "npm run test:inquiries -- --http", "timeoutMs": 1800000, "optIn": true, "requiresPath": [".next/BUILD_ID", "node_modules/@embedded-postgres/linux-x64/native/bin/initdb"], "note": "Disposable embedded PostgreSQL created under .local/test-pg-* and removed afterwards; then the inquiry integration files plus the real production HTTP route. Never points at a supplied or shared database." },
"postgres-operations": { "command": "npm run test:operations", "timeoutMs": 1800000, "optIn": true, "requiresPath": ["node_modules/@embedded-postgres/linux-x64/native/bin/initdb"], "note": "Disposable embedded PostgreSQL; migration, capability, snapshot/restore, erasure and cleanup tooling only. No build or browser." }
```

`ANALYTICS-001` needs a **new** `analytics` suite rather than F1's `http` suite:
the registered `http` command is `npm run test:http`, which does not crawl
documents. Changing a shared suite command is exactly the F1-W12 hazard.

### 6.2 Cases

| id | suite | category | criticality | releaseRelevant | watch (abridged) |
|---|---|---|---|---|---|
| `CI-WORKFLOW-INTEGRITY` | `ci-workflow` | build | high | yes | `.github/**`, `package.json`, `scripts/audit-ci-workflow.ts` |
| `SECRETS-HYGIENE-SCAN` | `secrets` | security | release | yes | `.github/**`, `.gitignore`, `.env.example`, `package*.json`, `src/**`, `public/**`, `scripts/**`, `tests/**`, `db/**`, `docs/**` |
| `PRIVACY-DISCLOSURE-PARITY` | `privacy-parity` | security | high | yes | `src/**`, `db/**`, `.github/**`, `package.json`, `scripts/local-postgres.mjs`, `scripts/audit-documents.ts`, the test |
| `A11Y-DOM-CONTRACT` | `a11y-dom` | accessibility | high | yes | `src/**`, `public/**`, `scripts/audit-documents.ts`, `next.config.ts` |
| `A11Y-CONTRAST-TOKENS` | `a11y-contrast` | accessibility | high | yes | `src/styles/**`, `tests/unit/tokens.test.ts` |
| `A11Y-REDUCED-MOTION` | `a11y-motion` | accessibility | high | yes | `src/styles/**`, `src/components/**`, the test |
| `PERF-BUNDLE-BUDGET` | `perf-budget` | build | high | yes | `src/**`, `public/fonts/**`, `next.config.ts`, `package*.json`, `scripts/audit-documents.ts` |
| `PG-INQUIRY-HTTP-E2E` | `postgres-http` | integration | release | yes | `src/**`, `db/**`, `tests/integration/**`, `scripts/{test-inquiries,local-postgres,migrate}.mjs`, `package.json`, `next.config.ts` |
| `PG-OPERATIONS-RECOVERY` | `postgres-operations` | operations | release | yes | `db/**`, `tests/integration/**`, the four DB scripts, `package.json` |
| `ANALYTICS-001` | `analytics` | security | high | yes | `src/**`, `public/**`, `package.json`, `scripts/audit-documents.ts` |

Milestones: `PG-*` map to `ECHO-202/204/208` (operations adds `ECHO-607`),
contrast/motion/DOM to `ECHO-601`, perf to `ECHO-602`, secrets/CI/analytics to
`ECHO-603`, parity to `ECHO-406`+`ECHO-606`, every case also `ECHO-QA01`.
Full `title`, `expected`, `evidence` and `locales` text is in §6.3 — copy it
verbatim; the wording records the limits above, including the PROPOSED budgets.

### 6.3 Exact case objects

```json
[
  {
    "id": "CI-WORKFLOW-INTEGRITY",
    "title": "CI workflow stays pinned, read-only and gated",
    "category": "build", "type": "automated", "suite": "ci-workflow",
    "milestones": ["ECHO-QA01", "ECHO-603"], "locales": [],
    "expected": "The workflow pins every action to a 40-character commit SHA, declares contents: read with no job-level elevation, pins Node and npm to the exact versions the manifest requires and proves them at runtime, sets a job timeout, never interpolates expressions into a run block, never swallows a failure, disables persisted checkout credentials and runs the QA registry and reference-integrity guards. Any violation names the rule and line.",
    "evidence": "Command output listing rule, line and detail, or the PASS summary line.",
    "criticality": "high", "releaseRelevant": true,
    "watch": [".github/**", "package.json", "scripts/audit-ci-workflow.ts"]
  },
  {
    "id": "SECRETS-HYGIENE-SCAN",
    "title": "No credential material in tracked files or built output",
    "category": "security", "type": "automated", "suite": "secrets",
    "milestones": ["ECHO-QA01", "ECHO-603"], "locales": [],
    "expected": "No private key block, key or keystore file, credentialed database URL, provider token, inline bearer/basic credential or tracked .env file (other than .env.example) exists in the tracked tree, and no value from the local environment file reappears in the built client output. The report contains no matched value.",
    "evidence": "Command output with the scanned file counts and the build-output status; never a matched value.",
    "criticality": "release", "releaseRelevant": true,
    "watch": [".github/**", ".gitignore", ".env.example", "package.json", "package-lock.json", "src/**", "public/**", "scripts/**", "tests/**", "db/**", "docs/**"]
  },
  {
    "id": "PRIVACY-DISCLOSURE-PARITY",
    "title": "Privacy disclosure matches implemented behavior",
    "category": "security", "type": "automated", "suite": "privacy-parity",
    "milestones": ["ECHO-406", "ECHO-606", "ECHO-QA01"], "locales": ["fa", "en", "ar"],
    "expected": "Each reviewed claim in all three locales is still present and still true of the code: no analytics dependency or host, no automatic inquiry-deletion job, insert-only application grant, budget accepted by the API but absent from the public form, description bounds 20-5000, 32 KiB body cap, homepage/contact-only source page, the echo_locale and echo_theme preference keys and a one-year cookie lifetime. Copy-only or code-only divergence fails.",
    "evidence": "Vitest summary and assertion names; the claim table in the test is the review record.",
    "criticality": "high", "releaseRelevant": true,
    "watch": ["src/**", "db/**", ".github/**", "package.json", "scripts/local-postgres.mjs", "scripts/audit-documents.ts", "tests/unit/privacy-parity.test.ts"]
  },
  {
    "id": "A11Y-DOM-CONTRACT",
    "title": "Server-rendered accessibility contract on all 27 documents",
    "category": "accessibility", "type": "automated", "suite": "a11y-dom",
    "milestones": ["ECHO-601", "ECHO-QA01"], "locales": ["fa", "en", "ar"],
    "expected": "Every localized document has the correct lang and dir, exactly one h1 and one main#main that is programmatically focusable, no duplicate ids, no positive tabindex, a resolvable skip link placed before the header, an accessible name on every labelled control, link, button and form, an alt/aria-hidden policy for images and graphics, resolvable aria references and a live status region for the inquiry form. Client-only error markup is covered by the inquiry form unit test, not this crawl.",
    "evidence": "Command output listing rule, path and detail, or the PASS line with the 27-document count.",
    "criticality": "high", "releaseRelevant": true,
    "watch": ["src/**", "public/**", "scripts/audit-documents.ts", "next.config.ts"]
  },
  {
    "id": "A11Y-CONTRAST-TOKENS",
    "title": "Declared palette meets AA contrast in both themes",
    "category": "accessibility", "type": "automated", "suite": "a11y-contrast",
    "milestones": ["ECHO-601", "ECHO-QA01"], "locales": ["fa", "en", "ar"],
    "expected": "Every text, muted and action role reaches at least 4.5:1 on the declared background and surface roles in light and dark themes, focus and control borders reach at least 3:1, filled action states keep on-action text legible, and text stays readable over the modeled glass surfaces. Computed from src/styles tokens, not from rendered pixels.",
    "evidence": "Vitest summary naming the failing role pair when it fails.",
    "criticality": "high", "releaseRelevant": true,
    "watch": ["src/styles/**", "tests/unit/tokens.test.ts"]
  },
  {
    "id": "A11Y-REDUCED-MOTION",
    "title": "Decorative motion is optional",
    "category": "accessibility", "type": "automated", "suite": "a11y-motion",
    "milestones": ["ECHO-601", "ECHO-QA01"], "locales": ["fa", "en", "ar"],
    "expected": "No motion-bearing transition, animation or smooth scroll applies outside a prefers-reduced-motion gate without a reduce override for the same selector; content gated behind no-preference has a reduce counterpart; the backdrop checks the media query before starting, stops on a runtime change and server-renders a static fallback. A fixture proves the rule fails on a removed override, so the shipped files are not parsed vacuously.",
    "evidence": "Vitest summary plus the fixture-regression assertion.",
    "criticality": "high", "releaseRelevant": true,
    "watch": ["src/styles/**", "src/components/**", "tests/unit/a11y-motion.test.ts"]
  },
  {
    "id": "PERF-BUNDLE-BUDGET",
    "title": "Client bundle and font payload stay within the recorded budget",
    "category": "build", "type": "automated", "suite": "perf-budget",
    "milestones": ["ECHO-602", "ECHO-QA01"], "locales": ["fa", "en", "ar"],
    "expected": "For the existing production build, every localized document's gzip-summed client JS stays at or below 245,760 B, its CSS at or below 32,768 B, and the self-hosted WOFF2 total at or below 147,456 B. Limits are PROPOSED from the measured 2026-11-18 baseline (213,403 B / 17,303 B / 113,452 B) and must be confirmed by the coordinator before this case is treated as acceptance.",
    "evidence": "MEASURED lines per document plus the font total and the PASS/FAIL summary.",
    "criticality": "high", "releaseRelevant": true,
    "watch": ["src/**", "public/fonts/**", "next.config.ts", "package.json", "package-lock.json", "scripts/audit-documents.ts"]
  },
  {
    "id": "PG-INQUIRY-HTTP-E2E",
    "title": "Inquiry persists through the real HTTP route exactly once",
    "category": "integration", "type": "automated", "suite": "postgres-http",
    "milestones": ["ECHO-202", "ECHO-204", "ECHO-208"], "locales": ["fa", "en", "ar"],
    "expected": "Against a disposable database and the production build: a valid POST returns 201 and exactly one committed row with the submitted values; a replayed key returns 200 with the same reference and still one row; a cross-site or origin-less request is refused; wrong content type, oversized body and malformed or invalid bodies return 415/413/400 with zero rows; five concurrent identical submissions create one inquiry; the throttle returns 429 with retry-after and no row; no public readback exists.",
    "evidence": "Vitest summary for the four integration files, the log privacy check and the command line.",
    "criticality": "release", "releaseRelevant": true,
    "watch": ["src/**", "db/**", "tests/integration/**", "scripts/test-inquiries.mjs", "scripts/local-postgres.mjs", "scripts/migrate.mjs", "package.json", "next.config.ts"]
  },
  {
    "id": "PG-OPERATIONS-RECOVERY",
    "title": "Migration, capability, restore and erasure tooling",
    "category": "operations", "type": "automated", "suite": "postgres-operations",
    "milestones": ["ECHO-204", "ECHO-208", "ECHO-607"], "locales": [],
    "expected": "Against a disposable database: migrations apply and verify, drift and checksum mismatch are rejected, snapshot restore into an empty target succeeds, a wrong key or mismatched migration set is refused, erasure dry-run shows the target before a confirmed cascade and refuses while an outer retry is active, cleanup rolls back safely, and unrelated rows are preserved. Capability groups stay least-privilege and no membership is created.",
    "evidence": "Vitest summary, the log privacy check and the command line.",
    "criticality": "release", "releaseRelevant": true,
    "watch": ["db/**", "tests/integration/**", "scripts/test-inquiries.mjs", "scripts/local-postgres.mjs", "scripts/migrate.mjs", "scripts/inquiry-ops.mjs", "scripts/cleanup-submissions.mjs", "scripts/provision-inquiry-roles.mjs", "package.json"]
  },
  {
    "id": "ANALYTICS-001",
    "title": "No analytics or third-party tracking with configuration unset",
    "category": "security", "type": "automated", "suite": "analytics",
    "milestones": ["ECHO-603", "ECHO-606"], "locales": ["fa", "en", "ar"],
    "expected": "With analytics configuration unset, none of the 27 documents contains an analytics script, beacon, pixel, inline tracker marker or external advertising/social resource, and application source plus dependencies reference no analytics provider. This proves absence, not that a future opt-in implementation is correct.",
    "evidence": "Command output listing rule and path, or the PASS line with the 27-document count.",
    "criticality": "high", "releaseRelevant": true,
    "watch": ["src/**", "public/**", "package.json", "scripts/audit-documents.ts"]
  }
]
```

### 6.4 Freshness and prerequisite corrections to the registered document

| F1 item | Proposed edit | Effect |
|---|---|---|
| W1 | Make the inherited `watch` explicit on `LINT`, `TYPECHECK`, `UNIT-SUITE`, `BUILD`, `HTTP-SMOKE`, `REFERENCE-INTEGRITY`, `HARNESS-EVIDENCE-METADATA` | No hash change (verified reasoning in the disposition); intent becomes reviewable |
| W3 | Give `MANUAL-LEGAL-PRIVACY` and `MANUAL-SEO-RELEASE-READINESS` real watches (`src/content/privacy.ts`, `src/app/**/privacy/**`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/i18n/**`, `next.config.ts`) | Changes those two definition hashes only; both are NOT_RUN, so no visible status change |
| W5 | Replace `postgres` `requiresPath` with `["node_modules/@embedded-postgres/linux-x64/native/bin/initdb"]`, or drop it | Removes a false BLOCKED; `PG-INQUIRY-INTEGRATION` becomes runnable |
| W6 | Register `postgres-http` as a **new** suite and move the HTTP case there; leave `postgres`' command unchanged | Avoids silently re-pointing a PASS (W12) |
| W7 | Narrow the two human-review watches; drop `design/reference/**` from `MANUAL-OWNER-VISUAL` | Fewer meaningless STALE reviews |
| W11/W12 | Treat as documentation + deferred engineering: `docs/QA-SYSTEM.md` should say a suite token may select only opt-in cases and that `definitionHash` covers the test object, not its suite | Extending the hash to suites would invalidate **all 31** recorded definition hashes and must be batched with a full re-run; not done here |

Suggested `docs/QA-SYSTEM.md` sentence: *"Selection tokens match test ids, suite
names, categories and milestones. Suite-level opt-in still applies, so a matched
suite whose cases are all opt-in selects nothing until `--include-opt-in` is
given; the runner names those cases. Editing a suite definition — command,
timeout or prerequisites — does not change any test's definition hash, so re-run
affected cases explicitly instead of relying on freshness."*

## 7. Limitations and gaps (do not read as acceptance)

1. **No browser, no axe, no Lighthouse.** `A11Y-AXE-SCAN`, `PERF-LAB-LIGHTHOUSE`
   and every browser matrix remain exactly as they were. The DOM contract runs on
   server HTML in jsdom; it cannot see computed focus rings, actual rendered
   contrast, keyboard order in a real engine or 200 % zoom.
2. **Contrast is token arithmetic**, including a modeled glass approximation; it
   is not a pixel sample of the rendered page.
3. **Perf budgets are PROPOSED.** Until the coordinator records thresholds, a
   PASS only means "no regression past a provisional ceiling".
4. **Analytics proves absence only**, and only while configuration is unset.
5. **No result was recorded.** `qa/results/**` is untouched; the seven cases in
   §5.3 need `qa:run` from a clean commit after integration.
6. **The CI guard fails today** by design of the current workflow. That is a
   finding for E4, not something F2a may fix.
7. **`.github` has no `schedule:` trigger and `vercel.json` does not exist**, so
   the privacy claim "no automatic deletion job" is currently true; adding a
   scheduler would need a copy change and this guard would catch it.
8. Node 24 runs the `.ts` CLIs directly; on an older Node the scripts need a
   loader. CI pins 24.21.0, so this matches the supported runtime.

## 8. Revalidation order after integration

1. Commit the registry and definition changes; `npm run qa:validate`.
2. `npm run build` (needed by a11y-dom, analytics, perf-budget, postgres-http).
3. `npm run qa:run -- --only LINT --only TYPECHECK --only UNIT-SUITE --only BUILD --only HTTP-SMOKE --only REFERENCE-INTEGRITY --only HARNESS-EVIDENCE-METADATA`
   to restore the seven §5.3 records.
4. `npm run qa:run -- --only ci-workflow` → expected **FAIL** until E4 adds the
   two steps. Do not record PASS.
5. `npm run qa:run -- --only secrets --only privacy-parity --only a11y-dom --only a11y-contrast --only a11y-motion --only analytics --only perf-budget`.
6. `npm run qa:run -- --only postgres-http --only postgres-operations --include-opt-in`
   (both ran green here in 18 s and 5 s).
7. Re-run the browser cases only where a real engine exists.

## 9. Revised effort

F2a delivered in roughly **4–6 h** of agent work (harness authoring, the two
PostgreSQL suites, the runner fix, and the handoff). Remaining F2a-adjacent work
is coordination, not implementation: register 10 suites + 10 cases, confirm three
perf thresholds, run eight suites from a clean commit, and decide `A11Y-AXE-SCAN`
(explicit dependency decision, still open). Proposed F2a figure: **6–9 h**,
replacing the 3–5 h row; the difference is recording/revalidation, not new code.
`A11Y-AXE-SCAN` remains a separate owner decision and is not included.

## 10. Files, cleanup and stopping point

Changed in this batch: `scripts/audit-ci-workflow.ts`,
`scripts/audit-documents.ts`, `scripts/audit-secrets.ts`,
`scripts/lib/jsdom.d.ts`, `scripts/qa.ts`, `qa/lib/registry.ts`,
`tests/unit/{a11y-motion,audit-guards,privacy-parity,qa-registry}.test.ts`,
`tests/integration/inquiry-http.test.ts`, and this handoff.

Cleanup verified **[V]**: `.local/` is empty (every `test-pg-*` cluster removed by
the harness), no `next-server`, `postgres` or test listener remains on loopback,
`node_modules/` and `.next/` are present but gitignored, temporary logs live
under `/tmp/opencode/`, and `git status` is clean after the commits. Nothing was
pushed, merged, tagged or deployed.

**Stopping point:** F2a ends here. Registration, result recording, the E4
workflow fix, the axe dependency decision and every browser/human case belong to
the coordinator and later lanes.

## 11. Coordinator registration and revalidation — 2026-12-27

This section records the authorized coordinator batch on
`integration/v1-staging-candidate`; it does not alter the accepted F2a handoff
above or claim any browser/manual/owner acceptance.

- **Registered exactly nine non-performance cases/suites** from §6.3 with their
  exact definitions and milestones: `ci-workflow` / `CI-WORKFLOW-INTEGRITY`,
  `secrets` / `SECRETS-HYGIENE-SCAN`, `privacy-parity` /
  `PRIVACY-DISCLOSURE-PARITY`, `a11y-dom` / `A11Y-DOM-CONTRACT`, `a11y-contrast`
  / `A11Y-CONTRAST-TOKENS`, `a11y-motion` / `A11Y-REDUCED-MOTION`,
  `postgres-http` / `PG-INQUIRY-HTTP-E2E`, `postgres-operations` /
  `PG-OPERATIONS-RECOVERY`, and `analytics` / `ANALYTICS-001`. Existing suites,
  IDs, severity, release relevance, evidence rules and shared-suite coverage were
  preserved. W5 only was applied to existing definitions: `postgres.requiresPath`
  became `node_modules/@embedded-postgres/linux-x64/native/bin/initdb`; W1/W3/W6/W7
  were left unchanged.
- **Registry after registration:** `npm run qa:validate` returned
  `Registry OK: 40 tests (12 manual), 24 suites, 40 unique ids.` The tenth case,
  `PERF-BUNDLE-BUDGET`, was deliberately not registered: its ceilings remain
  proposed and unapproved. `node scripts/qa.ts run --only perf-budget --dry-run`
  returned exit 2 (`Unknown selection: perf-budget`), and no performance PASS was
  recorded.
- **Performance remeasurement and budget proposal:** `node
  scripts/audit-documents.ts --check=perf` on the candidate build measured
  214,339 B worst-case client JS (15 documents: `/fa`, `/en`, `/ar` × `/`,
  `/services`, `/about`, `/contact`, `/privacy`; work routes/slugs 177,330 B),
  17,868 B CSS on all 27 localized documents and 113,452 B fonts (six WOFF2
  faces). F2a's 32,768 B CSS ceiling is +89.38 % over the old 17,303 B baseline
  (+83.39 % over current), not the prose's ~15–30 %. Coordinator recommendation:
  JS 245,760 B (+14.66 % current), CSS 20,480 B (+14.62 % current, tighter than
  the proposed 32,768 B), fonts 147,456 B (+29.97 %); optional stricter font
  131,072 B (+15.53 %) is documented but not recommended. Exact proposed
  `perf-budget` suite/case JSON, measurements and blank owner decision block are
  in `docs/QA-PERF-BUDGET-PROPOSAL.md`. Approval would bring the registry to
  **41 cases / 25 suites / 41 unique ids**; `scripts/audit-documents.ts`
  `PROPOSED_BUDGETS` currently carries only the recommended unapproved values for
  the unregistered guard.
- **Minimal harness fix:** `tests/unit/qa-fixtures.ts` `tempRoot()` now honors an
  existing `process.env.TMPDIR` before the `/tmp/opencode` fallback, because that
  directory is owned by another user in this environment and the QA self-tests
  otherwise failed on `EACCES`. No test was skipped or weakened.
- **Validation run from clean commits:** `npm run qa:validate` (40/24/40);
  `npm run lint`; `npm run typecheck`; `npm test` (41 files / 456 tests);
  `npm run build` (35 static pages); `npm run verify:reference`;
  `node scripts/audit-ci-workflow.ts` (PASS on `.github/workflows/ci.yml`);
  `node scripts/audit-documents.ts --check=all` (PASS on 27 localized documents;
  a11y/analytics/perf guards all clean); `python3 -m unittest discover -s scripts
  -p 'test_*.py'` (29 tests); `python3 docs/parallel/check-plan.py` (40 tasks).
- **Clean-tree QA records:** commit `5c1e865` registers the nine cases/suites and
  documentation; `32848cc` fixes the fixture temp root; `4b0e78d` records the 20
  non-opt-in automated PASS results from `32848cc`; `222275d` records the three
  disposable PostgreSQL opt-in suites from `4b0e78d` (`PG-INQUIRY-INTEGRATION`
  19.4 s, `PG-INQUIRY-HTTP-E2E` 19.9 s, `PG-OPERATIONS-RECOVERY` 9.1 s). Final
  status for the 40 registered cases: **23 PASS / 0 FAIL / 1 BLOCKED / 5 STALE /
  11 NOT_RUN** (28 automated, 12 manual), release readiness **NO**. Remaining
  STALE are the five pre-existing browser matrices; `MANUAL-FIREFOX-GLASS` is
  BLOCKED and the other eleven manual cases have no result. No `next-server`,
  `postgres` or listener process and no `.local/test-pg-*` cluster remained.
- **Hosted CI and boundaries:** pushed baseline
  `d3747c7beea8a9a52eda42e6cd6aadc7cd23fcdd` passed hosted GitHub Actions `CI`
  run `52003159311` (push, run_number 23, success). The later commits above and
  the documentation reconciliation remain local-only and unpushed. Native
  browser/human-language review, hosted Runflare routing/TLS, real deployed
  inquiry-to-DB verification and analytics acceptance remain unverified/open;
  public intake and indexing remain disabled. No push, merge, deploy, owner or
  legal acceptance occurred in this batch. The docs commit changes `docs/**`, so
  `SECRETS-HYGIENE-SCAN` is re-run from the clean docs commit and that result is
  committed separately.
