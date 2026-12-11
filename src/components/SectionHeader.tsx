"use client";
import DrawIn, { DrawRule } from "./DrawIn";

/**
 * Section heading: a mono label, a plain heading in the text face, and a
 * hairline that draws in on scroll. The heading never animates its own
 * characters, so it is readable from the first frame at every width.
 */
export default function SectionHeader({
	title,
	desc,
	icon: Icon,
}: {
	icon?: React.ElementType;
	title: string;
	desc: string;
}) {
	return (
		<div className="mb-12 md:mb-16">
			<DrawIn>
				<div className="flex items-center gap-2.5">
					{Icon && (
						<Icon
							className="h-3.5 w-3.5 text-[var(--accent)]"
							aria-hidden="true"
						/>
					)}
					<span className="label">{desc}</span>
				</div>
				<h2 className="mt-3 text-[clamp(1.55rem,3.1vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]">
					{title}
				</h2>
			</DrawIn>
			<DrawRule className="mt-6" />
		</div>
	);
}
