# Echo Devs V1.0 — dependency-aware coordination

**`MULTI_AGENT` is inactive.** [`AGENTS.md`](../../AGENTS.md#development-modes)
defines the active `SINGLE_AGENT` workflow. Retain the procedures and lane
records below for explicit owner reactivation; they do not assign routine
single-agent work. Existing task IDs, dependencies and acceptance criteria
still apply.

**Reconciled 2026-11-23, planning baseline `59376c5`, implementation/QA baseline
`cd29dbe31304020b6fac0d809711beedba67b1bc`
(A1, D1, H1, E1, F1, B1a, F2a and C1a accepted and integrated; the application
source is unchanged since `88d123f`).** No lane is active on `main`; the worker
branches remain separate. See [NOW](NOW.md) for the current wave;
owner approval is required before assignment or execution. The
supplied nine-file scaffold was reconciled on 2026-11-14, preserving its lane
names and task IDs; added subtask IDs separate safe preparation from missing
acceptance or external authorization. Executed lane tasks so far: A1
(`docs/parallel/handoffs/A1.md`), the D1 audit
(`docs/parallel/handoffs/D1.md`), the H1 analytics-options packet
(`docs/parallel/handoffs/H1.md`), the E1 hosting/CI assessment
(`docs/parallel/handoffs/E1.md`), the F1 QA coverage proposal
(`docs/parallel/handoffs/F1.md`), the B1a visual-evidence inventory
(`docs/parallel/handoffs/B1a.md`), the F2a Tier 1 guard implementation
(`docs/parallel/handoffs/F2a.md`) and the C1a localized-content review packet
(`docs/parallel/handoffs/C1a.md`).

## Scope and authority

SCOPE and ROADMAP govern product acceptance; QA01 governs observed test results;
these plans govern scheduling, not acceptance overrides. V1 requires the faithful
FA/EN/AR site, truthful approved content, durable secure inquiry, privacy/operator
and production recovery readiness, browser/accessibility/performance evidence,
approved HTTPS origin and owner-controlled launch. CMS, public admin, fabricated
proof and speculative services are not prerequisites.

**Analytics scope resolved (A1, 2026-11-15): mandatory V1.0.** A private
administrative traffic-analytics dashboard is required; requirements are in
`SCOPE.md` §8.4 and `SCOPE.md` §1.4 no longer excludes it. A maintained existing
self-hosted product must be reused rather than a custom engine — Umami is a
candidate only. **Technical implementation and privacy decisions remain open:**
provider, hosting, consent position, event scope, retention, dashboard access
owner and processor terms are unapproved (decision keys in `docs/DECISIONS.md`,
accountability in `docs/APPROVALS.md`). H1 is accepted options research: it
compares Umami, Plausible CE and Matomo and conditionally recommends Umami, but
**no provider is approved** and H2–H4 stay blocked. No tracker, dependency,
account, public intake or indexing is enabled, and the published disclosure still
correctly states that no analytics exists.

## Inspected baseline and acceptance boundary

| Area | Actual repository / evidence | Planning conclusion |
|---|---|---|
| Product | `src/app/[locale]/(marketing)/**`, `src/content/**`, shared components; P4 reports and ECHO-407 crawl | All nine families × three locales implemented, not new page-building tasks. ECHO-401–407 remain acceptance-partial |
| Foundation / homepage | ROADMAP ECHO-003,103,105,107–109,301–308; `src/styles/**`, layout components, P1/P3 reports | Implemented shell/homepage; full reference and native/a11y acceptance remain open; hosted CI verification on `main`/PR #1 and ECHO-103 failure propagation (`50546043718`) passed |
| Visual fixes | `70e414f`, `dd88984`, `a94fb57`, `a90938f`; `docs/ECHO-503-VISUAL-FOLLOWUPS.md` | Findings #1–4 addressed narrowly. #1 GPU check, #5 RTL arrow, #6 full fidelity still open. Do not repeat accepted implementation |
| Localization | `fc1c578`, `fd923a7`, ECHO-501/503/504/505 reports, typed dictionaries and parity tests | ROADMAP checked engineering milestones retained; historical acceptance not a fresh release pass. Native FA/AR and real zoom remain open |
| SEO preview | `a90938f`, `65b890e`, `ba7f116`, results commits `7900c6e`, `62c5cdf`; `docs/P5-ECHO-506.md` | C3 DONE for preview engineering slice. ECHO-506 remains PARTIAL; production/OG/owner review not done |
| SEO production gap | `src/lib/seo/{site,policy}.ts`, robots/sitemap, route metadata | Validated origin gates exist. `PREVIEW_ROBOTS` stays constant even with indexing flag; C4 must prepare coherent approved public metadata, G3 alone enables it |
| Inquiry | `88d123f`, handler/store/limits/network, DB migrations, scripts, P2 reports | P2-201–204 local implementation accepted historically; remaining P2 acceptance partial. Default API enable flag false unless explicitly set; no environment secret files inspected. D1 audited the current surface: 6 BLOCKER gaps remain (trusted ingress, edge limits, operator identity/tooling, retention, backup) |
| Operations | `docs/INQUIRY-OPERATIONS.md`, `docs/INQUIRY-PRIVACY.md`, `scripts/inquiry-ops.mjs`; D1 §4 host contract | Read/erase/backup/restore exist locally; CLI rejects non-project Unix sockets. Production adaptation, policy, ingress, schedule and real operator acceptance missing. D1 converted this into explicit hard/optional host requirements (HC-V/HC-L/HC-B) for E1a and for D1's own operator/retention/backup blockers |
| Infrastructure | `.github/workflows/ci.yml`, `docs/CI.md`, architecture/decision ledger; `docs/parallel/handoffs/E1.md` | E1 accepted: repository/CI inventory, three conditional architectures (VPS + self-managed PG, VPS + managed PG recommended, managed container not recommended), 15 CI/CD gaps and 12 owner questions. No provider, budget, region or provisioning approved; hosted CI runs pass on `main`/PR #1 and hosted failure propagation passed on `feat/echo-103-ci` (`50546043718`, completing ECHO-103). ECHO-211 adds standalone hosted-inquiry test and negative failure-propagation steps, verified in hosted run `50587953745` (job `156095305788`), while deployed staging remains unproven |
| Product decisions | `SCOPE.md` v1.2 §8.4/§12.1, `docs/DECISIONS.md` A12–A13, `docs/APPROVALS.md`, `docs/parallel/handoffs/A1.md` | A1 DONE at `a015c8f`: V1 definition of done and mandatory analytics recorded; approval roles defined. Scope only — no capability, provider or approval inferred |
| Analytics | package manifest, app/content/handler inspected; A1 scope decision; `docs/parallel/handoffs/H1.md` | Private analytics mandatory for V1, but no tracker/dashboard/provider is approved or implemented and the privacy disclosure correctly says none. H1 accepted (Umami conditionally recommended, not approved); H2–H4 own the work |

### QA evidence snapshot, not a second tracker

`npm run qa:validate` and `npm run qa:status` were executed at
`cd29dbe`: **31 cases, 15 suites; 7 PASS, 0 FAIL, 1 BLOCKED, 11 STALE,
12 NOT_RUN**. The drop from 14 PASS / 4 STALE at `d5c78b1` is the designed
freshness effect of adding files under watched paths, not a new failure and not
an application regression: `LINT`, `TYPECHECK`, `UNIT-SUITE`, `BUILD`,
`HTTP-SMOKE`, `REFERENCE-INTEGRITY` and `HARNESS-EVIDENCE-METADATA` must be
re-recorded from a clean commit. This paragraph is a dated reconciliation
snapshot only; always recompute with QA01. Raw histories
`qa/results/{automated,manual}.jsonl` were inspected.

- Current SEO and typography records are PASS: `SEO-METADATA-POLICY`,
  `SEO-ROBOTS-SITEMAP-PREVIEW`, `SEO-404-HTTP`, `BROWSER-404-EXPERIENCE` at
  `7900c6e`; `TYPOGRAPHY-AUDIT-UNIT`, `TYPOGRAPHY-FONT-ASSETS` and
  `TYPOGRAPHY-CONTENT` at `ba7f116`. The seven general unit/build/lint/type/
  reference/harness records listed above are STALE after F2a.
- RTL, locale-switch, visual-correction and typography browser matrices are
  STALE. First visual record was dirty; other watch paths changed. Reports
  describing past PASS are not substituted for these statuses.
- `PG-INQUIRY-INTEGRATION` is still NOT_RUN in QA01, and F2a registered nothing,
  even though its disposable-database suite and the real-HTTP contract pass when
  run directly. All twelve unrun cases include native, SR/keyboard, zoom,
  cross-engine, 404 metadata, legal, origin, SEO and owner release/visual
  acceptance.
- `MANUAL-FIREFOX-GLASS` is **BLOCKED** in the actual manual history (not the
  NOT_RUN wording in older reports): recorded environment lacks Firefox,
  Chromium/GPU. Existing WebKitGTK cannot prove GPU backdrop blur.
- `test-results/echo-50{3,4,5,6}-*` and VF01/R1 archives exist locally; not
  newly rendered or visually approved in this batch. Bulk artifacts are ignored;
  durable handoff evidence belongs in `qa/evidence/<TEST-ID>/`. Their presence
  alone is not manual acceptance or portability proof.

No app/browser/DB suite was recorded during planning. F2a's direct command runs
are implementation verification, not `qa:run` records; none was added or changed.
Missing production/analytics/security/performance coverage remains in F2a's
proposal and enters the existing QA registry only through an authorized
registration batch, never a new test tracker. ROADMAP checkboxes were not changed.

## States, dependencies and evidence

### Revised remaining effort

| Lane | Remaining human hours | Estimate basis / uncertainty |
|---|---:|---|
| A | 10–20 | A1 is DONE (0 h); approval and provider/origin decisions remain |
| B | 18–32 | B1a is DONE (0 h); B1 still needs an owner-side capture path, B2–B4 are unchanged |
| C | 13–23 | Preview C3 is zero; C1a review packet is zero; native review, approved facts, public SEO/disclosure remain |
| D | 22–38 | D1 audit accepted (0 h); existing P2 reused; production access/lifecycle adaptation for D1's operator/retention/backup blockers, staging and handoff remain |
| E | 24–39 | E1 options accepted (0 h); target contract, provisioning, secure staging, host controls, migration/deploy/rollback and broader hosted/staging verification remain |
| F | 20–34 | F1 and F2a are DONE (0 h); QA engine reused; registration/revalidation, manual/performance/cross-engine and RC execution remain — see the pending revision below |
| H | 14–26 | H1 options research accepted (0 h); no provider/implementation/privacy approval exists, so selection, integration and verification remain |
| G | 13–23 | Integrated release and production/operator validation only; no duplicate lane engineering |
| Total | 134–235 | Analytics included; excludes costs, vendor/owner waiting and post-launch enhancements |

**Pending revision, not applied.** The table above is the approved figure. F2a is
DONE, so its 3–5 h row is removed and its delivered implementation is estimated at
4–6 h against that row, plus 2–3 h of coordinator registration/revalidation that
is not a lane row. F1's bottom-up estimate also implied F3 12–21 h; adopting only
that part takes lane F from 20–34 h to 24–41 h and the plan total from 134–235 h
to 138–242 h (**+4 to +7 h**), all of it coverage the old F rows never itemised
rather than new features. Adopting it is an owner scope decision, so no lane row
was changed.

All figures sum task rows and estimate **remaining** work, not elapsed historical
development. Re-estimate after audits and actual reviewer/provider commitments;
unbounded major defects are not promised inside these ranges. Analytics is
included; if the owner ever reverses that, do not merely subtract hours: the
coordinator must also update scope, disclosure work, graph edges, acceptance and
QA coverage under the recorded decision.

`TODO`: known unfinished deliverable; `NEEDS_REVALIDATION`: prior partial
implementation/evidence but missing final/current acceptance; `BLOCKED`: cannot
complete because named upstream/input/capability is missing; `IN_PROGRESS` and
`IN_REVIEW`: only for authorized active work; `DONE`: exact slice accepted with
evidence. No seeded UNVERIFIED states remain. A1 was the first lane task moved to
DONE, at `a015c8f` with an integrated handoff; its consumers stayed BLOCKED only
where another prerequisite (E1, E1a, B3) is missing and became TODO where A1 was
the sole prerequisite. D1 is the second: DONE at `d84a17a` for an audit-only
deliverable, keeping D2/D3/E1a/H3 BLOCKED on their **other** prerequisites while
D1's six blockers became explicit acceptance conditions inside
D2/E1a/E2/E3/E4. H1 is the third: DONE at `55b8422` for a research-only
deliverable; it supplies the provider/metrics/architecture decision input but
approves no provider, so H2 stays BLOCKED on the owner/legal A3 answers rather
than on H1. E1 is the fourth: DONE at `140769a` for an assessment-only
deliverable; it moves A5 from BLOCKED to TODO (now purely an owner decision) and
leaves E1a/E2/E3/E4 BLOCKED on A5, A6 and explicit external-action authorization.
F1 and B1a are the fifth and sixth: DONE at `d78926b` and `d5c78b1` for
proposal/inventory deliverables. F1 registers nothing, so the coverage it
catalogues enters the registry only through the coordinator; B1a captures nothing,
so B1's dependency is met while its execution still needs an owner-side capture
path. F2a is the seventh: DONE at `6262a71` plus the review fix `cd29dbe` for the
Tier 1 harness/definition deliverable. Its definitions are validated only on a
copy, so registration and revalidation remain coordinator work; F2 waits on B2,
C1, D3 and C5. C1a is the eighth: DONE at `59376c5` for a review-packet
deliverable. It approves no copy and records no QA result, so it moved C1 from
`NEEDS_REVALIDATION` to `TODO` — the dependency is met and the only remaining
prerequisite is a named reviewer set — while C2–C5 stay BLOCKED on their other
inputs. READY is **computed**, not a completion status: every dependency
DONE plus available execution resources, approval to perform that kind of work and
an uncontested file/environment lease. Scheduling eligibility does not authorize
the next batch.

Every table lists exact prerequisite IDs, remaining senior human hours, evidence
and downstream edges. Date/source at each file top apply to every row unless a
row cites a narrower implementation revision. Evidence column names acceptance
still needed, not an assertion it passed. `Unlocks` shows direct consumers;
transitive fan-out is computed by the checker. Dependencies are acceptance
prerequisites for completing the **whole** named task; inspect subtask IDs for
safe preparatory work. Shared observations do not require finishing a whole
phase. C4 no longer waits for E2 merely to prepare public-policy code; C5 needs
actual staging. D3 now correctly waits for production-compatible D2 tooling.
Final F2/F3 wait for C5 content and F3 for integrated operational/analytics
changes instead of testing a moving pre-RC target. F2a allows earlier
accessibility baseline work without holding all audits until final content.

## Ownership and isolation

Only coordinator edits/integrates `docs/parallel/**`, ROADMAP, SCOPE, decisions,
QA definitions/history/evidence, shared status and final release configuration.
F proposes QA changes; it is not a second shared-registry integration owner.
Workers return handoffs; they do not self-close planning rows or owner gates.

After owner approval, use one branch/worktree per assigned task, all from the
same accepted integration commit: branch `parallel/<task-id>`, worktree
`~/projects/echodevs-<task-id>` (A1 precedent: `parallel/a1`,
`~/projects/echodevs-a1`). Project-local `.worktrees/` is only acceptable after
ensuring it is ignored. Do not create worktrees or begin lanes as part of this
planning batch. Preserve existing user work. Never edit another checkout or
another task's handoff file. Commits/staging by future workers require explicit
owner authorization; the current commit permission covers this planning batch
only. No push.

**Handoff convention (standardized 2026-11-15):** one file per task at
`docs/parallel/handoffs/<TASK-ID>.md` (for example `A1.md`, `E1.md`). The older
`docs/handoffs/<lane>/` directories are retired and must not be created. A
per-task file keeps concurrent workers from colliding in the same directory and
gives the coordinator one artifact per accepted branch; workers never edit or
rename another task's handoff. Lane plans that still name `docs/handoffs/<lane>/`
anywhere are superseded by this paragraph, so no lane file needs rewriting while
another task is in flight.

| Lane | First-wave exclusive output | Later ownership / conflict rule |
|---|---|---|
| A | `docs/parallel/handoffs/A2.md` | Proposals; coordinator applies approved decisions |
| B | `docs/parallel/handoffs/B1a.md` | Presentation/styles; shared header/layout/tokens assigned per task |
| C | `docs/parallel/handoffs/C1a.md` (delivered 2026-11-23) | Localized content, dictionaries, SEO metadata; D/H request disclosure changes. C1's output is named reviewer notes, which only the coordinator records through `qa:manual` |
| D | `docs/parallel/handoffs/D1.md` | DB/API/validation/ops and approved conversion hook; E supplies host boundary |
| E | `docs/parallel/handoffs/E1.md` (accepted 2026-11-16) | CI/host configuration/runbooks; exclusive staging deployment lease. E1a's target contract is next, assigned only after the A5 owner decision |
| F | `docs/parallel/handoffs/F1.md` | Assigned tests/harnesses, QA proposals; coordinator integrates records |
| H | `docs/parallel/handoffs/H1.md` (accepted 2026-11-16) | Analytics adapter only; no submission-hook or privacy-copy edits. H2's owner decision record is next, assigned only after the A3 answers exist |

First wave is documentation/audit output only: no production source writes, QA
history writes, browsers or DBs needed. A's decision work can proceed alongside
five technical packets without conflicting files. For later waves, maintain a
file-level lease in NOW before edits; `package*.json`, `.env.example`, Next
config, routes/layout, inquiry form and tokens are shared contracts, not open
ownership. Parallel worktrees do not resolve logical conflicts. Private ports,
artifact directories and disposable DB names must be distinct; staging
migrations/restores/deploys serialized. No cross-worker secret/config sharing.

## G — sequential integrated release (not an eighth lane)

These dependencies include the analytics chain recorded by A1 (A12/A13).
Estimates exclude waiting, infrastructure costs and monitoring elapsed time.

| ID | Scope / remaining deliverable | Exact dependencies | Hours | State | Evidence / acceptance still needed | Unlocks |
|---|---|---|---:|---|---|---|
| G1 | Integrated staging: site, secure inquiry and approved analytics | B4, C5, D4, E4, F3, H4 | 4–7 | BLOCKED | Synthetic browser→DB/replay/failure/analytics proof on one clean RC, no real users. **2026-12-19:** unmerged hosted-inquiry staging candidate is undeployed and does not satisfy G1 | G2 |
| G2 | Explicit owner/legal release approval at exact RC | A4, G1, F4 | 2–4 | BLOCKED | Current QA release gates and written decision; no safety gate waived by aggregate PASS | G3 |
| G3 | Separately authorized production deploy, controlled inquiry/indexing enablement | G2, D4, E4, C5, H4 | 3–5 | BLOCKED | ECHO-703/704/705: TLS, approved origins, live controlled TEST readback/cleanup, public/search checks; no automatic env flip | G4 |
| G4 | Production smoke, recovery proof, operator handoff and monitoring ownership | G3, D5, E4 | 4–7 | BLOCKED | ECHO-706 launch/rollback version, synthetic test cleanup, backup/recovery and first-week checklist | — |

## Repeatable coordinator refresh

Trigger on **every accepted task/handoff, commit/source revision change, QA
definition/result/freshness change, owner decision, newly found defect or resource
change**, including doc-only commits (check watches rather than assuming stale).

1. Capture HEAD, `git status --short --branch`, recent history and exact changed
   paths; preserve unrelated work. Inspect relevant source and report, not only
   historical status prose. Record review date and tested/accepted source commit.
2. Run `npm run qa:validate`, `npm run qa:status`, and when useful
   `npm run qa:report -- --stdout`. These read status, not run suites. Missing/
   stale/blocked results remain as such. For **authorized executed** checks use
   `qa:run` on a clean implementation commit; append real manual observations
   with actual reviewer/role/evidence using `qa:manual`. Never fabricate legal
   approval, overwrite history or rerun development suites merely to refresh docs.
3. Review handoff: task, exact files/commit, clean/dirty state, real QA records,
   durable evidence, unresolved defects and actual owner approvals. Verify
   acceptance; implementation without acceptance stays partial/revalidation.
   Accept or return for correction; only then update task state and estimates.
4. Coordinator integrates source and QA deliberately; re-evaluate watch freshness
   at integrated HEAD. Merge success alone is not task acceptance. Record changed
   graph edges and decisions, amend ROADMAP only with its acceptance evidence.
5. Recompute roots, transitive unlock counts and longest remaining chain; update
   NOW CURRENT/READY/NEXT/BLOCKED, dates, blockers, estimates, files and leases.
   Prioritize release-policy/provider roots, then quality baseline and shortest
   ready work. Explain any override of raw graph fan-out; waiting is not effort.
6. Run `python3 docs/parallel/check-plan.py` and `git diff --check`; inspect links,
   estimates, all IDs/cycles, no false DONE/manual claims and no overlapping
   leases. Review staged files/diff for secrets and scope. Commit only explicitly
   authorized planning/evidence changes. Request approval for the next wave;
   newly eligible work never starts automatically.

`check-plan.py` validates scheduling metadata only. It does not interpret QA
outcomes, manufacture READY/acceptance, write results or replace ECHO-QA01.
Markdown has no repository linter configured; structural/link checks and diff
whitespace checks are the planning-specific validation.

### Planning verification — 2026-11-14 (historical, pre-A1 baseline)

- `python3 docs/parallel/check-plan.py`: PASS, 40 task IDs, no missing
  dependencies/cycles, all reverse edges consistent, valid remaining estimates
  and local Markdown links. Totals 153–268h; six dependency roots match NOW.
- In-memory checker fixtures: one valid graph accepted; unknown dependency,
  cycle, reverse-edge drift and duplicate dependency each rejected; Python
  `compile(...)` syntax check passed. No fixture files or application data written.
- `npm run qa:validate`: PASS, 31 unique cases (12 manual), 15 suites.
- `npm run qa:status` / `npm run qa:report -- --stdout`: executed; observed
  recorded statuses summarized above. These do not execute suites or add results;
  report output is ignored under `qa/.out/`.
- Initial planning validation caught inconsistent reverse-edge summaries and an
  overbroad NOW ID/prose check; corrected before final validation. No test history
  was suppressed or rewritten.
- Staged whitespace/scope review and post-commit status are reported in the
  coordinator handoff. No repository Markdown linter exists; no app, browser,
  PostgreSQL, deploy or development lane was executed. QA release readiness
  remains **NO**, not a planning validation failure.

### Planning verification — 2026-11-15 (A1 integration)

- **A1 verified before integration:** branch `parallel/a1` held exactly two
  commits (`9be2de7`, `a015c8f`) touching eight documentation files
  (`SCOPE.md`, `ROADMAP.md`, `docs/APPROVALS.md`, `docs/DECISIONS.md`,
  `docs/INQUIRY-PRIVACY.md`, the A and H lane plans, and
  `docs/parallel/handoffs/A1.md`). No `src/**`, `qa/**`, package manifest,
  workflow, migration or E-lane file; `git diff --check` clean; the handoff
  matched the diff.
- **Integration:** `git merge --ff-only parallel/a1` fast-forwarded `main` to
  `a015c8f`. No history rewrite, no merge commit, no force, no push; the main
  checkout was clean before and after.
- **State change:** A1 → DONE (0–0h) citing the integrated commits; A2 and A3 →
  TODO because their only prerequisite was A1 (owner input still required for the
  deliverables); A5/A6 stay BLOCKED on E1/E1a; B4 stays BLOCKED on B3; H1 → TODO
  as options research only. **No dependency edge changed** and no other row's
  estimate changed.
- `python3 docs/parallel/check-plan.py`: PASS, 40 tasks, unique IDs,
  dependencies, reverse edges, DAG and local links valid; totals **151–264h**;
  eight dependency roots (A2, A3, B1a, C1a, D1, E1, F1, H1).
- `npm run qa:validate`: PASS, 31 unique cases (12 manual), 15 suites.
  `npm run qa:status` re-executed at `a015c8f`: 14 PASS, 0 FAIL, 1 BLOCKED,
  4 STALE, 12 NOT_RUN — identical to `6eedf3b` because no QA watch path changed.
  No result was added, edited or deleted and no reviewer or timestamp was invented.
- Stale "open scope decision A1" text and the handoff-directory convention were
  reconciled here, and `NOW.md` was regenerated. No application, browser, DB,
  deployment or external action was performed and no development lane was started.

### Planning verification — 2026-11-15 (D1 integration)

- **D1 verified before integration:** `parallel/d1` held exactly one new commit
  (`d84a17a`) adding one file, `docs/parallel/handoffs/D1.md` (599 lines), on top
  of `53a181e`. No `src/**`, `qa/**`, package manifest, workflow, migration,
  decision/scope file or host change; `git diff --check` clean; the handoff
  matched the diff and was internally consistent (22 gaps = 6 BLOCKER + 12
  IMPORTANT + 4 OPTIONAL, each covered by a §9 group).
- **Integration:** `git merge --ff-only parallel/d1` fast-forwarded `main` to
  `d84a17a`. No history rewrite, no merge commit, no force, no push, no tag; the
  main checkout was clean before and after. Branches/worktrees `parallel/a1` and
  `parallel/d1` were preserved and no E1 branch exists.
- **State change:** D1 → DONE (0–0h) citing the integrated commit and the audit
  evidence. D2, D3, E1a and H3 keep their other prerequisites (A3, E2, E1, A5,
  H2) and stay BLOCKED; their evidence now cites D1's gaps and host contracts
  (D2 → D1-G07–G10 and HC-L/HC-B; E1a → §4; H3 → §4.8/§7). Lane D effort
  25–43h → 22–38h and the total 151–264h → 148–259h. **No dependency edge was
  added or removed** and no other task's estimate changed.
- **Six blockers preserved verbatim** and mapped to downstream ownership:
  D1-G01/D1-G02 (trusted ingress, edge volumetric limits) → E1a/E2;
  D1-G07/D1-G08/D1-G09 (operator identities, managed-DB tooling,
  retention/purge) → D2; D1-G10 (production backup/recovery) → D2 with E3/E4
  verification. No business, legal
  or QA record was changed and no blocker was accepted as resolved.
- **Newly READY:** none beyond the pre-existing roots. Post-D1 roots are A2, A3,
  B1a, C1a, E1, F1, H1; the graph has no new eligible task because D1's
  consumers each need at least one further input.
- `python3 docs/parallel/check-plan.py`: PASS, 40 tasks, unique IDs,
  dependencies, reverse edges, DAG and local links valid; totals **148–259h**;
  seven dependency roots (A2 10 unlocks/57h, A3 18/89h, B1a 12/72h, C1a 11/63h,
  E1 22/101h, F1 9/49h, H1 12/78h).
- `npm run qa:validate`: PASS, 31 unique cases (12 manual), 15 suites.
  `npm run qa:status` re-executed at `d84a17a`: 14 PASS, 0 FAIL, 1 BLOCKED,
  4 STALE, 12 NOT_RUN — identical to `6eedf3b` because no QA watch path changed.
  No result was added, edited or deleted and no reviewer or timestamp was invented.
- D1's own QA-coverage and stale-convention findings are recorded here as gaps
  (they feed F1 and the F2a/D3 cases) and were **not** fixed in this batch: the
  QA registry, results and manual acceptance remain untouched. Host, retention
  and backup blockers stay open and unassigned. No application, browser, DB,
  deployment or external action was performed and no development lane was
  started beyond the concurrent E1 worker already authorized.

### Planning verification — 2026-11-16 (H1 integration)

- **H1 verified before integration:** `parallel/h1` held exactly one commit
  (`55b8422`) on top of `d713abd`, adding one file,
  `docs/parallel/handoffs/H1.md` (827 lines). No `src/**`, `qa/**`, package
  manifest, workflow, migration, decision/scope/roadmap file or deployment
  configuration; only the authorized handoff was written, and the working tree
  was clean before and after the commit.
- **Handoff review:** all thirteen required sections are present, each H1
  requirement in the lane definition maps to a section, and the recommendation is
  explicitly conditional. `[V]`/`[A]`/`[U]` markers separate vendor facts from
  engineering estimates, and §13 lists the unresolved items. The event contract
  contains no form values, contacts, inquiry reference, idempotency key or IP,
  keeps the conversion tied to `replayed:false`, and forbids retries or a client
  fallback that could overcount. Owner answers are requested (twelve questions in
  §10) rather than invented, and "cookieless" is not equated with consent
  exemption. Repository claims were re-read in source (`package.json`,
  `src/lib/inquiries/{client,store}.ts`, `src/app/api/inquiries/route.ts`,
  `src/content/privacy.ts`, `SCOPE.md` §8.4) and match.
- **Vendor spot-check during review:** the Umami installation page confirms Node
  20.19+ (22 LTS recommended), PostgreSQL ≥ 12.14 and the v3.5.0 forced
  default-password change; the Umami collection-API page confirms `/api/send`
  needs no token but does require a `User-Agent` and supports `type: "event"`;
  the Plausible CE README confirms v3.2.1, Docker, a ClickHouse requirement with
  SSE 4.2/NEON and ≥ 2 GB RAM; the Plausible events API page confirms server,
  webhook and retry events are unsuitable for attribution and may be dropped.
  One addition worth recording: Plausible answers `202` even for a dropped event
  (`x-plausible-dropped`), which reinforces H1's caution rather than changing it.
  Load-bearing claims not re-verified here remain `[U]` in H1 §13 for H2/H3.
- **Known imprecision, not a state change:** H1 §11.1 lists only `H4` beside
  `G1/G3`; those release tasks also require their full prerequisite sets in their
  lane files. The lane tables remain authoritative and no edge was altered.
- **Integration:** `git merge --ff-only parallel/h1` fast-forwarded `main` to
  `55b8422`. No history rewrite, merge commit, force, push or tag; the main
  checkout was clean before and after. Branches/worktrees `parallel/a1`,
  `parallel/d1` and `parallel/h1` were preserved. No E1 branch or worktree exists
  on this machine and nothing about E1 is integrated.
- **State change:** H1 → DONE (0–0h) citing the integrated commit and the
  delivered options packet; **H2 stays BLOCKED** because only its A3
  owner/legal prerequisite remains, not because H1 is missing. Lane H effort
  17–31h → 14–26h and the total 148–259h → 145–254h. **No dependency edge was
  added or removed** and no other task's estimate changed. Umami is recorded as a
  recommendation, not an approval; no provider, consent, retention, budget,
  hosting or access decision was made here.
- **Conversion trade-off recorded for H2/H3:** server-side confirmed-write
  events are replay-safe but best-effort (lost, timed-out or bot-filtered events
  undercount), while client-side events attribute better but can double count on
  an uncertain retry that resolves as a replay. Counts therefore stay a lower
  bound; no client fallback and no reconciliation by inflating events.
- `python3 docs/parallel/check-plan.py`: PASS, 40 tasks, unique IDs,
  dependencies, reverse edges, DAG and local links valid; totals **145–254h**;
  six dependency roots (A2 10 unlocks/57h, A3 18/89h, B1a 12/72h, C1a 11/63h,
  E1 22/101h, F1 9/49h). H1 and D1 are DONE and no longer roots; H2 gained no
  edge but remains blocked on A3.
- `npm run qa:validate`: PASS, 31 unique cases (12 manual), 15 suites.
  `npm run qa:status` re-executed at `55b8422`: 14 PASS, 0 FAIL, 1 BLOCKED,
  4 STALE, 12 NOT_RUN — identical to `6eedf3b` because no QA watch path changed.
  No result was added, edited or deleted and no reviewer or timestamp was invented.
- H1's proposed analytics cases (`ANALYTICS-001`–`ANALYTICS-012`) and D1's
  coverage gaps were recorded as **proposals for F1**, not registered: the QA
  registry, results and manual acceptance remain untouched. Host, retention,
  consent and backup decisions stay open and unassigned. No application, browser,
  DB, deployment or external action was performed and no development lane was
  started beyond the concurrent E1 worker already authorized.

### Planning verification — 2026-11-16 (E1 integration)

- **Transfer path and integrity:** the E1 work arrived as the mailbox export
  `/tmp/e1-transfer/e1-63a4bca.patch` (**42,091 bytes**, SHA-256
  `a03d9fc8fc5b566af9e70779a3d41e9a977da82e4cce65506dd4527229d96bcc`). The
  transfer directory contained no Agent-2 checksum manifest, so the digest above
  is the coordinator's own measurement; the patch header declares source commit
  `63a4bca26ea2b9bd58c855ceeb0dde9879f81a66`, author `azhidev`, and exactly one
  added file.
- **Scope check before applying:** `git status --porcelain` on `main` was empty
  and `git apply --check` succeeded. The patch touches only
  `docs/parallel/handoffs/E1.md` (472 lines) — no `src/**`, `qa/**`, workflow,
  package manifest, migration, scope/decision or deployment file.
- **Integration:** `git am --3way` applied cleanly with the original author
  identity (`azhidev`), subject and date preserved. Source commit
  `63a4bca` → **integrated commit `140769a`** (new SHA is expected because the
  objects and main HEAD are separate). The committed blob
  `edcbf23b2f9ccc12c1654c374344df13996d595c` is identical to the patch's `index`
  line, so content crossed the boundary byte-for-byte. No merge commit, rewrite,
  force, push or tag; no worker2 file was read or modified.
- **Assessment review:** three architectures are compared against the D1 §4
  contract (A: 4 GB VPS + self-managed PostgreSQL ≈$27/mo; B: VPS + managed
  PostgreSQL ≈$42/mo, conditionally recommended; C: managed container + managed
  PostgreSQL ≈$69–94/mo, rejected on HC-N3/HC-N5 and HC-D3), followed by 15
  CI/CD gaps, a proposed pipeline shape, nine risks and 12 owner questions. Cost
  figures cite provider pages and label FX, memory sizing, backup-add-on and
  jurisdiction/reachability assumptions as unverified. The recommendation is
  explicitly conditional and selects no provider, region, budget or analytics
  product. D1 identifiers referenced by the packet were checked against the
  integrated D1 handoff and match their stated meaning.
- **Repository claims spot-verified:** loopback `next start`, `pg` pool `max: 4`
  with the stated timeouts and no SSL/SIGTERM drain, PostgreSQL 17+ `MAINTAIN`
  provisioning, embedded PostgreSQL 18.6 beta, Unix-socket-only operator CLI, the
  single pinned `ubuntu-24.04` CI job (lint → typecheck → unit → build, no DB,
  browser, artifact or deploy step), the `postgres` QA suite's `optIn` +
  `.local/dev-pg/app.env` prerequisite, the origin remote, absent
  Dockerfile/standalone output, the ignore rules and the absence of tags.
- **Two evidence defects corrected here (they do not change E1's conclusions):**
  §1 reports "19 HARD host requirements (HC-R/D/N)"; D1 §4 actually has **26**
  (8 HC-R, 11 HC-D, 7 HC-N). §6.2/E1-CI3 repeats D1-G19's "empty watch lists";
  LINT/TYPECHECK/UNIT-SUITE/BUILD/HTTP-SMOKE omit `watch` and therefore inherit
  the broad `defaultWatch`, so the real defect is that the default set omits
  workflow/CI paths while browser matrices declare narrower custom lists. Both are
  recorded for F1's registry work rather than edited into the worker's handoff.
- **State change:** E1 → DONE (0–0h). Because A5's only prerequisites were A1 and
  E1, **A5 moves from BLOCKED to TODO** — an owner decision, not assignable
  research; E1a/E2/E3/E4 stay BLOCKED on A5, A6 and explicit external-action
  authorization. Lane E effort 26–43h → 24–39h and the total 145–254h →
  **143–250h**. **No dependency edge was added or removed** and no other
  estimate changed.
- **D1 blockers preserved verbatim:** trusted ingress and edge volumetric limits
  → E1a/E2; operator identities, managed-DB tooling and retention/purge → D2;
  production backup/recovery → D2 with E3/E4 verification. E1 strengthens rather
  than resolves them: the signed ingress remains project code no provider
  supplies, and a managed database keeps the operator CLI unusable until D2's
  TLS path exists.
- `python3 docs/parallel/check-plan.py`: PASS, 40 tasks, unique IDs,
  dependencies, reverse edges, DAG and local links valid; totals **143–250h**;
  six roots (A2 10 unlocks/57h, A3 18/89h, A5 21/97h, B1a 12/72h, C1a 11/63h,
  F1 9/49h). E1 is DONE and no longer a root.
- `npm run qa:validate`: **PASS** — 31 unique cases (12 manual), 15 suites. This
  is the check E1 could not run in the worker2 session (no Node runtime); it was
  executed here at the integrated revision. `npm run qa:status` is unchanged
  (14 PASS / 0 FAIL / 1 BLOCKED / 4 STALE / 12 NOT_RUN) because no QA watch path
  changed. No result was added, edited or deleted; no reviewer was invented.
- **Nothing was provisioned or approved:** no provider account, purchase, DNS,
  TLS, region, staging, deployment, CI change, secret or external probe occurred
  in either session. A5, A6, the retention/RPO/RTO answers and the analytics
  decisions remain owner decisions.

### Planning verification — 2026-11-18 (F1 and B1a integration)

- **F1 verified before integration:** `parallel/f1` held exactly one commit,
  `d78926b` on top of `1ebf092`, author `azhidev` preserved, adding only
  `docs/parallel/handoffs/F1.md` (670 lines, one file). No `src/**`, `qa/**`,
  workflow, package manifest, scope/decision file, lane table or other handoff;
  `git diff --check` clean; `git status` clean before and after.
- **F1 review:** 43 candidate ids in four tiers (11 / 5 / 15 / 12, with
  `ANALYTICS-001` shared between §4.1 and §4.4), the §8 immediate/implementation/
  infrastructure split (11 / 4 / 28) internally consistent, §12 rows summing
  exactly to the declared 39–65 h, no id collision with the 31 registered cases,
  no malformed ids, and every proposed watch path present in the tree. It
  registers nothing, records nothing and claims no execution, which matches its
  definition.
- **Graded disposition, not blanket approval:** 10 candidates are approved for
  registration once F2a delivers definitions, 1 (`A11Y-AXE-SCAN`) waits on an
  explicit dependency decision, 29 are mandatory but register only when their
  named D/E/H prerequisite lands, and 3 are optional or deferred. The proposed
  F2b human-acceptance split of F2 is declined: F2a is already a separate row with
  F1 as its only dependency, so a third row would duplicate scope and unlock
  nothing.
- **Two F1 text defects corrected here, not edited into the handoff.** (1)
  `F1-W4` is a false positive: `qa/registry.json` declares `evidenceRequired` zero
  times, but `qa/lib/registry.ts:117` normalizes it to
  `raw.evidenceRequired !== false`, so all 31 cases parse as `true` and
  `missingEvidence()` (`qa/lib/status.ts:65-68`) already refuses a manual PASS with
  empty evidence; the proposed fix is a no-op. The real, narrower gap is the
  durable-evidence problem (`F1-W8`). (2) F1 §7 steps 1–2 predict seven PASS
  records going STALE when the inherited watches become explicit. Measured with
  `parseRegistry` against a copy of the registry: `normalizeTest`
  (`qa/lib/registry.ts:103`) already substitutes `defaultWatch`, so explicit
  copies normalize identically — **0 of 31 definition hashes change**, and the
  `postgres` prerequisite/suite edits move no hash either because
  `definitionHash` covers only the test object (`F1-W12`). The coordinator's later
  registry batch must therefore expect **zero** status churn, and any STALE
  headline appearing there would be a real regression rather than the predicted
  side effect.
- **B1a transfer integrity:** `/tmp/b1a-transfer/b1a-71dcc5c.patch` was present and
  readable (52,996 bytes). SHA-256
  `8e6f6ff955f0706d5038c68cb74539ed6f2db2da3e9d84230f3f82c46cda548b` and
  `git patch-id --stable` `fa2f3c2bd2e9bfc1e18e7739d8d2edf4453c4617` both match the
  requested values; the header declares source `71dcc5c3bf291e8ee93ceda8927364e8b0af0435`,
  author `azhidev`, and exactly one added file.
- **Baseline drift checked before applying:** B1a was written on `9ed31f4`, and
  `9ed31f4..1ebf092` touches only `docs/parallel/{A-product-decisions,
  E-infrastructure,NOW,README}.md` plus the added E1 handoff — no `src/**`,
  `src/styles/**`, `src/content/**`, `qa/**` or `scripts/**` — so its visual
  findings are unaffected by the drift. Its note that `1ebf092` does not exist in
  its own checkout is accurate for that checkout and is not a defect.
- **Integration:** `git am --3way` applied cleanly as `d5c78b1` with author, date
  and subject preserved; the committed blob `5c87d8e8de4bccb38709ad0202bfbf5002234851`
  equals the patch's `index` line, the applied file is byte-identical to the
  reviewed copy, and the patch id is unchanged. F1 was integrated by
  `git merge --ff-only parallel/f1`, taking `main` from `1ebf092` to `d78926b`. No
  merge commit, rewrite, force, push or tag; no worker checkout was read or
  modified.
- **B1a claims spot-verified:** the reference is FA/RTL/light
  (`<html class="light" dir="rtl" lang="fa">`) with a `scrollY > 20` header switch
  from `bg-transparent` to a 90 % fill and `blur(16px) saturate(140%)`; `↗`
  (U+2197) appears exactly 7 times across five components; there is no
  `[dir="rtl"]`, `scaleX(-1)` or `rotate-180` mirroring rule; the navigation
  switches at `64rem` (`src/components/layout/mobile-nav.tsx:25`) while
  `docs/UI-UX-REVIEW.md:30` still claims 80rem — a stale documentation line the
  review did not fix; tracked images are exactly `cvecho.zip`, `screen.png` and
  `icon.svg`. The two evidence bundles B1a cites exist in this checkout with the
  quoted digests (`echo-506-seo-404-evidence.zip` `96d3cddc…1ba268`,
  `echo-vf01-visual-evidence.zip` `e27eacb4…43588`). No pixel-level acceptance is
  claimed anywhere; the 442 × 1600 reference PNG is a downscaled composition, not
  a CSS viewport.
- **Durable-evidence policy adopted with a size cap:** `qa/evidence/<TEST-ID>/`
  plus a per-revision subdirectory, a `README.md` carrying revision, engine,
  viewport, theme, zoom and SHA-256, and at most four decisive PNGs (target
  ≤ 1.5 MB per case). The 928 PNGs and seven `.zip` bundles in the ignored
  `test-results/` stay review staging; per-image sidecar JSON was dropped in favour
  of the README table. Copying whole matrices into Git is rejected on repository
  size and long-term maintenance grounds.
- **State change:** F1 → DONE and B1a → DONE, each 0–0h, citing the integrated
  commits and delivered artifacts. Lane F 25–43h → **23–39h**, lane B 20–35h →
  **18–32h**, total 143–250h → **139–243h**. No dependency edge was added, removed
  or redirected: F1 and B1a stopped being roots, F2a and B1 became roots.
- `python3 docs/parallel/check-plan.py`: PASS — 40 tasks, unique IDs,
  dependencies, reverse edges, DAG, estimates and local links valid; totals
  **139–243h**; six roots (A2 10 unlocks/57h, A3 18/89h, A5 21/97h, B1 11/69h,
  C1a 11/63h, F2a 6/45h).
- `npm run qa:validate`: PASS — 31 unique cases (12 manual), 15 suites.
  `npm run qa:status` and `npm run qa:report -- --stdout` re-executed at the clean
  refresh commit `7d9f68e`: **14 PASS / 0 FAIL / 1 BLOCKED / 4 STALE /
  12 NOT_RUN**, release readiness **NO**, unchanged from `6eedf3b` because no
  watch path and no application file moved. No result was added, edited or
  deleted; no reviewer, role or timestamp was invented. `git diff --check` clean;
  staged files reviewed for scope and secrets (four planning documents only).
- A documentation link sweep over all 16 files in `docs/parallel/` returned one
  false positive: `handoffs/B1a.md:664` documents a literal `grep` command that
  counts closing-bracket-plus-parenthesis sequences, which a naive Markdown
  extractor reads as a link. No real broken local link exists, and
  `check-plan.py`'s own link check (root-level documents) passes.
- **Nothing was registered, installed, executed or approved:** no QA definition,
  result, evidence directory, dependency, suite, browser, database, workflow or
  deployment change occurred, and no lane was started. The proposed lane F revision
  (37–61h, or 39–65h with axe) is recorded as pending owner scope approval only.

### Planning verification — 2026-11-19 (F2a integration)

- **F2a verified before integration:** `parallel/f2a` held exactly four commits
  (`3bea71f`, `cdede5e`, `a9028f8`, `6262a71`) on top of `7fccd96`, author
  `azhidev` preserved. Changed paths were `scripts/audit-{ci-workflow,documents,
  secrets}.ts`, `scripts/lib/jsdom.d.ts`, `scripts/qa.ts`,
  `qa/lib/registry.ts`, four `tests/unit/**` files, one
  `tests/integration/inquiry-http.test.ts` and the handoff. No `src/**`,
  `qa/registry.json`, `qa/results/**`, `qa/evidence/**`, `.github/**`,
  `next.config.ts`, package manifest or lockfile; `git diff --check` clean.
- **Independent verification, not a replay of the handoff:** at the integrated
  revision `npm run lint`, `npm run typecheck`, `npm test` (38 files / 420 tests)
  and `npm run build` exited 0. `npm run test:inquiries` returned 39 passed /
  1 skipped; `npm run test:inquiries -- --http` returned 40/40 through the real
  production route; `npm run test:operations` returned 14/14; all three printed
  the database log privacy check. `node scripts/audit-documents.ts --check=all`
  passed all 27 documents and reproduced 213,403 B JS / 17,303 B CSS /
  113,452 B fonts. `node scripts/audit-ci-workflow.ts` returned the two expected
  `CI-REQUIRED-GUARD` failures and nothing else.
- **One real defect found and fixed at `cd29dbe`:** after the new files became
  tracked, the secrets guard matched the private-key header in its own rule source
  and the bearer fixture in its own test, so a clean tree failed. Both patterns and
  the fixture are now assembled from fragments; the guard still fires on a real
  header and passes on 259 tracked text files and 13 build outputs. The handoff's
  PASS was measured before those files were committed, so this correction is
  recorded here rather than edited into the worker's handoff.
- **Threshold review, not approval:** the measured baseline is 213,403 B JS,
  17,303 B CSS and 113,452 B fonts. The proposed ceilings leave +15 %, +89 % and
  +30 % headroom respectively, so the handoff's "15–30 %" statement is wrong for
  CSS. All three remain PROPOSED; no threshold was accepted or registered.
- **Registry proposal validated on a copy:** merging §6.1 and §6.3 into a copy of
  `qa/registry.json` yields 41 tests / 25 suites / 41 unique ids with
  `validateRegistry` returning no errors and no id collisions. The prose claim
  that every case also carries `ECHO-QA01` is false for three cases; §6.3 is the
  authority. The shipped registry was not modified.
- **Runner and cleanup:** `--only postgres` and `--only PG-INQUIRY-INTEGRATION`
  both name the skipped opt-in case and `--include-opt-in`, while `--only nope`
  still reports an unknown selection. No `next-server` process or test listener
  survived the document audit or the HTTP suite, and `.local` contains only the
  pre-existing `dev-pg` directory. The HTTP test's lack of a detached process
  group remains a hardening note for E4/D4, not a failure.
- **Integration:** `git merge --ff-only parallel/f2a` fast-forwarded `main` from
  `7fccd96` to `6262a71`; the review fix was committed as `cd29dbe`. No merge
  commit, rewrite, force, push or tag; `parallel/f2a` remains at `6262a71`, one
  review fix behind `main`. No worker checkout was read or modified.
- **State change:** F2a → DONE (0–0 h) for its authorized implementation slice.
  Lane F 23–39 h → **20–34 h**; total 139–243 h → **136–238 h**. No dependency
  edge changed; F2a stopped being a root, leaving roots A2, A3, A5, B1 and C1a.
  The ten suites, ten cases and three budgets remain unregistered and unapproved;
  the seven watched records became STALE by design and await re-recording from a
  clean commit.
- `python3 docs/parallel/check-plan.py`: PASS — 40 tasks, unique IDs,
  dependencies, reverse edges, DAG, estimates and local links valid; totals
  **136–238h**; roots A2 10 unlocks/57h, A3 18/89h, A5 21/97h, B1 11/69h,
  C1a 11/63h.
- `npm run qa:validate`: PASS — 31 unique cases (12 manual), 15 suites.
  `npm run qa:status` at `cd29dbe`: **7 PASS / 0 FAIL / 1 BLOCKED / 11 STALE /
  12 NOT_RUN**, release readiness **NO**. No result was added, edited or deleted.
- **Nothing was registered or deployed:** no QA definition, result, evidence
  directory, budget, dependency, workflow, browser, staging or deployment change
  occurred, and no new lane was started. Agent 2's C1a authorization is unchanged
  and was not touched; no Agent-1 development task was assigned.

### Planning verification — 2026-11-23 (C1a integration)

- **C1a verified before integration.** The deliverable arrived as a regenerated
  `git format-patch` at `/var/tmp/echodevs-c1a-transfer/C1a-b41e579.patch`, not as
  a branch: Agent 2's `parallel/c1a` never existed in this repository, so there
  was nothing to merge. Transfer integrity was checked before anything was
  applied — SHA-256 `7d0bade0c8b86e887c96ce70c646eb5856afa424f4c5b89ec4fe5db8abf68357`
  and `git patch-id --stable` `d767868416e0bb6232413bc6667f8842fdc181a2`, both
  matching the values supplied by Agent 2. Author `azhidev`, author date
  `2026-11-19 15:16:16 +0000`, one file, 578 insertions, no deletions.
- **Scope was exactly one documentation file:** `docs/parallel/handoffs/C1a.md`.
  No `src/**`, `qa/registry.json`, `qa/results/**`, `qa/evidence/**`, `.github/**`,
  package manifest, lockfile or another handoff was touched.
- **The findings were re-checked against source, not accepted on trust.** The
  coordinator resolved the cited references at `d968f81` and confirmed: the four
  description lengths (About 304, Contact 222, Services 216, Privacy 216
  characters) and their FA/AR counterparts; `اقرأ نطاق الخدمة` at
  `src/content/about.ts:247` as the only singular Arabic imperative in site copy,
  distinct from the plural navigation label `راجعوا الخدمات` at line 307, with
  `اقرأ` genuinely absent from the guard regex at
  `tests/unit/localization-parity.test.tsx:115`; the four-variant Arabic concept
  terminology; the work-title badge suffix, the footer back-to-top arrow and the
  work-detail region label; the FA/AR "opaque UUID" rendering; and every privacy
  and inquiry implementation claim in §7.1, including the 32 KiB cap, the 30/10
  minute global cap, the 5-attempt per-network limit, the IPv4/IPv6-64 identity
  and the `echo_locale` one-year cookie. `qa/results/manual.jsonl` contains exactly
  one record (`MANUAL-FIREFOX-GLASS`, BLOCKED), so the handoff's claim that no
  native or legal result exists is correct.
- **One immaterial citation nit, recorded rather than edited into the worker's
  handoff:** `src/i18n/preference.ts:6` is a comment line; the one-year constant it
  describes is on line 5. The claim itself is accurate.
- **Integration:** `git am --3way` applied the patch on `main` at `d968f81` as
  `59376c5`, preserving author identity and author date. No merge commit, rebase,
  rewrite, force, push or tag. The integration was performed on `main`, not on
  either UI-fix branch.
- **State change:** C1a → DONE (0–0 h) for its authorized review-packet slice.
  Lane C 15–26 h → **13–23 h**; total 136–238 h → **134–235 h**. C1 moved from
  `NEEDS_REVALIDATION` to `TODO`: its dependency is met and its only remaining
  prerequisite is a named reviewer set. No dependency edge was added, removed or
  redirected. Roots are now **A2, A3, A5, B1 and C1**, and none of them is
  assignable to an agent — C1 needs human reviewers, B1 needs an owner-side GPU
  capture, and A2/A3/A5 are owner decisions. This is the first wave in which no
  agent-assignable development task remains.
- **Nothing was approved on the owner's behalf.** The two BLOCKERs are release
  conditions, not preview defects: C1a-B01 (unapproved controller identity,
  retention, operators and legal bases) and C1a-B02 (“no analytics” must be
  rewritten in the same change that enables analytics). The current privacy copy
  is accurate today and was not softened. No editorial rewrite, legal policy,
  business fact or native-language judgement was accepted; C1a §9 and §10 remain
  open owner and reviewer inputs.
- `python3 docs/parallel/check-plan.py`: PASS — 40 tasks, unique IDs,
  dependencies, reverse edges, DAG, estimates and local links valid; totals
  **134–235h**; roots A2 10 unlocks/57h, A3 18/89h, A5 21/97h, B1 11/69h,
  C1 10/60h.
- `npm run qa:validate`: PASS — 31 unique cases (12 manual), 15 suites. No result
  was added, edited or deleted; the registry and every recorded outcome are
  unchanged by this integration.
- `npm run verify:reference`: PASS — all four reference SHA-256 values, the ZIP
  member CRCs and safety checks, the 442×1600 screenshot and the preserved
  prototype consistency.
- `git diff --check`: clean on the working tree and on `main..HEAD`.
- **Both pending UI fixes were left exactly as they were:** `f08d81b`
  (`fix/b1-active-section-indicator`, B1-ISSUE-01) and `e346bda`
  (`fix/b1-adaptive-glass-header`, B1-ISSUE-02) remain unmerged, unmodified and
  unaccepted. Neither was cherry-picked, rebased or previewed together, and
  `main` does not contain either commit.
- **Nothing was registered, deployed or activated:** no QA definition, result,
  evidence directory, budget, workflow, dependency, browser, staging, deployment
  or analytics change occurred, and no new lane was started.

### Coordinator QA registration and revalidation — 2026-12-27

- **Integration candidate state:** branch `integration/v1-staging-candidate`
  has pushed baseline `d3747c7beea8a9a52eda42e6cd6aadc7cd23fcdd` with hosted
  GitHub Actions `CI` run `52003159311` (push, run_number 23) **success**. Later
  batch commits are local-only and unpushed; no merge into `main`, PR, deploy or
  push occurred in this batch. `origin/main` remains `a3c3ef6`.
- **F2a Tier 1 registration:** nine non-performance cases/suites from the
  accepted F2a handoff §6.3 were registered with exact definitions/milestones:
  `CI-WORKFLOW-INTEGRITY`, `SECRETS-HYGIENE-SCAN`, `PRIVACY-DISCLOSURE-PARITY`,
  `A11Y-DOM-CONTRACT`, `A11Y-CONTRAST-TOKENS`, `A11Y-REDUCED-MOTION`,
  `PG-INQUIRY-HTTP-E2E`, `PG-OPERATIONS-RECOVERY` and `ANALYTICS-001`. Existing
  IDs/suites/severity/evidence rules and shared-suite coverage were preserved;
  the existing `postgres` suite `requiresPath` was reconciled to the pinned
  `node_modules/@embedded-postgres/linux-x64/native/bin/initdb`. W1/W3/W6/W7
  were not applied. `npm run qa:validate`: PASS — **40 cases (28 automated, 12
  manual) / 24 suites / 40 unique ids**.
- **Performance budget unresolved:** `PERF-BUNDLE-BUDGET` is **not registered**;
  no performance PASS exists. Candidate remeasurement: 214,339 B worst-case
  client JS (15 documents), 17,868 B CSS (all 27), 113,452 B fonts (six WOFF2).
  F2a CSS ceiling 32,768 B was +89.38 % over the old 17,303 B baseline, not
  15–30 %. Recommendation: JS 245,760 B (+14.66 %), CSS 20,480 B (+14.62 %),
  fonts 147,456 B (+29.97 %); exact proposed suite/case JSON and blank owner
  decision block are in `docs/QA-PERF-BUDGET-PROPOSAL.md`. Approval would give
  41 cases / 25 suites. `A11Y-AXE-SCAN` still needs its dependency decision.
- **Validation and clean-tree QA:** lint, typecheck, unit tests (41 files / 456
  tests), build (35 static pages), reference integrity, CI workflow audit,
  document audits (27 documents; a11y/analytics/perf clean), 29 Python harness
  tests and plan check (40 tasks) all PASS. A minimal harness fix makes the QA
  fixture temp root honor `TMPDIR` (the shared `/tmp/opencode` is owned by
  another user). Commits: `5c1e865` registry/docs/perf proposal, `32848cc`
  fixture fix, `4b0e78d` clean-tree 20 non-opt-in automated PASS records at
  `32848cc`, `222275d` three PostgreSQL opt-in PASS records at `4b0e78d`. Final
  status: **23 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN**, release
  readiness **NO**. Remaining STALE are the five browser matrices;
  `MANUAL-FIREFOX-GLASS` is BLOCKED and eleven manual cases are unrecorded. No
  test processes or `.local/test-pg-*` clusters remained.
- **Open gates:** owner performance-budget decision; browser/native-language/
  human accessibility review; hosted Runflare routing/TLS and deployed
  inquiry-to-DB verification; analytics provider/dashboard acceptance; public
  intake and indexing remain disabled. Documentation commit changes `docs/**`,
  so `SECRETS-HYGIENE-SCAN` is re-run from that clean commit and committed
  separately. No lane state, dependency, effort table, owner/legal gate or
  release readiness PASS changed in this batch.
