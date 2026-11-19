# NOW — current execution, not authorization

Reviewed **2026-11-19**, implementation/QA baseline
**`cd29dbe31304020b6fac0d809711beedba67b1bc`** (F2a accepted and integrated;
the application source is unchanged since `88d123f`). Planning-only changes do
not complete development tasks. Recompute after each accepted change using
[the coordinator refresh procedure](README.md#repeatable-coordinator-refresh).

## CURRENT

- Coordinator: **F2a accepted and integrated.** F2a arrived as a fast-forward
  `7fccd96`→`6262a71` with authorship preserved (`3bea71f`, `cdede5e`, `a9028f8`,
  `6262a71`). One coordinator review fix follows at `cd29dbe`: the secrets guard
  matched its own committed rule source and test fixture, so
  `node scripts/audit-secrets.ts` failed on a clean tree until the patterns were
  assembled from fragments. No lane is active on `main` and no environment lease
  is held here. `parallel/a1` (`a015c8f`), `parallel/d1` (`d84a17a`),
  `parallel/h1` (`55b8422`), `parallel/f1` (`d78926b`) and `parallel/f2a`
  (`6262a71`, one fix behind `main`) remain preserved. Agent 2's C1a work lives on
  its own branch from `9ed31f4` and was not read or modified.
- **F2a DONE (implementation):** [`docs/parallel/handoffs/F2a.md`](handoffs/F2a.md)
  delivers `scripts/audit-documents.ts` (a11y, analytics and gzip bundle budgets
  over the 27 localized documents), `scripts/audit-secrets.ts`,
  `scripts/audit-ci-workflow.ts`, their fixture tests, `privacy-parity`,
  `a11y-motion`, the `describeEmptySelection()` runner correction with
  regressions, and a 52-line real-HTTP inquiry contract. It registers nothing,
  records nothing and approves no threshold.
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
  `qa/registry.json`, `qa/results/**` and `qa/evidence/**` are unchanged. The 10
  approved definitions and their 10 suites remain a proposal; the budgets stay
  PROPOSED and unapproved; `PG-INQUIRY-INTEGRATION` is still NOT_RUN in QA01 even
  though its disposable-database suite passes; `CI-WORKFLOW-INTEGRITY` must be
  registered NOT_RUN, never PASS, until E4 adds `qa:validate` and
  `verify:reference` to the workflow.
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

| Rank | Lane / candidate | Remaining effort | Transitive unlocks / longest chain | Owner input | Exclusive output | Why this rank |
|---|---|---:|---|---|---|---|
| 1 | C / **C1a** | 2–3h | 11 / 63h | No | `docs/parallel/handoffs/C1a.md` | The only remaining root that needs no owner answer, and it is already authorized to Agent 2. It refreshes the copy-review packet to current source so native review can start when reviewers are named; it writes one handoff file and conflicts with nothing |
| — | B / **B1** | 3–5h | 11 / 69h | **Yes** | capture set, then `qa/evidence/**` | Dependency met by B1a, but **not assignable in this environment**: no Firefox/Chromium, no GPU and no approved offline reference asset set. This is an owner-side capture session through the loopback tunnel, not agent work |
| — | A / **A2**, **A3** | 1–3h each | 10 / 57h and 18 / 89h | **Yes** | owner facts and privacy/operator answers | Both are pure owner inputs; no agent can supply public-content facts, retention/consent positions or operator identities |
| — | A / **A5** | 1–2h | 21 / 97h | **Yes** | owner decision record | Largest fan-out in the graph, but it *is* the owner's approval of architecture, provider, region, budget, account ownership, RPO/RTO and named operators. Not assignable as research |

**Root set after F2a:** A2, A3, A5, B1 and C1a. F2a is DONE and no longer a root;
no dependency edge was added, removed or redirected. **Recommended wave: Agent 2
continues C1a; Agent 1 has no new independent development task.** Agent 1 must not
take C1a. The next Agent-1 work is the coordinator's registration/revalidation
batch, which is coordination rather than a new lane and is not started here.

- **Agent 2 (C1a, continuing)** — branch `parallel/c1a`, worktree
  `~/projects/echodevs-c1a`, no build or database needed (read-only source and
  evidence review). Exclusive writable file: `docs/parallel/handoffs/C1a.md`.
  It must not edit `src/content/**`, `src/i18n/**`, `qa/**`, lane tables or
  another task's handoff: it prepares the review packet and the reviewer
  checklist, it does not approve copy. Effort 2–3 h; no owner participation
  until named FA/AR and editorial EN reviewers exist, which is an owner decision
  that cannot be delegated. Its `9ed31f4` base predates F2a, but C1a writes one
  documentation file and F2a changed no `src/content/**`, `src/i18n/**` or
  copy-review source, so the drift is harmless; the handoff must state its base.

## NEXT — recompute after acceptance, not pre-authorized

| Lane | Next task | Readiness condition |
|---|---|---|
| A | A2, A3 | Owner supplies the public-content facts and the privacy/operator answers; coordinator accepts proposals |
| A | A5 | Owner answers the architecture/provider/region/budget/account/RPO/operator questions in E1 §8; costs, DNS, TLS and accounts stay separately authorized |
| A | A6 | E1a accepted; owner approves the public HTTPS origin, redirect policy and any indexing authorization (indexing stays off) |
| B | B1 | B1a accepted (satisfied) **and** an owner-side reference/GPU capture path exists |
| C | C1 | C1a accepted **and** named native FA/AR plus editorial EN reviewers |
| D | D2 | A3 and E1a accepted; retention/backup/operator policies and a real host contract. Must close D1's operator, retention and backup blockers |
| E | E1a | A5 accepted (E1 and D1 satisfied); write the target contract for ingress, database, CI, secrets and access |
| E | E2 | E1a and A6 accepted; staging lease, secrets and synthetic-data cleanup plan approved |
| F | Registry batch (coordinator; not a lane row) | F2a accepted; owner authorizes registration and confirms the three budgets; E4 must add the two CI steps before the CI case can be recorded PASS |
| F | F2 | B2, C1, D3 and C5 accepted; F2a is DONE (satisfied) |
| F | F3 | B3, C5, D4, E4 and H4 accepted; one exact candidate; staging and lab resources available |
| H | H2 | H1 accepted and the A3 answers plus the twelve analytics decisions exist; no tracker may exist before disclosure and consent decisions |

## BLOCKED — exact root causes

- **A6:** E1a, then owner approval of the public origin, redirects and any
  indexing authorization.
- **B2–B4:** B1 capture and confirmed defect fixes; owner visual acceptance is last
  and cannot be replaced by WebKit software output.
- **C1–C5:** native reviewers, A2 facts, A6 origin, integrated staging and
  analytics verification (H4); the privacy disclosure cannot be finalized early.
- **D2–D5:** A3 decisions, E1a target and E2 staging; D2 must also close the D1
  operator, retention and backup blockers listed under CURRENT.
- **E1a–E4:** A5, the D1 §4 contract (satisfied), A6 origin and explicit
  external-action authorization for provisioning, staging, TLS, secrets and
  hosted CI verification. The signed ingress component and the managed-database
  operator path are unbuilt work, not purchase decisions. E4 must add the
  `qa:validate` and `verify:reference` steps the new CI guard requires.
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

1. Authorize the coordinator registration/revalidation batch: register the 10
   approved suites and cases, then re-record the seven freshness-stale watches
   and the new suites from a clean commit. This batch was **not** started here:
   thresholds are unconfirmed and authoritative QA records were left untouched.
2. Confirm or replace the three PROPOSED performance ceilings. The measured
   baseline is 213,403 B client JS, 17,303 B CSS and 113,452 B fonts per
   document; the proposal is 245,760 / 32,768 / 147,456 B. The JS and font
   ceilings add 15 % and 30 %, but the CSS ceiling adds ~89 %, so the stated
   "15–30 % headroom" is wrong for CSS and the number needs a decision.
3. Decide the pending lane F revision. F2a is DONE, so only F3's 12–21 h remains
   from F1's proposal: adopting it takes lane F from 20–34 h to 24–41 h and the
   plan total from 136–238 h to 140–245 h. F2a's delivered implementation is
   estimated at 4–6 h against its 3–5 h row, plus 2–3 h of pending
   registration/revalidation; completed rows carry 0 remaining hours. Nothing has
   been applied.
4. Answer the open decisions that gate other lanes: **A2** public-content facts,
   **A3** privacy/operator answers, **A5** (architecture A/B/C, provider,
   country/region, monthly ceiling, account/payment owner, RPO/RTO, named
   operators) and then **A6** (origin/DNS/TLS and indexing).
5. Decide the axe-equivalent dependency for `A11Y-AXE-SCAN`; it stays
   unregistered until that decision exists.
6. Supply the two human resources no agent can substitute: an owner-side
   Firefox/Chromium-with-GPU capture session through the loopback tunnel for B1,
   and named native FA/AR plus editorial EN reviewers for C1 and F2.

The E1 prices remain planning estimates (≈ $27 / $42 / $69–94 per month, excluding
tax and domain), not quotes, and selecting an option does **not** authorize
purchase, provisioning, deployment, staging or external services. Analytics
remains unapproved beyond its V1 scope decision: choosing a product starts H2, not
deployment.

Stop here. No execution starts from a READY label, commit or this plan alone.
