// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SectionRail, resolveActiveSection, type SectionRailLink } from "../../src/components/marketing/section-rail";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const links: SectionRailLink[] = [
  { id: "hero", label: "Home" },
  { id: "services", label: "Services" },
  { id: "demos", label: "Work" },
  { id: "why-us", label: "Why us" },
  { id: "process", label: "Process" },
  { id: "contact", label: "Contact" },
];

const defaultTops = [80, 880, 1680, 2480, 3280, 4080];
const defaultHeights = [800, 800, 800, 800, 800, 920];

class MockObserver {
  static instances: MockObserver[] = [];
  readonly observe = vi.fn();
  readonly unobserve = vi.fn();
  readonly disconnect = vi.fn();
  readonly takeRecords = () => [];
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: readonly number[] = [];
  constructor(readonly callback: IntersectionObserverCallback) {
    MockObserver.instances.push(this);
  }
  fire(): void {
    this.callback([], this as unknown as IntersectionObserver);
  }
}

function rect(top: number, height: number): DOMRect {
  return {
    top, bottom: top + height, left: 0, right: 0, width: 0, height, x: 0, y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

let host: HTMLDivElement;
let root: Root | undefined;
let scrollY: number;
let viewportHeight: number;
let scrollHeight: number;
let tops: number[];
let heights: number[];

function buildPage(): void {
  document.body.innerHTML = "";
  const header = document.createElement("header");
  header.className = "site-header";
  header.getBoundingClientRect = () => rect(0, 80);
  document.body.append(header);
  links.forEach((link, index) => {
    const section = document.createElement("section");
    section.id = link.id;
    section.getBoundingClientRect = () => rect(tops[index] - scrollY, heights[index]);
    document.body.append(section);
  });
  host = document.createElement("div");
  document.body.append(host);
}

async function mount(): Promise<void> {
  root = createRoot(host);
  await act(async () => root!.render(<SectionRail links={links} label="Sections" />));
}

async function scrollTo(value: number): Promise<void> {
  scrollY = value;
  await act(async () => { window.dispatchEvent(new Event("scroll")); });
}

function activeHrefs(): string[] {
  return [...host.querySelectorAll<HTMLAnchorElement>('a[aria-current="location"]')]
    .map((anchor) => anchor.getAttribute("href") ?? "");
}

beforeEach(() => {
  MockObserver.instances = [];
  tops = [...defaultTops];
  heights = [...defaultHeights];
  scrollY = 0;
  viewportHeight = 800;
  scrollHeight = 5000;
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });
  Object.defineProperty(window, "innerHeight", { configurable: true, get: () => viewportHeight });
  Object.defineProperty(document, "scrollingElement", { configurable: true, get: () => document.documentElement });
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, get: () => scrollHeight });
  Object.defineProperty(document, "fonts", { configurable: true, value: undefined });
  history.replaceState(null, "", window.location.pathname);
  vi.stubGlobal("IntersectionObserver", MockObserver as unknown as typeof IntersectionObserver);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  buildPage();
});

