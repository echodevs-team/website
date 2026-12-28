import { describe, expect, it } from "vitest";
import {
  isEmailAddress, isHttpsUrl, isInternationalPhone, normalizePhoneNumber,
  safeContactLink, safeContactLinks, safeHttpsUrl, safePortfolioLinks, safeTeamMembers,
} from "../../src/lib/content/public";
import type { PublishedContactChannel, PublishedTeamMember } from "../../src/lib/content/types";

describe("public content rendering-boundary validators", () => {
  it("normalizes Persian/Arabic digits, separators and 00 prefixes for phone numbers", () => {
    expect(normalizePhoneNumber("+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹")).toBe("+989123456789");
    expect(normalizePhoneNumber("+٤٤ (٢٠) ٧٩٤٦-٠٠١٨")).toBe("+442079460018");
    expect(normalizePhoneNumber("00 44 20 7946 0018")).toBe("+442079460018");
    expect(normalizePhoneNumber("  +1.202.555.0123  ")).toBe("+12025550123");
    expect(isInternationalPhone("+44 20 7946 0018")).toBe(true);
    expect(isInternationalPhone("۰۰۴۴۲۰۷۹۴۶۰۰۱۸")).toBe(true);
    expect(isInternationalPhone("+۹۸۹۱۲۳۴۵۶۷۸۹")).toBe(true);
    for (const invalid of ["09123456789", "+0123456789", "+123", "", "phone", "+1234567890123456", "+44abc"]) {
      expect(isInternationalPhone(invalid), invalid).toBe(false);
    }
  });

  it("accepts only plausible email addresses", () => {
    for (const valid of ["echodevs.team@gmail.com", "Team@Example.invalid", "a+b@sub.example.com"]) {
      expect(isEmailAddress(valid), valid).toBe(true);
    }
    for (const invalid of [
      "", "not-an-email", "a@b", "a@@b.com", ".a@b.com", "a..b@example.com",
      "a@example..com", "a@-example.com", "a@example-.com", "a@example.com.",
      `a@${"b".repeat(70)}.com`, `${"a".repeat(65)}@example.com`, "a b@example.com",
    ]) {
      expect(isEmailAddress(invalid), invalid).toBe(false);
    }
  });

  it("allows only public HTTPS URLs without credentials, custom ports or local names", () => {
    for (const valid of [
      "https://example.com", "https://example.com/path?q=1#part", "https://docs.example.com/",
      "https://sub.domain.co.uk/report",
    ]) {
      expect(isHttpsUrl(valid), valid).toBe(true);
    }
    for (const invalid of [
      "", "http://example.com", "javascript:alert(1)", "data:text/html,hi", "//example.com",
      "https://user:pass@example.com", "https://example.com:8443/path", "https://localhost",
      "https://app.localhost", "https://service.local", "https://service.internal",
      "https://preview.test", "https://demo.example", "https://host.invalid", "https://127.0.0.1",
      "https://192.168.1.10", "https://[::1]", "https://intranet", "https://example",
      "https://example.c", "https://example..com", `https://example.com/${"a".repeat(500)}`,
    ]) {
      expect(isHttpsUrl(invalid), invalid).toBe(false);
    }
    expect(isHttpsUrl(`https://example.com/${"a".repeat(480)}`)).toBe(true);
    expect(safeHttpsUrl("  https://example.com/  ")).toBe("https://example.com/");
    expect(safeHttpsUrl("http://example.com")).toBeNull();
    expect(safeHttpsUrl(null)).toBeNull();
  });

  it("revalidates and normalizes contact channels into safe links", () => {
    const email: PublishedContactChannel = { id: "1", kind: "email", value: " Team@Example.invalid ", label: "" };
    expect(safeContactLink(email)).toEqual({
      id: "1", kind: "email", label: "Team@Example.invalid", value: "team@example.invalid",
      href: "mailto:team@example.invalid", external: false,
    });
    const phone: PublishedContactChannel = { id: "2", kind: "phone", value: "+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹", label: "تلفن" };
    expect(safeContactLink(phone)).toEqual({
      id: "2", kind: "phone", label: "تلفن", value: "+989123456789",
      href: "tel:+989123456789", external: false,
    });
    const link: PublishedContactChannel = { id: "3", kind: "link", value: "https://example.com/contact", label: "Site" };
    expect(safeContactLink(link)).toEqual({
      id: "3", kind: "link", label: "Site", value: "https://example.com/contact",
      href: "https://example.com/contact", external: true,
    });
    for (const invalid of [
      { id: "4", kind: "email", value: "broken", label: "Email" },
      { id: "5", kind: "phone", value: "0912", label: "Phone" },
      { id: "6", kind: "link", value: "http://example.com", label: "Link" },
      { id: "7", kind: "link", value: "javascript:alert(1)", label: "Link" },
      { id: "8", kind: "other", value: "https://example.com", label: "Other" },
    ]) {
      expect(safeContactLink(invalid as PublishedContactChannel)).toBeNull();
    }
    expect(safeContactLinks([email, email, link]).map((entry) => entry.id)).toEqual(["1", "1", "3"]);
    expect(safeContactLinks(undefined)).toEqual([]);
  });

  it("sanitizes portfolio links and team profile URLs", () => {
    expect(safePortfolioLinks([
      { label: "Docs", url: " https://docs.example.com/guide " },
      { label: "Docs duplicate", url: "https://docs.example.com/guide" },
      { label: "Insecure", url: "http://example.com/insecure" },
    ])).toEqual([{ label: "Docs", url: "https://docs.example.com/guide" }]);
    expect(safePortfolioLinks(undefined)).toEqual([]);
    const members: PublishedTeamMember[] = [
      {
        id: "a", name: "Member", role: "Engineer", image: null, profileUrl: "https://example.com/member",
      },
      {
        id: "b", name: "Member B", role: "Designer", image: null, profileUrl: "http://example.com/insecure",
      },
    ];
    expect(safeTeamMembers(members).map((member) => member.profileUrl)).toEqual(["https://example.com/member", null]);
    expect(safeTeamMembers(undefined)).toEqual([]);
  });
});
