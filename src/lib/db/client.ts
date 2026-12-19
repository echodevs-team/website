import "server-only";
import { Pool, type PoolConfig } from "pg";
import { managedTlsOptions } from "./managed-tls.mjs";

let pool: Pool | undefined;
export function createInquiryPool(connectionString: string) {
  return inquiryPool({ connectionString });
}
function inquiryPool(connection: PoolConfig) {
  const instance = new Pool({ ...connection, max: 4, connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000, statement_timeout: 3000, lock_timeout: 2000,
    idle_in_transaction_session_timeout: 5000, query_timeout: 5000, allowExitOnIdle: true });
  // Idle connection failures must not crash Node or print connection details.
  instance.on("error", () => {});
  return instance;
}
export function getInquiryPool() {
  if (!process.env.DATABASE_URL) throw new Error("Storage unavailable");
  if (process.env.INQUIRY_DATABASE_MODE === "managed-tls") {
    pool ??= inquiryPool(managedTlsOptions(process.env.DATABASE_URL, {
      host: process.env.INQUIRY_DB_TLS_HOST, caFile: process.env.INQUIRY_DB_TLS_CA_FILE,
    }));
  } else {
    if (process.env.INQUIRY_DATABASE_MODE) throw new Error("Storage unavailable");
    pool ??= createInquiryPool(process.env.DATABASE_URL);
  }
  return pool;
}
