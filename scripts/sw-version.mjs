#!/usr/bin/env node
/**
 * Stamps public/sw.js with a cache version for this build.
 *
 * The service worker's cache name has to change when the build changes,
 * otherwise the previous deployment's assets sit in the cache until someone
 * clears storage by hand. The version is a hash of everything in
 * .next/static, so it moves whenever a chunk, stylesheet or font does.
 *
 * Runs after the final `next build`; public/ is served as it sits on disk, so
 * the stamped file is what the deployment serves.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const swPath = path.join(root, "public/sw.js");
const staticDir = path.join(root, ".next/static");
const placeholder = /^const BUILD_ID = "[^"]*";$/m;

function walk(dir) {
	const files = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) files.push(...walk(full));
		else files.push(full);
	}
	return files;
}

if (!fs.existsSync(staticDir)) {
	throw new Error("No .next/static: run next build before stamping sw.js");
}

const files = walk(staticDir).sort();
const hash = createHash("sha256");
for (const file of files) {
	hash.update(path.relative(staticDir, file));
	hash.update(fs.readFileSync(file));
}
const version = hash.digest("hex").slice(0, 12);

const source = fs.readFileSync(swPath, "utf8");
if (!placeholder.test(source)) {
	throw new Error("public/sw.js has no BUILD_ID line to stamp");
}

fs.writeFileSync(swPath, source.replace(placeholder, `const BUILD_ID = "${version}";`));
console.log(`sw.js cache version: ${version} (${files.length} build files)`);
