import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";

// Network access is explicit and fails closed. Parse individual fields instead of
// handing pg a URL whose query string could override the strict TLS options.
export function managedTlsOptions(value, { host, caFile }) {
  const refuse = () => { throw new Error("Managed PostgreSQL TLS configuration refused"); };
  if (!host || !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(host) || !caFile) return refuse();
  try {
    const url = new URL(value);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname.toLowerCase() !== host.toLowerCase()
      || url.search || url.hash || /[?#]/.test(value) || !url.username || !url.password
      || !/^\/[^/]+$/.test(url.pathname)) return refuse();
    const [user, password, database] = [url.username, url.password, url.pathname.slice(1)].map(decodeURIComponent);
    const port = Number(url.port || "5432");
    if (/[\u0000-\u001f\u007f]/.test(user + password + database) || database.includes("/")
      || !Number.isInteger(port) || port < 1 || port > 65535) return refuse();
    const ca = readFileSync(caFile, "utf8");
    const certificate = new X509Certificate(ca);
    if (!certificate.ca || !/^\s*-----BEGIN CERTIFICATE-----[\s\S]+-----END CERTIFICATE-----\s*$/.test(ca)
      || (ca.match(/-----BEGIN CERTIFICATE-----/g) ?? []).length !== 1) return refuse();
    return { host: url.hostname, port, user, password, database,
      ssl: { ca, servername: url.hostname, minVersion: "TLSv1.2", rejectUnauthorized: true } };
  } catch { return refuse(); }
}

// Content connections over TCP must opt into the shared managed policy. The
// only other supported transport is the generated disposable Unix-socket URL.
export function contentDbOptions(value, { mode, host, caFile } = {}) {
  const refuse = () => { throw new Error("Content PostgreSQL connection configuration refused"); };
  if (mode === "managed-tls") {
    const dnsLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
    if (!host || host.length > 253 || !/[a-z]/i.test(host) || !host.split(".").every((label) => dnsLabel.test(label))) return refuse();
    return managedTlsOptions(value, { host, caFile });
  }
  if (mode || host || caFile) return refuse();
  try {
    const url = new URL(value);
    const socket = url.searchParams.get("host");
    if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname !== "localhost"
      || !url.username || !/^\/[^/]+$/.test(url.pathname) || value.includes("#")
      || url.searchParams.size !== 1 || !socket?.startsWith("/")) return refuse();
    const [user, password, database] = [url.username, url.password, url.pathname.slice(1)].map(decodeURIComponent);
    const port = Number(url.port || "5432");
    if (/[\u0000-\u001f\u007f]/.test(user + password + database + socket) || database.includes("/")
      || !Number.isInteger(port) || port < 1 || port > 65535) return refuse();
    return { host: socket, port, user, password, database, ssl: false };
  } catch { return refuse(); }
}
