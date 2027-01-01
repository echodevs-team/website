import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { startLocalPostgres } from "./local-postgres.mjs";

// Test-only, short-lived certificates and credentials; nothing leaves loopback.
process.umask(0o077);
await mkdir(".local", { recursive: true, mode: 0o700 });
const directory = await mkdtemp(resolve(".local/test-content-tls-"));
const pem = (name) => join(directory, name);
const openssl = (...args) => execFileSync("openssl", args, { stdio: "ignore", timeout: 10000 });
const host = "localhost";
const config = { mode: "managed-tls", host, caFile: pem("ca.crt") };
let cases = 0;
let revision = 0;
let phase = "certificate setup";
let interrupted = false;
const cancel = () => { interrupted = true; };
process.once("SIGINT", cancel);
process.once("SIGTERM", cancel);
const checkInterrupted = () => { if (interrupted) throw new Error("Canceled"); };

function makeCa(name) {
  openssl("req", "-x509", "-newkey", "rsa:2048", "-noenc", "-days", "1", "-subj", `/CN=${name}`,
    "-addext", "basicConstraints=critical,CA:TRUE", "-keyout", pem(`${name}.key`), "-out", pem(`${name}.crt`));
}

async function newFixture(certificateHost) {
  const certificate = pem("server.crt");
  const key = pem("server.key");
  await writeFile(pem("server.ext"), `basicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:${certificateHost}\n`);
  openssl("req", "-new", "-newkey", "rsa:2048", "-noenc", "-subj", `/CN=${certificateHost}`,
    "-keyout", key, "-out", pem("server.csr"));
  openssl("x509", "-req", "-days", "1", "-in", pem("server.csr"), "-CA", config.caFile,
    "-CAkey", pem("ca.key"), "-CAcreateserial", "-extfile", pem("server.ext"), "-out", certificate);
  const reservation = createServer();
  await new Promise((ok, reject) => reservation.once("error", reject).listen(0, "127.0.0.1", ok));
  const { port } = reservation.address();
  await new Promise((ok, reject) => reservation.close((error) => error ? reject(error) : ok()));
  return startLocalPostgres({ test: true, tls: { port, certificate, key } });
}

function envFor(prefix, url, options = {}) {
  return {
    [`${prefix}_DATABASE_URL`]: url,
    [`${prefix}_DATABASE_MODE`]: options.mode ?? "",
    [`${prefix}_DB_TLS_HOST`]: options.host ?? "",
    [`${prefix}_DB_TLS_CA_FILE`]: options.caFile ?? "",
  };
}

function cli(prefix, url, options, { failure, args = ["list"], input } = {}) {
  checkInterrupted();
  const migration = prefix === "MIGRATION";
  const shellArgs = migration ? ["scripts/provision-content-roles.mjs"] : ["scripts/admin-account.mjs", ...args];
  const result = spawnSync(process.execPath, shellArgs, {
    env: { PATH: process.env.PATH, ...envFor(prefix, url, options) }, encoding: "utf8", input, timeout: 10000,
  });
  assert.ifError(result.error);
  if (failure) {
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr.trim(), migration ? "Content capability provisioning failed (details withheld)"
      : "Admin account operation failed (details withheld)");
  } else {
    assert.equal(result.status, 0);
    assert.equal(result.stderr, "");
  }
  cases++;
  return result.stdout;
}

