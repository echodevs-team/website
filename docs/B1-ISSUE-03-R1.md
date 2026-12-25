# B1-ISSUE-03-R1 — Visible boxless header at top, Liquid Glass on scroll

Status: **implemented and consolidated for visual review; visual-only deployed
on 2026-12-25; owner visual acceptance pending.** Changes are on the isolated
integration branch `review/visual-integration` created from latest `origin/main`
(`a3c3ef6`), together with ECHO-109. The visual candidate (`0653a7c`) was later
merged locally with `feat/echo-211` on `integration/v1-staging-candidate`; that
combined candidate is not deployed. This revision supersedes the hide-at-top
contract in [`B1-ISSUE-03`](B1-ISSUE-03.md) and preserves the original
uncommitted worktrees (`/home/worker1/projects/echodevs` and
`/home/worker1/projects/echodevs-b1-109`).

Task: **B1-ISSUE-03-R1 + ECHO-109 visual review candidate** · Base revision
`a3c3ef6` · Branch `review/visual-integration`.

## 1. Owner-requested behavior

| State | Behavior |
| --- | --- |
| `scrollY = 0` | Complete header (brand, navigation, language switch, theme control, mobile menu trigger, CTA) visible as a transparent, boxless overlay: no fill, border, shadow or glass, `opacity: 1`, `pointer-events: auto`. Fixed positioning adds no layout spacing. |
| Scrolled | After **24 px**, `[data-scrolled]` applies and the header transitions smoothly to the Liquid Glass surface: `blur(16px) saturate(130%)`, subtle top highlight, border and restrained shadow. Glass background opacity is **88%** of the theme background (initial owner tuning range 85–90%). |
| Return to top | After falling below **16 px**, `[data-scrolled]` is removed and the header returns to the transparent boxless state. |
| Header visibility | The header and its controls are never hidden at any scroll position or focus state. |
| Reduced motion | `prefers-reduced-motion: reduce` disables header and glass transitions; states apply instantly. |
| JavaScript disabled | The existing `<noscript>` fallback keeps an opaque header background/border and the duplicated navigation/language links reachable. |
| Non-homepage pages | The first `.home-section` on About, Contact, Services, Work, Privacy and Not Found clears the always-visible fixed header with `padding-block-start: 7rem`. The homepage hero is unchanged. |
| Mobile homepage (ECHO-109) | Mobile hero keeps its 1.5rem inset (`padding: 1.5rem; padding-block-end: 3rem`) and hero CTAs size to their intrinsic content instead of forced full width, while keeping ≥44 px target height. |

The previous `data-nav-visible`, `:focus-within` recovery and hide-at-top
`inset-block-start`/`opacity: 0`/`pointer-events: none` states were removed.
The existing `HeaderScrollState` controller now only toggles `data-scrolled`
with 24/16 px hysteresis. Without `backdrop-filter` support, the scrolled
fallback uses a 96% theme-background fill.

## 2. Files changed

B1-ISSUE-03-R1:

- `src/styles/header.css` — visible transparent base state, 88% scrolled glass,
  smooth 240 ms transitions, reduced-motion handling, no-script navigation style.
- `src/components/layout/header-scroll-state.tsx` — hysteresis-only scroll
  controller.
- `src/components/layout/header.tsx` — simplified no-script style block;
  duplicated no-script navigation preserved.
- `src/styles/homepage.css` — non-homepage first-section top clearance.
- `tests/unit/header-glass.test.ts` — updated CSS/source contract tests,
  including non-homepage clearance and untouched hero.
- `tests/unit/header-scroll-state.test.tsx` — updated hysteresis-only tests.
- `scripts/audit-visual-corrections.py` — updated header contract checks
  (visible boxless top, 85–90% scrolled glass alpha, no hidden controls).
