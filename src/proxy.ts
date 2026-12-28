import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale } from "@/i18n/config";
import { getPublishedPortfolioSlugs } from "@/lib/content/repository";
import { isLocalizedMarketingPath, publishedWorkSlugFromRequestPath } from "@/lib/content/work-route";

const unmatchedPrefix = "__echo-missing";
const unmatchedPath = (locale: string) => `/${unmatchedPrefix}/${locale}/nested`;

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const segments = pathname.split("/");
  const candidate = segments[1];
  const internalLocale = candidate === unmatchedPrefix && isLocale(segments[2]) ? segments[2] : null;
  const locale = internalLocale ?? (isLocale(candidate) ? candidate : defaultLocale);
  const headers = new Headers(request.headers);
  // Always overwrite caller-supplied values; never trust a public locale header.
  headers.set("x-echo-locale", locale);
  if (internalLocale) return NextResponse.next({ request: { headers } });

  // Streaming notFound() recovery renders a bare error shell for dynamic
  // request matches. Rewriting unmatched or dynamic-route misses to a path
  // that cannot match any route renders the localized global-not-found
  // document with the real HTTP 404 and the original locale header.
  if (!isLocale(candidate) && isLocalizedMarketingPath(pathname)) {
    return NextResponse.rewrite(new URL(unmatchedPath(locale), request.url), { request: { headers } });
  }

  const slug = publishedWorkSlugFromRequestPath(pathname);
  if (slug) {
    try {
      const publishedSlugs = await getPublishedPortfolioSlugs();
      if (!publishedSlugs.includes(slug)) {
        return NextResponse.rewrite(new URL(unmatchedPath(locale), request.url), { request: { headers } });
      }
    } catch {
      // Let the page render its normal storage failure instead of misreporting 404.
    }
  }

  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/((?!_next/).*)"] };
