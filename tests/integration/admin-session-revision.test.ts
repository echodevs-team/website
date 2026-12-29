import { randomUUID } from "node:crypto";
import pg, { type PoolClient } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createAdminSession } from "../../src/lib/admin/auth";
import { hashPassword } from "../../src/lib/admin/password.mjs";

let owner: pg.Pool;
let admin: pg.Pool;
let initialHash: string;
let replacementHash: string;

beforeAll(async () => {
  const ownerUrl = process.env.TEST_OWNER_DATABASE_URL;
  const adminUrl = process.env.ADMIN_DATABASE_URL;
  if (process.env.ECHO_DISPOSABLE_DB !== "echo_test" || !ownerUrl || !adminUrl) throw new Error("Disposable test runner required");
  const socket = (url: string) => new URL(url).searchParams.get("host");
  if (!socket(ownerUrl)?.includes("/.local/test-pg-") || socket(ownerUrl) !== socket(adminUrl)
    || [ownerUrl, adminUrl].some((url) => new URL(url).pathname !== "/echo_test")) throw new Error("Disposable test runner required");
  owner = new pg.Pool({ connectionString: ownerUrl, max: 2 });
  admin = new pg.Pool({ connectionString: adminUrl, max: 3, statement_timeout: 10000 });
  [initialHash, replacementHash] = await Promise.all([
    hashPassword("synthetic session fixture baseline"), hashPassword("synthetic session fixture replacement"),
  ]);
});

afterAll(async () => { await Promise.all([owner?.end(), admin?.end()]); });

async function fixture(test: (id: string) => Promise<void>) {
  const { rows: [{ id }] } = await owner.query(
    "INSERT INTO admin_users(email, password_hash) VALUES($1,$2) RETURNING id",
    [`revision-${randomUUID()}@example.invalid`, initialHash],
  );
  try { await test(id); }
  finally { await owner.query("DELETE FROM admin_users WHERE id=$1", [id]); }
}

async function snapshot(id: string) {
  const { rows: [row] } = await admin.query<{ id: string; authRevision: string }>(
    `SELECT id, auth_revision AS "authRevision" FROM admin_users WHERE id=$1`, [id],
  );
  return row;
}

async function countSessions(id: string) {
  const { rows: [{ count }] } = await owner.query("SELECT count(*)::int AS count FROM admin_sessions WHERE user_id=$1", [id]);
  return count as number;
}

async function pid(db: PoolClient) {
  const { rows: [row] } = await db.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
  return row.pid;
}

async function expectBlocked(waiters: number[], blocker: number) {
  // Progress is observed in PostgreSQL, not inferred from a sleep.
  await vi.waitFor(async () => {
    const result = await owner.query<{ blocked: boolean }>(
      "SELECT bool_and($2 = ANY(pg_blocking_pids(p)) OR pg_blocking_pids(p) && $1::int[]) AS blocked FROM unnest($1::int[]) p",
      [waiters, blocker],
    );
    expect(result.rows[0].blocked, "session/account row-lock barrier was not reached").toBe(true);
  }, { timeout: 5000 });
}

async function disable(db: PoolClient, id: string) {
  await db.query("UPDATE admin_users SET disabled_at=now() WHERE id=$1", [id]);
}

describe("admin session revision and transaction invariants", () => {
  it.each(["reset", "disable", "disable/enable"])("does not issue from a superseded revision after %s commits", async (change) => {
    await fixture(async (id) => {
      const verified = await snapshot(id);
      expect(Boolean(await createAdminSession(admin, verified))).toBe(true);
      const mutator = await admin.connect();
      const issuers: PoolClient[] = [];
      let pending: Promise<PromiseSettledResult<Awaited<ReturnType<typeof createAdminSession>>>[]> | undefined;
      try {
        issuers.push(await admin.connect());
        issuers.push(await admin.connect());
        const [blocker, ...waiters] = await Promise.all([mutator, ...issuers].map(pid));
        await mutator.query("BEGIN");
        if (change === "reset") {
          await mutator.query("UPDATE admin_users SET password_hash=$2 WHERE id=$1", [id, replacementHash]);
        } else {
          await disable(mutator, id);
          if (change === "disable/enable") await mutator.query("UPDATE admin_users SET disabled_at=NULL WHERE id=$1", [id]);
        }
        pending = Promise.allSettled(issuers.map((issuer) => createAdminSession(issuer, verified)));
        await expectBlocked(waiters, blocker);
        await mutator.query("COMMIT");
        expect((await pending).every((item) => item.status === "fulfilled" && item.value === null)).toBe(true);
      } finally {
        await mutator.query("ROLLBACK");
        await pending;
        mutator.release();
        for (const issuer of issuers) issuer.release();
      }
      expect(await countSessions(id)).toBe(0);
      const current = await snapshot(id);
      expect(current.authRevision === verified.authRevision).toBe(false);
      expect(Boolean(await createAdminSession(admin, current))).toBe(change !== "disable");
    });
  });

  it("revokes an issuance that commits before the waiting account update", async () => {
    await fixture(async (id) => {
      const verified = await snapshot(id);
      const issuer = await admin.connect();
      const mutator = await admin.connect();
      let mutation: Promise<PromiseSettledResult<void>[]> | undefined;
      try {
        await issuer.query("BEGIN");
        expect(Boolean(await createAdminSession(issuer, verified))).toBe(true);
        const [blocker, waiter] = await Promise.all([pid(issuer), pid(mutator)]);
        mutation = Promise.allSettled([disable(mutator, id)]);
        await expectBlocked([waiter], blocker);
        await issuer.query("COMMIT");
        expect((await mutation)[0].status).toBe("fulfilled");
      } finally {
        await issuer.query("ROLLBACK");
        await mutation;
        issuer.release();
        mutator.release();
      }
      expect(await countSessions(id)).toBe(0);
    });
  });

  it("rolls back revision rotation and session deletion together", async () => {
    await fixture(async (id) => {
      const verified = await snapshot(id);
      expect(Boolean(await createAdminSession(admin, verified))).toBe(true);
      const mutator = await admin.connect();
      try {
        await mutator.query("BEGIN");
        await disable(mutator, id);
        expect((await mutator.query("SELECT 1 FROM admin_sessions WHERE user_id=$1", [id])).rowCount).toBe(0);
      } finally {
        await mutator.query("ROLLBACK");
        mutator.release();
      }
      expect((await snapshot(id)).authRevision === verified.authRevision).toBe(true);
      expect(await countSessions(id)).toBe(1);
      expect(Boolean(await createAdminSession(admin, verified))).toBe(true);
      expect(await countSessions(id)).toBe(2);
    });
  });
});
