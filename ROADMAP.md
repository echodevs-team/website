# Echo Devs — Agent-Executable Roadmap

**Version:** 1.10 (launch-content update and lightweight content admin 2026-12-27) · **Status:** Approved HTML fidelity governs implementation. Local content-admin implementation on `integration/v1-staging-candidate` is **PARTIAL — locally runtime-validated** (2026-12-28: lint, typecheck, 45 unit files/498 tests, production build, HTTP smoke, disposable PostgreSQL migration/roles/admin HTTP, inquiry/operations regressions and WebKitGTK/Xvfb admin-to-public rehearsal passed; hosted/TLS/role provisioning, owner facts, native review and launch gates remain open); ECHO-408 records the evidence and open owner/launch gates. Foundation/homepage browser and staging/deployment gates remain open; ECHO-103 hosted CI is verified (run `50546043718`); ECHO-211 standalone hosted-inquiry CI integration is complete with hosted verification (run `50587953745`, job `156095305788`). P2-A ECHO-201–204 complete locally; P2-B1 form/security/retry and P2-B2 private operations/recovery tooling implemented, owner/deployment/browser acceptance partial. API opt-in; notifications absent; ECHO-306 visual/conversion browser acceptance pending. **V1.0 includes mandatory private analytics (owner, 2026-11-15); no analytics implementation exists yet — it is planned as the H1–H4 lane, not duplicated as roadmap task IDs.** Visual review candidate `review/visual-integration` at `0653a7c` was deployed visual-only to `test.echodevs.ir` on 2026-12-25 (HTTP 200, `noindex, nofollow`); web was subsequently stopped and PostgreSQL remained stopped. Owner visual acceptance and real hosted inquiry-to-DB verification remain pending. Combined integration candidate `integration/v1-staging-candidate` is not merged or deployed; the ECHO-408 evidence below cites the hosted CI baseline at `9512e80`. Coordinator F2a registration (2026-12-27) registered nine non-performance cases/suites (40 cases / 24 suites; 23 automated PASS); ECHO-408 runtime validation (2026-12-28/29) added three automated ECHO-408 cases/suites and retargeted stale browser audits to the A15 routes/sections — clean-tree automated QA at `d10296b` recorded **31 PASS / 0 FAIL / 1 BLOCKED / 0 STALE / 11 NOT_RUN** across **43 cases / 26 suites** (records commit `4bdd8a5`); `PERF-BUNDLE-BUDGET` remains unregistered pending owner budget approval.
**Source of truth:** `SCOPE.md`. **Operating rules:** `AGENTS.md`.  
**Progress:** Mark `[x]` only with verified acceptance evidence. Record concise verification in task notes/reports. Follow `AGENTS.md` for owner-authorized local commits and integration or feature branch pushes. Git commits are review evidence, not completion requirements.

## Delivery strategy

**Migrate the approved website, do not redesign it.** Owner clarification (2026-11-05): original `code.html` is authoritative for visual fidelity. First reconstruct/populate its homepage within the existing Next.js foundation, then immediately deliver real inquiry/PostgreSQL persistence, remaining pages, full trilingual content and production hardening. Preserve existing safe theme/locale/keyboard infrastructure. No more infrastructure-only batches unless a feature requires them; no unauthorized deployment/public communication.

Missing VM Chromium is a verification gap, not an implementation dependency. ECHO-003/105/107/108 and all browser criteria remain open until evidence exists; owner-side Fedora checks through existing loopback-only SSH forwarding are valid evidence. No repeated downloads/security changes. Actual reference comparison and implementation visual approval are required before release. This owner authorization supersedes earlier historical statements limiting development to ECHO-101/102/106 or prohibiting full-page replication before screenshots; it does not mark any test passed.

### V1.0 scope decision — 2026-11-15 (A1)

The owner confirmed the V1.0 definition of done in `SCOPE.md` §12.1 and made
**private administrative traffic analytics a mandatory V1 capability**
(`SCOPE.md` §8.4, `docs/DECISIONS.md` A12–A13, responsibilities in
`docs/APPROVALS.md`). Consequences recorded here:

- The earlier deferral of analytics to P8 (ECHO-804) and the SCOPE §1.4 exclusion
  of an analytics dashboard are superseded for V1. A custom analytics engine is
  still out of scope; reuse of a maintained self-hosted product is required, and
  Umami is a candidate only.
- Analytics work is tracked as lane tasks **H1–H4** in `docs/parallel/H-analytics.md`
  so one task definition exists per deliverable. No ECHO-5xx/6xx/7xx analytics
  task IDs are invented, and no analytics capability is complete.
- Nothing is enabled by this decision: no tracker, dependency, dashboard,
  visitor collection or disclosure edit exists, API/intake flags are unchanged,
  and `/privacy` correctly still states that no analytics is implemented.
- Analytics provider, consent position, event scope, retention and dashboard
  access remain owner decisions (D10; A3/H2). Release cannot pass while the
  mandatory capability is absent or unapproved (`SCOPE.md` §10).
- Analytics failure must stay isolated from durable inquiry submission; the
  conversion signal derives only from a confirmed durable write (D owns the hook,
  H owns the tracker adapter).

### Owner launch-first priority update — 2026-12-27 (A14)

