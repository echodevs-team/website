import { describe, expect, it } from "vitest";
import {
  contactInputSchema, credentialSchema, isHttpsUrl, mediaAltSchema, newPasswordSchema,
  normalizeAdminPhone, portfolioInputSchema, reorderInputSchema, teamInputSchema,
} from "../../src/lib/content/validation";

const empty = { fa: "", en: "", ar: "" };
const filled = { fa: "متن", en: "Text", ar: "نص" };
const slug = "sample-project";
const idA = "00000000-0000-4000-8000-000000000001";
const idB = "00000000-0000-4000-8000-000000000002";
const httpsLink = { label: filled, url: "https://example.com/page" };

function team(overrides: Record<string, unknown> = {}) {
  return {
    status: "draft", name: empty, role: empty, imageMediaId: null, profileUrl: null, ...overrides,
  };
}

function portfolio(overrides: Record<string, unknown> = {}) {
  return {
    status: "draft", slug, kind: "internal", title: empty, summary: empty, description: empty,
    links: [], mediaIds: [], ...overrides,
  };
}

function contact(overrides: Record<string, unknown> = {}) {
  return { status: "draft", kind: "email", value: "team@example.invalid", label: filled, ...overrides };
}

describe("content admin input schemas", () => {
  it("allows partial drafts but blocks incomplete published team members", () => {
    expect(teamInputSchema.safeParse(team()).success).toBe(true);
    expect(teamInputSchema.safeParse(team({ status: "published" })).success).toBe(false);
    for (const locale of ["fa", "en", "ar"] as const) {
      const name = { ...filled, [locale]: "" };
      const role = { ...filled, [locale]: "" };
      expect(teamInputSchema.safeParse(team({ status: "published", name, role: filled })).success, `name ${locale}`).toBe(false);
      expect(teamInputSchema.safeParse(team({ status: "published", name: filled, role })).success, `role ${locale}`).toBe(false);
    }
    const valid = teamInputSchema.parse(team({ status: "published", name: filled, role: filled }));
    expect(valid.name).toEqual(filled);
    expect(teamInputSchema.safeParse(team({ profileUrl: "http://example.com/member" })).success).toBe(false);
    expect(teamInputSchema.safeParse(team({ profileUrl: "https://example.com/member" })).success).toBe(true);
    expect(teamInputSchema.safeParse(team({ imageMediaId: "not-a-uuid" })).success).toBe(false);
    expect(teamInputSchema.safeParse(team({ extra: true })).success).toBe(false);
    expect(teamInputSchema.safeParse(team({ name: { ...filled, en: "x".repeat(141) } })).success).toBe(false);
  });

  it("requires complete published portfolio content and complete link labels", () => {
    expect(portfolioInputSchema.safeParse(portfolio()).success).toBe(true);
    expect(portfolioInputSchema.safeParse(portfolio({ kind: "concept" })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ slug: "Bad Slug" })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ slug: "a--b" })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ status: "published" })).success).toBe(false);
    for (const field of ["title", "summary", "description"] as const) {
      for (const locale of ["fa", "en", "ar"] as const) {
        const partial = { ...filled, [locale]: "" };
        expect(portfolioInputSchema.safeParse(portfolio({ status: "published", title: filled, summary: filled, description: filled, [field]: partial })).success, `${field}.${locale}`).toBe(false);
      }
    }
    const published = {
      status: "published", title: filled, summary: filled, description: filled, links: [httpsLink],
    };
    expect(portfolioInputSchema.safeParse(portfolio(published)).success).toBe(true);
    for (const locale of ["fa", "en", "ar"] as const) {
      const partialLabel = { ...filled, [locale]: "" };
      expect(portfolioInputSchema.safeParse(portfolio({
        ...published, links: [{ label: partialLabel, url: "https://example.com/page" }],
      })).success, `link label ${locale}`).toBe(false);
      // Partial link labels are allowed on draft records.
      expect(portfolioInputSchema.safeParse(portfolio({
        status: "draft", links: [{ label: partialLabel, url: "https://example.com/page" }],
      })).success).toBe(true);
    }
    expect(portfolioInputSchema.safeParse(portfolio({ links: [httpsLink, httpsLink] })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({
      links: [{ label: filled, url: "http://example.com/page" }],
    })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({
      links: Array.from({ length: 9 }, (_, index) => ({
        label: filled, url: `https://example.com/page-${index}`,
      })),
    })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ mediaIds: [idA, idA] })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ mediaIds: Array.from({ length: 13 }, (_, index) => `${String(index).padStart(8, "0")}-0000-4000-8000-000000000001`) })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ description: { ...filled, en: "x".repeat(6001) } })).success).toBe(false);
    expect(portfolioInputSchema.safeParse(portfolio({ description: { ...filled, en: "line\u0000break" } })).success).toBe(false);
  });

  it("validates and normalizes contact channels", () => {
    const email = contactInputSchema.parse(contact({ status: "published", value: " Team@Example.invalid " }));
    expect(email.value).toBe("team@example.invalid");
    expect(contactInputSchema.safeParse(contact({ kind: "email", value: "not-an-email" })).success).toBe(false);
    const phone = contactInputSchema.parse(contact({ status: "published", kind: "phone", value: "+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹" }));
    expect(phone.value).toBe("+989123456789");
    expect(normalizeAdminPhone("00 44 20 7946 0018")).toBe("+442079460018");
    expect(contactInputSchema.safeParse(contact({ kind: "phone", value: "09123456789" })).success).toBe(false);
    const link = contactInputSchema.parse(contact({ status: "published", kind: "link", value: "https://example.com/contact" }));
    expect(link.value).toBe("https://example.com/contact");
    expect(contactInputSchema.safeParse(contact({ kind: "link", value: "http://example.com" })).success).toBe(false);
    expect(contactInputSchema.safeParse(contact({ kind: "link", value: "javascript:alert(1)" })).success).toBe(false);
    expect(contactInputSchema.safeParse(contact({ kind: "other" })).success).toBe(false);
    expect(contactInputSchema.safeParse(contact({ status: "draft", label: empty })).success).toBe(true);
    for (const locale of ["fa", "en", "ar"] as const) {
      expect(contactInputSchema.safeParse(contact({
        status: "published", label: { ...filled, [locale]: "" },
      })).success, locale).toBe(false);
    }
    expect(contactInputSchema.safeParse(contact({ extra: true })).success).toBe(false);
  });

  it("validates reorder requests, media alt text, credentials and passwords", () => {
    expect(reorderInputSchema.safeParse({ entity: "team", ids: [idA, idB] }).success).toBe(true);
    expect(reorderInputSchema.safeParse({ entity: "contacts", ids: [idA] }).success).toBe(true);
    expect(reorderInputSchema.safeParse({ entity: "inquiries", ids: [idA] }).success).toBe(false);
    expect(reorderInputSchema.safeParse({ entity: "team", ids: [] }).success).toBe(false);
    expect(reorderInputSchema.safeParse({ entity: "team", ids: [idA, idA] }).success).toBe(false);
    expect(reorderInputSchema.safeParse({ entity: "team", ids: ["bad"] }).success).toBe(false);
    expect(mediaAltSchema.safeParse({ fa: "", en: "Preview", ar: "" }).success).toBe(true);
    expect(mediaAltSchema.safeParse({ fa: "", en: "x".repeat(301), ar: "" }).success).toBe(false);
    expect(mediaAltSchema.safeParse({ fa: "", en: "ok", ar: "", extra: "x" }).success).toBe(false);
    const credentials = credentialSchema.parse({ email: " Owner@Example.com ", password: "short" });
    expect(credentials).toEqual({ email: "owner@example.com", password: "short" });
    expect(credentialSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
    expect(credentialSchema.safeParse({ email: "owner@example.com", password: "x".repeat(201) }).success).toBe(false);
    expect(newPasswordSchema.safeParse("x".repeat(11)).success).toBe(false);
    expect(newPasswordSchema.safeParse("x".repeat(12)).success).toBe(true);
    expect(newPasswordSchema.safeParse("x".repeat(201)).success).toBe(false);
    expect(isHttpsUrl("https://example.com")).toBe(true);
    expect(isHttpsUrl("http://example.com")).toBe(false);
  });
});
