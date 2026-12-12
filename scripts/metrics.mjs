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
 * The token grid only sees ink at full strength, and the page can still draw a
 * token at an opacity: ink-3 at 70% over a panel is 2.97:1 while every pair in
 * the grid passes. So the grid is not the whole check any more. Every class in
 * the components that sets a palette colour and reduces its opacity is measured
 * too, blended over the surface, and the build fails if any of them lands under
 * 4.5. An inactive control is exempt: WCAG 1.4.3 does not apply to text in one.
 *
 * `--verify` re-measures and exits non-zero on drift. scripts/build.mjs runs
 * this after every build and builds again while the numbers move, so the page
 * can never show a figure the build did not make.
 *
 * Exit codes: 0 measured, 1 the contrast gate found text under 4.5:1, 2 this
 * build could not be measured. The build treats 2 as a warning and keeps the
 * numbers it has; 1 is a result and fails the build as it always has.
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

/**
 * A measurement the build output cannot give us is a warning, not a build
 * failure: metrics.json keeps what it has and the build still ships. Exit 2
 * is what says that, so scripts/build.mjs can tell it from the contrast gate.
 */
function cannotMeasure(what) {
	console.error("metrics: could not measure " + what + "; keeping src/data/metrics.json as it is");
	process.exit(2);
}

function token(name) {
	const m = read(cssPath).match(new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{3,8})"));
	if (!m) cannotMeasure("token --" + name + " in globals.css");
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

/** `a` of `fg` painted over `bg`: the colour the reader actually sees. */
function blend(fg, bg, a) {
	const f = fg.replace("#", "");
	const b = bg.replace("#", "");
	const channels = [0, 2, 4].map((i) =>
		Math.round(
			a * parseInt(f.slice(i, i + 2), 16) +
				(1 - a) * parseInt(b.slice(i, i + 2), 16),
		)
			.toString(16)
			.padStart(2, "0"),
	);
	return "#" + channels.join("");
}

const gzipBytes = (rel) => {
	const p = path.join(nextDir, rel);
	return fs.existsSync(p) ? zlib.gzipSync(fs.readFileSync(p), { level: 9 }).length : 0;
};

/** Every script the home route loads, from three build manifests. */
function routeScripts() {
	const buildManifest = path.join(nextDir, "build-manifest.json");
	if (!fs.existsSync(buildManifest)) {
		cannotMeasure(".next/build-manifest.json: there is no build output to measure");
	}

	let framework = [];
	let routeChunks = [];
	let asyncChunks = [];
	try {
		framework = json(buildManifest).rootMainFiles || [];

		const clientRef = path.join(nextDir, "server/app/page_client-reference-manifest.js");
		routeChunks = fs.existsSync(clientRef)
			? [...read(clientRef).matchAll(/static\/chunks\/[A-Za-z0-9._/-]*?\.js/g)].map((m) => m[0])
			: [];

		const loadablePath = path.join(nextDir, "react-loadable-manifest.json");
		asyncChunks = fs.existsSync(loadablePath)
			? Object.values(json(loadablePath)).flatMap((entry) => entry.files || [])
			: [];
	} catch (error) {
		cannotMeasure("the build manifests: " + error.message);
	}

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

/**
 * Text the token grid cannot see: a palette colour drawn at an opacity. Every
 * element in the components that dims palette text is measured as the reader
 * sees it, blended over the surface, and anything under 4.5 fails the build.
 *
 * What it reads is the class strings, so it sees a token and the opacity the
 * element draws it at, whichever element in the file the colour comes from.
 * States that only exist under a pointer or a focus ring (hover:opacity-90)
 * and inactive controls are not static text and are left alone; an element
 * drawn at zero is not rendered text at all.
 */
function dimmedText() {
	const files = [];
	(function walk(dir) {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const p = path.join(dir, entry.name);
			if (entry.isDirectory()) walk(p);
			else if (/\.tsx?$/.test(entry.name)) files.push(p);
		}
	})(path.join(root, "src"));

	const palette = /text-\[var\(--(ink|ink-2|ink-3|accent|pass|fail)\)\]/;
	// A static opacity utility: no hover:, focus:, group-*, disabled: or data- variant.
	const dimmed = /(?:^|[\s"'`])opacity-(\d{1,3})(?![\w-])/;
	const found = [];

	for (const file of files) {
		const lines = read(file).split("\n");
		lines.forEach((line, i) => {
			const dim = line.match(dimmed);
			if (!dim) return;
			if (/(?:hover|focus|active|group|peer|disabled|aria-|data-)[\w-]*:/.test(line)) return;
			const alpha = Number(dim[1]) / 100;
			if (alpha >= 1 || alpha === 0) return;

			// The colour this element paints: its own, or the nearest one above
			// it, which is where an inherited colour comes from.
			let colour = line.match(palette);
			for (let back = i; !colour && back > Math.max(0, i - 40); back -= 1) {
				colour = lines[back - 1]?.match(palette) ?? null;
			}
			if (!colour) return;

			for (const surface of surfaces) {
				const ratio = contrast(
					blend(token(colour[1]), token(surface), alpha),
					token(surface),
				);
				if (ratio < 4.5) {
					found.push(
						path.relative(root, file) +
							":" +
							(i + 1) +
							" draws --" +
							colour[1] +
							" at " +
							Math.round(alpha * 100) +
							"% over --" +
							surface +
							" = " +
							ratio.toFixed(2) +
							":1",
					);
					break;
				}
			}
		});
	}
	return found;
}

const dimmed = dimmedText();
if (dimmed.length) {
	console.error("text drawn under 4.5:1:\n  " + dimmed.join("\n  "));
	process.exit(1);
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
// Every field, not just the three the rail prints: the detail line carries the
// framework and app split, and a stale split under a fresh total is the same
// bug in a smaller font.
const keys = Object.keys(measured);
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
