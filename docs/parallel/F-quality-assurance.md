# F — QA / accessibility / browser acceptance

Reviewed 2026-11-19 at `cd29dbe` (F2a accepted and integrated). Use ECHO-QA01
exclusively. Coordinator alone integrates registry/results; F proposes coverage
and performs explicitly approved checks in its own checkout. Planning inspection
is not execution of F2a.

| ID | Scope / remaining deliverable | Exact dependencies | Hours | State | Evidence / acceptance still needed | Unlocks |
|---|---|---|---:|---|---|---|
| F1 | Coverage/revalidation proposal for current release: missing cases, resources, reviewers and QA definitions | — | 0–0 | DONE | Accepted and integrated at `d78926b` (`docs/parallel/handoffs/F1.md`, 670 lines): 43 candidate ids in four tiers, `F1-W1`–`F1-W12`, gap-to-milestone cross-tab, revalidation order, cross-lane table and a 39–65 h bottom-up estimate. Proposal only — nothing was registered and no result was recorded. One claimed defect (`F1-W4`) does not survive verification and §7's seven-PASS-to-STALE prediction is wrong; both are corrected below | F2a, F3 |
| F2a | Baseline automated accessibility/contrast/reduced-motion coverage and defect triage | F1 | 0–0 | DONE | Accepted and integrated at `6262a71`, with one coordinator review fix at `cd29dbe`. Delivers `scripts/audit-{documents,secrets,ci-workflow}.ts`, `privacy-parity`, `a11y-motion` and `audit-guards` tests, the `describeEmptySelection()` runner correction with regressions, and a 52-line real-HTTP inquiry contract. Independently re-run at the integrated revision: 420 unit tests, build, 39/40 inquiry tests, 40/40 HTTP E2E, 14/14 operations, and a11y/analytics/perf/secrets clean; the CI guard still fails its two required steps (E4). Implementation accepted — **no definition is registered, no result is recorded and no budget is approved**; registration/revalidation remains a coordinator batch | F2 |
| F2 | Final native-reading, keyboard/SR and actual 200% zoom acceptance | F2a, B2, C1, D3, C5 | 7–12 | BLOCKED | `MANUAL-SR-KEYBOARD`, `MANUAL-ZOOM-200`, native cases NOT_RUN; D3 needed for valid synthetic inquiry/announcements. Final C5 copy must be integrated before final review. Human AT/native/browser capability required, not a narrower viewport simulation | F4 |
| F3 | RC cross-engine/performance/regression tests, browser→DB, recovery/security evidence | F1, B3, E4, D4, H4, C5 | 8–14 | BLOCKED | Four browser matrices STALE; performance ECHO-602 >=90 lab target not measured. `MANUAL-CROSSENGINE-PARITY` NOT_RUN; no Firefox/Chromium/GPU here. Test integrated final content, not moving C5 edits; exact conditions/revisions and current QA outcomes required | F4, G1 |
| F4 | Integrated UAT and current release-gate evidence report | F2, F3, B4, C5 | 5–8 | BLOCKED | Not satisfied by 14 automated PASS; all required manual/owner/legal and operational evidence must be current, defects resolved or explicitly dispositioned without overriding safety gates | A4, G2 |

## F1 acceptance and candidate disposition (2026-11-18)

F1 satisfies its definition: it is a coverage/revalidation proposal, it registers
nothing, it recomputed the QA snapshot at its baseline exactly, and its 43
candidate ids are unique, collision-free with the 31 registered ids and mapped to
prerequisites and owners. The coordinator accepts it **in full as a proposal** and
accepts its defects and candidates **selectively** as follows.

