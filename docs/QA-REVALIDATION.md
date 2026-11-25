# QA revalidation — executable suites after B1 integration

Task: **stabilization/qa-ci-revalidation** · Baseline revision
`86beca2be440580c69e374c0126e49a7201b426b` · Result timestamps
**2026-11-23** (UTC).

This record describes a real re-run of the registered automated suites. It does
not add, edit or reinterpret a test definition, and it does not convert any
manual or owner/legal gate to PASS. The durable outcome is the appended
`qa/results/automated.jsonl` history; this document only explains it.

## 1. Baseline before revalidation

At `86beca2`, `npm run qa:status` reported:

| PASS | FAIL | BLOCKED | STALE | REVIEW_REQUIRED | NOT_RUN |
| --- | --- | --- | --- | --- | --- |
| 2 | 0 | 1 | 16 | 0 | 12 |

The two PASS entries were `SEO-ROBOTS-SITEMAP-PREVIEW` and
`SEO-METADATA-POLICY`. Everything else was stale after the B1 integration or had
never run. These are the verified figures, not a historical dashboard claim.

## 2. What was executed

In a clean, isolated worktree on `stabilization/qa-ci-revalidation`:

```sh
npm run build                      # environment prep so browser/http prerequisites exist
npm run qa:run -- --include-opt-in # all 15 registered suites, once each
```

All 15 suites were eligible in this environment, so none was skipped:

- **Local tooling:** lint, typecheck, unit tests, production build, HTTP smoke,
  reference integrity, Python harness, typography audit, SEO unit checks.
- **WebKitGTK + Xvfb:** RTL, locale switch, 404, typography and visual-correction
  audits. These use the project's software-rendered WebKitGTK harness
  (WebKitGTK 2.52.6 under Xvfb; no GPU/DRI device). They are **not** native
  Firefox, Chromium or owner acceptance.
- **PostgreSQL:** the bundled embedded cluster, created per run under
  `.local/test-pg-*`, Unix-socket only, synthetic data, intake enabled only
  inside the disposable harness and removed afterwards.

No external request, public deployment, production database or real inquiry
intake was involved.

## 3. Result after revalidation

| PASS | FAIL | BLOCKED | STALE | REVIEW_REQUIRED | NOT_RUN |
| --- | --- | --- | --- | --- | --- |
| 18 | 1 | 1 | 0 | 0 | 11 |

All 19 automated cases were recorded from the clean baseline (`worktreeDirty:
false`, `sourceRevision: 86beca2`). The 12 manual cases are unchanged.

| Suite | Case(s) | Status | Note |
| --- | --- | --- | --- |
| lint | LINT | PASS | exit 0 |
| typecheck | TYPECHECK | PASS | exit 0 |
| unit | UNIT-SUITE, TYPOGRAPHY-CONTENT | PASS | exit 0 |
| build | BUILD | PASS | exit 0 |
| http | HTTP-SMOKE, SEO-ROBOTS-SITEMAP-PREVIEW, SEO-404-HTTP | PASS | 27 localized documents, 73 destinations, preview indexing disallowed |
| reference | REFERENCE-INTEGRITY | PASS | hashes, ZIP members, CRCs |
| harness | HARNESS-EVIDENCE-METADATA, TYPOGRAPHY-AUDIT-UNIT | PASS | exit 0 |
| typography | TYPOGRAPHY-FONT-ASSETS | PASS | exit 0 |
| seo | SEO-METADATA-POLICY | PASS | exit 0 |
| browser-rtl | BROWSER-RTL-MATRIX | PASS | WebKitGTK/Xvfb |
| browser-locale | BROWSER-LOCALE-SWITCH | PASS | WebKitGTK/Xvfb |
| browser-404 | BROWSER-404-EXPERIENCE | PASS | WebKitGTK/Xvfb |
| browser-typography | BROWSER-TYPOGRAPHY-MATRIX | PASS | WebKitGTK/Xvfb |
| browser-visual | BROWSER-VISUAL-CORRECTIONS | **FAIL** | stale header assumption, see §4 |
| postgres | PG-INQUIRY-INTEGRATION | PASS | disposable loopback cluster, 39 passed / 1 skipped |

## 4. Why `BROWSER-VISUAL-CORRECTIONS` fails

The audit stops at:

```text
AssertionError: fa-about-1440-light: header stays sticky
```

`scripts/audit-visual-corrections.py` asserts `header.position === "sticky"`.
The owner-approved B1-ISSUE-03 deliberately moved the header to
`position: fixed` with a hide-at-top / reveal-on-scroll offset
(`src/styles/header.css` documents the choice: fixed positioning keeps the
hidden bar out of the document flow).

So this is a **stale harness assertion**, not an application regression: the
approved implementation is newer than the audit's header model. The failure is
recorded as FAIL, not suppressed or reclassified. Updating the audit to model
the approved fixed/hide-reveal header is a separate, focused change; it is not
part of this stabilization batch and no audit assertion was relaxed here.

## 5. Environment correction (not a product defect)

The first pass recorded `PG-INQUIRY-INTEGRATION` as FAIL. Cause: the new isolated
worktree's `.local` directory was created with mode `0755`, and the operator
harness correctly refuses any non-private directory (`mode & 0o077`). After
setting `.local` to `0700` and re-running from a clean tree, the suite passed.
The first pass's uncommitted result lines were discarded as reproducible
scratch; the committed history is the clean second pass. No test or application
code was changed to achieve the pass.

## 6. Evidence and provenance

- `qa/results/automated.jsonl` — 38 new records at `86beca2`, all
  `worktreeDirty: false`.
- `test-results/echo-503-*`, `echo-504-*`, `echo-505-*`, `echo-506-*`,
  `echo-vf01-r1-*` — untracked WebKitGTK screenshots (ignored, not acceptance).
- `qa/.out/logs/` — untracked per-suite logs (ignored).
- No QA registry definition, acceptance criterion or manual record changed.

## 7. Remaining status and release implications

Still open after this revalidation:

- `BROWSER-VISUAL-CORRECTIONS` — FAIL on the stale sticky-header assertion.
- `MANUAL-FIREFOX-GLASS` — BLOCKED (no Firefox/Chromium/GPU in this VM); needs
  the owner-side Fedora run.
- `MANUAL-CROSSENGINE-PARITY`, `MANUAL-SR-KEYBOARD`, `MANUAL-ZOOM-200`,
  `MANUAL-NATIVE-FA`, `MANUAL-NATIVE-AR`, `MANUAL-404-METADATA`,
  `MANUAL-OWNER-VISUAL`, `MANUAL-LEGAL-PRIVACY`, `MANUAL-PRODUCTION-ORIGIN`,
  `MANUAL-SEO-RELEASE-READINESS`, `MANUAL-RELEASE-SIGNOFF` — NOT_RUN.

The project is **not release-ready**: the automated visual harness needs a
focused update to the approved header model, native-browser/owner acceptance is
still outstanding, and owner/legal gates remain open. WebKitGTK software
rendering is not a substitute for native Firefox or human sign-off.
