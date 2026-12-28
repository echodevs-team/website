import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dummyPasswordCheck, hashPassword, verifyPassword } from "../../src/lib/admin/password.mjs";

function source(path: string) {
  return readFileSync(path, "utf8");
}

function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

const apiRoutes = filesUnder("src/app/admin/api").filter((path) => path.endsWith("/route.ts")).sort();

describe("admin authentication and session security", () => {
  it("hashes and verifies admin passwords with scrypt and rejects malformed hashes", async () => {
    const password = "a sufficiently long test passphrase 42";
    const hash = await hashPassword(password);
    expect(hash).toMatch(/^scrypt\$32768\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/u);
    expect(await verifyPassword(password, hash)).toBe(true);
    expect(await verifyPassword(`${password}!`, hash)).toBe(false);
    expect(await verifyPassword(password, "scrypt$1$8$1$aa$bb")).toBe(false);
    expect(await verifyPassword(password, "plain-text")).toBe(false);
    expect(await verifyPassword("anything", hash.replace(/\$32768\$/, "$16385$"))).toBe(false);
    await expect(hashPassword("short")).rejects.toThrow();
    await expect(hashPassword("x".repeat(201))).rejects.toThrow();
    await expect(dummyPasswordCheck(password)).resolves.toBeUndefined();
    expect(source("scripts/admin-account.mjs")).not.toMatch(/password\s*[:=]\s*["'][^"']+["']/iu);
  });

  it("guards every admin API route with session and mutation/origin checks", () => {
    expect(apiRoutes.length).toBeGreaterThanOrEqual(8);
    for (const path of apiRoutes) {
      const route = source(path);
      expect(route, path).toContain('export const runtime = "nodejs"');
      expect(route, path).toContain('export const dynamic = "force-dynamic"');
      for (const match of route.matchAll(/export async function (GET|POST|PATCH|PUT|DELETE)\b/g)) {
        const verb = match[1];
        const after = route.slice(match.index);
        const body = after.slice(0, after.indexOf("\n}\n") + 3);
        if (path.endsWith("/api/login/route.ts")) {
          expect(body, path).toContain("requireAdminOrigin(request)");
        } else if (verb === "GET") {
          expect(body, `${path} GET`).toContain("requireAdminRead(request)");
        } else {
          expect(body, `${path} ${verb}`).toContain("requireAdminMutation(request)");
        }
      }
    }
    const login = source("src/app/admin/api/login/route.ts");
    expect(login).toContain("consumeAdminLoginAttempt(pool, credentials.email)");
    expect(login).toContain("verifyPassword(credentials.password");
    expect(login).toContain("dummyPasswordCheck(credentials.password)");
    expect(login).toContain("clearAdminLoginAccountAttempts");
    expect(login).toContain("httpOnly: true");
    expect(login).toContain('sameSite: "strict"');
    expect(login).toContain('path: "/admin"');
    expect(login).toContain("secure: cookieIsSecure(origin)");
    expect(login).toContain("AdminLoginLimited");
    expect(login).toContain('"Retry-After"');
  });

  it("enforces server-side page guards and CSRF/origin helpers", () => {
    for (const path of ["src/app/admin/page.tsx", "src/app/admin/login/page.tsx"]) {
      const page = source(path);
      expect(page, path).toContain("export const dynamic = \"force-dynamic\"");
      expect(page, path).toContain("getAdminPageSession()");
      expect(page, path).toContain("redirect(");
    }
    expect(source("src/lib/admin/page-auth.ts")).toContain('import "server-only"');
    expect(source("src/lib/admin/page-auth.ts")).toContain("getAdminSessionFromCookieHeader");
    const http = source("src/lib/admin/http.ts");
    expect(http).toContain("isAllowedAdminOrigin(request, origin)");
    expect(http).toContain("csrfMatches(session, request.headers.get(\"x-csrf-token\"))");
    expect(http).toContain('response.headers.set("Cache-Control", "no-store")');
    expect(http).toContain('response.headers.set("X-Content-Type-Options", "nosniff")');
    expect(http).toContain("const MAX_JSON_BYTES = 128 * 1024");
    expect(source("src/lib/admin/auth.ts")).toContain("timingSafeEqual");
    expect(source("src/lib/admin/auth.ts")).toContain("randomBytes(32)");
    expect(source("src/lib/admin/auth.ts")).toContain("createHash(\"sha256\")");
    expect(source("src/lib/admin/auth.ts")).toContain("disabled_at IS NULL");
    const rateLimit = source("src/lib/admin/rate-limit.ts");
    expect(rateLimit).toContain("if (global.attempts > 30)");
    expect(rateLimit).toContain("if (account.attempts > 5)");
    expect(rateLimit).toContain("interval '15 minutes'");
    expect(source("src/app/admin/layout.tsx")).toContain("robots: { index: false, follow: false }");
    for (const component of ["src/components/admin/login-form.tsx", "src/components/admin/admin-panel.tsx"]) {
      const clientSource = source(component);
      expect(clientSource, component).toContain('"use client"');
      expect(clientSource, component).not.toContain("server-only");
      expect(clientSource, component).not.toMatch(/from ["'][^"']*(?:lib\/admin\/(?:auth|http|page-auth|rate-limit)|lib\/content\/(?:repository|admin-repository|media))["']/u);
    }
    expect(source("src/components/admin/admin-panel.tsx")).toContain('"X-CSRF-Token": csrfToken');
  });

  it("ships no default admin account or credentials", () => {
    const migration = source("db/migrations/003_content_admin.sql");
    expect(migration).not.toMatch(/INSERT\s+INTO\s+admin_users/iu);
    expect(migration).not.toMatch(/INSERT\s+INTO\s+admin_sessions/iu);
    expect(migration).toContain("CREATE TABLE admin_users");
    expect(source("scripts/admin-account.mjs")).not.toMatch(/@gmail\.com|@example\.com|defaultPass/iu);
    const env = source(".env.example");
    expect(env).toContain("ADMIN_DATABASE_URL=");
    expect(env).toContain("CONTENT_DATABASE_URL=");
    expect(env).toContain("ADMIN_ORIGIN=");
    expect(env).toMatch(/^INQUIRIES_ENABLED=false$/mu);
    for (const key of [
      "DATABASE_URL", "MIGRATION_DATABASE_URL", "OPERATOR_DATABASE_URL", "CONTENT_DATABASE_URL",
      "ADMIN_DATABASE_URL", "ADMIN_ORIGIN", "INQUIRY_BACKUP_KEY", "INQUIRY_DIGEST_SECRET", "INQUIRY_PROXY_SECRET",
    ]) {
      expect(env).toMatch(new RegExp(`^${key}=\\s*$`, "mu"));
    }
    expect(env).not.toMatch(/NEXT_PUBLIC_[A-Z0-9_]*SECRET/u);
  });
});

