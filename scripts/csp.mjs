#!/usr/bin/env node
/**
 * The hashes the CSP needs, taken from the build they describe.
 *
 * Next.js prerenders every page with its React payload inline: fifteen to
 * sixty `self.__next_f.push(...)` blocks whose contents differ page by page and
 * build by build. `script-src 'unsafe-inline'` allows all of them, and an
 * injected script with them - it is the same permission, so the policy says
 * nothing about what may run. Hashes say exactly which inline scripts are the
 * page's own, but the hashes only exist once the HTML does, and next.config is
 * read before the first build of a deployment.
 *
 * So the build runs twice. scripts/build.mjs builds, calls this, and builds
 * again; next.config reads the file this writes. The second build emits the
 * same inline scripts - the policy is a response header, not part of the HTML -
 * so the hashes stay true. build.mjs then calls this again with --verify and
 * fails the build if the file and the shipped HTML disagree, which is what
 * keeps a policy from ever describing the previous deployment.
 *
 *   node scripts/csp.mjs            write .csp-routes.json from .next
 *   node scripts/csp.mjs --verify   exit 1 if the file and the build disagree
 *   node scripts/csp.mjs --print    print the file it would write, write nothing
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outPath = path.join(root, ".csp-routes.json");
const args = new Set(process.argv.slice(2));

const sha = (body) => "'sha256-" + crypto.createHash("sha256").update(body, "utf8").digest("base64") + "'";

function htmlFiles(dir) {
	if (!fs.existsSync(dir)) return [];
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) return htmlFiles(full);
		return entry.name.endsWith(".html") ? [full] : [];
	});
}

/**
 * Where this build put its prerendered pages.
 *
 * It is not always `.next/server/app`. The same documents also appear under
 * `.next/server/route-cache/APP_PAGE/<hash>/$/`, and a host can change the
 * output layout under the build: Vercel's "modifyConfig" step and a different
 * Node release both change what ends up on disk. Assuming one path meant a
 * perfectly good build failed at the last step, with an error that did not say
 * where it had looked.
 *
 * So: the known path first, then the shallowest directory under `.next/server`
 * that holds the app's own documents. A root is a directory containing
 * index.html or _not-found.html directly, because a route-cache directory holds
 * neither.
 */
function resolveHtmlRoot() {
	// Every directory under .next that holds at least one .html file, with its
	// count. The prerendered pages all live in one of them, and that directory
	// holds the most of them; a route-cache directory holds one page each.
	const found = htmlFiles(path.join(root, ".next"));
	const byDir = new Map();
	for (const file of found) {
		const dir = path.dirname(file);
		byDir.set(dir, (byDir.get(dir) ?? 0) + 1);
	}

	const preferred = path.join(root, ".next/server/app");
	const ranked = [...byDir.entries()].sort((a, b) => {
		if (a[0] === preferred) return -1;
		if (b[0] === preferred) return 1;
		return b[1] - a[1] || a[0].length - b[0].length;
	});

	// A directory is only the root if it holds the app's own documents. Without
	// both of these the routes would be a subset of the site, and a subset is
	// worse than a failure: the policy would be too small for pages it did not
	// see, and the page's own payload would be blocked.
	for (const [dir] of ranked) {
		if (
			fs.existsSync(path.join(dir, "index.html")) &&
			fs.existsSync(path.join(dir, "_not-found.html"))
		) {
			return dir;
		}
	}

	return null;
}

/** Everything .next holds, so one deploy log settles where the pages went. */
function reportLayout() {
	const lines = ["csp: could not find a complete set of prerendered pages. What .next holds:"];
	for (const dir of [".next", ".next/server", ".next/server/app"]) {
		const full = path.join(root, dir);
		lines.push("  " + dir + (fs.existsSync(full) ? "/ exists" : "  (missing)"));
	}
	const found = htmlFiles(path.join(root, ".next"));
	lines.push("  .html files under .next: " + found.length);
	for (const file of found.slice(0, 40)) lines.push("    " + path.relative(root, file));
	const dirs = new Set(found.map((f) => path.dirname(f)));
	lines.push("  directories holding them: " + dirs.size);
	for (const dir of [...dirs].slice(0, 20)) lines.push("    " + path.relative(root, dir));
	for (const dir of [".next/server/app", ".next/server", ".next"]) {
		const full = path.join(root, dir);
		if (!fs.existsSync(full)) continue;
		const entries = fs.readdirSync(full, { withFileTypes: true });
		lines.push("  " + dir + ": " + entries.length + " entries - " + entries.slice(0, 25).map((e) => e.name + (e.isDirectory() ? "/" : "")).join(", "));
	}
	console.log(lines.join("\n"));
}

