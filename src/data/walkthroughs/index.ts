import type { Finding, FindingSummary, WriteUp } from "@/data/walkthroughs/types";
import depi from "@/data/walkthroughs/depi-two-findings";
import sec02 from "@/data/walkthroughs/sec-02";

/**
 * Every finding that has a write-up.
 *
 * This is the list the homepage cards and the /findings routes are built from:
 * one entry here is one card and one page, and the content of that page is the
 * entry itself. Adding the next finding is a new file in this directory plus
 * one line below. Nothing in the layout, the routes or the console knows how
 * many findings there are.
 *
 * Two shapes are written up here. A `Finding` is walked through by the console:
 * one request, six beats. A `WriteUp` is prose and code only, for a write-up
 * that covers more than one finding and so has no single request to walk. The
 * index, the sitemap and the routes read `allFindings`, which is both.
 *
 * The tally of the whole assessment (six closed, three critical, three high)
 * is a different number and lives in src/data/findings.ts: not every finding
 * that was closed has been written up, and the page never claims otherwise.
 */
export const walkthroughs: Finding[] = [sec02];

/** Findings told as prose and code, without the console. */
export const writeUps: WriteUp[] = [depi];

/** Every finding with a page of its own. */
export const allFindings: FindingSummary[] = [...walkthroughs, ...writeUps];

/** The one the homepage walks through inline. */
export const featured = walkthroughs[0];

/** True for a write-up: it has an article and no console beats. */
export function isWriteUp(finding: Finding | WriteUp): finding is WriteUp {
	return "article" in finding && !("beats" in finding);
}

export function bySlug(slug: string): Finding | WriteUp | undefined {
	return [...walkthroughs, ...writeUps].find((finding) => finding.slug === slug);
}
