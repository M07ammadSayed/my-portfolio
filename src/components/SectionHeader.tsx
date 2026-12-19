"use client";
import DrawIn, { DrawRule } from "./DrawIn";

/**
 * The head of a section below the hero.
 *
 * One rule draws itself across the container, the section's name and its
 * count sit on one line under it, then the heading, then one sentence in the
 * reading size. Every section uses this, so the page has a single chapter
 * marker rather than one per section author: the reader learns it once.
 *
 * The count on the right is passed in from the same array the section
 * renders, so it cannot drift from what is under it. The sentence below the
 * heading is set in the reading size, not in the mono label: a full sentence
 * in 11px caps is a label that has to be decoded, and this is the one place
 * in a section that is meant to be read rather than scanned.
 */
export default function SectionHeader({
	label,
	title,
	desc,
	meta,
	icon: Icon,
	level = "lg",
	titleId,
}: {
	/** The section's name, in the mono label style. */
	label: string;
	/** The heading. */
	title: string;
	/** One sentence on what the section holds. */
	desc?: string;
	/** A count, read from the section's own data. */
	meta?: string;
	icon?: React.ElementType;
	/** `md` is for a header nested inside another section. */
	level?: "lg" | "md";
	titleId?: string;
}) {
	const big = level === "lg";
	const showLabel = label.trim().toLowerCase() !== title.trim().toLowerCase();
	return (
		<div className={big ? "mb-10 md:mb-14" : "mb-7 md:mb-9"}>
			<DrawRule />
			<DrawIn>
				<div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1.5">
					<span className="flex items-center gap-2.5">
						{/* The icon exists to sit beside the label. When the label is the
						    title and is therefore not printed, an icon on its own is a
						    stray glyph over the heading, so it goes with it. */}
						{showLabel && Icon && (
							<Icon
								className="h-3.5 w-3.5 text-[var(--accent)]"
								aria-hidden="true"
							/>
						)}
						{showLabel && <span className="label">{label}</span>}
					</span>
					{meta && (
						<span className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
							{meta}
						</span>
					)}
				</div>
				<h2
					id={titleId}
					className={
						big
							? "mt-3 text-[clamp(1.55rem,3.1vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]"
							: "mt-2 text-[1.2rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink)]"
					}
				>
					{title}
				</h2>
			</DrawIn>
			{desc && (
				<DrawIn delay={60}>
					<p className="mt-3 max-w-2xl text-[15px] leading-[1.7] text-[var(--ink-2)]">
						{desc}
					</p>
				</DrawIn>
			)}
		</div>
	);
}
