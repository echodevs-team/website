import pg from "pg";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../src/lib/admin/password.mjs";
import { contentDbOptions } from "../src/lib/db/managed-tls.mjs";

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function normalizeEmail(raw) {
  const email = (raw ?? "").trim().toLowerCase();
  if (email.length > 254 || !emailPattern.test(email)) throw new Error("Invalid email address");
  return email;
}

async function readPassword() {
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(chunk);
    const line = Buffer.concat(chunks).toString("utf8").split(/\r?\n/)[0] ?? "";
    if (!line) throw new Error("Password required on stdin");
    return line;
  }
  process.stderr.write("Password (12-200 chars, hidden): ");
  process.stdin.setRawMode(true);
  process.stdin.resume();
  return await new Promise((resolve, reject) => {
    let value = "";
    const finish = (error) => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
      process.stderr.write("\n");
      if (error) reject(error); else resolve(value);
    };
    const onData = (chunk) => {
      const text = chunk.toString("utf8");
      for (const char of text) {
        if (char === "\u0003") { finish(new Error("Canceled")); return; }
        if (char === "\r" || char === "\n") { finish(); return; }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else if (char >= " ") value += char;
      }
    };
    process.stdin.on("data", onData);
  });
}

async function main() {
  const [command, rawEmail] = process.argv.slice(2);
  if (!["create", "reset-password", "disable", "enable", "list"].includes(command ?? "")) {
    throw new Error("Usage: admin-account.mjs <create|reset-password|disable|enable|list> [email] (password on stdin for create/reset-password)");
  }
  if (!process.env.ADMIN_DATABASE_URL) throw new Error("ADMIN_DATABASE_URL is required");
  const connection = contentDbOptions(process.env.ADMIN_DATABASE_URL, {
    mode: process.env.ADMIN_DATABASE_MODE,
    host: process.env.ADMIN_DB_TLS_HOST, caFile: process.env.ADMIN_DB_TLS_CA_FILE,
  });
  const client = new pg.Client({ ...connection, connectionTimeoutMillis: 3000, statement_timeout: 5000 });
  await client.connect().catch(async (error) => { await client.end(); throw error; });
  try {
    if (command === "list") {
      const result = await client.query("SELECT email, disabled_at IS NOT NULL AS disabled FROM admin_users ORDER BY email");
      for (const row of result.rows) console.log(`${row.email}\t${row.disabled ? "disabled" : "active"}`);
      return;
    }
    const email = normalizeEmail(rawEmail);
    if (command === "create") {
      const password = await readPassword();
      if (password.length < 12 || password.length > 200) throw new Error("Password must be 12-200 characters");
      const hash = await hashPassword(password);
      await client.query("INSERT INTO admin_users(email, password_hash) VALUES($1,$2)", [email, hash]);
      console.log(`Admin account created: ${email}`);
    } else if (command === "reset-password") {
      const password = await readPassword();
      if (password.length < 12 || password.length > 200) throw new Error("Password must be 12-200 characters");
      const hash = await hashPassword(password);
      await client.query("BEGIN");
      const result = await client.query("UPDATE admin_users SET password_hash=$2, updated_at=now() WHERE email=$1 RETURNING id", [email, hash]);
      if (!result.rowCount) throw new Error("Admin account not found");
      await client.query("DELETE FROM admin_sessions WHERE user_id=$1", [result.rows[0].id]);
      await client.query("COMMIT");
      console.log(`Password reset and sessions revoked: ${email}`);
    } else if (command === "disable") {
      await client.query("BEGIN");
      const result = await client.query("UPDATE admin_users SET disabled_at=now(), updated_at=now() WHERE email=$1 RETURNING id", [email]);
      if (!result.rowCount) throw new Error("Admin account not found");
      await client.query("DELETE FROM admin_sessions WHERE user_id=$1", [result.rows[0].id]);
      await client.query("COMMIT");
      console.log(`Admin account disabled: ${email}`);
    } else if (command === "enable") {
      const result = await client.query("UPDATE admin_users SET disabled_at=NULL, updated_at=now() WHERE email=$1 RETURNING id", [email]);
      if (!result.rowCount) throw new Error("Admin account not found");
      console.log(`Admin account enabled: ${email}`);
    }
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { await main(); }
  catch (error) {
    // Statements may contain database detail; keep operator output generic except known input errors.
    const message = error instanceof Error && /^(Invalid|Password|Admin account|Usage|ADMIN_DATABASE_URL)/.test(error.message)
      ? error.message : "Admin account operation failed (details withheld)";
    console.error(message);
    process.exitCode = 1;
  }
}
