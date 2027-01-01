import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm, access } from "node:fs/promises";
import { createServer } from "node:net";
import { resolve } from "node:path";
import pg from "pg";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hashPassword } from "../../src/lib/admin/password.mjs";

const enabled = process.env.ECHO_TEST_CONTENT_HTTP === "true";
const suite = enabled ? describe : describe.skip;

type StartedServer = {
  port: number;
  origin: string;
  child: ChildProcess;
  output: () => string;
  stop: () => Promise<void>;
};

type AdminSession = {
  cookie: string;
  token: string;
  csrf: string;
  setCookie: string;
};

const OWNER_EMAIL = "content-owner@example.invalid";
const OWNER_PASSWORD = "Synthetic-Content-Owner-Pass-42!";
const DISABLED_EMAIL = "content-disabled@example.invalid";
const DISABLED_PASSWORD = "Synthetic-Content-Disabled-Pass-42!";
const UNKNOWN_EMAIL = "content-unknown@example.invalid";
const WRONG_PASSWORD = "Definitely-Wrong-Password-42!";
const GLOBAL_BOUNDARY_EMAIL = "content-rate-boundary@example.invalid";
const LIFECYCLE_EMAIL = "session-lifecycle@example.invalid";
const LIFECYCLE_OLD = "synthetic lifecycle original phrase";
const LIFECYCLE_CURRENT = "synthetic lifecycle replacement phrase";
const SESSION_COOKIE = "echo_admin_session";

const LOCALES = ["fa", "en", "ar"] as const;
const localized = (fa: string, en: string, ar: string) => ({ fa, en, ar });

function baseEnv() {
  const env: Record<string, string> = {};
  for (const name of ["PATH", "HOME", "LANG", "LC_ALL", "TMPDIR", "XDG_RUNTIME_DIR", "SWC_NATIVE_BINDING_CACHE"]) {
    if (process.env[name]) env[name] = process.env[name]!;
  }
  return env;
}

async function reservePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as { port: number }).port;
  await new Promise<void>((resolveClose, rejectClose) => server.close((error) => error ? rejectClose(error) : resolveClose()));
  return port;
}

