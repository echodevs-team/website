// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Header } from "../../src/components/layout/header";
import { WorkPage } from "../../src/components/marketing/work-page";
import { Homepage } from "../../src/components/marketing/homepage";
import { workContent, workDisplayOrder, workKindBadge, workKinds } from "../../src/content/work";
import { serviceIds } from "../../src/content/home";
import { locales } from "../../src/i18n/config";
import type { PublishedPortfolioItem } from "../../src/lib/content/types";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  expect(typeof value).toBe("string");
  expect(String(value).trim().length).toBeGreaterThan(0);
  return typeof value;
}

const graphdesk: PublishedPortfolioItem = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "graphdesk",
  kind: "internal",
  title: "GraphDesk",
  summary: "Internal product under active development.",
  description: "GraphDesk is an internal product under active development.",
  links: [],
  images: [],
};

const clientWork: PublishedPortfolioItem = {
  id: "10000000-0000-4000-8000-000000000001",
  slug: "sample-client",
  kind: "client",
  title: "Sample client project",
  summary: "Published client project description.",
  description: "Published client project description.",
  links: [],
  images: [],
};

describe("ECHO-402 grouped work list", () => {
  it("has complete localized copy parity and localized labels", () => {
    for (const locale of locales) {
      expect(shape(workContent[locale])).toEqual(shape(workContent.en));
      for (const kind of workKinds) expect(workKindBadge(locale, kind)).toBe(workContent[locale].groups[kind].badge);
    }
  });

  it.each(locales)("shows honest empty groups without database entries in %s", (locale) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<><Header locale={locale} path="/work" /><WorkPage locale={locale} /></>);
    const t = workContent[locale];
    expect(host.querySelectorAll("main")).toHaveLength(1);
    expect(host.querySelectorAll("h1")).toHaveLength(1);
    expect(host.querySelector("h1")?.textContent).toBe(t.title);
    expect(host.querySelectorAll("[data-work-kind]")).toHaveLength(0);
    expect([...host.querySelectorAll("main > section[id]")].map((section) => section.id)).toEqual(["internal", "client"]);
    for (const kind of workKinds) {
      const section = host.querySelector(`#${kind}`)!;
      expect(section.querySelector("h2")?.textContent).toBe(t.groups[kind].title);
      expect(section.textContent).toContain(t.groups[kind].description);
      expect(section.querySelectorAll("article")).toHaveLength(0);
      expect(section.className).toContain("work-empty");
    }
    expect(host.querySelectorAll('a[href*="/work/"]')).toHaveLength(0);
    expect(host.querySelectorAll(".eyebrow")).toHaveLength(0);
    expect(host.querySelector("form, iframe, canvas")).toBeNull();
    expect(host.innerHTML).not.toMatch(/mailto:|https:\/\/|HIPAA|TOKENS:|RPS:|concept-/);
    for (const target of locales) expect(host.querySelector(`a[hreflang="${target}"]`)?.getAttribute("href")).toBe(`/${target}/work`);
    expect(host.querySelectorAll(`.primary-links a[href="/${locale}/work"][aria-current="page"]`)).toHaveLength(2);
    expect(host.querySelector("noscript")?.innerHTML).toContain(`href="/${locale}/work"`);
    expect(host.querySelector(`footer a[href="/${locale}/work"]`)).not.toBeNull();
  });

  it.each(locales)("renders published internal and client records with clear labels in %s", (locale) => {
    const t = workContent[locale];
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<><Header locale={locale} path="/work" /><WorkPage locale={locale} items={[graphdesk, clientWork]} /></>);
    const home = document.createElement("div");
    home.innerHTML = renderToStaticMarkup(<Homepage locale={locale} />);
    expect([...host.querySelectorAll("[data-work-kind]")].map((node) => node.getAttribute("data-work-kind"))).toEqual(["internal", "client"]);
    for (const item of [graphdesk, clientWork]) {
      const article = host.querySelector(`#work-${item.id}`)!.closest("article")!;
      expect(article.getAttribute("data-work-kind")).toBe(item.kind);
      expect(article.querySelector(".home-badge")?.textContent).toBe(t.groups[item.kind].badge);
      expect(article.querySelector("h3")?.textContent).toBe(item.title);
      expect(article.textContent).toContain(item.summary);
      const detailLink = article.querySelector(`a[href="/${locale}/work/${item.slug}"]`)!;
      expect(detailLink.getAttribute("aria-label")).toContain(item.title);
      expect(detailLink.textContent).toContain(workContent[locale].details);
      const contactLink = article.querySelector(`a[href="/${locale}#contact"]`)!;
      expect(contactLink.getAttribute("aria-label")).toContain(item.title);
    }
    const ids = [...host.querySelectorAll("[id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const node of host.querySelectorAll("[aria-labelledby]")) expect(host.querySelector(`[id="${node.getAttribute("aria-labelledby")}"]`)).not.toBeNull();
    for (const link of host.querySelectorAll("a")) {
      const href = link.getAttribute("href")!;
      expect(href).toMatch(/^(#|\/(fa|en|ar)(\/(about|contact|privacy|services|work)(\/[a-z0-9-]+)?($|#)|#|$))/);
      if (href.startsWith("#")) expect(host.querySelector(`[id="${href.slice(1)}"]`)).not.toBeNull();
      else if (href.includes("#")) {
        const [pathname, id] = href.split("#");
        if (pathname.includes("/services")) expect(serviceIds).toContain(id);
        else expect(home.querySelector(`[id="${id}"]`)).not.toBeNull();
      }
    }
  });

  it("leads with internal products and keeps every supported category", () => {
    expect(workDisplayOrder).toEqual(["internal", "client"]);
    expect([...workDisplayOrder].sort()).toEqual([...workKinds].sort());
    const css = readFileSync("src/styles/work.css", "utf8");
    expect(css).toContain(".work-empty");
    expect(readFileSync("src/components/marketing/work-page.tsx", "utf8")).toContain("work-empty");
  });

  it("reuses mobile-first cards without client filtering or dependencies", () => {
    const css = readFileSync("src/styles/work.css", "utf8");
    expect(css).toContain("min-inline-size: 0");
    expect(css).toContain("flex-wrap: wrap");
    expect(css).not.toMatch(/[;{]\s*(width|left|right):/);
    expect(readFileSync("src/components/marketing/work-page.tsx", "utf8")).not.toContain('"use client"');
    expect(readFileSync("src/components/marketing/work-page.tsx", "utf8")).not.toMatch(/concept|getWorkItems/);
  });
});
