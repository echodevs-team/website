import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const headerCss = readFileSync("src/styles/header.css", "utf8");
const headerSource = readFileSync("src/components/layout/header.tsx", "utf8");
const baseHeader = /(^|\n)\.site-header\s*\{([^}]*)\}/u.exec(headerCss)?.[2] ?? "";
const reveal = /\.site-header:focus-within,\s*\.site-header\[data-scrolled\],\s*\.site-header\[data-nav-visible\]\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const glass = /\.site-header::before\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const revealedGlass = /\.site-header:focus-within::before,\s*\.site-header\[data-scrolled\]::before,\s*\.site-header\[data-nav-visible\]::before\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const mobileDialog = /\.mobile-dialog\s*\{([^}]*)\}/u.exec(headerCss)?.[1] ?? "";
const desktop = /@media \(min-width: 64rem\)\s*\{([\s\S]*?)\n\}/u.exec(headerCss)?.[1] ?? "";

function declaration(block: string, property: string): string | undefined {
  return new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, "u").exec(block)?.[1]?.trim();
}

/**
 * B1-ISSUE-03: at the top of a scrollable page the entire header is hidden
 * (content, brand, controls, panel, border and shadow). Scrolling past a small
 * threshold reveals a lighter glass panel; focus-within and short-page
 * recovery keep the navigation reachable.
 */
describe("hidden and revealing header", () => {
  it("renders no visible header at the top of the document", () => {
    expect(declaration(baseHeader, "position")).toBe("fixed");
    expect(declaration(baseHeader, "inset-block-start")).toMatch(/calc\(-1 \* var\(--header-hide-offset\)\)/u);
    expect(declaration(baseHeader, "background")).toBe("transparent");
    expect(declaration(baseHeader, "border-block-end")).toBe("var(--border-width) solid transparent");
    expect(declaration(baseHeader, "box-shadow")).toBe("none");
    expect(declaration(baseHeader, "opacity")).toBe("0");
    expect(declaration(baseHeader, "pointer-events")).toBe("none");
    expect(baseHeader).not.toContain("backdrop-filter");
  });

  it("reveals the full header on scroll, focus, or short-page recovery", () => {
    expect(declaration(reveal, "inset-block-start")).toBe("0");
    expect(declaration(reveal, "opacity")).toBe("1");
    expect(declaration(reveal, "pointer-events")).toBe("auto");
    expect(headerCss).toContain(".site-header:focus-within,");
    expect(headerCss).toContain(".site-header[data-nav-visible] {");
  });

  it("keeps a readable near-opaque fallback without backdrop-filter", () => {
    const alpha = /color-mix\(in srgb, var\(--color-background\) (\d+)%, transparent\)/u.exec(reveal)?.[1];
    expect(alpha).toBeDefined();
    expect(Number(alpha)).toBeGreaterThanOrEqual(90);
    expect(Number(alpha)).toBeLessThan(100);
    expect(declaration(reveal, "border-block-end-color")).toBeDefined();
    expect(declaration(reveal, "box-shadow")).toBeDefined();
  });

  it("uses a lighter restrained glass surface for the scrolled state", () => {
    const alpha = /color-mix\(in srgb, var\(--color-background\) (\d+)%, transparent\)/u.exec(glass)?.[1];
    expect(alpha).toBeDefined();
    expect(Number(alpha)).toBeGreaterThanOrEqual(64);
    expect(Number(alpha)).toBeLessThanOrEqual(74);
    expect(Number(/blur\((\d+)px\)/u.exec(glass)?.[1])).toBeGreaterThanOrEqual(12);
    expect(glass).toContain("saturate(");
    expect(glass).toContain("linear-gradient(");
    expect(glass).toContain("-webkit-backdrop-filter:");
    expect(glass).toContain("backdrop-filter:");
    expect(declaration(glass, "opacity")).toBe("0");
    expect(declaration(revealedGlass, "opacity")).toBe("1");
  });

  it("transitions the reveal and turns the motion off when requested", () => {
    const transition = declaration(baseHeader, "transition") ?? "";
    expect(transition).toMatch(/(?:^|\s)(?:\.)?28s\b/u);
    expect(transition).toMatch(/(?:^|\s)(?:\.)?2s\b/u);
    expect(headerCss).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.site-header, \.site-header::before \{ transition: none; \}\s*\}/u);
  });

  it("does not depend on the hidden header for layout", () => {
    expect(baseHeader).not.toContain("position: sticky");
    expect(headerCss).toMatch(/\.header-row\s*\{[^}]*min-block-size:\s*5rem/u);
    expect(declaration(mobileDialog, "background")).toBe("var(--color-surface)");
    expect(declaration(mobileDialog, "pointer-events")).toBe("auto");
  });

  it("keeps a visible no-script fallback", () => {
    expect(headerSource).toContain("<noscript>");
    expect(headerSource).toContain(".site-header{inset-block-start:0;opacity:1;pointer-events:auto;");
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