- `qa/registry.json` — updated `BROWSER-VISUAL-CORRECTIONS` expected outcome
  and milestone, `MANUAL-FIREFOX-GLASS` title/procedure/expected/watch, and the
  browser-visual suite command (reconciled onto `origin/main`'s 31-test registry).
- `DESIGN.md`, `docs/QA-SYSTEM.md` — updated active header behavior references.
- `docs/B1-ISSUE-02.md`, `docs/B1-ISSUE-03.md`, `docs/B1-INTEGRATION.md`,
  `docs/B1-QA-01.md` — historical supersession notes pointing here.
- `docs/B1-ISSUE-03-R1.md` — this record.
- `ROADMAP.md` — evidence notes for this revision and the consolidated ECHO-109
  visual review candidate.

ECHO-109:

- `src/styles/homepage.css` — removed mobile `.hero-composition
  { padding-inline: 0; }` and `.hero-actions a { inline-size: 100%; }`, reconciled
  with the B1-ISSUE-03-R1 top-clearance rule in the same file.
- `tests/unit/homepage-fidelity.test.ts` — regression assertion for the mobile
  hero inset and intrinsic action sizing.

## 3. Validation (actual results)

All commands were run in `/home/worker1/projects/echodevs-visual-review` on the
consolidated `review/visual-integration` tree on 2026-12-20.

| Check | Result |
| --- | --- |
| `npm test` | PASS — 41 files, 456 tests |
| `npm run lint` | PASS — zero warnings/errors |
| `npm run typecheck` | PASS |
| `npm run build` | PASS — all localized routes retained |
| `npm run test:http` | PASS — 27 localized documents, 73 destinations, redirects/robots/404s |
| `npm run qa:validate` | PASS — 31 tests (12 manual), 15 suites, 31 unique ids |
| `python3 -m py_compile scripts/audit-visual-corrections.py` | PASS |
| `git diff --check` | PASS |

### Consolidated visual-review captures (WebKitGTK 2.52.6 / Xvfb)

**PASS — 24 PNGs, 602 checks** at
`test-results/visual-review-after-20261220-175157/` in the integration worktree
(manifest records `testedSourceRevision: a3c3ef6` and `worktreeDirty: true`
because captures preceded the integration commit).

Coverage:

- Homepage: FA/EN × desktop 1440×900 and mobile 375×812 × light/dark, top
  (`scrollY = 0`) and scrolled (`scrollY = 640`) states — 16 PNGs.
- About (non-homepage header clearance): FA/EN × desktop/mobile × light/dark at
  top — 8 PNGs.
- Checks confirm transparent boxless header at top, 88% Liquid Glass on scroll,
  visible/interactive controls, no layout shift, mobile hero 24px inline/top and
  48px bottom padding, intrinsic CTA widths with ≥44 px height, mobile heading
  clearing the header, About first-section `padding-block-start: 112px` and
  heading clearing the fixed header, reduced-motion behavior and transition
  contract.

### Earlier B1-only evidence (original worktree, preserved)

| Phase | Revision / tree | Result | Directory |
| --- | --- | --- | --- |
| Before | `b1e4d04`, clean | **PASS** — 16 PNGs, 286 checks | `test-results/b1-issue-03-r1-before-20261220-082944/` |
| After | `b1e4d04`, uncommitted changes | **PASS** — 16 PNGs, 382 checks | `test-results/b1-issue-03-r1-after-20261220-084230/` |
| Targeted audit | `b1e4d04`, uncommitted changes | **PASS** — 573 checks, 25 screenshots | `test-results/b1-issue-03-r1-after-20261220-084132/` |

These earlier directories live under `/home/worker1/projects/echodevs/` and are
not part of the integration branch tree; they document the original isolated
B1-ISSUE-03-R1 work. The earlier run's `scripts/audit-visual-corrections.py
--phase after --task B1-ISSUE-03-R1 --only header,work,about` targeted audit is
not re-claimed as a consolidated-branch result.

## 4. Remaining work and limitations

- **Owner visual acceptance is pending.** The owner should review the
  consolidated screenshots (especially top and scrolled states in FA RTL/EN LTR,
  desktop/mobile, light/dark, mobile hero/CTA layout and `/about` top clearance).
- **Browser coverage is WebKitGTK software rendering only.** No Firefox,
  Chromium or GPU compositing is available in this VM. `MANUAL-FIREFOX-GLASS`
  remains NOT_RUN and must be executed by the owner on the Fedora host through
  the loopback-only tunnel; it is not claimed as passed.
- **QA registry freshness:** the visual captures were made before the integration
  commit, so their manifest correctly records `worktreeDirty: true`. No
  automated QA result was recorded against a dirty tree; run `npm run qa:run`
  from the clean commit as needed.
- **Residual runtime frame height difference** for the ECHO-109 comparison
  remains pending review.
- **Visual-only deployment (2026-12-25):** `review/visual-integration` at
  `0653a7c6ffbe1b8600c590e68a3c18eb9e13445c` was deployed to `test.echodevs.ir`
  and returned **HTTP 200** with **`noindex, nofollow`**. The web service was
  subsequently stopped and PostgreSQL remained stopped. This was not owner
  visual acceptance or real hosted inquiry-to-DB verification; both remain
  pending.
- No merge into `main`, production deployment, contact-form enablement,
  Runflare/DNS or credential change occurred; no database change was performed.
