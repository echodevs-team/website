# NOW — current execution, not authorization

**Active mode: `SINGLE_AGENT` on `integration/v1-staging-candidate`.** Follow
[`AGENTS.md`](../../AGENTS.md#development-modes) for batch ownership and independent
review. The parallel scheduling and assignments below are inactive until
explicit owner reactivation; the task dependencies, evidence and acceptance
criteria remain applicable. ECHO-408 and R01–R03 are **PARTIAL**; R04–R07 stay
**OPEN**. The independent reviewer accepted R02's new HTTP concurrency evidence;
R03 evidence awaits independent review. R01 provider verification
and R03 ingress/recovery acceptance require owner decisions and staging access.

> **2026-12-27 launch-content update and lightweight content admin (local; runtime-validated 2026-12-28):**
> on `integration/v1-staging-candidate` (starting from `9699917`, committed
> locally as `55245bd` and `964cc4f`, not pushed), the owner-approved launch-content update
> replaces the three concept/demo studies with GraphDesk as an internal product
> under active development, publishes the approved public email
> `echodevs.team@gmail.com`, wires Home/Work/About/Contact/footer to published
> content records, and adds a lightweight owner-only content admin over
> PostgreSQL for portfolio/team/contact content and WebP images (no inquiry
> read/admin access, no default accounts; [`CONTENT-ADMIN.md`](../CONTENT-ADMIN.md),
> [`DECISIONS.md`](../DECISIONS.md), [`LAUNCH-CONTENT-MATRIX.md`](../LAUNCH-CONTENT-MATRIX.md)).
> Public reads use separate published-only views/roles; drafts stay out of pages,
> metadata, sitemap and public media; `INQUIRIES_ENABLED=false`, preview
> `noindex, nofollow` and empty sitemap defaults are unchanged.
> **Initial verification limitation (2026-12-27, superseded below):** the
> earlier source-only session had no `node`/`npm` toolchain, so runtime checks
> were not run; implementation was PARTIAL pending fresh checks.
> **Runtime validation addendum (2026-12-28, local loopback/disposable only):**
> with Node v24.22.1/npm 11.19.1 and installed WebKitGTK/Xvfb, `npm run lint`,
> `npm run typecheck`, `npm test` (45 files / 498 tests), `npm run build`,
> `npm run test:http` (18 localized documents / 62 unique destinations plus
> localized 404 and robots/sitemap checks), `npm run test:content-admin`
> (2 files / 14 tests: migration 003 from inquiry-only schema, role separation,
> admin auth/CSRF/rate-limit/CRUD/media/draft privacy/inquiry isolation; database
> log privacy), `npm run test:inquiries -- --http` (45 passed / 9 skipped tests;
> log privacy), `npm run test:operations` (14 tests; log privacy) and
> `npm run rehearse:content-admin` (WebKitGTK/Xvfb login -> draft privacy -> edit
> -> publish -> FA/EN/AR public pages -> sign out; persistence, session
> revocation, HTTP/DB log privacy and cluster removal) all **passed**. Runtime
> fixes covered the proxy work-slug/invalid-locale 404 preflight, dynamic
> `robots.ts`, `sharp` type imports, admin login refresh and a stale `/work`
> smoke assertion. QA registry adds `postgres-content-admin` and
> `browser-content-admin` suites/cases; legacy browser audits were retargeted to
> the current owner-approved routes/Work groups. The clean-tree
> `npm run qa:run -- --include-opt-in` run at `d10296b` recorded **31 PASS /
> 0 FAIL / 1 BLOCKED / 0 STALE / 11 NOT_RUN** across 43 cases / 26 suites
> (`qa/results/automated.jsonl`, commit `4bdd8a5`); the blocked/manual cases
> remain human gates. ECHO-408 remains **PARTIAL**: owner facts
> (team members, GraphDesk details, optional channels), native FA/AR and
> editorial EN copy review, legal/privacy/retention, hosted/managed-TLS role
> provisioning, browser/mobile/accessibility acceptance and mandatory V1 private
> analytics remain open/blocked; no push, deploy, main merge, public intake,
> indexing or analytics change occurred.

> **2026-12-27 launch-first priority addendum:** the owner set launch-first
> sequencing for the shortest path to a controlled V1 launch: (P0)
> owner-verified FA/EN/AR launch content (real facts or explicit omission/hiding;
> concepts are never relabeled as client work), (P0) real inquiry persistence and
> operational lead access, (P0) staging and launch-critical
> security/privacy/HTTPS/mobile/navigation/functionality/real-content/rollback/backup
> readiness, and (P0) owner approval plus controlled main-domain launch
> (`echodevs.ir` is the owner-named target only; DNS/TLS/hosting ownership and
> authorization remain unverified). Post-launch/lower priority: nonessential
> performance-budget work, cosmetic polish, optional QA expansion and
> optimization. `PERF-BUNDLE-BUDGET` remains proposed/deferred (neither
> approved/completed nor rejected), and existing automated checks and essential
> safety/functional acceptance remain mandatory. **Mandatory V1 private analytics
> remains a launch blocker** under current `SCOPE.md` §8.4/§12.1 and the approved
> analytics decision until implemented/verified with approved privacy terms or
> changed by a separate recorded owner scope decision; no tracking, provider,
> dependency or disclosure change is authorized or present. Public-content audit
> (46-row matrix), owner questionnaire and shortest launch-critical sequence:
> [LAUNCH-CONTENT-MATRIX](../LAUNCH-CONTENT-MATRIX.md). Lane states and QA
> records below are unchanged by this planning-only update: existing READY/NEXT
> and BLOCKED/PARTIAL states remain dependency-accurate, while this sequence
> governs prioritization; no checkbox, approval, QA result or authority is added.

> **2026-12-19 post-merge addendum:** PR #1 merged `staging/hosted-inquiries`
> (base `f810c0e`) into `main` as `8ad7b9a323113afde80caae8ed1ae64f78f73e9a`
> with the candidate tree unchanged. The integrated hosted-inquiry staging
> candidate (`docs/INQUIRY-HOSTED-STAGING.md`) adds optional managed-TLS
> DB/readback, reader-only operator mode, signed ingress and
> standalone/local-fixture validation. It is not deployed, leaves
> `INQUIRIES_ENABLED=false`, records no staging QA acceptance PASS, and does not
> change lane states, estimates or approvals: D2/D3/D4, E1a/E2/E3/E4,
> ECHO-603/606/607/702/703/705 and G1 remain BLOCKED/PARTIAL. Hosted CI has
> completed successfully on `main` (`8ad7b9a` push run `50541985294`; earlier
> runs `46597202724`, `44535642677`, `43871539440`, `43756483503`). On
> `feat/echo-103-ci`, hosted run `50546043718` (job `155964330043`, commit
> `5bd8151`) passed with the failure-propagation step executing deliberate lint
> exit 1 / typecheck exit 2, completing ECHO-103; focused clean-tree QA at
> `5bd8151` recorded five PASS results (`BUILD`, `LINT`, `REFERENCE-INTEGRITY`,
> `TYPECHECK`, `UNIT-SUITE` 455 tests; status 12 PASS / 0 FAIL / 1 BLOCKED /
> 7 STALE / 11 NOT_RUN). ECHO-211 now adds two separate blocking steps for the
> standalone hosted-inquiry tests and their negative failure-propagation helper;
> local verification passed (standalone 6/6, five injected regressions failing
> as expected, lint/typecheck and 41 files / 455 unit tests PASS). Hosted run
> `50587953745` (job `156095305788`, commit `9de52ec`) verified both steps
> successfully, so ECHO-211 is marked complete. Clean-tree automated QA at
> `9de52ec` recorded 14 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN
> (`qa/results/automated.jsonl`, commit `f3e2b55`).
> **Local integration candidate (2026-12-25):** `integration/v1-staging-candidate`
> (isolated worktree, based on verified `origin/main` `a3c3ef6`) merges
> `origin/review/visual-integration` (`0653a7c`) and `origin/feat/echo-211`
> (`c7f982a`) without rewriting their history; only `ROADMAP.md` conflicted
> (reconciled alongside deployment/QA documentation). The combined candidate is
> local-only: not merged into `main`, not pushed and not deployed.
> Verification on the combined candidate passed locked install (`npm ci
> --ignore-scripts --no-audit --no-fund`), lint, typecheck, unit tests (41 files
> / 456 tests), production build (35 static pages), HTTP smoke (27 documents /
> 73 destinations), `qa:validate` (31 tests / 12 manual / 15 suites), reference
> integrity, standalone hosted-inquiry tests (6/6), standalone failure
> propagation (5/5), CI failure propagation (lint exit 1 / typecheck exit 2
> `TS2322`), CI workflow audit, plan check (40 tasks) and 29 Python harness tests;
> `6dc14d9` updates `scripts/smoke-http.mjs` hero assertions for ECHO-301 copy.
> Clean-tree `npm run qa:run` at `dbaa964` recorded 13 PASS / 0 FAIL / 1 BLOCKED
> / 6 STALE / 11 NOT_RUN (records committed as `c53e30b`; remaining states are
> pre-existing browser/opt-in/manual/release gates). The local runtime was Node
> v24.22.1 / npm 11.19.1 (workflow pin 24.21.0 / 11.19.0); unit/QA runs used a
> private mount namespace binding a user-writable temp directory over
> `/tmp/opencode` (no repository test changed or skipped). Browser/WebKitGTK and
> PostgreSQL opt-in suites were unavailable/not run in this VM.
> `check-ci-failures.mjs` also needed user-owned 0700 temp/SWC cache paths
> because the disposable copy's default SWC cache validation failed before
> reaching the injected type error.
> **Visual-only deployment (2026-12-25):** `review/visual-integration` at
> `0653a7c` was deployed to `test.echodevs.ir`; it returned HTTP 200 with
> `noindex, nofollow`. The web service was subsequently stopped and PostgreSQL
> remained stopped. Owner visual acceptance, `MANUAL-FIREFOX-GLASS` and real
> hosted inquiry-to-DB verification remain pending; no staging/production
> acceptance or QA PASS is recorded. ECHO-109 remains unchecked; the earlier
> isolated `b1/echo-109-homepage-compare` work is preserved and its changes are
> now consolidated on `review/visual-integration`/the local integration candidate.
> No ECHO-109 worktree was modified, and no lane/owner acceptance record was
> otherwise changed.
> **Staging readiness and local browser rehearsal (2026-12-25):** a clean push
> attempt of `2f6e7d0` to
> `origin refs/heads/integration/v1-staging-candidate` failed before transfer
> because this VM has no GitHub HTTPS credentials; no remote branch, PR or
> hosted Actions run exists (API `total_count: 0`), and `origin/main` remains
> `a3c3ef6`. Added `npm run rehearse:inquiry` (loopback-only installed
> WebKitGTK/Xvfb form fill against an ephemeral production server and unique
> disposable PostgreSQL cluster) and the owner/provider readiness checklist in
> `docs/INQUIRY-HOSTED-STAGING.md`. Actual local rehearsal passed three
> localized synthetic submissions, replay-metadata match, unauthenticated
> readback refusal, HTTP/PostgreSQL log privacy and disposable-cluster removal.
> Runflare contract details remain UNKNOWN; route/header-overwrite/trusted-peer/
> backend-isolation, hostname/CA-verified staging TLS, migrations and separate
> writer/reader grants, staging cleanup/rollback and D5 plus owner privacy/retention decisions remain
> open. Public intake and indexing stay disabled; no lane state or acceptance
> changed.
> **Coordinator F2a registration/revalidation (2026-12-27):** on
> `integration/v1-staging-candidate`, the coordinator registered the nine
> non-performance F2a Tier 1 cases/suites from the accepted F2a handoff §6.3
> (`CI-WORKFLOW-INTEGRITY`, `SECRETS-HYGIENE-SCAN`, `PRIVACY-DISCLOSURE-PARITY`,
> `A11Y-DOM-CONTRACT`, `A11Y-CONTRAST-TOKENS`, `A11Y-REDUCED-MOTION`,
> `PG-INQUIRY-HTTP-E2E`, `PG-OPERATIONS-RECOVERY`, `ANALYTICS-001`; existing
> IDs/suites/severity/evidence rules preserved) and reconciled the existing
> `postgres` suite `requiresPath` to the pinned `initdb` binary. Registry:
> **40 cases (28 automated, 12 manual) / 24 suites / 40 unique ids**;
> `qa:validate` PASS. `PERF-BUNDLE-BUDGET` remains **unregistered** pending owner
> approval; remeasurement is 214,339 B JS / 17,868 B CSS / 113,452 B fonts, with
> recommendation JS 245,760 B (+14.66 %), tighter CSS 20,480 B (+14.62 %) and
> fonts 147,456 B (+29.97 %); exact proposed JSON/decision is in
> `docs/QA-PERF-BUDGET-PROPOSAL.md` (would be 41 cases / 25 suites). Clean-tree
> QA at `32848cc` recorded the 20 non-opt-in automated PASS; at `4b0e78d` the
> three PostgreSQL opt-in suites passed from disposable clusters
> (`PG-INQUIRY-INTEGRATION`, `PG-INQUIRY-HTTP-E2E`, `PG-OPERATIONS-RECOVERY`),
> yielding **23 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN**, release
> readiness **NO**. Local commits (unpushed): `5c1e865` registry/docs/perf
> proposal, `32848cc` QA fixture `TMPDIR` fix, `4b0e78d` automated records,
> `222275d` PostgreSQL records. Hosted CI on pushed baseline `d3747c7` passed
> (run `52003159311`, success); the branch remains unmerged and undeployed.
> Browser matrices/human review, hosted Runflare/TLS and deployed inquiry-to-DB,
> analytics acceptance and the performance-budget/axe decisions remain open;
> public intake and indexing stay disabled.

Reviewed **2026-11-23**, planning baseline **`59376c5`**; implementation/QA
baseline **`cd29dbe31304020b6fac0d809711beedba67b1bc`** (C1a accepted and
integrated). Planning-only changes do not complete development tasks. Recompute
after each accepted change using
[the coordinator refresh procedure](README.md#repeatable-coordinator-refresh).
**Post-merge reconciliation 2026-12-19:** `origin/main` is `8ad7b9a` (PR #1
integrated managed-TLS client/operator readback, signed ingress, standalone
tests and runbook); the application source now includes `src/lib/db/client.ts`,
`src/lib/db/managed-tls.mjs` and the inquiry scripts, superseding the
"unchanged since `88d123f`" historical note. Verification bullets below remain
dated to their stated revisions; recompute QA01 rather than assuming freshness.

## CURRENT

- Coordinator: **C1a accepted and integrated.** C1a arrived as a regenerated
  `git format-patch` and was applied with `git am --3way` as `59376c5`, authored
  `b41e579cb718afc1a8eebbb61ee631f22e08a1ec` by `azhidev`; author identity and
  author date are preserved. Transfer integrity was verified first: SHA-256
  `7d0bade0…abf68357` and stable patch id `d7678684…42fdc181a2`, one file,
  `docs/parallel/handoffs/C1a.md`. Agent 2's `parallel/c1a` branch never existed in
  this repository; the patch was applied from `/var/tmp`, not merged.
- **C1a DONE (review packet):** [`docs/parallel/handoffs/C1a.md`](handoffs/C1a.md)
  inventories all 27 localized routes, names five obsolete claims in the
  2026-11-14 owner packet, and registers **13 findings — 2 BLOCKER (release),
  1 HIGH, 3 MEDIUM, 7 LOW** — plus eight owner questions and per-locale reviewer
  packets. It rewrites no copy, changes no application file, records no QA result
  and approves no gate. The coordinator re-verified the findings against `d968f81`
  rather than trusting the handoff: the four measured description lengths
  (304/222/216/216), the `اقرأ نطاق الخدمة` singular CTA at `src/content/about.ts:247`
  and the guard omission of `اقرأ` at
  `tests/unit/localization-parity.test.tsx:115`, the AR concept-term drift, the
  work-title badge suffix, the footer arrow, the region label, the FA/AR
  "opaque UUID" wording and the privacy/analytics statements all match source.
- **The one current copy defect with a clear rule violation** is the Arabic About
  capability CTA in the C1a handoff §8: it is singular `اقرأ نطاق الخدمة`
  while `docs/I18N-TERMINOLOGY.md` §3 requires the plural honorific, and the
  parity guard's singular list omits `اقرأ`. It is distinct from the plural
  navigation label `راجعوا الخدمات` at `src/content/about.ts:307`. Fix is one word
  plus a guard extension, but it needs a native AR decision and was **not**
  applied here.
- **Two BLOCKERs are not preview defects:** the privacy/legal facts blocker
  (controller identity, retention, operators and legal bases unapproved) and the
  analytics-disclosure blocker (“no analytics” must be rewritten in the same
  change that enables analytics). The current “no analytics” text is accurate
  today and must not be softened in advance; both are release gates owned by
  A3/D2/H4/C5.
- **F2a remains as recorded:** F2a arrived as a fast-forward `7fccd96`→`6262a71`
  with authorship preserved (`3bea71f`, `cdede5e`, `a9028f8`, `6262a71`); the
  coordinator review fix `cd29dbe` corrected the secrets guard self-match.
  `parallel/a1` (`a015c8f`), `parallel/d1` (`d84a17a`), `parallel/h1` (`55b8422`),
  `parallel/f1` (`d78926b`) and `parallel/f2a` (`6262a71`, one fix behind `main`)
  remain preserved. **No lane is active on `main` and no environment lease is
  held here.**
- **Independent coordinator verification at the integrated revision:** `npm run
  lint`, `npm run typecheck`, `npm test` (38 files / 420 tests) and `npm run
  build` all exit 0; `npm run test:inquiries` 39 passed / 1 skipped,
  `npm run test:inquiries -- --http` 40/40, `npm run test:operations` 14/14, each
  with the database log privacy check; `node scripts/audit-documents.ts
  --check=all` passes all 27 documents with no surviving `next-server`;
  `node scripts/audit-secrets.ts` passes 259 tracked text files and 13 build
  outputs after `cd29dbe`; `node scripts/audit-ci-workflow.ts` reports exactly
  the two expected `CI-REQUIRED-GUARD` failures. Runner selection now explains
  opt-in matches for both `--only postgres` and `--only PG-INQUIRY-INTEGRATION`
  and still rejects `--only nope`.
- **Review findings recorded, not hidden:** the secrets self-match was a real
  defect and is fixed at `cd29dbe`; the proposed CSS ceiling is 32,768 B against
  a measured 17,303 B, i.e. ~89 % headroom rather than the stated 15–30 %; §6.2's
  "every case also `ECHO-QA01`" is false for `PG-INQUIRY-HTTP-E2E`,
  `PG-OPERATIONS-RECOVERY` and `ANALYTICS-001` (only `UNIT-SUITE` carries it in
  the shipped registry); the HTTP test still spawns `next start` without a
  process group, which was clean on every observed run but remains a robustness
  gap against a hard kill. The registry proposal itself was merged into a copy
  and validates as **41 tests / 25 suites / 41 unique ids**, no collisions.
- **Registration and official revalidation are pending, not done.**
  `qa/registry.json` and `qa/evidence/**` are unchanged. The 10
  approved definitions and their 10 suites remain a proposal; the budgets stay
  PROPOSED and unapproved; `PG-INQUIRY-INTEGRATION` is still NOT_RUN in QA01 even
  though its disposable-database suite passes. `qa/results/automated.jsonl` now
  contains the 2026-12-19 focused automated run at `5bd8151` (`BUILD`, `LINT`,
  `REFERENCE-INTEGRITY`, `TYPECHECK`, `UNIT-SUITE` all PASS). `CI-WORKFLOW-INTEGRITY` is still
  unregistered; the two steps the guard requires (`qa:validate` and
  `verify:reference`) were added to the workflow at `9afc551`, and
  `node scripts/audit-ci-workflow.ts` now passes locally, but registration stays
  pending the coordinator batch and must not be replaced with a fabricated PASS.
- QA01 is authoritative at `cd29dbe`: **7 PASS / 0 FAIL / 1 BLOCKED /
  11 STALE / 12 NOT_RUN**. The freshness drop from 14/4 at `d5c78b1` is the
  designed effect of adding files under watched paths: `LINT`, `TYPECHECK`,
  `UNIT-SUITE`, `BUILD`, `HTTP-SMOKE`, `REFERENCE-INTEGRITY` and
  `HARNESS-EVIDENCE-METADATA` now need re-recording from a clean commit. It is
  not a new failure. Release readiness remains **NO**;
  `MANUAL-FIREFOX-GLASS` is BLOCKED by the recorded environment and the
  release/legal/origin/owner cases are still NOT_RUN.
- **F1 disposition unchanged:** 10 candidates remain approved for registration
  once their definitions and budgets are confirmed, 1 waits on an explicit
  axe-equivalent dependency decision, 29 are mandatory but blocked on
  D2/E1a/E2/E3/E4 or H2/H3, and 3 are optional. F2a delivered the ten
  definitions; the coordinator has not registered them.
- No E1a/E2 provisioning, deployment, registration, external action or purchase
  is authorized by this plan.

## READY — dependency-eligible, assignable now

Dependency-eligible means every prerequisite is DONE. It is **not** authorization.
Ranking follows the refresh procedure — owner/provider roots first, then quality
baseline, then shortest ready work — with raw fan-out as a tie-break; any override
is stated in the row.

**No dependency-eligible task is assignable in this environment right now.** C1a
was the last such task and it is DONE. Every remaining root needs either an owner
answer or a human resource no agent can supply, so both agents are idle until one
of those arrives; that is a genuine stall, not a scheduling choice.

| Rank | Lane / candidate | Remaining effort | Transitive unlocks / longest chain | Owner input | Exclusive output | Why this rank |
|---|---|---:|---|---|---|---|
| — | C / **C1** | 4–7h | 10 / 60h | **Yes** | reviewer notes, then `qa:manual` records | Dependency met by C1a, but **not assignable**: requires named native FA/AR reviewers and an editorial EN reviewer. C1a supplies the packets (§10) and a triage order that starts with the Arabic About CTA finding |
| — | B / **B1** | 3–5h | 11 / 69h | **Yes** | capture set, then `qa/evidence/**` | Dependency met by B1a, but **not assignable in this environment**: no Firefox/Chromium, no GPU and no approved offline reference asset set. This is an owner-side capture session through the loopback tunnel, not agent work |
| — | A / **A2**, **A3** | 1–3h each | 10 / 57h and 18 / 89h | **Yes** | owner facts and privacy/operator answers | Both are pure owner inputs; no agent can supply public-content facts, retention/consent positions or operator identities. C1a §9 restates the same questions with the exact copy they unblock |
| — | A / **A5** | 1–2h | 21 / 97h | **Yes** | owner decision record | Largest fan-out in the graph, but it *is* the owner's approval of architecture, provider, region, budget, account ownership, RPO/RTO and named operators. Not assignable as research |

**Root set after C1a:** A2, A3, A5, B1 and C1. C1a is DONE and no longer a root;
no dependency edge was added, removed or redirected, and C1's only unmet
prerequisite is now the human reviewer set. **Recommended wave: no agent
development task.** Agent 2's C1a authorization is complete. Agent 1's coordinator
registration/revalidation batch was authorized and executed for the nine
non-performance F2a cases on 2026-12-27 (see addendum); the remaining work is
owner decisions and human/provider evidence, not a new lane. Neither agent may
take C1: native and editorial review is a human deliverable, and an agent-produced
review would be a fabricated acceptance record.

## NEXT — recompute after acceptance, not pre-authorized

**ECHO-408 independent review follow-up (recommended order, not assigned):**
ECHO-408 and R01–R03 are **PARTIAL**; R04–R07 are **OPEN**. The originally reviewed
revision `9512e80c2e73a0bda16b71e02c07e750568be1e0` was pushed before this
registration and passed [hosted CI run 52462555445](https://github.com/echodevs-team/website/actions/runs/52462555445)
on `integration/v1-staging-candidate`; that run did not include disposable
content-admin PostgreSQL integration. Earlier local evidence above is retained.

1. **Batch A — Security and operational hardening:** `ECHO-408-R01` →
   `ECHO-408-R02` → `ECHO-408-R03`. Start with managed TLS policy parity;
   provider verification and ingress validation require separately approved
   staging access. Use disposable fixtures for local regression work.
2. **Batch B — Reliability, lifecycle and CI coverage:** `ECHO-408-R04` through
   `ECHO-408-R07`, after Batch A. Coordinate media cleanup with editor save and
   retry behavior; use hosted CI coverage to retain the new disposable regressions.

See the [source review and acceptance criteria](../CONTENT-ADMIN.md#echo-408-independent-review-findings).
Registration verification: `git diff --check` and
`python3 docs/parallel/check-plan.py` passed (40 existing plan tasks).
`npm run qa:validate` initially could not start because `npm` was missing. After
restoring Node.js 24.21.0 / npm 11.19.0 and reinstalling from the lockfile with
`npm ci --ignore-scripts --no-audit --no-fund`, registry validation passed
(43 cases, 12 manual, 26 suites, 43 unique IDs). This is a registry check, not
an acceptance run for any review finding.
R01 implements the shared TLS policy for content/admin pools and both operator
tools. `PG-CONTENT-MANAGED-TLS` records synthetic TLS and local PostgreSQL
acceptance. The next step is separately authorized provider verification with
the approved hostname, CA and scoped credentials. R02 uses an account revision
and transactional session revocation. `PG-ADMIN-SESSION-REVISION` covers both
commit orders using real HTTP logins and PostgreSQL lock barriers on two
loopback instances, plus the migration and rollback fixtures. The vulnerable
baseline was not executed; the independent reviewer accepted the new HTTP
evidence without closing the finding.
R03 extends `PG-CONTENT-ADMIN-HTTP` for shared limits and recovery across two
loopback instances, with no runtime changes. Independent review, owner-approved
ingress/recovery policy and staging evidence remain open. R04 is still first
in Batch B after Batch A, not authorized by this record.
This changes no lane state and authorizes no deployment, public intake or indexing.

| Lane | Next task | Readiness condition |
|---|---|---|
| A | A2, A3 | Owner supplies the public-content facts and the privacy/operator answers; coordinator accepts proposals |
| A | A5 | Owner answers the architecture/provider/region/budget/account/RPO/operator questions in E1 §8; costs, DNS, TLS and accounts stay separately authorized |
| A | A6 | E1a accepted; owner approves the public HTTPS origin, redirect policy and any indexing authorization (indexing stays off) |
| B | B1 | B1a accepted (satisfied) **and** an owner-side reference/GPU capture path exists |
| C | C1 | C1a accepted (satisfied) **and** named native FA/AR plus editorial EN reviewers; C1a §10 is the packet and its §8 Arabic CTA finding is the first triage item |
| D | D2 | A3 and E1a accepted; retention/backup/operator policies and a real host contract. Must close D1's operator, retention and backup blockers |
| E | E1a | A5 accepted (E1 and D1 satisfied); write the target contract for ingress, database, CI, secrets and access |
| E | E2 | E1a and A6 accepted; staging lease, secrets and synthetic-data cleanup plan approved |
| F | Registry batch (coordinator; not a lane row) | Completed 2026-12-27 for nine non-performance F2a cases (40 cases / 24 suites; 12 manual); `CI-WORKFLOW-INTEGRITY` passed because E4 added the required CI steps; `PERF-BUNDLE-BUDGET` remains unregistered pending owner budget approval |
| F | F2 | B2, C1, D3 and C5 accepted; F2a is DONE (satisfied) |
| F | F3 | B3, C5, D4, E4 and H4 accepted; one exact candidate; staging and lab resources available |
| H | H2 | H1 accepted and the A3 answers plus the twelve analytics decisions exist; no tracker may exist before disclosure and consent decisions |

## BLOCKED — exact root causes

- **A6:** E1a, then owner approval of the public origin, redirects and any
  indexing authorization.
- **B2–B4:** B1 capture and confirmed defect fixes; owner visual acceptance is last
  and cannot be replaced by WebKit software output.
- **C1:** named native FA/AR and editorial EN reviewers. The dependency and the
  review packet are satisfied; this is a human-resource gap, not a technical one.
- **C2–C5:** C1 outcomes, A2 facts, A6 origin, integrated staging and analytics
  verification (H4); the privacy disclosure cannot be finalized early. The C1a §8
  privacy/legal and analytics-disclosure blockers are release conditions recorded
  against C5, not preview defects.
- **D2–D5:** A3 decisions, E1a target and E2 staging; D2 must also close the D1
  operator, retention and backup blockers listed under CURRENT.
- **E1a–E4:** A5, the D1 §4 contract (satisfied), A6 origin and explicit
  external-action authorization for provisioning, staging, TLS, secrets and
  broader hosted/staging verification. The signed ingress component and managed-database
  operator path are now merged preparatory code (`8ad7b9a`), not purchase or
  staging approvals. The `qa:validate` and `verify:reference` CI steps required
  by the guard were added at `9afc551`; hosted failure propagation passed in run
  `50546043718` (completing ECHO-103); ECHO-211 adds separate standalone
  hosted-inquiry test and negative-failure-propagation steps, verified in
  hosted run `50587953745` (job `156095305788`, commit `9de52ec`). E4 still needs migration/deploy/rollback,
  environment and broader hosted/staging checks.
- **F2:** B2, C1, D3 and C5 fixes must land before final human acceptance; F2a is
  satisfied, but the assistive-technology, native-language and cross-engine
  capability is still missing.
- **F3–F4:** integrated E4/D4/H4 work, one exact candidate, staging and lab
  resources, and every manual/owner/legal gate recorded by a real reviewer.
- **H2–H4:** A3 answers plus the analytics product/architecture/retention/consent/
  access/event-scope decisions; H3 then needs E2/D2 and H4 needs E4. The
  coordinator must register approved analytics cases before verification.
- **Release sequence:** full lane table in the README; owner/legal/staging gates
  precede any controlled production action, intake enablement, indexing or
  provisioning.

## Owner approval requested

1. **Performance-budget approval remains requested for `PERF-BUNDLE-BUDGET`.**
   The coordinator registration/revalidation batch was authorized and executed on
   2026-12-27 for the nine non-performance F2a cases/suites, with clean-tree QA
   records (23 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN). The tenth
   case stays unregistered until the owner confirms the three ceilings.
2. Confirm or replace the three PROPOSED performance ceilings. The current
   remeasurement is 214,339 B worst-case client JS, 17,868 B CSS and 113,452 B
   fonts per document (old baseline 213,403 / 17,303 / 113,452 B). F2a proposed
   245,760 / 32,768 / 147,456 B; the CSS ceiling adds ~89 %, not 15–30 %, so the
   coordinator recommends **245,760 B JS (+14.66 %), 20,480 B CSS (+14.62 %),
   147,456 B fonts (+29.97 %)**. Exact proposed JSON/decision:
   `docs/QA-PERF-BUDGET-PROPOSAL.md`.
3. Decide the pending lane F revision. F2a is DONE, so only F3's 12–21 h remains
   from F1's proposal: adopting it takes lane F from 20–34 h to 24–41 h and the
   plan total from 134–235 h to 138–242 h. F2a's delivered implementation is
   estimated at 4–6 h against its 3–5 h row; the coordinator
   registration/revalidation is now done. Completed rows carry 0 remaining hours.
   Nothing has been applied.
4. Answer the open decisions that gate other lanes: **A2** public-content facts,
   **A3** privacy/operator answers, **A5** (architecture A/B/C, provider,
   country/region, monthly ceiling, account/payment owner, RPO/RTO, named
   operators) and then **A6** (origin/DNS/TLS and indexing). C1a §9 restates the
   eight that block copy directly, including Q1 (is the public identity a
   collective, a studio or a legal entity?) and Q3 (which contact channels are
   approved?).
5. Decide the axe-equivalent dependency for `A11Y-AXE-SCAN`; it stays
   unregistered until that decision exists.
6. Supply the two human resources no agent can substitute: an owner-side
   Firefox/Chromium-with-GPU capture session through the loopback tunnel for B1,
   and named native FA/AR plus editorial EN reviewers for C1 and F2. C1 is now
   blocked only on those names; the `اقرأ` → `اقرأوا` fix on `/ar/about` needs a
   native AR confirmation, not an agent guess.

The E1 prices remain planning estimates (≈ $27 / $42 / $69–94 per month, excluding
tax and domain), not quotes, and selecting an option does **not** authorize
purchase, provisioning, deployment, staging or external services. Analytics
remains unapproved beyond its V1 scope decision: choosing a product starts H2, not
deployment.

Stop here. No execution starts from a READY label, commit or this plan alone.