async function runtime(prefix, url, options, expected) {
  checkInterrupted();
  const env = envFor(prefix, url, options);
  const before = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  Object.assign(process.env, env);
  let pool;
  try {
    // Fresh pool state per case without mocking pg or changing production code.
    const { getContentPool, getAdminPool } = await import(`../src/lib/db/client.ts?tls-case=${++revision}`);
    const read = async () => {
      pool = prefix === "CONTENT" ? getContentPool() : getAdminPool();
      const { rows } = await pool.query("SELECT current_user AS role, ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()");
      return rows[0];
    };
    if (expected instanceof RegExp) await assert.rejects(read, expected);
    else if (typeof expected === "string") await assert.rejects(read, { code: expected });
    else assert.deepEqual(await read(), expected);
    cases++;
  } finally {
    await pool?.end();
    for (const [name, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

const network = (url) => url.split("?")[0];
// The general migration and inquiry provisioning commands use pg's URL path,
// not the shared content verifier. Rehearse the documented pinned-driver mode.
function verifyRawOperator(script, cluster, caFile, ok) {
  const url = new URL(cluster.tlsOwnerUrl);
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.set("sslrootcert", caFile);
  const result = spawnSync(process.execPath, [`scripts/${script}`, ...(script === "migrate.mjs" ? ["--verify"] : [])], {
    env: { PATH: process.env.PATH, MIGRATION_DATABASE_URL: url.href }, encoding: "utf8", timeout: 10000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, ok ? 0 : 1, "raw operator TLS result");
  assert.equal(ok ? result.stderr : result.stdout, "");
  assert.match(ok ? result.stdout : result.stderr, ok ? /Migrations verified|groups provisioned/ : /failed/i);
  cases++;
}

async function rejectAll(cluster, options, expected, suffix = "") {
  cli("MIGRATION", cluster.tlsOwnerUrl + suffix, options, { failure: true });
  cli("ADMIN", network(cluster.adminUrl) + suffix, options, { failure: true });
  await runtime("ADMIN", network(cluster.adminUrl) + suffix, options, expected);
  await runtime("CONTENT", network(cluster.contentUrl) + suffix, options, expected);
}

async function withFixture(name, run) {
  checkInterrupted();
  const cluster = await newFixture(name);
  try {
    checkInterrupted();
    await run(cluster);
    checkInterrupted();
    const log = await readFile(join(cluster.directory, "postgres.log"), "utf8");
    // hostssl requires TLS; a plaintext retry would be logged as a fatal HBA rejection.
    assert.doesNotMatch(log, /no encryption|tls-fixture@example\.invalid/i);
  } finally {
    cluster.stop();
    await rm(cluster.directory, { recursive: true });
  }
}

try {
  makeCa("ca");
  makeCa("untrusted");
  await writeFile(pem("invalid.crt"), "not a certificate\n");
  phase = "trusted fixture startup";
  await withFixture(host, async (cluster) => {
    phase = "trusted TLS and operator lifecycle";
    assert.match(cli("MIGRATION", cluster.tlsOwnerUrl, config), /groups provisioned/);
    const adminUrl = network(cluster.adminUrl);
    const email = "tls-fixture@example.invalid";
    const invoke = (command, input) => cli("ADMIN", adminUrl, config, { args: [command, email], input });
    assert.match(invoke("create", "synthetic fixture account password\n"), /account created/);
    assert.match(invoke("reset-password", "synthetic fixture reset password\n"), /Password reset/);
    assert.match(invoke("disable"), /account disabled/);
    assert.match(invoke("list"), /tls-fixture@example\.invalid\tdisabled/);
    assert.match(invoke("enable"), /account enabled/);
    assert.match(invoke("list"), /tls-fixture@example\.invalid\tactive/);
    await runtime("CONTENT", network(cluster.contentUrl), config, { role: "echo_content", ssl: true });
    await runtime("ADMIN", adminUrl, config, { role: "echo_admin", ssl: true });

    phase = "explicit verify-full in raw pg operator tools";
    for (const script of ["migrate.mjs", "provision-inquiry-roles.mjs"]) {
      verifyRawOperator(script, cluster, config.caFile, true);
      verifyRawOperator(script, cluster, pem("untrusted.crt"), false);
    }

    phase = "Unix-socket compatibility";
    assert.match(cli("MIGRATION", cluster.ownerUrl, {}), /groups provisioned/);
    assert.match(cli("ADMIN", cluster.adminUrl, {}), /tls-fixture@example\.invalid\tactive/);
    await runtime("CONTENT", cluster.contentUrl, {}, { role: "echo_content", ssl: false });
    await runtime("ADMIN", cluster.adminUrl, {}, { role: "echo_admin", ssl: false });

    phase = "untrusted certificate refusal";
    await rejectAll(cluster, { ...config, caFile: pem("untrusted.crt") }, "UNABLE_TO_VERIFY_LEAF_SIGNATURE");
    phase = "fail-closed configuration";
    for (const options of [{}, { ...config, mode: "unknown" }, { ...config, mode: "" },
      { ...config, caFile: "" }, { ...config, caFile: pem("missing.crt") }, { ...config, caFile: pem("invalid.crt") },
      { ...config, host: "" }, { ...config, host: "bad..host" }, { ...config, host: "other.invalid" }]) {
      await rejectAll(cluster, options, /configuration refused/);
    }
    phase = "URL override refusal";
    for (const query of ["?sslmode=disable", "?ssl=no-verify", "?host=other.invalid", "?sslrootcert=elsewhere", "?uselibpqcompat=true"]) {
      await rejectAll(cluster, config, /configuration refused/, query);
    }
  });
  phase = "certificate hostname mismatch";
  await withFixture("wrong.invalid", async (cluster) => {
    await rejectAll(cluster, config, "ERR_TLS_CERT_ALTNAME_INVALID");
    for (const script of ["migrate.mjs", "provision-inquiry-roles.mjs"]) verifyRawOperator(script, cluster, config.caFile, false);
  });
  console.log(`PASS ${cases} content TLS, operator and Unix-socket assertions; no cleartext fallback or database log marker`);
} catch (error) {
  // Assertion objects can contain connection details. Report only fixed labels.
  const code = error?.code;
  console.error(`FAIL content TLS verification: ${phase}${typeof code === "string" && /^[A-Z_]+$/.test(code) ? ` (${code})` : ""}`);
  process.exitCode = 1;
} finally {
  process.removeListener("SIGINT", cancel);
  process.removeListener("SIGTERM", cancel);
  await rm(directory, { recursive: true });
}
