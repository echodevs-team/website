import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const headerCss = readFileSync("src/styles/header.css", "utf8");
const baseHeader = /(^|\n)\.site-header\s*\{([^}]*)\}/u.exec(headerCss)?.[2] ?? "";
const scrolledFallback = /\.site-header\[data-scrolled\]\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const glass = /\.site-header::before\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const scrolledGlass = /\.site-header\[data-scrolled\]::before\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const mobileDialog = /\.mobile-dialog\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const desktop = /@media \(min-width: 64rem\)\s*\{([\s\S]*?)\n\}/u.exec(headerCss)?.[1] ?? "";

function declaration(block: string, property: string): string | undefined {
  return new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, "u").exec(block)?.[1]?.trim();
}

/**
 * B1-ISSUE-02: the header is transparent at the top of the page and turns into
 * a readable glass panel once the document scrolls. The VF01 legibility floor
 * still applies to the scrolled state; only the permanent top-state panel is
 * intentionally removed.
 */
describe("adaptive glass header", () => {
  it("renders a fully transparent top state with no panel, blur or visible edge", () => {
    expect(declaration(baseHeader, "background")).toBe("transparent");
    expect(baseHeader).not.toContain("backdrop-filter");
    expect(declaration(baseHeader, "border-block-end")).toBe("var(--border-width) solid transparent");
    expect(declaration(baseHeader, "box-shadow")).toBeUndefined();
    expect(headerCss).toContain("position: sticky");
  });

  it("keeps a readable near-opaque fallback when backdrop-filter is unavailable", () => {
    const alpha = /color-mix\(in srgb, var\(--color-background\) (\d+)%, transparent\)/u.exec(scrolledFallback)?.[1];
    expect(alpha).toBeDefined();
    expect(Number(alpha)).toBeGreaterThanOrEqual(94);
    expect(Number(alpha)).toBeLessThan(100);
    expect(declaration(scrolledFallback, "border-block-end-color")).toBeDefined();
    expect(declaration(scrolledFallback, "box-shadow")).toBeDefined();
  });

  it("uses a restrained glass fill while preserving the VF01 readability floor", () => {
    const alpha = /color-mix\(in srgb, var\(--color-background\) (\d+)%, transparent\)/u.exec(glass)?.[1];
    expect(alpha).toBeDefined();
    expect(Number(alpha)).toBeGreaterThanOrEqual(90);
    expect(Number(alpha)).toBeLessThan(100);
    expect(Number(/blur\((\d+)px\)/u.exec(glass)?.[1])).toBeGreaterThanOrEqual(16);
    expect(glass).toContain("saturate(");
    expect(glass).toContain("-webkit-backdrop-filter:");
    expect(glass).toContain("backdrop-filter:");
    expect(declaration(glass, "opacity")).toBe("0");
    expect(declaration(scrolledGlass, "opacity")).toBe("1");
  });

  it("transitions only for a short window and turns the motion off when requested", () => {
    const transition = declaration(glass, "transition") ?? "";
    expect(transition).toMatch(/(?:^|\s)(?:\.)?2s\b/u);
    expect(headerCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.site-header, \.site-header::before \{ transition: none; \}\s*\}/u);
  });

  it("keeps the mobile drawer opaque and the header height stable", () => {
    expect(declaration(mobileDialog, "background")).toBe("var(--color-surface)");
    expect(headerCss).toMatch(/\.header-row\s*\{[^}]*min-block-size:\s*5rem/u);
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
    const header = readFileSync("src/components/layout/header.tsx", "utf8");
    const brand = header.indexOf('className="header-brand"');
    const navigation = header.indexOf('className="desktop-navigation"');
    expect(brand).toBeGreaterThan(-1);
    expect(navigation).toBeGreaterThan(brand);
  });
});
