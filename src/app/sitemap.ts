import type { MetadataRoute } from "next";
import { allFindings } from "@/data/walkthroughs";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/site-metadata";

const BASE = SITE_URL;

/**
 * The date the content last changed, not the date this build ran.
 *
 * `new Date()` here used to stamp every URL with the build's own clock, so
 * every deploy claimed the whole site had changed that minute. Google learns
 * to ignore a <lastmod> that always says "just now", and then stops believing
 * it the one time it is right. CONTENT_UPDATED moves when the words move.
 */
const LAST_MODIFIED = new Date(`${CONTENT_UPDATED}T00:00:00.000Z`);

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{
			url: `${BASE}/`,
			lastModified: LAST_MODIFIED,
			changeFrequency: "monthly",
			priority: 1,
		},
		{
			url: `${BASE}/findings`,
			lastModified: LAST_MODIFIED,
			changeFrequency: "monthly",
			priority: 0.8,
		},
		...allFindings.map((finding) => ({
			url: `${BASE}/findings/${finding.slug}`,
			lastModified: LAST_MODIFIED,
			changeFrequency: "yearly" as const,
			priority: 0.7,
		})),
	];
}
