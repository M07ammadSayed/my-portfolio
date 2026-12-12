// Service worker for the portfolio.
//
// BUILD_ID is stamped by scripts/sw-version.mjs at the end of the build with a
// hash of the build output, so every deployment opens a fresh cache and the
// previous one is deleted on activate. In development it stays "dev".

const BUILD_ID = "8daf721094bf";

const CACHE_NAME = `ms-portfolio-${BUILD_ID}`;
const OFFLINE_URL = "/offline";

const STATIC_ASSETS = ["/favicon.ico", "/icon.svg", "/manifest.json"];

// The offline route is an ordinary Next page: its HTML is useless without the
// scripts, stylesheets and fonts it references. Read the page, then cache every
// build asset it asks for, so the fallback renders properly on a first visit
// rather than appearing unstyled and inert.
async function precacheOffline(cache) {
	const response = await fetch(OFFLINE_URL, { cache: "reload" });
	if (!response.ok) {
		throw new Error(`offline route returned ${response.status}`);
	}

	await cache.put(OFFLINE_URL, response.clone());

	const html = await response.text();
	const assets = new Set();
	for (const match of html.matchAll(/(?:src|href)="(\/_next\/[^"]+)"/g)) {
		assets.add(match[1]);
	}

	await Promise.all(
		[...assets].map((url) =>
			cache.add(url).catch(() => {
				// One missing chunk must not fail the whole install.
			}),
		),
	);

	return assets.size;
}

self.addEventListener("install", (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE_NAME);

			await Promise.all(
				STATIC_ASSETS.map((url) => cache.add(url).catch(() => {})),
			);

			try {
				await precacheOffline(cache);
			} catch (error) {
				console.warn("Offline page precache failed:", error);
			}
		})().then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE_NAME)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	const { request } = event;

	// Navigations stay on the network: a deployed change should be what the
	// visitor sees. The cached offline page is only the fallback.
	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request).catch(() => caches.match(OFFLINE_URL)),
		);
		return;
	}

	if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) {
		return;
	}

	// Router payloads are per-navigation and useless offline.
	if (request.url.includes("?_rsc=") || request.url.includes("&_rsc=")) {
		return;
	}

	event.respondWith(
		fetch(request)
			.then((response) => {
				if (response.ok && response.type === "basic") {
					const clone = response.clone();
					caches
						.open(CACHE_NAME)
						.then((cache) => cache.put(request, clone));
				}
				return response;
			})
			.catch(() => caches.match(request)),
	);
});
