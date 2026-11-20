// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { HeaderScrollState, headerScrolledAttribute } from "../../src/components/layout/header-scroll-state";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let header: HTMLElement;
let root: Root | undefined;

function setScrollY(value: number) {
  Object.defineProperty(window, "scrollY", { value, configurable: true });
}
async function scroll() {
  await act(() => { window.dispatchEvent(new Event("scroll")); });
}
async function mount() {
  root = createRoot(host);
  await act(() => root?.render(<HeaderScrollState />));
}

beforeEach(() => {
  setScrollY(0);
  header = document.createElement("header");
  header.className = "site-header";
  host = document.createElement("div");
  document.body.append(header, host);
});
afterEach(async () => {
  if (root) await act(() => root?.unmount());
  root = undefined;
  host.remove();
  header.remove();
  setScrollY(0);
});

describe("header scroll state", () => {
  it("leaves the header transparent at the top of the page", async () => {
    await mount();
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(false);
  });

  it("applies the glass state once the page scrolls and clears it at zero", async () => {
    await mount();
    setScrollY(320);
    await scroll();
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(true);

    setScrollY(0);
    await scroll();
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(false);
  });

  it("starts scrolled after a reload that restores a non-zero position", async () => {
    setScrollY(480);
    await mount();
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(true);
  });

  it("re-syncs on pageshow so a bfcache restore is correct", async () => {
    await mount();
    setScrollY(240);
    await act(() => { window.dispatchEvent(new Event("pageshow")); });
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(true);
    setScrollY(0);
    await act(() => { window.dispatchEvent(new Event("pageshow")); });
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(false);
  });

  it("only writes the attribute when the state actually changes", async () => {
    await mount();
    let mutations = 0;
    const observer = new MutationObserver(() => { mutations += 1; });
    observer.observe(header, { attributes: true, attributeFilter: [headerScrolledAttribute] });
    setScrollY(100);
    await scroll();
    await scroll();
    await scroll();
    await act(async () => { await Promise.resolve(); });
    observer.disconnect();
    expect(mutations).toBe(1);
  });

  it("removes its listeners when the header unmounts", async () => {
    await mount();
    setScrollY(120);
    await scroll();
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(true);

    await act(() => root?.unmount());
    root = undefined;
    setScrollY(0);
    await scroll();
    await act(() => { window.dispatchEvent(new Event("pageshow")); });
    // Leaked listeners would have cleared the attribute on the surviving node.
    expect(header.hasAttribute(headerScrolledAttribute)).toBe(true);
  });

  it("is a no-op when no header is rendered", async () => {
    header.remove();
    await expect(mount()).resolves.toBeUndefined();
    setScrollY(200);
    await scroll();
    expect(document.querySelector(".site-header")).toBeNull();
  });
});