async function stopServer(server: StartedServer | undefined) {
  if (!server || server.child.exitCode !== null) return;
  server.child.kill("SIGTERM");
  await Promise.race([
    once(server.child, "exit"),
    new Promise((resolveTimeout) => setTimeout(resolveTimeout, 3000)),
  ]);
  if (server.child.exitCode === null) server.child.kill("SIGKILL");
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function cookieHeaderFrom(response: Response) {
  const values = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [response.headers.get("set-cookie") ?? ""];
  return values.find((value) => value.startsWith(`${SESSION_COOKIE}=`)) ?? "";
}

function extractCsrf(html: string) {
  const index = html.indexOf("csrfToken");
  if (index < 0) throw new Error("Admin page did not contain a CSRF token");
  const match = html.slice(index, index + 200).match(/csrfToken[^A-Za-z0-9_-]{1,8}([A-Za-z0-9_-]{32,128})/u);
  if (!match) throw new Error("Could not parse the CSRF token from the admin page");
  return match[1];
}

suite("content admin production HTTP flows", () => {
  let owner: pg.Pool;
  let preview: StartedServer;
  let indexing: StartedServer;
  let previewOrigin: string;
  let indexingOrigin: string;
  const sensitive = [
    OWNER_EMAIL, OWNER_PASSWORD, DISABLED_EMAIL, DISABLED_PASSWORD,
    UNKNOWN_EMAIL, WRONG_PASSWORD, GLOBAL_BOUNDARY_EMAIL,
    LIFECYCLE_EMAIL, LIFECYCLE_OLD, LIFECYCLE_CURRENT,
    "content-inquiry@example.invalid", "Synthetic HTTP Content Inquiry",
    "Synthetic inquiry during content admin validation only.",
    "synthetic-draft-contact@example.invalid", "Synthetic Draft Contact",
    "Synthetic Draft Secret", "synthetic-exif-marker",
  ];

  async function startServer(extraEnv: Record<string, string>): Promise<StartedServer> {
    const port = await reservePort();
    const origin = `http://127.0.0.1:${port}`;
    const outputRef = { value: "" };
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
      cwd: process.cwd(),
      env: {
        ...baseEnv(),
        NODE_ENV: "production",
        NEXT_TELEMETRY_DISABLED: "1",
        ECHO_PUBLIC_INDEXING: "false",
        INQUIRIES_ENABLED: "true",
        INQUIRY_NETWORK_MODE: "loopback",
        INQUIRY_ORIGIN: origin,
        INQUIRY_DIGEST_SECRET: randomBytes(32).toString("hex"),
        DATABASE_URL: process.env.DATABASE_URL!,
        CONTENT_DATABASE_URL: process.env.CONTENT_DATABASE_URL!,
        ADMIN_DATABASE_URL: process.env.ADMIN_DATABASE_URL!,
        ADMIN_ORIGIN: origin,
        ...extraEnv,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    await new Promise<void>((resolveReady, rejectReady) => {
      const timer = setTimeout(() => rejectReady(new Error("Next server startup timeout")), 20000);
      const onData = (chunk: Buffer) => {
        outputRef.value = (outputRef.value + chunk.toString()).slice(-20000);
        if (outputRef.value.includes("Ready in")) { clearTimeout(timer); resolveReady(); }
      };
      child.stdout?.on("data", onData);
      child.stderr?.on("data", onData);
      child.once("error", () => { clearTimeout(timer); rejectReady(new Error("Next server failed to start")); });
      child.once("exit", (code) => { clearTimeout(timer); rejectReady(new Error(`Next server exited during startup (${code})`)); });
    });
    return {
      port, origin, child, output: () => outputRef.value,
      stop: () => stopServer({ port, origin, child, output: () => outputRef.value, stop: async () => {} }),
    };
  }

  function accountCli(command: "create" | "reset-password" | "disable" | "enable" | "list", email?: string, password?: string) {
    const result = spawnSync(process.execPath, ["scripts/admin-account.mjs", command, ...(email ? [email] : [])], {
      input: password ? `${password}\n` : undefined,
      env: { ...process.env, ADMIN_DATABASE_URL: process.env.ADMIN_DATABASE_URL! },
      encoding: "utf8",
      timeout: 15000,
    });
    expect(result.status, `admin-account ${command}: ${result.stderr}`).toBe(0);
    return result.stdout;
  }

  async function page(path: string, headers: Record<string, string> = {}, origin = previewOrigin) {
    return fetch(origin + path, {
      redirect: "manual",
      headers,
      signal: AbortSignal.timeout(15000),
    });
  }

  async function getJson(path: string, headers: Record<string, string> = {}, origin = previewOrigin) {
    const response = await page(path, headers, origin);
    return { response, body: await response.json().catch(() => null) };
  }

  function loginRequest(email: string, password: string, headers: Record<string, string> = {}, origin = previewOrigin) {
    const h = new Headers(headers);
    if (!h.has("origin")) h.set("origin", origin);
    h.set("content-type", "application/json");
    return fetch(origin + "/admin/api/login", {
      method: "POST",
      headers: h,
      body: JSON.stringify({ email, password }),
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
  }

  async function createSession(email = OWNER_EMAIL, password = OWNER_PASSWORD): Promise<AdminSession> {
    await owner.query("TRUNCATE admin_login_attempts");
    const response = await loginRequest(email, password);
    expect(response.status).toBe(200);
    const setCookie = cookieHeaderFrom(response);
    expect(setCookie).toContain(`${SESSION_COOKIE}=`);
    const cookie = setCookie.split(";")[0];
    const token = cookie.slice(SESSION_COOKIE.length + 1);
    const adminPage = await page("/admin", { cookie });
    expect(adminPage.status).toBe(200);
    const html = await adminPage.text();
    expect(html).toContain("Content management");
    return { cookie, token, csrf: extractCsrf(html), setCookie };
  }

  async function mutate(
    session: AdminSession | null,
    path: string,
    options: {
      method?: string;
      json?: unknown;
      csrf?: boolean | string;
      headers?: Record<string, string>;
      origin?: string | null;
      body?: BodyInit;
    } = {},
  ) {
    const h = new Headers(options.headers ?? {});
    if (options.origin !== null) h.set("origin", options.origin ?? previewOrigin);
    if (session) h.set("cookie", session.cookie);
    if (session && options.csrf !== false) h.set("x-csrf-token", typeof options.csrf === "string" ? options.csrf : session.csrf);
    let body = options.body;
    if (options.json !== undefined) {
      h.set("content-type", "application/json");
      body = JSON.stringify(options.json);
    }
    return fetch(previewOrigin + path, {
      method: options.method ?? (options.json !== undefined || options.body !== undefined ? "POST" : "GET"),
      headers: h,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
  }

  async function adminJson<T = { error?: { code?: string; message?: string; fields?: unknown } }>(session: AdminSession | null, path: string, options: Parameters<typeof mutate>[2] = {}) {
    const response = await mutate(session, path, options);
    return { response, body: await response.json().catch(() => null) as T | null };
  }

  function portfolioPayload(overrides: Record<string, unknown> = {}) {
    return {
      status: "draft",
      slug: "synthetic-content-project",
      kind: "internal",
      title: localized("عنوان آزمایشی", "Synthetic Content Project", "عنوان تجريبي"),
      summary: localized("خلاصه آزمایشی", "Synthetic summary", "ملخص تجريبي"),
      description: localized("شرح آزمایشی کامل", "Synthetic full description", "وصف تجريبي كامل"),
      links: [{ label: localized("پیوند", "Documentation", "رابط"), url: "https://example.com/synthetic-project" }],
      mediaIds: [],
      ...overrides,
    };
  }

  function teamPayload(overrides: Record<string, unknown> = {}) {
    return {
      status: "draft",
      name: localized("عضو آزمایشی", "Synthetic Team Member", "عضو اختبار"),
      role: localized("نقش آزمایشی", "Synthetic Role", "دور تجريبي"),
      imageMediaId: null,
      profileUrl: null,
      ...overrides,
    };
  }

  function contactPayload(overrides: Record<string, unknown> = {}) {
    return {
      status: "draft",
      kind: "phone",
      value: "+44 20 7946 0018",
      label: localized("تلفن", "Phone", "هاتف"),
      ...overrides,
    };
  }

  async function uploadImage(
    session: AdminSession,
    bytes: Buffer | Uint8Array,
    options: { filename?: string; type?: string; alt?: { fa?: string; en?: string; ar?: string }; csrf?: boolean } = {},
  ) {
    const form = new FormData();
    form.set("file", new File([new Uint8Array(bytes)], options.filename ?? "synthetic.png", { type: options.type ?? "image/png" }));
    const alt = options.alt ?? { fa: "", en: "Synthetic uploaded image", ar: "" };
    form.set("alt_fa", alt.fa ?? "");
    form.set("alt_en", alt.en ?? "");
    form.set("alt_ar", alt.ar ?? "");
    const h = new Headers({ origin: previewOrigin, cookie: session.cookie });
    if (options.csrf !== false) h.set("x-csrf-token", session.csrf);
    const response = await fetch(previewOrigin + "/admin/api/media", {
      method: "POST",
      headers: h,
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    return { response, body: await response.json().catch(() => null) as { asset?: { id: string; mimeType: string; width: number; height: number; byteSize: number } ; error?: { code?: string; message?: string } } | null };
  }

  async function sitemap(origin = previewOrigin) {
    const response = await page("/sitemap.xml", {}, origin);
    return { response, text: await response.text() };
  }

  beforeAll(async () => {
    if (process.env.ECHO_DISPOSABLE_DB !== "echo_test" || !process.env.TEST_OWNER_DATABASE_URL) {
      throw new Error("Disposable test runner required");
    }
    const source = new URL(process.env.TEST_OWNER_DATABASE_URL);
    if (source.pathname !== "/echo_test" || !source.searchParams.get("host")?.includes("/.local/test-pg-")) {
      throw new Error("Disposable test runner required");
    }
    owner = new pg.Pool({ connectionString: process.env.TEST_OWNER_DATABASE_URL, max: 3 });
    accountCli("create", OWNER_EMAIL, OWNER_PASSWORD);
    accountCli("create", DISABLED_EMAIL, DISABLED_PASSWORD);
    preview = await startServer({ ECHO_PUBLIC_INDEXING: "false" });
    previewOrigin = preview.origin;
    indexing = await startServer({ ECHO_PUBLIC_INDEXING: "true", ECHO_SITE_ORIGIN: "https://echodevs.ir" });
    indexingOrigin = indexing.origin;
  }, 120000);

  afterAll(async () => {
    await stopServer(preview);
    await stopServer(indexing);
    if (preview?.output() || indexing?.output()) {
      const logs = (preview?.output() ?? "") + (indexing?.output() ?? "");
      expect(/postgresql:\/\//u.test(logs), "HTTP server logs contained a database URL").toBe(false);
      expect(sensitive.some((marker) => logs.includes(marker)), "HTTP server logs contained synthetic sensitive data").toBe(false);
    }
    await owner?.query("DROP ROLE IF EXISTS echo_test_content_reader_login").catch(() => {});
    await owner?.end().catch(() => {});
  }, 60000);

  it("exposes approved seeded content, approved email and preview/no-index/removed-concept boundaries", async () => {
    for (const locale of ["en", "fa", "ar"]) {
      const work = await page(`/${locale}/work`);
      expect(work.status).toBe(200);
      const workHtml = await work.text();
      expect(workHtml).toContain("GraphDesk");
      expect(workHtml).not.toMatch(/work\/(?:analytics|chat|booking)/u);
      expect(workHtml).toMatch(/noindex/u);
      expect(workHtml).toMatch(/nofollow/u);

      const detail = await page(`/${locale}/work/graphdesk`);
      expect(detail.status).toBe(200);
      const detailHtml = await detail.text();
      expect(detailHtml).toContain("GraphDesk");
      expect(detailHtml).toContain('data-work-kind="internal"');

      const home = await page(`/${locale}`);
      expect(home.status).toBe(200);
      const homeHtml = await home.text();
      expect(homeHtml).toContain("GraphDesk");
      expect(homeHtml).not.toMatch(/work\/(?:analytics|chat|booking)/u);

      const contact = await page(`/${locale}/contact`);
      expect(contact.status).toBe(200);
      const contactHtml = await contact.text();
      expect(contactHtml).toContain("echodevs.team@gmail.com");
      expect(contactHtml).toContain("mailto:echodevs.team@gmail.com");

      for (const slug of ["analytics", "chat", "booking"]) {
        const removed = await page(`/${locale}/work/${slug}`);
        expect(removed.status, `${locale}/${slug}`).toBe(404);
      }
    }

    const previewRobots = await page("/robots.txt");
    expect(previewRobots.status).toBe(200);
    const previewRobotsText = await previewRobots.text();
    expect(previewRobotsText).toContain("Disallow: /");
    expect(previewRobotsText).not.toContain("Sitemap:");

    const previewSitemap = await sitemap(previewOrigin);
    expect(previewSitemap.response.status).toBe(200);
    expect(previewSitemap.text).not.toContain("<url>");
    expect(previewSitemap.text).not.toContain("graphdesk");

    const indexingRobots = await page("/robots.txt", {}, indexingOrigin);
    expect(indexingRobots.status).toBe(200);
    const indexingRobotsText = await indexingRobots.text();
    expect(indexingRobotsText).toContain("Allow: /");
    expect(indexingRobotsText).toContain("Disallow: /api/");
    expect(indexingRobotsText).toContain("Disallow: /admin");
    expect(indexingRobotsText).toContain("Sitemap: https://echodevs.ir/sitemap.xml");
    const indexingSitemap = await sitemap(indexingOrigin);
    expect(indexingSitemap.text).toContain("https://echodevs.ir/en/work/graphdesk");
    expect(indexingSitemap.text).toContain("https://echodevs.ir/fa/work/graphdesk");
    expect(indexingSitemap.text).toContain("https://echodevs.ir/ar/work/graphdesk");
  }, 60000);

  it("denies anonymous admin access, requires exact origin and per-session CSRF, and validates request bodies", async () => {
    const anonPage = await page("/admin");
    expect(anonPage.status).toBe(307);
    expect(anonPage.headers.get("location")).toBe("/admin/login");

    const loginPage = await page("/admin/login");
    expect(loginPage.status).toBe(200);
    const loginHtml = await loginPage.text();
    expect(loginHtml).toContain("Content admin");
    expect(loginHtml).toMatch(/noindex/u);
    expect(loginHtml).toMatch(/nofollow/u);

    for (const path of ["/admin/api/portfolio", "/admin/api/team", "/admin/api/contacts", `/admin/api/media/${randomUUID()}`]) {
      const denied = await getJson(path);
      expect(denied.response.status, path).toBe(401);
      expect(denied.body?.error?.code).toBe("unauthenticated");
      expect(denied.response.headers.get("cache-control")).toBe("no-store");
      expect(denied.response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(denied.response.headers.get("referrer-policy")).toBe("no-referrer");
    }

    const anonMutation = await mutate(null, "/admin/api/team", { json: teamPayload() });
    expect(anonMutation.status).toBe(401);
    const anonNoOrigin = await mutate(null, "/admin/api/team", { json: teamPayload(), origin: null });
    expect(anonNoOrigin.status).toBe(403);

    await owner.query("TRUNCATE admin_login_attempts");
    const session = await createSession();
    const secondSession = await createSession();
    expect(session.csrf).not.toBe(secondSession.csrf);
    expect(session.cookie).not.toBe(secondSession.cookie);

    const noCsrf = await adminJson(session, "/admin/api/team", { json: teamPayload(), csrf: false });
    expect(noCsrf.response.status).toBe(403);
    expect(noCsrf.body?.error?.code).toBe("invalid_csrf");
    const wrongCsrf = await adminJson(session, "/admin/api/team", { json: teamPayload(), csrf: "x".repeat(43) });
    expect(wrongCsrf.response.status).toBe(403);
    expect(wrongCsrf.body?.error?.code).toBe("invalid_csrf");
    const crossSessionCsrf = await adminJson(session, "/admin/api/team", { json: teamPayload(), csrf: secondSession.csrf });
    expect(crossSessionCsrf.response.status).toBe(403);
    expect(crossSessionCsrf.body?.error?.code).toBe("invalid_csrf");

    const wrongOrigin = await adminJson(session, "/admin/api/team", { json: teamPayload(), origin: "https://wrong.example" });
    expect(wrongOrigin.response.status).toBe(403);
    expect(wrongOrigin.body?.error?.code).toBe("forbidden_origin");
    const missingOrigin = await adminJson(session, "/admin/api/team", { json: teamPayload(), origin: null });
    expect(missingOrigin.response.status).toBe(403);
    expect(missingOrigin.body?.error?.code).toBe("forbidden_origin");
    const crossSite = await adminJson(session, "/admin/api/team", {
      json: teamPayload(), headers: { "sec-fetch-site": "cross-site" },
    });
    expect(crossSite.response.status).toBe(403);
    expect(crossSite.body?.error?.code).toBe("forbidden_origin");

    const wrongType = await mutate(session, "/admin/api/team", {
      headers: { "content-type": "text/plain" }, body: JSON.stringify(teamPayload()),
    });
    expect(wrongType.status).toBe(415);
    const malformed = await mutate(session, "/admin/api/team", {
      headers: { "content-type": "application/json" }, body: "{not-json",
    });
    expect(malformed.status).toBe(400);
    const oversized = await mutate(session, "/admin/api/team", {
      headers: { "content-type": "application/json" }, body: JSON.stringify({ ...teamPayload(), padding: "x".repeat(140000) }),
    });
    expect(oversized.status).toBe(413);
    const invalid = await adminJson(session, "/admin/api/team", {
      json: { ...teamPayload(), status: "published", name: localized("", "", "") },
      method: "POST",
    });
    expect(invalid.response.status).toBe(422);
    expect(invalid.body?.error?.code).toBe("invalid_input");
    expect(Array.isArray(invalid.body?.error?.fields)).toBe(true);

    // Invalid login payloads are rejected before consuming a login budget.
    const invalidLogin = await loginRequest("not-an-email", "x");
    expect(invalidLogin.status).toBe(422);
    const badOriginLogin = await loginRequest(OWNER_EMAIL, OWNER_PASSWORD, { origin: "https://wrong.example" });
    expect(badOriginLogin.status).toBe(403);
    const crossSiteLogin = await loginRequest(OWNER_EMAIL, OWNER_PASSWORD, { "sec-fetch-site": "cross-site" });
    expect(crossSiteLogin.status).toBe(403);
  }, 90000);

  it("shares both login budgets across instances and admits valid credentials only after window expiry", async () => {
    await owner.query("TRUNCATE admin_login_attempts");
    const invalid = async (response: Response) => {
      expect(response.status).toBe(401);
      expect(response.headers.has("set-cookie")).toBe(false);
      expect(response.headers.has("retry-after")).toBe(false);
      expect(await response.json()).toEqual({ error: { code: "invalid_credentials", message: "Invalid email or password" } });
    };
    const limited = async (response: Response) => {
      expect(response.status).toBe(429);
      expect(response.headers.has("set-cookie")).toBe(false);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const retryAfter = Number(response.headers.get("retry-after"));
      expect(Number.isInteger(retryAfter)).toBe(true);
      expect(retryAfter).toBeGreaterThanOrEqual(1);
      expect(retryAfter).toBeLessThanOrEqual(900);
      expect(await response.json()).toEqual({ error: { code: "rate_limited", message: "Too many sign-in attempts. Try again later." } });
    };
    const attempts = async (key: string) => {
      const { rows } = await owner.query<{ attempts: number; window_start: string }>(
        "SELECT attempts, window_start::text FROM admin_login_attempts WHERE key=$1", [key],
      );
      return rows[0];
    };
    const ownerKey = sha256(`admin-login:${OWNER_EMAIL}`);
    const unknownKey = sha256(`admin-login:${UNKNOWN_EMAIL}`);
    await owner.query(
      "INSERT INTO admin_login_attempts (key, window_start, attempts) VALUES ($1, clock_timestamp(), 4), ($2, clock_timestamp(), 4)",
      [ownerKey, unknownKey],
    );
    await invalid(await loginRequest(OWNER_EMAIL, WRONG_PASSWORD));
    await invalid(await loginRequest(UNKNOWN_EMAIL, WRONG_PASSWORD));
    const accountWindow = await attempts(ownerKey);
    expect(accountWindow.attempts).toBe(5);
    await limited(await loginRequest(` ${OWNER_EMAIL.toUpperCase()} `, OWNER_PASSWORD, {}, indexingOrigin));
    await limited(await loginRequest(UNKNOWN_EMAIL, WRONG_PASSWORD, {}, indexingOrigin));
    expect(await attempts(ownerKey)).toEqual({ ...accountWindow, attempts: 6 });

    // Expire only this account's window in the disposable fixture, not the global budget.
    await owner.query("UPDATE admin_login_attempts SET window_start = clock_timestamp() - interval '16 minutes' WHERE key=$1", [ownerKey]);
    const afterAccountWindow = await loginRequest(OWNER_EMAIL, OWNER_PASSWORD, {}, indexingOrigin);
    expect(afterAccountWindow.status).toBe(200);
    const recoveredCookie = cookieHeaderFrom(afterAccountWindow).split(";")[0];
    expect((await page("/admin/api/portfolio", { cookie: recoveredCookie }, previewOrigin)).status).toBe(200);
    sensitive.push(recoveredCookie.slice(SESSION_COOKIE.length + 1));
    expect(await attempts(ownerKey)).toBeUndefined();
    expect((await attempts(unknownKey)).attempts).toBe(6);
    expect((await attempts("global")).attempts).toBe(5);

    await owner.query("UPDATE admin_login_attempts SET attempts=29 WHERE key='global'");
    await invalid(await loginRequest(GLOBAL_BOUNDARY_EMAIL, WRONG_PASSWORD, {}, indexingOrigin));
    const globalWindow = await attempts("global");
    expect(globalWindow.attempts).toBe(30);
    await limited(await loginRequest(OWNER_EMAIL, OWNER_PASSWORD));
    await limited(await loginRequest(UNKNOWN_EMAIL, WRONG_PASSWORD));
    expect(await attempts("global")).toEqual({ ...globalWindow, attempts: 32 });
    expect(await attempts(ownerKey)).toBeUndefined();
    expect((await attempts(unknownKey)).attempts).toBe(6);

    await owner.query("UPDATE admin_login_attempts SET window_start = clock_timestamp() - interval '16 minutes' WHERE key = 'global'");
    const afterGlobalWindow = await loginRequest(OWNER_EMAIL, OWNER_PASSWORD);
    expect(afterGlobalWindow.status).toBe(200);
    const cookie = cookieHeaderFrom(afterGlobalWindow);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toMatch(/SameSite=strict/iu);
    expect(cookie).toContain("Path=/admin");
    expect(cookie).toContain("Max-Age=28800");
    expect(cookie).not.toContain("Secure");
    const token = cookie.split(";")[0].slice(SESSION_COOKIE.length + 1);
    expect(token).toMatch(/^[0-9a-f]{64}$/u);
    const stored = await owner.query("SELECT token_hash, csrf_token FROM admin_sessions WHERE token_hash=$1", [sha256(token)]);
    expect(stored.rowCount).toBe(1);
    expect(stored.rows[0].token_hash).toBe(sha256(token));
    expect(stored.rows[0].csrf_token).toMatch(/^[A-Za-z0-9_-]{32,128}$/u);
    sensitive.push(token, stored.rows[0].csrf_token);
    const rawTokenRows = await owner.query("SELECT count(*)::int AS count FROM admin_sessions WHERE token_hash=$1", [token]);
    expect(rawTokenRows.rows[0].count).toBe(0);
    expect(afterGlobalWindow.headers.get("cache-control")).toBe("no-store");
    expect(afterGlobalWindow.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await attempts(ownerKey)).toBeUndefined();
    expect((await attempts("global")).attempts).toBe(1);
    await owner.query("TRUNCATE admin_login_attempts");
  }, 120000);

  it("invalidates sessions on logout, expiry and disabled accounts", async () => {
    const logoutSession = await createSession();
    const noCsrf = await adminJson(logoutSession, "/admin/api/logout", { method: "POST", csrf: false });
    expect(noCsrf.response.status).toBe(403);
    expect(noCsrf.body?.error?.code).toBe("invalid_csrf");
    const badOrigin = await adminJson(logoutSession, "/admin/api/logout", { method: "POST", origin: "https://wrong.example" });
    expect(badOrigin.response.status).toBe(403);
    const loggedOut = await adminJson(logoutSession, "/admin/api/logout", { method: "POST" });
    expect(loggedOut.response.status).toBe(200);
    expect(loggedOut.body).toEqual({ ok: true });
    const cleared = cookieHeaderFrom(loggedOut.response);
    expect(cleared).toContain("Max-Age=0");
    expect(cleared).toContain("Path=/admin");
    expect((await owner.query("SELECT count(*)::int AS count FROM admin_sessions WHERE token_hash=$1", [sha256(logoutSession.token)])).rows[0].count).toBe(0);
    const oldCookieAdmin = await page("/admin", { cookie: logoutSession.cookie });
    expect(oldCookieAdmin.status).toBe(307);
    expect(oldCookieAdmin.headers.get("location")).toBe("/admin/login");
    const oldCookieApi = await getJson("/admin/api/portfolio", { cookie: logoutSession.cookie });
    expect(oldCookieApi.response.status).toBe(401);

    const expiredSession = await createSession();
    await owner.query(
      "UPDATE admin_sessions SET created_at=now()-interval '9 hours', expires_at=now()-interval '1 minute' WHERE token_hash=$1",
      [sha256(expiredSession.token)],
    );
    const expiredPage = await page("/admin", { cookie: expiredSession.cookie });
    expect(expiredPage.status).toBe(307);
    expect(expiredPage.headers.get("location")).toBe("/admin/login");
    const expiredApi = await getJson("/admin/api/portfolio", { cookie: expiredSession.cookie });
    expect(expiredApi.response.status).toBe(401);

    const disabledSession = await createSession(DISABLED_EMAIL, DISABLED_PASSWORD);
    const listedActive = accountCli("list");
    expect(listedActive).toContain(`${DISABLED_EMAIL}\tactive`);
    accountCli("disable", DISABLED_EMAIL);
    const listedDisabled = accountCli("list");
    expect(listedDisabled).toContain(`${DISABLED_EMAIL}\tdisabled`);
    expect((await owner.query("SELECT count(*)::int AS count FROM admin_sessions WHERE token_hash=$1", [sha256(disabledSession.token)])).rows[0].count).toBe(0);
    const disabledPage = await page("/admin", { cookie: disabledSession.cookie });
    expect(disabledPage.status).toBe(307);
    const disabledApi = await getJson("/admin/api/portfolio", { cookie: disabledSession.cookie });
    expect(disabledApi.response.status).toBe(401);
    const disabledLogin = await loginRequest(DISABLED_EMAIL, DISABLED_PASSWORD);
    expect(disabledLogin.status).toBe(401);
    expect(disabledLogin.headers.has("set-cookie")).toBe(false);
    expect(await disabledLogin.json()).toEqual({ error: { code: "invalid_credentials", message: "Invalid email or password" } });
    accountCli("enable", DISABLED_EMAIL);
    const listedReenabled = accountCli("list");
    expect(listedReenabled).toContain(`${DISABLED_EMAIL}\tactive`);
    await owner.query("TRUNCATE admin_login_attempts");
  }, 90000);

  it("revokes all existing sessions across app instances on account changes and accepts current credentials", async () => {
    accountCli("create", LIFECYCLE_EMAIL, LIFECYCLE_OLD);
    const origins = [previewOrigin, indexingOrigin];
    const checkAuthentication = async (response: Response, ok: boolean) => {
      expect(response.status).toBe(ok ? 200 : 401);
      const cookie = cookieHeaderFrom(response).split(";")[0];
      expect(Boolean(cookie)).toBe(ok);
      if (!ok) expect((await response.json()).error.code).toBe("invalid_credentials");
      return cookie;
    };
    const checkCookies = async (cookies: string[], status: number) => {
      for (const cookie of cookies) for (const origin of origins) {
        expect((await page("/admin/api/portfolio", { cookie }, origin)).status).toBe(status);
      }
    };
    const countSessions = async () => {
      const result = await owner.query<{ count: number }>(`SELECT count(*)::int AS count FROM admin_sessions s
        JOIN admin_users u ON u.id=s.user_id WHERE u.email=$1`, [LIFECYCLE_EMAIL]);
      return result.rows[0].count;
    };
    try {
      await owner.query("TRUNCATE admin_login_attempts");
      const responses = await Promise.all(origins.map((origin) => loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_OLD, {}, origin)));
      const originalCookies = await Promise.all(responses.map((response) => checkAuthentication(response, true)));
      expect(new Set(originalCookies).size).toBe(2);
      expect(await countSessions()).toBe(2);
      await checkCookies(originalCookies, 200);

      accountCli("reset-password", LIFECYCLE_EMAIL, LIFECYCLE_CURRENT);
      expect(await countSessions()).toBe(0);
      await checkCookies(originalCookies, 401);
      await checkAuthentication(await loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_OLD), false);
      const currentCookie = await checkAuthentication(await loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_CURRENT), true);
      await checkCookies([currentCookie], 200);

      accountCli("disable", LIFECYCLE_EMAIL);
      expect(await countSessions()).toBe(0);
      await checkAuthentication(await loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_CURRENT), false);
      await checkCookies([currentCookie], 401);
      accountCli("enable", LIFECYCLE_EMAIL);
      expect(await countSessions()).toBe(0);
      await checkCookies([...originalCookies, currentCookie], 401);
      const newCookie = await checkAuthentication(await loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_CURRENT), true);
      await checkCookies([newCookie], 200);
      expect(await countSessions()).toBe(1);
    } finally {
      await owner.query("DELETE FROM admin_users WHERE email=$1", [LIFECYCLE_EMAIL]);
      await owner.query("TRUNCATE admin_login_attempts");
    }
  });

  describe("admin HTTP session issuance overlap", () => {
    const scenarios = [
      ["reset", "change first", false], ["reset", "issuance first", true],
      ["disable", "change first", true], ["disable", "issuance first", false],
      ["disable and re-enable", "change first", false], ["disable and re-enable", "issuance first", true],
    ] as const;
    let replacementHash: string;

    beforeAll(async () => {
      replacementHash = await hashPassword(LIFECYCLE_CURRENT);
      // Only installed in this disposable cluster. Pause a guarded insert while
      // it owns the account row, without modifying or instrumenting the app.
      await owner.query(`
        CREATE FUNCTION test_pause_session_insert() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          PERFORM pg_advisory_xact_lock(408, 2);
          RETURN NEW;
        END;
        $$;
        CREATE TRIGGER test_pause_session_insert BEFORE INSERT ON admin_sessions
          FOR EACH ROW EXECUTE FUNCTION test_pause_session_insert();
      `);
    });

    afterAll(async () => {
      await owner.query("DROP TRIGGER IF EXISTS test_pause_session_insert ON admin_sessions; DROP FUNCTION IF EXISTS test_pause_session_insert();");
    });

    async function backendPid(connection: pg.PoolClient) {
      const { rows: [{ pid }] } = await connection.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
      return pid;
    }

    async function waitForBlock(blockerPid: number, statement: string) {
      return vi.waitFor(async () => {
        const { rows } = await owner.query<{ pid: number }>(
          `SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND state='active'
             AND query LIKE $1 AND $2 = ANY(pg_blocking_pids(pid))`,
          [`${statement}%`, blockerPid],
        );
        expect(rows.length, "PostgreSQL did not observe the expected lock wait").toBe(1);
        return rows[0].pid;
      }, { timeout: 5000 });
    }

    async function assertAccess(cookie: string, status: number) {
      for (const origin of [previewOrigin, indexingOrigin]) {
        expect((await page("/admin/api/portfolio", { cookie }, origin)).status).toBe(status);
      }
    }

    function accepted(response: Response) {
      expect(response.status).toBe(200);
      const cookie = cookieHeaderFrom(response).split(";")[0];
      const token = cookie.slice(SESSION_COOKIE.length + 1);
      expect(/^[0-9a-f]{64}$/u.test(token)).toBe(true);
      sensitive.push(token);
      return cookie;
    }

    async function rejected(response: Response) {
      expect(response.status).toBe(401);
      expect(response.headers.has("set-cookie")).toBe(false);
      expect(await response.json()).toEqual({ error: { code: "invalid_credentials", message: "Invalid email or password" } });
    }

    it.each(scenarios)("preserves session invalidation during %s (%s)", async (change, ordering, useIndexing) => {
      const loginOrigin = useIndexing ? indexingOrigin : previewOrigin;
      const otherOrigin = useIndexing ? previewOrigin : indexingOrigin;
      await owner.query("TRUNCATE admin_login_attempts");
      accountCli("create", LIFECYCLE_EMAIL, LIFECYCLE_OLD);
      try {
        const original = accepted(await loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_OLD, {}, otherOrigin));
        await assertAccess(original, 200);
        const changeAccount = async (tx: pg.PoolClient) => {
          if (change === "reset") {
            await tx.query("UPDATE admin_users SET password_hash=$2 WHERE email=$1", [LIFECYCLE_EMAIL, replacementHash]);
          } else {
            await tx.query("UPDATE admin_users SET disabled_at=now() WHERE email=$1", [LIFECYCLE_EMAIL]);
            if (change === "disable and re-enable") {
              await tx.query("UPDATE admin_users SET disabled_at=NULL WHERE email=$1", [LIFECYCLE_EMAIL]);
            }
          }
        };

        const operator = await owner.connect();
        const gate = await owner.connect();
        let login: Promise<PromiseSettledResult<Response>[]> | undefined;
        let mutation: Promise<PromiseSettledResult<void>[]> | undefined;
        let issued: string | undefined;
        const loginResponse = async () => {
          const [result] = (await login)!;
          if (result.status === "rejected") throw result.reason;
          return result.value;
        };
        try {
          await operator.query("BEGIN");
          await operator.query("SET LOCAL statement_timeout = '15s'");
          const operatorPid = await backendPid(operator);
          if (ordering === "change first") {
            await changeAccount(operator);
            login = Promise.allSettled([loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_OLD, {}, loginOrigin)]);
            await waitForBlock(operatorPid, "INSERT INTO admin_sessions");
            await operator.query("COMMIT");
            await rejected(await loginResponse());
          } else {
            await gate.query("BEGIN");
            await gate.query("SELECT pg_advisory_xact_lock(408, 2)");
            login = Promise.allSettled([loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_OLD, {}, loginOrigin)]);
            const issuerPid = await waitForBlock(await backendPid(gate), "INSERT INTO admin_sessions");
            mutation = Promise.allSettled([changeAccount(operator)]);
            expect(await waitForBlock(issuerPid, "UPDATE admin_users")).toBe(operatorPid);
            await gate.query("COMMIT");
            const [result] = await mutation;
            if (result.status === "rejected") throw result.reason;
            issued = accepted(await loginResponse());
            await assertAccess(issued, 200);
            await operator.query("COMMIT");
          }
        } finally {
          await gate.query("ROLLBACK");
          await mutation;
          await operator.query("ROLLBACK");
          await login;
          gate.release();
          operator.release();
        }

        const oldCookies = issued ? [original, issued] : [original];
        const assertRevoked = async () => {
          for (const cookie of oldCookies) await assertAccess(cookie, 401);
          const sessions = await owner.query(
            "SELECT 1 FROM admin_sessions s JOIN admin_users u ON u.id=s.user_id WHERE u.email=$1",
            [LIFECYCLE_EMAIL],
          );
          expect(sessions.rowCount).toBe(0);
        };
        await assertRevoked();
        if (change !== "disable and re-enable") {
          await rejected(await loginRequest(LIFECYCLE_EMAIL, LIFECYCLE_OLD, {}, otherOrigin));
        }
        if (change === "disable") {
          accountCli("enable", LIFECYCLE_EMAIL);
          await assertRevoked();
        }
        const current = accepted(await loginRequest(LIFECYCLE_EMAIL,
          change === "reset" ? LIFECYCLE_CURRENT : LIFECYCLE_OLD, {}, otherOrigin));
        await assertAccess(current, 200);
      } finally {
        await owner.query("DELETE FROM admin_users WHERE email=$1", [LIFECYCLE_EMAIL]);
        await owner.query("TRUNCATE admin_login_attempts");
      }
    }, 45000);
  });

  it("creates, validates, reorders, publishes, unpublishes and deletes portfolio records without leaking drafts", async () => {
    const session = await createSession();
    const draftSecret = "Synthetic Draft Secret 7f3a";
    const draftSlug = "synthetic-draft-project";
    const publicSlug = "synthetic-public-project";

    const draftPayload = portfolioPayload({
      status: "draft",
      slug: draftSlug,
      kind: "client",
      title: localized("", draftSecret, ""),
      summary: localized("", "Synthetic draft summary secret", ""),
      description: localized("", "Synthetic draft description secret text", ""),
      links: [],
      mediaIds: [],
    });
    const draftCreate = await adminJson<{ item: { id: string; status: string; slug: string } }>(session, "/admin/api/portfolio", { json: draftPayload });
    expect(draftCreate.response.status).toBe(201);
    expect(draftCreate.body?.item.status).toBe("draft");
    expect(draftCreate.body?.item.slug).toBe(draftSlug);
    const draftId = draftCreate.body!.item.id;

    // Draft privacy across all public HTML, detail route, sitemap and unauthenticated API.
    for (const locale of LOCALES) {
      for (const path of [`/${locale}`, `/${locale}/work`]) {
        const response = await page(path);
        const html = await response.text();
        expect(html).not.toContain(draftSecret);
        expect(html).not.toContain(draftSlug);
      }
    }
    const detailDraft = await page(`/en/work/${draftSlug}`);
    expect(detailDraft.status).toBe(404);
    expect(await detailDraft.text()).not.toContain(draftSecret);
    for (const origin of [previewOrigin, indexingOrigin]) {
      const response = await sitemap(origin);
      expect(response.text).not.toContain(draftSlug);
      expect(response.text).not.toContain(draftSecret);
    }
    const anonApi = await getJson("/admin/api/portfolio");
    expect(anonApi.response.status).toBe(401);
    expect(JSON.stringify(anonApi.body)).not.toContain(draftSecret);

    // Validation, constraints and conflict checks.
    const incompletePublish = await adminJson(session, `/admin/api/portfolio/${draftId}`, {
      method: "PATCH",
      json: { ...draftPayload, status: "published" },
    });
    expect(incompletePublish.response.status).toBe(422);
    expect(incompletePublish.body?.error?.code).toBe("invalid_input");
    const conceptKind = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "synthetic-concept", kind: "concept" }),
    });
    expect(conceptKind.response.status).toBe(422);
    const badSlug = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "Bad Slug" }),
    });
    expect(badSlug.response.status).toBe(422);
    const badLink = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "synthetic-bad-link", links: [{ label: localized("a", "b", "c"), url: "http://example.com/bad" }] }),
    });
    expect(badLink.response.status).toBe(422);
    const badDomainLink = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "synthetic-bad-domain", links: [{ label: localized("a", "b", "c"), url: "https://127.0.0.1/private" }] }),
    });
    expect(badDomainLink.response.status).toBe(422);
    const duplicateLink = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({
        slug: "synthetic-duplicate-link",
        links: [
          { label: localized("a", "b", "c"), url: "https://example.com/same" },
          { label: localized("d", "e", "f"), url: "https://example.com/same" },
        ],
      }),
    });
    expect(duplicateLink.response.status).toBe(422);
    const duplicateSlug = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "graphdesk" }),
    });
    expect(duplicateSlug.response.status).toBe(409);
    expect(duplicateSlug.body?.error?.code).toBe("conflict");
    const missingMedia = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "synthetic-missing-media", mediaIds: [randomUUID()] }),
    });
    expect(missingMedia.response.status).toBe(422);
    expect(missingMedia.body?.error?.code).toBe("invalid_reference");
    const extraField = await adminJson(session, "/admin/api/portfolio", {
      json: portfolioPayload({ slug: "synthetic-extra-field", unexpected: true }),
    });
    expect(extraField.response.status).toBe(422);
    const noCsrfCreate = await adminJson(session, "/admin/api/portfolio", { json: portfolioPayload({ slug: "synthetic-no-csrf" }), csrf: false });
    expect(noCsrfCreate.response.status).toBe(403);

    // Create a published record with complete FA/EN/AR content and verify localized public rendering.
    const publicPayload = portfolioPayload({ status: "published", slug: publicSlug });
    const publicCreate = await adminJson<{ item: { id: string } }>(session, "/admin/api/portfolio", { json: publicPayload });
    expect(publicCreate.response.status).toBe(201);
    const publicId = publicCreate.body!.item.id;

    const expectedPublic = {
      fa: { title: publicPayload.title.fa, summary: publicPayload.summary.fa, description: publicPayload.description.fa, link: publicPayload.links[0].label.fa },
      en: { title: publicPayload.title.en, summary: publicPayload.summary.en, description: publicPayload.description.en, link: publicPayload.links[0].label.en },
      ar: { title: publicPayload.title.ar, summary: publicPayload.summary.ar, description: publicPayload.description.ar, link: publicPayload.links[0].label.ar },
    } as const;
    for (const locale of LOCALES) {
      for (const path of [`/${locale}`, `/${locale}/work`, `/${locale}/work/${publicSlug}`]) {
        const response = await page(path);
        expect(response.status, path).toBe(200);
        const html = await response.text();
        expect(html, `${path} title`).toContain(expectedPublic[locale].title);
        expect(html, `${path} summary`).toContain(expectedPublic[locale].summary);
      }
      const detail = await page(`/${locale}/work/${publicSlug}`);
      const detailHtml = await detail.text();
      expect(detailHtml).toContain(expectedPublic[locale].description);
      expect(detailHtml).toContain("https://example.com/synthetic-project");
      expect(detailHtml).toContain(expectedPublic[locale].link);
      const metadata = detailHtml.match(/<title>([^<]+)<\/title>/u);
      expect(metadata?.[1]).toContain(expectedPublic[locale].title);
      const description = detailHtml.match(/<meta name="description" content="([^"]+)"/u);
      expect(description?.[1]).toContain(expectedPublic[locale].summary);
    }

    // Editing updates every localized public surface.
    const updatedPayload = portfolioPayload({
      status: "published",
      slug: publicSlug,
      title: localized("عنوان به‌روزشده", "Updated Synthetic Project", "عنوان محدث"),
      summary: localized("خلاصه به‌روزشده", "Updated synthetic summary", "ملخص محدث"),
      description: localized("شرح به‌روزشده", "Updated synthetic description", "وصف محدث"),
      links: [{ label: localized("مستندات", "Docs", "مستندات"), url: "https://example.com/updated-docs" }],
    });
    const updated = await adminJson(session, `/admin/api/portfolio/${publicId}`, { method: "PATCH", json: updatedPayload });
    expect(updated.response.status).toBe(200);
    for (const locale of LOCALES) {
      const detail = await page(`/${locale}/work/${publicSlug}`);
      const html = await detail.text();
      expect(html).toContain(updatedPayload.title[locale]);
      expect(html).toContain(updatedPayload.summary[locale]);
      expect(html).toContain(updatedPayload.description[locale]);
      expect(html).toContain("https://example.com/updated-docs");
      expect(html).not.toContain(expectedPublic[locale].title);
    }

    // Publish the second record and verify indexing-enabled sitemap includes published records only.
    const publishedDraft = await adminJson(session, `/admin/api/portfolio/${draftId}`, {
      method: "PATCH",
      json: portfolioPayload({
        status: "published",
        slug: draftSlug,
        kind: "client",
        title: localized("پروژه مشتری آزمایشی", "Synthetic Published Client", "مشروع عميل تجريبي"),
        summary: localized("خلاصه مشتری", "Synthetic client summary", "ملخص العميل"),
        description: localized("شرح مشتری", "Synthetic client description", "وصف العميل"),
        links: [],
      }),
    });
    expect(publishedDraft.response.status).toBe(200);
    const clientPage = await page("/en/work");
    const clientHtml = await clientPage.text();
    expect(clientHtml).toContain("Synthetic Published Client");
    expect(clientHtml).toContain('data-work-kind="client"');
    const withPublished = await sitemap(indexingOrigin);
    expect(withPublished.text).toContain(`https://echodevs.ir/en/work/${publicSlug}`);
    expect(withPublished.text).toContain(`https://echodevs.ir/fa/work/${draftSlug}`);
    expect(withPublished.text).toContain(`https://echodevs.ir/ar/work/${draftSlug}`);
    const previewStillEmpty = await sitemap(previewOrigin);
    expect(previewStillEmpty.text).not.toContain(publicSlug);

    // Reordering validates stale/external IDs and changes public order.
    const beforeOrder = await adminJson<{ items: Array<{ id: string; slug: string }> }>(session, "/admin/api/portfolio");
    expect(beforeOrder.response.status).toBe(200);
    const ids = beforeOrder.body!.items.map((item) => item.id);
    expect(ids).toEqual(expect.arrayContaining([publicId, draftId]));
    const staleOrder = await adminJson(session, "/admin/api/reorder", {
      json: { entity: "portfolio", ids: [publicId] },
    });
    expect(staleOrder.response.status).toBe(409);
    expect(staleOrder.body?.error?.code).toBe("conflict");
    const graphdeskId = beforeOrder.body!.items.find((item) => item.slug === "graphdesk")!.id;
    const reordered = await adminJson(session, "/admin/api/reorder", {
      json: { entity: "portfolio", ids: [draftId, publicId, graphdeskId] },
    });
    expect(reordered.response.status).toBe(200);
    const afterOrder = await adminJson<{ items: Array<{ slug: string }> }>(session, "/admin/api/portfolio");
    expect(afterOrder.body!.items.map((item) => item.slug)).toEqual([draftSlug, publicSlug, "graphdesk"]);
    const internalList = await page("/en/work");
    const internalHtml = await internalList.text();
    expect(internalHtml.indexOf("Updated Synthetic Project")).toBeGreaterThan(-1);
    expect(internalHtml.indexOf("Updated Synthetic Project")).toBeLessThan(internalHtml.indexOf("GraphDesk"));

    // Unpublishing removes records from public HTML, detail, metadata and sitemap immediately.
    const unpublish = await adminJson(session, `/admin/api/portfolio/${publicId}`, {
      method: "PATCH",
      json: { ...updatedPayload, status: "draft" },
    });
    expect(unpublish.response.status).toBe(200);
    const unpublishedDetail = await page(`/en/work/${publicSlug}`);
    expect(unpublishedDetail.status).toBe(404);
    expect(await unpublishedDetail.text()).not.toContain("Updated Synthetic Project");
    const afterUnpublishWork = await page("/en/work");
    expect(await afterUnpublishWork.text()).not.toContain("Updated Synthetic Project");
    const afterUnpublishHome = await page("/en");
    expect(await afterUnpublishHome.text()).not.toContain("Updated Synthetic Project");
    const afterUnpublishSitemap = await sitemap(indexingOrigin);
    expect(afterUnpublishSitemap.text).not.toContain(publicSlug);
    expect(afterUnpublishSitemap.text).toContain(draftSlug);

    // Deleting records removes them permanently; errors are localized and safe.
    for (const id of [publicId, draftId]) {
      const deleted = await adminJson(session, `/admin/api/portfolio/${id}`, { method: "DELETE" });
      expect(deleted.response.status).toBe(200);
      expect(deleted.body).toEqual({ ok: true });
    }
    const missingDelete = await adminJson(session, `/admin/api/portfolio/${randomUUID()}`, { method: "DELETE" });
    expect(missingDelete.response.status).toBe(404);
    expect(missingDelete.body?.error?.code).toBe("not_found");
    const badDelete = await adminJson(session, "/admin/api/portfolio/not-a-uuid", { method: "DELETE" });
    expect(badDelete.response.status).toBe(400);
    const finalSitemap = await sitemap(indexingOrigin);
    expect(finalSitemap.text).not.toContain(publicSlug);
    expect(finalSitemap.text).not.toContain(draftSlug);
    expect(finalSitemap.text).toContain("graphdesk");
    const graphdesk = await page("/en/work/graphdesk");
    expect(graphdesk.status).toBe(200);
  }, 180000);

  it("validates, re-encodes and serves uploaded images only while attached to published records", async () => {
    const session = await createSession();

    const jpegInput = await sharp({
      create: { width: 640, height: 480, channels: 3, background: { r: 200, g: 80, b: 60 } },
    }).jpeg().withMetadata({
      orientation: 6,
      exif: { IFD0: { ImageDescription: "synthetic-exif-marker" } },
    }).toBuffer();
    const jpegUpload = await uploadImage(session, jpegInput, {
      filename: "synthetic-photo.jpg", type: "image/jpeg",
      alt: { fa: "تصویر آزمایشی", en: "Synthetic uploaded image", ar: "صورة اختبار" },
    });
    expect(jpegUpload.response.status).toBe(201);
    expect(jpegUpload.body?.asset).toMatchObject({ mimeType: "image/webp", width: 480, height: 640 });
    expect(jpegUpload.body?.asset?.byteSize).toBeLessThanOrEqual(2 * 1024 * 1024);
    const jpegId = jpegUpload.body!.asset!.id;

    const adminPreview = await page(`/admin/api/media/${jpegId}`, { cookie: session.cookie });
    expect(adminPreview.status).toBe(200);
    expect(adminPreview.headers.get("content-type")).toBe("image/webp");
    expect(adminPreview.headers.get("cache-control")).toBe("private, no-store");
    expect(adminPreview.headers.get("x-content-type-options")).toBe("nosniff");
    const storedBytes = Buffer.from(await adminPreview.arrayBuffer());
    expect(storedBytes.length).toBe(jpegUpload.body!.asset!.byteSize);
    expect(storedBytes.subarray(0, 4).toString("latin1")).toBe("RIFF");
    expect(storedBytes.subarray(8, 12).toString("latin1")).toBe("WEBP");
    expect(storedBytes.toString("latin1")).not.toContain("synthetic-exif-marker");
    const storedMeta = await sharp(storedBytes).metadata();
    expect(storedMeta.format).toBe("webp");
    expect(storedMeta.exif).toBeUndefined();
    expect(storedMeta.width).toBe(480);
    expect(storedMeta.height).toBe(640);
    const previewAnon = await page(`/admin/api/media/${jpegId}`);
    expect(previewAnon.status).toBe(401);
    const publicBeforeAttach = await page(`/media/${jpegId}`);
    expect(publicBeforeAttach.status).toBe(404);

    // Additional accepted formats: PNG and WebP.
    const pngInput = await sharp({
      create: { width: 300, height: 200, channels: 4, background: { r: 20, g: 120, b: 180, alpha: 1 } },
    }).png().toBuffer();
    const pngUpload = await uploadImage(session, pngInput, { filename: "synthetic.png", type: "image/png" });
    expect(pngUpload.response.status).toBe(201);
    expect(pngUpload.body?.asset).toMatchObject({ mimeType: "image/webp", width: 300, height: 200 });
    const pngId = pngUpload.body!.asset!.id;

    const webpInput = await sharp({
      create: { width: 200, height: 100, channels: 3, background: { r: 80, g: 200, b: 120 } },
    }).webp().toBuffer();
    const webpUpload = await uploadImage(session, webpInput, { filename: "synthetic.webp", type: "image/webp" });
    expect(webpUpload.response.status).toBe(201);
    expect(webpUpload.body?.asset).toMatchObject({ mimeType: "image/webp", width: 200, height: 100 });

    // Oversized dimensions are resized inside 4096 px.
    const wideInput = await sharp({
      create: { width: 5000, height: 100, channels: 3, background: { r: 120, g: 60, b: 180 } },
    }).png().toBuffer();
    const wideUpload = await uploadImage(session, wideInput, { filename: "wide.png", type: "image/png" });
    expect(wideUpload.response.status).toBe(201);
    expect(wideUpload.body?.asset?.width).toBe(4096);
    expect(wideUpload.body?.asset?.height).toBeLessThanOrEqual(4096);

    // Invalid uploads are refused before insert with bounded responses.
    const invalidCases: Array<{ bytes: Uint8Array; filename: string; type: string; expected: string }> = [
      { bytes: new TextEncoder().encode("not an image"), filename: "broken.png", type: "image/png", expected: "Unsupported or corrupted image" },
      { bytes: new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'), filename: "vector.svg", type: "image/svg+xml", expected: "Only JPEG, PNG and WebP images are accepted" },
      { bytes: new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'), filename: "spoof.png", type: "image/png", expected: "Only JPEG, PNG and WebP images are accepted" },
      { bytes: new Uint8Array(0), filename: "empty.png", type: "image/png", expected: "Image file is empty" },
      { bytes: new Uint8Array(8 * 1024 * 1024 + 1), filename: "huge.png", type: "image/png", expected: "Image file is too large" },
    ];
    for (const testCase of invalidCases) {
      const attempt = await uploadImage(session, testCase.bytes, { filename: testCase.filename, type: testCase.type });
      expect(attempt.response.status, testCase.filename).toBe(422);
      expect(attempt.body?.error?.code).toBe("invalid_image");
      expect(attempt.body?.error?.message).toBe(testCase.expected);
    }

    // Real pixel limit (>16 MP) is rejected even when the compressed file is small.
    const hugePixels = await sharp({
      create: { width: 4100, height: 4000, channels: 3, background: { r: 10, g: 20, b: 30 } },
    }).png().toBuffer();
    const hugePixelsUpload = await uploadImage(session, hugePixels, { filename: "many-pixels.png", type: "image/png" });
    expect(hugePixelsUpload.response.status).toBe(422);
    expect(hugePixelsUpload.body?.error?.code).toBe("invalid_image");

    const badAlt = await uploadImage(session, pngInput, {
      filename: "bad-alt.png", type: "image/png", alt: { en: "x".repeat(301) },
    });
    expect(badAlt.response.status).toBe(422);
    expect(badAlt.body?.error?.code).toBe("invalid_input");
    const noCsrf = await uploadImage(session, pngInput, { filename: "no-csrf.png", type: "image/png", csrf: false });
    expect(noCsrf.response.status).toBe(403);

    // Attach the JPEG to a draft, publish, then verify public caching and access.
    const slug = "synthetic-media-project";
    const draft = await adminJson<{ item: { id: string } }>(session, "/admin/api/portfolio", {
      json: portfolioPayload({ status: "draft", slug, mediaIds: [jpegId] }),
    });
    expect(draft.response.status).toBe(201);
    const itemId = draft.body!.item.id;
    expect((await page(`/media/${jpegId}`)).status).toBe(404);

    const published = await adminJson(session, `/admin/api/portfolio/${itemId}`, {
      method: "PATCH",
      json: portfolioPayload({ status: "published", slug, mediaIds: [jpegId] }),
    });
    expect(published.response.status).toBe(200);
    const mediaResponse = await page(`/media/${jpegId}`);
    expect(mediaResponse.status).toBe(200);
    expect(mediaResponse.headers.get("content-type")).toBe("image/webp");
    expect(mediaResponse.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    expect(mediaResponse.headers.get("x-content-type-options")).toBe("nosniff");
    expect(mediaResponse.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
    expect(mediaResponse.headers.get("cross-origin-resource-policy")).toBe("same-origin");
    const etag = mediaResponse.headers.get("etag");
    expect(etag).toBe(`"${createHash("sha256").update(storedBytes).digest("hex")}"`);
    const servedBytes = Buffer.from(await mediaResponse.arrayBuffer());
    expect(servedBytes.equals(storedBytes)).toBe(true);
    const notModified = await page(`/media/${jpegId}`, { "if-none-match": etag! });
    expect(notModified.status).toBe(304);
    expect(notModified.headers.get("etag")).toBe(etag);
    expect((await notModified.arrayBuffer()).byteLength).toBe(0);
    const expectedAlt = {
      fa: "تصویر آزمایشی",
      en: "Synthetic uploaded image",
      ar: "صورة اختبار",
    } as const;
    for (const locale of LOCALES) {
      const detail = await page(`/${locale}/work/${slug}`);
      const html = await detail.text();
      expect(html).toContain(`/media/${jpegId}`);
      expect(html).toContain(expectedAlt[locale]);
    }

    // Unpublished drafts and deleted records lose public media access.
    const unpublished = await adminJson(session, `/admin/api/portfolio/${itemId}`, {
      method: "PATCH",
      json: portfolioPayload({ status: "draft", slug, mediaIds: [jpegId] }),
    });
    expect(unpublished.response.status).toBe(200);
    expect((await page(`/media/${jpegId}`)).status).toBe(404);
    expect((await page(`/en/work/${slug}`)).status).toBe(404);
    const deleted = await adminJson(session, `/admin/api/portfolio/${itemId}`, { method: "DELETE" });
    expect(deleted.response.status).toBe(200);
    expect((await page(`/media/${jpegId}`)).status).toBe(404);
    expect((await page(`/media/${pngId}`)).status).toBe(404);
    const invalidMediaId = await page("/media/not-a-uuid");
    expect(invalidMediaId.status).toBe(404);
  }, 180000);

  it("manages localized team records with draft privacy, validation, ordering and team media", async () => {
    const session = await createSession();
    const marker = "Synthetic Draft Team Marker 91bd";
    const draft = await adminJson<{ item: { id: string; status: string } }>(session, "/admin/api/team", {
      json: teamPayload({
        status: "draft",
        name: localized("", `${marker} Name`, ""),
        role: localized("", "Synthetic Draft Role", ""),
      }),
    });
    expect(draft.response.status).toBe(201);
    const memberId = draft.body!.item.id;
    for (const locale of LOCALES) {
      for (const path of [`/${locale}`, `/${locale}/about`, `/${locale}/work`]) {
        const html = await (await page(path)).text();
        expect(html, path).not.toContain(marker);
        expect(html).not.toContain("Synthetic Draft Role");
      }
    }

    const incomplete = await adminJson(session, `/admin/api/team/${memberId}`, {
      method: "PATCH",
      json: teamPayload({ status: "published", name: localized("", `${marker} Name`, "") }),
    });
    expect(incomplete.response.status).toBe(422);
    const badProfile = await adminJson(session, `/admin/api/team/${memberId}`, {
      method: "PATCH",
      json: teamPayload({ profileUrl: "http://example.com/not-https" }),
    });
    expect(badProfile.response.status).toBe(422);
    const missingImage = await adminJson(session, `/admin/api/team/${memberId}`, {
      method: "PATCH",
      json: teamPayload({ imageMediaId: randomUUID() }),
    });
    expect(missingImage.response.status).toBe(422);
    expect(missingImage.body?.error?.code).toBe("invalid_reference");

    const imageInput = await sharp({
      create: { width: 240, height: 240, channels: 3, background: { r: 30, g: 140, b: 160 } },
    }).webp().toBuffer();
    const imageUpload = await uploadImage(session, imageInput, {
      filename: "member.webp", type: "image/webp", alt: { en: "Synthetic team portrait" },
    });
    expect(imageUpload.response.status).toBe(201);
    const imageId = imageUpload.body!.asset!.id;

    const memberOne = teamPayload({
      status: "published",
      name: localized("عضو یکم", "Synthetic Team One", "العضو الأول"),
      role: localized("نقش یکم", "Synthetic Engineer", "مهندس تجريبي"),
      imageMediaId: imageId,
      profileUrl: "https://example.com/synthetic-team-one",
    });
    const publishedOne = await adminJson(session, `/admin/api/team/${memberId}`, { method: "PATCH", json: memberOne });
    expect(publishedOne.response.status).toBe(200);
    expect((await page(`/media/${imageId}`)).status).toBe(200);
    for (const locale of LOCALES) {
      const html = await (await page(`/${locale}/about`)).text();
      expect(html).toContain(memberOne.name[locale]);
      expect(html).toContain(memberOne.role[locale]);
      expect(html).toContain("https://example.com/synthetic-team-one");
      expect(html).toContain(`/media/${imageId}`);
      expect(html).toContain("Synthetic team portrait");
    }

    const second = await adminJson<{ item: { id: string } }>(session, "/admin/api/team", {
      json: teamPayload({
        status: "published",
        name: localized("عضو دوم", "Synthetic Team Two", "العضو الثاني"),
        role: localized("نقش دوم", "Synthetic Designer", "مصمم تجريبي"),
      }),
    });
    expect(second.response.status).toBe(201);
    const secondId = second.body!.item.id;
    const staleReorder = await adminJson(session, "/admin/api/reorder", { json: { entity: "team", ids: [memberId] } });
    expect(staleReorder.response.status).toBe(409);
    const reordered = await adminJson(session, "/admin/api/reorder", {
      json: { entity: "team", ids: [secondId, memberId] },
    });
    expect(reordered.response.status).toBe(200);
    const afterOrder = await adminJson<{ items: Array<{ id: string }> }>(session, "/admin/api/team");
    expect(afterOrder.body!.items.map((item) => item.id)).toEqual([secondId, memberId]);
    const aboutEn = await (await page("/en/about")).text();
    expect(aboutEn.indexOf("Synthetic Team Two")).toBeLessThan(aboutEn.indexOf("Synthetic Team One"));

    const unpublishOne = await adminJson(session, `/admin/api/team/${memberId}`, {
      method: "PATCH", json: { ...memberOne, status: "draft" },
    });
    expect(unpublishOne.response.status).toBe(200);
    expect((await page(`/media/${imageId}`)).status).toBe(404);
    const aboutWithoutOne = await (await page("/en/about")).text();
    expect(aboutWithoutOne).not.toContain("Synthetic Team One");
    expect(aboutWithoutOne).toContain("Synthetic Team Two");

    for (const id of [memberId, secondId]) {
      const deleted = await adminJson(session, `/admin/api/team/${id}`, { method: "DELETE" });
      expect(deleted.response.status).toBe(200);
    }
    const finalAbout = await (await page("/en/about")).text();
    expect(finalAbout).not.toContain("Synthetic Team Two");
    expect((await page(`/media/${imageId}`)).status).toBe(404);
  }, 180000);

  it("manages contact channels, preserves approved email visibility and validates/reorders channels", async () => {
    const session = await createSession();
    const seedEmail = "echodevs.team@gmail.com";
    for (const locale of LOCALES) {
      const contactHtml = await (await page(`/${locale}/contact`)).text();
      expect(contactHtml).toContain(seedEmail);
      expect(contactHtml).toContain(`mailto:${seedEmail}`);
      const homeHtml = await (await page(`/${locale}`)).text();
      expect(homeHtml).toContain(seedEmail);
    }

    const draftContactValue = "synthetic-draft-contact@example.invalid";
    const draftLabel = "Synthetic Draft Contact";
    const draft = await adminJson<{ item: { id: string } }>(session, "/admin/api/contacts", {
      json: contactPayload({
        status: "draft", kind: "email", value: draftContactValue,
        label: localized(draftLabel, draftLabel, draftLabel),
      }),
    });
    expect(draft.response.status).toBe(201);
    const draftId = draft.body!.item.id;
    for (const locale of LOCALES) {
      for (const path of [`/${locale}`, `/${locale}/contact`]) {
        const html = await (await page(path)).text();
        expect(html).not.toContain(draftContactValue);
        expect(html).not.toContain(draftLabel);
      }
    }

    for (const invalidPayload of [
      contactPayload({ kind: "email", value: "not-an-email" }),
      contactPayload({ kind: "phone", value: "09123456789" }),
      contactPayload({ kind: "link", value: "http://example.com/insecure" }),
      contactPayload({ kind: "link", value: "javascript:alert(1)" }),
      contactPayload({ status: "published", label: localized("", "", "هاتف") }),
      { ...contactPayload(), extra: "field" },
    ]) {
      const invalid = await adminJson(session, "/admin/api/contacts", { json: invalidPayload });
      expect(invalid.response.status).toBe(422);
      expect(invalid.body?.error?.code).toBe("invalid_input");
    }

    const publishDraft = await adminJson(session, `/admin/api/contacts/${draftId}`, {
      method: "PATCH",
      json: contactPayload({
        status: "published", kind: "email", value: draftContactValue,
        label: localized("ایمیل آزمایشی", draftLabel, "بريد تجريبي"),
      }),
    });
    expect(publishDraft.response.status).toBe(200);
    expect(await (await page("/en/contact")).text()).toContain(`mailto:${draftContactValue}`);

    const phone = await adminJson<{ item: { id: string; value: string } }>(session, "/admin/api/contacts", {
      json: contactPayload({
        status: "published", kind: "phone", value: "+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹",
        label: localized("تلفن", "Phone", "هاتف"),
      }),
    });
    expect(phone.response.status).toBe(201);
    expect(phone.body!.item.value).toBe("+989123456789");
    const phoneId = phone.body!.item.id;
    const link = await adminJson<{ item: { id: string } }>(session, "/admin/api/contacts", {
      json: contactPayload({
        status: "published", kind: "link", value: "https://example.com/contact",
        label: localized("وب‌سایت", "Website", "الموقع"),
      }),
    });
    expect(link.response.status).toBe(201);
    const linkId = link.body!.item.id;
    const contactPage = await page("/en/contact");
    const contactHtml = await contactPage.text();
    expect(contactHtml).toContain("tel:+989123456789");
    expect(contactHtml).toContain('href="https://example.com/contact"');
    expect(contactHtml).toContain("target=\"_blank\"");
    expect(contactHtml).toContain("rel=\"noopener noreferrer\"");

    const listed = await adminJson<{ items: Array<{ id: string; value: string }> }>(session, "/admin/api/contacts");
    const seedId = listed.body!.items.find((item) => item.value === seedEmail)!.id;
    const reordered = await adminJson(session, "/admin/api/reorder", {
      json: { entity: "contacts", ids: [phoneId, linkId, draftId, seedId] },
    });
    expect(reordered.response.status).toBe(200);
    const afterOrder = await adminJson<{ items: Array<{ id: string }> }>(session, "/admin/api/contacts");
    expect(afterOrder.body!.items.map((item) => item.id)).toEqual([phoneId, linkId, draftId, seedId]);
    const orderedHtml = await (await page("/en/contact")).text();
    expect(orderedHtml.indexOf("tel:+989123456789"))
      .toBeLessThan(orderedHtml.indexOf("https://example.com/contact"));
    const stale = await adminJson(session, "/admin/api/reorder", { json: { entity: "contacts", ids: [phoneId] } });
    expect(stale.response.status).toBe(409);

    const unpublishPhone = await adminJson(session, `/admin/api/contacts/${phoneId}`, {
      method: "PATCH",
      json: contactPayload({ status: "draft", kind: "phone", value: "+989123456789", label: localized("تلفن", "Phone", "هاتف") }),
    });
    expect(unpublishPhone.response.status).toBe(200);
    expect(await (await page("/en/contact")).text()).not.toContain("tel:+989123456789");
    for (const id of [draftId, phoneId, linkId]) {
      const deleted = await adminJson(session, `/admin/api/contacts/${id}`, { method: "DELETE" });
      expect(deleted.response.status).toBe(200);
    }
    const finalContact = await (await page("/en/contact")).text();
    expect(finalContact).toContain(`mailto:${seedEmail}`);
    expect(finalContact).not.toContain(draftContactValue);
    expect(finalContact).not.toContain("https://example.com/contact");
  }, 180000);

  it("keeps inquiry submission working while public readback and admin/content roles remain isolated", async () => {
    const session = await createSession();
    const inquiryBody = {
      fullName: "Synthetic HTTP Content Inquiry",
      email: "content-inquiry@example.invalid",
      service: "website",
      description: "Synthetic inquiry during content admin validation only.",
      locale: "en",
      sourcePage: "/en",
    };
    const submitted = await fetch(previewOrigin + "/api/inquiries", {
      method: "POST",
      headers: {
        origin: previewOrigin,
        "content-type": "application/json",
        "idempotency-key": randomUUID(),
      },
      body: JSON.stringify(inquiryBody),
      signal: AbortSignal.timeout(15000),
    });
    expect(submitted.status).toBe(201);
    expect(submitted.headers.get("cache-control")).toBe("no-store");
    const saved = await submitted.json() as { reference: string; replayed: boolean };
    expect(saved.replayed).toBe(false);
    expect(saved.reference).toMatch(/^[0-9a-f-]{36}$/u);
    const row = (await owner.query("SELECT full_name, email, locale, source_page FROM inquiries WHERE id=$1", [saved.reference])).rows[0];
    expect(row).toEqual({
      full_name: inquiryBody.fullName,
      email: inquiryBody.email,
      locale: inquiryBody.locale,
      source_page: inquiryBody.sourcePage,
    });

    for (const path of ["/api/inquiries", `/api/inquiries/${saved.reference}`]) {
      const response = await page(path);
      expect([404, 405]).toContain(response.status);
      const text = await response.text();
      expect(text).not.toContain(inquiryBody.email);
      expect(text).not.toContain(inquiryBody.fullName);
    }
    const adminUnknown = await page("/admin/api/inquiries", { cookie: session.cookie });
    expect([401, 404]).toContain(adminUnknown.status);
    expect(await adminUnknown.text()).not.toContain(inquiryBody.email);
    const adminPortfolio = await getJson("/admin/api/portfolio", { cookie: session.cookie });
    expect(JSON.stringify(adminPortfolio.body)).not.toContain(inquiryBody.email);

    // Independent operator readback still works with a dedicated least-privilege login.
    const socketDir = new URL(process.env.TEST_OWNER_DATABASE_URL!).searchParams.get("host")!;
    const privateDir = await mkdtemp(resolve(socketDir, "../content-readback-"));
    const outputPath = resolve(privateDir, "inquiry.json");
    const roleName = "echo_test_content_reader_login";
    const readerPassword = randomBytes(24).toString("hex");
    try {
      await owner.query("DROP ROLE IF EXISTS echo_test_content_reader_login");
      await owner.query(`CREATE ROLE ${roleName} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD '${readerPassword}'`);
      await owner.query(`GRANT echo_inquiry_reader TO ${roleName}`);
      const readerUrl = new URL(process.env.DATABASE_URL!);
      readerUrl.username = roleName;
      readerUrl.password = readerPassword;
      const result = spawnSync(process.execPath, [
        "scripts/inquiry-ops.mjs", "show", "--id", saved.reference, "--acknowledge-pii", "--out", outputPath,
      ], {
        env: { ...process.env, OPERATOR_DATABASE_URL: readerUrl.toString(), ERASURE_DATABASE_URL: "", BACKUP_DATABASE_URL: "", RESTORE_DATABASE_URL: "" },
        encoding: "utf8",
        timeout: 15000,
      });
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).not.toContain(inquiryBody.email);
      expect(result.stdout).not.toContain(inquiryBody.fullName);
      const detail = JSON.parse(await readFile(outputPath, "utf8")) as { inquiry: { email: string; full_name: string } };
      expect(detail.inquiry.email).toBe(inquiryBody.email);
      expect(detail.inquiry.full_name).toBe(inquiryBody.fullName);
      await access(outputPath);
      expect((await adminJson(session, "/admin/api/team")).response.status).toBe(200);
    } finally {
      await rm(privateDir, { recursive: true, force: true });
      await owner.query("DROP ROLE IF EXISTS echo_test_content_reader_login").catch(() => {});
    }
    await owner.query("TRUNCATE inquiries CASCADE; TRUNCATE inquiry_rate_limit; TRUNCATE inquiry_network_limit;");
  }, 120000);
});
