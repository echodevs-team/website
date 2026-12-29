import { getAdminPool } from "@/lib/db/client";
import { dummyPasswordCheck, verifyPassword } from "@/lib/admin/password.mjs";
import { createAdminSession } from "@/lib/admin/auth";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS, cookieIsSecure } from "@/lib/admin/config";
import { AdminLoginLimited, clearAdminLoginAccountAttempts, consumeAdminLoginAttempt } from "@/lib/admin/rate-limit";
import { adminError, adminJson, handleAdminError, parseJsonWithSchema, requireAdminOrigin } from "@/lib/admin/http";
import { credentialSchema } from "@/lib/content/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const origin = requireAdminOrigin(request);
    const credentials = await parseJsonWithSchema(request, credentialSchema);
    const pool = getAdminPool();
    await consumeAdminLoginAttempt(pool, credentials.email);
    const result = await pool.query<{ id: string; password_hash: string; auth_revision: string }>(
      "SELECT id, password_hash, auth_revision FROM admin_users WHERE email=$1 AND disabled_at IS NULL",
      [credentials.email],
    );
    const account = result.rows[0];
    const valid = account && await verifyPassword(credentials.password, account.password_hash);
    if (!account) await dummyPasswordCheck(credentials.password);
    if (!valid) return adminError(401, "invalid_credentials", "Invalid email or password");
    const session = await createAdminSession(pool, { id: account.id, authRevision: account.auth_revision });
    if (!session) return adminError(401, "invalid_credentials", "Invalid email or password");
    await clearAdminLoginAccountAttempts(pool, credentials.email);
    const response = adminJson({ ok: true, user: { email: credentials.email } });
    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
      value: session.token,
      httpOnly: true,
      sameSite: "strict",
      secure: cookieIsSecure(origin),
      path: "/admin",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    if (error instanceof AdminLoginLimited) {
      const response = adminError(429, "rate_limited", "Too many sign-in attempts. Try again later.");
      response.headers.set("Retry-After", String(error.retryAfter));
      return response;
    }
    return handleAdminError(error);
  }
}
