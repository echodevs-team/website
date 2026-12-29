// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Homepage } from "../../src/components/marketing/homepage";
import { Header } from "../../src/components/layout/header";
import { homeContent, serviceIds } from "../../src/content/home";
import { inquiryCopy } from "../../src/content/inquiry";
import { locales } from "../../src/i18n/config";
import type { PublishedContactChannel, PublishedPortfolioItem } from "../../src/lib/content/types";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  return typeof value;
}

const samplePortfolio: PublishedPortfolioItem = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "graphdesk",
  kind: "internal",
  title: "GraphDesk",
  summary: "Internal product under active development.",
  description: "GraphDesk is an internal product under active development.",
  links: [],
  images: [],
};

const sampleContacts: PublishedContactChannel[] = [{
  id: "00000000-0000-4000-8000-000000000002",
  kind: "email",
  value: "team@example.invalid",
  label: "Email",
}];

describe("faithful homepage structure and safety", () => {
  it.each(locales)("renders the complete localized homepage in %s", (locale) => {
    const t = homeContent[locale];
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<><Header locale={locale} /><Homepage locale={locale} /></>);
    expect([...host.querySelectorAll("main > section")].map((s) => s.id)).toEqual(["hero", "services", "demos", "why-us", "process", "contact"]);
    expect(host.querySelectorAll("h1")).toHaveLength(1);
    expect(host.querySelector("h1")?.textContent).toBe(t.title);
    for (const section of host.querySelectorAll("section")) {
      const heading = host.querySelector(`[id="${section.getAttribute("aria-labelledby")}"]`);
      expect(heading?.textContent).toBeTruthy();
    }
    expect(host.querySelectorAll(".capability")).toHaveLength(4);
    expect(host.querySelectorAll(".service-card")).toHaveLength(3);
    expect(host.querySelectorAll(".service-areas li")).toHaveLength(12);
    for (const id of serviceIds) expect(host.querySelector(`#service-${id} summary`)?.textContent).toBe(t.details);
    // No database content is available by default: honest empty states only.
    expect(host.querySelectorAll("[data-work-kind]")).toHaveLength(0);
    expect(host.querySelector(".portfolio-empty h3")?.textContent).toBe(t.portfolioEmpty.title);
    expect(host.querySelector(".portfolio-empty p")?.textContent).toBe(t.portfolioEmpty.description);
    expect(host.querySelector(".contacts-pending")?.textContent).toBe(t.contactsEmpty);
    expect(host.querySelectorAll(".eyebrow-dot")).toHaveLength(2);
    expect(host.querySelectorAll(".benefit-card")).toHaveLength(4);
    expect(host.querySelectorAll(".process-grid > li")).toHaveLength(6);
    for (const item of [...t.services, ...t.benefits, ...t.steps]) expect(host.textContent).toContain(item.title);
    const ids = [...host.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of host.querySelectorAll<HTMLAnchorElement>("a")) {
      const href = a.getAttribute("href")!;
      expect(href).toMatch(/^(#|\/(fa|en|ar)(\/(about|contact|privacy|services|work)|#|$))/);
      if (href.includes("#") && !href.includes("/services")) expect(host.querySelector(`[id="${href.split("#")[1]}"]`)).not.toBeNull();
    }
    expect(host.querySelector("footer")).not.toBeNull();
    expect(host.querySelector(".runtime-frame svg")).not.toBeNull();
    expect(host.querySelector(".hero-actions a")?.getAttribute("href")).toBe("#contact");
    expect(host.querySelectorAll(".hero-actions a")[1].getAttribute("href")).toBe("#demos");
    expect(host.innerHTML).not.toMatch(/concept-card|concept-badge|concept-visual|concept-telemetry|SaaS_PREVIEW/);
  });

  it.each(locales)("renders only published portfolio cards and validated contact channels in %s", (locale) => {
    const t = homeContent[locale];
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Homepage locale={locale} portfolio={[samplePortfolio]} contacts={sampleContacts} />);
    const card = host.querySelector(`[data-work-kind="internal"]`)!;
    expect(card).not.toBeNull();
    expect(card.querySelector(".home-badge")?.textContent).toBe(t.portfolioKindBadge.internal);
    expect(card.querySelector("h3")?.textContent).toBe(samplePortfolio.title);
    expect(card.querySelector("p:last-of-type")?.textContent).toBe(samplePortfolio.summary);
    expect(card.querySelector("a")?.getAttribute("href")).toBe(`/${locale}/work/graphdesk`);
    expect(card.querySelector("a")?.getAttribute("aria-label")).toContain(samplePortfolio.title);
    expect(host.textContent).toContain(t.portfolioNote);
    expect(host.querySelector(".portfolio-empty")).toBeNull();
    expect(host.querySelector(".contact-channel-link")?.getAttribute("href")).toBe("mailto:team@example.invalid");
    expect(host.querySelector(".contact-channel-link bdi")?.getAttribute("dir")).toBe("ltr");
    expect(host.querySelector(".contacts-pending")?.textContent).not.toBe(t.contactsEmpty);
    // The footer also receives the published contact channels.
    expect(host.querySelector("footer .contact-channel-link")?.getAttribute("href")).toBe("mailto:team@example.invalid");
  });

  it.each(locales)("drops invalid published contact channels at the rendering boundary in %s", (locale) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Homepage locale={locale} contacts={[
      { id: "bad-1", kind: "link", value: "http://example.invalid/profile", label: "Link" },
      { id: "bad-2", kind: "email", value: "not-an-email", label: "Email" },
    ]} />);
    expect(host.querySelector(".contact-channel-link")).toBeNull();
    expect(host.querySelector(".contacts-pending")?.textContent).toBe(homeContent[locale].contactsEmpty);
    expect(host.innerHTML).not.toMatch(/http:\/\/example\.invalid|mailto:/);
  });

  it.each(locales)("renders one progressive inquiry form without native unsafe submission in %s", (locale) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Homepage locale={locale} />);
    const form = host.querySelector("form")!;
    expect(host.querySelectorAll("form")).toHaveLength(1);
    expect(form.getAttribute("action")).toBeNull();
    expect(form.getAttribute("onsubmit")).toBeNull();
    expect(form.querySelectorAll('[name]')).toHaveLength(7);
    for (const control of form.querySelectorAll("input, select, textarea, button")) {
      expect(control.matches(":disabled")).toBe(true);
      if (control.tagName !== "BUTTON") expect(form.querySelector(`label[for="${control.id}"]`)).not.toBeNull();
    }
    expect(form.querySelector("button")?.type).toBe("submit");
    expect(form.querySelector("noscript")).not.toBeNull();
    expect(host.querySelector("#inquiry-success")).toBeNull();
    expect(form.getAttribute("aria-describedby")?.split(" ")).toContain("inquiry-availability");
    expect(host.querySelector("#inquiry-availability")?.textContent).toBe(inquiryCopy[locale].unavailable);
    expect(host.textContent).toContain(homeContent[locale].contactsEmpty);
    expect(host.innerHTML).not.toMatch(/mailto:|https:\/\/|HIPAA|SLA|24\/7|contact@|RPS:|TOKENS:/);
  });

  it.each(locales)("retains the configured intake note in %s", (locale) => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Homepage locale={locale} inquiriesEnabled />);
    expect(host.querySelector("#inquiry-availability")?.textContent).toBe(inquiryCopy[locale].note);
  });

  it("keeps complete typed locale content parity", () => {
    expect(shape(homeContent.fa)).toEqual(shape(homeContent.en));
    expect(shape(homeContent.ar)).toEqual(shape(homeContent.en));
    for (const t of Object.values(homeContent)) {
      expect(t.services).toHaveLength(3);
      expect(t.steps).toHaveLength(6);
      expect(t.portfolioKindBadge.internal).toBeTruthy();
      expect(t.portfolioKindBadge.client).toBeTruthy();
    }
  });
});
