import type { MetadataRoute } from "next";
import { PUBLIC_INDEXING_ENABLED, sitemapEntries } from "@/lib/seo/policy";
import { approvedSiteOrigin } from "@/lib/seo/site";
import { getPublishedPortfolioSlugs } from "@/lib/content/repository";

export const dynamic = "force-dynamic";

/**
 * Withheld in preview: returns no URLs until the owner approves a production
 * origin and explicitly enables publication. Published work slugs are read
 * from the published-only database view only when indexing is enabled.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!approvedSiteOrigin || !PUBLIC_INDEXING_ENABLED) return [];
  const slugs = await getPublishedPortfolioSlugs();
  return sitemapEntries(approvedSiteOrigin, PUBLIC_INDEXING_ENABLED, slugs);
}
