// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Header } from "../../src/components/layout/header";
import { AboutPage } from "../../src/components/marketing/about-page";
import { aboutContent } from "../../src/content/about";
import { serviceIds } from "../../src/content/home";
import { locales } from "../../src/i18n/config";
import type { PublishedTeamMember } from "../../src/lib/content/types";

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  expect(typeof value).toBe("string");
  expect(String(value).trim().length).toBeGreaterThan(0);
  return typeof value;
}

describe("ECHO-404 about and team", () => {
  it("has complete localized copy parity with no empty placeholders", () => {
    for (const locale of locales) {
      expect(shape(aboutContent[locale])).toEqual(shape(aboutContent.en));
      expect(aboutContent[locale].delivery.steps).toHaveLength(4);
      expect(aboutContent[locale].discovery.items).toHaveLength(5);
    }
  });

  it("introduces the collective without internal verification commentary", () => {
    // ECHO-VF01: the public introduction explains purpose and capabilities
    // instead of emphasising missing profiles, credentials or company facts.
    const defensive = [
      "unverified", "credentials", "not published", "not been verified",
      "تأییدنشده", "اعتبارهای", "منتشر نشده", "تأیید نشده",
      "غير موثقة", "لم تُنشر", "لم تُتحقق", "اعتماد فردي",
    ];
    const collective = { en: "collective", fa: "جمعی", ar: "جماعي" } as const;
    for (const locale of locales) {
      const t = aboutContent[locale];
      const visible = [
        t.description, t.team.title, t.team.description, t.team.profilesTitle,
        t.team.profilesNote, t.team.factsTitle, t.team.factsNote, t.next.note,
      ].join(" ").toLowerCase();
      for (const phrase of defensive) expect(visible, `${locale}: ${phrase}`).not.toContain(phrase.toLowerCase());
      expect(visible).toContain(collective[locale]);
      expect(t.next.note).toContain({ fa: "صفحه تماس", en: "Contact page", ar: "صفحة التواصل" }[locale]);
    }
  });

  it("does not claim a team size the owner has not verified", () => {
    // ECHO-VF01-R1: an independent review found that the About heading
    // described a "small team" even though team size is not an owner-verified
    // fact. Keep the copy neutral in every locale and in adjacent sections.
    const unsupportedSize = [
      "small team", "small group", "small, direct", "small and direct",
      "تیم کوچک", "تیمی کوچک", "گروه کوچک",
      "فريق صغير", "مجموعة صغيرة",
    ];
    const expectedTitle = {
      en: "A team aligned around the problem",
      fa: "تیمی هم‌راستا برای حل مسئله",
      ar: "فريق يجمع خبراته لحل المشكلة",
    } as const;
    const strings = (value: unknown): string[] => {
      if (typeof value === "string") return [value];
      if (Array.isArray(value)) return value.flatMap(strings);
      if (value && typeof value === "object") return Object.values(value).flatMap(strings);
      return [];
    };
    for (const locale of locales) {
      const visible = strings(aboutContent[locale]).join(" | ").toLowerCase();
      for (const phrase of unsupportedSize) {
        expect(visible, `${locale}: ${phrase}`).not.toContain(phrase.toLowerCase());
      }
      expect(aboutContent[locale].team.title).toBe(expectedTitle[locale]);
    }
  });

  it.each(locales)("renders the team identity, capabilities, principles and next steps in %s", (locale) => {
    const t = aboutContent[locale];
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<><Header locale={locale} path="/about" /><AboutPage locale={locale} /></>);

    expect(host.querySelectorAll("main")).toHaveLength(1);
    expect(host.querySelectorAll("h1")).toHaveLength(1);
    expect(host.querySelector("h1")?.textContent).toBe(t.title);
    expect([...host.querySelectorAll("main > section[id]")].map((section) => section.id)).toEqual([
      "about-team", "about-capabilities", "about-principles", "about-discovery", "about-delivery", "about-collaboration", "about-next",
    ]);

    for (const section of host.querySelectorAll("main > section")) {
      const heading = host.querySelector(`[id="${section.getAttribute("aria-labelledby")}"]`);
      expect(heading?.textContent).toBeTruthy();
    }
    expect(host.querySelectorAll("h1, h2, h3, h4").length).toBeGreaterThan(20);

    expect(host.textContent).toContain(t.team.description);
    for (const point of t.team.points) expect(host.textContent).toContain(point.description);
    expect(host.textContent).toContain(t.team.profilesNote);
    expect(host.textContent).toContain(t.team.factsNote);
    expect(host.querySelector(".about-team-directory > h3")?.textContent).toBe(t.team.directoryTitle);
    expect(host.querySelector(".about-team-empty")?.textContent).toBe(t.team.directoryEmpty);
    expect(host.querySelector(".about-team-grid")).toBeNull();

    for (const item of t.capabilities.items) {
      const heading = [...host.querySelectorAll("h3")].find((node) => node.textContent === item.title)!;
      const card = heading.closest("article")!;
      expect(card.textContent).toContain(item.description);
      expect(card.querySelector("a")?.getAttribute("href")).toBe(`/${locale}/services#${item.service}`);
      expect(serviceIds).toContain(item.service);
      expect(card.querySelector("a")?.getAttribute("aria-label")).toContain(item.title);
    }

    for (const item of t.principles.items) {
      expect(host.textContent).toContain(item.code);
      expect(host.textContent).toContain(item.title);
      expect(host.textContent).toContain(item.description);
    }

    for (const item of t.discovery.items) expect(host.textContent).toContain(item.description);
    expect(host.querySelectorAll(".about-question-list > li")).toHaveLength(5);
    expect(host.textContent).toContain(t.discovery.agreement);
    expect(host.textContent).toContain(t.discovery.note);

    expect(host.querySelectorAll(".about-path > li")).toHaveLength(4);
    for (const step of t.delivery.steps) {
      expect(host.textContent).toContain(step.title);
      expect(host.textContent).toContain(step.description);
      expect(host.textContent).toContain(step.code);
    }
    expect(host.textContent).toContain(t.delivery.note);
    expect(host.textContent).toContain(t.collaboration.description);
    for (const item of t.collaboration.items) expect(host.textContent).toContain(item.title);

    expect(host.querySelector(`a[href="/${locale}/services"]`)).not.toBeNull();
    expect(host.querySelector(`a[href="/${locale}/work"]`)).not.toBeNull();
    expect(host.querySelector(`a[href="/${locale}#contact"]`)).not.toBeNull();
    expect(host.textContent).toContain(t.next.note);
    // ECHO-VF01: the public introduction must not read as internal verification.
    expect(host.querySelector(".about-intro")?.textContent).not.toMatch(/unverified|تأییدنشده|غير موثقة/i);
    // ECHO-407: the Contact page is implemented, so the next-step note must not
    // claim the homepage inquiry is the only contact path.
    expect(t.next.note).toContain({ fa: "صفحه تماس", en: "Contact page", ar: "صفحة التواصل" }[locale]);
    expect(host.querySelector("form, iframe, canvas")).toBeNull();

    const ids = [...host.querySelectorAll("[id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const link of host.querySelectorAll("a")) {
      const href = link.getAttribute("href")!;
      expect(href).toMatch(/^\/(fa|en|ar)(\/(about|contact|privacy|services|work)(#[a-z]+)?|#(hero|process|contact))?$/);
    }
    for (const target of locales) expect(host.querySelector(`a[hreflang="${target}"]`)?.getAttribute("href")).toBe(`/${target}/about`);
    expect(host.querySelectorAll(`.primary-links a[href="/${locale}/about"][aria-current="page"]`)).toHaveLength(2);
    expect(host.querySelector("noscript")?.innerHTML).toContain(`href="/${locale}/about"`);
    expect(host.querySelector(`footer a[href="/${locale}/about"]`)).not.toBeNull();

    // No invented people, contacts, certifications, years or measured results.
    expect(host.innerHTML).not.toMatch(/mailto:|https?:\/\/|©|HIPAA|SLA|24\/7|contact@|github|telegram|\d+%|[\w.+-]+@[\w.-]+\.\w+/i);
  });

  it.each(locales)("renders only validated published team members in %s", (locale) => {
    const t = aboutContent[locale];
    const members: PublishedTeamMember[] = [
      {
        id: "30000000-0000-4000-8000-000000000001",
        name: "Published Member",
        role: "Published Role",
        image: { id: "40000000-0000-4000-8000-000000000001", width: 640, height: 640, alt: "Published portrait" },
        profileUrl: "https://example.com/member",
      },
      {
        id: "30000000-0000-4000-8000-000000000002",
        name: "Second Member",
        role: "Second Role",
        image: null,
        profileUrl: "http://example.com/insecure",
      },
    ];
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<AboutPage locale={locale} team={members} />);
    expect(host.querySelector(".about-team-empty")).toBeNull();
    expect(host.querySelectorAll(".about-member")).toHaveLength(2);
    expect(host.textContent).toContain("Published Member");
    expect(host.textContent).toContain("Published Role");
    const image = host.querySelector(".about-member-image")!;
    expect(image.getAttribute("src")).toBe("/media/40000000-0000-4000-8000-000000000001");
    expect(image.getAttribute("alt")).toBe("Published portrait");
    expect(image.getAttribute("width")).toBe("640");
    expect(image.getAttribute("loading")).toBe("lazy");
    const links = [...host.querySelectorAll(".about-member-link")];
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://example.com/member");
    expect(links[0].getAttribute("target")).toBe("_blank");
    expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
    expect(links[0].textContent).toContain(t.team.profileLinkLabel);
    expect(host.innerHTML).not.toContain("http://example.com/insecure");
  });

  it("reuses mobile-first logical styling without a client island", () => {
    const css = readFileSync("src/styles/about.css", "utf8");
    expect(css).toContain("minmax(0, 1fr)");
    expect(css).toContain("min-inline-size: 0");
    expect(css).toContain("flex-wrap: wrap");
    expect(css).toContain("border-inline-start");
    expect(css).not.toMatch(/[;{]\s*(width|left|right):/);
    expect(readFileSync("src/components/marketing/about-page.tsx", "utf8")).not.toContain('"use client"');
  });
});
