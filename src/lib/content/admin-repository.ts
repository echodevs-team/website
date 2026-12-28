import "server-only";
import type { Pool, PoolClient } from "pg";
import { getAdminPool } from "../db/client";
import { portfolioLinksSchema } from "./validation";
import type {
  AdminContactChannel, AdminPortfolioItem, AdminTeamMember, ContactKind, LocalizedString,
  PortfolioInput, PortfolioKind, PortfolioLink, ReorderEntity, TeamInput, ContactInput,
} from "./types";

type PortfolioInputParsed = PortfolioInput;
type TeamInputParsed = TeamInput;
type ContactInputParsed = ContactInput;

export class ContentConflictError extends Error {}
export class ContentReferenceError extends Error {}

function localized(fa: unknown, en: unknown, ar: unknown): LocalizedString {
  return {
    fa: typeof fa === "string" ? fa : "",
    en: typeof en === "string" ? en : "",
    ar: typeof ar === "string" ? ar : "",
  };
}

function nullable(value: string | null | undefined) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed ? trimmed : null;
}

function iso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value ?? "");
}

function parseLinks(raw: unknown): PortfolioLink[] {
  const parsed = portfolioLinksSchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

function mapPortfolio(row: Record<string, unknown>, mediaIds: string[]): AdminPortfolioItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    kind: row.kind as PortfolioKind,
    status: row.status as "draft" | "published",
    sortOrder: Number(row.sort_order),
    title: localized(row.title_fa, row.title_en, row.title_ar),
    summary: localized(row.summary_fa, row.summary_en, row.summary_ar),
    description: localized(row.description_fa, row.description_en, row.description_ar),
    links: parseLinks(row.links),
    mediaIds,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapTeam(row: Record<string, unknown>): AdminTeamMember {
  return {
    id: String(row.id),
    status: row.status as "draft" | "published",
    sortOrder: Number(row.sort_order),
    name: localized(row.name_fa, row.name_en, row.name_ar),
    role: localized(row.role_fa, row.role_en, row.role_ar),
    imageMediaId: typeof row.image_media_id === "string" ? row.image_media_id : null,
    profileUrl: typeof row.profile_url === "string" ? row.profile_url : null,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapContact(row: Record<string, unknown>): AdminContactChannel {
  return {
    id: String(row.id),
    status: row.status as "draft" | "published",
    sortOrder: Number(row.sort_order),
    kind: row.kind as ContactKind,
    value: String(row.value),
    label: localized(row.label_fa, row.label_en, row.label_ar),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

async function withTransaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw translateDatabaseError(error);
  } finally {
    client.release();
  }
}

function translateDatabaseError(error: unknown): unknown {
  const code = (error as { code?: string })?.code;
  if (code === "23505") return new ContentConflictError("A record with this unique value already exists");
  if (code === "23503") return new ContentReferenceError("A referenced image does not exist");
  if (code === "23514" || code === "23502" || code === "22P02") return new ContentConflictError("Input violates a content constraint");
  return error;
}

async function replacePortfolioMedia(client: PoolClient, portfolioId: string, mediaIds: string[]) {
  await client.query("DELETE FROM portfolio_media WHERE portfolio_id=$1", [portfolioId]);
  for (const [position, mediaId] of mediaIds.entries()) {
    await client.query("INSERT INTO portfolio_media(portfolio_id, media_id, position) VALUES($1,$2,$3)", [portfolioId, mediaId, position]);
  }
}

async function nextSortOrder(client: PoolClient, table: "team_members" | "portfolio_items" | "contact_channels") {
  const result = await client.query(`SELECT COALESCE(MAX(sort_order)+1, 0) AS next FROM ${table}`);
  return Number(result.rows[0].next);
}

export async function listAdminPortfolio(): Promise<AdminPortfolioItem[]> {
  const pool = getAdminPool();
  const [items, media] = await Promise.all([
    pool.query(`SELECT id, slug, kind, status, sort_order, title_fa, title_en, title_ar,
      summary_fa, summary_en, summary_ar, description_fa, description_en, description_ar,
      links, created_at, updated_at FROM portfolio_items ORDER BY sort_order ASC, created_at ASC, id ASC`),
    pool.query("SELECT portfolio_id, media_id FROM portfolio_media ORDER BY portfolio_id, position ASC"),
  ]);
  return items.rows.map((row) => mapPortfolio(
    row, media.rows.filter((entry) => entry.portfolio_id === row.id).map((entry) => String(entry.media_id)),
  ));
}

export async function createPortfolio(input: PortfolioInputParsed): Promise<AdminPortfolioItem> {
  const pool = getAdminPool();
  return withTransaction(pool, async (client) => {
    const order = await nextSortOrder(client, "portfolio_items");
    const inserted = await client.query(
      `INSERT INTO portfolio_items(slug, kind, status, sort_order,
        title_fa, title_en, title_ar, summary_fa, summary_en, summary_ar,
        description_fa, description_en, description_ar, links)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [input.slug, input.kind, input.status, order,
        nullable(input.title.fa), nullable(input.title.en), nullable(input.title.ar),
        nullable(input.summary.fa), nullable(input.summary.en), nullable(input.summary.ar),
        nullable(input.description.fa), nullable(input.description.en), nullable(input.description.ar),
        JSON.stringify(input.links)],
    );
    await replacePortfolioMedia(client, inserted.rows[0].id, input.mediaIds);
    return mapPortfolio(inserted.rows[0], input.mediaIds);
  });
}

export async function updatePortfolio(id: string, input: PortfolioInputParsed): Promise<AdminPortfolioItem | null> {
  const pool = getAdminPool();
  return withTransaction(pool, async (client) => {
    const updated = await client.query(
      `UPDATE portfolio_items SET slug=$2, kind=$3, status=$4,
        title_fa=$5, title_en=$6, title_ar=$7, summary_fa=$8, summary_en=$9, summary_ar=$10,
        description_fa=$11, description_en=$12, description_ar=$13, links=$14, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [id, input.slug, input.kind, input.status,
        nullable(input.title.fa), nullable(input.title.en), nullable(input.title.ar),
        nullable(input.summary.fa), nullable(input.summary.en), nullable(input.summary.ar),
        nullable(input.description.fa), nullable(input.description.en), nullable(input.description.ar),
        JSON.stringify(input.links)],
    );
    if (!updated.rowCount) return null;
    await replacePortfolioMedia(client, id, input.mediaIds);
    return mapPortfolio(updated.rows[0], input.mediaIds);
  });
}

export async function deletePortfolio(id: string): Promise<boolean> {
  const result = await getAdminPool().query("DELETE FROM portfolio_items WHERE id=$1 RETURNING id", [id]);
  return Boolean(result.rowCount);
}

export async function listAdminTeam(): Promise<AdminTeamMember[]> {
  const result = await getAdminPool().query(
    `SELECT id, status, sort_order, name_fa, name_en, name_ar, role_fa, role_en, role_ar,
            image_media_id, profile_url, created_at, updated_at
     FROM team_members ORDER BY sort_order ASC, created_at ASC, id ASC`,
  );
  return result.rows.map(mapTeam);
}

export async function createTeam(input: TeamInputParsed): Promise<AdminTeamMember> {
  const pool = getAdminPool();
  return withTransaction(pool, async (client) => {
    const order = await nextSortOrder(client, "team_members");
    const inserted = await client.query(
      `INSERT INTO team_members(status, sort_order, name_fa, name_en, name_ar,
        role_fa, role_en, role_ar, image_media_id, profile_url)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [input.status, order, nullable(input.name.fa), nullable(input.name.en), nullable(input.name.ar),
        nullable(input.role.fa), nullable(input.role.en), nullable(input.role.ar),
        input.imageMediaId, input.profileUrl],
    );
    return mapTeam(inserted.rows[0]);
  });
}

export async function updateTeam(id: string, input: TeamInputParsed): Promise<AdminTeamMember | null> {
  try {
    const result = await getAdminPool().query(
      `UPDATE team_members SET status=$2, name_fa=$3, name_en=$4, name_ar=$5,
        role_fa=$6, role_en=$7, role_ar=$8, image_media_id=$9, profile_url=$10, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [id, input.status, nullable(input.name.fa), nullable(input.name.en), nullable(input.name.ar),
        nullable(input.role.fa), nullable(input.role.en), nullable(input.role.ar),
        input.imageMediaId, input.profileUrl],
    );
    return result.rowCount ? mapTeam(result.rows[0]) : null;
  } catch (error) {
    throw translateDatabaseError(error);
  }
}

export async function deleteTeam(id: string): Promise<boolean> {
  const result = await getAdminPool().query("DELETE FROM team_members WHERE id=$1 RETURNING id", [id]);
  return Boolean(result.rowCount);
}

export async function listAdminContacts(): Promise<AdminContactChannel[]> {
  const result = await getAdminPool().query(
    `SELECT id, status, sort_order, kind, value, label_fa, label_en, label_ar, created_at, updated_at
     FROM contact_channels ORDER BY sort_order ASC, created_at ASC, id ASC`,
  );
  return result.rows.map(mapContact);
}

export async function createContact(input: ContactInputParsed): Promise<AdminContactChannel> {
  const pool = getAdminPool();
  return withTransaction(pool, async (client) => {
    const order = await nextSortOrder(client, "contact_channels");
    const inserted = await client.query(
      `INSERT INTO contact_channels(status, sort_order, kind, value, label_fa, label_en, label_ar)
       VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [input.status, order, input.kind, input.value, nullable(input.label.fa), nullable(input.label.en), nullable(input.label.ar)],
    );
    return mapContact(inserted.rows[0]);
  });
}

export async function updateContact(id: string, input: ContactInputParsed): Promise<AdminContactChannel | null> {
  const pool = getAdminPool();
  try {
    const result = await pool.query(
      `UPDATE contact_channels SET status=$2, kind=$3, value=$4, label_fa=$5, label_en=$6, label_ar=$7, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [id, input.status, input.kind, input.value, nullable(input.label.fa), nullable(input.label.en), nullable(input.label.ar)],
    );
    return result.rowCount ? mapContact(result.rows[0]) : null;
  } catch (error) {
    throw translateDatabaseError(error);
  }
}

export async function deleteContact(id: string): Promise<boolean> {
  const result = await getAdminPool().query("DELETE FROM contact_channels WHERE id=$1 RETURNING id", [id]);
  return Boolean(result.rowCount);
}

const reorderTables: Record<ReorderEntity, string> = {
  team: "team_members",
  portfolio: "portfolio_items",
  contacts: "contact_channels",
};

export async function reorderContent(entity: ReorderEntity, ids: string[]): Promise<void> {
  const table = reorderTables[entity];
  const pool = getAdminPool();
  await withTransaction(pool, async (client) => {
    const existing = await client.query(`SELECT id FROM ${table} FOR UPDATE`);
    const existingIds = new Set(existing.rows.map((row) => String(row.id)));
    if (existingIds.size !== ids.length || ids.some((id) => !existingIds.has(id))) {
      throw new ContentConflictError("Order is stale; reload and try again");
    }
    await client.query(
      `UPDATE ${table} AS target SET sort_order = ordering.position, updated_at = now()
       FROM unnest($1::uuid[], $2::integer[]) AS ordering(id, position)
       WHERE target.id = ordering.id`,
      [ids, ids.map((_, index) => index)],
    );
  });
}

export async function getContentSummary() {
  const [portfolio, team, contacts] = await Promise.all([
    listAdminPortfolio(), listAdminTeam(), listAdminContacts(),
  ]);
  return { portfolio, team, contacts };
}
