import "server-only";
import { createHash } from "node:crypto";
import type { Pool } from "pg";

export class AdminLoginLimited extends Error {
  constructor(public retryAfter: number) { super("Too many attempts"); }
}

function emailKey(email: string) {
  return createHash("sha256").update(`admin-login:${email}`).digest("hex");
}

async function consume(pool: Pool, key: string) {
  const result = await pool.query(
    `INSERT INTO admin_login_attempts(key, window_start, attempts)
     VALUES($1, clock_timestamp(), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE WHEN admin_login_attempts.window_start <= clock_timestamp() - interval '15 minutes'
         THEN 1 ELSE LEAST(admin_login_attempts.attempts + 1, 1000) END,
       window_start = CASE WHEN admin_login_attempts.window_start <= clock_timestamp() - interval '15 minutes'
         THEN clock_timestamp() ELSE admin_login_attempts.window_start END
     RETURNING attempts, GREATEST(1, LEAST(900, EXTRACT(EPOCH FROM
       (window_start + interval '15 minutes' - clock_timestamp()))::integer)) AS retry_after`,
    [key],
  );
  return { attempts: Number(result.rows[0].attempts), retryAfter: Number(result.rows[0].retry_after) };
}

/** Consume shared global and per-account attempt budget before password verification. */
export async function consumeAdminLoginAttempt(pool: Pool, email: string) {
  const global = await consume(pool, "global");
  if (global.attempts > 30) throw new AdminLoginLimited(global.retryAfter);
  const account = await consume(pool, emailKey(email));
  if (account.attempts > 5) throw new AdminLoginLimited(account.retryAfter);
  await pool.query(
    "DELETE FROM admin_login_attempts WHERE window_start <= clock_timestamp() - interval '1 day'",
  ).catch(() => {});
}

export async function clearAdminLoginAccountAttempts(pool: Pool, email: string) {
  await pool.query("DELETE FROM admin_login_attempts WHERE key = $1", [emailKey(email)]);
}
