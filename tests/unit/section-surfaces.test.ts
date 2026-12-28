import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const homepage = readFileSync("src/styles/homepage.css", "utf8");
const tokens = readFileSync("src/styles/tokens.css", "utf8");
const component = readFileSync("src/components/marketing/homepage.tsx", "utf8");

function block(selector: string, source = homepage): string {
  return new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}\\s*\\{([^}]*)\\}`, "u").exec(source)?.[1] ?? "";
}

/**
 * B1-ISSUE-04: the dotted neural backdrop is part of the visual identity but
 * must not sit uniformly behind dense reading surfaces. Open sections keep it;
 * text-heavy sections fade it behind a soft veil; the inquiry area is opaque.
 */
describe("selective dotted-background suppression", () => {
  it("keeps the backdrop visible in open and atmospheric sections", () => {
    expect(component).toContain('className="home-hero home-section" data-surface="open"');
    expect(block(".home-section[data-surface=\"open\"]")).toContain("background-color: transparent");
    // Portfolio (demos) and Process are rendered through the default open surface.
    expect(component).toMatch(/<HomeSection id="demos">/u);
    expect(component).toMatch(/<HomeSection id="process">/u);
  });

  it("fades the dots behind text-heavy sections instead of drawing a hard panel", () => {
    const veil = block(".home-section[data-surface=\"veil\"]");
    expect(veil).toContain("linear-gradient(180deg");
    expect(veil).toContain("transparent 0");
    expect(veil).toContain("var(--surface-veil) 16%");
    expect(veil).toContain("transparent 100%");
    expect(component).toMatch(/<HomeSection id="services" band surface="veil">/u);
    expect(component).toMatch(/<HomeSection id="why-us" band surface="veil">/u);
  });

  it("gives the inquiry area an opaque reading surface", () => {
    const solid = block(".home-section[data-surface=\"solid\"]");
    expect(solid).toContain("var(--color-background) 9%");
    expect(solid).toContain("var(--color-background) 91%");
    expect(solid).toContain("color-mix(in srgb, var(--color-background) 72%, transparent)");
    expect(component).toMatch(/<HomeSection id="contact" surface="solid">/u);
  });

  it("keeps cards and forms nearly opaque so dots do not show through copy", () => {
    const card = /@supports \(\(backdrop-filter: blur\(4px\)\)[\s\S]*?\.home-glass \{([^}]*)\}/u.exec(homepage)?.[1] ?? "";
    expect(card).toContain("var(--surface-card)");
    expect(card).toContain("blur(6px)");
    expect(card).not.toContain("28%");
    const form = /\.inquiry-form \{ background: ([^;]+); \}/u.exec(homepage)?.[1];
    expect(form).toBe("var(--surface-form)");
    expect(homepage).toContain("var(--color-surface) 98%, transparent");
  });

  it("defines theme-aware surface roles from semantic tokens", () => {
    expect(tokens).toContain("--surface-veil: color-mix(in srgb, var(--color-background) 92%, transparent);");
    expect(tokens).toContain("--surface-card: color-mix(in srgb, var(--color-surface) 94%, transparent);");
    expect(tokens).toContain("--surface-form: color-mix(in srgb, var(--color-surface) 96%, transparent);");
    const rules = block(".home-section[data-surface=\"veil\"]") + block(".home-section[data-surface=\"solid\"]") + block(".home-section[data-surface=\"open\"]");
    expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(/iu);
  });

  it("keeps the fixed dotted backdrop decorative and non-interactive", () => {
    expect(homepage).toContain(".technical-backdrop { position: fixed; inset: 0;");
    expect(homepage).toMatch(/\.technical-backdrop[^}]*pointer-events: none/u);
    expect(component).toContain("<TechnicalBackdrop />");
  });
});
