const SITE_URL = "https://muhammadsayyid.vercel.app";

export function breadcrumbList(items: ReadonlyArray<{ name: string; path: string }>) {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: items.map(({ name, path }, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name,
			item: new URL(path, SITE_URL).href,
		})),
	};
}

export function serializeJsonLd(data: object) {
	return JSON.stringify(data).replace(/</g, "\\u003c");
}
