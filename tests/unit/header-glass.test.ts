import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const headerCss = readFileSync("src/styles/header.css", "utf8");
const headerSource = readFileSync("src/components/layout/header.tsx", "utf8");
const homepageCss = readFileSync("src/styles/homepage.css", "utf8");
const baseHeader = /(^|\n)\.site-header\s*\{([^}]*)\}/u.exec(headerCss)?.[2] ?? "";
const scrolled = /\.site-header\[data-scrolled\]\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const glass = /\.site-header::before\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const scrolledGlass = /\.site-header\[data-scrolled\]::before\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const mobileDialog = /\.mobile-dialog\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const desktop = /@media \(min-width: 64rem\)\s*\{([\s\S]*?)\n\}/u.exec(headerCss)?.[1] ?? "";

function declaration(block: string, property: string): string | undefined {
  return new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, "u").exec(block)?.[1]?.trim();
}

/**
 * B1-ISSUE-03-R1 (owner revision, supersedes B1-ISSUE-03 hide-at-top): at
 * scrollY = 0 the complete header is visible with no box, fill, border, shadow
 * or glass. Scrolling transitions into the 85-90% Liquid Glass bar; controls
 * are never hidden and fixed positioning adds no layout spacing.
 */
describe("visible transparent top and scrolled Liquid Glass header", () => {
  it("keeps the complete header visible, fixed and boxless at the top", () => {
    expect(declaration(baseHeader, "position")).toBe("fixed");
    expect(declaration(baseHeader, "inset-block-start")).toBe("0");
    expect(declaration(baseHeader, "background")).toBe("transparent");
    expect(declaration(baseHeader, "border-block-end")).toBe("var(--border-width) solid transparent");
    expect(declaration(baseHeader, "box-shadow")).toBe("none");
    expect(declaration(baseHeader, "opacity")).toBe("1");
    expect(declaration(baseHeader, "pointer-events")).toBe("auto");
    expect(baseHeader).not.toContain("backdrop-filter");
    expect(baseHeader).not.toMatch(/inset-block-start:\s*calc\(-1/u);
  });

  it("never hides the header or its controls in any state selector", () => {
    expect(headerCss).not.toContain("data-nav-visible");
    expect(headerCss).not.toContain(":focus-within");
    expect(declaration(scrolled, "opacity")).toBeUndefined();
    expect(declaration(scrolled, "pointer-events")).toBeUndefined();
    expect(headerCss).not.toMatch(/\.site-header\[[^\]]+\][^{]*\{[^}]*opacity:\s*0/u);
    expect(headerCss).not.toMatch(/\.site-header[^{]*\{[^}]*pointer-events:\s*none/u);
  });

  it("keeps a readable near-opaque fallback without backdrop-filter when scrolled", () => {
    const alpha = /color-mix\(in srgb, var\(--color-background\) (\d+)%, transparent\)/u.exec(scrolled)?.[1];
    expect(alpha).toBeDefined();
    expect(Number(alpha)).toBeGreaterThanOrEqual(90);
    expect(Number(alpha)).toBeLessThan(100);
    expect(declaration(scrolled, "border-block-end-color")).toBeDefined();
    expect(declaration(scrolled, "box-shadow")).toBeDefined();
  });

  it("uses an 85-90% Liquid Glass surface for the scrolled state", () => {
    const alpha = /color-mix\(in srgb, var\(--color-background\) (\d+)%, transparent\)/u.exec(glass)?.[1];
    expect(alpha).toBeDefined();
    expect(Number(alpha)).toBeGreaterThanOrEqual(85);
    expect(Number(alpha)).toBeLessThanOrEqual(90);
    expect(Number(/blur\((\d+)px\)/u.exec(glass)?.[1])).toBeGreaterThanOrEqual(12);
    expect(glass).toContain("saturate(");
    expect(glass).toContain("linear-gradient(");
    expect(glass).toContain("-webkit-backdrop-filter:");
    expect(glass).toContain("backdrop-filter:");
    expect(declaration(glass, "opacity")).toBe("0");
    expect(declaration(scrolledGlass, "opacity")).toBe("1");
  });

  it("transitions the glass smoothly and turns motion off when requested", () => {
    const transition = declaration(baseHeader, "transition") ?? "";
    expect(transition).toMatch(/background-color\s+\.24s/u);
    expect(transition).toMatch(/border-color\s+\.24s/u);
    expect(transition).toMatch(/box-shadow\s+\.24s/u);
    expect(declaration(glass, "transition")).toMatch(/opacity\s+\.24s/u);
    expect(headerCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.site-header, \.site-header::before \{ transition: none; \}\s*\}/u);
  });

  it("does not add layout spacing around the fixed overlay", () => {
    expect(baseHeader).not.toContain("position: sticky");
    expect(headerCss).toMatch(/\.header-row\s*\{[^}]*min-block-size:\s*5rem/u);
    expect(declaration(mobileDialog, "background")).toBe("var(--color-surface)");
    expect(declaration(mobileDialog, "pointer-events")).toBe("auto");
  });

  it("keeps non-homepage first sections clear of the always-visible header without shifting the hero", () => {
    expect(homepageCss).toMatch(/\.about-page > \.home-section:first-child,\s*\.contact-page > \.home-section:first-child,\s*\.services-page > \.home-section:first-child,\s*\.work-page > \.home-section:first-child,\s*\.privacy-page > \.home-section:first-child,\s*\.not-found-page > \.home-section:first-child\s*\{\s*padding-block-start:\s*7rem;\s*\}/u);
    expect(homepageCss).not.toMatch(/\.homepage > \.home-section:first-child/u);
    expect(homepageCss).toMatch(/\.home-hero\s*\{[^}]*padding-block:\s*4rem/u);
  });

  it("keeps an opaque no-script fallback for the always-visible header", () => {
    expect(headerSource).toContain("<noscript>");
    expect(headerSource).toContain(".site-header{background:var(--color-background);border-block-end-color:var(--color-border);}");
  });
});

describe("centred desktop navigation", () => {
  it("uses equal flexible side tracks so the middle track is geometrically centred", () => {
    expect(desktop).toContain("grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);");
    expect(desktop).toMatch(/\.desktop-navigation \{ display: contents; \}/u);
    expect(desktop).toMatch(/\.header-brand \{[^}]*grid-column: 1/u);
    expect(desktop).toMatch(/\.desktop-navigation > \.primary-navigation \{[^}]*grid-column: 2[^}]*justify-self: center/u);
    expect(desktop).toMatch(/\.desktop-navigation > \.header-settings \{[^}]*grid-column: 3[^}]*justify-self: end/u);
  });

  it("lets the centred navigation wrap instead of overlapping at narrow desktop widths", () => {
    expect(desktop).toMatch(/\.desktop-navigation > \.primary-navigation \{[^}]*min-inline-size: 0/u);
    const links = /\.primary-links\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
    expect(declaration(links, "flex-wrap")).toBe("wrap");
  });

  it("keeps the brand and settings DOM order for RTL and LTR", () => {
    const brand = headerSource.indexOf('className="header-brand"');
    const navigation = headerSource.indexOf('className="desktop-navigation"');
    expect(brand).toBeGreaterThan(-1);
    expect(navigation).toBeGreaterThan(brand);
  });
});
