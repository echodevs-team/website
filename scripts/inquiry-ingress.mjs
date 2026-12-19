import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";

const path = "/api/inquiries";
const byteLimit = 32_768;
const uuid = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const hopFields = new Set(["connection", "transfer-encoding", "upgrade", "expect", "host", "content-length",
  "origin", "sec-fetch-site", "content-type", "content-encoding", "idempotency-key"]);
const statusCode = new Map([[400, "bad_request"], [403, "origin_refused"], [404, "not_found"],
  [405, "method_not_allowed"], [408, "request_timeout"], [413, "too_large"], [415, "unsupported_media_type"],
  [503, "unavailable"]]);
class Refusal extends Error {
  constructor(status) { super(statusCode.get(status)); this.status = status; }
}
const normalize = (ip) => ip?.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/, "") ?? "";
const loopback = (ip) => ip === "127.0.0.1" || ip === "::1";
function single(req, name) {
  const values = req.headersDistinct[name];
  if (!values) return undefined;
  if (values.length !== 1) throw new Refusal(400);
  return values[0];
}
function reject(res, status) {
  if (res.destroyed || res.writableEnded) return;
  const body = JSON.stringify({ error: statusCode.get(status) ?? "unavailable" });
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store",
    "x-content-type-options": "nosniff", connection: "close", ...(status === 405 ? { allow: "POST" } : {}) });
  res.end(body);
}
async function boundedBody(req) {
  const length = single(req, "content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > byteLimit)) throw new Refusal(413);
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > byteLimit) throw new Refusal(413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function createInquiryIngress({ origin, backend, secret, trustedPeers = [], verifiedIpHeader }) {
  const front = new URL(origin);
  const target = new URL(backend);
  const peers = new Set(trustedPeers.map(normalize));
  const upstreamHost = target.hostname === "[::1]" ? "::1" : target.hostname;
  if (front.origin !== origin || !["http:", "https:"].includes(front.protocol)
    || (!loopback(front.hostname.replace(/^\[|\]$/g, "")) && front.protocol !== "https:")
    || target.origin !== backend || target.protocol !== "http:" || !loopback(upstreamHost)
    || typeof secret !== "string" || secret.length < 32 || [...peers].some(ip => !isIP(ip))
    || (peers.size > 0) !== Boolean(verifiedIpHeader)
    || (verifiedIpHeader && (!/^[a-z][a-z0-9-]+$/.test(verifiedIpHeader)
      || hopFields.has(verifiedIpHeader) || verifiedIpHeader.startsWith("x-echo-")))) {
    throw new Error("Unsafe inquiry ingress configuration");
  }
  let inFlight = 0;
  return createServer({ headersTimeout: 5000, requestTimeout: 8000, connectionsCheckingInterval: 1000,
    keepAliveTimeout: 1000, maxHeaderSize: 8192 }, async (req, res) => {
    if (req.url !== path) return reject(res, 404);
    if (req.method !== "POST") return reject(res, 405);
    if (inFlight >= 16) return reject(res, 503);
    inFlight++;
    try {
      const peer = normalize(req.socket.remoteAddress);
      // Without a verified proxy contract, only local test callers may enter.
      if ((peers.size && !peers.has(peer)) || (!peers.size && !loopback(peer))) throw new Refusal(403);
      const ip = verifiedIpHeader ? normalize(single(req, verifiedIpHeader)) : peer;
      if (!isIP(ip)) throw new Refusal(403);
      if (single(req, "origin") !== origin || single(req, "sec-fetch-site") === "cross-site") throw new Refusal(403);
      const type = single(req, "content-type") ?? "";
      if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(type) || req.headersDistinct["content-encoding"]) throw new Refusal(415);
      const rawKey = single(req, "idempotency-key") ?? "";
      if (!uuid.test(rawKey)) throw new Refusal(400);
      const key = rawKey.toLowerCase();
      const body = await boundedBody(req);
      const time = String(Date.now());
      const sig = createHmac("sha256", secret).update([time, ip, "POST", path, key].join("\n")).digest("hex");
      // Forward an allowlist, not the incoming headers. In particular client-
      // supplied identity, signatures, cookies and forwarding headers are dropped.
      const result = await fetch(new URL(path, target), { method: "POST", redirect: "error", body,
        signal: AbortSignal.timeout(6000),
        headers: { origin, "content-type": type, "idempotency-key": key,
          "x-echo-client-ip": ip, "x-echo-client-time": time, "x-echo-client-signature": sig } });
      const responseBody = await result.text();
      if (Buffer.byteLength(responseBody) > 65_536) throw new Refusal(503);
      const headers = { "cache-control": "no-store", "x-content-type-options": "nosniff",
        "content-type": result.headers.get("content-type") ?? "application/json" };
      for (const name of ["retry-after", "x-request-id"]) {
        const value = result.headers.get(name);
        if (value) headers[name] = value;
      }
      res.writeHead(result.status, headers);
      res.end(responseBody);
    } catch (error) {
      reject(res, error instanceof Refusal ? error.status : 503);
    } finally { inFlight--; }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bind = process.env.INQUIRY_INGRESS_BIND || "127.0.0.1";
  const port = Number(process.env.INQUIRY_INGRESS_PORT || 3001);
  const trustedPeers = (process.env.INQUIRY_INGRESS_TRUSTED_PEERS || "").split(",").map(ip => ip.trim()).filter(Boolean);
  if (!isIP(bind) || !Number.isInteger(port) || port < 1 || port > 65535
    || (!loopback(bind) && !trustedPeers.length)) throw new Error("Unsafe inquiry ingress listener");
  createInquiryIngress({ origin: process.env.INQUIRY_ORIGIN, backend: process.env.INQUIRY_INGRESS_BACKEND,
    secret: process.env.INQUIRY_PROXY_SECRET, trustedPeers,
    verifiedIpHeader: process.env.INQUIRY_INGRESS_VERIFIED_IP_HEADER }).listen(port, bind);
}
