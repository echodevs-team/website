import "server-only";
import { Pool, type PoolConfig } from "pg";
import { managedTlsOptions } from "./managed-tls.mjs";

let inquiryPoolInstance: Pool | undefined;
let contentPoolInstance: Pool | undefined;
let adminPoolInstance: Pool | undefined;

function makePool(connection: PoolConfig, limits: { max: number; statementTimeout: number }) {
  const instance = new Pool({
    ...connection,
    max: limits.max,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
    statement_timeout: limits.statementTimeout,
    lock_timeout: 2000,
    idle_in_transaction_session_timeout: 5000,
    query_timeout: limits.statementTimeout + 2000,
    allowExitOnIdle: true,
  });
  // Idle connection failures must not crash Node or print connection details.
  instance.on("error", () => {});
  return instance;
}

/** Inquiry persistence keeps its own least-privilege login and strict timeouts. */
export function createInquiryPool(connectionString: string) {
  return makePool({ connectionString }, { max: 4, statementTimeout: 3000 });
}
export function getInquiryPool() {
  if (!process.env.DATABASE_URL) throw new Error("Storage unavailable");
  if (process.env.INQUIRY_DATABASE_MODE === "managed-tls") {
    inquiryPoolInstance ??= makePool(managedTlsOptions(process.env.DATABASE_URL, {
      host: process.env.INQUIRY_DB_TLS_HOST, caFile: process.env.INQUIRY_DB_TLS_CA_FILE,
    }), { max: 4, statementTimeout: 3000 });
  } else {
    if (process.env.INQUIRY_DATABASE_MODE) throw new Error("Storage unavailable");
    inquiryPoolInstance ??= createInquiryPool(process.env.DATABASE_URL);
  }
  return inquiryPoolInstance;
}

/** Public content reads use a SELECT-only login over published views. */
export function createContentPool(connectionString: string) {
  return makePool({ connectionString }, { max: 4, statementTimeout: 4000 });
}
export function getContentPool() {
  if (!process.env.CONTENT_DATABASE_URL) throw new Error("Content storage unavailable");
  if (process.env.CONTENT_DATABASE_MODE === "managed-tls") {
    contentPoolInstance ??= makePool(managedTlsOptions(process.env.CONTENT_DATABASE_URL, {
      host: process.env.CONTENT_DB_TLS_HOST, caFile: process.env.CONTENT_DB_TLS_CA_FILE,
    }), { max: 4, statementTimeout: 4000 });
  } else {
    if (process.env.CONTENT_DATABASE_MODE) throw new Error("Content storage unavailable");
    contentPoolInstance ??= createContentPool(process.env.CONTENT_DATABASE_URL);
  }
  return contentPoolInstance;
}

/** Admin mutations use a separate login that cannot read inquiry records. */
export function createAdminPool(connectionString: string) {
  return makePool({ connectionString }, { max: 3, statementTimeout: 8000 });
}
export function getAdminPool() {
  if (!process.env.ADMIN_DATABASE_URL) throw new Error("Admin storage unavailable");
  if (process.env.ADMIN_DATABASE_MODE === "managed-tls") {
    adminPoolInstance ??= makePool(managedTlsOptions(process.env.ADMIN_DATABASE_URL, {
      host: process.env.ADMIN_DB_TLS_HOST, caFile: process.env.ADMIN_DB_TLS_CA_FILE,
    }), { max: 3, statementTimeout: 8000 });
  } else {
    if (process.env.ADMIN_DATABASE_MODE) throw new Error("Admin storage unavailable");
    adminPoolInstance ??= createAdminPool(process.env.ADMIN_DATABASE_URL);
  }
  return adminPoolInstance;
}
