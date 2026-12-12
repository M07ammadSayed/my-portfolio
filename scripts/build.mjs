#!/usr/bin/env node
/**
 * The build, in the order the numbers on the page need.
 *
 * src/data/metrics.json is imported by the page, so the figures have to be
 * final before the build that ships. A prebuild step cannot do that: at
 * prebuild time the build it is meant to describe does not exist yet, so it
 * could only report the previous one. This script builds, measures that build
 * and writes metrics.json, then builds again so the page carries the measured
 * numbers, and stops when a build measures the same as the file it was built
 * with. At that point the numbers the page prints are the numbers of the
 * bundle being deployed.
 *
 *   1. next build
 *   2. node scripts/metrics.mjs   (rewrites src/data/metrics.json if it moved)
 *   3. back to 1 while the file keeps moving, at most MAX_PASSES builds
 *   4. node scripts/sw-version.mjs, which stamps public/sw.js for this build
 *
 * A run that cannot compute something (no build output, a manifest it cannot
 * read) exits 2 and this script warns: the build keeps the numbers it already
 * has and still ships. The contrast gate in metrics.mjs is not that case, it
 * is a measured result, and it fails the build exactly as it always has.
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const metricsPath = path.join(root, "src/data/metrics.json");
const MAX_PASSES = 3;

const require = createRequire(import.meta.url);
const nextBin = (() => {
	try {
		return require.resolve("next/dist/bin/next");
	} catch {
		return path.join(root, "node_modules/next/dist/bin/next");
	}
})();

const readMetrics = () => (fs.existsSync(metricsPath) ? fs.readFileSync(metricsPath, "utf8") : "");

function run(label, args) {
	const result = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
	if (result.error) {
		console.error(label + " could not start: " + result.error.message);
		process.exit(1);
	}
	return result.status === null ? 1 : result.status;
}

for (let pass = 1; ; pass += 1) {
	const built = run("next build", [nextBin, "build", "--webpack"]);
	if (built !== 0) {
		console.error("next build failed (exit " + built + ")");
		process.exit(built);
	}

	const before = readMetrics();
	const measured = run("metrics", [path.join(root, "scripts/metrics.mjs")]);

	if (measured === 1) {
		// The contrast gate: a result, not a failure to measure.
		process.exit(1);
	}
	if (measured !== 0) {
		console.warn(
			"metrics: could not measure this build; shipping with the numbers already in src/data/metrics.json",
		);
		break;
	}

	if (readMetrics() === before) {
		console.log("metrics: build " + pass + " measures the same as the file it shipped with");
		break;
	}

	if (pass >= MAX_PASSES) {
		// Out of rebuilds. Keep the numbers this build actually carries, so the
		// page and the file still agree with each other.
		fs.writeFileSync(metricsPath, before);
		console.warn(
			"metrics: still moving after " + pass + " builds; kept the numbers this build prints",
		);
		break;
	}

	console.log("metrics: the numbers moved, rebuilding so the page carries them");
}

const stamped = run("sw-version", [path.join(root, "scripts/sw-version.mjs")]);
if (stamped !== 0) {
	console.error("sw-version failed (exit " + stamped + ")");
	process.exit(stamped);
}
