import { isLocale } from "../../i18n/config";

const rootNamespaces = new Set(["admin", "api", "media", "favicon.ico", "icon.svg", "robots.txt", "sitemap.xml"]);
const marketingPages = new Set(["about", "contact", "privacy", "services", "work"]);

/** True for URL shapes that would otherwise enter the `[locale]` route tree.
 * Top-level app routes, metadata files, static assets and trailing-slash
 * redirects are intentionally left to Next's own routing. */
export function isLocalizedMarketingPath(pathname: string): boolean {
  if (pathname.endsWith("/")) return false;
  const segments = pathname.split("/");
  if (segments[0] !== "" || segments.length < 2) return false;
  const parts = segments.slice(1);
  if (rootNamespaces.has(parts[0])) return false;
  if (parts.length === 1) return true;
  if (parts.length === 2) return marketingPages.has(parts[1]);
  return parts.length === 3 && parts[1] === "work" && Boolean(parts[2]);
}

/** Returns the requested slug only for canonical localized work detail paths.
 * Trailing-slash requests are left to Next's 308 redirect; nested paths do not
 * match the detail route and already fall through to the 404 document. */
export function publishedWorkSlugFromRequestPath(pathname: string): string | null {
  if (pathname.endsWith("/")) return null;
  const segments = pathname.split("/");
  if (segments.length !== 4 || segments[0] !== "" || segments[2] !== "work" || !isLocale(segments[1])) {
    return null;
  }
  const raw = segments[3];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
