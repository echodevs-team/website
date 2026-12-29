import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg, { Pool } from "pg";
import { hashPassword } from "../../src/lib/admin/password.mjs";

const upgradeDatabase = "echo_content_upgrade";

function withDatabase(url: string, database: string) {
  const target = new URL(url);
  target.pathname = `/${database}`;
  return target.toString();
}

const migrationFiles = ["001_inquiries.sql", "002_network_limits.sql", "003_content_admin.sql", "004_admin_session_revision.sql"];

const views = [
  "published_portfolio",
  "published_portfolio_media",
  "published_team_members",
  "published_contact_channels",
  "published_media",
];
const contentTables = [
  "media_assets", "team_members", "portfolio_items", "portfolio_media",
  "contact_channels", "admin_users", "admin_sessions", "admin_login_attempts",
];
const inquiryTables = ["inquiries", "inquiry_submissions", "inquiry_rate_limit", "inquiry_network_limit", "schema_migrations"];

let owner: Pool;
let upgradeOwner: pg.Client;
let reader: pg.Client;
let admin: pg.Client;
let app: pg.Client;
let upgradeOwnerUrl: string;
const reference = randomUUID();
const submissionKey = randomUUID();
const networkKey = "d".repeat(64);
const inquiryFixture = {
  fullName: "Synthetic Upgrade فارسی العربية",
  email: "upgrade-only@example.invalid",
  phone: "+442079460018",
  service: "website",
  timeline: "Synthetic timeline",
  description: "Synthetic pre-003 inquiry preserved by additive migration.",
  locale: "fa",
  sourcePage: "/fa",
  status: "new",
};

function migrateEnv() {
  return { ...process.env, MIGRATION_DATABASE_URL: upgradeOwnerUrl };
}

function runScript(script: string, { verify = false } = {}) {
  return execFileSync(process.execPath, [script, ...(verify ? ["--verify"] : [])], {
    env: migrateEnv(),
    stdio: "pipe",
    encoding: "utf8",
  });
}

async function expectDenied(client: pg.Client, sql: string, code = "42501") {
  await expect(client.query(sql)).rejects.toMatchObject({ code });
}