| Disposition | Count | Cases |
|---|---:|---|
| Approved for registration now (F2a delivered the definitions; the coordinator registers and records) | 10 | `CI-WORKFLOW-INTEGRITY`, `SECRETS-HYGIENE-SCAN`, `PRIVACY-DISCLOSURE-PARITY`, `A11Y-DOM-CONTRACT`, `A11Y-CONTRAST-TOKENS`, `A11Y-REDUCED-MOTION`, `PERF-BUNDLE-BUDGET`, `PG-INQUIRY-HTTP-E2E`, `PG-OPERATIONS-RECOVERY`, `ANALYTICS-001` |
| Approved, but registrable only after an explicit dependency decision | 1 | `A11Y-AXE-SCAN` (needs a new devDependency; `A11Y-DOM-CONTRACT` is the dependency-free substitute until then) |
| Mandatory for V1, register when the named prerequisite lands (not now) | 29 | §4.2 minus `STAGING-GRACEFUL-SHUTDOWN` (4), §4.3 minus `MANUAL-FORCED-COLORS` (14), and `ANALYTICS-002`–`011` plus `ANALYTICS-013` (11); each one is blocked on D2/E1a/E2/E3/E4 or H2/H3, none on F |
| Optional or deferred; recorded, not scheduled | 3 | `STAGING-GRACEFUL-SHUTDOWN` and `MANUAL-FORCED-COLORS` (both OPTIONAL in F1 §3.2), `ANALYTICS-012` (not release-relevant) |

Nothing was registered, installed or executed in this batch, so all 43 stay
candidates. The two PostgreSQL cases are the highest-value entries: they are the
only way to convert the single release-critical NOT_RUN into real evidence.

## Corrections recorded against the accepted handoff

Neither correction changes the proposal's structure or its effort range; both
would otherwise mislead the next agent. They are recorded here, in
[README](README.md) and in [NOW](NOW.md) rather than edited into the worker's
handoff, following the E1 precedent.

1. **`F1-W4` is not a defect.** `qa/registry.json` declares `evidenceRequired`
   zero times, but `qa/lib/registry.ts:117` normalizes it to
   `raw.evidenceRequired !== false`, so the parsed registry already carries
   `true` on 31/31 cases and `missingEvidence()` (`qa/lib/status.ts:65-68`)
   refuses a manual PASS with an empty `evidence[]`. Proposed fix §2.2 item 3 is
   therefore a no-op — measured: no definition hash changes. The real, narrower
   gap is durable/portable evidence (`F1-W8`, plus B1a §5.2 item 6), and
   `MANUAL-FIREFOX-GLASS` stays BLOCKED regardless because the BLOCKED branch
   returns before the evidence check.
2. **§7 steps 1–2 mispredict the freshness effect.** They expect seven PASS
   records to become STALE when the inherited watches become explicit. Measured
   with `parseRegistry` on a copy: `normalizeTest` already substitutes
   `defaultWatch` (`qa/lib/registry.ts:103`), so copying it verbatim yields an
   identical normalized object and an **identical definition hash**. The
   `postgres` prerequisite change and the two new suites do not move the hash
   either, because `definitionHash` covers only the test object (`F1-W12`).
   Exactly zero recorded statuses change when the real `F1-W1`/`W5`/`W6` fixes
   are applied; the only hash changes are the five NOT_RUN manual cases touched
   by `W3`/`W7`, and they are invisible. A later coordinator batch must not
   report a freshness regression that cannot occur.

**Proposed split declined.** F1 §9 offers an F2b (human acceptance) split of F2.
F2a already exists as a separate row whose only dependency was F1, so a third row
would duplicate F2's scope, unlock nothing and add a lane row with no distinct
acceptance — and it would make the human-resource gate look schedulable when it
is not. F2 keeps its current list unchanged.

**Effort revision partially superseded, not applied.** F2a is DONE, so lane F is
now **20–34 h** and the plan total **136–238 h**. F1's bottom-up estimate implied
F2a 13–20 h and F3 12–21 h; the F2a allowance no longer applies to remaining work.
The delivered implementation is estimated at 4–6 h against its 3–5 h row, plus
2–3 h of pending coordinator registration/revalidation, which is not a lane row.
The only still-applicable part of F1's proposal is F3 12–21 h: adopting it takes
lane F to 24–41 h and the total to 140–245 h, an owner scope decision. The tables
therefore keep F3 at 8–14 h.

## F2a acceptance and verification (2026-11-19)

F2a satisfies its authorized scope. `parallel/f2a` held four commits
(`3bea71f`, `cdede5e`, `a9028f8`, `6262a71`) on top of `7fccd96`, author
`azhidev` preserved, touching only `scripts/**`, `qa/lib/registry.ts`,
`tests/unit/**`, `tests/integration/inquiry-http.test.ts` and its own handoff. No
`src/**`, `qa/registry.json`, `qa/results/**`, `qa/evidence/**`, `.github/**`,
`next.config.ts`, package manifest, lockfile or other handoff changed. It arrived
as a fast-forward to `6262a71`.

