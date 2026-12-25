# B1-ISSUE-02 — Header alignment and adaptive glass

> **Historical glass values:** the top/scroll state and glass opacity below were
> later revised by [`B1-ISSUE-03`](B1-ISSUE-03.md) and then superseded by the
> active [`B1-ISSUE-03-R1`](B1-ISSUE-03-R1.md) contract (visible boxless top,
> 85–90% Liquid Glass on scroll). Centred desktop navigation remains unchanged.

Task: **B1-ISSUE-02 only** · Branch: `fix/b1-adaptive-glass-header` (based on
`main` at `d968f81`). This change is independent of `fix/b1-active-section-indicator`
and does not include or merge that work.

## 1. Desktop navigation alignment

**Root cause.** `.header-row` was a flex row with `justify-content: space-between`,
and the middle `.desktop-navigation` used `flex: 1; justify-content: flex-end`.
The navigation was therefore pinned to the trailing edge of a flexible area whose
position depended on the rendered width of the brand and of the language/theme/CTA
group. Any change in a wordmark, locale label or control width moved the menu.

**Approach.** At `min-width: 64rem`, `.header-row` becomes a three-track grid:

```
grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
```

Both side tracks are equal flexible tracks, so the auto-width middle track is
geometrically centred on the header width independently of its neighbours.
`.desktop-navigation` uses `display: contents`, which lifts the existing
`<nav>` and `.header-settings` into that grid without changing the DOM or the
mobile drawer markup. The brand is placed in column 1 (`justify-self: start`),
the navigation in column 2 (`justify-self: center`) and the controls in column 3
(`justify-self: end`). Grid columns follow the inline axis, so FA/AR keep the
brand at the inline start and the controls at the inline end.

`min-inline-size: 0` on the navigation and the existing `flex-wrap: wrap` on
`.primary-links` let the menu wrap rather than collide when the desktop viewport
is narrow; the settings group can likewise wrap internally. Link order, type
sizes, spacing and `aria-current` styling are untouched. The mobile layout is
still the original flex row with `display: none` on `.desktop-navigation`.

## 2. Adaptive transparent-to-glass header

`src/components/layout/header-scroll-state.tsx` is a small client controller
rendered once inside the shared header. It toggles `data-scrolled` directly on
the server-rendered `.site-header` element:

- initialises from `window.scrollY` on mount, covering reload/scroll restoration;
- listens to passive `scroll` and `pageshow` (bfcache) events;
- writes the attribute only when the boolean changes, so scrolling never
  re-renders the navigation tree;
- removes both listeners on unmount.

It is a direct DOM attribute toggle rather than React state, so the header stays
a server component and no scroll work enters React's render path.

CSS states in `src/styles/header.css`:

| State | Treatment |
| --- | --- |
| Top (`scrollY === 0`) | `background: transparent`, transparent 1px border (keeps height stable), no shadow, `::before` glass layer at `opacity: 0` |
| Scrolled | 90% theme-background glass layer, `blur(18px) saturate(150%)` with WebKit and standard properties, subtle border, restrained shadow plus inset highlight |
| No backdrop-filter | 96% theme-background panel with border and shadow, so readability never depends on the blur |
| Reduced motion | `transition: none` for `.site-header` and `.site-header::before` |
| Motion | 200 ms opacity/color/shadow transition |

The glass is painted on `::before` with `z-index: -1` so the sticky header never
becomes the containing block for the fixed mobile `<dialog>`. The fill keeps the
VF01 readability floor (90%), so scrolled copy still does not ghost behind the
navigation. The mobile drawer keeps `background: var(--color-surface)` and its
opaque, readable surface.

## 3. Verification

Automated, run on this branch:

