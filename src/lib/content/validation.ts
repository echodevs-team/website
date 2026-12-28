import { z } from "zod";
import { locales } from "../../i18n/config";
import { isEmailAddress, isHttpsUrl, isInternationalPhone, normalizePhoneNumber } from "./public";

export { isHttpsUrl };

const controlPattern = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
const singleLineControlPattern = /[\u0000-\u001f\u007f]/u;

function text(max: number, multiline = false) {
  return z.string().trim().max(max).refine(
    (value) => multiline ? !controlPattern.test(value) : !singleLineControlPattern.test(value),
    "Invalid control character",
  );
}

function localized(builder: () => z.ZodString) {
  return z.strictObject({ fa: builder(), en: builder(), ar: builder() });
}

const requiredLocalized = (max: number, multiline = false) => localized(() => text(max, multiline));
const slugSchema = z.string().trim().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u, "Invalid slug");
const uuidSchema = z.string().uuid();
const emailSchema = z.string().trim().max(254).refine((value) => isEmailAddress(value), "Invalid email address");

export function normalizeAdminPhone(value: string) {
  return normalizePhoneNumber(value);
}

const httpsUrlSchema = z.string().trim().max(500).refine((value) => isHttpsUrl(value), "Only verified HTTPS links are allowed");

export const portfolioLinkSchema = z.strictObject({
  label: requiredLocalized(120),
  url: httpsUrlSchema,
});

export const portfolioLinksSchema = z.array(portfolioLinkSchema).max(8).superRefine((links, ctx) => {
  const seen = new Set<string>();
  for (const [index, link] of links.entries()) {
    if (seen.has(link.url)) ctx.addIssue({ code: "custom", message: "Duplicate link", path: [index, "url"] });
    seen.add(link.url);
  }
});

const statusSchema = z.enum(["draft", "published"]);
const localizedOptional = localized(() => text(140));
const localizedRole = localized(() => text(180));

const teamBaseSchema = z.strictObject({
  status: statusSchema,
  name: localizedOptional,
  role: localizedRole,
  imageMediaId: uuidSchema.nullable(),
  profileUrl: httpsUrlSchema.nullable(),
});

export const teamInputSchema = teamBaseSchema.superRefine((value, ctx) => {
  if (value.status !== "published") return;
  for (const locale of locales) {
    if (!value.name[locale]) ctx.addIssue({ code: "custom", message: "Name is required in all three languages", path: ["name", locale] });
    if (!value.role[locale]) ctx.addIssue({ code: "custom", message: "Role is required in all three languages", path: ["role", locale] });
  }
});

const portfolioBaseSchema = z.strictObject({
  status: statusSchema,
  slug: slugSchema,
  kind: z.enum(["client", "internal"]),
  title: localized(() => text(160)),
  summary: localized(() => text(500)),
  description: localized(() => text(6000, true)),
  links: portfolioLinksSchema,
  mediaIds: z.array(uuidSchema).max(12).refine((ids) => new Set(ids).size === ids.length, "Duplicate media"),
});

export const portfolioInputSchema = portfolioBaseSchema.superRefine((value, ctx) => {
  if (value.status !== "published") return;
  for (const locale of locales) {
    if (!value.title[locale]) ctx.addIssue({ code: "custom", message: "Title is required in all three languages", path: ["title", locale] });
    if (!value.summary[locale]) ctx.addIssue({ code: "custom", message: "Summary is required in all three languages", path: ["summary", locale] });
    if (!value.description[locale]) ctx.addIssue({ code: "custom", message: "Description is required in all three languages", path: ["description", locale] });
  }
  for (const [index, link] of value.links.entries()) {
    for (const locale of locales) {
      if (!link.label[locale]) ctx.addIssue({ code: "custom", message: "Link label is required in all three languages", path: ["links", index, "label", locale] });
    }
  }
});

const contactBaseSchema = z.strictObject({
  status: statusSchema,
  kind: z.enum(["email", "phone", "link"]),
  value: z.string().trim().min(3).max(500),
  label: requiredLocalized(100),
});

export const contactInputSchema = contactBaseSchema.superRefine((value, ctx) => {
  if (value.kind === "email" && !emailSchema.safeParse(value.value).success) {
    ctx.addIssue({ code: "custom", message: "Invalid email address", path: ["value"] });
  }
  if (value.kind === "phone" && !isInternationalPhone(value.value)) {
    ctx.addIssue({ code: "custom", message: "Invalid international phone number", path: ["value"] });
  }
  if (value.kind === "link" && !isHttpsUrl(value.value)) {
    ctx.addIssue({ code: "custom", message: "Only verified HTTPS links are allowed", path: ["value"] });
  }
  if (value.status === "published") {
    for (const locale of locales) {
      if (!value.label[locale]) ctx.addIssue({ code: "custom", message: "Label is required in all three languages", path: ["label", locale] });
    }
  }
}).transform((value) => ({
  ...value,
  value: value.kind === "email" ? value.value.toLowerCase() : value.kind === "phone" ? normalizeAdminPhone(value.value) : value.value,
}));

export const reorderInputSchema = z.strictObject({
  entity: z.enum(["team", "portfolio", "contacts"]),
  ids: z.array(uuidSchema).min(1).max(500).refine((ids) => new Set(ids).size === ids.length, "Duplicate ids"),
});

export const mediaAltSchema = z.strictObject({
  fa: text(300),
  en: text(300),
  ar: text(300),
});

export const credentialSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).email(),
  password: z.string().min(1).max(200),
});

export const newPasswordSchema = z.string().min(12, "Use at least 12 characters").max(200);

export type TeamInputParsed = z.infer<typeof teamInputSchema>;
export type PortfolioInputParsed = z.infer<typeof portfolioInputSchema>;
export type ContactInputParsed = z.infer<typeof contactInputSchema>;
