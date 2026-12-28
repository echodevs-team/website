import "server-only";
import { getContentPool } from "../db/client";
import type { Locale } from "../../i18n/config";
import { portfolioLinksSchema } from "./validation";
import { safeContactLink, safeHttpsUrl } from "./public";
import type {
  ContactKind, PortfolioKind, PublishedContactChannel, PublishedMedia, PublishedPortfolioItem,
  PublishedTeamMember,
} from "./types";

type LocalizedRow = { fa: string | null; en: string | null; ar: string | null };

function configured() {
  return Boolean(process.env.CONTENT_DATABASE_URL);
}

export function pickLocalized(locale: Locale, values: LocalizedRow): string {
  const order: Locale[] = [locale, "en", "fa", "ar"];
  for (const key of order) {
    const value = values[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}

function safeLinks(raw: unknown, locale: Locale) {
  const parsed = portfolioLinksSchema.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.map((link) => ({
    label: pickLocalized(locale, { fa: link.label.fa, en: link.label.en, ar: link.label.ar }),
    url: link.url,
  }));
}

function mediaFromRow(row: {
  media_id: string; width: number; height: number;
  alt_fa: string | null; alt_en: string | null; alt_ar: string | null;
}, locale: Locale, fallback: string): PublishedMedia {
  return {
    id: row.media_id, width: row.width, height: row.height,
    alt: pickLocalized(locale, { fa: row.alt_fa, en: row.alt_en, ar: row.alt_ar }) || fallback,
  };
}

export async function getPublishedPortfolio(locale: Locale): Promise<PublishedPortfolioItem[]> {
  if (!configured()) return [];
  const pool = getContentPool();
  const items = await pool.query(
    `SELECT id, slug, kind, title_fa, title_en, title_ar, summary_fa, summary_en, summary_ar,
            description_fa, description_en, description_ar, links
     FROM published_portfolio ORDER BY sort_order ASC, created_at ASC, id ASC`,
  );
  if (!items.rowCount) return [];
  const media = await pool.query(
    `SELECT portfolio_id, media_id, position, width, height, alt_fa, alt_en, alt_ar
     FROM published_portfolio_media ORDER BY portfolio_id, position ASC`,
  );
  return items.rows.map((row) => {
    const title = pickLocalized(locale, { fa: row.title_fa, en: row.title_en, ar: row.title_ar });
    const images = media.rows
      .filter((entry) => entry.portfolio_id === row.id)
      .map((entry) => mediaFromRow(entry, locale, title));
    return {
      id: row.id,
      slug: row.slug,
      kind: row.kind as PortfolioKind,
      title,
      summary: pickLocalized(locale, { fa: row.summary_fa, en: row.summary_en, ar: row.summary_ar }),
      description: pickLocalized(locale, { fa: row.description_fa, en: row.description_en, ar: row.description_ar }),
      links: safeLinks(row.links, locale),
      images,
    };
  });
}

export async function getPublishedPortfolioItem(locale: Locale, slug: string): Promise<PublishedPortfolioItem | null> {
  if (!configured() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)) return null;
  const pool = getContentPool();
  const result = await pool.query(
    `SELECT id, slug, kind, title_fa, title_en, title_ar, summary_fa, summary_en, summary_ar,
            description_fa, description_en, description_ar, links
     FROM published_portfolio WHERE slug=$1`, [slug],
  );
  if (!result.rowCount) return null;
  const row = result.rows[0];
  const title = pickLocalized(locale, { fa: row.title_fa, en: row.title_en, ar: row.title_ar });
  const media = await pool.query(
    `SELECT media_id, width, height, alt_fa, alt_en, alt_ar
     FROM published_portfolio_media WHERE portfolio_id=$1 ORDER BY position ASC`, [row.id],
  );
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind as PortfolioKind,
    title,
    summary: pickLocalized(locale, { fa: row.summary_fa, en: row.summary_en, ar: row.summary_ar }),
    description: pickLocalized(locale, { fa: row.description_fa, en: row.description_en, ar: row.description_ar }),
    links: safeLinks(row.links, locale),
    images: media.rows.map((entry) => mediaFromRow(entry, locale, title)),
  };
}

export async function getPublishedPortfolioSlugs(): Promise<string[]> {
  if (!configured()) return [];
  const result = await getContentPool().query(
    "SELECT slug FROM published_portfolio ORDER BY sort_order ASC, created_at ASC, id ASC",
  );
  return result.rows.map((row) => String(row.slug));
}

export async function getPublishedTeam(locale: Locale): Promise<PublishedTeamMember[]> {
  if (!configured()) return [];
  const result = await getContentPool().query(
    `SELECT t.id, t.name_fa, t.name_en, t.name_ar, t.role_fa, t.role_en, t.role_ar,
            t.image_media_id, t.profile_url,
            m.width AS image_width, m.height AS image_height,
            m.alt_fa AS image_alt_fa, m.alt_en AS image_alt_en, m.alt_ar AS image_alt_ar
     FROM published_team_members t
     LEFT JOIN published_media m ON m.id = t.image_media_id
     ORDER BY t.sort_order ASC, t.created_at ASC, t.id ASC`,
  );
  return result.rows.map((row) => {
    const name = pickLocalized(locale, { fa: row.name_fa, en: row.name_en, ar: row.name_ar });
    const hasImage = typeof row.image_media_id === "string" && typeof row.image_width === "number"
      && typeof row.image_height === "number";
    return {
      id: row.id,
      name,
      role: pickLocalized(locale, { fa: row.role_fa, en: row.role_en, ar: row.role_ar }),
      image: hasImage ? {
        id: row.image_media_id, width: row.image_width, height: row.image_height,
        alt: pickLocalized(locale, { fa: row.image_alt_fa, en: row.image_alt_en, ar: row.image_alt_ar }) || name,
      } : null,
      profileUrl: safeHttpsUrl(typeof row.profile_url === "string" ? row.profile_url : null),
    };
  });
}

export async function getPublishedContacts(locale: Locale): Promise<PublishedContactChannel[]> {
  if (!configured()) return [];
  const result = await getContentPool().query(
    `SELECT id, kind, value, label_fa, label_en, label_ar
     FROM published_contact_channels ORDER BY sort_order ASC, created_at ASC, id ASC`,
  );
  return result.rows.flatMap((row) => {
    const channel: PublishedContactChannel = {
      id: row.id,
      kind: row.kind as ContactKind,
      value: String(row.value),
      label: pickLocalized(locale, { fa: row.label_fa, en: row.label_en, ar: row.label_ar }),
    };
    // Drop any published record that fails rendering-boundary validation.
    return safeContactLink(channel) ? [channel] : [];
  });
}

export async function getPublishedMedia(id: string) {
  if (!configured() || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(id)) return null;
  const result = await getContentPool().query(
    "SELECT mime_type, width, height, sha256, data FROM published_media WHERE id=$1", [id],
  );
  if (!result.rowCount) return null;
  return {
    mimeType: String(result.rows[0].mime_type),
    width: Number(result.rows[0].width),
    height: Number(result.rows[0].height),
    sha256: String(result.rows[0].sha256),
    data: result.rows[0].data as Buffer,
  };
}