describe("content database isolation and publication boundary", () => {
  it("adds additive content tables, views and approved seeds without touching inquiries", () => {
    const migration = source("db/migrations/003_content_admin.sql");
    for (const table of [
      "media_assets", "team_members", "portfolio_items", "portfolio_media",
      "contact_channels", "admin_users", "admin_sessions", "admin_login_attempts",
    ]) {
      expect(migration, table).toContain(`CREATE TABLE ${table}`);
    }
    for (const view of [
      "published_portfolio", "published_portfolio_media", "published_team_members",
      "published_contact_channels", "published_media",
    ]) {
      expect(migration, view).toContain(`CREATE VIEW ${view} WITH (security_barrier = true) AS`);
    }
    expect(migration).toMatch(/FROM portfolio_items WHERE status = 'published'/u);
    expect(migration).toMatch(/FROM team_members WHERE status = 'published'/u);
    expect(migration).toMatch(/FROM contact_channels WHERE status = 'published'/u);
    expect(migration).toMatch(/FROM published_media|SELECT m\.id, m\.mime_type, m\.width, m\.height, m\.byte_size, m\.sha256, m\.data/u);
    expect(migration).not.toMatch(/CREATE TABLE\s+inquir/iu);
    expect(migration).not.toMatch(/ALTER TABLE\s+inquir/iu);
    expect(migration).toContain("'graphdesk', 'internal', 'published'");
    expect(migration).toContain("'echodevs.team@gmail.com'");
    expect(migration).toContain("internal Echo Devs product under active development");
    expect(migration).not.toMatch(/analytics|chat|booking|HIPAA|SLA|24\/7/iu);
  });

  it("provisions separate least-privilege content groups with no inquiry access", () => {
    const script = source("scripts/provision-content-roles.mjs");
    expect(script).toContain("GRANT SELECT ON ${contentReaderViews.join(\", \")} TO echo_content_reader");
    expect(script).toContain("GRANT SELECT, INSERT, UPDATE, DELETE ON ${contentAdminTables.join(\", \")} TO echo_content_admin");
    expect(script).toContain("NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS");
    expect(script).toContain("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ${role}");
    expect(script).not.toMatch(/GRANT[^;]*(?:inquir|schema_migrations|DATABASE_URL)/iu);
    expect(script).not.toMatch(/(?:DATABASE_URL|production|staging).*console\.log/iu);
    const client = source("src/lib/db/client.ts");
    expect(client).toContain("CONTENT_DATABASE_URL");
    expect(client).toContain("ADMIN_DATABASE_URL");
    expect(client).toContain("CONTENT_DATABASE_MODE");
    expect(client).toContain("ADMIN_DATABASE_MODE");
    expect(client).toContain("managedTlsOptions");
  });

  it("reads public content only from published views and keeps drafts out of public routes", () => {
    const repository = source("src/lib/content/repository.ts");
    const tables = [...repository.matchAll(/\b(?:FROM|JOIN)\s+([a-z_][a-z0-9_]*)/giu)].map((match) => match[1]);
    expect(tables.length).toBeGreaterThanOrEqual(5);
    for (const table of tables) expect(table, table).toMatch(/^published_/u);
    expect(repository).not.toMatch(/\bteam_members\b|\bportfolio_items\b|\bcontact_channels\b|\bmedia_assets\b|\binquiries\b/u);
    expect(repository).toContain("if (!configured()) return []");
    const detail = source("src/app/[locale]/(marketing)/work/[slug]/page.tsx");
    expect(detail).toContain("getPublishedPortfolioItem(locale, slug)");
    expect(detail).toContain("if (!item) notFound()");
    expect(detail).toContain("export const dynamicParams = true");
    const sitemap = source("src/app/sitemap.ts");
    expect(sitemap).toContain("if (!approvedSiteOrigin || !PUBLIC_INDEXING_ENABLED) return []");
    expect(sitemap).toContain("getPublishedPortfolioSlugs()");
    expect(sitemap).not.toMatch(/analytics|chat|booking/u);
    const page = source("src/app/admin/page.tsx");
    expect(page).toContain("getAdminPageSession()");
    expect(page).not.toMatch(/public|published/u);
  });

  it("serves public media from published records with safe headers and admin previews privately", () => {
    const publicRoute = source("src/app/media/[id]/route.ts");
    expect(publicRoute).toContain("getPublishedMedia(id)");
    expect(publicRoute).toContain('"ETag": etag');
    expect(publicRoute).toContain("request.headers.get(\"if-none-match\") === etag");
    expect(publicRoute).toContain("status: 304");
    expect(publicRoute).toContain("\"Content-Security-Policy\": \"default-src 'none'; sandbox\"");
    expect(publicRoute).toContain('"Cross-Origin-Resource-Policy": "same-origin"');
    expect(publicRoute).toContain('"Cache-Control": "no-store"');
    expect(publicRoute).not.toMatch(/media_assets|admin/i);
    const adminRoute = source("src/app/admin/api/media/[id]/route.ts");
    expect(adminRoute).toContain("requireAdminRead(request)");
    expect(adminRoute).toContain("getAdminMediaAsset(id)");
    expect(adminRoute).toContain('"Cache-Control": "private, no-store"');
    expect(adminRoute).not.toContain("getPublishedMedia");
  });

  it("constrains image uploads to re-encoded WebP stored in PostgreSQL", () => {
    const media = source("src/lib/content/media.ts");
    expect(media).toContain("export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024");
    expect(media).toContain("export const MAX_IMAGE_PIXELS = 16_000_000");
    expect(media).toContain("export const MAX_OUTPUT_DIMENSION = 4096");
    expect(media).toContain("export const MAX_OUTPUT_BYTES = 2 * 1024 * 1024");
    expect(media).toContain('new Set(["jpeg", "png", "webp"])');
    expect(media).toContain(".rotate()");
    expect(media).toContain(".resize({ width: MAX_OUTPUT_DIMENSION, height: MAX_OUTPUT_DIMENSION, fit: \"inside\", withoutEnlargement: true })");
    expect(media).toContain(".webp({ quality, effort: 4 })");
    expect(media).toContain("for (const quality of [82, 72, 62])");
    expect(media).toContain("createHash(\"sha256\")");
    expect(media).not.toMatch(/\.withMetadata\(|\.toFile\(|writeFile|fs\b/u);
    const upload = source("src/app/admin/api/media/route.ts");
    expect(upload).toContain("requireAdminMutation(request)");
    expect(upload).toContain("const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 256 * 1024");
    expect(upload).toContain('new Set(["image/jpeg", "image/png", "image/webp"])');
    expect(upload).toContain("processImageUpload(input, altParsed.data)");
    expect(upload).toContain("storeMediaAsset(processed)");
    expect(upload).not.toMatch(/writeFile|readFile|public\/|uploads\//u);
  });

  it("keeps admin styling logical, reduced-motion safe and free of external assets", () => {
    const css = source("src/styles/admin.css");
    expect(css).not.toMatch(/[;{]\s*(?:width|height|left|right|margin-left|margin-right|padding-left|padding-right|text-align)\s*:/u);
    expect(css).not.toMatch(/url\(|@import|transition|animation/u);
    expect(css).toContain("min-inline-size: 0");
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr))");
    expect(css).toContain("@media (max-width: 47.99rem)");
  });
});
