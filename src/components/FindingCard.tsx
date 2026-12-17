import Link from "next/link";
import type { FindingSummary } from "@/data/walkthroughs/types";

/**
 * One finding, as a card: the id, the severity, the headline, and one line of
 * what happened. The card is a link and nothing else, so it ships no script
 * and holds no state.
 *
 * The severity takes the colour of a verdict, which is the only other colour
 * the page has: red for critical, the accent for high, ink for the rest.
 * Nothing decorative uses those two.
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

export default function FindingCard({
	finding,
	level = 3,
}: {
	finding: FindingSummary;
	/** 2 on the findings index, where the page's h1 is the only heading above it. */
	level?: 2 | 3;
}) {
	const Heading = level === 2 ? "h2" : "h3";
	return (
		<Link
			href={`/findings/${finding.slug}`}
			className="group flex h-full flex-col border border-[var(--hairline)] bg-[var(--panel)] p-6 transition-colors duration-300 hover:border-[var(--hairline-2)] md:p-7"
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
				{/* The class of defect rides on the top row where there is room for
				    it, and drops out on a phone, where the id and the severity are
				    the two things a reader needs. */}
				<span className="mono ml-auto hidden text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)] sm:inline">
					{finding.name}
				</span>
			</div>

			<Heading className="mt-5 text-[clamp(1.1rem,1.8vw,1.35rem)] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink)]">
				{finding.title}
			</Heading>
			<p className="mb-6 mt-3 max-w-[54ch] text-[15px] leading-[1.65] text-[var(--ink-2)]">
				{finding.summary}
			</p>

			<div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--hairline)] pt-4">
				<span className="mono text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)]">
					{finding.scope}
				</span>
				<span className="mono inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.13em] text-[var(--accent)]">
					Read the write-up
					<span
						aria-hidden="true"
						className="transition-transform duration-300 group-hover:translate-x-1"
					>
						→
					</span>
				</span>
			</div>
		</Link>
	);
}
