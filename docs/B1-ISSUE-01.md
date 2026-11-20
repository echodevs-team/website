# B1-ISSUE-01 — Active homepage section indicator

**Status:** implemented and automatically verified; native browser/owner visual
acceptance pending. Branch `fix/b1-active-section-indicator`, based on the
verified `main` (`d968f81`).

## Root cause

The homepage section rail was rendered by the server component
`src/components/marketing/homepage.tsx` as six static fragment links. It had no
scroll state at all: the only affordance was `:hover`/`:focus-visible` on the
dot, so the rail could not show which section the reader was in. The earlier
fidelity guard in `tests/unit/homepage-fidelity.test.ts` deliberately asserted
the absence of any scroll state while the reference rail was still unverified;
the owner approved this interaction during the B1 visual review, so that
assertion now encodes the approved active state instead.

## Implementation

- New client island `src/components/marketing/section-rail.tsx` keeps the
  existing `<nav class="section-rail">`, link order, accessible names, target
  size, position and label markup.
- A deterministic geometric probe selects **one** section: the last section
  whose viewport-relative top has crossed a probe line placed below the sticky
  header (`header height + clamp(20% viewport, 96px, 200px)`). This handles
  short sections, anchor offsets and sections that never fill the viewport.
- An 8px boundary band retains the current indicator while scrolling across a
  section edge, preventing flicker; the band is bypassed by large jumps.
- `IntersectionObserver` (when available) reports section crossings and
  schedules the same probe; a passive `scroll` listener, `resize`, `hashchange`,
  `pageshow`, `load` and `document.fonts.ready` cover manual scrolling,
  programmatic/native fragment navigation, restored scroll positions and layout
  shifts. Work is coalesced into one animation frame and React state changes
  only when the active index actually changes.
- The bottom of the document selects the last section, so `contact` stays active
  once the page cannot scroll further (including when only the footer remains).
- Direct hash navigation sets the matching indicator before the first
  measurement; the first real scroll or hash change hands control back to the
  geometric probe.
- The observer is disconnected, the pending frame cancelled and every listener
  removed on unmount. A disposed guard ignores late observer/font callbacks.
- CSS adds only the active dot colour using the existing coral token:
  `.section-rail a[aria-current="location"] > span:first-child { background:
  var(--color-brand); }`. Inactive dots keep the existing neutral colour. The
  existing `prefers-reduced-motion` block removes the dot transition and the
  existing `no-preference` block is the only place `scroll-behavior: smooth`
  is enabled, so native anchor scrolling stays smooth and becomes an instant
  jump when reduced motion is requested.
- Active links expose `aria-current="location"`; every link keeps its localized
  `aria-label` and visually hidden/`hover` label. All six labels come from the
  existing FA/EN/AR content and `t.navigation` remains the nav name.

No dependency, layout, spacing, size, theme token, locale route or unrelated
homepage element changed. The rail is still hidden below `64rem`.

## Changed files

- `src/components/marketing/section-rail.tsx` (new client component)
- `src/components/marketing/homepage.tsx` (mounts the rail with typed links)
- `src/styles/homepage.css` (coral active dot)
- `tests/unit/section-rail.test.tsx` (new focused regression suite)
- `tests/unit/homepage-fidelity.test.ts` (replaced the former "no scroll state"
  guard with the approved active-state contract)

## Verification

Automated, on the branch working tree/commit:

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | PASS |
| Typecheck | `npm run typecheck` | PASS |
| Unit suite | `npm test` | PASS — 39 files, 431 tests |
| Focused rail/fidelity/home | `npm test -- --run tests/unit/section-rail.test.tsx tests/unit/homepage-fidelity.test.ts tests/unit/homepage.test.tsx` | PASS — 24 tests |
| Production build | `npm run build` | PASS — all locale routes prerendered |
| Diff hygiene | `git diff --check` | PASS |

`tests/unit/section-rail.test.tsx` covers: initial active section; scrolling
down and back up; every indicator as a plain fragment link plus the resulting
active state at each section; multiple visible sections; boundary hysteresis;
direct hash navigation before the first scroll; bottom-of-page selection;
reduced-motion CSS gating; exclusive `aria-current="location"` and accessible
names; observer disconnect, listener removal and a late observer callback after
unmount.

Authoritative QA records (`qa/registry.json`, `qa/results/**`) were **not**
modified: this task explicitly excludes changing authoritative QA results, and
the suite above is local evidence, not a replacement for the QA01 run.

## Preview

An isolated local preview is served from `.local/b1-preview-fix` at the commit
created for this change, on `127.0.0.1:3211`; the pre-existing baseline preview
at `.local/b1-preview-d968f818` on `127.0.0.1:3210` is preserved for comparison.
Open `http://127.0.0.1:3211/fa`, `/en` or `/ar`.

## Remaining manual acceptance

- Native browser check at desktop width: dot follows manual scroll down/up,
  each indicator click, `#contact` direct load, page bottom, and restored scroll
  after reload, in light and dark themes.
- Confirm exactly one coral dot is visible and the neutral dots match the
  baseline on `127.0.0.1:3210`.
- Confirm keyboard focus, `aria-current="location"` exposure and reduced-motion
  behaviour in a real browser; the VM has no Chromium/Firefox.
- FA/AR native reading of the hover labels is unchanged but remains an open
  manual item from the existing accessibility review.
