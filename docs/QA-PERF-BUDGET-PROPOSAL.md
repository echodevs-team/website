# Proposed `PERF-BUNDLE-BUDGET` registration and performance-budget decision

**Status: PENDING OWNER DECISION — not registered, no threshold approved.**
**Date:** 2026-12-26 · **Baseline candidate:** `d3747c7beea8a9a52eda42e6cd6aadc7cd23fcdd`
(`integration/v1-staging-candidate`).

The coordinator registration batch registered the nine other non-performance
F2a cases/suites. `PERF-BUNDLE-BUDGET` was intentionally **not** registered:
F2a's three ceilings were labelled PROPOSED and the proposed CSS ceiling did not
match the stated headroom. No performance PASS is recorded and the existing
`scripts/audit-documents.ts --check=perf` run is a measurement/guard check, not
owner approval.

## Re-measured build payloads (2026-12-26)

Command, run on the production build from the current candidate:

```sh
node scripts/audit-documents.ts --check=perf
```

It starts its own loopback production server, measures every one of the 27
localized documents (`fa`, `en`, `ar` × nine route families), and stops the
whole server process group. Payloads are gzip file sizes summed from the
rendered page's referenced scripts/stylesheets.

| Dimension | F2a baseline (2026-11-18) | Remeasurement (2026-12-26) | Worst-case scope |
|---|---:|---:|---|
| Client JS | 213,403 B | **214,339 B** | 15 documents: `/fa`, `/en`, `/ar` × `/`, `/services`, `/about`, `/contact`, `/privacy` |
| Client JS (work routes) | 177,157 B | **177,330 B** | 12 documents: `/fa`, `/en`, `/ar` × `/work`, `/work/analytics`, `/work/chat`, `/work/booking` |
| CSS | 17,303 B | **17,868 B** | all 27 localized documents |
| Self-hosted WOFF2 fonts | 113,452 B | **113,452 B** | total of the six `public/fonts/*.woff2` faces (site-wide) |

The remeasurement is +936 B client JS, +565 B CSS and +0 B fonts versus the
F2a baseline. The numbers change only when application assets/config change; the
guard remains a per-document gzip budget, not a lab Lighthouse or Core Web Vitals
run.

## Ceilings, headroom and recommendation

Headroom is `(ceiling − measured) / measured`.

| Dimension | F2a proposed ceiling | F2a headroom vs 2026-11-18 | F2a headroom vs 2026-12-26 | Coordinator recommendation | Recommended headroom vs 2026-12-26 |
|---|---:|---:|---:|---:|---:|
| Client JS | 245,760 B | +15.16 % | +14.66 % | **245,760 B** | **+14.66 %** (+31,421 B) |
| Client CSS | 32,768 B | +89.38 % | +83.39 % | **20,480 B** (20 KiB) | **+14.62 %** (+2,612 B) |
| Fonts | 147,456 B | +29.97 % | +29.97 % | **147,456 B** | **+29.97 %** (+34,004 B) |

**Correction:** F2a's prose said the limits add "≈15–30 % headroom", but the
proposed 32,768 B CSS ceiling actually left **+89.38 %** over the 17,303 B
baseline (and still leaves **+83.39 %** over today's 17,868 B). The recommended
20,480 B CSS cap keeps ~15 % headroom over the measured CSS (and +18.36 % over
the old baseline) while still passing today's build with 2,612 B to spare.

The JS and font ceilings are retained: JS 245,760 B leaves +14.66 % over the
worst-case 15 documents; fonts 147,456 B leaves +29.97 % over the six-face
113,452 B total, room for one reviewed face while still failing accidental
duplication. If the owner prefers ~15 % headroom for fonts too, the stricter
alternative is **131,072 B** (+15.53 % over 113,452 B); the coordinator does not
recommend it unless the owner wants all three dimensions near 15 % and accepts
that adding any new face then requires a budget revision.

`scripts/audit-documents.ts` currently carries the recommended ceilings in
`PROPOSED_BUDGETS` (JS 245,760 B, CSS 20,480 B, fonts 147,456 B) for the
unregistered guard only. They remain PROPOSED until this document records an
owner decision and the case/suite are registered.

## Exact proposed registry suite and case (not yet in `qa/registry.json`)

Approving the recommended set would add this suite:

```json
"perf-budget": {
  "command": "node scripts/audit-documents.ts --check=perf",
  "timeoutMs": 600000,
  "requiresPath": [
    ".next/BUILD_ID"
  ],
  "note": "Gzip-summed per-document client JS/CSS and total self-hosted font bytes of the existing production build, compared with the thresholds recorded in the case definition. Not a lab Lighthouse run."
}
```

and this case (which would bring the registry to **41 cases / 25 suites / 41
unique ids**):

```json
{
  "id": "PERF-BUNDLE-BUDGET",
  "title": "Client bundle and font payload stay within the recorded budget",
  "category": "build",
  "type": "automated",
  "suite": "perf-budget",
  "milestones": [
    "ECHO-602",
    "ECHO-QA01"
  ],
  "locales": [
    "fa",
    "en",
    "ar"
  ],
  "expected": "For the existing production build, every localized document's gzip-summed client JS stays at or below 245,760 B, its CSS at or below 20,480 B, and the self-hosted WOFF2 total at or below 147,456 B. The worst measured documents at the 2026-12-26 remeasurement were the 15 FA/EN/AR documents /, /services, /about, /contact and /privacy at 214,339 B JS (+14.66% headroom), all 27 documents at 17,868 B CSS (+14.62%) and the six WOFF2 faces at 113,452 B (+29.97%). Ceilings are approved only when this document records the owner decision; the guard is not a lab Lighthouse run.",
  "evidence": "MEASURED lines per document plus the font total and the PASS/FAIL summary.",
  "criticality": "high",
  "releaseRelevant": true,
  "watch": [
    "src/**",
    "public/fonts/**",
    "next.config.ts",
    "package.json",
    "package-lock.json",
    "scripts/audit-documents.ts"
  ]
}
```

If the owner instead chooses different numbers, update the three values in
`PROPOSED_BUDGETS`, the case `expected` text and the decision record below before
registration. Registering `PERF-BUNDLE-BUDGET` also requires recording it from a
clean commit with `npm run qa:run -- --only perf-budget`.

## Owner decision record (to complete before registration)

- **Decision:** PENDING (approve recommended JS 245,760 B / CSS 20,480 B / fonts
  147,456 B, or approve alternative values / F2a CSS 32,768 B).
- **Approver / role:** PENDING.
- **Date:** PENDING.
- **Approved values (JS / CSS / fonts bytes):** PENDING.
- **Decision commit / evidence link:** PENDING.

This proposal records no owner approval, no registration and no QA PASS.
