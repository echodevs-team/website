# B1 visual refinement — owner approval and integration

> **Header revision note:** `B1-ISSUE-03` below recorded the original
> hide-at-top header. The owner later requested [`B1-ISSUE-03-R1`](B1-ISSUE-03-R1.md):
> the header stays visible as a boxless transparent overlay at the top and
> transitions to an 85–90% Liquid Glass surface on scroll. The approval and
> integration history below is preserved unchanged.

Status: **integrated into `main`** on 2026-11-23 after owner review of the
combined visual-refinement preview.

This record documents an owner decision and the technical integration only. It
does not add, change or reinterpret any QA result, and it does not claim browser
evidence that was not captured.

## 1. Approval

The owner reviewed the latest visual-refinement preview (B1-ISSUE-01 …
B1-ISSUE-04 combined) and approved it as the accepted B1 UI result. The approval
covers the four fixes below as a single visual change set against the
authoritative `design/reference/code.html` baseline:

| Issue | Commit | Change |
| --- | --- | --- |
| B1-ISSUE-01 | `b588639` | Exactly one active homepage section indicator, following scroll in both directions |
| B1-ISSUE-02 | `750229e` | Geometrically centered desktop navigation and adaptive glass header |
| B1-ISSUE-03 | `c70a4a9` | Header hidden at the top, reveal/hide hysteresis and refined scrolled glass |
| B1-ISSUE-04 | `85d6acf` | Selective dotted-background suppression behind reading surfaces |

Individual implementation evidence remains in `docs/B1-ISSUE-01.md` …
`docs/B1-ISSUE-04.md`; this document does not repeat it.

## 2. Integration

- Source branch: `review/b1-visual-refinement` at `85d6acf`.
- Target: authoritative `main` worktree, previously at
  `22d80e4f0e958d698bb51babbd2b8bf23a1c93d0`.
- Method: `git merge --ff-only review/b1-visual-refinement`.
- Result: fast-forward `22d80e4..85d6acf`. All four commits and their original
  authorship (`azhidev <azhidevv@gmail.com>`) are preserved. No squash, rebase,
  rewrite or force update occurred.
- `main` was an ancestor of the review branch with no divergence, so no manual
  conflict resolution was needed.

The older, separate branches `fix/b1-active-section-indicator` (`f08d81b`) and
`fix/b1-adaptive-glass-header` (`e346bda`) remain unmerged and unmodified. They
are superseded by this integration but were not changed by it.

## 3. Verification at `85d6acf` (post-integration, `main` worktree)

| Check | Result |
| --- | --- |
| `npm run lint` | PASS (exit 0) |
| `npm run typecheck` | PASS (exit 0) |
| `npm test` | PASS — 41 files, 455 tests |
| `npm run build` | PASS (exit 0) |
| `npm run test:http` | PASS — 27 localized documents, 73 destinations, redirects/robots/404s |
| `npm run qa:validate` | PASS — 31 tests (12 manual), 15 suites, unique ids |
| `npm run verify:reference` | PASS — all reference hashes, ZIP member CRCs and safety checks |
| `python3 docs/parallel/check-plan.py` | PASS — 40 tasks, DAG/edges/estimates/links valid |
| `node scripts/audit-secrets.ts` | PASS — 269 tracked text files, 13 build output files clean |
| `git diff --check` | PASS |
| Working tree | clean |

The same suite was run first in the clean review worktree and again on `main`
after the fast-forward; results were identical.

### Pre-existing, unrelated condition

`node scripts/audit-ci-workflow.ts` reports two `CI-REQUIRED-GUARD` findings
(`ci.yml` has no `qa:validate` step and no `verify:reference` step). The same
failures reproduce on unmodified `main` at `22d80e4`, so they are not introduced
by this integration and were deliberately not changed in this focused task.

## 4. Scope preserved

- All 27 localized marketing routes remain functional (`npm run test:http`).
- Inquiry intake behavior and the `INQUIRIES_ENABLED` gate are unchanged.
- Public indexing stays disabled; `robots.txt`/`sitemap.xml` remain restrictive.
- No content, database, infrastructure, analytics, dependency or workflow change
  is part of the integrated diff.
- The section rail, header and backdrop are independent: the rail only tracks
  section ids, the header only reads scroll position, and the surface changes
  are CSS custom properties and `data-surface` attributes. No shared mutable
  state or scroll observer was added for the background effect.

## 5. QA status and remaining acceptance limitations

- No QA registry entry, result line or evidence file was added, edited or
  deleted by this integration. `qa/registry.json` and `qa/results/*.jsonl` are
  unchanged.
- Automated browser suites remain **STALE** because they have not been re-run
  from this clean commit through `npm run qa:run`.
- `MANUAL-FIREFOX-GLASS` remains **BLOCKED** (no Firefox/Chromium/GPU in this
  VM); several manual tests remain **NOT_RUN**. The owner approval above is a
  human visual decision and is **not** a fabricated manual-test PASS.
- Native Firefox light/dark and RTL/LTR acceptance at desktop, tablet and mobile
  widths is still the open manual gate recorded in `docs/B1-ISSUE-04.md` §6.

## 6. Preview

Integrated-main production preview: `http://127.0.0.1:3215` (loopback only,
inquiries and indexing disabled). Prior previews on `3213` and `3214` are
preserved.

From the Fedora host:

```sh
ssh -L 3215:127.0.0.1:3215 worker1@<agent-lab-address>
```
