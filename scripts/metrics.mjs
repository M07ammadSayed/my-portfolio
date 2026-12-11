#!/usr/bin/env node
/**
 * Measures the built site and writes src/data/metrics.json.
 *
 * The rule this file exists to keep: every number the page shows is measured
 * from the build that produced it, never typed in.
 *
 *  - js: every script the home route loads. That is the framework chunks from
 *    build-manifest.json, the route's own chunks from Next's per-route client
 *    reference manifest (which includes shared and error chunks the router
 *    pulls in), and the async chunks in react-loadable-manifest.json. The set
 *    was checked against a real page load: the same eleven files, no more.
 *  - css: every stylesheet the build emits for the route.
 *  - contrast: the worst text ratio on the page, computed over every ink token
 *    against every surface token with the WCAG 2.1 formula. Not the best pair:
 *    the worst one, because that is the one a reader can fail on.
 *
 * `--verify` re-measures and exits non-zero on drift. The build runs it after
 * the final pass, so the page can never show a figure the build did not make.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const cssPath = path.join(root, "src/app/globals.css");
const outPath = path.join(root, "src/data/metrics.json");
const nextDir = path.join(root, ".next");

const read = (p) => fs.readFileSync(p, "utf8");
const json = (p) => JSON.parse(read(p));

function token(name) {
	const m = read(cssPath).match(new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{3,8})"));
	if (!m) throw new Error("token --" + name + " not found in globals.css");
	return m[1];
}

function luminance(hex) {
	const h = hex.replace("#", "");
	const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
	const [r, g, b] = [0, 2, 4].map((i) => {
		const c = parseInt(full.slice(i, i + 2), 16) / 255;
		return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
	const x = luminance(a);
	const y = luminance(b);
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const gzipBytes = (rel) => {
	const p = path.join(nextDir, rel);
	return fs.existsSync(p) ? zlib.gzipSync(fs.readFileSync(p), { level: 9 }).length : 0;
};

/** Every script the home route loads, from three build manifests. */
function routeScripts() {
	const buildManifest = path.join(nextDir, "build-manifest.json");
	if (!fs.existsSync(buildManifest)) {
		throw new Error("no .next/build-manifest.json: run next build first");
	}
	const framework = json(buildManifest).rootMainFiles || [];

	const clientRef = path.join(nextDir, "server/app/page_client-reference-manifest.js");
	const routeChunks = fs.existsSync(clientRef)
		? [...read(clientRef).matchAll(/static\/chunks\/[A-Za-z0-9._/-]*?\.js/g)].map((m) => m[0])
		: [];

	const loadablePath = path.join(nextDir, "react-loadable-manifest.json");
	const asyncChunks = fs.existsSync(loadablePath)
		? Object.values(json(loadablePath)).flatMap((entry) => entry.files || [])
		: [];

	const app = [...new Set([...routeChunks, ...asyncChunks])].filter(
		(f) => !framework.includes(f),
	);
	return { framework: [...new Set(framework)], app };
}

const inks = ["ink", "ink-2", "ink-3", "accent"];
const surfaces = ["ground", "panel", "panel-2"];
let worst = { ratio: Infinity, ink: "", surface: "" };
for (const i of inks) {
	for (const s of surfaces) {
		const ratio = contrast(token(i), token(s));
		if (ratio < worst.ratio) worst = { ratio, ink: i, surface: s };
	}
}

const { framework, app } = routeScripts();
const jsFramework = framework.reduce((sum, f) => sum + gzipBytes(f), 0);
const jsApp = app.reduce((sum, f) => sum + gzipBytes(f), 0);

const cssDir = path.join(nextDir, "static/css");
const cssFiles = fs.existsSync(cssDir)
	? fs.readdirSync(cssDir).filter((f) => f.endsWith(".css"))
	: [];
const cssBytes = cssFiles.reduce(
	(sum, f) => sum + gzipBytes(path.join("static/css", f)),
	0,
);

const measured = {
	contrast: +worst.ratio.toFixed(2),
	contrastPair: `--${worst.ink} on --${worst.surface}`,
	jsKb: +((jsFramework + jsApp) / 1024).toFixed(1),
	jsFrameworkKb: +(jsFramework / 1024).toFixed(1),
	jsAppKb: +(jsApp / 1024).toFixed(1),
	cssKb: +(cssBytes / 1024).toFixed(1),
	files: framework.length + app.length + cssFiles.length,
	measuredAt: new Date().toISOString().slice(0, 10),
	source: "gzipped, every script and stylesheet this route loads",
};

const verify = process.argv.includes("--verify");
const previous = fs.existsSync(outPath) ? json(outPath) : null;
const keys = ["contrast", "jsKb", "cssKb"];
const drift = previous ? keys.filter((k) => previous[k] !== measured[k]) : keys;

if (verify && drift.length) {
	console.error(
		"metrics drifted: " +
			drift.map((k) => k + " recorded " + previous[k] + ", now " + measured[k]).join("; "),
	);
	process.exit(1);
}

if (drift.length) {
	fs.writeFileSync(outPath, JSON.stringify(measured, null, 1) + "\n");
	console.log("metrics written: " + JSON.stringify(measured));
} else {
	console.log("metrics unchanged: " + JSON.stringify(measured));
}
