import pg from "pg";
import { fileURLToPath } from "node:url";
import { contentDbOptions } from "../src/lib/db/managed-tls.mjs";

// Capability groups for the content-management boundary. These roles are
// NOLOGIN groups; assign membership only to dedicated logins. Neither group has
// any privilege on inquiry tables, submission metadata or schema_migrations.
export const contentReaderViews = [
  "published_portfolio",
  "published_portfolio_media",
  "published_team_members",
  "published_contact_channels",
  "published_media",
];
export const contentAdminTables = [
  "media_assets",
  "team_members",
  "portfolio_items",
  "portfolio_media",
  "contact_channels",
  "admin_users",
  "admin_sessions",
  "admin_login_attempts",
];

export async function provisionContentRoles(connectionString, tls) {
  if (!connectionString) throw new Error("Owner configuration required");
  const connection = contentDbOptions(connectionString, tls);
  const client = new pg.Client({ ...connection, connectionTimeoutMillis: 3000, statement_timeout: 5000 });
  await client.connect().catch(async (error) => { await client.end(); throw error; });
  try {
    await client.query("BEGIN; SELECT pg_advisory_xact_lock(734903)");
    for (const role of ["echo_content_reader", "echo_content_admin"]) {
      const existing = await client.query(
        "SELECT rolcanlogin,rolsuper,rolcreaterole,rolcreatedb,rolbypassrls FROM pg_roles WHERE rolname=$1",
        [role],
      );
      if (existing.rowCount) {
        if (Object.values(existing.rows[0]).some(Boolean)) throw new Error("Conflicting capability role");
      } else {
        await client.query(`CREATE ROLE ${role} NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`);
      }
      await client.query(`GRANT USAGE ON SCHEMA public TO ${role}; REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ${role}`);
    }
    await client.query(`REVOKE ALL ON TABLE ${contentReaderViews.join(", ")} FROM PUBLIC`);
    await client.query(`REVOKE ALL ON TABLE ${contentAdminTables.join(", ")} FROM PUBLIC`);
    await client.query(`GRANT SELECT ON ${contentReaderViews.join(", ")} TO echo_content_reader`);
    await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ${contentAdminTables.join(", ")} TO echo_content_admin`);
    const db = (await client.query("SELECT current_database() AS name")).rows[0].name;
    await client.query(
      `GRANT CONNECT ON DATABASE "${db.replaceAll('"', '""')}" TO echo_content_reader,echo_content_admin`,
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await provisionContentRoles(process.env.MIGRATION_DATABASE_URL, {
      mode: process.env.MIGRATION_DATABASE_MODE,
      host: process.env.MIGRATION_DB_TLS_HOST, caFile: process.env.MIGRATION_DB_TLS_CA_FILE,
    });
    console.log("Content capability groups provisioned; no operator login or membership created");
  } catch {
    console.error("Content capability provisioning failed (details withheld)");
    process.exitCode = 1;
  }
}
