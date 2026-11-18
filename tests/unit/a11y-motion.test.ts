import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A11Y-REDUCED-MOTION: decorative motion must be optional.
 *
 * The rule is static and conservative: a motion-bearing transition, animation
 * or smooth scroll may live in base CSS only when a `prefers-reduced-motion:
 * reduce` rule disables it for the same selector in the same file, and content
 * gated behind `no-preference` must have a `reduce` counterpart. Color-only and
 * shadow-only transitions are exempt because they do not move or fade content.
 */

type Context = "base" | "no-preference" | "reduce";

interface StyleRule {
  selectors: string[];
  declarations: Array<{ property: string; value: string }>;
  line: number;
  context: Context;
}

export interface MotionViolation {
  path: string;
  line: number;
  rule: string;
  detail: string;
}

const MOTION_VALUE = /transform|translate|scale|rotate|opacity|filter|clip-path|inset|top|left|right|bottom|width|height|margin|padding|background-position|\ball\b/iu;

function splitSelectors(prelude: string): string[] {
  return prelude.split(",").map((selector) => selector.replace(/\s+/gu, " ").trim()).filter(Boolean);
}

function stripComments(css: string): string {
  // Keep the line structure so reported line numbers stay meaningful.
  return css.replace(/\/\*[\s\S]*?\*\//gu, (comment) => comment.replace(/[^\n]/gu, ""));
}

function parseRules(css: string): StyleRule[] {
  const text = stripComments(css);
  const rules: StyleRule[] = [];
  const frames: Array<{ kind: "at"; context?: Context } | { kind: "rule"; selectors: string[]; line: number; context: Context }> = [];
  const contextOf = (): Context => {
    for (let index = frames.length - 1; index >= 0; index -= 1) {
      const frame = frames[index];
      if (frame.kind === "at" && frame.context) return frame.context;
    }
    return "base";
  };
  let prelude = "";
  let line = 1;
  for (const character of text) {
    if (character === "\n") line += 1;
    if (character === "{") {
      const head = prelude.trim().replace(/\s+/gu, " ");
      prelude = "";
      if (head.startsWith("@")) {
        const context: Context | undefined = head.includes("prefers-reduced-motion: no-preference")
          ? "no-preference"
          : head.includes("prefers-reduced-motion: reduce") ? "reduce" : undefined;
        frames.push({ kind: "at", context });
      } else {
        frames.push({ kind: "rule", selectors: splitSelectors(head), line, context: contextOf() });
      }
      continue;
    }
    if (character === "}") {
      const frame = frames.pop();
      if (frame?.kind === "rule") {
        const declarations = prelude.split(";").map((entry) => entry.trim()).filter(Boolean)
          .flatMap((entry) => {
            const separator = entry.indexOf(":");
            return separator === -1 ? [] : [{ property: entry.slice(0, separator).trim(), value: entry.slice(separator + 1).trim() }];
          });
        rules.push({ ...frame, declarations });
      }
      prelude = "";
      continue;
    }
    prelude += character;
  }
  return rules;
}

type MotionProperty = "transition" | "animation" | "scroll-behavior";

function motionDeclarations(rule: StyleRule): Array<{ property: MotionProperty; value: string }> {
  const motion: Array<{ property: MotionProperty; value: string }> = [];
  for (const { property, value } of rule.declarations) {
    if (value === "none" || value === "auto" || value === "initial" || value === "inherit") continue;
    if (property === "scroll-behavior" || property === "animation") motion.push({ property, value });
    else if (property === "transition" && MOTION_VALUE.test(value)) motion.push({ property, value });
  }
  return motion;
}

/** Static evaluation of one stylesheet's reduced-motion contract. */
export function evaluateMotionCss(path: string, css: string): MotionViolation[] {
  const violations: MotionViolation[] = [];
  const rules = parseRules(css);
  const reduced = new Map<string, Set<string>>();
  for (const rule of rules.filter((entry) => entry.context === "reduce")) {
    for (const { property, value } of rule.declarations) {
      if ((property === "transition" || property === "animation") && value === "none") {
        const set = reduced.get(property) ?? new Set<string>();
        rule.selectors.forEach((selector) => set.add(selector));
        reduced.set(property, set);
      }
    }
  }
  const reduceSelectors = new Set(rules.filter((entry) => entry.context === "reduce").flatMap((entry) => entry.selectors));

  for (const rule of rules) {
    if (rule.context === "reduce") continue;
    for (const { property } of motionDeclarations(rule)) {
      if (property === "scroll-behavior") {
        if (rule.context === "base") {
          violations.push({ path, line: rule.line, rule: "MOTION-SMOOTH-SCROLL", detail: "smooth scrolling must be gated behind prefers-reduced-motion: no-preference" });
        }
        continue;
      }
      const covered = rule.context === "no-preference" ? reduceSelectors : reduced.get(property) ?? new Set<string>();
      for (const selector of rule.selectors) {
        if (covered.has(selector)) continue;
        violations.push({
          path,
          line: rule.line,
          rule: rule.context === "no-preference" ? "MOTION-NO-REDUCE-BLOCK" : "MOTION-REDUCE-OVERRIDE",
          detail: rule.context === "no-preference"
            ? `${selector} is gated on no-preference without a reduce counterpart`
            : `${selector} animates ${property} without a reduce override`,
        });
      }
    }
  }
  return violations;
}

const stylesheets = readdirSync("src/styles").filter((file) => file.endsWith(".css"));

describe("reduced-motion contract in stylesheets", () => {
  it.each(stylesheets)("keeps %s optional-motion only", (file) => {
    expect(evaluateMotionCss(`src/styles/${file}`, readFileSync(join("src/styles", file), "utf8"))).toEqual([]);
  });

  it("keeps the animated backdrop opt-in and its static fallback visible", () => {
    const homepage = readFileSync("src/styles/homepage.css", "utf8");
    expect(homepage).toMatch(/\[data-backdrop="static"\] > canvas \{ visibility: hidden; \}/u);
    expect(homepage).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.technical-backdrop > canvas \{ transition: none; \}/u);
  });
});

