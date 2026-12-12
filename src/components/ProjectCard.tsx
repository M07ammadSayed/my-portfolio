"use client";
import { ExternalLink } from "lucide-react";

interface ProjectCardProps {
	title: string;
	desc: string;
	bullets?: string[];
	link?: string;
	tags: string[];
}

export default function ProjectCard({
	title,
	desc,
	bullets,
	link,
	tags,
}: ProjectCardProps) {
	// A card without a real destination must not be a link at all: an href of
	// "#" scrolls the page to the top and reads as a broken link.
	const isLinkValid = Boolean(link && link !== "#");

	const body = (
		<div className="flex h-full flex-col p-6 md:p-7">
			<div className="flex items-start justify-between gap-3">
				<h3 className="text-[15px] font-semibold leading-[1.4] tracking-[-0.01em] text-[var(--ink)] md:text-base">
					{title}
				</h3>
				{isLinkValid && (
					<ExternalLink
						size={13}
						aria-hidden="true"
						className="mt-1 shrink-0 text-[var(--ink-3)] transition-colors group-hover:text-[var(--accent)]"
					/>
				)}
			</div>

			<p className="mt-2 text-[13px] leading-[1.65] text-[var(--ink-2)]">
				{desc}
			</p>

			{bullets && bullets.length > 0 && (
				<ul className="m-0 mt-4 flex-1 list-none space-y-2 p-0">
					{bullets.map((bullet) => (
						<li
							key={bullet}
							className="flex gap-2.5 text-[13px] leading-[1.65] text-[var(--ink-2)]"
						>
							<span
								aria-hidden="true"
								className="mono mt-[1px] shrink-0 text-[var(--accent)]"
							>
								—
							</span>
							<span>{bullet}</span>
						</li>
					))}
				</ul>
			)}

			<div className="mt-5 flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--hairline)] pt-3">
				{tags.map((tag) => (
					<span
						key={tag}
						className="mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-3)]"
					>
						{tag}
					</span>
				))}
			</div>
		</div>
	);

	return (
		<div className="group relative flex h-full flex-col border border-[var(--hairline)] bg-[var(--panel)] transition-colors duration-200 hover:border-[var(--hairline-2)]">
			{isLinkValid ? (
				<a
					href={link}
					target="_blank"
					rel="noopener noreferrer"
					className="flex h-full flex-col"
					aria-label={"Open " + title + " in a new tab"}
				>
					{body}
				</a>
			) : (
				<div className="flex h-full flex-col">{body}</div>
			)}
		</div>
	);
}
