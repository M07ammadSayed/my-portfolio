import { closedInReview } from "@/data/findings";

/**
 * The findings that were closed in the review and have no page of their own.
 *
 * The index says "two of six written up", and without this the other four are
 * a number a reader has to take on trust. Here they are as rows: the id, the
 * rating the repository gave them, what was wrong in one line, the surface it
 * was on, and the commit that closed it. Rows, not cards, because there is no
 * page to open: a card that led nowhere would be a promise the site does not
 * keep.
 *
 * Severity takes the verdict colours the cards use, so the same rating reads
 * the same way everywhere on the site. BLOCKING has no Critical/High rating
 * in the repository, and it is shown as the repository filed it.
 */
function severityClass(severity: string) {
	switch (severity.toLowerCase()) {
		case "critical":
			return "border-[var(--fail)]/45 text-[var(--fail)]";
		case "high":
			return "border-[var(--accent)]/45 text-[var(--accent)]";
		default:
			return "border-[var(--hairline-2)] text-[var(--ink-2)]";
	}
}

export default function ClosedFindings() {
	return (
		<div className="mt-10">
			<div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-t border-[var(--hairline)] pt-6">
				<p className="label">Closed in the review, no page of their own</p>
				<p className="mono text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
					{closedInReview.length} findings
				</p>
			</div>

			<ul className="mt-6 border-t border-[var(--hairline)]">
				{closedInReview.map((finding) => (
					<li
						key={finding.id}
						className="group border-b border-[var(--hairline)] py-5"
					>
						<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
							<span className="mono text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
								{finding.id}
							</span>
							<span
								className={
									"mono border px-2 py-0.5 text-[11px] uppercase tracking-[0.12em] " +
									severityClass(finding.severity)
								}
							>
								{finding.severity}
							</span>
							<span className="mono ml-auto hidden text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)] sm:inline">
								{finding.name}
							</span>
						</div>

						<h3 className="mt-3 text-[15.5px] font-semibold leading-[1.35] tracking-[-0.01em] text-[var(--ink)]">
							{finding.title}
						</h3>
						<p className="mt-2 max-w-[62ch] text-[13px] leading-[1.7] text-[var(--ink-2)]">
							{finding.summary}
						</p>

						<div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5">
							<span className="mono text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)]">
								{finding.surface}
							</span>
							<span className="mono text-[11px] tracking-[0.05em] text-[var(--ink-3)]">
								closed in {finding.fix}
							</span>
						</div>
					</li>
				))}
			</ul>

			<p className="mono mt-5 max-w-3xl text-[11.5px] leading-[1.7] text-[var(--ink-3)]">
				Ratings here are the repository&rsquo;s own. The review filed DEPI-03
				as blocking without putting it on the Critical/High scale, so it is
				shown that way rather than promoted to fit a tally.
			</p>
		</div>
	);
}
