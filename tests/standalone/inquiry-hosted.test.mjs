import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { managedTlsOptions } from "../../src/lib/db/managed-tls.mjs";
import { createInquiryIngress } from "../../scripts/inquiry-ingress.mjs";

const secret = "standalone-synthetic-test-secret-only";
const stubOrigin = "https://test.example.invalid";
const key = "038A77BA-B205-4F9D-9027-2FD033354E16";
const path = "/api/inquiries";
const dir = mkdtempSync(join(tmpdir(), "echo-hosted-test-"));
const caFile = join(dir, "ca.crt");
const conf = { host: "db.internal.invalid", caFile };
const safeUrl = ["postgresql://readonly:", "example%40only@db.internal.invalid:5544/testdb"].join("");
let backend, origin, gateway, address, received = [];
const start = server => new Promise(resolve => server.listen(0, "127.0.0.1",
  () => resolve("http://127.0.0.1:" + server.address().port)));
const stop = server => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); });
const stub = () => createServer(async (req, res) => {
  const count = received.length;
  const body = [];
  for await (const chunk of req) body.push(chunk);
  received.push({ url: req.url, headers: req.headers, body: Buffer.concat(body).toString() });
  res.writeHead(201, { "content-type": "application/json", "x-request-id": "fixed-test-id" });
  res.end(JSON.stringify({ ok: true, ordinal: count }));
});
const send = (opts = {}, endpoint = address) => fetch(endpoint + (opts.path ?? path), {
  method: opts.method ?? "POST", body: opts.method === "GET" ? undefined : (opts.body ?? '{"test":true}'),
  headers: { origin: stubOrigin, "idempotency-key": key, "content-type": "application/json", ...opts.headers },
});
before(async () => {
  const result = spawnSync("openssl", ["req", "-new", "-x509", "-newkey", "ec",
    "-pkeyopt", "ec_paramgen_curve:prime256v1", "-noenc", "-days", "1", "-subj", "/CN=Echo test CA",
    "-addext", "basicConstraints=critical,CA:TRUE", "-keyout", join(dir, "key"), "-out", caFile]);
  assert.equal(result.status, 0, "Generate a synthetic CA with OpenSSL");
  backend = stub();
  origin = await start(backend);
  gateway = createInquiryIngress({ origin: stubOrigin, backend: origin, secret });
  address = await start(gateway);
});
after(async () => { if (gateway) await stop(gateway); if (backend) await stop(backend); rmSync(dir, { recursive: true, force: true }); });

test("network PostgreSQL config uses pinned CA, hostname and explicit pg options", () => {
  const o = managedTlsOptions(safeUrl, conf);
  assert.deepEqual([o.host, o.port, o.user, o.password, o.database], ["db.internal.invalid", 5544, "readonly", "example@only", "testdb"]);
  assert.equal(o.ssl.servername, o.host);
  assert.equal(o.ssl.rejectUnauthorized, true);
  assert.equal(o.ssl.minVersion, "TLSv1.2");
  assert.match(o.ssl.ca, /BEGIN CERTIFICATE/);
  assert.equal("connectionString" in o, false);
});
test("TLS config fails closed for host override, plaintext options, missing CA, malformed values", () => {
  for (const bad of [safeUrl + "?sslmode=disable", safeUrl + "?host=elsewhere", safeUrl + "#fragment",
    safeUrl.replace("db.internal.invalid", "new.invalid"), "postgresql://a@db.internal.invalid/x",
    safeUrl.replace("testdb", "test%2Fdb"), safeUrl.replace("readonly", "read%00only")])
    assert.throws(() => managedTlsOptions(bad, conf), /configuration refused/);
  assert.throws(() => managedTlsOptions(safeUrl, { ...conf, caFile: dir }), /configuration refused/);
});
test("signs actual local peer, drops supplied signatures/forwarding/cookies, preserves JSON", async () => {
  const resp = await send({ headers: { "x-echo-client-ip": "203.0.113.1", "x-echo-client-signature": "forged",
    "x-forwarded-for": "203.0.113.1", cookie: "secret=drop" } });
  assert.equal(resp.status, 201);
  assert.equal(resp.headers.get("x-request-id"), "fixed-test-id");
  assert.equal(resp.headers.get("cache-control"), "no-store");
  const v = received.at(-1);
  assert.equal(v.headers["x-echo-client-ip"], "127.0.0.1");
  assert.equal(v.headers["x-forwarded-for"], undefined);
  assert.equal(v.headers.cookie, undefined);
  assert.equal(v.headers["idempotency-key"], key.toLowerCase());
  assert.equal(v.headers["x-echo-client-signature"], createHmac("sha256", secret)
    .update([v.headers["x-echo-client-time"], "127.0.0.1", "POST", path, key.toLowerCase()].join("\n")).digest("hex"));
  assert.equal(v.body, '{"test":true}');
});
test("rejects cross-origin, wrong method/path, compressed and oversized requests before backend", async () => {
  const previous = received.length;
  for (const [options, expected] of [[{ headers: { origin: "https://foreign.invalid" } }, 403],
    [{ headers: { "sec-fetch-site": "cross-site" } }, 403], [{ path: path + "?x=1" }, 404],
    [{ method: "GET" }, 405], [{ headers: { "content-encoding": "gzip" } }, 415],
    [{ body: "x".repeat(32_769) }, 413]]) assert.equal((await send(options)).status, expected);
  assert.equal(received.length, previous);
});
test("rejects a chunked body over the limit, even with no Content-Length", async () => {
  const previous = received.length;
  const result = await new Promise((resolve, reject) => {
    const req = request(address + path, { method: "POST", headers: { origin: stubOrigin,
      "content-type": "application/json", "idempotency-key": key } }, res => { res.resume(); resolve(res.statusCode); });
    req.on("error", reject);
    req.write("x".repeat(17_000));
    req.end("x".repeat(17_000));
  });
  assert.equal(result, 413);
  assert.equal(received.length, previous);
});
test("requires explicit proxy peer and a single verified IP when configured", async () => {
  assert.throws(() => createInquiryIngress({ origin: stubOrigin, backend: "http://outside.invalid", secret }), /Unsafe/);
  assert.throws(() => createInquiryIngress({ origin: stubOrigin, backend: origin, secret, trustedPeers: ["127.0.0.1"] }), /Unsafe/);
  const a = createInquiryIngress({ origin: stubOrigin, backend: origin, secret,
    trustedPeers: ["127.0.0.1"], verifiedIpHeader: "x-approved-client-ip" });
  const aUrl = await start(a);
  try {
    assert.equal((await send({}, aUrl)).status, 403);
    assert.equal((await send({ headers: { "x-approved-client-ip": "203.0.113.2, 203.0.113.3" } }, aUrl)).status, 403);
    assert.equal((await send({ headers: { "x-approved-client-ip": "2001:db8::1" } }, aUrl)).status, 201);
    assert.equal(received.at(-1).headers["x-echo-client-ip"], "2001:db8::1");
  } finally { await stop(a); }
  const b = createInquiryIngress({ origin: stubOrigin, backend: origin, secret,
    trustedPeers: ["127.0.0.2"], verifiedIpHeader: "x-approved-client-ip" });
  const bUrl = await start(b);
  try { assert.equal((await send({ headers: { "x-approved-client-ip": "203.0.113.3" } }, bUrl)).status, 403); }
  finally { await stop(b); }
});
