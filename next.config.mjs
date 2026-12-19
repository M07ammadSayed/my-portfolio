import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const routesFile = path.join(here, ".csp-routes.json");

/**
 * Tonight the policy observes and cannot block anything. To enforce it, delete
 * "-Report-Only" from this one string: every browser then treats the same
 * policy as the rule rather than the observation. Nothing else changes.
 */
const CSP_HEADER = "Content-Security-Policy-Report-Only";

/**
 * Everything the policy allows, and why each line is there. Every entry was
 * measured against a production build in a real browser (Chrome 159) with a
 * report-only `default-src 'none'`, so it reports what the page asks for
 * rather than what it looks like it should ask for.
 *
 *   script-src   'self' for the chunks Next emits, the hashes for this page's
 *                inline payload (scripts/csp.mjs, computed from the build being
 *                served), and googletagmanager.com for gtag.js. No
 *                'unsafe-inline': that is the whole point of the hashes.
 *   style-src    'unsafe-inline' stays. The page sets 40+ style attributes from
 *                React (scroll progress, the figure's opacity, the reveal
 *                timings); inline <style> elements were measured to be absent,
 *                so this could later tighten to style-src-attr 'unsafe-inline'
 *                with style-src-elem 'self'.
 *   img-src      'self' and data: for the icons, plus https: because the
 *                portrait, the OG card and the resume are fetched by whatever
 *                crawler or preview unfurls them, not only by this page.
 *   font-src     'self': next/font downloads the woff2 files at build time and
 *                serves them from /_next/static/media. Nothing comes from
 *                fonts.gstatic.com at runtime, which is why that origin is
 *                absent.
 *   connect-src  'self' for the RSC payloads behind client-side navigation,
 *                google-analytics.com for the GA4 beacon (G-WGWDPQMLKR),
 *                analytics.google.com for the GA4 regional endpoints,
 *                googletagmanager.com for gtag, vercel-insights.com for Speed
 *                Insights and vercel-scripts.com for the older Vercel script
 *                origin.
 *   worker-src   'self' for /sw.js, blob: for anything a worker builds in
 *                memory.
 *   media-src    'self': the voice note the figure speaks is served from the
 *                site.
 *   object-src   'none': the page embeds nothing, so plugins get nothing.
 */
function policy(hashes) {
	const directives = [
		"default-src 'self'",
		["script-src", "'self'", ...hashes, "https://www.googletagmanager.com"].join(" "),
		"style-src 'self' 'unsafe-inline'",
		"img-src 'self' data: https:",
		"font-src 'self' data:",
		[
			"connect-src",
			"'self'",
			"https://*.vercel-scripts.com",
			"https://*.vercel-insights.com",
			"https://*.google-analytics.com",
			"https://*.analytics.google.com",
			"https://*.googletagmanager.com",
		].join(" "),
		"worker-src 'self' blob:",
		"manifest-src 'self'",
		"media-src 'self'",
		"object-src 'none'",
		"base-uri 'self'",
		"form-action 'self'",
		"frame-ancestors 'none'",
		"upgrade-insecure-requests",
	];
	return directives.join("; ");
}

/**
 * The per-route hash lists, written by scripts/csp.mjs from the previous build
 * in the same deployment. On a clean checkout the first build has no file yet
 * and ships no policy; the second build, which is the one that is served, has
 * it. build.mjs verifies the file against the shipped HTML before the build
 * can finish, so a stale policy fails the build instead of shipping.
 */
function readRoutes() {
	try {
		const parsed = JSON.parse(fs.readFileSync(routesFile, "utf8"));
		if (!Array.isArray(parsed.routes) || !parsed.fallback) return null;
		return parsed;
	} catch {
		return null;
	}
}

const cspRoutes = readRoutes();

/**
 * The build id Next stamps into every page's inline payload. Left to itself it
 * is random per build, which is fine until a policy has to describe the HTML:
 * the hashes written from build one would never match the payload of build two,
 * and the two-pass build could never converge. Deriving it from the commit
 * makes two builds of the same source byte-identical, so the second pass ships
 * exactly the HTML the hashes were computed from. Different commit, different
 * id, which is what the id is for.
 */
function buildId() {
	if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 12);
	try {
		return execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { cwd: here, encoding: "utf8" }).trim();
	} catch {
		return "local-build";
	}
}

const config = {
	reactStrictMode: true,
	poweredByHeader: false,
	productionBrowserSourceMaps: false,
	typescript: { ignoreBuildErrors: true },
	generateBuildId: async () => buildId(),

	async headers() {
		if (!cspRoutes) {
			// Only the first pass of a clean build gets here. Saying so out loud
			// beats shipping a policy with no hashes, which would block the
			// page's own payload.
			console.warn("csp: no .csp-routes.json yet, this build carries no policy; the next pass will");
			return [];
		}
		const header = (hashes) => [{ key: CSP_HEADER, value: policy(hashes) }];
		// The catch-all goes first and the routes it would swallow go after it:
		// Next applies every matching rule and the last value for a header wins,
		// so the order here is what keeps a page from receiving the catch-all's
		// hashes instead of its own.
		return [
			{ source: cspRoutes.fallback.source, headers: header(cspRoutes.fallback.hashes) },
			...cspRoutes.routes.map((route) => ({ source: route.source, headers: header(route.hashes) })),
		];
	},
};

export default config;
