import type { ContactKind, PublishedContactChannel, PublishedLink, PublishedTeamMember } from "./types";

const persianDigits = /[۰-۹]/g;
const arabicDigits = /[٠-٩]/g;
const digitMap: Record<string, string> = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

/** Convert Persian/Arabic digits to ASCII before phone normalization. */
export function normalizePhoneNumber(value: string) {
  return value.trim()
    .replace(persianDigits, (character) => digitMap[character] ?? character)
    .replace(arabicDigits, (character) => digitMap[character] ?? character)
    .replace(/[\s().-]/g, "")
    .replace(/^00/, "+");
}

export function isInternationalPhone(value: string) {
  return /^\+[1-9][0-9]{6,14}$/u.test(normalizePhoneNumber(value));
}

export function isEmailAddress(value: string) {
  if (value.length > 254 || value.includes("..")) return false;
  return /^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/iu.test(value);
}

const BLOCKED_URL_SUFFIXES = [".localhost", ".local", ".internal", ".test", ".example", ".invalid"] as const;
const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u;

/** Only HTTPS links to public DNS hostnames without credentials, custom ports,
 * IP literals or reserved local/test/internal names. */
export function isHttpsUrl(value: string, max = 500) {
  if (typeof value !== "string" || value.length > max) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    if (url.username || url.password || url.port) return false;
    const hostname = url.hostname.toLowerCase();
    if (hostname.length < 4 || hostname.length > 253) return false;
    if (hostname.startsWith("[") || hostname.includes(":") || hostname.includes("..")) return false;
    if (/^[0-9.]+$/u.test(hostname)) return false;
    const labels = hostname.split(".");
    if (labels.length < 2) return false;
    if (!labels.every((label) => DOMAIN_LABEL.test(label))) return false;
    if (labels[labels.length - 1].length < 2) return false;
    if (hostname === "localhost" || BLOCKED_URL_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return false;
    return true;
  } catch {
    return false;
  }
}

export function safeHttpsUrl(value: string | null | undefined) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return isHttpsUrl(trimmed) ? trimmed : null;
}

export type SafeContactLink = {
  id: string;
  kind: ContactKind;
  label: string;
  value: string;
  href: string;
  external: boolean;
};

/**
 * Revalidate published contact values server-side before rendering links.
 * Database constraints are the first gate; this is the rendering boundary so a
 * malformed record can never produce a javascript:, data: or ambiguous URL.
 */
export function safeContactLink(channel: PublishedContactChannel): SafeContactLink | null {
  const value = channel.value.trim();
  const label = channel.label.trim() || value;
  if (channel.kind === "email") {
    if (!isEmailAddress(value)) return null;
    const normalized = value.toLowerCase();
    return { id: channel.id, kind: "email", label, value: normalized, href: `mailto:${normalized}`, external: false };
  }
  if (channel.kind === "phone") {
    if (!isInternationalPhone(value)) return null;
    const normalized = normalizePhoneNumber(value);
    return { id: channel.id, kind: "phone", label, value: normalized, href: `tel:${normalized}`, external: false };
  }
  if (channel.kind === "link") {
    if (!isHttpsUrl(value)) return null;
    return { id: channel.id, kind: "link", label, value, href: value, external: true };
  }
  return null;
}

export function safeContactLinks(channels: ReadonlyArray<PublishedContactChannel> | undefined): SafeContactLink[] {
  if (!channels) return [];
  return channels.flatMap((channel) => {
    const link = safeContactLink(channel);
    return link ? [link] : [];
  });
}

export function safePortfolioLinks(links: ReadonlyArray<PublishedLink> | undefined): PublishedLink[] {
  if (!links) return [];
  const seen = new Set<string>();
  return links.flatMap((link) => {
    const url = safeHttpsUrl(link.url);
    if (!url || seen.has(url)) return [];
    seen.add(url);
    const label = link.label.trim() || new URL(url).hostname;
    return [{ label, url }];
  });
}

export function safeTeamMembers(members: ReadonlyArray<PublishedTeamMember> | undefined): PublishedTeamMember[] {
  if (!members) return [];
  return members.map((member) => ({
    ...member,
    profileUrl: safeHttpsUrl(member.profileUrl),
  }));
}
