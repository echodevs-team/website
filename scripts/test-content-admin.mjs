import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFile, rm } from "node:fs/promises";
import { startLocalPostgres } from "./local-postgres.mjs";

// Disposable PostgreSQL + production HTTP server for the content admin slice.
// Never reads externally supplied database settings or production credentials.
let cluster;
let child;
let interrupted = false;
const cancel = () => { interrupted = true; child?.kill("SIGTERM"); };
process.once("SIGINT", cancel); process.once("SIGTERM", cancel);
try {
  cluster = await startLocalPostgres({ test: true });
  if (interrupted) throw new Error("Canceled");
  const migrationOnly = process.argv.includes("--migration-only");
  const sessionsOnly = process.argv.includes("--sessions-only");
  child = spawn(process.execPath, [
    "node_modules/vitest/vitest.mjs", "run", "--config", "vitest.integration.config.ts",
    ...(migrationOnly
      ? ["tests/integration/content-migration-roles.test.ts"]
      : sessionsOnly
        ? ["tests/integration/admin-session-revision.test.ts"]
        : ["tests/integration/admin-session-revision.test.ts", "tests/integration/content-migration-roles.test.ts", "tests/integration/content-admin-http.test.ts"]),
  ], {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: cluster.appUrl,
      TEST_OWNER_DATABASE_URL: cluster.ownerUrl,
      CONTENT_DATABASE_URL: cluster.contentUrl,
      ADMIN_DATABASE_URL: cluster.adminUrl,
      ADMIN_ORIGIN: "http://127.0.0.1:3000",
      INQUIRIES_ENABLED: "true",
      INQUIRY_NETWORK_MODE: "loopback",
      INQUIRY_ORIGIN: "http://127.0.0.1:3000",
      INQUIRY_DIGEST_SECRET: randomBytes(32).toString("hex"),
      ECHO_DISPOSABLE_DB: cluster.database,
      ECHO_TEST_HTTP: "false",
      ECHO_TEST_CONTENT_HTTP: migrationOnly || sessionsOnly ? "false" : "true",
    },
  });
  const [code] = await once(child, "exit");
  process.exitCode = code ?? 1;
} catch {
  console.error("Disposable content-admin verification failed (connection details redacted)");
  process.exitCode = 1;
} finally {
  process.removeListener("SIGINT", cancel);
  process.removeListener("SIGTERM", cancel);
  if (cluster) {
    cluster.stop();
    const logs = await readFile(`${cluster.directory}/postgres.log`, "utf8");
    const markers = [
      "content-owner@example.invalid", "content-disabled@example.invalid",
      "Synthetic-Content-Owner-Pass-42!", "Synthetic-Content-Disabled-Pass-42!",
      "content-unknown@example.invalid", "content-rate-boundary@example.invalid",
      "Definitely-Wrong-Password-42!",
      "content-inquiry@example.invalid", "synthetic-draft-contact@example.invalid",
      "Synthetic Draft Secret", "Synthetic Draft Team Marker", "synthetic-exif-marker",
      "Synthetic Content Project", "upgrade-only@example.invalid",
      "session-upgrade@example.invalid", "session-lifecycle@example.invalid",
      "synthetic lifecycle original phrase", "synthetic lifecycle replacement phrase",
    ];
    if (/postgresql:\/\//u.test(logs) || markers.some((marker) => logs.includes(marker))) {
      console.error("Test database logging privacy check failed (contents withheld)");
      process.exitCode = 1;
    } else {
      console.log("PASS database log privacy check");
    }
    if (!cluster.directory.includes("/.local/test-pg-")) throw new Error("Unsafe cleanup path");
    await rm(cluster.directory, { recursive: true });
  }
}