| Check | Result |
| --- | --- |
| `npx vitest run` focused header files | PASS, 4 files / 57 tests |
| `npm test` | PASS, 39 files / **434 tests** |
| `npm run lint` | PASS, zero warnings/errors |
| `npm run typecheck` | PASS, Next typegen + `tsc --noEmit` |
| `npm run build` | PASS, all 27 localized routes retained |
| `npm run test:http` | PASS, homepage/services/work details/about/contact/privacy in FA/EN/AR, locale switching, 404s |
| WebKitGTK layout/state probe | PASS, 9 viewport/locale cells plus anchor, reload and dark-theme checks (see below) |
| `git diff --check` | PASS |

Focused coverage added/updated:

- `tests/unit/header-glass.test.ts` — transparent top state, scrolled fallback
  and glass fill/blur/saturation, VF01 fill floor, 200 ms transition, reduced
  motion, opaque mobile drawer, unchanged header height, equal grid side tracks,
  centre placement and wrap-based overlap protection.
- `tests/unit/header-scroll-state.test.tsx` — initial top state, scrolled state,
  return to top, restored scroll on mount, `pageshow`, single attribute write,
  listener cleanup on unmount, no-header no-op.
- `tests/unit/header.test.tsx` — navigation and mobile-trigger contracts survive
  a scroll-state change; all existing locale, hydration, focus and dialog tests
  remain green.

These are DOM/CSS contract tests. They do not claim GPU blur rendering or
pixel-level visual acceptance; the development VM still has no Chromium/Firefox.

### Browser layout and state probe (WebKitGTK, not pixel acceptance)

A disposable local probe loaded the `127.0.0.1:3212` preview in the installed
WebKitGTK 2.52.6 under Xvfb and read computed styles and bounding boxes. It did
not capture screenshots or judge rendered pixels:

- Navigation centre error was **≤0.01 px** at 1024, 1280 and 1440 px in FA, EN
  and AR, with no brand/nav or nav/settings intersection at those widths.
- Top state computed to `background: rgba(0,0,0,0)`, no box shadow and a glass
  layer at `opacity: 0`.
- Scrolled state exposed `data-scrolled`, `opacity: 1` and
  `backdrop-filter: blur(18px) saturate(1.5)`, with the scrolled border/shadow.
  Returning to `scrollY === 0` removed the attribute and the glass again.
- `/en#contact` landed at `scrollY` 8520 with the glass active. A reload from
  scroll 700 restored 600 and showed the scrolled state immediately.
- Dark theme computed a 90% `#181412` glass with the dark border and action
  colour.
- At 375 px the desktop navigation was `display: none`, the mobile navigation
  remained present and the drawer background stayed an opaque surface colour.

Transitions were disabled inside the probe page because the software-rendering
environment stalls compositor transitions between values; the 200 ms duration
and its reduced-motion override are asserted by the stylesheet tests. Blur
rasterisation and the final visual character still require a GPU browser.

## Preview

An isolated local preview is served from `.local/b1-preview-adaptive` at the
commit created for this change, on `127.0.0.1:3212`. The accepted baseline
(`127.0.0.1:3210`) and the section-indicator preview (`127.0.0.1:3211`) are
preserved. Open `http://127.0.0.1:3212/fa`, `/en` or `/ar`.

Inquiry intake stays disabled (`INQUIRIES_ENABLED=false`); the preview binds to
loopback only.

From the Fedora host, forward the port with:

```sh
ssh -L 3212:127.0.0.1:3212 worker1@<agent-lab-address>
```

## Remaining manual acceptance

- Native browser, desktop: menu is visually centred at 1024, 1280 and 1440+ in
  FA/AR (RTL) and EN (LTR); no collision with brand or controls.
- Native browser: top state is fully transparent with no edge or shadow; the
  scrolled glass appears on scroll, fades cleanly at `scrollY === 0`, and the
  content behind it is readable but softly visible in light and dark themes.
- Reload at a non-zero scroll position and back/forward navigation show the
  scrolled state immediately.
- Open the mobile drawer while scrolled: opaque, readable and unaffected.
- Confirm reduced-motion behaviour, keyboard focus rings and direct anchor loads
  in a real browser.
- FA/AR native review of the scrolled state remains an open item.
