#!/usr/bin/env node
/**
 * Measures the built site and writes src/data/metrics.json.
 *
 * Nothing here is typed in by hand:
 *  - contrast is computed with the WCAG 2.1 relative-luminance formula from
 *    the --ink and --ground values in src/app/globals.css, so it cannot drift
 *    from the palette that actually ships;
 *  - js and css are the gzipped bytes of the entry files this route loads,
 *    read from .next after `next build`: the framework, main and polyfill
 *    chunks named in build-manifest.json, the app layout and page chunks, and
 *    every stylesheet the build emitted.
 *
 * `--verify` re-measures and exits non-zero if the recorded numbers no longer
 * match the build, which is what the build script runs after its final pass.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const cssPath = path.join(root, "src/app/globals.css");
const outPath = path.join(root, "src/data/metrics.json");
const nextDir = path.join(root, ".next");

function token(name) {
	const css = fs.readFileSync(cssPath, "utf8");
	const m = css.match(new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{3,8})"));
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
	const hi = Math.max(x, y);
	const lo = Math.min(x, y);
	return (hi + 0.05) / (lo + 0.05);
}

const gzip = (file) => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;

function entryFiles() {
	const manifestPath = path.join(nextDir, "build-manifest.json");
	if (!fs.existsSync(manifestPath)) {
		throw new Error("no .next/build-manifest.json: run next build first");
	}
	const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
	const rel = new Set(manifest.rootMainFiles || []);
	const appDir = path.join(nextDir, "static/chunks/app");
	for (const name of fs.existsSync(appDir) ? fs.readdirSync(appDir) : []) {
		if (/^(layout|page)-.*\.js$/.test(name)) rel.add("static/chunks/app/" + name);
	}
	return [...rel];
}

const ink = token("ink");
const ground = token("ground");
const files = entryFiles();
const jsBytes = files.reduce((sum, f) => {
	const p = path.join(nextDir, f);
	return fs.existsSync(p) ? sum + gzip(p) : sum;
}, 0);

const cssDir = path.join(nextDir, "static/css");
const cssFiles = fs.existsSync(cssDir)
	? fs.readdirSync(cssDir).filter((f) => f.endsWith(".css"))
	: [];
const cssBytes = cssFiles.reduce((sum, f) => sum + gzip(path.join(cssDir, f)), 0);

const measured = {
	contrast: +contrast(ink, ground).toFixed(2),
	ink,
	ground,
	jsKb: +(jsBytes / 1024).toFixed(1),
	cssKb: +(cssBytes / 1024).toFixed(1),
	files: files.length + cssFiles.length,
	measuredAt: new Date().toISOString().slice(0, 10),
	source: "next build output, gzipped",
};

const verify = process.argv.includes("--verify");
const previous = fs.existsSync(outPath)
	? JSON.parse(fs.readFileSync(outPath, "utf8"))
	: null;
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
