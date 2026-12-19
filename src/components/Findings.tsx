import Link from "next/link";
import SectionHeader from "./SectionHeader";
import counts from "@/data/findings";
import { allFindings } from "@/data/walkthroughs";
import FindingCard from "./FindingCard";

/**
 * The index of findings, under the one the homepage walks through inline.
 *
 * It is built from src/data/walkthroughs, so it is never empty and never out
 * of date: one finding is one card, six are six. With a single card it is one
 * full-width card rather than a grid with a hole in it.
 *
 * No script: the cards are links, so this section costs the homepage nothing
 * in JavaScript.
 */
export default function Findings() {
	const unwritten = Math.max(counts.closed - allFindings.length, 0);

	return (
		<section
			id="findings"
			aria-labelledby="findings-title"
			className="relative z-10 mx-auto max-w-6xl px-6 pt-8 pb-2 md:pt-10 md:pb-4"
		>
			<SectionHeader
				label="Findings"
				title="Each finding gets a page."
				titleId="findings-title"
				meta={`${allFindings.length} of ${counts.closed} closed findings written up`}
				desc={`A card opens the full write-up: the request, the check that was missing, the fix, and the test that holds it. ${
					unwritten > 0
						? `The other ${unwritten} were closed in the same review; they are listed on the findings page with the surface and the commit that closed each one.`
						: "All of them are written up."
				}`}
			/>

			<div
				className={
					allFindings.length > 1 ? "grid gap-5 md:grid-cols-2" : ""
				}
			>
				{allFindings.map((finding) => (
					<FindingCard key={finding.slug} finding={finding} />
				))}
			</div>

			<Link
				href="/findings"
				className="group mt-6 inline-flex items-center gap-2 border border-[var(--hairline)] px-4 py-2.5 mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-2)] transition-colors duration-300 hover:border-[var(--hairline-2)] hover:text-[var(--ink)]"
			>
				All {counts.closed} findings
				<span
					aria-hidden="true"
					className="text-[var(--accent)] transition-transform duration-300 group-hover:translate-x-1"
				>
					→
				</span>
			</Link>

			<p className="mono mt-6 max-w-3xl text-[12px] leading-[1.7] text-[var(--ink-3)]">
				Every write-up here is a review of code I did not write. The review,
				the rating and the regression tests I asked for are the part I did.
			</p>
		</section>
	);
}
