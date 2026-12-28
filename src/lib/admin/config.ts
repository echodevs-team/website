export const ADMIN_SESSION_COOKIE = "echo_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;

/**
 * Parse the explicit admin origin. Production requires HTTPS; plain HTTP is
 * accepted only for loopback local development and tests. Never derive this
 * value from the request Host header.
 */
export function parseAdminOrigin(raw: string | undefined | null): string | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password || url.search || url.hash) return null;
  if (url.pathname !== "/") return null;
  if (value !== url.origin) return null;
  if (url.protocol === "https:") return url.origin;
  if (url.protocol === "http:") {
    return ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ? url.origin : null;
  }
  return null;
}

export function adminOrigin(): string {
  const origin = parseAdminOrigin(process.env.ADMIN_ORIGIN);
  if (!origin) throw new Error("Admin origin is not configured");
  return origin;
}

export function isAllowedAdminOrigin(request: Request, expected: string | null = parseAdminOrigin(process.env.ADMIN_ORIGIN)) {
  if (!expected) return false;
  const origin = request.headers.get("origin");
  if (!origin || origin !== expected) return false;
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") return false;
  return true;
}

export function cookieIsSecure(origin: string) {
  return origin.startsWith("https://");
}
