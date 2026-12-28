import type { MetadataRoute } from "next";
import { robotsPolicy } from "@/lib/seo/policy";

// Read the approved origin and indexing gate at request time because both are
// explicit deployment environment settings and must not freeze at build time.
export const dynamic = "force-dynamic";

/** Preview policy: disallow crawling until an approved origin and indexing gate exist. */
export default function robots(): MetadataRoute.Robots {
  return robotsPolicy();
}
