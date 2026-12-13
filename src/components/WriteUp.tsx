import DepiConsole from "@/components/DepiConsole";
import FindingArticle from "@/components/FindingArticle";
import type { WriteUp as WriteUpData } from "@/data/walkthroughs/types";

/**
 * A finding written up without the console: the headline, the article, and
 * nothing that moves.
 *
 * Kept for a write-up that has no console of its own. The DEPI write-up has
 * one now, so it renders DepiConsole instead and this component is not on any
 * page. It is still the shape a prose-only write-up needs: the same head the
 * console page opens with, in the same type, then the same article blocks that
 * page keeps under it.
 *
 * Server component, no script. The headline inside it is the page's h1.
 *
 * The head carries the same arrival the console page's head has: the four
 * lines rise in order, 0/60/120/180ms, on the keyframes the walkthrough uses.
 * That page triggers it from an observer, because its head is four screens
 * down. This page opens on its head, so it is on from the first frame and
 * needs no script to say so.
 */
export default function WriteUp({ finding }: { finding: WriteUpData }) {
	return (
		<>
			<section
				aria-labelledby="finding-title"
				className="relative z-10 mx-auto max-w-6xl px-6 pb-2 pt-10 md:pt-12"
			>
				<div className="walk-head max-w-3xl" data-arrive="true">
					<p className="label">{finding.id} · write-up</p>
					<h1
						id="finding-title"
						className="mt-3 text-[clamp(1.55rem,3.1vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]"
					>
						{finding.title}
					</h1>
					<p className="mt-5 max-w-2xl text-[15px] leading-[1.75] text-[var(--ink-2)]">
						{finding.lede}
					</p>
					<p className="mono mt-4 text-[11px] leading-[1.7] text-[var(--ink-3)]">
						{finding.honesty}
					</p>
				</div>
			</section>

			<FindingArticle
				blocks={finding.article}
				id="write-up"
				title="The findings in full"
				reveal
			/>

			<div className="mx-auto max-w-6xl px-6 pb-6">
				<p className="max-w-3xl text-[12px] leading-[1.7] text-[var(--ink-3)]">
					{finding.scope}. Both findings came out of the same review. I
					reviewed the code before merge and rated the severities. The
					application is not mine; the review, the ratings and the merge are.
				</p>
			</div>
		</>
	);
}
