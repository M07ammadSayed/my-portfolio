import type { MetadataRoute } from "next";
import { walkthroughs } from "@/data/walkthroughs";

const BASE = "https://muhammadsayyid.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{
			url: `${BASE}/`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 1,
		},
		{
			url: `${BASE}/findings`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.8,
		},
		...walkthroughs.map((finding) => ({
			url: `${BASE}/findings/${finding.slug}`,
			lastModified: new Date(),
			changeFrequency: "yearly" as const,
			priority: 0.7,
		})),
	];
}