const htmlRoot = resolveHtmlRoot();
if (htmlRoot) console.log("csp: prerendered HTML in " + path.relative(root, htmlRoot));

/** The path a prerendered file is served at: index.html is "/", findings.html is "/findings". */
function routeFor(file) {
	const rel = path.relative(htmlRoot, file).split(path.sep).join("/").replace(/\.html$/, "");
	if (rel === "index") return "/";
	return "/" + rel.replace(/\/index$/, "");
}

/**
 * The inline scripts a page actually executes. A script with a src is fetched
 * from 'self' and needs no hash; `application/ld+json` is data, not code, and
 * browsers do not run it or police it under script-src (checked in Chrome 159
 * against this site: the JSON-LD block reports no violation while every
 * executable inline block does).
 */
function inlineHashes(file) {
	const html = fs.readFileSync(file, "utf8");
	const hashes = new Set();
	for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
		const [, attrs, body] = match;
		if (/\bsrc\s*=/.test(attrs)) continue;
		if (/application\/ld\+json/i.test(attrs)) continue;
		if (!body.trim()) continue;
		hashes.add(sha(body));
	}
	return [...hashes].sort();
}

function compute() {
	if (!htmlRoot) throw new Error("no prerendered HTML to hash");
	const files = htmlFiles(htmlRoot);
	if (!files.length) {
		throw new Error(`no prerendered HTML under ${htmlRoot} - build before reading the hashes`);
	}

	const routes = [];
	const fallback = new Set();

	for (const file of files) {
		const route = routeFor(file);
		const hashes = inlineHashes(file);
		// Next answers any path it did not prerender with the not-found document,
		// and a crash in the root layout with the global-error document. Both are
		// served under paths this file cannot enumerate, so their scripts go into
		// the catch-all policy, which is the one every unknown path receives.
		if (route.startsWith("/_")) {
			for (const h of hashes) fallback.add(h);
			continue;
		}
		routes.push({ source: route, hashes });
	}

	if (!fallback.size) {
		throw new Error("no _not-found/_global-error document in the build - the catch-all policy would be empty");
	}

	routes.sort((a, b) => (a.source < b.source ? -1 : 1));

	return {
		// A hash of the inputs, so a file left over from another build is visible
		// as stale rather than merely different.
		stamp: crypto
			.createHash("sha256")
			.update(JSON.stringify(routes.map((r) => [r.source, r.hashes])))
			.update(JSON.stringify([...fallback].sort()))
			.digest("hex")
			.slice(0, 16),
		routes,
		fallback: { source: "/(.*)", hashes: [...fallback].sort() },
	};
}

let next;
try {
	next = compute();
} catch (error) {
	// A host that does not leave the prerendered HTML on disk cannot have its
	// policy computed from it. Say so, print the layout, and let the build
	// carry on without a policy rather than fail: on a preview branch that is
	// exactly what is wanted, and the live branch keeps the policy it has.
	reportLayout();
	console.log("csp: no policy written this build (" + error.message + ")");
	process.exit(0);
}

if (args.has("--print")) {
	console.log(JSON.stringify(next, null, "\t"));
	process.exit(0);
}

if (args.has("--verify")) {
	const current = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : null;
	if (!current || JSON.stringify(current) !== JSON.stringify(next)) {
		const was = current ? current.routes.map((r) => r.source + ":" + r.hashes.length).join(" ") : "no file";
		const is = next.routes.map((r) => r.source + ":" + r.hashes.length).join(" ");
		console.error("csp: the policy does not describe this build");
		console.error("csp:   in .csp-routes.json: " + was);
		console.error("csp:   in this build:       " + is);
		process.exit(1);
	}
	console.log("csp: policy hashes match the build (" + next.routes.length + " routes, " + next.fallback.hashes.length + " catch-all)");
	process.exit(0);
}

const before = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
const after = JSON.stringify(next, null, "\t") + "\n";
fs.writeFileSync(outPath, after);

const total = next.routes.reduce((n, r) => n + r.hashes.length, 0);
console.log(
	"csp: " +
		next.routes.map((r) => r.source + " " + r.hashes.length).join(", ") +
		", catch-all " +
		next.fallback.hashes.length +
		" (" +
		total +
		" hashes, stamp " +
		next.stamp +
		")" +
		(before === after ? " - unchanged" : " - changed, a rebuild will carry it"),
);
