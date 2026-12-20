# E — Infrastructure / CI / deployment

Reviewed 2026-11-15 at `d84a17a` (D1 integrated; E1a's D1 prerequisite is
satisfied); status reconciled 2026-12-19 after PR #1 merge (`8ad7b9a`). No
deployed staging/hosting acceptance is evidenced. Hosted CI runs succeed on
`main` and PR #1 with the QA/reference guards, and ECHO-103's hosted
failure-propagation verification passed in run `50546043718` on
`feat/echo-103-ci` (commit `5bd8151`). ECHO-211 adds separate blocking
standalone hosted-inquiry test and negative failure-propagation steps, verified
in hosted run `50587953745` (job `156095305788`, commit `9de52ec`). Keep the safe repository inventory separate from
purchasing/provisioning or remote operations. D1's host contract is
[`docs/parallel/handoffs/D1.md`](handoffs/D1.md) §4 and must be consumed by E1a.

| ID | Scope / remaining deliverable | Exact dependencies | Hours | State | Evidence / acceptance still needed | Unlocks |
|---|---|---|---:|---|---|---|
| E1 | Inventory repository deployment/CI constraints; produce smallest hosting options and approval questions | — | 0–0 | DONE | **Accepted and integrated 2026-11-16** at `140769a`, replayed from worker2 commit `63a4bca` (`parallel/e1`) with `git am --3way`; author preserved and the added blob `edcbf23` is byte-identical to the exported patch. Handoff `docs/parallel/handoffs/E1.md` (472 lines): verified repo/CI inventory, three architectures (A VPS + self-managed PostgreSQL ≈$27/mo, B VPS + managed PostgreSQL ≈$42/mo conditionally recommended, C managed container + managed PostgreSQL ≈$69–94/mo not recommended on HC-N3/HC-N5), 15 CI/CD gaps, D1 §4 mapping, 12 owner questions and cited provider pages. **No provider, budget, region, account or provisioning approved**; coordinator review corrected two minor evidence defects (§1 "19 HARD" → 26, and the "empty watch" wording) | A5, E1a |
| E1a | Select owner-approved target and specify ingress/DB/CI/access contract | E1, A5, D1 | 2–3 | BLOCKED | D1 satisfied: use the §4 hard/optional contract (Node runtime, PostgreSQL ≥17 + TLS, signed ingress and edge limits, secret inventory, off-host backups, operator access, logging). E1 satisfied: consumes its §3 constraints, §4 option shapes, §6 CI gap list and §7 ingress requirement. **Still blocked on A5/D4**: owner approval of architecture, provider, country/region, monthly ceiling, account/payment owner and operator identities. Portable Node runtime plus private PostgreSQL required; local-only ops limitation must be resolved before provisioning. **2026-12-19:** hosted-inquiry staging candidate merged to `main` via PR #1 (`8ad7b9a`) is preparatory code only, not target/provider approval | A6, E2, D2 |
| E2 | Approved private staging, isolated synthetic DB, secrets/TLS and origin configuration | E1a, A6 | 10–16 | BLOCKED | ECHO-702 not implemented/accepted. Requires explicit external-action permission, no non-loopback service in this VM, no production secrets imported. Staging remains noindex/intake private. **2026-12-19:** merged `staging/hosted-inquiries` candidate (PR #1 / `8ad7b9a`) adds ingress/TLS/readback code and runbook, but no staging lease, origin, secrets, Runflare route/peer contract or deployment was approved or verified; E2 stays BLOCKED | D3, E3, H3, C5 |
| E3 | Host health/log redaction/alerts, cleanup scheduler and backup monitoring | E2, A3 | 6–10 | BLOCKED | No staging operational evidence; D1 HC-L1–L5 and HC-B1–B7 define the required controls. E implements host scheduling/config, D owns data cleanup semantics; provider log retention must be approved | E4, D4 |
| E4 | Hosted CI negative checks, migration/deploy/rollback and environment acceptance | E3 | 6–10 | BLOCKED | ECHO-103 workflow exists (pinned actions, locked install, lint/type/unit/build) and includes `qa:validate`/`verify:reference` from `9afc551`; hosted runs succeed on `main` (`8ad7b9a`, run `50541985294`) and PR #1. Hosted failure-propagation verification passed in run `50546043718` (commit `5bd8151`, step log lint exit 1 / typecheck exit 2), completing ECHO-103; ECHO-211 adds standalone hosted-inquiry test and failure-propagation steps, verified in hosted run `50587953745` (job `156095305788`). Broader migration/deploy/rollback, environment acceptance and ECHO-607/702 staging restore/rollback remain unproved | A4, F3, H4, G1, G3, G4 |

## Ownership / approvals

Output is `docs/parallel/handoffs/E1.md` (standardized per-task handoff; the older
`docs/handoffs/E/` directory is retired). Later E owns workflow and separately
approved deployment/config files, host runbooks and environment operations. D
owns migration/backup code; shared `.env.example`, package manifests and Next
config need explicit coordinator leases. Tests use separate ports/DBs; staging
migrations/deployments/restores require an exclusive environment lock. No DNS,
cloud, budget, public listener, CI publication or remote modification is authorized
by this plan. Next: **E1** (inventory only).
