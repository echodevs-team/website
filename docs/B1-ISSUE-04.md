# B1-ISSUE-04 — Selective dotted-background suppression

Task: **B1-ISSUE-04 only** · Branch: `review/b1-visual-refinement` (based on
`review/b1-combined-ui` at `750229e`).

## 1. What the dotted background actually is

Inspection found no CSS dot-grid pattern. The visible dots come from the
reference neural-network artwork rendered by `TechnicalBackdrop`:

- a fixed, full-viewport layer (`position: fixed; z-index: -1`);
- an animated `<canvas>` when motion is appropriate, otherwise a frozen SVG;
- coral particles and proximity links, themed through the existing palette;
- `aria-hidden` and `pointer-events: none`.

Because the layer is fixed behind the whole homepage, every section previously
received the same dot density. The reference file has the same network artwork;
the implementation is not a new decorative system.

## 2. Section-by-section decision

| Section | Surface | Reason |
| --- | --- | --- |
| Hero `#hero` | **open** | Primary atmospheric area; the dots and orbit lines are part of the identity |
| Services `#services` | **veil** | Dense headings and three service cards; the soft gradient calms the pattern while keeping decorated edges |
| Concepts `#demos` | **open** | Visual demos benefit from an atmospheric surround; cards themselves stay nearly opaque |
| Why us `#why-us` | **veil** | Four text-heavy benefit cards plus a caption per card |
| Process `#process` | **open** | Open transition area between two veiled sections; cards keep copy readable |
| Contact `#contact` | **solid** | Form reading and validation task; the section is opaque behind the near-opaque form |
| Footer | unchanged opaque surface | Existing footer already suppresses the fixed layer |
| Section rail | unchanged | Small floating control, not a reading surface |
| Other pages | no backdrop | `TechnicalBackdrop` is mounted only on the homepage |

The open → veil → open → veil → open → solid sequence avoids a uniform wash and
keeps the dots visible at atmospheric transitions.

## 3. Surface system

Reusable tokens in `tokens.css` are derived from the existing semantic palette,
so light, dark and system-resolved themes share one definition:

```css
--surface-veil: color-mix(in srgb, var(--color-background) 92%, transparent);
--surface-card: color-mix(in srgb, var(--color-surface) 94%, transparent);
--surface-form: color-mix(in srgb, var(--color-surface) 96%, transparent);
```

- `.home-section[data-surface="open"]` leaves the background transparent.
- `.home-section[data-surface="veil"]` uses a vertical gradient: transparent at
  both edges, 62% background at 6%/94%, and the 92% veil from 16% to 84%. This
  creates a soft transition rather than a rectangular panel.
- `.home-section[data-surface="solid"]` is fully opaque through 9–91% with 72%
  background edges, so the inquiry area blends into its neighbours.
- `.home-glass` now uses `--surface-card` with a restrained `blur(6px)
  saturate(125%)` instead of the previous 28/35% transparent fill. Dense card
  copy no longer sits directly over particles.
- The inquiry form uses `--surface-form`; controls use 98% surface. The runtime
  preview frame uses the card surface as well.

No JavaScript, dependency or scroll observer was added for this effect. The
implementation is CSS custom properties, section modifiers and gradients only.
No new large backdrop filters were introduced; cards keep the existing small
blur, and the section surfaces are plain paints. All positioning uses logical
properties, so FA/AR RTL and EN LTR share the design.

`HomeSection` gained an optional `surface` prop (default `open`) and renders a
`data-surface` attribute. Only the homepage passes non-default values; other
pages keep their existing section treatment because the dotted layer is not
mounted there.

## 4. Verification

| Check | Result |
| --- | --- |
| `npm test` | PASS, 41 files / **455 tests** |
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| WebKitGTK computed-style probe | PASS, 42 checks |

Focused coverage in `tests/unit/section-surfaces.test.ts`:

- open sections remain transparent (hero, concepts, process);
- services and why-us use the soft veil gradient with transparent edges;
- the contact section uses the opaque gradient;
- cards/forms are nearly opaque;
- tokens are theme-aware and section rules contain no hard-coded colours;
- the decorative backdrop stays fixed and non-interactive.

`tests/unit/tokens.test.ts` and `homepage-fidelity.test.ts` were updated to model
the new nearly-opaque surfaces instead of the retired 28/35/60% fills.

### WebKitGTK probe

Computed styles at `127.0.0.1:3214` reported:

- hero/concepts/process `data-surface="open"` with no section background;
- services/why-us `data-surface="veil"` with a gradient;
- contact `data-surface="solid"` with a gradient;
- card background alpha `0.94`; form background alpha `0.96`;
- `.technical-backdrop` still `position: fixed`.

Software-rendered screenshots are in `test-results/b1-visual-refinement/`
(untracked). They are layout evidence, not native Firefox acceptance.

## 5. Preview

Updated combined preview: `http://127.0.0.1:3214/fa`, `/en`, `/ar` from an
isolated worktree. Previous combined preview stays on `127.0.0.1:3213`.
Inquiries and indexing remain disabled; loopback only.

From the Fedora host:

```sh
ssh -L 3214:127.0.0.1:3214 worker1@<agent-lab-address>
```

## 6. Remaining manual acceptance

- Firefox light/dark: dots are clearly present in hero, concepts and process,
  fade at veiled section edges, and do not show through service/benefit cards or
  the inquiry form.
- No hard horizontal band or "panel" impression at veil/solid boundaries.
- Cards keep the coral/charcoal glass character without looking fully flat.
- FA/AR RTL and EN LTR keep identical hierarchy and spacing at desktop, tablet
  and mobile widths.
- Form fields, labels, errors and focus rings remain readable over the solid
  contact surface.
- Footer and section rail look unchanged.
