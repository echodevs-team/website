# ECHO-103 — CI foundation

2026-11-04; updated 2026-12-19. **DONE — implementation, local verification and hosted acceptance are complete.** GitHub Actions `CI` run `50546043718` (job `155964330043`) on `feat/echo-103-ci` at `5bd815130bf1959a3b74c3656bcd87a9c026d69e` completed **success**, including the hosted failure-propagation step with intentional lint exit 1 and typecheck exit 2. No application, architecture, visual, prototype, package-script or lockfile changes were made by ECHO-103.

**2026-12-20 addendum (ECHO-211 — implementation, local verification and hosted acceptance complete):** the workflow runs the standalone hosted-inquiry test suite and its negative failure-propagation helper as two separate blocking steps. Hosted run `50587953745` (job `156095305788`) on `feat/echo-211` at `9de52ec` completed **success** with both steps passing. See [ECHO-211 standalone hosted-inquiry coverage](#echo-211-standalone-hosted-inquiry-coverage-2026-12-20) below.

## Workflow

`.github/workflows/ci.yml`:

- One `ubuntu-24.04` GitHub-hosted job, 15-minute timeout; branch pushes (not tags), ordinary `pull_request`, manual `workflow_dispatch`. No path filter that could leave a required check permanently pending.
- Concurrency cancels obsolete runs for the same workflow/PR/ref; no scheduled work or self-hosted runner.
- Node **24.21.0**, bundled npm **11.19.0**. Official Node release index confirms that pairing; local version guards also pass. No global npm/system installation needed. Keep the pin/guards synchronized with future reviewed runtime upgrades.
- Official actions resolved from GitHub release/tag metadata and their pinned action manifests reviewed: checkout **v7.0.1** at `3d3c42e5aac5ba805825da76410c181273ba90b1`; setup-node **v7.1.0** at `949feb2413d6458794dcd2491c4babbbce0c15c1`. Both actions use Node 24. No floating tag or extra validation/cache action.
- setup-node caches **npm downloads** with `package-lock.json` as the dependency key. `npm ci` always runs; neither node_modules nor `.next` is cached/restored.
- Steps: version guards, `npm ci --ignore-scripts --no-audit --no-fund`, `npm run lint`, `npm run typecheck`, `node scripts/check-ci-failures.mjs`, `npm test`, `node --test tests/standalone/inquiry-hosted.test.mjs`, `node scripts/check-standalone-ci-failures.mjs`, `npm run build`, then the QA registry and reference guards (`npm run qa:validate`, `npm run verify:reference`) in one multi-line step. Commands use ordinary failure exits and default success dependencies; no continue-on-error, catch/ignore, `|| true` or fail-open wrapping. Explicit Bash shell uses Actions' fail-fast/pipefail behavior. The guards and the failure-propagation checks are ordinary blocking steps, not warnings, and they are reached on every push and `pull_request` run because there is no path filter or extra job condition.
- `scripts/check-ci-failures.mjs` now runs as a blocking CI step. It copies only an explicit source/config allowlist into its own disposable directory, links the installed dependencies for reads, injects deliberate lint and type errors, and requires the same `npm run lint` / `npm run typecheck` scripts used above to exit nonzero with the expected diagnostics before removing the copy. A passing hosted job therefore proves intentional lint/type failures propagate on the hosted runner, while the preceding lint/typecheck steps remain blocking.
- `CI=true`, `NEXT_TELEMETRY_DISABLED=1`. No browser/DB/audit-service job or deploy; those are not this task. HTTP smoke remains available locally but is not presented as browser testing.

## Security choices

Only `contents: read` requested; other workflow token permissions are not elevated. Checkout does not persist credentials, run destructive pre-fetch cleaning or modify global safe-directory config; the job uses a fresh GitHub-hosted runner. No submodule/LFS checkout requested. No custom secrets, registry authentication, OIDC, write permission, artifact upload, privileged command, container/service or external-party notification. The platform's short-lived read token is used only through normal official checkout/setup actions, not copied into shell commands or files by project steps.

No `pull_request_target`, workflow_run privilege bridge or interpolation of untrusted PR text into run scripts. No application code, inquiry data or credentials are transmitted by local validation; public action metadata/schema/Node release reads were the only CI-tooling lookups.

Lifecycle scripts stay disabled on install. Existing lockfile install-script flags on optional watcher/SWC/fsevents packages were reviewed; packaged native binaries work locally. No dependency or package-manager changes. Existing ESLint 9 deprecation, dev minimatch override and experimental global-not-found limitation remain as documented in P1-FOUNDATION; not silently fixed/expanded as part of CI.

## Local verification evidence

The original workflow commands were run with `CI=true NEXT_TELEMETRY_DISABLED=1` on 2026-11-04:

| Check | Actual result (2026-11-04) |
|---|---|
| Node/npm equality guards | PASS: v24.21.0 / 11.19.0 |
| Clean `npm ci --ignore-scripts --no-audit --no-fund` | PASS, 409 packages; existing ESLint deprecation warning |
| `npm run lint` | PASS, zero warnings/errors |
| `npm run typecheck` | PASS, Next typegen + tsc |
| `npm test` | PASS, 1 file / 6 tests |
| `npm run build` | PASS, three prerendered locale pages; existing experimental globalNotFound notice |
| `TMPDIR=/tmp/opencode node scripts/check-ci-failures.mjs` | PASS: lint exit **1**, expected `@typescript-eslint/no-explicit-any`; typecheck exit **2**, expected `TS2322` |
| Temporary cleanup/source preservation | PASS: no fixture in project src, no `echo-ci-negative-*` directory left; no application/config/lockfile diff |
| Artifact tracking | `git ls-files -- .next out coverage node_modules` empty; .next/BUILD_ID, node_modules lock, out/coverage paths match ignore rules; nothing staged |

`scripts/check-ci-failures.mjs` is dependency-free test infrastructure, not application code. It copies only an explicit source/config allowlist into its own mkdtemp directory, symlinks installed project dependencies for reads, inserts each fixture in the copy and calls the **same** npm lint/typecheck scripts as CI. Expected diagnostics and nonzero normal exits are required: a crash, timeout or unrelated missing-config failure does not count as success. The helper removes its owned directory in finally, including generated .next and the dependency symlink without following its target. It never edits working-tree application files or copies `.env`, `.git` or reference assets. Install dependencies before running it. On other systems, omit TMPDIR to use the ordinary local temp directory; Windows-specific behavior was not tested.

### 2026-12-19 update

- Re-ran `TMPDIR=/tmp/opencode node scripts/check-ci-failures.mjs` from the clean checkout: PASS, lint exit 1 with `@typescript-eslint/no-explicit-any`, typecheck exit 2 with `TS2322`; disposable copy removed.
- `node scripts/audit-ci-workflow.ts`: PASS, `.github/workflows/ci.yml` satisfies every reviewed rule, including the required `qa:validate` and `verify:reference` steps added at `9afc551`.
- `python3 docs/parallel/check-plan.py`: PASS, 40 tasks; planning metadata and local links valid.
- The workflow now executes the failure-propagation helper as a hosted step; no `continue-on-error`, interpolation or fail-open wrapping was added.

## ECHO-211 standalone hosted-inquiry coverage (2026-12-20)

Implementation, local verification and hosted acceptance are complete. Run `50587953745` (job `156095305788`) on `feat/echo-211` at `9de52ec` succeeded with both steps passing; ECHO-211 is marked complete in `ROADMAP.md`.

Two separate blocking steps were added after `Unit tests` and before `Production build`:

1. `Standalone hosted-inquiry tests` — `node --test tests/standalone/inquiry-hosted.test.mjs`. The suite uses only loopback-only HTTP fixtures, synthetic test values, a local stub backend/ingress pair and a temporary OpenSSL CA that is removed in its `after` hook. It requires no hosted database, staging/production endpoint, custom secret or application environment file; it preserves strict TLS/pinned-CA/hostname validation and signed-ingress/header-stripping/trusted-peer checks.
2. `Standalone failure propagation check` — `node scripts/check-standalone-ci-failures.mjs`. The helper copies only the standalone test and its two local modules (`src/lib/db/managed-tls.mjs`, `scripts/inquiry-ingress.mjs`) into disposable directories, injects five targeted regressions (managed-TLS refusal, signing key, origin rejection, supplied identity header stripping, trusted-proxy-peer enforcement), requires `node --test` to exit nonzero with the expected failure diagnostics, and removes each copy. It never edits project source, reads `.env`/`.git` or contacts external services. It runs with the workflow's default environment and ordinary failure exit, so a regressed expectation fails the hosted job.

`scripts/audit-ci-workflow.ts` (`CI-REQUIRED-GUARD`) now requires both ECHO-211 commands in the workflow; `tests/unit/audit-guards.test.ts` covers removal of each guard. Local verification on 2026-12-20:

| Check | Actual result |
|---|---|
| `node --test tests/standalone/inquiry-hosted.test.mjs` | PASS, 6/6 tests |
| `TMPDIR=/tmp/opencode node scripts/check-standalone-ci-failures.mjs` | PASS, 5/5 negative cases; no leftover temp copies |
| `node scripts/audit-ci-workflow.ts` | PASS |
| `npx vitest run tests/unit/audit-guards.test.ts` | PASS, 21 tests |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm test` | PASS, 41 files / 455 tests |

Hosted acceptance evidence (2026-12-20): GitHub Actions `CI` run `50587953745` (job `156095305788`, push on `feat/echo-211` at `9de52ecd1f21ce5d7c468d48d9d03d707054ac78`) completed **success**, with all 16 job steps successful. The `Standalone hosted-inquiry tests` log records 6 tests / 6 pass / 0 fail across the managed-TLS, signed-ingress/header/trusted-peer and bounded-request cases. The `Standalone failure propagation check` log records `PASS negative standalone managed-TLS refusal: exit 1`, `PASS negative standalone signing: exit 1`, `PASS negative standalone origin rejection: exit 1`, `PASS negative standalone header stripping: exit 1`, `PASS negative standalone trusted peer: exit 1`, and `Removed disposable standalone negative-check copies; project source was not edited`. No custom secret, hosted DB, staging/production endpoint or credential was used.

Focused clean-tree QA at `9de52ec` ran the full non-opt-in automated QA suites and recorded 14 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN; the 13 newly recorded tests include `BUILD`, `LINT`, `TYPECHECK`, `UNIT-SUITE` (41 files / 455 tests), `REFERENCE-INTEGRITY`, `HTTP-SMOKE`, typography and SEO suites. Records were appended to `qa/results/automated.jsonl` and committed as `f3e2b55`. Remaining STALE/BLOCKED/NOT_RUN entries are the pre-existing browser/manual/release gates.

## Hosted acceptance

The repository remote is `https://github.com/echodevs-team/website.git`. Observed GitHub Actions `CI` runs before this branch:

- `8ad7b9a323113afde80caae8ed1ae64f78f73e9a` (`main` after PR #1 merge): push run `50541985294` — completed / success.
- `ea413d85b7e09c1596613ef378002f97ae510708` (PR #1 head): push run `50460113678` and pull_request run `50463306246` — both completed / success.
- `f810c0ee977259c454e1288ac98aad58c7b75734` (`main` before PR #1): push run `46597202724` — completed / success.

Hosted verification of the failure-propagation step was observed on `feat/echo-103-ci`:

- `5bd815130bf1959a3b74c3656bcd87a9c026d69e` (`ci(ECHO-103): wire failure propagation check into CI`): push run `50546043718`, job `155964330043` — completed / **success**. Steps 1–11 all succeeded: checkout, Node/npm setup and version guards, locked install, ESLint, TypeScript, **Failure propagation check**, unit tests, production build, QA registry and reference guards. The hosted step log records `PASS negative lint: exit 1, expected @typescript-eslint/no-explicit-any` and `PASS negative typecheck: exit 2, expected TS2322`.
- Focused clean-tree QA at `5bd8151`: `BUILD`, `LINT`, `REFERENCE-INTEGRITY`, `TYPECHECK` and `UNIT-SUITE` (41 files / 455 tests) all PASS; records appended to `qa/results/automated.jsonl` and committed as `02a345c`.

Hosted verification of ECHO-211 was observed on `feat/echo-211`:

- `9de52ecd1f21ce5d7c468d48d9d03d707054ac78` (`ci(ECHO-211): run standalone hosted-inquiry tests in CI`): push run `50587953745`, job `156095305788` — completed / **success**. All 16 job steps succeeded, including step 10 `Standalone hosted-inquiry tests` (6/6 PASS) and step 11 `Standalone failure propagation check` (5/5 injected regressions exited 1 with expected diagnostics; disposable copies removed).
- Clean-tree QA at `9de52ec`: full non-opt-in automated suites recorded 14 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN; records appended to `qa/results/automated.jsonl` and committed as `f3e2b55`.

Hosted verification of the combined integration candidate was observed on `integration/v1-staging-candidate`:

- `d3747c7beea8a9a52eda42e6cd6aadc7cd23fcdd` (`test(integration): add local inquiry browser rehearsal and staging checklist`): push run `52003159311` (run_number 23) — completed / **success**. This is the pushed baseline; later local F2a QA-registration/revalidation commits (`5c1e865`, `32848cc`, `4b0e78d`, `222275d` and documentation follow-up) remain unpushed and have no hosted run claim. The workflow definition was not changed by that batch, and `node scripts/audit-ci-workflow.ts` PASS on the reviewed workflow. Hosted Runflare routing/TLS and deployed inquiry-to-DB verification remain unverified by CI or any other check.

No disposable failing branch or PR was created; the deliberate lint/type fixtures run inside the passing CI job through `scripts/check-ci-failures.mjs`.

## Files / stopping point

Created `.github/workflows/ci.yml`, `scripts/check-ci-failures.mjs`, `docs/CI.md` originally; updated `README.md`, `ROADMAP.md`, `docs/ARCHITECTURE.md`. On 2026-12-19 the workflow gained the hosted failure-propagation step, post-merge tracking was reconciled, hosted run `50546043718` was observed and ECHO-103 was marked complete. On 2026-12-20 ECHO-211 added `.github/workflows/ci.yml` standalone hosted-inquiry test and negative failure-propagation steps, `scripts/check-standalone-ci-failures.mjs`, the `audit-ci-workflow` guard and `audit-guards` tests, updated documentation, observed hosted run `50587953745` and marked ECHO-211 complete. No .gitignore change was needed; build outputs were already excluded. Package/lockfile and application source unchanged by ECHO-103/ECHO-211.

`tests/standalone/inquiry-hosted.test.mjs` is executed by the hosted pipeline as separate blocking steps and verified in run `50587953745`. Next implementation recommendation: owner-side browser acceptance gates or the next authorized roadmap task, subject to fresh authorization.
