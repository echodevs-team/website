// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Header } from "../../src/components/layout/header";
import { WorkDetailPage } from "../../src/components/marketing/work-detail-page";
import { WorkPage } from "../../src/components/marketing/work-page";
import { workDetailContent } from "../../src/content/work-details";
import { workContent } from "../../src/content/work";
import { locales } from "../../src/i18n/config";
import type { PublishedPortfolioItem } from "../../src/lib/content/types";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  expect(typeof value).toBe("string");
  expect(String(value).trim()).not.toBe("");
  return typeof value;
}

const graphdesk: PublishedPortfolioItem = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "graphdesk",
  kind: "internal",
  title: "GraphDesk",
  summary: "Internal product under active development.",
  description: "GraphDesk is an internal product under active development.\nNo results are claimed.",
  links: [
    { label: "Verified project page", url: "https://example.com/graphdesk" },
    { label: "Duplicate", url: "https://example.com/graphdesk" },
    { label: "Insecure link", url: "http://example.com/insecure" },
    { label: "Script link", url: "javascript:alert(1)" },
    { label: "", url: "https://docs.example.com/" },
  ],
  images: [{
    id: "20000000-0000-4000-8000-000000000001",
    width: 1200,
    height: 800,
    alt: "GraphDesk interface preview",
  }],
};

describe("ECHO-403 published work details", () => {
  it("has complete locale parity and shared labels only", () => {
    for (const locale of locales) expect(shape(workDetailContent[locale])).toEqual(shape(workDetailContent.en));
    const source = readFileSync("src/content/work-details.ts", "utf8");
    expect(source).not.toMatch(/graphdesk|analytics|chat|booking/i);
  });

  it("renders only published records from the dynamic route contract", () => {
    const route = readFileSync("src/app/[locale]/(marketing)/work/[slug]/page.tsx", "utf8");
    expect(route).toContain("export const dynamic = \"force-dynamic\"");
    expect(route).toContain("export const dynamicParams = true");
    expect(route).toContain("getPublishedPortfolioItem(locale, slug)");
    expect(route).toContain("if (!item) notFound()");
    expect(route).toContain("if (!item) return { robots: PREVIEW_ROBOTS }");
    expect(route).not.toContain("workSlugs");
    expect(route).not.toContain("getWorkDetail");
    expect(route).not.toMatch(/headers\(\)|x-forwarded-host|request\.headers/);
  });

  it("keeps logical, mobile-first detail styles without removed concept visuals", () => {
    const css = readFileSync("src/styles/work.css", "utf8");
    expect(css).toContain(".work-detail-gallery");
    expect(css).toContain(".work-detail-description");
    expect(css).toContain(".work-detail-links");
    expect(css).not.toMatch(/concept|work-workflow/);
    expect(css).not.toMatch(/[;{]\s*(width|left|right):/);
  });

  it.each(locales)("renders published internal record, images, safe links and shell in %s", (locale) => {
    const t = workDetailContent[locale];
    const index = document.createElement("div");
    index.innerHTML = renderToStaticMarkup(<WorkPage locale={locale} items={[graphdesk]} />);
    expect(index.innerHTML).toContain(`href="/${locale}/work/graphdesk"`);
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<><Header locale={locale} path="/work/graphdesk" /><WorkDetailPage locale={locale} item={graphdesk} /></>);
    expect(host.querySelectorAll("h1")).toHaveLength(1);
    expect(host.querySelector("h1")?.textContent).toBe(graphdesk.title);
    expect(host.querySelector("main")?.getAttribute("tabindex")).toBe("-1");
    expect(host.querySelector("main")?.getAttribute("data-work-kind")).toBe("internal");
    expect(host.querySelector(".home-badge")?.textContent).toBe(workContent[locale].groups.internal.badge);
    for (const copy of [
      t.notices, graphdesk.summary, graphdesk.description, t.overviewHeading, t.imagesHeading,
      t.linksHeading, t.linksNote, t.nextHeading, t.cta, t.back,
    ]) expect(host.textContent).toContain(copy);
    for (const id of ["work-detail-title", "overview-title", "work-detail-overview", "media-title", "work-detail-media", "links-title", "work-detail-links", "next-title", "work-detail-next"]) {
      expect(host.querySelector(`#${id}`), id).not.toBeNull();
    }
    expect(host.querySelector(".work-detail-description p")?.textContent).toBe(graphdesk.description);
    const image = host.querySelector("img")!;
    expect(image.getAttribute("src")).toBe(`/media/${graphdesk.images[0].id}`);
    expect(image.getAttribute("alt")).toBe(graphdesk.images[0].alt);
    expect(image.getAttribute("width")).toBe("1200");
    expect(image.getAttribute("height")).toBe("800");
    expect(image.getAttribute("loading")).toBe("lazy");
    const external = [...host.querySelectorAll(".work-detail-links a")];
    expect(external.map((link) => link.getAttribute("href"))).toEqual([
      "https://example.com/graphdesk", "https://docs.example.com/",
    ]);
    expect(external[0].textContent).toContain("Verified project page");
    expect(external[1].textContent).toContain("docs.example.com");
    for (const link of external) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
    expect(host.innerHTML).not.toMatch(/http:\/\/example\.com|javascript:alert|Duplicate/);
    expect(host.querySelector("header .theme-control")).not.toBeNull();
    expect(host.querySelector("footer")).not.toBeNull();
    expect(host.querySelector("form, iframe, canvas")).toBeNull();
    const ids = [...host.querySelectorAll("[id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const node of host.querySelectorAll("[aria-labelledby]")) expect(host.querySelector(`[id="${node.getAttribute("aria-labelledby")}"]`)).not.toBeNull();
    for (const target of locales) {
      expect(host.querySelector(`a[hreflang="${target}"]`)?.getAttribute("href")).toBe(`/${target}/work/graphdesk`);
      expect(host.querySelector("noscript")?.innerHTML).toContain(`href="/${target}/work/graphdesk"`);
    }
    expect(host.querySelectorAll(`.primary-links a[href="/${locale}/work"][aria-current="page"]`)).toHaveLength(2);
    for (const link of host.querySelectorAll("a")) {
      const href = link.getAttribute("href")!;
      expect(href).toMatch(/^(#|\/(fa|en|ar)(\/(about|contact|privacy|services|work)(\/[a-z0-9-]+)?($|#)|#|$)|https:\/\/)/);
    }
    expect(host.innerHTML).not.toMatch(/mailto:|HIPAA|TOKENS:|RPS:/);
  });

  it.each(locales)("labels a published client record and omits optional sections when empty in %s", (locale) => {
    const item: PublishedPortfolioItem = {
      ...graphdesk, id: "10000000-0000-4000-8000-000000000001", slug: "client-sample",
      kind: "client", title: "Client sample", summary: "Published client summary.",
      description: "Published client description.", links: [], images: [],
    };
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<WorkDetailPage locale={locale} item={item} />);
    expect(host.querySelector("main")?.getAttribute("data-work-kind")).toBe("client");
    expect(host.querySelector(".home-badge")?.textContent).toBe(workContent[locale].groups.client.badge);
    expect(host.querySelector("#work-detail-media")).toBeNull();
    expect(host.querySelector("#work-detail-links")).toBeNull();
    expect(host.querySelectorAll("img")).toHaveLength(0);
    expect(host.querySelector(`a[href="/${locale}/work"]`)).not.toBeNull();
    expect(host.querySelector(`a[href="/${locale}#contact"]`)).not.toBeNull();
  });
});