describe("reduced-motion contract in client components", () => {
  const backdrop = readFileSync("src/components/marketing/technical-backdrop.tsx", "utf8");

  it("checks the media query before starting the canvas animation", () => {
    expect(backdrop).toContain('matchMedia("(prefers-reduced-motion: reduce)")');
    expect(backdrop).toMatch(/const animate = !reducedMotion\.matches/u);
    expect(backdrop).toMatch(/if \(animate && !controller\)/u);
  });

  it("reacts to a runtime preference change and stops the animation", () => {
    expect(backdrop).toMatch(/reducedMotion\.addEventListener\("change", update\)/u);
    expect(backdrop).toMatch(/controller\.destroy\(\)/u);
    expect(backdrop).toMatch(/setMode\("static"\)/u);
  });

  it("server-renders a static, non-interactive fallback", () => {
    expect(backdrop).toMatch(/className="technical-backdrop" data-backdrop=\{mode\} aria-hidden="true"/u);
    expect(backdrop).toMatch(/<svg viewBox=/u);
    expect(backdrop).toMatch(/<canvas ref=\{canvasRef\} className="technical-canvas" aria-hidden="true" \/>/u);
  });
});

describe("motion rule fixtures", () => {
  const base = (body: string, extra = "") => `.card { transition: opacity .3s; }\n${body}${extra}`;

  it("flags an unguarded motion transition", () => {
    expect(evaluateMotionCss("fixture.css", base("")).map(({ rule }) => rule)).toEqual(["MOTION-REDUCE-OVERRIDE"]);
  });

  it("accepts a matching reduce override", () => {
    const css = base("@media (prefers-reduced-motion: reduce) { .card { transition: none; } }");
    expect(evaluateMotionCss("fixture.css", css)).toEqual([]);
  });

  it("accepts color-only transitions without an override", () => {
    expect(evaluateMotionCss("fixture.css", ".link { transition: color .2s ease; }")).toEqual([]);
  });

  it("flags smooth scrolling outside no-preference", () => {
    expect(evaluateMotionCss("fixture.css", "html { scroll-behavior: smooth; }").map(({ rule }) => rule)).toEqual(["MOTION-SMOOTH-SCROLL"]);
  });

  it("accepts gated smooth scrolling", () => {
    expect(evaluateMotionCss("fixture.css", "@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }")).toEqual([]);
  });

  it("flags a no-preference animation without a reduce block", () => {
    const css = "@media (prefers-reduced-motion: no-preference) { .spinner { animation: spin 1s linear infinite; } }";
    expect(evaluateMotionCss("fixture.css", css).map(({ rule }) => rule)).toEqual(["MOTION-NO-REDUCE-BLOCK"]);
  });

  it("flags a reduce-block animation that names a different selector", () => {
    const css = "@media (prefers-reduced-motion: no-preference) { .spinner { animation: spin 1s linear infinite; } }\n@media (prefers-reduced-motion: reduce) { .other { animation: none; } }";
    expect(evaluateMotionCss("fixture.css", css).map(({ rule }) => rule)).toEqual(["MOTION-NO-REDUCE-BLOCK"]);
  });

  it("detects a regression in the shipped stylesheet, so the real files are not parsed vacuously", () => {
    const homepage = readFileSync("src/styles/homepage.css", "utf8");
    expect(evaluateMotionCss("homepage.css", homepage)).toEqual([]);
    const mutated = homepage.replace(/@media \(prefers-reduced-motion: reduce\) \{\s*\.technical-backdrop > canvas \{ transition: none; \}\s*\}/u, "");
    expect(mutated).not.toBe(homepage);
    expect(evaluateMotionCss("homepage.css", mutated)).toContainEqual(expect.objectContaining({ rule: "MOTION-REDUCE-OVERRIDE", path: "homepage.css" }));
  });
});