afterEach(async () => {
  if (root) {
    await act(async () => root!.unmount());
    root = undefined;
  }
  host.remove();
  history.replaceState(null, "", window.location.pathname);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("resolveActiveSection", () => {
  it("picks the last section whose top crossed the probe line", () => {
    expect(resolveActiveSection([{ top: 80 }, { top: 880 }], 233, null)).toBe(0);
    expect(resolveActiveSection([{ top: -620 }, { top: 180 }], 233, null)).toBe(1);
  });

  it("stays deterministic when several sections are visible", () => {
    const shortSections = [{ top: -200 }, { top: 120 }, { top: 300 }, { top: 520 }];
    expect(resolveActiveSection(shortSections, 233, null)).toBe(1);
    expect(resolveActiveSection(shortSections, 400, null)).toBe(2);
    expect(resolveActiveSection(shortSections, 700, null)).toBe(3);
  });

  it("holds the current section through a boundary band in both directions", () => {
    expect(resolveActiveSection([{ top: -400 }, { top: 246 }], 250, 0)).toBe(0);
    expect(resolveActiveSection([{ top: -400 }, { top: 240 }], 250, 0)).toBe(1);
    expect(resolveActiveSection([{ top: -400 }, { top: 256 }], 250, 1)).toBe(1);
    expect(resolveActiveSection([{ top: -400 }, { top: 260 }], 250, 1)).toBe(0);
  });

  it("returns the first section for an empty viewport", () => {
    expect(resolveActiveSection([], 233, null)).toBe(0);
  });
});

describe("SectionRail", () => {
  it("initializes exactly one active indicator and accessible names", async () => {
    await mount();
    expect(host.querySelector("nav")?.getAttribute("aria-label")).toBe("Sections");
    expect([...host.querySelectorAll("a")].map((anchor) => anchor.getAttribute("aria-label"))).toEqual(links.map((link) => link.label));
    expect(activeHrefs()).toEqual(["#hero"]);
    expect(host.querySelectorAll('a[aria-current="location"]')).toHaveLength(1);
    expect(host.querySelectorAll('a[aria-current="page"]')).toHaveLength(0);
  });

  it("moves the indicator down and back up with manual scrolling", async () => {
    await mount();
    await scrollTo(900);
    expect(activeHrefs()).toEqual(["#services"]);
    await scrollTo(1700);
    expect(activeHrefs()).toEqual(["#demos"]);
    await scrollTo(0);
    expect(activeHrefs()).toEqual(["#hero"]);
    expect(host.querySelectorAll('a[aria-current="location"]')).toHaveLength(1);
  });

  it("keeps every indicator a plain fragment link so native smooth scrolling is preserved", async () => {
    await mount();
    for (const [index, link] of links.entries()) {
      const anchor = host.querySelectorAll<HTMLAnchorElement>("a")[index];
      expect(anchor.getAttribute("href")).toBe(`#${link.id}`);
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
      anchor.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(false);
      scrollY = tops[index] - 120;
      await act(async () => { window.dispatchEvent(new Event("scroll")); });
      expect(activeHrefs()).toEqual([`#${link.id}`]);
    }
  });

  it("respects a direct hash before the first scroll and then follows scrolling", async () => {
    history.replaceState(null, "", "#demos");
    await mount();
    expect(activeHrefs()).toEqual(["#demos"]);
    await scrollTo(0);
    expect(activeHrefs()).toEqual(["#hero"]);
  });

  it("selects the last section at the bottom of the page", async () => {
    // A short final section starts below the probe line at maximum scroll;
    // only the bottom-of-page rule can make it active.
    tops[5] = 5600;
    heights[5] = 200;
    scrollHeight = 6000;
    scrollY = 5200;
    await mount();
    expect(activeHrefs()).toEqual(["#contact"]);
    await scrollTo(0);
    expect(activeHrefs()).toEqual(["#hero"]);
  });

  it("disconnects its observer and removes every listener on unmount", async () => {
    const remove = vi.spyOn(window, "removeEventListener");
    await mount();
    const observer = MockObserver.instances[0];
    expect(MockObserver.instances).toHaveLength(1);
    expect(observer.observe).toHaveBeenCalledTimes(links.length);
    // A queued observer notification after unmount must not touch React state.
    await act(async () => root!.unmount());
    root = undefined;
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
    for (const event of ["scroll", "resize", "hashchange", "pageshow", "load"]) {
      expect(remove).toHaveBeenCalledWith(event, expect.any(Function));
    }
    await act(async () => {
      observer.fire();
      window.dispatchEvent(new Event("scroll"));
    });
    expect(host.querySelectorAll("a")).toHaveLength(0);
  });

  it("keeps reduced-motion smooth scrolling gated in CSS", () => {
    const css = readFileSync("src/styles/homepage.css", "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*html \{ scroll-behavior: smooth; \}/);
    const reduced = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain(".section-rail a > span:first-child { transition: none; }");
  });
});