### Independent verification at the integrated revision

| Check | Observed result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` | exit 0; 38 files / 420 tests; route table printed |
| `npm run test:inquiries` | exit 0, 3 files passed / 1 skipped, 39 passed / 1 skipped |
| `npm run test:inquiries -- --http` | exit 0, 4 files / 40 tests, real production route, log privacy PASS |
| `npm run test:operations` | exit 0, 1 file / 14 tests, migration/restore/erasure, log privacy PASS |
| `node scripts/audit-documents.ts --check={a11y,analytics,perf,all}` | PASS on all 27 documents; perf reproduces 213,403 B JS / 17,303 B CSS / 113,452 B fonts |
| `node scripts/audit-secrets.ts` | PASS on 259 tracked text files and 13 build outputs after `cd29dbe` |
| `node scripts/audit-ci-workflow.ts` | exit 1 with exactly the two expected `CI-REQUIRED-GUARD` failures; every other rule passes |
| Runner selection | suite and case tokens both report the skipped opt-in case and `--include-opt-in`; `--only nope` still reports `Unknown selection` |
| Process cleanup | no `next-server` process or test listener after the document audit or the HTTP suite; `.local` contains only the pre-existing `dev-pg` directory |
| `npm run qa:validate` | `Registry OK: 31 tests (12 manual), 15 suites, 31 unique ids` |
| `npm run qa:status` | 7 PASS / 0 FAIL / 1 BLOCKED / 11 STALE / 12 NOT_RUN at `cd29dbe` |

### Review findings

1. **The secrets guard failed on its own committed source.** `git ls-files`-based
   scanning found the private-key header inside `scripts/audit-secrets.ts` and the
   inline bearer fixture inside `tests/unit/audit-guards.test.ts` once those files
   became tracked; the handoff's PASS was measured before the commit. Fixed at
   `cd29dbe` by assembling both patterns and the fixture from fragments, with the
   fixture still proving the rule fires. This is a defect in the delivered guard,
   not a reason to skip the scan.
2. **The stated CSS headroom is wrong.** 32,768 B over a measured 17,303 B is
   ~89 %, not 15–30 %. The JS (245,760 over 213,403, +15 %) and font (147,456 over
   113,452, +30 %) ceilings match the prose. The budgets remain PROPOSED and are
   not approved here.
3. **§6.2's milestone sentence is wrong.** "every case also `ECHO-QA01`" is false
   for `PG-INQUIRY-HTTP-E2E`, `PG-OPERATIONS-RECOVERY` and `ANALYTICS-001`; only
   `UNIT-SUITE` carries `ECHO-QA01` in the shipped registry. Copy §6.3 verbatim,
   not the prose, when registering.
4. **The registry proposal itself is sound.** Merged into a copy of
   `qa/registry.json`, it parses and validates as **41 tests / 25 suites / 41
   unique ids** with no collisions; the shipped registry was not modified.
5. **The CI failure was preserved, not concealed.** `.github/**` was read-only for
   F2a and was not modified. `CI-WORKFLOW-INTEGRITY` must be registered NOT_RUN
   until E4 adds the two steps; its harness is correct. **Later status
   (2026-12-19):** the two required steps (`qa:validate`, `verify:reference`) were
   added to `.github/workflows/ci.yml` at `9afc551`, the guard now exits 0 on the
   reviewed workflow, and the case remains unregistered with no PASS recorded.
   **Later status (2026-12-20):** ECHO-211 additionally wires
   `tests/standalone/inquiry-hosted.test.mjs` and `scripts/check-standalone-ci-failures.mjs`
   into the same workflow as separate blocking steps, verified in hosted run
   `50587953745` (job `156095305788`, commit `9de52ec`); registry changes are
   still untouched.
6. **Residual robustness gap [P].** `tests/integration/inquiry-http.test.ts`
   spawns `next start` without a detached process group, unlike the document
   audit. No child survived any observed run, but a hard kill could leave one.
   This does not block acceptance and is recorded for D4/E4 hardening.

### Not registered, not revalidated

`qa/registry.json`, `qa/results/**` and `qa/evidence/**` were untouched. The ten
suites and ten cases stay proposals; the three budgets stay unapproved; the seven
watched records that moved to STALE must be re-earned by `qa:run` from a clean
commit after registration. Direct command runs above are verification of the
implementation, not QA records, and release readiness remains **NO**.

## Ownership / handoff

First wave writes only `docs/handoffs/F/` (coverage proposal, not another tracker).
Later F owns assigned test harness/new regression files; existing browser scripts
are exclusive leases shared with B. Only coordinator edits `qa/registry.json`,
appends reviewed real results and integrates `qa/evidence/**`; worker evidence
retains tested commit, dirty flag, tool versions and actual observations.
No one uses owner/legal reviewer roles on their behalf. F2 human review and
B1 GPU comparison require owner resources, not subagents.

Durable evidence policy adopted (B1a §5.2 item 6, tightened here): acceptance
evidence lives at `qa/evidence/<TEST-ID>/<short-revision>/` with a `README.md`
carrying revision, engine, viewport, theme, zoom and SHA-256 per image, and at
most four decisive PNGs per case (target ≤ 1.5 MB per case). `test-results/`
archives and the review `.zip` bundles stay gitignored staging, never the
acceptance record; per-image sidecar JSON is dropped in favour of the README
table, and a superseded run keeps its own revision directory so an older PASS
record stays verifiable. Next: coordinator registration/revalidation batch; F2
then waits on B2, C1, D3 and C5.

## Coordinator registration and revalidation (2026-12-27)

The coordinator batch on `integration/v1-staging-candidate` registered the nine
non-performance F2a Tier 1 cases/suites from the accepted handoff §6.3 (exact
definitions/milestones; existing IDs/suites/severity/evidence rules preserved):
`CI-WORKFLOW-INTEGRITY`, `SECRETS-HYGIENE-SCAN`,
`PRIVACY-DISCLOSURE-PARITY`, `A11Y-DOM-CONTRACT`, `A11Y-CONTRAST-TOKENS`,
`A11Y-REDUCED-MOTION`, `PG-INQUIRY-HTTP-E2E`, `PG-OPERATIONS-RECOVERY` and
`ANALYTICS-001`. The existing `postgres` prerequisite was reconciled to the
pinned embedded `initdb` binary; W1/W3/W6/W7 were left unchanged. Registry now
validates as **40 cases (28 automated, 12 manual) / 24 suites / 40 unique ids**.

`PERF-BUNDLE-BUDGET` remains **unregistered** pending owner decision; no
performance PASS exists. Remeasurement: 214,339 B worst-case client JS,
17,868 B CSS, 113,452 B fonts. F2a's 32,768 B CSS ceiling was +89.38 % over the
old 17,303 B baseline (not 15–30 %). Coordinator recommendation: JS 245,760 B
(+14.66 %), CSS 20,480 B (+14.62 %), fonts 147,456 B (+29.97 %), with exact
proposed JSON/decision in `docs/QA-PERF-BUDGET-PROPOSAL.md`; approval would make
41 cases / 25 suites. `A11Y-AXE-SCAN` still needs its dependency decision.

Clean-tree validation passed: `qa:validate`, lint, typecheck, unit tests (41
files / 456 tests after the `TMPDIR` fixture fix), build (35 static pages),
reference integrity, CI workflow audit, document audits on 27 documents,
29 Python harness tests and plan check. Clean-tree QA records: commits
`4b0e78d` (20 non-opt-in automated PASS at `32848cc`) and `222275d` (three
disposable PostgreSQL suites PASS at `4b0e78d`), with prior registration commit
`5c1e865` and fixture fix `32848cc`. Outcome: **23 PASS / 0 FAIL / 1 BLOCKED /
5 STALE / 11 NOT_RUN**, release readiness **NO**; browser matrices remain STALE,
`MANUAL-FIREFOX-GLASS` BLOCKED and eleven manual cases NOT_RUN. Hosted CI passed
on pushed baseline `d3747c7` (run `52003159311`); later local commits remain
unpushed, undeployed and unmerged. Native/human review, hosted Runflare/TLS,
real deployed inquiry-to-DB and analytics acceptance remain open; public intake
and indexing remain disabled. The docs commit reruns `SECRETS-HYGIENE-SCAN`
because it watches `docs/**`.
