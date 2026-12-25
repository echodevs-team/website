# B1-ISSUE-03 — Hidden header and refined glass

> **Superseded by [`B1-ISSUE-03-R1`](B1-ISSUE-03-R1.md).** The owner requested a
> header behavior revision: at `scrollY = 0` the complete header is visible as a
> transparent boxless overlay, and scrolling transitions to an 85–90% Liquid
> Glass surface. The hide-at-top behavior documented below is historical and is
> no longer the active contract.

Task: **B1-ISSUE-03 only** · Branch: `review/b1-visual-refinement` (based on the
verified combined UI branch `review/b1-combined-ui` at `750229e`). Authoritative
`main` at `22d80e4` is unchanged.

## 1. Revised header state behaviour

The header keeps the existing `HeaderScrollState` controller and the
`data-scrolled` attribute, but the top state now hides the entire header rather
than leaving transparent content in place.

| State | Behaviour |
| --- | --- |
| Top of a scrollable page | Whole header offscreen, `opacity: 0`, no background, border or shadow, `pointer-events: none` |
| Scroll down | After **24 px**, `data-scrolled` is applied and the full header slides/fades in with the glass surface |
| Return to top | After falling below **16 px**, the attribute is removed and the header slides/fades out again |
| Keyboard focus | `:focus-within` reveals the header even at the top, so the navigation remains reachable by Tab |
| Short/non-scrollable page | `data-nav-visible` keeps the header visible because no scroll gesture can reveal it |
| JavaScript disabled | The existing `<noscript>` block adds a visible, opaque header and duplicated navigation |
| Reduced motion | The transition is removed; the same states apply instantly |

The 24 px enter / 16 px exit thresholds are intentional hysteresis. A single
threshold makes trackpad and mobile-viewport scroll positions flicker at the
boundary; the 8 px band absorbs that jitter.

### Layout without partition

The header is `position: fixed` rather than `sticky`. A sticky header still
occupies its 5 rem band at the top of the document, so hiding it would leave an
empty strip above the hero or force a compensating margin that shifts the page
when scrolling starts. Fixed positioning removes the band entirely, keeps the
document flow stable during reveal/hide, and leaves the existing
`scroll-margin-block-start: 7rem` anchor offsets working.

`opacity` and the offscreen `inset-block-start` are animated instead of a
`transform`/`filter` on the header. A transformed or filtered ancestor becomes
the containing block for the fixed mobile `<dialog>`; the existing implementation
already avoided that trap by painting blur on `::before`. The mobile dialog also
sets `pointer-events: auto` so it is never blocked by the header's hidden state.

Document height is measured only on mount, resize and `pageshow`. The scroll
handler itself reads only `scrollY`, avoiding a layout read per scroll frame.

## 2. Refined glass surface

| Layer | Treatment |
| --- | --- |
| Scrolled fill (backdrop-filter supported) | 70% theme background plus a fine top surface highlight, `blur(16px) saturate(130%)` |
| Readable fallback (no backdrop-filter) | 94% theme-background panel, subtle border and minimal shadow |
| Shadow | `0 .4rem 1.2rem` at 5% text colour plus a 1 px inset surface highlight |
| Border | 55% border colour, only while revealed |
| Motion | 280 ms slide, 200 ms fade, no motion under `prefers-reduced-motion` |

The surface is lighter than the previous 90% panel, but the tint, blur and
inset highlight prioritize navigation contrast over a fixed opacity value.
The translucent layer stays on `.site-header::before`, preserving the mobile
dialog's viewport geometry.

## 3. Verification

Run in this worktree after the implementation:

| Check | Result |
| --- | --- |
| Focused header/surface unit tests | PASS, 61 tests |
| `npm test` | PASS, 41 files / **455 tests** |
| `npm run lint` | PASS, zero warnings/errors |
| `npm run typecheck` | PASS |
| `npm run build` | PASS, all localized routes retained |
| WebKitGTK computed-style/layout probe | PASS, 42 checks |

Focused coverage:

- `tests/unit/header-glass.test.ts` — hidden top state, reveal selectors,
  fallback fill, 70% glass, blur/saturation, motion, fixed layout, no-script
  recovery, centred navigation.
- `tests/unit/header-scroll-state.test.tsx` — 24/16 hysteresis, return to top,
  restored scroll, short-page recovery, resize re-evaluation, single attribute
  write, listener cleanup.
- `tests/unit/header.test.tsx` — existing locale, hydration, focus and mobile
  dialog contracts still pass.

### WebKitGTK probe (not Firefox visual acceptance)

A disposable probe loaded the production preview at `127.0.0.1:3214` under
Xvfb/WebKitGTK and read computed styles and bounding boxes. It froze transitions
for stable capture; it does not claim GPU blur quality or native Firefox pixel
acceptance.

- Top: `opacity: 0`, `pointer-events: none`, transparent background, no shadow,
  header top below the viewport, hit test reaches page content.
- 400 px: `data-scrolled`, opacity 1, pointer events restored, header at the
  viewport edge, `backdrop-filter: blur(16px) saturate(...)`, 70% tint, and no
  document-flow shift.
- Return to top: hidden again. Keyboard focus on the brand reveals the header;
  blur hides it.
- Direct `#contact` load leaves 112 px between the section and the viewport top.
- FA/RTL desktop navigation centre error under 2 px, no horizontal overflow;
  390 px mobile hides desktop navigation and reveals on scroll.

Screenshots are disposable evidence in `test-results/b1-visual-refinement/`
(untracked). They are software-rendered WebKit captures, not the owner's Firefox
acceptance.

## 4. Preview

The updated combined preview is served on `127.0.0.1:3214` from an isolated
worktree at the final review commit. The previous combined preview remains on
`127.0.0.1:3213`. Inquiry intake stays disabled (`INQUIRIES_ENABLED=false`) and
the listener binds to loopback only.

From the Fedora host:

```sh
ssh -L 3214:127.0.0.1:3214 worker1@<agent-lab-address>
```

## 5. Remaining manual acceptance

- Firefox desktop: at the top no header content, edge or shadow is visible; on
  scroll the full header appears smoothly; returning to the top removes it.
- Nav, brand, language switch, theme controls and CTA remain legible over busy
  hero content in light and dark themes.
- Tab from the skip link into the hidden header reveals it, with a visible focus
  ring; clicking outside/blurring hides it again.
- A short page keeps the header available; a page taller than the viewport but
  shorter than the threshold can still reach the navigation.
- Mobile drawer opens while scrolled, stays opaque, traps focus, closes with
  Escape and returns focus correctly.
- Reduced-motion mode hides/reveals without animation.
- FA/AR RTL centring and anchor landing remain correct.