The owner directed launch-first sequencing for the shortest path to a controlled
V1 launch (`docs/DECISIONS.md` A14, `SCOPE.md` addendum, current sequence under
[Immediate execution order](#immediate-execution-order)):

1. **P0 — owner-verified FA/EN/AR launch content:** real owner-approved facts or
   explicit omission/hiding; unverified/demo content is not published as fact and
   concepts are never relabeled as client work.
2. **P0 — real inquiry persistence and operational lead access.**
3. **P0 — staging and launch-critical readiness:** security, privacy, HTTPS,
   mobile/navigation, functionality, real content, rollback and backup.
4. **P0 — owner approval and controlled main-domain launch** (`echodevs.ir` is
   the owner-named target only; DNS/TLS/hosting ownership and authorization are
   unverified and require separate approval).

Lower/post-launch priority: nonessential performance-budget work, cosmetic
polish, optional QA expansion and further optimization. `PERF-BUNDLE-BUDGET`
remains **proposed/deferred, unregistered and not rejected**; `ECHO-602` remains
open. Existing automated checks and essential safety/functional acceptance are
retained and no release gate is waived or marked complete by this update.

**Mandatory V1 private analytics remains a launch blocker** under `SCOPE.md`
§8.4/§12.1 and `docs/DECISIONS.md` A13 until it is implemented and verified with
approved privacy terms, or until the owner records a separate product-scope
decision changing that requirement. No provider, tracker, dependency or
disclosure change is authorized or present. Full public-content audit, owner
questionnaire and shortest launch-critical sequence:
[`docs/LAUNCH-CONTENT-MATRIX.md`](docs/LAUNCH-CONTENT-MATRIX.md).

### Dependency overview
```
P0 Verified source + product truth (browser baseline outstanding)
  └─ Existing P1 foundation (browser acceptance outstanding)
       └─ P3 faithful homepage reconstruction/population + ECHO-109 comparison
            └─ P2 real inquiry vertical slice + P3 inquiry integration
                 └─ P4 Portfolio / service / about / policies
                      └─ P5 Complete locale/copy QA
                           └─ P6 Security + a11y + SEO + performance + end-to-end QA
                                └─ P7 Production launch (owner approval required)
                                     └─ P8 Evidence-driven improvement
```
Phase numbers/task IDs are retained for traceability, not execution order. Browser evidence may run alongside implementation; no incomplete phase exit gate is implied. P3 contact composition precedes P2; actual submission and final conversion acceptance depend on P2. Shared tokens/content/schema remain coordinated contracts.

## P0 — Discovery, baseline and truth inventory
**Goal:** Establish an accurate baseline and stop agents from guessing.  
**Exit gate:** Signed-off baseline map, explicit open questions, reproducible reference, scope frozen for P1–P2.

- [x] **ECHO-001 [P0]** Import/reference ZIP immutably; record file list and hash; do not ship original HTML as production code. **Accept:** source reference available in repo.
- [x] **ECHO-002 [P0]** Inventory all sections, interactions, assets, links, claims, form controls, motion, breakpoints, and their current state. **Accept:** concise audit table with working/broken/placeholder.
- [ ] **ECHO-003 [P0]** Capture baseline desktop and mobile screenshots using actual browser; compare to supplied screenshot. **Accept:** baseline artifacts and known display deltas.
- [x] **ECHO-004 [P0]** Create claim/asset registry: verified, concept, unknown, remove. **Accept:** every prominent metric, link, contact and work example classified.
- [x] **ECHO-005 [P0]** Reconcile `DESIGN.md` Sahara vs proposed Coral & Charcoal. Define brand brief, theme/accessibility starting tokens and logo variants needed. **Accept:** single agreed direction; uncertainties labeled.
- [x] **ECHO-006 [P0]** Confirm repo commands, project-level instructions/security boundary, CI feasibility, target deploy constraints. **Accept:** no environment assumptions hidden.

### Initial P0 evidence — 2026-11-04

See `docs/P0-AUDIT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` and `design/reference/README.md`.

| Task | State | Verified evidence / outstanding work |
|---|---|---|
| ECHO-001 | PARTIAL | Read-only byte-identical extracted HTML/legacy DESIGN copies and SHA-256 manifest; original ZIP/hash/list and supplied screenshot unavailable. Source remains untracked; Git appeared during session without agent action. |
| ECHO-002 | DONE | Full section/interaction/asset/link/form/motion/breakpoint inventory; parser assertions reproduced 6 sections, 35 anchors, 15 unique IDs and zero missing fragment targets. Runtime findings not implied. |
| ECHO-003 | BLOCKED | No available browser tooling found and no supplied screenshot; no actual screenshots or visual comparison. Capture procedure recorded; browser evidence still required. |
| ECHO-004 | DONE | Prominent claims/metrics/work/links/contacts/assets classified in audit registry; no unverified business fact promoted to truth. |
| ECHO-005 | DONE (specification) | Active Coral & Charcoal brief replaces Sahara, legacy copy preserved; starting theme tokens/contrast and required logo variants documented. Final mark/copy/rendered owner review remains D7. |
| ECHO-006 | DONE (discovery) | Guest identity, initially absent Git (repo appeared later, all files untracked/no staged changes), absent app/CI/DB/browser tooling, actual Node/npm versions, commands and conditional CI/hosting requirements documented. No builds/deploy compatibility claimed. |

Checks: `python3 scripts/audit_reference.py` **PASS** from project root; `sha256sum -c SHA256SUMS` **PASS** for both originals from reference directory. One initial audit invocation used the reference directory instead of the root and failed to locate the script; corrected invocation passed. Browser/build/lint/typecheck/DB/CI tests **NOT RUN** (no app/tooling). White-on-original-coral 2.83:1 is a confirmed baseline contrast failure, not a passing production state.

**Milestone PARTIAL, no sign-off fabricated.** Resolve missing ZIP/screenshot and actual browser baseline, then obtain owner baseline sign-off (or explicit acknowledgement of documented gaps) before proceeding to P1. No P1 task executed this session. Next foundation recommendation after that gate: ECHO-101/102/106. Owner dependencies D1–D8 remain in the decision ledger.

### P0 follow-up / P1 prerequisite — 2026-11-04

Latest evidence: `docs/P0-FINALIZATION.md`. Existing completed static audits were not repeated.

- **ECHO-001 remains PARTIAL:** `design/reference/original/cvecho.zip` and its parent directory are absent; no ZIP or PNG exists in the scoped project inventory. Archive/member hashes, CRCs, consistency and original image inspection cannot be verified until the actual upload is available.
- **ECHO-003 remains BLOCKED and unchecked:** isolated Playwright 1.64.1 installed in approved temporary storage with lifecycle scripts disabled. Chromium download timed out; explicit sandbox-enabled launch then failed because the executable was missing. No screenshots captured or compared. No privileged installation/security bypass attempted.
- **ECHO-006 supplement:** unborn `main`, zero commits/refs, all files untracked and no staged changes. Local config has no remote section; metadata dates creation to 18:50:57 UTC but does not identify the initializer. No Git changes performed.
- **Architecture review complete as documentation:** clarified entry/locale root layouts, separate short-lived idempotency/rate-limit tables, expiry/cleanup/attempt bounds and environment/test isolation; signed timing token optional. Framework compatibility, DB/browser integration and CI are still unvalidated.

**Owner-visible exception proposal, not approval:** allow only ECHO-101/102/106 while provenance/browser evidence remains open, if the owner explicitly accepts the gap. Real desktop/mobile screenshots and original-image comparison are prerequisites before ECHO-109 sign-off/full-page replication. Otherwise finish ECHO-001/003 and baseline sign-off before P1. The request to finalize P0 does not by itself waive missing acceptance evidence. Stop before P1 in this session.

### Latest closure / limited P1 authorization — 2026-11-04

Supersedes the historical missing-asset/proposed-exception state above. Evidence and exact file list: `docs/P1-FOUNDATION.md`.

- **ECHO-001 DONE:** original ZIP now supplied under `design/reference/original/`; exactly `code.html`, `screen.png`, `DESIGN.md`, CRCs valid. Archive SHA-256 `658daaf9def5badf3b9c061f8e669d0980b91cae6fe76975324def7f01bd050b`; member hashes recorded in `original/SHA256SUMS`. HTML/legacy design byte-identical to preserved copies; extracted originals match archive. Inputs made read-only, not tamper-proof. Original image inspected, 442×1600. References remain outside shipped code and untracked pending human review.
- **ECHO-003 BLOCKED/DEFERRED, unchecked:** no actual browser capture. The owner explicitly instructed this session to record an owner-authorized exception and implement only ECHO-101/102/106. This authorizes that batch without ECHO-003, not fabricated screenshots, final visual sign-off, deployment or subsequent batches. Actual reference desktop/mobile screenshots/comparison remain a gate before ECHO-109 approval/full-page replication.
- **ECHO-101/102/106 DONE:** lockfile install, minimal Next/TS/build-time Tailwind foundation, boundaries, typed dictionaries, allowlisted FA/EN/AR routes and direction, safe language links, negotiated root and localized/global 404s. Verification: lint, typecheck, six unit tests, production build and owned loopback HTTP smoke PASS. Native/reference browser QA remains deferred, not claimed. No CI, design-system, full homepage, form, DB or theme/menu implemented.
- Final dependency audit: zero vulnerabilities after targeted transitive minimatch override; compatible ESLint 9 deprecation and experimental global-not-found risk explicitly recorded. Failed initial type/404 checks were fixed and final checks passed; see report.

P0 is **not fully signed off**; its remaining browser gate has a narrow owner exception. This batch ends here. Next recommended task: ECHO-103 (not started).

## P1 — Foundation and reusable UI shell
**Goal:** Stable Next/TS app with accessible, responsive, trilingual **routing skeleton**, theme, tokens and CI.  
**Exit gate:** `/fa`, `/en`, `/ar` load; desktop/mobile header works; build/lint/typecheck/test pass; no useless dependency sprawl.

- [x] **ECHO-101 [P1]** Scaffold minimal Next.js App Router + TypeScript app, package lock, `.env.example`, README local commands. **Accept:** cold install and production build reproducible.
- [x] **ECHO-102 [P1]** Establish folder boundaries: app routes, components, content, i18n, validation, DB, tests. **Accept:** simple structure documented; no premature abstractions.
- [x] **ECHO-103 [P1]** Add basic CI pipeline: lint, typecheck, unit tests, build. **Accept:** intentional lint/type failure breaks CI.
- [x] **ECHO-104 [P1]** Create semantic design tokens for Coral & Charcoal light/dark and typography scales. **Accept:** no hard-coded one-off theme duplication in new primitives; key colors contrast-tested.
- [ ] **ECHO-105 [P1]** Build accessible shared Button, Link, Field, Container, SectionHeading, Card, Header, Footer; avoid unnecessary design-system framework. **Accept:** keyboard and visual states demonstrated.
- [x] **ECHO-106 [P1]** Implement locale URL skeleton and basic dictionaries; default `fa` assumption documented. **Accept:** route-specific `lang`/`dir`, route-safe locale links.
- [ ] **ECHO-107 [P1]** Implement theme selection with OS preference, persisted override, no flash/FOUC. **Accept:** toggle works in all locale routes and survives reload.
- [ ] **ECHO-108 [P1]** Implement desktop nav and accessible mobile menu with keyboard/focus behavior. **Accept:** all primary routes accessible at 320px and by keyboard.
- [ ] **ECHO-109 [P1]** Compare the reconstructed homepage's first 1–2 screens with approved HTML; no alternative-design exercise or prerequisite preview build. **Accept:** actual comparison screenshots, targeted deviations/revisions recorded; significant departures approved. May run alongside P3; pending browser evidence does not block implementation.

### ECHO-109 homepage comparison candidate report — 2026-12-19 (updated 2026-12-20)

**Hero copy review (ECHO-301):** The visual review branch includes revised FA/EN/AR landing headlines, an explicit automation mention in the existing lead, a delivery-process panel, concrete capability cards, and a concept-studies CTA. Layout and CTA destinations are unchanged. Staging browser acceptance is pending.

**PARTIAL; checkbox intentionally remains unchecked.** The ECHO-109 changes (mobile hero inset and intrinsic CTA sizing in `src/styles/homepage.css`, plus the regression assertion in `tests/unit/homepage-fidelity.test.ts`) are now consolidated with the B1-ISSUE-03-R1 header revision on the isolated integration branch `review/visual-integration`, created from latest `origin/main` (`a3c3ef6`). The original uncommitted worktrees (`/home/worker1/projects/echodevs-b1-109` and `/home/worker1/projects/echodevs`) were preserved untouched; the overlapping `src/styles/homepage.css` edits were reconciled so the mobile hero keeps its 1.5rem inset and intrinsic CTA widths while non-homepage first sections keep 7rem top clearance.

- Consolidated integration validation: `npm test` PASS (41 files / 456 tests), `npm run lint` PASS, `npm run typecheck` PASS, `npm run qa:validate` PASS (31 tests, 12 manual, 15 suites, 31 unique ids), `npm run build` PASS, `npm run test:http` PASS (27 localized documents, 73 destinations), `python3 -m py_compile scripts/audit-visual-corrections.py` PASS, `git diff --check` PASS.
- WebKitGTK consolidated visual-review captures (FA/EN, desktop 1440×900 and mobile 375×812, light/dark, homepage top and scrolled states, mobile hero/CTA layout, and About top clearance): PASS — 24 PNGs, 602 checks at `test-results/visual-review-after-20261220-175157/` in the integration worktree. Manifest records the capture ran on a dirty worktree before commit.
- Hosted CI on `a153b02` (`review/visual-integration`): PASS — GitHub Actions `CI` run `50659552362`, job `156319036947` (install, lint, typecheck, failure propagation, unit tests, production build, QA/reference guards). The branch is one commit ahead of `origin/main` with no merge conflicts; staging readiness is recorded below.
- Residual runtime frame height difference remains pending review; owner visual acceptance remains pending. No QA acceptance PASS is recorded for ECHO-109, and no approval, merge or release sign-off is implied.

### ECHO-103 evidence — 2026-11-04 (updated 2026-12-19)

**DONE (local and hosted verification complete).** Checked on 2026-12-19 after observing GitHub Actions `CI` run `50546043718` (job `155964330043`) at commit `5bd815130bf1959a3b74c3656bcd87a9c026d69e` on `feat/echo-103-ci`:

- Hosted run completed **success**; step 8 `Failure propagation check` logged `PASS negative lint: exit 1, expected @typescript-eslint/no-explicit-any` and `PASS negative typecheck: exit 2, expected TS2322`, and all jobs steps 1–11 (checkout, Node/npm guards, locked install, ESLint, TypeScript, failure propagation, unit tests, production build, QA/reference guards) succeeded. No disposable failing branch or PR was created; the deliberate fixtures run inside the passing CI job.
- Focused clean-tree QA at `5bd8151`: `BUILD`, `LINT`, `REFERENCE-INTEGRITY`, `TYPECHECK`, `UNIT-SUITE` all **PASS** (41 files / 455 tests), recorded in `qa/results/automated.jsonl` (commit `02a345c`).
- Hosted runs also pass on `main`/PR #1: `8ad7b9a` run `50541985294`; `ea413d8` runs `50460113678` and `50463306246`; `f810c0e` run `46597202724`, including the `qa:validate`/`verify:reference` guards added at `9afc551`.
- `scripts/check-ci-failures.mjs` was also re-run locally: PASS (lint exit 1 `@typescript-eslint/no-explicit-any`; typecheck exit 2 `TS2322`; disposable copy removed). `node scripts/audit-ci-workflow.ts` PASS. Full details in `docs/CI.md`.

Original implementation evidence (2026-11-04):

- Added `.github/workflows/ci.yml`: one Ubuntu 24.04 job for branch push/PR/manual dispatch; Node 24.21.0 + bundled npm 11.19.0 guards; locked install with lifecycle scripts disabled, lint, typecheck, unit tests, production build. Official actions pinned to reviewed commit SHAs; npm-download cache, contents:read only, timeout/concurrency, no credentials persisted, custom secrets, artifact uploads, deploys or external services.
- All five CI commands **PASS locally** in CI environment: install (409 packages), ESLint, typecheck, six unit tests and production build. Existing ESLint deprecation/global-not-found warnings are not newly introduced changes.
- Disposable-copy negative checks **PASS**: lint exits 1 with no-explicit-any, typecheck exits 2 with TS2322. Temporary copy removed; no fixtures or application edits left behind. No workflow step suppresses failure.
- YAML parsed and SchemaStore GitHub workflow schema validated using existing js-yaml/Ajv; targeted trigger/permission/SHA/version/cache/command checks pass. Ajv emitted draft-07 $ref-sibling warnings; actionlint unavailable. This is local structural validation, not the GitHub runner/expression evaluator.
- Build/dependency outputs are ignored and not tracked/staged. Package/lockfile, application, prototype and visual design unchanged. Exact verification/security notes: `docs/CI.md`.

`tests/standalone/inquiry-hosted.test.mjs` hosted coverage was outside this task's scope and is registered as **ECHO-211** (P2). Next recommendation: ECHO-211 or owner-side browser gates, subject to fresh authorization.

### ECHO-104/105 evidence — 2026-11-04

- **ECHO-104 DONE:** semantic light/dark palettes, action hover/active, focus, disabled, error/success roles; typography/spacing/radii/border/shadow/measure tokens. New primitive CSS contains no literal colors or physical left/right layout rules. Light is default; dark values are opt-in only, with no ECHO-107 behavior.
- **ECHO-105 PARTIAL:** typed native Button, Link, input/textarea Field, Container, SectionHeading, Card and content-slot Footer. Existing locale skeleton uses Link and SectionHeading; no new pages/claims. Header is explicitly excluded by the owner's batch scope and deferred to ECHO-108. Keyboard/visual state browser demonstration remains unverified; checkbox intentionally unchecked.
- Local CI commands PASS: locked install (409 packages, scripts disabled), lint, typecheck, 25 unit/SSR tests, production build. Production HTTP locale/redirect/404 checks and immutable reference verification PASS. Contrast tests cover both palettes and actual action states, text/error/success, field boundaries and focus. Licensed local Vazirmatn 400/500/700 (113,452 WOFF2 bytes), common FA/AR glyph and join-control coverage checked via Fontconfig; not native shaping approval.
- No available Chromium executable; no screenshots, manual keyboard/screen-reader/zoom, axe or visual approval claimed. ECHO-003/D7 remain open. No later task, theme switching, navigation, inquiry or DB implemented. Existing ECHO-103 changes preserved; no staging/commit/tag/push.
- API guidance, exact files, evidence and remaining checks: `docs/P1-PRIMITIVES.md`. Next recommended batch (not started): ECHO-107/108 with deferred Header, then ECHO-109 only after actual browser/reference evidence.

### ECHO-107/108 + deferred Header evidence — 2026-11-05

**PARTIAL (implementation/local verification complete; actual browser acceptance pending).** ECHO-105/107/108 checkboxes intentionally remain unchecked. Owner authorized only this shell batch; no ECHO-109 or full-page replication performed.

- Added server-rendered Header using existing tokens/primitives and small client islands for native theme select and modal mobile navigation. FA/EN/AR labels and locale links; Home/locale roots are real destinations, unbuilt Services/Work/About/Contact/Privacy are visibly planned non-links. No invented inquiry CTA or content pages.
- Light/Dark/System: synchronous trusted head initializer in every document root; allowlisted localStorage preference, live OS changes in System, tab synchronization, safe in-memory behavior on storage denial. Controls hydrate deterministically; only expected html theme attributes suppress hydration warnings. No runtime/theme/UI framework added.
- Native dialog with named navigation, aria-expanded/controls/haspopup, initial Close focus, Escape/cancel/Close/link dismissal, scroll restoration on close/unmount and visible-brand focus on desktop resize. Static Header avoids overlaying page content; RTL-safe CSS, 44px controls, no animation. Native Tab containment/inertness require actual browser verification, not the dialog test double.
- PASS: reviewed locked install with scripts disabled, lint, typecheck, **46 tests / 5 files**, production build, production locale/redirect/404 HTTP checks (also executes exact rendered head initializer for each theme mode in each locale), reference integrity, dependency audit (zero vulnerabilities), diff whitespace review. Added pinned jsdom 30.1.3 for DOM fixtures only; no new runtime dependency.
- Existing isolated Playwright inspected; sandbox-enabled launch failed because Chromium/headless-shell binaries are missing. No browser download, screenshots, manual keyboard/screen-reader/zoom, native Tab/inert tests or flash/visual approval claimed. CSS/DOM fixtures do not establish 320px rendered usability. ECHO-003/D7 remain open.
- Exact files, behavior, test limitations and CSP notes: `docs/P1-SHELL.md`. Prior work preserved; no staging/commit/tag/push. Next: browser/reference evidence and ECHO-105/107/108 acceptance, then authorized ECHO-109 preview.

## P2 — First full vertical slice: inquiries
**Goal:** A user can start from a real CTA and submit an inquiry that is durably stored, verified and retrievable.  
**Exit gate:** End-to-end browser test + DB readback. No pretend success. Immediately follows homepage reconstruction; missing browser may defer E2E acceptance, not schema/API/local integration implementation.

- [x] **ECHO-201 [P2]** Set up PostgreSQL development environment, migration tool, least-privilege application role and `.env.example`. **Accept:** fresh DB migrations succeed and can rerun safely.
- [x] **ECHO-202 [P2]** Implement minimal Inquiry schema and indexes from SCOPE. **Accept:** migration + DB-level integration test.
- [x] **ECHO-203 [P2]** Define strict shared field names/types and authoritative server validation; email/phone alternatives and Unicode cases. **Accept:** valid/invalid data matrix covered by unit tests.
- [x] **ECHO-204 [P2]** Implement POST endpoint/server action with size cap, structured errors, transaction and safe logging. **Accept:** accepted request yields persisted record; invalid input yields no insert.
- [ ] **ECHO-205 [P2]** Build one reusable localized UI form, interactive field errors, progress, accessible success/failure and retry. **Accept:** no false success; form can be reached from hero CTA on mobile.
- [ ] **ECHO-206 [P2]** Implement simple shared-store rate limiting, honeypot, CSRF/origin safeguards appropriate to chosen submission method. **Accept:** spam scenarios documented and tested.
- [ ] **ECHO-207 [P2]** Prevent common duplicate submissions; test double click, retry, timeout and network outage. **Accept:** one durable inquiry per successful action or explicit repeat intent.
- [ ] **ECHO-208 [P2]** Implement secure operator readback path without public admin UI. **Accept:** authorized operator can retrieve ID and inspect status; anonymous user cannot.
- [ ] **ECHO-209 [P2]** Add optional notification abstraction/config only if target inbox/credentials are approved. **Accept:** email failure cannot delete lead; if no inbox, feature disabled, not faked.
- [ ] **ECHO-210 [P2]** Add integration and Playwright E2E test for valid submit, invalid fields, DB failure, duplicate attempt and mobile success state. **Accept:** CI pass with disposable test DB.
- [x] **ECHO-211 [P2]** Run `tests/standalone/inquiry-hosted.test.mjs` in hosted CI as a separate step from the ECHO-103 pipeline. **Accept:** hosted CI executes the standalone signing, origin/header-stripping, trusted-peer and managed-TLS refusal tests without contacting staging/production or configuring credentials; an intentional regression in those expectations fails the hosted job.

### P2-A evidence — 2026-11-07

**ECHO-201–204 DONE locally. ECHO-206/207/210 PARTIAL; other P2 tasks not implemented.** Detailed contract, provenance/tooling decision, commands, exact files and limitations: `docs/P2-A.md`. No phase-exit/production readiness inferred.

- Real PostgreSQL **18.6** from pinned dev-only npm binary tooling; no installed PostgreSQL/container tooling was available. Private OS-user-owned Unix socket only, no TCP DB listener/system install/host/security change. Separate persistent `echo_dev` and disposable unique-cluster `echo_test`; SCRAM app login, least-privilege insert-only inquiry role and separate migration/test owner. Generated credentials/data ignored. All temporary servers stopped; test clusters removed.
- Checksummed, advisory-locked transactional `001_inquiries.sql`; inquiry constraints/indexes, short-lived replay metadata with FK/cascade and bounded one-row global abuse counter. Migrations rerun without resetting data and reject history drift. Explicit expired-metadata cleanup command; host scheduling not yet selected.
- Strict shared Zod request contract, Unicode preservation/international phone format normalization, 32KiB streaming cap/5s body deadline, parameterized SQL. `POST /api/inquiries` commits before 201, same-key replay 200, changed-payload 409, safe validation/storage errors. No public reads or payload/exception logging. Backend HMAC replay/expiry/concurrency/lost-ack behavior tested. API **disabled by default**, homepage form unchanged and still disabled.
- **PASS:** final lint/typecheck, **80 unit tests / 7 files**, production build, **16 actual PostgreSQL/production-HTTP integration tests / 2 files**, fixture DB log-privacy check, local dev setup/restart/private permissions/stable key check, existing locale/theme/homepage HTTP smoke plus default-disabled API checks, original reference verification, dependency audit (0 vulnerabilities), diff whitespace. Native binary libraries are not covered by npm audit. Initial type/lint issues corrected; no failing check presented as passing.
- ECHO-206 partial: exact origin/JSON/empty honeypot/global shared 30-per-10min attempts implemented; trusted per-network identity/rate limiting/timing/traffic tuning remain. ECHO-207 partial: backend tests pass, UI/browser retry/double-click/network checks remain. ECHO-210 partial: DB+HTTP integration verified, hosted CI/browser/mobile E2E not done. ECHO-208 operational readback/D5 not done; test owner queries are not operator acceptance. No notifications/admin/deployment.
- **Stop after P2-A. Recommended P2-B:** ECHO-205/206 plus remaining ECHO-207 UI wiring/safeguards, then ECHO-208/210 handoff and CI/browser evidence. Keep ECHO-306 and browser acceptance open; no automatic form enablement or next batch.

### P2-B1 evidence — 2026-11-07

**ECHO-205/206/207 implementation delivered, acceptance PARTIAL.** Checkboxes remain open for native mobile/browser flow and deployed ingress/maintenance validation. Full behavior, file list, test evidence and network trust contract: `docs/P2-B1.md`. No P2-B2/P4 work or production approval inferred.

- Canonical FA/EN/AR inquiry form now uses shared client/server validation, labeled separate email/phone fields, native controls, focusable field-error summary and polite pending/success/reference state. Original section/panel/grid/tokens retained. No extra personal fields, analytics or draft storage beyond page memory. No-script controls stay disabled to prevent unsafe native submission; API defaults remain opt-in.
- Memory-only logical submission uses a frozen payload/key after uncertainty, synchronous double-dispatch gate, 15s timeout, safe replay, explicit new intent after success/conflict and conservative 23h retry cutoff. Errors preserve drafts; success requires confirmed well-formed 201/200. Retry-After respected; no silent key rotation on uncertain rejection.
- Migration 002 adds atomic 5-attempt/10min network buckets alongside global 30/10min; migration 001 untouched and actual version-001 data-upgrade fixture passes. IPv4/mapped IPv6 normalize together; native IPv6 /64. Domain-separated HMAC identifiers, expiry/index, bounded opportunistic cleanup and explicit maintenance command; no raw IP storage. Arbitrary forwarding headers ignored. Local mode assumes private loopback binding; deployment-facing mode requires fresh key-bound signed ingress metadata, not an unverified forwarded header. Actual ingress and maintenance schedule remain unverified.
- **PASS:** final lint/typecheck, **110 unit tests / 10 files**, production build, **26 real PostgreSQL/DOM/production-HTTP integration tests / 3 files**, fixture log privacy, existing locale/theme/homepage/default-disabled API HTTP checks, reference integrity, npm audit (0 vulnerabilities), diff whitespace. Test/fix history and distinctions between injected acknowledgement loss and real browser networks recorded in report. All temporary servers stopped; disposable test data removed.
- No native browser/mobile/zoom/keyboard/screen-reader acceptance, real proxy deployment, host load-control proof, hosted CI, operator handoff or retention-policy approval. ECHO-205/207 browser criteria, ECHO-206 deployment criteria and ECHO-208/210 remain open. ECHO-306 is wired but not visually/end-to-end accepted. No notifications/admin/deployment.
- **Stop after P2-B1. Next separately authorized P2-B2:** restricted operator readback/D5, privacy/retention decisions/D6, verified ingress/maintenance assumptions and remaining CI/browser-to-DB evidence. Do not begin automatically.

### P2-B2 evidence — 2026-11-07

**ECHO-208 implementation/local acceptance delivered; owner D5 handoff still PARTIAL. ECHO-209 optionally deferred/disabled; ECHO-210 remains PARTIAL.** Task definitions/checkboxes unchanged. Evidence/files: `docs/P2-B2.md`; exact commands: `docs/INQUIRY-OPERATIONS.md`; owner privacy/retention decisions: `docs/INQUIRY-PRIVACY.md`.

- Private Unix-socket CLI supports bounded metadata paging/filtering and one-reference detail readback with separate least-privilege membership, explicit PII acknowledgement and private non-overwritten output. No public GET/detail route, admin UI, actual operator identity/membership, status workflow or notification service created.
- Separate reader/eraser/backup/restore NOLOGIN capability groups; app still cannot read inquiries. Generated owner configuration split out of the app environment. Single-ID deletion defaults to dry run, requires exact apply confirmation and refuses active replay mappings; no business retention period or automated inquiry purge selected.
- Bounded encrypted application-data snapshot/empty-target transactional restore rehearsed on disposable PostgreSQL; no production/PITR/backup-policy claim. Read-only migration verification/unknown-history guard and atomic temporary-state cleanup added. Existing migrations/data contract preserved.
- **PASS:** 14 focused actual-PostgreSQL operations tests, 111 unit tests/10 files, 40 real PostgreSQL/DOM/production-HTTP tests/4 files, lint/typecheck/build, fixture log-privacy/whitespace checks, local startup/restart/private credential separation/clean shutdown. Initial fixture SQL/grant issues corrected. All test servers stopped and disposable data removed; no persistent development inquiry rows inspected/deleted.
- Exact Origin, loopback alias limitations, signed ingress/clock/key boundary, IPv4/mapped IPv6/native /64, rate limits, expiry and safe failure handling reviewed; added strict Origin/Fetch Metadata and signed-clock boundary coverage. Actual proxy/trusted-chain, logging/load controls, scheduler, backup-key custody, erasure/restore reconciliation, D5/D6, native browser and hosted CI remain open release gates. ECHO-208/209/210 checkboxes intentionally stay open.
- **Stop after P2-B2.** Recommended next product milestone after separate authorization: P4/ECHO-401, with owner-backed contacts/projects/team/policy dependencies and parallel outstanding browser/hosted evidence. No P4 started.

### Hosted inquiry staging-candidate evidence — 2026-12-19

**Staging-only candidate; merged into `main` via PR #1 (`8ad7b9a323113afde80caae8ed1ae64f78f73e9a`), not deployed, not enabled and not acceptance.** The branch `staging/hosted-inquiries` was based on `f810c0e` and merged with its tree unchanged; `INQUIRIES_ENABLED` remains `false` and no DNS, Runflare, credential or public-intake change was performed. This advances preparatory portions of E1a/E2, D2/D3, ECHO-603/606/607 and ECHO-702/703/705 without satisfying any roadmap checkbox or staging/production acceptance gate. Runbook and remaining checks: `docs/INQUIRY-HOSTED-STAGING.md`.

- Added optional `managed-tls` DB/operator modes: `src/lib/db/managed-tls.mjs` pins a single `CA:TRUE` certificate, exact configured hostname, `TLSv1.2`, `rejectUnauthorized: true`, rejects URL query/hash/host overrides and separates user/password/database/host/port; `src/lib/db/client.ts` fails closed on unknown modes and preserves local Unix-socket behavior when unset; `scripts/inquiry-ops.mjs` permits managed TLS only for reader `list`/`show`, opens read-only transactions and rejects owner/write/column-write privileges. Managed erasure, backup and restore remain intentionally disabled.
- Added `scripts/inquiry-ingress.mjs`: fixed `POST /api/inquiries`, exact origin, JSON/no-compression, lowercase UUID idempotency key, 32 KiB bounded body, runtime limits/concurrency cap, explicit trusted-peer and single verified-IP-header configuration, and HMAC signing in the existing `network.ts` format; client identity/signature/forwarding/cookie headers are dropped. `.env.example` documents optional managed-TLS variables only.
- Added `tests/standalone/inquiry-hosted.test.mjs` (signing, spoofed headers, proxy trust, bounded/chunked bodies, TLS refusal matrix) and `docs/INQUIRY-HOSTED-STAGING.md` staging runbook.
- **Merge status (2026-12-19):** PR #1 was approved and merged into `main` as `8ad7b9a323113afde80caae8ed1ae64f78f73e9a` with the candidate tree unchanged; the three commits and hosted CI check on `ea413d8` were verified before merge. This is integration only, not staging acceptance. Hosted CI passed on the merged commit (`50541985294`). The standalone inquiry test was not part of the original ECHO-103 pipeline scope and is registered separately as ECHO-211.
- **Actual validation at the candidate revision:** `git diff --check` PASS; `node --test tests/standalone/inquiry-hosted.test.mjs` PASS 6/6; `npm run build` PASS (35 static pages); `npm run lint` PASS; `npm run typecheck` PASS; `npm test` PASS 41 files / 455 tests; `npm run test:inquiries -- --http` PASS 4 files / 40 tests with database log privacy PASS; `npm run test:operations` PASS 1 file / 14 tests with log privacy PASS; `node scripts/audit-secrets.ts` PASS on a clean tree (277 tracked text files, 13 build outputs clean). A disposable loopback PostgreSQL 18.6 TLS fixture (synthetic certificate, removed afterwards) confirmed a real managed-TLS reader connection, private 0600 readback, refusal of managed deletion and column-write reader, and refusal of host mismatch/non-CA certificate.
- **Still open:** Runflare edge route/header overwrite/verified-peer source/backend isolation/secret injection, real staging TLS certificate/CA/expiration proof, migrations and separate writer/reader grants, synthetic form→HTTP 201→DB readback→replay→reader non-write→unauthenticated read refusal→cleanup through actual staging, operator/retention/backup/recovery gates, deployed browser-to-DB flow and owner/legal approvals. No staging or production acceptance PASS is claimed; `ECHO-205/206/208/210`, `ECHO-603/606/607`, `ECHO-702/703/705`, G1 and parallel lane D/E/F states remain partial/blocked as recorded.

### ECHO-211 evidence — 2026-12-20

**DONE — implementation, local verification and hosted acceptance are complete.** Commit `9de52ecd1f21ce5d7c468d48d9d03d707054ac78` (`9de52ec`) on `feat/echo-211`; hosted run `50587953745`, job `156095305788`; QA record commit `f3e2b55`.

- Added two separate blocking steps to `.github/workflows/ci.yml`: `Standalone hosted-inquiry tests` (`node --test tests/standalone/inquiry-hosted.test.mjs`) and `Standalone failure propagation check` (`node scripts/check-standalone-ci-failures.mjs`). Neither step uses continue-on-error, fail-open wrappers, custom secrets, hosted database configuration or staging/production endpoints.
- `tests/standalone/inquiry-hosted.test.mjs` uses loopback-only HTTP fixtures, a synthetic test secret/key, local stub backend/ingress servers and a temporary OpenSSL CA that is removed after the suite; no staging/production contact or credentials are configured. Local result: PASS, 6/6 tests covering managed-TLS refusal/pinning, signed ingress, spoofed-header stripping, cross-origin/method/size refusal and trusted-peer/IP checks.
- `scripts/check-standalone-ci-failures.mjs` copies only the standalone test and its two local modules into disposable directories, injects targeted regressions for managed-TLS refusal, signing, origin rejection, header stripping and trusted-peer validation, requires `node --test` to exit nonzero with the expected failure diagnostic, and removes each copy; local result: PASS 5/5 negative cases with no leftovers and no project source changes.
- `scripts/audit-ci-workflow.ts` now requires both ECHO-211 commands in addition to the existing guards, and `tests/unit/audit-guards.test.ts` covers missing-step failures. Local result: `node scripts/audit-ci-workflow.ts` PASS; unit suite 41 files / 455 tests PASS; `npm run lint` and `npm run typecheck` PASS.
- **Hosted acceptance (2026-12-20):** GitHub Actions `CI` run `50587953745` (job `156095305788`, push on `feat/echo-211` at `9de52ec`) completed **success**. All 16 job steps succeeded, including `Standalone hosted-inquiry tests` (log: 6 tests, 6 pass, 0 fail) and `Standalone failure propagation check` (log: `PASS negative standalone managed-TLS refusal/signing/origin rejection/header stripping/trusted peer: exit 1`, then `Removed disposable standalone negative-check copies; project source was not edited`). The job used no custom secrets, hosted database, staging/production endpoint or credentials.
- **Clean-tree QA at `9de52ec`:** full non-opt-in automated QA run recorded 14 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN (including `UNIT-SUITE` 41 files / 455 tests, `LINT`, `TYPECHECK`, `BUILD`, `REFERENCE-INTEGRITY`, `HTTP-SMOKE`, typography/SEO suites); records appended to `qa/results/automated.jsonl` and committed as `f3e2b55`. Remaining STALE/BLOCKED/NOT_RUN states are pre-existing browser/manual/release gates, not ECHO-211 failures.
- **Merge status:** implementation complete and hosted-verified on `feat/echo-211`; not yet merged into `main` at the time of this record.

## P3 — Faithful homepage reconstruction and completion (executes before P2)
**Goal:** Reconstruct and truthfully populate the approved HTML homepage, preserving composition and visual identity, not redesigning it.
**Exit gate:** Actual reference/implementation comparison at mobile and desktop, functional inquiry backed by P2, truthful content and working CTAs. Layout implementation can precede browser evidence and persistence; keep affected tasks partial until all criteria pass.

- [ ] **ECHO-301 [P3]** Reconstruct the approved hero, technical visual, hierarchy and CTA proportions; make only necessary truthful/localized copy corrections. Primary CTA -> existing homepage inquiry section, secondary -> existing concepts/work section until real detail pages exist. **Accept:** faithful composition, valid destinations and understandable positioning; record deviations, never invent claims.
- [ ] **ECHO-302 [P3]** Implement service pillar section aligned to 3 categories and 7+ discoverable sub-services. **Accept:** no misleading blanket claim; navigation leads to details.
- [ ] **ECHO-303 [P3]** Reconstruct existing demo/work composition and card treatments using typed content and true `client/internal/concept` labels; do not substitute a new featured-work layout. **Accept:** every published card has a valid destination or is clearly noninteractive; concept visuals/results are not presented as deployed client proof.
- [ ] **ECHO-304 [P3]** Improve trust/benefits section with tangible process facts rather than fabricated metrics. **Accept:** each claim has approved supporting fact or is removed.
- [ ] **ECHO-305 [P3]** Refine six-stage process for readable, realistic buyer-facing copy. **Accept:** coherent process on mobile and desktop; no unsupported SLAs.
- [ ] **ECHO-306 [P3]** Reconstruct baseline inquiry CTA/form composition, header/footer and section links; retain compatible accessible navigation/theme logic. Use one canonical form implementation, wired during P2/ECHO-205. **Accept:** reference-faithful presentation, real destinations/labels and durable submission path. Before P2, visibly identify inquiry as unavailable and disable submission; no fake success or collection without persistence. Remains partial until wired and verified.
- [ ] **ECHO-307 [P3]** Preserve baseline technical artwork and interaction character with bounded progressive enhancement or faithful static fallback; honor reduced motion. **Accept:** no animation-dependent navigation/content, no unrelated replacement artwork, performance budget not compromised.
- [ ] **ECHO-308 [P3]** Review 320/375/768/1024/1440px screenshots, keyboard tab order, text zoom, light/dark. **Accept:** no unintended overflow, clipped content or overlay trapping CTA.

### ECHO-301–307 implementation evidence — 2026-11-07

**PARTIAL acceptance; homepage implementation delivered.** Checkboxes remain unchecked because actual browser/mobile/reference comparison has not occurred; ECHO-306 also requires durable P2 submission. Exact mapping, deviations, changed files and evidence: `docs/P3-HOMEPAGE.md`.

- Reconstructed all six original sections: hero/runtime artwork and four capability cards, three service pillars with 12 discoverable sub-services and real inline scope details, three explicitly labeled static concepts, four benefits, six-stage ordered process, inquiry/form composition. Reconstructed header/footer/section rail; retained locale/theme/modal navigation infrastructure and original SVG brand mark.
- Typed FA/EN/AR homepage content and RTL-safe responsive styles. No client evidence, metrics, certification, SLA, ROI, response-time or unverified contact claim promoted to fact. Proposed collaboration process labeled as such. Static network/orbits/scan fallback retains technical artwork without continuous animation; reduced-motion-safe progressive hover/scroll only. No new dependencies.
- One canonical inquiry presentation, prominently unavailable, all controls disabled, no payload names, submission handler, endpoint or success state. No P2/API/DB/new pages/deployment work performed.
- **PASS:** final lint, typecheck, **55 tests / 6 files**, production build, owned loopback HTTP locale/dir/hero/section/concept/form/theme/redirect/404 checks (server stopped), immutable ZIP/reference verification and diff whitespace review. Focused tests also passed; modeled glass contrast is not a browser pixel audit.
- Supplied 442×1600 screenshot inspected alongside source, but **no rendered implementation screenshots/comparison**, native keyboard/zoom/320px checks or performance audit. No installed browser executable found; no download attempted. ECHO-003/109/308 and existing shell browser gates remain open. Native copy review remains pending.
- Next recommended implementation: **ECHO-201/202/203**, then remaining P2, separately authorized. This batch stops at ECHO-301–307; no task checkbox completion or production readiness inferred.

### Visual fidelity Batch 2 — technical backdrop animation — 2026-11-10

**PARTIAL; implementation/local verification complete, browser visual/performance acceptance pending.** Full analysis, reuse/adaptation decisions and evidence: `docs/BATCH2-BACKDROP.md`.

- Restored the approved `code.html` neural canvas: reference particle count, sizes, velocity, pulse, scroll drift, pointer repulsion, `125px` connection/`150px` pointer thresholds, alpha curves, coral/charcoal colors, opacity and fixed layering. The existing static SVG remains the server/no-JS/reduced-motion/compact/coarse-pointer fallback.
- Added one guarded rAF loop, hidden-document pause/resume, resize coalescing and particle preservation, DPR cap and change watch, complete listener teardown, squared-distance rejection and hoisted canvas styles. No new dependency, React state per frame, header/footer, homepage structure, inquiry, Services/Work or localization change.
- **PASS:** lint, typecheck, **148 tests / 16 files**, production build (22 static pages), production HTTP locale/route/link/fallback checks, original reference integrity and `git diff --check`. Temporary HTTP server stopped. **No browser executable**, so no screenshots, FPS/CPU measurement, contrast pass or native visual approval is claimed; ECHO-307/308 and ECHO-003/109 remain unchecked.
- Next Batch 3 (glass/typography/concept-card fidelity) requires separate owner authorization and browser evidence; it was not started.

### Visual fidelity Batch 3 — homepage glass, typography and concept details — 2026-11-11

**PARTIAL; implementation/local verification complete, browser visual/theme/RTL/rail acceptance pending.** Details, deviations and QA checks: `docs/BATCH3-VISUAL-DETAILS.md`.

- Restored the reference liquid-glass model (28% light / 35% dark, `blur(4px) saturate(140%)`, coral-tinted borders/shadows) with an opaque fallback, hero 2.25/3/3.75rem scale and translucent secondary CTA material, eyebrow dots, per-concept localized badges/accents and honest preview telemetry, 12px card copy, inquiry panel proportions and the dark right-side rail pill. Hover elevation is progressive and reduced motion removes transitions; no animation library.
- Preserved darker accessible action tokens instead of the failing source white-on-coral; kept technical placeholders (`*_PREVIEW`, em-dash telemetry) instead of source versions/capacity/HIPAA/SLA claims. Rail remains hidden below 1024px with 44px targets; no scroll-spy. Header/Footer, canvas, section order, inquiry contract, Services/Work content, API/DB/security and deployment were not changed. `.home-glass` is shared with Services/Work/details, so those surfaces need browser regression review.
- **PASS:** lint, typecheck, **154 tests / 17 files**, production build (22 static pages), production HTTP locale/route/preview/fake-metric/link/API/404 checks (loopback server stopped), reference integrity and `git diff --check`. **No browser executable**; no screenshots, rendered glass/RTL/zoom/rail-overlap, FPS/GPU or native interaction acceptance is claimed. ECHO-301/303/306/307/308 and ECHO-003/109 remain unchecked; ECHO-306 still needs the durable browser inquiry path.

## P4 — Conversion and trust pages
**Goal:** Visitors can investigate team and actual work before submitting a project.  
**Exit gate:** Public routes all render real reviewed content and navigation works.

- [ ] **ECHO-401 [P4]** `/services`: outcome-first description, scope/deliverables/examples of three pillars and nested sub-services. **Accept:** clear what is and isn't offered, CTA per section.
- [ ] **ECHO-402 [P4]** `/work`: filtering or simple grouped list of real, internal and concept items; default to simplest accessible layout. **Accept:** truthful badges and functional links. *(Concept category and demo entries superseded by ECHO-408's owner-approved launch-content update; published internal/client records only — acceptance evidence/review still open.)*
- [ ] **ECHO-403 [P4]** `/work/[slug]`: case-study template with problem, solution, contribution, stack, visuals, verified result, CTA. **Accept:** absent proof omitted, not invented; 404 for unknown slug. *(Concept detail routes superseded by ECHO-408; published DB records only — acceptance/review still open.)*
- [ ] **ECHO-404 [P4]** `/about`: real team identity, operating principles, roles/public profiles only when approved. **Accept:** no fictional people/credentials.
- [ ] **ECHO-405 [P4]** `/contact`: clear approved channels, shared real inquiry form, response expectation only if accurate. **Accept:** no nonfunctional handle/address.
- [ ] **ECHO-406 [P4]** `/privacy`: accurate disclosure about stored fields, purpose, retention, protection, contact rights, vendors/analytics; owner/legal review. **Accept:** mirrors real implemented behavior; mark blocker if policy unapproved.
- [ ] **ECHO-407 [P4]** Complete link, asset, and content evidence audit including example metrics, screenshots and company names. **Accept:** no false production claims or broken primary links.
- [ ] **ECHO-408 [P4]** Owner-approved launch-content update and lightweight content admin (A15): replace concept studies with seeded GraphDesk internal product under active development; publish approved email `echodevs.team@gmail.com`; wire Home/Work/About/Contact/footer to trilingual PostgreSQL content; add owner-only `/admin` for portfolio/team/contacts with scrypt auth, hashed sessions, strict cookie, origin/CSRF, DB rate limits, Zod validation, published-only views/roles, WebP PostgreSQL media storage and no inquiry access. **Accept:** all runtime checks/typecheck/lint/build/migration/HTTP/browser/native review/owner facts complete; no default accounts, drafts private, published-only views, inquiry isolation, `INQUIRIES_ENABLED=false`/noindex/empty sitemap defaults preserved. **Status: PARTIAL — implementation and local disposable runtime validation complete; hosted/managed-TLS provisioning, owner facts, native/editorial copy, legal/privacy and browser/mobile/accessibility acceptance remain open.**

### ECHO-401 implementation evidence — 2026-11-08

**PARTIAL acceptance; services implementation delivered.** `/fa/services`, `/en/services`, `/ar/services` render outcome-first descriptions of three pillars, 12 nested sub-services, possible deliverables, explicitly illustrative examples, exclusions and an inquiry CTA per pillar. Header/no-script/mobile navigation, shared reference-style footer and homepage service-detail links reach implemented destinations; locale switching retains `/services`. Existing inquiry implementation unchanged; no ECHO-402–407 pages implemented.

- **PASS:** lint, typecheck, **116 unit tests / 11 files**, production build (all three services routes prerendered), production HTTP locale/direction/metadata/link/404/homepage checks, **40 disposable PostgreSQL integration tests / 4 files** including actual production inquiry HTTP persistence, replay and failure paths. Temporary servers/cluster stopped; synthetic data removed. These fixtures are not browser E2E evidence.
- Browser launch attempted with installed temporary Playwright and Chromium sandbox enabled: executable missing. No install/download or security changes. **Outstanding:** rendered reference/theme/320–1440px/zoom comparison, native keyboard and native-language review. Checkbox remains open under the UI definition of done; no production readiness implied.
- Design mapping, content assumptions and exact changed-file list: `docs/P4-SERVICES.md`. Next recommended task: **ECHO-402**, separately authorized; this batch stops at ECHO-401.

### ECHO-402 implementation evidence — 2026-11-08

**PARTIAL acceptance; grouped work list implementation delivered.** `/fa/work`, `/en/work`, `/ar/work` render localized client/internal/concept groups with native jump links. No approved client/internal records are available, so honest empty states replace invented proof. Three existing homepage interface studies are visibly labeled concept/static preview; stack tags are explicitly possible implementation choices. Named CTAs reach the existing homepage inquiry; static previews link to the existing homepage gallery. No unbuilt detail route or fabricated live/source/result link; ECHO-403 not started.

- **PASS:** lint, typecheck, **121 unit tests / 12 files**, production build (three work routes prerendered), production HTTP locale/direction/metadata/groups/link/404/homepage/services/theme checks, original reference ZIP/hash/CRC/copy integrity, `git diff --check`. Owned temporary loopback server stopped. DB integration not run: no DB/API/inquiry contract changes and no persistence acceptance in ECHO-402.
- Header desktop/mobile/no-script and shared footer expose `/work`; locale switching preserves it. No homepage/services redesign, new dependencies, backend changes or infrastructure. Existing staged/unstaged work preserved.
- **Outstanding:** rendered responsive/theme/reference checks, native keyboard/focus/zoom/screen-reader checks and owner/native copy review. Browser not available; no launch/download attempted. Checkbox stays open. Verified project facts/assets/publication permissions are needed before real/internal entries can be published, not to build this list.
- Exact file list, design mapping, initial test-fixture failure and actual evidence: `docs/P4-WORK.md`. Next recommended task: **ECHO-403**, separately authorized. Stop after ECHO-402.

### ECHO-403 implementation evidence — 2026-11-10

**PARTIAL acceptance; concept details implemented.** Nine static `/{fa,en,ar}/work/{analytics,chat,booking}` pages extend the three existing concepts with localized problem, proposed solution/capabilities, illustrative workflow, unchanged static visual, scope/limitations, honest contribution, possible stack, related service links and existing inquiry CTA. Named listing/back links and shared Header/Footer/theme controls; language switching retains the slug. No client/internal case study, deployment, result or proof link fabricated; unavailable verified results omitted. Inquiry/DB/backend unchanged.

- **PASS:** lint, typecheck, **125 unit tests / 13 files**, production build (nine detail routes prerendered), production HTTP locale/direction/metadata/detail/link-target/unknown-slug localized 404 checks plus homepage/services/list/theme/redirect regressions; original reference ZIP/hash/CRC/copy integrity; `git diff --check`. Owned loopback test server stopped. Focused 16 tests / 3 files also pass. No PostgreSQL rerun: no related contracts changed.
- Reused reference-aligned warm surfaces, glass cards, badges, typography, spacing, buttons and responsive grids; no homepage redesign, dependencies, CMS, backend or deployment. Existing staged/unstaged work preserved. Exact files, decisions and evidence: `docs/P4-WORK-DETAILS.md`.
- **Outstanding:** actual rendered responsive/theme/reference comparison, keyboard/focus/screen-reader/zoom acceptance and owner/native copy review. No browser launched or downloaded; checkbox stays open and no release sign-off is implied. Real case publication still requires verified evidence and permission.
- Next recommended P4 task: **ECHO-404**, separately authorized and constrained by approved identity facts. This batch stops after ECHO-403.

### Consolidated UI/UX review — 2026-11-10

**PARTIAL review / browser acceptance BLOCKED.** ECHO-003, 105/107/108, 301–307 and 401–403 reviewed at source/fixture/HTTP level; no additional checkbox closed. Supplied original PNG inspected, not a new browser capture. No local browser executable or Fedora remote-control tool available; no downloads/security/network changes. Owner Firefox capture/keyboard/theme/zoom/console packet and source-observed reference differences: `docs/UI-UX-REVIEW.md`.

- **Fixed UX-01 (low, ECHO-403):** base CSS suppressed ordered workflow markers. Restored scoped decimal markers and accessible action-color numerals; new regression test failed before the fix and passes after. Rendered RTL marker placement still pending. No redesign, new pages or inquiry/backend changes.
- **PASS:** lint, typecheck, **63 focused tests / 8 files**, production build, localized HTTP routes/link-targets/404/theme-init/preview regressions, original reference integrity and diff whitespace. Temporary HTTP server stopped. Full unit suite/DB integration not repeated for this CSS-only fix. No browser console, native keyboard, responsive, zoom or visual fidelity pass claimed.
- Next evidence milestone: owner-side Firefox review and targeted remediation; next separately authorized product task remains ECHO-404 with approved identity facts. This review stops here.

### ECHO-404 implementation evidence — 2026-11-12

**PARTIAL acceptance; localized About/Team implemented.** `/fa/about`, `/en/about`, `/ar/about` render seven sections: collective team identity, capabilities, working principles, requirement discovery, a four-stage delivery path and client collaboration, plus a next-step panel. Profile notes and company-fact notes explicitly state that individual names/biographies/photos, founding date, office, registration and delivery statistics are not published because they are unverified. No individual member, client, metric, certification, guarantee or response-time claim was invented. Capabilities link to implemented service anchors; the final panel links to `/services`, `/work` and the existing localized homepage `#contact` inquiry. No form/API/DB/validation change.

- **PASS:** lint, typecheck, **169 unit tests / 19 files**, production build (three About routes statically generated), production HTTP locale/direction/metadata/section/link-target/unknown-locale-404 checks plus homepage/services/work/theme/redirect regressions; original reference ZIP/hash/CRC/copy integrity; `git diff --check`. Owned loopback test server stopped. Focused 45 tests / 6 files also pass. PostgreSQL rerun not required: no related contract changed.
- Header desktop/mobile/no-script navigation now marks About as implemented and current; the shared footer adds an About link in its status row. Language switching preserves `/about`. Reused approved section/glass/type/token language with one narrow `about.css`; no redesign, dependency, CMS or deployment. Existing files preserved; exact evidence and file list: `docs/P4-ABOUT.md`.
- **Outstanding:** actual rendered responsive/theme/reference comparison, native keyboard/focus/screen-reader/200% zoom checks and owner/native copy review (collective-identity wording and unpublished-profile statements). No browser launched or downloaded; checkbox stays open; no release sign-off implied.
- Next recommended P4 task: **ECHO-405 `/contact`**, separately authorized. This batch stops after ECHO-404.

### ECHO-405 implementation evidence — 2026-11-12

**PARTIAL acceptance; localized Contact implemented.** `/fa/contact`, `/en/contact`, `/ar/contact` render intro, inquiry and next-step sections. The inquiry block reuses the single existing `InquiryForm`; `InquiryForm` gained only an optional `sourcePage` prop (default `/${locale}`, Contact passes `/${locale}/contact`). No second form/validation/submission/API/DB/schema/idempotency/rate-limit change. Guidance lists five useful inputs; next steps state confirmation/reference, context review and follow-up/written scope without inventing a response time or SLA. Honest copy states success only after storage and that an unavailable service keeps the draft while reporting unconfirmed storage.

- Direct contact channels are not published: no email, phone, social profile, office, registration or availability claim was invented. A localized "direct channels" note records that the implemented contact path is the project inquiry and that verified channels will be added when approved. This is the remaining owner-content dependency.
- Header desktop/mobile/no-script navigation now treats Contact as a real destination and marks it current; the Header CTA and shared footer link target `/${locale}/contact`. Locale switching preserves `/contact`; mobile dialog/keyboard markup and theme controls are unchanged. Existing Services/Work/About inquiry CTAs still use the localized homepage `#contact`.
- **PASS:** lint, typecheck, **183 unit tests / 20 files**, production build (three Contact routes statically generated), production HTTP locale/direction/metadata/section/shared-form/link-target/unknown-locale-404 checks plus homepage/services/work/about/theme/redirect regressions; original reference ZIP/hash/CRC/copy integrity; `git diff --check`. Owned loopback test server stopped. PostgreSQL rerun not required: no related contract changed.
- Reused approved section/glass/type/token language with one narrow mobile-first `contact.css`; no redesign, dependency, client page island, Canvas/CMS/admin/deployment change. Existing files preserved; exact evidence and file list: `docs/P4-CONTACT.md`.
- **Outstanding:** actual rendered responsive/theme/reference comparison, native keyboard/focus/screen-reader/200% zoom checks and owner/native copy review, plus a verified public contact channel if the owner wants one published. No browser launched or downloaded; checkbox stays open; no release sign-off implied.
- Next recommended P4 task: **ECHO-406 `/privacy`**, separately authorized. This batch stops after ECHO-405.

### ECHO-406 implementation evidence — 2026-11-12

**PARTIAL acceptance; localized Privacy disclosure implemented; policy blocker open.** `/fa/privacy`, `/en/privacy`, `/ar/privacy` render seven sections covering collected inquiry fields and purpose, storage/access, temporary replay and throttling records, retention/deletion requests/backups, third parties/analytics/cookies, and update status. The page labels itself a working technical disclosure with legal review pending and states that legal entity, jurisdiction, privacy contact, retention and legal basis are unapproved and real-user intake remains blocked.

- Grounded in the actual implementation: 32 KiB JSON-only exact-origin endpoint, transaction/commit-only success, insert-only app role, separate readback/erasure capability groups, 24-hour replay metadata, 10-minute keyed network throttling, raw IP absent from inquiry rows, no business retention/automatic purge, replay-safe single-record erasure CLI, encrypted backups that may outlive live-row deletion, no analytics/marketing cookies or external notification provider, self-hosted WOFF2 fonts, `echo_theme` localStorage and read-only `echo_locale` handling. No legal entity, DPO, privacy email, jurisdiction/legal basis, fixed retention, certification or deletion guarantee was invented.
- The shared inquiry form now renders a localized `/privacy` link above its fields on both homepage and Contact; the footer bottom row links to `/${locale}/privacy`. Inquiry schema, validation, submission, API, persistence, idempotency and rate limits are unchanged; no consent checkbox added. Header primary navigation is unchanged; locale switching preserves `/privacy`.
- **PASS:** lint, typecheck, **192 unit tests / 21 files**, production build (three Privacy routes statically generated), production HTTP locale/direction/metadata/section/card/link/footer/no-form/unknown-locale-404 checks plus all prior page/theme/redirect regressions; original reference ZIP/hash/CRC/copy integrity; `git diff --check`. Owned loopback test server stopped. PostgreSQL rerun not required: no related contract changed.
- Reused approved section/glass/type/token language with one narrow mobile-first `privacy.css`; no redesign, dependency, client page island, Canvas/CMS/admin/analytics/deployment change. Exact evidence and file list: `docs/P4-PRIVACY.md`.
- **Outstanding:** actual rendered responsive/theme/reference comparison, native keyboard/focus/screen-reader/200% zoom checks and owner/native copy plus legal review. D6 (retention, jurisdiction, vendor disclosure, request contact, analytics/consent policy) remains open; checkbox stays open and no compliance or release sign-off is implied.
- Next recommended P4 task: **ECHO-407 link, asset and content evidence audit**, separately authorized. This batch stops after ECHO-406.

### ECHO-407 implementation evidence — 2026-11-12

**PARTIAL acceptance; link/asset/content audit delivered, no broken primary links or false production claims found.** All 27 localized marketing routes were rendered through the production server; every one of the 73 unique same-origin `href`/`src` destinations returns 200, every fragment resolves, ids are unique, and no empty, `#`, `javascript:`, protocol-relative or external URL exists. Localized 404s, explicit-locale immunity and non-served reference/`code.html` paths were re-verified.

- **Fixed** two stale statements that contradicted the delivered Contact page: About `next.note` now says the inquiry is implemented on both the homepage and the Contact page, and shared `contactsPending` now names unverified public email/phone/social channels and the inquiry as the available contact path (FA/EN/AR, used by homepage and footer). **Also fixed** the Work primary-nav link so it keeps `aria-current="page"` on the nine `/work/{slug}` concept-detail routes, and the footer link that implied verified selected work now reads "Demos and concept studies" / "دموها و طرح‌های مفهومی" / "النماذج والدراسات التصورية". Regression assertions added to the header/footer unit tests and the production HTTP crawl.
- **Verified**: concept work is labeled concept/static preview with possible-not-deployed stack tags; no client names, testimonials, awards, certifications, guarantees, profiles, office, registration or response-time claims; reference-only metrics/certifications (`CPU: 14%`, `RPS: 2,450`, `LATENCY: 18ms`, `TOKENS: 420/s`, `HIPAA`, `GDPR`, `24/7`, `SMS GATEWAY`, `FAISS`, `LangChain`, `TanStack`, `Redis Cache`, `SaaS_v2.4`) remain absent from source and rendered HTML; message keys have no missing/extra locale entries and no accidental English fallback.
- **Assets**: no raster images/screenshots are published; decorative inline SVGs are `aria-hidden` and `icon.svg` carries `role="img"` with a label; six self-hosted WOFF2 subsets are served as `font/woff2` with `public/fonts/README.md` provenance and `OFL.txt` (SIL OFL 1.1); ICO/SVG favicons match the brand mark; frozen reference hashes/CRCs pass. New `tests/unit/assets.test.ts` guards font references, license evidence and the absence of unlicensed raster assets; `scripts/smoke-http.mjs` now crawls every localized document and fails on broken destinations, fragments, duplicate ids, placeholder/external URLs or missing fonts.
- **PASS:** lint, typecheck, **199 unit tests / 22 files**, production build (27 localized marketing routes plus root/404/API/icon), full production HTTP crawl plus prior locale/route/content/404/redirect regressions and Work detail current-state (owned loopback server stopped), original reference integrity and `git diff --check`. PostgreSQL integration not repeated: no schema/API/validation/persistence/idempotency/rate-limit change.
- **Owner decisions remain open:** verified public contact channel(s), legal entity/company facts, privacy/legal acceptance (D6), real client/internal proof, screenshot/partner-name publication, and whether to consolidate in-content inquiry CTAs onto `/{locale}/contact` (both current destinations work; split is the documented ECHO-405 UX decision).
- **Outstanding:** rendered desktop/narrow/two-theme/RTL comparison of changed shared surfaces, native keyboard/focus/screen-reader/200% zoom checks and owner/native copy review. No browser launched or downloaded; checkbox stays open; DOM/HTTP/asset tests are not visual, legal or accessibility acceptance. Evidence, findings table and file list: `docs/P4-AUDIT.md`. This batch stops after ECHO-407.

### ECHO-407 follow-up verification — 2026-11-12

**PARTIAL; existing implementation `9299ca3` revalidated, no new production defect
confirmed.** Added whole-marketing DOM link/illustration/privacy/locale guards and
authored-stylesheet URL/WOFF2 signature checks. **PASS:** 87 focused tests/10 files,
changed audit tests rerun 31/2, lint/typecheck/build, production HTTP crawl (27 routes,
73 destinations), original reference hashes/CRCs. No PostgreSQL rerun or intake change.

Existing Ubuntu WebKitGTK tooling supplied **35 narrow browser spot checks and
eight inspected 375×1000 captures**, FA/EN/AR, light/dark and RTL, including actual
menu Enter/Tab/Escape/focus return and visible localized inquiry privacy. Desktop
window captures were blank/partial; alternative snapshot capture lacked its Cairo
converter. Cause remains unverified; no download/security workaround or speculative
CSS fix. Full desktop/reference, keyboard/screen-reader/zoom/native-copy acceptance
remains open. ECHO-406 `425f765` policy/legal/browser gates are unchanged. Exact
findings, paths and limitations: `docs/P4-AUDIT.md` follow-up section. No checkbox
closed, release or next task started.

### ECHO-407 desktop capture follow-up — 2026-11-12

**PARTIAL; harness corrected, not production styling.** Reproduced missing desktop
footer in historical GDK readback; paired WebKit snapshots contain the content with
mapped/drawable GTK, correct allocation, loaded fonts and visible footer geometry.
Underlying driver cause remains unproven. Uses installed public WebKit/Cairo APIs
through `ctypes` instead of the unavailable optional Python Cairo converter; no
download, dependency, security/global rendering or marketing-source change.

- **PASS:** 93 real WebKit browser spot assertions and 13 inspected viewport PNGs:
  EN/light and FA/dark Home, AR/dark Services, FA/light Contact/privacy focus,
  EN/dark Privacy at 1440×1000, plus EN/dark About at 375×1000; deliberate footers,
  no sampled horizontal overflow. Evidence: `test-results/echo-407-20261112-144603/`.
- **PASS:** 6 focused snapshot/serialization/error/timeout tests, Python syntax,
  original reference hashes/CRCs and diff whitespace checks. Full application/DB
  checks not repeated for this tooling-only change. Temporary server stopped.
- Reference source and supplied scaled screenshot compared; faithful offline HTML
  render blocked by remote Tailwind/font dependencies. Recorded existing header,
  typography, CTA palette and glass/particle differences without styling changes.
  Fidelity, broad browser/accessibility/native-copy and ECHO-406 policy/legal gates
  remain open. Exact reproduction, file inventory and evidence: `docs/P4-AUDIT.md`
  desktop capture section. No checkbox closed, release or next task started.

### ECHO-407 A14 Step 1 follow-up — current A15 content

**PARTIAL.** The current-branch audit, targeted corrections, and outstanding
reviewer decisions are in [the A15 audit addendum](docs/LAUNCH-CONTENT-MATRIX.md#echo-407-current-a15-audit).
ECHO-402–408 checkboxes remain open: local implementation and verification are
not final native, editorial, owner, legal, browser or release acceptance.
Next after independent review: obtain the remaining owner fact packet and named
C1 reviewers, then apply their approved facts, omissions and wording in C2.

### ECHO-408 implementation evidence — 2026-12-27; runtime validation 2026-12-28

**Later hosted CI baseline:** GitHub Actions [run 52462555445](https://github.com/echodevs-team/website/actions/runs/52462555445)
completed successfully on `integration/v1-staging-candidate` at
`9512e80c2e73a0bda16b71e02c07e750568be1e0`. This supersedes the earlier
local-only descriptions for that revision and confirms the existing CI workflow,
not hosted content-admin PostgreSQL coverage, managed TLS, or deployment.

**PARTIAL — local implementation and disposable runtime validation passed;
hosted and owner/legal/native acceptance remain open.** Implemented the
owner-approved A15 launch-content update and lightweight content admin on
`integration/v1-staging-candidate`, committed locally as `55245bd` and
`964cc4f` (not pushed). The 2026-12-28 validation follow-up (runtime fixes,
migration/role/admin HTTP tests, browser rehearsal, docs and QA records) is
local-only and not pushed or merged.

- **Content and public UI:** added additive migration `db/migrations/003_content_admin.sql`
  (content/media/admin tables, `published_*` security-barrier views, deterministic
  seeds) and `scripts/provision-content-roles.mjs` (reader/admin `NOLOGIN` groups
  with no inquiry access; no logins seeded); added isolated content/admin pools
  (`CONTENT_DATABASE_URL`/`ADMIN_DATABASE_URL`, optional managed TLS modes).
  Replaced the three concept/demo studies and detail routes with DB-backed
  published portfolio/team/contact reads (`force-dynamic`, no draft metadata,
  unknown/draft `/work/[slug]` returns 404, gated empty sitemap). Seeded GraphDesk
  as an internal product under active development with no invented stack, links,
  images, metrics or client results; seeded published email
  `echodevs.team@gmail.com`; About renders published team members or an honest
  empty directory. Localized FA/EN/AR records and RTL fields; approved visual
  baseline and CSS logical properties preserved.
- **Admin:** `/admin` and `/admin/login` (English UI, `noindex, nofollow`, server
  session guard) plus `/admin/api/**` route handlers for login/logout, portfolio,
  team, contacts, reorder and media upload/preview. `node:crypto` scrypt password
  hashing; opaque 32-byte session token stored only as SHA-256; `HttpOnly`,
  `SameSite=Strict`, `Path=/admin` cookie (Secure on HTTPS), 8h TTL; exact
  `ADMIN_ORIGIN` origin check, per-session constant-time CSRF token, DB-backed
  login rate limits (global >30 / account >5 per 15 minutes), Zod input schemas,
  bounded JSON/body parsing, unpublished/published completeness rules. No seeded
  admin accounts; `scripts/admin-account.mjs` creates/resets accounts interactively.
  Media uploads restricted to JPEG/PNG/WebP ≤8 MiB/16 MP, auto-rotated and
  re-encoded to metadata-stripped WebP ≤4096 px/≤2 MiB, stored as `bytea` in
  PostgreSQL; `/media/[id]` serves only `published_media` with ETag/304 and safe
  headers; admin previews require session.
- **Security boundary:** public repository queries only `published_*` views;
  content/admin DB groups have no privileges on inquiry tables or
  `schema_migrations`; inquiry code/flow untouched; public rendering revalidates
  contact/links/team URLs; `INQUIRIES_ENABLED=false`, preview `noindex, nofollow`
  and empty sitemap defaults remain. `.env.example` documents blank content/admin
  vars; `docs/CONTENT-ADMIN.md` records setup/workflow; `SCOPE.md` v1.3.0,
  `docs/DECISIONS.md` A15 (and A01/D1–D3 notes), `docs/LAUNCH-CONTENT-MATRIX.md`
  and `docs/parallel/NOW.md` updated.
- **Runtime validation actually executed (2026-12-28, Node v24.22.1 / npm
  11.19.1, loopback only):**
  - `npm run lint` and `npm run typecheck` → PASS; `npm test` → 45 files / 498
    tests PASS; `npm run build` → PASS.
  - `npm run test:http` → PASS: 18 localized documents, 62 unique destinations,
    localized/unknown-locale 404 fallback, trailing-slash canonicalization,
    preview robots/sitemap behavior and no preview origin/canonical/hreflang leaks.
  - `npm run test:content-admin` → 2 files / 14 tests PASS plus database log
    privacy PASS. Migration 003 upgraded a populated inquiry-only database
    without losing inquiries/replays/limits; `echo_content_reader` sees only the
    five published views; `echo_content_admin` CRUDs content/admin tables without
    draft leakage or inquiry access; `echo_app` stays inquiry insert/update-only.
    Production HTTP tests covered anonymous denial, invalid login, expired/
    logged-out/disabled sessions, exact `Origin`/per-session CSRF, account/global
    rate limits, portfolio/team/contact CRUD/reorder/publish/unpublish/delete,
    FA/EN/AR validation, draft/private exclusion from public HTML/API/metadata/
    sitemap, media upload/re-encode/WebP/public-only serving, approved email,
    removed-concept routes, and isolated inquiry submission/readback refusal.
  - `npm run test:inquiries -- --http` → 5 passed + 1 skipped files (45 passed /
    9 skipped tests) and `npm run test:operations` → 14 tests PASS, both with
    database log privacy PASS.
  - `npm run rehearse:content-admin` → PASS using installed WebKitGTK/Xvfb
    against an ephemeral production server and disposable PostgreSQL: synthetic
    login → draft privacy → edit → publish → FA/EN/AR public pages → sign out;
    persisted fields, session revocation, HTTP/database log privacy and
    disposable cluster removal all passed. Synthetic data removed; no external
    origin or real credentials used.
- **Runtime defects fixed during validation:** Next.js streaming `notFound()`
  emitted a bare error shell for unknown/draft dynamic work slugs, so
  `src/proxy.ts` + `src/lib/content/work-route.ts` now preflight published slugs
  and invalid-locale localized marketing paths to the unmatched localized 404
  document (true HTTP 404, single `noindex`, preserved locale); `src/app/robots.ts`
  made dynamic so runtime `ECHO_PUBLIC_INDEXING`/`ECHO_SITE_ORIGIN` are honored;
  corrected `sharp` type imports, admin login navigation refresh, a stale `/work`
  smoke assertion, a role-script comment that tripped the source guard, admin
  eyebrow letter-spacing scoped to `:lang(en)` (and the typography fallback
  expectation under the owner-approved copy with no direction arrows), and the
  browser audits that still targeted removed concept routes. Added
  unit/HTTP/migration/admin/browser coverage and QA registry definitions for the
  new suites; no owner/legal/native gate or QA manual record was self-approved.
- **Clean-tree QA record (2026-12-28/29):** `npm run qa:run -- --include-opt-in`
  at `d10296b` recorded **31 PASS / 0 FAIL / 1 BLOCKED / 0 STALE / 11 NOT_RUN**
  across 43 cases / 26 suites (records committed as `4bdd8a5`; earlier
  clean-tree failure records at `7f551c6` and dirty-tree audit records at
  `6d22d8e` remain in the append-only history and are superseded). The 31
  passing cases include `BROWSER-CONTENT-ADMIN`, `PG-CONTENT-ADMIN-HTTP`,
  `PG-CONTENT-MIGRATION-ROLES`, all four legacy WebKit browser audits retargeted
  to current routes (`d10296b`), `PG-INQUIRY-HTTP-E2E`, `PG-INQUIRY-INTEGRATION`
  and `PG-OPERATIONS-RECOVERY`. `MANUAL-FIREFOX-GLASS` stays BLOCKED and the
  eleven other manual owner/legal/native/release cases stay NOT_RUN; local
  automated success is not release acceptance or hosted/owner approval.
- **Ownership/limits:** `sharp@0.35.5` is in `package.json`/lockfile; local
  typecheck, media processing and production build passed. Hosted/managed-TLS
  database provisioning, clean CI install and deployment remain unverified.
- **Open gates/blockers:** owner facts still missing for real team members
  (names, roles, bios, images, profile links), GraphDesk details beyond the
  approved under-development description (stack, screenshots, links, results),
  optional phone/social/business channels, legal/controller/retention/operator/
  privacy notices, and native FA/AR + editorial EN copy review. Hosting/provider/
  region/budget, production origin/DNS/TLS, managed DB TLS/CA/roles, secrets,
  isolated staging/rollback/monitoring, browser/mobile/accessibility acceptance,
  legal/privacy approval and the mandatory private-analytics scope decision
  (`SCOPE.md` §8.4/§12.1, A13) remain open; no push/deploy/merge to main,
  public intake or indexing is claimed. Local disposable validation is not
  release acceptance. Next step: owner review of `/admin` workflow and supplied
  facts, then clean CI/hosted staging/TLS/role provisioning validation before any
  launch approval.

#### ECHO-408 independent review findings

ECHO-408 remains **PARTIAL**. R01 awaits hosted provider verification; R02 has
local database and HTTP evidence but remains **PARTIAL**. R03 is **PARTIAL**;
R04–R07 are **OPEN**. See the
[source evidence and closure criteria](docs/CONTENT-ADMIN.md#echo-408-independent-review-findings)
and the [recommended batch order](docs/parallel/NOW.md#next--recompute-after-acceptance-not-pre-authorized).
Registration does not change any QA or owner acceptance record.

| Finding | Severity | Status | Follow-up |
|---|---|---|---|
| `ECHO-408-R01` | High | PARTIAL | Shared managed TLS policy verified with synthetic certificates and local PostgreSQL (`PG-CONTENT-MANAGED-TLS`); verify both tools and runtime pools with the approved provider's CA, DNS name and scoped credentials. |
| `ECHO-408-R02` | High | PARTIAL | `PG-ADMIN-SESSION-REVISION` covers both commit orders for reset, disable and disable/re-enable in production-build HTTP tests, plus migration and rollback checks on disposable PostgreSQL. The independent reviewer accepted the new HTTP concurrency evidence. Dynamic vulnerable-baseline comparison remains absent. |
| `ECHO-408-R03` | High | PARTIAL | `PG-CONTENT-ADMIN-HTTP` verifies shared login limits, valid-login denial and deterministic recovery against two local app instances; application protections are unchanged. Owner-approved ingress/recovery and staged verification of containment and recovery time remain required. |
| `ECHO-408-R04` | Medium | OPEN | Identify and safely clean up unused media while protecting draft and published references. |
| `ECHO-408-R05` | Medium | OPEN | Document public outage behavior and measure DB capacity and work-slug lookup cost. |
| `ECHO-408-R06` | Medium | OPEN | Run disposable PostgreSQL content-admin integration coverage in hosted CI. |
| `ECHO-408-R07` | Medium | OPEN | Separate save and refresh outcomes, make retries safe, and reject stale edits. |

**Remaining Batch A follow-up when hosted work resumes:** Independently review the local R03 evidence and
complete `ECHO-408-R01` provider verification with separately approved staging
access. For R03, obtain owner approval of ingress and recovery before staging
acceptance. Batch B still starts with R04 after Batch A, subject to separate
authorization. A14 launch-first sequencing is unchanged.

## P5 — Full trilingual product, not a language toggle mock
**Goal:** Every required route and transaction is good in Persian, English and Arabic.  
**Exit gate:** Language matrix complete; no wrong direction, missing dictionary keys, fake translations or SEO gaps.

- [x] **ECHO-501 [P5]** Build localized content dictionaries/types and parity validation. **Accept:** missing key fails CI.
- [ ] **ECHO-502 [P5]** Translate navigation, service content, pages, CTA, form validation, loading/success/error/404, accessible labels. **Accept:** full coverage; copy owner reviews sensitive claims.
- [x] **ECHO-503 [P5]** Audit RTL/LTR including mixed email/phone/URL/code, number shaping, inline icons, directional layout, mobile navigation. **Accept:** screenshot and keyboard matrix pass.
- [x] **ECHO-504 [P5]** Retain equivalent route/slug on language switch; store intentional user preference. **Accept:** changing language on project detail stays on same project.
- [x] **ECHO-505 [P5]** Validate font loading/fallback, Arabic shaping, content expansion, Persian punctuation and appropriate localized formatting. **Accept:** no clipping and readable mixed scripts.
- [ ] **ECHO-506 [P5]** Localized metadata, canonical URLs, `hreflang`, sitemap/robots, locale-aware 404. **Accept:** scripted HTML inspection for each locale route.

### ECHO-501 localization parity — 2026-11-12

**PASS for the stated acceptance; native-copy/browser acceptance remains under P5.**
Typed `Record<Locale, ...>` modules already prevent missing keys at typecheck; added
recursive parity/terminology guards and corrected confirmed trilingual defects
(Arabic plural address, Persian pillar term, SaaS naming, inquiry/preview
contradiction, homepage form accessible name, duplicate form legend). **PASS:** 17
new localization tests; 244 tests/24 files; lint; typecheck; production build (27
localized routes); HTTP crawl (27 documents, 73 destinations); reference
hashes/CRCs. No PostgreSQL rerun, intake/API change or browser/download. Native
reading quality, brand transliteration, legal/privacy wording and rendered
RTL/keyboard/zoom gates remain open and are not claimed. Details:
`docs/P5-ECHO-501.md`; terminology: `docs/I18N-TERMINOLOGY.md`. ECHO-502 and later
tasks not started.

### ECHO-502 translation coverage — 2026-11-12

**PARTIAL — coverage PASS; acceptance stays open pending owner review of sensitive
claims, native FA/AR review and legal sign-off.** Audited all 27 localized
marketing routes plus shared chrome, inquiry form/validation/status copy,
404/no-script, metadata and accessible labels. One confirmed defect fixed: the
homepage route was the only marketing page without a localized
`<meta name="description">`; it now uses `homeContent[locale].lead`, asserted by
the HTTP smoke test. Added `tests/unit/claims.test.ts` to reject fabricated
contact/compliance/uptime markers across locales, and documented intentional
non-localized technical tokens plus claim guardrails in
`docs/I18N-TERMINOLOGY.md`. Privacy/operational wording was verified against the
handler, limits, schema, roles and cookie/localStorage usage; unresolved
identity/legal/retention/hosting/operator items are recorded as intake Blockers.
**PASS:** 25 files/245 tests; lint; typecheck; production build (33 static
outputs, 27 localized routes); HTTP crawl; reference verification. No API/DB,
intake, `noindex`, UI redesign, analytics or deployment change; no PostgreSQL
rerun or browser audit. Owner decision package:
`docs/P5-ECHO-502-OWNER-REVIEW.md`; evidence: `docs/P5-ECHO-502.md`. ECHO-503 and
later tasks not started.

### ECHO-503 RTL/LTR browser audit — 2026-11-12

**PASS for the stated acceptance (screenshot + keyboard matrix) under WebKitGTK;
cross-engine/native/screen-reader/zoom gates stay with ECHO-505/601/605.** Added
`scripts/audit-rtl.py`, a real WebKitGTK 2.52.6 + Xvfb harness that builds its own
private loopback server, captures 71 viewport PNGs and asserts bidi direction,
overflow, `bdi` isolation, number stability, nav order, rail overlap and mobile
drawer behavior across all 27 localized routes at 1440/1024/768/375/320 px in
light and dark. Fixed two confirmed RTL defects: localized name/description fields
no longer force empty-field LTR (`dir="auto"` removed; email/phone stay LTR), and
concept chat tails use logical corner radii so they mirror. **PASS:** 1022 audit
checks/71 screenshots (commit `969f97f`), 12 focused form tests, 25 files/245
tests, lint, typecheck, production build, HTTP crawl, reference verification,
diff/secret scan. Evidence ZIP:
`test-results/echo-503-browser-evidence.zip` (8,334,317 bytes, CRC-verified);
report: `docs/P5-ECHO-503.md`. No Chromium/Firefox, native-reading, human
screen-reader/zoom, full visual-fidelity or legal/privacy acceptance claimed; no
API/DB, intake, `noindex`, redesign or deployment change. ECHO-504 and later tasks
not started.

### ECHO-504 locale switching — 2026-11-12

**PASS for route/slug retention and intentional preference persistence.** Audited
all nine marketing route families (homepage, services, work, analytics/chat/
booking, about, contact, privacy) across FA/EN/AR in desktop, mobile drawer,
no-script and 404 contexts. Route/slug retention already worked via `path`; the
confirmed gaps were preference persistence and fragment carry-over. One shared
client switch now writes the validated one-year `echo_locale` cookie on an
intentional choice and appends only safe in-page fragments; privacy copy in all
three locales now discloses the cookie. Query strings are intentionally not
propagated. Unknown slugs/locales fall back to localized-404 home links, and
trailing slashes 308 to the canonical path. **PASS:** targeted WebKitGTK run (37
checks/8 screenshots, commit `406adc3`), 14 new route/cookie tests, 26 files/259
tests, lint, typecheck, production build, HTTP matrix over 27 documents,
reference verification, diff/secret scan. Evidence ZIP:
`test-results/echo-504-locale-switch-evidence.zip` (649,019 bytes, CRC-verified);
report: `docs/P5-ECHO-504.md`. Owner visual follow-ups from ECHO-503 are recorded
in `docs/ECHO-503-VISUAL-FOLLOWUPS.md` and remain open; no cross-engine, native,
screen-reader/zoom or full visual-fidelity acceptance claimed. ECHO-505 and later
tasks not started.

### ECHO-VF01 targeted visual corrections — 2026-11-13

**PASS for the three owner-confirmed corrections.** Narrow authorized batch:
sticky-header legibility, Work content hierarchy and About introduction copy.
Baseline `8e8f746`; commits `70e414f`, `dd88984`, `2abcdfc`. The header glass fill
rose from 82% to 90% with a 16px blur (plus the WebKit-prefixed property);
measured band edges fell to 0.0000 in every previously affected mobile case and
0.0008/0.0016 at 768/1024, with sticky behaviour, drawer geometry and focus
unchanged. Work now leads with the published concept studies
(`workDisplayOrder`) while empty client/internal groups remain honest at 115 px
instead of 254 px: concept section 924→416 px and three concept cards inside the
initial 1440×900 viewport (0→3). At 375 px the concept heading enters the first
viewport; the first card is 30–31 px below the fold in FA/EN. About FA/EN/AR
descriptions/team/notes were rewritten as purpose/capability/collaboration copy
with no defensive verification phrasing, invented people or claims; internal
commentary moved to docs. **PASS:** 25 before + 25 after WebKitGTK 2.52.6/Xvfb
captures (146/167 checks), 14 focused tests, 27 files/263 tests, lint, typecheck,
production build, HTTP matrix, reference verification, diff/secret scan. Evidence
ZIP: `test-results/echo-vf01-visual-evidence.zip` (3,847,495 bytes, CRC- and
PNG-verified); report: `docs/ECHO-VF01.md`. Limitations: this harness rasterises
no backdrop blur (opacity layer only; owner GPU-browser check needed), no
Chromium/Firefox, native-language, screen-reader/zoom or owner sign-off. Findings
#4–#6 remain deferred; ECHO-505 and later tasks not started.

### ECHO-VF01-R1 targeted visual follow-up — 2026-11-13

**PASS for the copy correction and evidence-manifest fix; Firefox GPU header
check remains a pending manual test.** Follow-up from the independent review of
ECHO-VF01. About no longer states a team size in FA/EN/AR (headings now "A team
aligned around the problem" / «تیمی هم‌راستا برای حل مسئله» / «فريق يجمع خبراته
لحل المشكلة», plus the adjacent collaboration paragraph), with a regression guard
that scans the whole About content tree for unsupported size phrasing. The
evidence harness now builds URLs through `scripts/evidence_manifest.py`, which
fixes `/facontact` → `/fa/contact`, records `testedSourceRevision` and
`worktreeDirty`, and leaves `documentationRevision` null for a human to assign;
`scripts/test_evidence_manifest.py` covers the regression. Copy and harness
changes are committed as `a94fb57`. New About-only run from clean `a94fb57`:
39 checks, 6 captures at 375 and 1440, URLs `/fa/about` etc. **PASS:** lint, typecheck, 32
files/328 tests, production build, HTTP matrix, reference verification, 15 Python
harness tests. Evidence ZIP:
`test-results/echo-vf01-r1-about-evidence.zip`; report:
`docs/ECHO-VF01-R1.md`. No header CSS change: WebKitGTK software rendering cannot
prove backdrop blur, so `MANUAL-FIREFOX-GLASS` stays NOT_RUN with an owner-ready
procedure instead of a claimed pass.

### B1-ISSUE-03-R1 owner-requested header revision — 2026-12-20

**IMPLEMENTED and consolidated for visual review; owner visual acceptance pending (unchecked).** The owner superseded the B1-ISSUE-03 hide-at-top behavior: at `scrollY = 0` the complete header is visible as a transparent boxless overlay, and scrolling transitions smoothly to the Liquid Glass surface at 88% background opacity (initial 85–90% tuning range) with 24/16 px hysteresis, never hiding the header or its controls. Non-homepage first sections clear the fixed header at 7rem; the homepage hero is unchanged. Reduced motion disables transitions, the no-script fallback remains opaque with duplicated navigation, and ECHO-109 work was preserved and consolidated on the isolated `review/visual-integration` branch from `origin/main` (`a3c3ef6`). **Validation on the consolidated branch:** `npm test` PASS (41 files/456 tests), lint, typecheck, production build, `test:http` PASS (27 documents/73 destinations), `qa:validate` PASS (31 tests/12 manual/15 suites), `py_compile` PASS, `git diff --check` PASS; WebKitGTK consolidated review captures PASS (24 screenshots/602 checks at `test-results/visual-review-after-20261220-175157/` in the integration worktree). Prior B1-only evidence from the original worktree remains at `test-results/b1-issue-03-r1-before-20261220-082944/`, `test-results/b1-issue-03-r1-after-20261220-084230/`, and `test-results/b1-issue-03-r1-after-20261220-084132/`. Report: `docs/B1-ISSUE-03-R1.md`. Limitations: WebKitGTK software rendering only; no Firefox/Chromium/GPU, so `MANUAL-FIREFOX-GLASS` stays NOT_RUN; capture manifest records the pre-commit dirty tree and no QA result was recorded against it. Owner review of the top/scrolled screenshots and Firefox glass check remain open.

### Visual review staging deployment — 2026-12-20 (updated 2026-12-25)

**Actual visual-only deployment (2026-12-25):** `review/visual-integration` at `0653a7c6ffbe1b8600c590e68a3c18eb9e13445c` was deployed to `test.echodevs.ir`. Observed response: **HTTP 200** with preview **`noindex, nofollow`**. The web service was subsequently stopped and PostgreSQL remained stopped. This was visual-only: no production merge, DNS/TLS change, database change, `INQUIRIES_ENABLED` enablement, analytics or public intake occurred. **Owner visual acceptance and real hosted inquiry-to-DB verification remain pending.** ECHO-109 and B1-ISSUE-03-R1 remain unchecked; no staging or production acceptance PASS is recorded.

**Prior readiness record (2026-12-20):** the owner approved staging deployment of `review/visual-integration`; the candidate was based on `origin/main` `a3c3ef67b07039b9b943842ce0a6dedb913fa649`, with visual work at `a153b02183872ba41e927ee808ac798567a6d69c` and roadmap/copy commits `0160454ae89ffb5a72e45a3545d10332b082502b`, `85cfc473687fc38a12a527d5e18f79973d22e839` and `0653a7c6ffbe1b8600c590e68a3c18eb9e13445c`. Hosted GitHub Actions `CI` runs `50660663815` on `0160454` and `50659552362` on `a153b02` succeeded. The VM had no Runflare CLI or portal/API credentials, so the actual deployment was performed outside this VM on 2026-12-25. Visual-only review requires `INQUIRIES_ENABLED=false`, `ECHO_PUBLIC_INDEXING=false` (or unset) and `ECHO_SITE_ORIGIN` unset so the preview stays `noindex, nofollow` with crawling disallowed; no database/secret variables are required because the disabled inquiry route returns 503 without touching storage.

- **Remaining visual acceptance requirements:** owner real-browser review covering FA/EN (plus AR regression), desktop and mobile, light/dark, header at `scrollY = 0` (transparent boxless) and scrolled (88% Liquid Glass), mobile hero inset and intrinsic CTA sizing, non-homepage header clearance, reduced-motion/no-script behavior, and `MANUAL-FIREFOX-GLASS` on the Fedora host. Record actual evidence before marking ECHO-109 or B1-ISSUE-03-R1 accepted; both remain pending/unchecked. Real hosted inquiry-to-DB verification through the deployed ingress/PostgreSQL path also remains pending and unverified; PostgreSQL remained stopped and public intake remains disabled. No production merge or release sign-off is implied.

### Local combined integration candidate — 2026-12-25

**Local-only integration candidate; verification recorded, not merged into `main`, not pushed and not deployed.** Branch `integration/v1-staging-candidate` in `/home/worker2/projects/echodevs-integration` is based on verified `origin/main` `a3c3ef67b07039b9b943842ce0a6dedb913fa649` and merges `origin/review/visual-integration` (`0653a7c6ffbe1b8600c590e68a3c18eb9e13445c`) as `b5bfc6d` and `origin/feat/echo-211` (`c7f982a8138155aafc6d62170ba8d6c57a0946b2`) as `3ea83fa` without rewriting their history; only `ROADMAP.md` conflicted and was reconciled alongside deployment/QA records. A follow-up `6dc14d9` aligns `scripts/smoke-http.mjs` hero-heading assertions with the approved ECHO-301 FA/EN/AR copy (no layout or content change).

- **Locked install:** `npm ci --ignore-scripts --no-audit --no-fund` PASS with local Node v24.22.1 / npm 11.19.1 (workflow pin is Node 24.21.0 / npm 11.19.0; no hosted-run claim is made from this VM).
- **PASS:** `npm run lint`; `npm run typecheck`; `npm test` (41 files / 456 tests); `npm run build` (35 static pages); `npm run test:http` (27 localized documents / 73 destinations); `npm run qa:validate` (`Registry OK: 31 tests (12 manual), 15 suites, 31 unique ids`); `npm run verify:reference`; `node --test tests/standalone/inquiry-hosted.test.mjs` (6/6); `node scripts/check-standalone-ci-failures.mjs` (5/5 injected regressions failed with expected diagnostics); `node scripts/check-ci-failures.mjs` (lint exit 1 expected diagnostic / typecheck exit 2 `TS2322`, run with user-owned 0700 `TMPDIR`/`SWC_NATIVE_BINDING_CACHE`; without that override the disposable copy failed earlier with `ERR_SWC_NATIVE_CACHE`); `node scripts/audit-ci-workflow.ts`; `python3 docs/parallel/check-plan.py` (40 tasks); `python3 -m py_compile scripts/audit-visual-corrections.py`; `python3 -m unittest discover -s scripts -p 'test_*.py'` (29 tests).
- **Clean-tree QA:** `npm run qa:run` at `dbaa964b48ca203d759dcd58a956e777e4cfa366` recorded 13 PASS / 0 FAIL / 1 BLOCKED / 6 STALE / 11 NOT_RUN (`qa/results/automated.jsonl`, committed as `c53e30b`). Remaining BLOCKED/STALE/NOT_RUN states are the pre-existing browser/opt-in/manual/release gates, not failures of this candidate.
- **Environment limitations:** unit tests and QA runs used a private mount namespace binding a user-writable temp directory over `/tmp/opencode` because the existing directory is owned by another user; no repository test was modified or skipped. `scripts/check-ci-failures.mjs` also required user-owned 0700 temp/SWC cache directories; without that override its disposable copy failed SWC cache validation before reaching the injected type error. Browser/WebKitGTK and PostgreSQL opt-in suites were not run in this VM (no Firefox/Chromium/GPU; PostgreSQL remained stopped and public intake disabled). Owner visual acceptance, `MANUAL-FIREFOX-GLASS` and real hosted inquiry-to-DB verification remain pending; ECHO-109/B1-ISSUE-03-R1 and release gates remain open.
- **Push and hosted CI attempt (2026-12-25):** pushing clean `2f6e7d0` with `git push origin refs/heads/integration/v1-staging-candidate:refs/heads/integration/v1-staging-candidate` failed before transfer because this VM has no GitHub HTTPS credentials (`fatal: could not read Username for 'https://github.com': No such device or address`). No force push, main merge, PR or remote branch was created; `origin/main` remains `a3c3ef6`. The GitHub Actions API for the branch returned `total_count: 0`, so there is no run to report and hosted CI remains unverified.
- **Later push/hosted status (2026-12-27):** `d3747c7beea8a9a52eda42e6cd6aadc7cd23fcdd` was subsequently pushed to `origin/integration/v1-staging-candidate`; hosted GitHub Actions `CI` run `52003159311` (push, run_number 23) completed **success**. The later QA-registration/revalidation and documentation commits (`5c1e865`, `32848cc`, `4b0e78d`, `222275d` and the documentation follow-up) remain local and unpushed; the branch is still not merged into `main` or deployed.
- **Local disposable browser-to-form rehearsal (2026-12-25):** added `scripts/rehearse-inquiry-browser.mjs`, `scripts/inquiry-browser-rehearsal.py` and `npm run rehearse:inquiry`; `docs/INQUIRY-HOSTED-STAGING.md` now records the rehearsal and the complete owner/provider staging readiness checklist. Actual command `TMPDIR=/tmp/echodevs-tmp npm run rehearse:inquiry` result: PASS 3 localized browser form submissions (installed WebKitGTK/Xvfb) persisted to disposable PostgreSQL with replay metadata; PASS unauthenticated readback refused; PASS HTTP server log privacy; PASS database log privacy and disposable cluster removal. Post-change checks also PASS: `npm run lint`, `python3 -m py_compile scripts/inquiry-browser-rehearsal.py`, `python3 docs/parallel/check-plan.py` (40 tasks), `npm run qa:validate` (`31 tests (12 manual), 15 suites, 31 unique ids`) and `git diff --check`. This was loopback-only synthetic exercise (fresh Unix-socket PostgreSQL cluster, ephemeral production HTTP server bound to `127.0.0.1`, `ECHO_PUBLIC_INDEXING=false`, removed afterwards); it is not native browser/accessibility/mobile acceptance, Runflare routing, staging TLS, real submissions or public intake enablement. All Runflare contract details remain **UNKNOWN**; routing/header-overwrite/trusted-peer/backend-isolation, hostname/CA-verified staging TLS, migration/writer-reader grants, staging synthetic cleanup/rollback and owner/D5/D6 gates remain open. `INQUIRIES_ENABLED` and public indexing remain disabled.

### F2a Tier 1 QA registration and revalidation — 2026-12-27

**PARTIAL / owner approval still open for performance budgets.** On branch `integration/v1-staging-candidate`, the coordinator registered the nine non-performance F2a Tier 1 cases/suites from `docs/parallel/handoffs/F2a.md` §6.3 using their exact definitions and milestones:

- **Suites/cases added:** `ci-workflow` / `CI-WORKFLOW-INTEGRITY`; `secrets` / `SECRETS-HYGIENE-SCAN`; `privacy-parity` / `PRIVACY-DISCLOSURE-PARITY`; `a11y-dom` / `A11Y-DOM-CONTRACT`; `a11y-contrast` / `A11Y-CONTRAST-TOKENS`; `a11y-motion` / `A11Y-REDUCED-MOTION`; `postgres-http` / `PG-INQUIRY-HTTP-E2E`; `postgres-operations` / `PG-OPERATIONS-RECOVERY`; `analytics` / `ANALYTICS-001`. Existing IDs, suites, severity/release flags and evidence rules were preserved. The existing `postgres` suite prerequisite was reconciled from `.local/dev-pg/app.env` to `node_modules/@embedded-postgres/linux-x64/native/bin/initdb` so its disposable-cluster case is runnable; other proposed definition edits (`W1`/`W3`/`W6`/`W7`) were not applied.
- **Performance budget not registered:** `PERF-BUNDLE-BUDGET` remains **unregistered** pending owner approval; no performance PASS is recorded. Remeasurement at the candidate build via `node scripts/audit-documents.ts --check=perf` gave 214,339 B worst-case client JS (15 documents), 17,868 B CSS (all 27) and 113,452 B fonts (six WOFF2 files). Proposed F2a ceilings were JS 245,760 B (+15.16% vs old / +14.66% current), CSS 32,768 B (+89.38% old / +83.39% current, not 15–30%) and fonts 147,456 B (+29.97%). Coordinator recommendation: JS 245,760 B (+14.66%), tighter CSS 20,480 B (+14.62% current), fonts 147,456 B (+29.97%; stricter 131,072 B (+15.53%) alternative not recommended). Exact proposed `perf-budget` suite/case JSON and decision block are in `docs/QA-PERF-BUDGET-PROPOSAL.md`; approving it would bring the registry to **41 cases / 25 suites / 41 unique ids**. `scripts/audit-documents.ts` `PROPOSED_BUDGETS` carries the recommended unapproved values for the unregistered guard only.
- **Local commits (unpushed):** `5c1e865` registers the nine cases/suites, updates `docs/QA-SYSTEM.md`, adds the perf-budget proposal and updates the unregistered perf guard; `32848cc` fixes the QA unit fixture temp root to honor `TMPDIR` (no test skipped); `4b0e78d` records the 20 clean-tree non-opt-in automated results at `32848cc`; `222275d` records the three PostgreSQL opt-in suites at `4b0e78d`. The clean-tree QA runs used disposable `.local/test-pg-*` clusters and removed all processes/clusters afterward.
- **Validation at `32848cc` / `4b0e78d`:** `npm run qa:validate` PASS — `Registry OK: 40 tests (12 manual), 24 suites, 40 unique ids`; `npm run lint`, `npm run typecheck`, `npm test` (41 files / 456 tests), `npm run build` (35 static pages), `npm run verify:reference`, `node scripts/audit-ci-workflow.ts`, `node scripts/audit-documents.ts --check=all` (27 localized documents; a11y/analytics/perf checks PASS), `python3 -m unittest discover -s scripts -p 'test_*.py'` (29 tests) and `python3 docs/parallel/check-plan.py` (40 tasks) all PASS; `node scripts/qa.ts run --only perf-budget --dry-run` exits 2 (`Unknown selection: perf-budget`), confirming it is not registered.
- **Clean-tree QA outcome:** 23 PASS / 0 FAIL / 1 BLOCKED / 5 STALE / 11 NOT_RUN of 40 cases (28 automated, 12 manual); release readiness **NO**. Recorded PASS includes the 20 non-opt-in automated cases plus `PG-INQUIRY-INTEGRATION` (19.4 s), `PG-INQUIRY-HTTP-E2E` (19.9 s) and `PG-OPERATIONS-RECOVERY` (9.1 s). Remaining STALE are the pre-existing five browser matrices; `MANUAL-FIREFOX-GLASS` is BLOCKED and the other eleven manual cases have no recorded result. The documentation reconciliation commit changes `docs/**`, so `SECRETS-HYGIENE-SCAN` is re-run from that clean commit and its appended record committed separately.
- **Open gates:** owner approval of the performance budget; `A11Y-AXE-SCAN` dependency decision; native browser/human-language review; hosted Runflare routing/TLS, deployed staging inquiry-to-DB verification and analytics acceptance remain unverified. Public intake and indexing remain disabled; nothing was pushed, merged, deployed or approved on the owner's behalf.

### ECHO-QA01 repository QA tracking system — 2026-11-13

**PASS for the implemented system and its own tests; project acceptance remains
open by design.** Adds `qa/registry.json` (21 cases: 11 automated, 10 manual, 11
suites), a dependency-free runner/status/report/manual CLI (`npm run qa:run`,
`qa:status`, `qa:report`, `qa:manual`, `qa:validate`), append-only JSONL history,
and conservative freshness rules that report STALE instead of guessing. Status is
evidence-backed: missing results are NOT_RUN, dirty-tree or non-ancestor results
are STALE, owner/legal gates require the matching reviewer role, and missing
evidence stays REVIEW_REQUIRED. Historical ECHO-503/504/VF01/unit evidence is
imported with its real revision and marked imported; nothing was fabricated.
**PASS:** 32 files/328 tests (including 64 QA self-tests), lint, typecheck,
production build, HTTP matrix, reference verification. Guide: `docs/QA-SYSTEM.md`;
per-task automated history: `qa/results/automated.jsonl`. QA reports are generated
into ignored `qa/.out/`, so acceptance never depends on an ephemeral file.

### ECHO-505 typography and localization rendering — 2026-11-13

**PASS for the stated acceptance (no clipping and readable mixed scripts) under
WebKitGTK; native FA/AR reading quality, cross-engine parity, human
screen-reader and real 200% zoom gates stay with ECHO-505/601/605.** Added a
static font/content audit (`scripts/typography_audit.py`, 160 checks) and a real
WebKitGTK 2.52.6 + Xvfb matrix (`scripts/audit-typography.py`) covering all 27
localized routes at 1440/1024/768/375/320 px in light and representative dark,
with 78 page cases, 2 fallback simulations, 3296 checks and 80 PNGs per run.
Fixed one confirmed defect: the mono token stack forced Persian/Arabic chrome
(brand chip, footer badges/headings/status, runtime labels, language names) onto
an unreviewed system monospace fallback; `--font-mono` now lists Vazirmatn after
`ui-monospace` and all 404 measured mono rows match the approved face. Baseline
`7bc8cbb` reported 76 real mono failures; a further 260 English-locale failures
were traced to lazy font loading in the harness and fixed by force-loading the
declared weights (both baselines retained). **PASS:** clean after run `bd4d5ed`
(3296 checks/80 screenshots, 0 failures, six faces loaded, no external font
requests, no clipping/overflow/header overlap, fallback delta 11 px), 14 Python
harness tests, 7 typography unit tests, 33 files/335 tests, lint, typecheck,
production build, HTTP crawl (27 documents/73 destinations, six served font
subsets), reference verification, `qa:validate` (25 tests/13 suites) and both QA
runs (10 PASS/1 BLOCKED/3 pre-existing STALE; browser matrix 11 PASS). Evidence
ZIP: `test-results/echo-505-typography-evidence.zip` (23,578,695 bytes, 255
entries, ZIP and PNG CRC verified); report: `docs/P5-ECHO-505.md`. Manual
native/zoom/cross-engine cases remain NOT_RUN; no API/DB, intake, `noindex`,
redesign, brand-face replacement or deployment change. ECHO-506 and later tasks
not started.

### ECHO-506 localized metadata, robots/sitemap and 404 — 2026-11-14

**PARTIAL — preview acceptance PASS; production canonical/hreflang/sitemap
publication blocked pending an owner-approved HTTPS origin and indexing
authorization.** Audited all 27 localized routes: every route family now has a
localized title/description, one title template (`%s — Echo Devs`), and shared
preview `noindex, nofollow`; the homepage description gap and per-page robots
literals were fixed. Origin policy is centralized in `src/lib/seo/site.ts`:
`ECHO_SITE_ORIGIN` accepts only an absolute public HTTPS origin (no credentials,
port, path, query, fragment, localhost, loopback/private IP or internal suffix)
and the request `Host` is never consulted. With no approved origin, canonical
and document `hreflang` are withheld and no `x-default` is invented; with one,
routes emit self-referencing canonicals plus reciprocal FA/EN/AR alternates and
intact concept slugs. `robots.txt` disallows all crawling and advertises no
sitemap; `sitemap.xml` is an empty `<urlset>`; publication requires both an
approved origin and `ECHO_PUBLIC_INDEXING=true`. Rebuilt the 404: real HTTP 404,
established header/footer and glass panel, localized FA/EN/AR copy, homepage plus
Services/Work/Contact recovery, locale-home language links, skip target, visible
focus, no fake control or redirect masking, and a single Next `noindex` directive
(the duplicate robots tag was removed). **PASS:** 25 new unit tests (35
files/360 tests), lint, typecheck, production build with `/robots.txt` and
`/sitemap.xml`, HTTP crawl (27 documents/73 destinations), reference
verification, `qa:validate` (31 tests/15 suites), clean automated QA run (14
PASS/0 FAIL/1 pre-existing BLOCKED/4 pre-existing STALE/12 NOT_RUN) and a clean
WebKitGTK 2.52.6/Xvfb 404 matrix (FA/EN/AR × 1440×900 and 375×812 × light/dark:
12 screenshots/336 checks/0 failures; baseline `1a48981` had 109 failures).
Evidence ZIP: `test-results/echo-506-seo-404-evidence.zip` (856,521 bytes, 34
entries, 24 PNGs, CRC/PNG and SHA-256 verified). Real origin decision and owner
SEO review (`MANUAL-PRODUCTION-ORIGIN`, `MANUAL-SEO-RELEASE-READINESS`) plus
`MANUAL-404-METADATA` and `MANUAL-LEGAL-PRIVACY` remain NOT_RUN; WebKitGTK is
the only engine here. Report: `docs/P5-ECHO-506.md`. No indexing, API/DB,
intake, dependency, redesign or deployment change.

## P6 — Production hardening and evidence-based QA
**Goal:** Public site is fast, accessible, secure, indexable, and operable.  
**Exit gate:** Release checklist all green or documented owner-approved noncritical exception.

Test status for this phase is tracked in the QA registry (`npm run qa:status`),
not by duplicating pass/fail state in this file. `docs/QA-SYSTEM.md` explains the
workflow; the report distinguishes implementation, automated verification,
manual acceptance, owner/legal sign-off and release readiness.

Owner visual follow-ups confirmed from ECHO-503 are tracked in
`docs/ECHO-503-VISUAL-FOLLOWUPS.md`; #1–#3 were resolved in ECHO-VF01 and #4
(404 shell, ECHO-506) in the ECHO-506 preview batch, while #5 (RTL arrow) and #6
(full-theme/reference fidelity, ECHO-601/605/608) remain open.

- [ ] **ECHO-601 [P6]** Accessibility pass: automated axe-like checks plus manual keyboard, screen-reader spot check, contrast, focus, errors, 200% zoom, reduced motion. **Accept:** zero critical/high known blockers.
- [ ] **ECHO-602 [P6]** Performance pass: optimize font, images, animation, caching and client bundle; record test conditions. **Accept:** repeatable lab Lighthouse >=90 target, no key regressions.
- [ ] **ECHO-603 [P6]** Security pass: threat model public form, validation, request size, spam, injection, CSRF/origin, XSS, headers, secrets, dependencies and DB permissions. **Accept:** documented tests and no critical/high open issues.
- [ ] **ECHO-604 [P6]** SEO pass: metadata, sitemap, robots, canonical/hreflang, OG, structured data based only on approved facts, link crawler. **Accept:** sampled page HTML passes checks.
- [ ] **ECHO-605 [P6]** End-to-end browser matrix across Chromium + Firefox or WebKit as available, mobile/desktop, themes, locales. **Accept:** all critical paths green; limitations recorded honestly.
- [ ] **ECHO-606 [P6]** Privacy/data pass: logs redacted, analytics events contain no PII, retention/deletion defined, backups secure. **Accept:** reviewable policy and deletion procedure.
- [ ] **ECHO-607 [P6]** Operational readiness: deployment notes, health check, safe migration, error monitoring, DB backup and restore rehearsal, rollback guide. **Accept:** operator can restore and roll back in staging.
- [ ] **ECHO-608 [P6]** Conduct full design QA compared with reference; fix hierarchy, spacing, responsive content, logo, and theme consistency. **Accept:** sign-off screenshots and no major visual regression.

## P7 — Production launch (owner-controlled)
**Goal:** Deploy safely, validate the real lead path, and observe.  
**Exit gate:** Domain/TLS, real contacts, end-to-end live intake, alerts, backup and rollback validated, and the approved private analytics verified as operational without affecting durable intake.

- [ ] **ECHO-701 [P7]** Owner chooses/approves hosting, monthly budget, domain/DNS changes, privacy text, final assets and public contacts. **Accept:** explicit approval ledger.
- [ ] **ECHO-702 [P7]** Prepare staging deployment with production-equivalent DB/versioned migrations; secret and CI/CD controls. **Accept:** staging E2E passes and secrets not committed.
- [ ] **ECHO-703 [P7]** Securely configure production app, DB access, TLS, backups, monitor, and notifications (if approved). **Accept:** configuration and restore verified without printing secrets.
- [ ] **ECHO-704 [P7]** Execute approved deployment; verify redirects, all locale URLs, real public links, sitemap, mobile UI, canonical and TLS. **Accept:** live smoke report.
- [ ] **ECHO-705 [P7]** Perform **controlled test inquiry** (clearly marked TEST, operator-approved) and verify DB readback and notification if enabled; clean up test data according to policy. **Accept:** proof of durable real-path submission.
- [ ] **ECHO-706 [P7]** Record version, rollback point, ownership, known limitations, and first-week monitoring checklist. **Accept:** launch report with next actions.

**Local readiness preparation (ECHO-607/702; draft portfolio ECHO-402/403/407/408):**
[Persian operator guide](docs/DEPLOYMENT.fa.md), OCI build definition and
[restaurant draft/artifact evidence](docs/RESTAURANT-PORTFOLIO-DRAFT.md) prepared
on `integration/v1-staging-candidate` from reviewed `1f78760`. The supplied demos
remain independent and the proposed entry uses the existing localized link
model. No deployment, publication, acceptance status change or Batch B work.
Next: independent review; separately authorize hosted checks and full restore
rehearsal, with owner approvals and A14 sequencing unchanged.

## P8 — Post-launch, not a prerequisite to ship
**Goal:** Improve quality and lead conversion using real evidence.

- [ ] **ECHO-801 [P8]** Review errors, lead delivery, spam pressure, mobile completion and search coverage after sufficient actual data exists.
- [ ] **ECHO-802 [P8]** Replace placeholder concepts with verified case studies, screenshots, client-approved proof. *(Concept/demo public entries were removed and replaced by owner-managed published records in ECHO-408; verified client case studies, screenshots and approved proof remain open.)*
- [ ] **ECHO-803 [P8]** Explore service-specific SEO landing pages only for actual demand and sufficient unique content.
- [ ] **ECHO-804 [P8]** Consider secure inquiry admin workflow/CRM integration, notification providers and further analytics experiments only if operator effort warrants it. The mandatory V1 analytics baseline is H1–H4, not a P8 experiment.

## Universal verification matrix

| Test | Must run at | Acceptance |
|---|---|---|
| Lint/typecheck/build | Every development task that touches app source | all pass or explicit environment blocker |
| Unit tests | Validation, schema, locales, content and business logic | all relevant cases pass |
| Integration test (temporary PostgreSQL) | DB/migrations/inquiry endpoint | valid insert + invalid reject + failure paths |
| Playwright browser flow | P2 + P6 + launch | Hero -> Contact -> Submit -> persisted success; errors tested |
| Responsive screenshots | UI milestones | 320,375,768,1024,1440 and zoom scenario |
| Locale/dir checks | P1/P5/P6 | fa/ar RTL, en LTR, all links and labels |
| Accessibility | New interactive controls and P6 | keyboard, focus, labels, contrast, reduced motion |
| External link and integrity scan | P4/P6/P7 | no placeholder contacts, false claims or dead key links |
| Operational drill | P6/P7 | rollback and restoration procedure documented/tested |

## Development workflow

`SINGLE_AGENT` is active on `integration/v1-staging-candidate`. Follow
[`AGENTS.md`](AGENTS.md#development-modes) for the session workspace and
integration worktree rules, batch ownership, Git approvals, handoff and
independent review. Choose a small owner-authorized slice using the
existing task IDs, dependencies and acceptance criteria; routine work does not
require a lane assignment. Keep the QA registry authoritative and advance no
task status without evidence. If blocked by D1–D8, record the blocker and work
only on authorized independent tasks. The parallel plan is retained for
explicit owner reactivation; this mode change advances no product task.

## Per-task agent report format
```
Task(s): ECHO-xxx
Status: done / partial / blocked
Files changed: ...
Branch/worktree and commit(s): ...
Behavior delivered: ...
Commands/tests executed: ... (PASS/FAIL; no fabricated results)
Screenshots/evidence: ...
Publication / hosted CI / independent-review status: ...
Security/compatibility considerations: ...
Open issues/deviations: ...
Suggested commit message (human use only): ...
Next recommended task: ECHO-yyy
```

## Immediate execution order

### Current launch-first sequence — 2026-12-27 (A14; governs prioritization)

See [`docs/LAUNCH-CONTENT-MATRIX.md`](docs/LAUNCH-CONTENT-MATRIX.md) for exact
matrix rows, owner questions, task IDs and acceptance criteria. Gate labels and
checkboxes below remain authoritative; this sequence authorizes no new batch,
tracking, intake, indexing or deployment.

0. **Owner fact packet:** obtain answers needed for launch content, lead access,
   privacy/legal/operator/hosting/origin decisions, named native reviewers and
   an analytics disposition. Explicit omission/hiding is a valid answer where
   stated; record decisions with date/role/scope. If analytics is to be removed
   or changed, a separate owner product-scope decision must update `SCOPE.md`
   §8.4/§12.1 and A13 before release; otherwise it remains a launch blocker.
1. **Launch-content implementation:** owner-approved FA/EN/AR content replaces
   or hides unverified/demo items; the 2026-12-27 owner update (A15/ECHO-408)
   replaces the three concept studies with seeded GraphDesk as an internal
   product under active development and publishes `echodevs.team@gmail.com`
   through the owner-managed content admin (implementation PARTIAL/unverified
   pending Node/DB/browser checks); fix C1a defects with native review; align
   preview/launch notes with actual intake state; complete `ECHO-407`
   content/claim audit and relevant `ECHO-402`/`ECHO-403`/`ECHO-404`/`ECHO-405`
   acceptance without redesigning the approved layout. Preserve automated checks
   and existing manual evidence rules.
2. **Staging, inquiry persistence and launch-critical readiness:** after owner
   approvals, execute `E1a`→`E2`, `D2`–`D5`, `E3`/`E4`, `C4`/`C5`,
   `ECHO-603`/`605`/`606`/`607`/`702`/`703`/`705`, and essential
   browser/mobile/navigation/accessibility/recovery evidence. Verify real
   browser→form→durable PostgreSQL→operator readback, replay/failure/privacy,
   HTTPS/DB TLS, ingress/trusted-peer isolation, migrations/roles, backup
   restore and rollback on staging.
3. **Analytics release disposition:** approve `D10`/A3/H2 and implement/verify
   `H2`→`H4` with synchronized FA/EN/AR disclosure and no-PII/failure isolation,
   **or** record the separate owner product-scope decision in step 0. Until one
   path is complete, V1 launch remains blocked.
4. **Controlled main-domain launch:** `G1`→`G2`→`G3`→`G4`, `A4`/`A6`,
   `ECHO-701`/`703`/`704`/`705`/`706`: owner/legal approval at exact RC,
   separately authorized deployment/DNS/TLS, live smoke, controlled TEST
   inquiry with DB readback/cleanup, rollback/backup/monitoring/operator
   handoff, and indexing only if explicitly authorized.

**Deferred/lower priority:** `PERF-BUNDLE-BUDGET` (proposed/deferred, not
rejected/completed; `ECHO-602` open), cosmetic polish, optional QA expansion
(e.g. axe-equivalent dependency decision) and further optimization. Existing
automated checks and essential safety/functional gates are not waived.

### Historical delivery sequence — retained for context (superseded for prioritization by the 2026-12-27 sequence above)

**Current position (2026-11-07):** homepage and P2-A/B1/B2 implementation delivered; owner/deployment/browser/hosted gates remain above. Next recommended product batch is **P4/ECHO-401**, separately authorized and constrained by owner facts; no P4 or launch is authorized automatically. The original sequence below is historical delivery context, not a request to repeat completed implementation.

1. **Next Developer batch — faithful homepage:** ECHO-301/302/303 reconstruct hero/technical visual, capability strip, service pillars and concept/work composition; then ECHO-304/305/306 presentation/307 populate benefits/process, baseline header/footer and inquiry region, bounded artwork behavior. These are focused increments within one homepage milestone, not a design-system project. Reuse locale/theme/menu logic; adjust presentation only for fidelity or targeted fixes. No new pages/API/DB in this batch. Use section components, local assets/build-time CSS and typed locale content; retain all three routes and honest concept labels. Preserve inquiry location/proportions, visibly disable submission until P2, and make CTA scroll to that clearly unavailable section. Never copy fake success, contacts, metrics or unsupported claims. Run lint/type/unit/build/HTTP checks, log deviations; browser criteria remain partial. ECHO-109 compares this work, not an alternative preview design.
2. **Immediately following — real inquiry milestone:** ECHO-201/202/203 (disposable PostgreSQL, migrations/constraints, shared Unicode-aware validation), then ECHO-204/205/206/207 (durable endpoint + canonical localized homepage form, origin/size/abuse/idempotency protection), then ECHO-208/210 (restricted readback, integration/concurrency/failure tests, browser-to-DB evidence when available). These are sequential sub-batches, not permission to skip safeguards. Reuse the form on the later contact page. ECHO-209 stays optional/disabled without an approved inbox. Finish ECHO-306 conversion acceptance here; no fake-success interim.
3. **Remaining product:** ECHO-401–408 real service/work/about/contact/privacy pages → ECHO-501–506 complete FA/EN/AR content/native review → P6/P7 hardening/release. Basic localization/accessibility/security accompany every feature, not a later retrofit.
4. **Parallel evidence, not a stalled implementation queue:** ECHO-003/105/107/108, ECHO-109/308 comparison/keyboard/zoom and staging/hosted acceptance (ECHO-103 hosted CI now verified; ECHO-211 wires the standalone hosted-inquiry test into hosted CI and is verified in run `50587953745`; E1a/E2/D3/D4 remain blocked on owner/Runflare approvals). Existing Fedora browser over localhost-only SSH forwarding is acceptable. No repeated installers/security changes. Keep tasks unchecked until their actual criteria pass; no release with outstanding browser/security/data gates.

No business decision blocks faithful layout implementation: missing publishable facts require omission or explicit concept labeling, not invented content. Usable isolated PostgreSQL tooling is required for DB integration; request approval only if provisioning requires system/host/network changes. D5 blocks operational handoff; D6, verified contacts and hosting approvals block release, not synthetic local development. Significant visual departures require owner approval before implementation.
