import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { privacyContent } from "../../src/content/privacy";
import { inquirySchema } from "../../src/lib/validation/inquiry";
import { localePreferenceMaxAge } from "../../src/i18n/preference";
import { localeCookie } from "../../src/i18n/config";
import { themeStorageKey } from "../../src/lib/theme";
import { auditAnalyticsSource } from "../../scripts/audit-documents.ts";

/**
 * PRIVACY-DISCLOSURE-PARITY: every factual statement on the privacy page must
 * track the code that implements it.
 *
 * `claims` is the reviewed inventory. A copy edit that changes what a sentence
 * promises — or a code change that moves the number — has to update this table
 * in the same commit; that is the point of the case, not incidental breakage.
 * The patterns are deliberately short anchors on the sentence's subject.
 */
const claims = {
  analytics: {
    en: /no analytics scripts/u,
    fa: /هیچ اسکریپت تحلیلی/u,
    ar: /لا توجد نصوص تحليلية/u,
  },
  retentionJob: {
    en: /no automatic inquiry-deletion job exists/u,
    fa: /هیچ کار حذف خودکار/u,
    ar: /لا توجد مهمة حذف تلقائي/u,
  },
  budget: {
    en: /optional budget category, but the current public form does not display/u,
    fa: /دسته بودجه اختیاری/u,
    ar: /فئة ميزانية اختيارية/u,
  },
  sourcePage: {
    en: /limited to the localized homepage or contact page/u,
    fa: /فقط صفحه اصلی یا صفحه تماس/u,
    ar: /الصفحة الرئيسية أو صفحة التواصل/u,
  },
  insertOnlyRole: {
    en: /application role can insert inquiries but cannot read, update or delete/u,
    fa: /نقش برنامه فقط می‌تواند درخواست درج کند/u,
    ar: /يمكن لدور التطبيق إدراج الطلبات فقط/u,
  },
  contentAdminIsolation: {
    en: /the content admin cannot access inquiries/u,
    fa: /پنل مدیریت محتوا به درخواست‌ها دسترسی ندارد/u,
    ar: /ولا تستطيع لوحة إدارة المحتوى الوصول إليها/u,
  },
  oneYearCookie: {
    en: /echo_locale cookie for one year/u,
    fa: /کوکی echo_locale برای مدت یک سال/u,
    ar: /ملف ارتباط echo_locale لمدة سنة واحدة/u,
  },
  descriptionBounds: {
    en: /20–5000 characters/u,
    fa: /۲۰ تا ۵۰۰۰/u,
    ar: /٢٠ إلى ٥٠٠٠/u,
  },
  requestCap: {
    en: /32 KiB/u,
    fa: /۳۲ کیلوبایت/u,
    ar: /٣٢ كيلوبايت/u,
  },
} as const;

const locales = ["en", "fa", "ar"] as const;

function copyOf(locale: (typeof locales)[number]): string {
  return JSON.stringify(privacyContent[locale]);
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:ts|tsx|css)$/u.test(entry.name) ? [path] : [];
  });
}

const validInquiry = {
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  service: "website",
  description: "A project description long enough to pass validation.",
  locale: "en",
  sourcePage: "/en",
  website: "",
};

describe("privacy copy matches the inspected code", () => {
  it.each(locales)("keeps every reviewed claim in %s", (locale) => {
    const copy = copyOf(locale);
    for (const [claim, patterns] of Object.entries(claims)) {
      expect(copy, `${locale} lost the ${claim} disclosure`).toMatch(patterns[locale]);
    }
  });

  it("stores exactly the documented preference keys", () => {
    expect(localeCookie).toBe("echo_locale");
    expect(themeStorageKey).toBe("echo_theme");
    expect(localePreferenceMaxAge).toBe(31_536_000);
  });

  it("enforces the documented description bounds", () => {
    const parse = (description: string) => inquirySchema.safeParse({ ...validInquiry, description }).success;
    expect(parse("x".repeat(19))).toBe(false);
    expect(parse("x".repeat(20))).toBe(true);
    expect(parse("x".repeat(5000))).toBe(true);
    expect(parse("x".repeat(5001))).toBe(false);
  });

  it("caps the request body at the documented 32 KiB", () => {
    const handler = readFileSync("src/lib/inquiries/handler.ts", "utf8");
    expect(/const maximumBodyBytes = (\d+);/u.exec(handler)?.[1]).toBe("32768");
  });

  it("accepts the budget the copy says the API takes but the form hides", () => {
    expect(inquirySchema.safeParse({ ...validInquiry, budgetRange: "medium" }).success).toBe(true);
    const form = readFileSync("src/components/marketing/inquiry-form.tsx", "utf8");
    expect(form).not.toMatch(/budget/iu);
  });

  it("accepts only the homepage and contact page of the inquiry locale", () => {
    const accepts = (sourcePage: string) => inquirySchema.safeParse({ ...validInquiry, sourcePage }).success;
    expect(accepts("/en")).toBe(true);
    expect(accepts("/en/contact")).toBe(true);
    expect(accepts("/en/work")).toBe(false);
    expect(accepts("/fa")).toBe(false);
    expect(accepts("/")).toBe(false);
  });
});

describe("privacy copy matches the inspected operations", () => {
  const provisioning = readFileSync("scripts/local-postgres.mjs", "utf8");
  const inquiryGrants = provisioning.split(/\r?\n/u).filter((line) => /\bON inquiries\b/u.test(line));

  it("grants the application role insert-only access to inquiries", () => {
    expect(inquiryGrants.length).toBeGreaterThan(0);
    expect(inquiryGrants.some((line) => /GRANT INSERT ON inquiries TO echo_app/u.test(line))).toBe(true);
    for (const line of inquiryGrants) {
      expect(line, `unexpected broader grant: ${line.trim()}`).not.toMatch(/\b(?:SELECT|UPDATE|DELETE)\b/u);
    }
  });

  it("removes inherited table access before granting the reviewed set", () => {
    expect(provisioning).toMatch(/REVOKE ALL ON ALL TABLES IN SCHEMA public FROM echo_app/u);
  });

  it("schedules no automatic inquiry deletion", () => {
    const workflows = readdirSync(".github/workflows");
    for (const workflow of workflows) {
      const text = readFileSync(join(".github", "workflows", workflow), "utf8");
      expect(text, `${workflow} must not run on a schedule`).not.toMatch(/^\s*schedule:/mu);
    }
    expect(existsSync("vercel.json")).toBe(false);
    const manifest = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
    expect(Object.keys(manifest.scripts).filter((name) => /cron|schedul/iu.test(name))).toEqual([]);
    const migrations = readdirSync("db/migrations");
    for (const migration of migrations) {
      expect(readFileSync(join("db/migrations", migration), "utf8")).not.toMatch(/pg_cron|CREATE EXTENSION/iu);
    }
  });
});

describe("privacy copy matches the absent analytics", () => {
  it("passes the source-level tracker scan the copy promises", () => {
    expect(auditAnalyticsSource(".")).toEqual([]);
  });

  it("keeps self-hosted fonts inside the repository", () => {
    const files = readdirSync("public", { recursive: true }) as string[];
    expect(files.some((file) => /\.woff2$/u.test(file))).toBe(true);
    const css = sourceFiles("src").filter((path) => path.endsWith(".css"))
      .map((path) => readFileSync(path, "utf8")).join("\n");
    expect(css).not.toMatch(/@import\s+url\(\s*['"]?https?:/iu);
  });
});
