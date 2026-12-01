# NOW — Echo Devs V1.0 execution plan

Reviewed **2026-12-01** against upstream `main` at `f810c0e` and the
`qa/f2a-registration` batch. Use [QA01](../../qa/registry.json) and
`npm run qa:status` for current results. [The lane plan](README.md) describes
dependencies and [the approval ledger](../APPROVALS.md) records owner decisions.

## Current position

- **F2a implemented and integrated.** Nine of the ten [proposed QA cases](handoffs/F2a.md#6-proposed-registry-changes-definition-text-only--coordinator-registers)
  are registered. The registry now tracks the real HTTP inquiry and recovery
  suites independently from the existing disposable PostgreSQL integration.
  The hosted [CI run](https://github.com/echodevs-team/website/actions/runs/46597202724)
  on `f810c0e` passed the new registry and reference guards.
- **Local execution at `1315eda`.** The workflow, secrets, privacy parity,
  accessibility and no-tracking checks passed, as did unit, build, HTTP smoke,
  lint and type checks. The three PostgreSQL suites stopped before assertions
  because this environment disallows Unix sockets. The Python evidence harness
  failed to import PyGObject in the runner. These four recorded attempts need a
  clean rerun on the project VM with Unix sockets and WebKitGTK bindings.
- **Performance budget decision pending.** Across the 27 localized production
  documents, the December 1 measurement found maximum gzip-summed client JS of
  214,442 B, CSS of 17,792 B and self-hosted fonts of 113,452 B. The existing
  provisional ceilings are 245,760 B, 32,768 B and 147,456 B respectively.
  Confirm the ceilings before registering `PERF-BUNDLE-BUDGET` as a release
  criterion. `A11Y-AXE-SCAN` is a separate dependency decision.
- **C1a complete.** The [review packet](handoffs/C1a.md) inventories 27 routes.
  C1 needs named native FA/AR and editorial EN reviewers. Start the Arabic
  review with the singular About capability CTA flagged in C1a §8.
- **B1 visual refinements integrated.** The owner approved the four scoped
  [UI fixes](../B1-INTEGRATION.md), and the [WebKitGTK correction audit](../B1-QA-01.md)
  passed. The remaining acceptance work covers native Firefox/Chromium and
  GPU rendering, keyboard and screen-reader use, zoom, and full visual
  acceptance for the release candidate.
- Public indexing, production inquiries and analytics remain gated. Preview
  SEO, repository QA and local PostgreSQL evidence do not establish staging
  or production acceptance.

## Next work, by priority

| Priority | Work | Condition or deliverable |
|---|---|---|
| P0 | **A5** hosting and operations decision | Choose architecture, provider, region, monthly ceiling, account owner, operators and recovery targets from [E1 §8](handoffs/E1.md#8-owner-information-required-exact). E1a then records the target contract for ingress, PostgreSQL, CI, secrets and access. |
| P0 | **A3** privacy and inquiry operations | Name the lead reader and privacy approver. Record the controller, jurisdiction, lawful basis, privacy contact, data retention and erasure, and backup/access ownership. This unlocks D2 alongside E1a. |
| P0 | **QA registry follow-up** | Rerun the four environment-dependent suites on the project VM. Confirm performance ceilings and register the tenth F2a case. Record the axe-equivalent dependency decision separately. |
| P1 | **A2, C1, remaining B1 acceptance** | Supply or explicitly omit publishable contacts, identity and portfolio facts. Name content reviewers and arrange native-browser captures against the approved reference. |
| P1 | **A6, E2–E4, D2–D5, H2–H4** | Approve the public HTTPS origin and prepare private staging. Complete trusted ingress, managed database operator access, retention, backup/restore, and environment validation. Decide analytics provider, consent, retention and access before integration with a matching privacy disclosure. |
| P2 | **B2–B4, C2–C5, F2–F4, G1–G4** | Resolve confirmed visual and copy findings. Verify an exact release candidate across browsers and staging with synthetic data. Record owner/legal approval before a separately authorized production release and controlled inquiry/indexing enablement. |

The lane checker estimates **134–235 hours** of remaining lane work. The
pending F3 estimate revision would change this to **138–242 hours**. These
planning ranges exclude external waiting and are not calendar forecasts.
