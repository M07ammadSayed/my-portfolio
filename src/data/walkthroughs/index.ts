import type { Finding } from "@/data/walkthroughs/types";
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
 * The tally of the whole assessment (six closed, three critical, three high)
 * is a different number and lives in src/data/findings.ts: not every finding
 * that was closed has been written up, and the page never claims otherwise.
 */
export const walkthroughs: Finding[] = [sec02];

/** The one the homepage walks through inline. */
export const featured = walkthroughs[0];

export function bySlug(slug: string): Finding | undefined {
	return walkthroughs.find((finding) => finding.slug === slug);
}
