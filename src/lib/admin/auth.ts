import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Pool } from "pg";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS } from "./config";

export type AdminSession = {
  userId: string;
  email: string;
  csrfToken: string;
  tokenHash: string;
  expiresAt: Date;
};

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function readCookie(cookieHeader: string | null, name: string) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== name) continue;
    const value = part.slice(index + 1).trim();
    return /^[A-Za-z0-9._~-]+$/.test(value) ? value : null;
  }
  return null;
}

export function sessionTokenFromCookieHeader(cookieHeader: string | null) {
  const token = readCookie(cookieHeader, ADMIN_SESSION_COOKIE);
  return token && /^[0-9a-f]{64}$/.test(token) ? token : null;
}

export async function createAdminSession(db: Pick<Pool, "query">, account: { id: string; authRevision: string }) {
  const token = randomBytes(32).toString("hex");
  const csrfToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000);
  await db.query("DELETE FROM admin_sessions WHERE expires_at <= now()");
  // Keep the account lock through the insert. Concurrent account updates
  // either invalidate this session after issuance or change the revision
  // before the guarded insert can take the lock.
  const result = await db.query(
    `INSERT INTO admin_sessions(token_hash, user_id, csrf_token, expires_at)
     SELECT $1, id, $3, $4 FROM admin_users
     WHERE id=$2 AND auth_revision=$5 AND disabled_at IS NULL
     FOR UPDATE`,
    [tokenHash, account.id, csrfToken, expiresAt, account.authRevision],
  );
  return result.rowCount ? { token, csrfToken, expiresAt } : null;
}

export async function getAdminSessionFromCookieHeader(pool: Pool, cookieHeader: string | null): Promise<AdminSession | null> {
  const token = sessionTokenFromCookieHeader(cookieHeader);
  if (!token) return null;
  const tokenHash = hashSessionToken(token);
  const result = await pool.query(
    `SELECT s.user_id, s.csrf_token, s.expires_at, u.email
     FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.disabled_at IS NULL`,
    [tokenHash],
  );
  if (!result.rowCount) return null;
  const row = result.rows[0];
  // Opportunistic coarse last-seen update; failures do not invalidate the session check.
  await pool.query(
    "UPDATE admin_sessions SET last_seen_at = now() WHERE token_hash = $1 AND last_seen_at < now() - interval '5 minutes'",
    [tokenHash],
  ).catch(() => {});
  return {
    userId: String(row.user_id),
    email: String(row.email),
    csrfToken: String(row.csrf_token),
    tokenHash,
    expiresAt: row.expires_at instanceof Date ? row.expires_at : new Date(String(row.expires_at)),
  };
}

export async function deleteAdminSession(pool: Pool, tokenHash: string) {
  await pool.query("DELETE FROM admin_sessions WHERE token_hash = $1", [tokenHash]);
}

export function csrfMatches(session: AdminSession, headerValue: string | null) {
  if (!headerValue) return false;
  const expected = Buffer.from(session.csrfToken);
  const received = Buffer.from(headerValue);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