beforeAll(async () => {
  const rawOwner = process.env.TEST_OWNER_DATABASE_URL;
  if (process.env.ECHO_DISPOSABLE_DB !== "echo_test" || !rawOwner) throw new Error("Disposable test runner required");
  const source = new URL(rawOwner);
  if (source.pathname !== "/echo_test" || !source.searchParams.get("host")?.includes("/.local/test-pg-")) {
    throw new Error("Disposable test runner required");
  }
  owner = new Pool({ connectionString: rawOwner, max: 1 });
  await owner.query(`DROP DATABASE IF EXISTS ${upgradeDatabase} WITH (FORCE)`);
  await owner.query(`CREATE DATABASE ${upgradeDatabase}`);

  upgradeOwnerUrl = withDatabase(rawOwner, upgradeDatabase);
  const readerUrl = withDatabase(process.env.CONTENT_DATABASE_URL!, upgradeDatabase);
  const adminUrl = withDatabase(process.env.ADMIN_DATABASE_URL!, upgradeDatabase);
  const appUrl = withDatabase(process.env.DATABASE_URL!, upgradeDatabase);

  const setup = new pg.Client({ connectionString: upgradeOwnerUrl });
  await setup.connect();
  try {
    // Reconstruct a database that predates 003 with only the inquiry schema,
    // matching migration history and containing disposable synthetic data.
    await setup.query(`CREATE TABLE schema_migrations (
      version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    for (const file of migrationFiles.slice(0, 2)) {
      const sql = readFileSync(`db/migrations/${file}`, "utf8");
      await setup.query(sql);
      await setup.query("INSERT INTO schema_migrations(version, checksum) VALUES($1,$2)", [
        file, createHash("sha256").update(sql).digest("hex"),
      ]);
    }
    await setup.query(
      `INSERT INTO inquiries(id, full_name, email, phone, service, timeline, description, locale, source_page, status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [reference, inquiryFixture.fullName, inquiryFixture.email, inquiryFixture.phone, inquiryFixture.service,
        inquiryFixture.timeline, inquiryFixture.description, inquiryFixture.locale, inquiryFixture.sourcePage, inquiryFixture.status],
    );
    await setup.query(
      "INSERT INTO inquiry_submissions(key, digest, inquiry_id, expires_at) VALUES($1,$2,$3,clock_timestamp()+interval '24 hours')",
      [submissionKey, "b".repeat(64), reference],
    );
    await setup.query(
      "INSERT INTO inquiry_rate_limit(key, window_start, attempts) VALUES('global', clock_timestamp(), 1)",
    );
    await setup.query(
      "INSERT INTO inquiry_network_limit(key, window_start, attempts, expires_at) VALUES($1, clock_timestamp(), 1, clock_timestamp()+interval '10 minutes')",
      [networkKey],
    );
    // 003 must not have been applied yet.
    expect((await setup.query("SELECT to_regclass('public.admin_users') AS table")).rows[0].table).toBeNull();
  } finally {
    await setup.end();
  }

  // The verifier refuses a pending migration before the upgrade.
  expect(() => runScript("scripts/migrate.mjs", { verify: true })).toThrow();

  runScript("scripts/migrate.mjs");
  expect(runScript("scripts/migrate.mjs", { verify: true })).toContain("Migrations verified");
  // Idempotent re-run does not duplicate seeds or modify data.
  runScript("scripts/migrate.mjs");
  runScript("scripts/provision-inquiry-roles.mjs");
  runScript("scripts/provision-content-roles.mjs");

  const ownerSetup = new pg.Client({ connectionString: upgradeOwnerUrl });
  await ownerSetup.connect();
  try {
    await ownerSetup.query(`
      REVOKE ALL ON DATABASE ${upgradeDatabase} FROM PUBLIC;
      GRANT CONNECT ON DATABASE ${upgradeDatabase} TO echo_app, echo_content, echo_admin;
      REVOKE CREATE ON SCHEMA public FROM PUBLIC;
      GRANT USAGE ON SCHEMA public TO echo_app, echo_content, echo_admin;
      REVOKE ALL ON ALL TABLES IN SCHEMA public FROM echo_app, echo_content, echo_admin;
      GRANT INSERT ON inquiries TO echo_app;
      GRANT SELECT, INSERT, UPDATE, DELETE ON inquiry_submissions TO echo_app;
      GRANT SELECT, INSERT, UPDATE ON inquiry_rate_limit TO echo_app;
      GRANT SELECT, INSERT, UPDATE, DELETE ON inquiry_network_limit TO echo_app;`);
  } finally {
    await ownerSetup.end();
  }

  upgradeOwner = new pg.Client({ connectionString: upgradeOwnerUrl });
  reader = new pg.Client({ connectionString: readerUrl });
  admin = new pg.Client({ connectionString: adminUrl });
  app = new pg.Client({ connectionString: appUrl });
  await Promise.all([upgradeOwner.connect(), reader.connect(), admin.connect(), app.connect()]);
});

afterAll(async () => {
  await Promise.all([upgradeOwner, reader, admin, app]
    .filter((client): client is pg.Client => Boolean(client))
    .map((client) => client.end().catch(() => {})));
  if (owner) {
    await owner.query(`DROP DATABASE IF EXISTS ${upgradeDatabase} WITH (FORCE)`).catch(() => {});
    await owner.end();
  }
});

describe("additive content migration upgrade and least-privilege roles", () => {
  it("upgrades a populated inquiry-only database without losing inquiry or replay records", async () => {
    const versions = (await upgradeOwner.query(
      "SELECT version FROM schema_migrations ORDER BY version",
    )).rows.map((row) => row.version);
    expect(versions).toEqual(migrationFiles);

    const inquiry = (await upgradeOwner.query("SELECT * FROM inquiries WHERE id=$1", [reference])).rows[0];
    expect(inquiry.full_name).toBe(inquiryFixture.fullName);
    expect(inquiry.email).toBe(inquiryFixture.email);
    expect(inquiry.description).toBe(inquiryFixture.description);
    expect(inquiry.locale).toBe(inquiryFixture.locale);
    expect(inquiry.source_page).toBe(inquiryFixture.sourcePage);
    expect(inquiry.status).toBe(inquiryFixture.status);
    const submission = (await upgradeOwner.query("SELECT * FROM inquiry_submissions WHERE key=$1", [submissionKey])).rows[0];
    expect(submission.inquiry_id).toBe(reference);
    expect(submission.digest).toBe("b".repeat(64));
    expect((await upgradeOwner.query("SELECT key FROM inquiry_rate_limit")).rows.map((row) => row.key)).toEqual(["global"]);
    expect((await upgradeOwner.query("SELECT key FROM inquiry_network_limit")).rows.map((row) => row.key)).toEqual([networkKey]);

    // Seeds exist exactly once, no default admin account was invented, and
    // the public views expose only the published records.
    const portfolio = (await reader.query("SELECT slug, kind FROM published_portfolio ORDER BY sort_order")).rows;
    expect(portfolio).toEqual([{ slug: "graphdesk", kind: "internal" }]);
    const contacts = (await reader.query("SELECT kind, value FROM published_contact_channels")).rows;
    expect(contacts).toEqual([{ kind: "email", value: "echodevs.team@gmail.com" }]);
    expect((await upgradeOwner.query("SELECT count(*)::int AS count FROM admin_users")).rows[0].count).toBe(0);
    expect((await upgradeOwner.query("SELECT count(*)::int AS count FROM portfolio_items")).rows[0].count).toBe(1);
    expect((await upgradeOwner.query("SELECT count(*)::int AS count FROM contact_channels")).rows[0].count).toBe(1);
  });

  it("provisions capability groups with no login, no superuser/bypassrls and only intended memberships", async () => {
    const roles = (await upgradeOwner.query(
      `SELECT rolname, rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls
       FROM pg_roles WHERE rolname IN ('echo_content_reader','echo_content_admin')
       ORDER BY rolname`,
    )).rows;
    expect(roles).toEqual([
      { rolname: "echo_content_admin", rolcanlogin: false, rolsuper: false, rolcreatedb: false, rolcreaterole: false, rolbypassrls: false },
      { rolname: "echo_content_reader", rolcanlogin: false, rolsuper: false, rolcreatedb: false, rolcreaterole: false, rolbypassrls: false },
    ]);
    const memberships = (await upgradeOwner.query(`
      SELECT r.rolname, m.rolname AS member
      FROM pg_auth_members am
      JOIN pg_roles r ON r.oid = am.roleid JOIN pg_roles m ON m.oid = am.member
      WHERE m.rolname IN ('echo_content','echo_admin','echo_app')
        AND r.rolname IN ('echo_content_reader','echo_content_admin')
      ORDER BY m.rolname, r.rolname`)).rows;
    expect(memberships).toEqual([
      { rolname: "echo_content_admin", member: "echo_admin" },
      { rolname: "echo_content_reader", member: "echo_content" },
    ]);
  });

  it("upgrades migration 003 accounts in place and revokes pre-revision sessions", async () => {
    const database = "echo_content_session_upgrade";
    await owner.query(`CREATE DATABASE ${database}`);
    const legacy = new pg.Client({ connectionString: withDatabase(process.env.TEST_OWNER_DATABASE_URL!, database) });
    try {
      await legacy.connect();
      await legacy.query(`CREATE TABLE schema_migrations (
        version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
      for (const file of migrationFiles.slice(0, 3)) {
        const sql = readFileSync(`db/migrations/${file}`, "utf8");
        await legacy.query(sql);
        await legacy.query("INSERT INTO schema_migrations(version, checksum) VALUES($1,$2)", [
          file, createHash("sha256").update(sql).digest("hex"),
        ]);
      }
      const passwordHash = await hashPassword("synthetic migration account phrase");
      const { rows: [{ id }] } = await legacy.query(
        "INSERT INTO admin_users(email, password_hash, disabled_at) VALUES($1,$2,now()) RETURNING id",
        ["session-upgrade@example.invalid", passwordHash],
      );
      await legacy.query(`INSERT INTO admin_sessions(token_hash,user_id,csrf_token,expires_at)
        VALUES(repeat('a',64),$1,repeat('b',32),now()+interval '1 hour')`, [id]);
      const env = { ...process.env, MIGRATION_DATABASE_URL: withDatabase(process.env.TEST_OWNER_DATABASE_URL!, database) };
      const migrate = (...args: string[]) => execFileSync(process.execPath, ["scripts/migrate.mjs", ...args], { env, stdio: "pipe", encoding: "utf8" });
      expect(migrate()).toContain("Migrations applied");
      expect(migrate("--verify")).toContain("Migrations verified");
      const account = await legacy.query(`SELECT id, password_hash=$2 AS hash_preserved,
        disabled_at IS NOT NULL AS disabled, auth_revision IS NOT NULL AS revision_set FROM admin_users WHERE id=$1`, [id, passwordHash]);
      expect(account.rows).toEqual([{ id, hash_preserved: true, disabled: true, revision_set: true }]);
      expect((await legacy.query("SELECT 1 FROM admin_sessions")).rowCount).toBe(0);
    } finally {
      await legacy.end();
      await owner.query(`DROP DATABASE ${database} WITH (FORCE)`);
    }
  });

  it("allows the public reader only SELECT on published views", async () => {
    expect((await reader.query("SELECT current_user")).rows[0].current_user).toBe("echo_content");
    for (const view of views) {
      await expect(reader.query(`SELECT * FROM ${view} LIMIT 1`)).resolves.toBeDefined();
    }
    for (const table of [...contentTables, ...inquiryTables]) {
      await expectDenied(reader, `SELECT * FROM ${table} LIMIT 1`);
    }
    await expectDenied(reader, "INSERT INTO media_assets(mime_type,width,height,byte_size,sha256,data) VALUES('image/webp',1,1,1,repeat('a',64),'\\x00')");
    await expectDenied(reader, "UPDATE portfolio_items SET title_en='x' WHERE slug='graphdesk'");
    await expectDenied(reader, "DELETE FROM contact_channels");
    await expectDenied(reader, "INSERT INTO inquiries(id,full_name,email,service,description,locale,source_page) VALUES(gen_random_uuid(),'Synthetic','reader@example.invalid','website','Synthetic denied insert attempt','en','/en')");
  });

  it("allows the admin role CRUD on content/admin tables while hiding drafts and denying inquiries", async () => {
    expect((await admin.query("SELECT current_user")).rows[0].current_user).toBe("echo_admin");
    const draftId = randomUUID();
    await admin.query(
      "INSERT INTO team_members(id, status, name_en) VALUES($1, 'draft', 'Synthetic Draft Only')",
      [draftId],
    );
    expect((await admin.query("SELECT status, name_en FROM team_members WHERE id=$1", [draftId])).rows).toEqual([
      { status: "draft", name_en: "Synthetic Draft Only" },
    ]);
    await expectDenied(admin, "SELECT * FROM published_team_members");
    expect((await reader.query("SELECT count(*)::int AS count FROM published_team_members WHERE id=$1", [draftId])).rows[0].count)
      .toBe(0);
    await admin.query(
      `UPDATE team_members SET status='published', name_fa='عضو', name_en='Member', name_ar='عضو', role_fa='نقش', role_en='Role', role_ar='دور' WHERE id=$1`,
      [draftId],
    );
    expect((await reader.query("SELECT name_en FROM published_team_members WHERE id=$1", [draftId])).rows).toEqual([{ name_en: "Member" }]);
    await admin.query("DELETE FROM team_members WHERE id=$1", [draftId]);

    for (const table of inquiryTables) {
      await expectDenied(admin, `SELECT * FROM ${table} LIMIT 1`);
    }
    await expectDenied(admin, "UPDATE inquiries SET status='closed'");
    await expectDenied(admin, "DELETE FROM inquiry_submissions");
  });

  it("keeps the inquiry writer unable to read content, admin or inquiry select data", async () => {
    expect((await app.query("SELECT current_user")).rows[0].current_user).toBe("echo_app");
    for (const table of [...views, ...contentTables]) {
      await expectDenied(app, `SELECT * FROM ${table} LIMIT 1`);
    }
    await expectDenied(app, "INSERT INTO contact_channels(kind, value) VALUES('email', 'app@example.invalid')");
    await expectDenied(app, "SELECT * FROM inquiries LIMIT 1");
    await expectDenied(app, "SELECT * FROM schema_migrations LIMIT 1");
    const writerReference = randomUUID();
    await expect(app.query(
      `INSERT INTO inquiries(id, full_name, email, service, description, locale, source_page)
       VALUES($1, 'Synthetic App Writer', 'app-writer@example.invalid', 'website', 'Synthetic inquiry written by app role after upgrade.', 'en', '/en')`,
      [writerReference],
    )).resolves.toMatchObject({ rowCount: 1 });
    expect((await upgradeOwner.query("SELECT count(*)::int AS count FROM inquiries WHERE id=$1", [writerReference])).rows[0].count).toBe(1);
  });
});
