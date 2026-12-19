import { Fragment } from "react";
import RevealOnEnter from "@/components/RevealOnEnter";
import CodeScroll from "@/components/CodeScroll";
import type { ArticleBlock } from "@/data/walkthroughs/types";

/**
 * The long-form write-up under the console.
 *
 * The walkthrough above is the short version. This is the record: prose and
 * code, in the order a reader who wants the whole finding would read them. It
 * is a server component and ships no script.
 *
 * Everything here is drawn from what the page already has: the same mono and
 * label classes, the same panel, hairline and ink tokens, and the same code
 * chrome the hero exhibit uses (a captioned panel that wraps rather than
 * scrolls, so a long line cannot push the page sideways on a phone).
 */

/* `code`, **bold** and [links](url) are the only inline forms the content
   uses. Anything else in the text is printed as it was written. */
const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;

function inline(text: string): React.ReactNode[] {
	const out: React.ReactNode[] = [];
	let last = 0;
	let match: RegExpExecArray | null;
	INLINE.lastIndex = 0;
	while ((match = INLINE.exec(text)) !== null) {
		if (match.index > last) out.push(text.slice(last, match.index));
		const token = match[0];
		const key = `${match.index}-${token.length}`;
		if (token.startsWith("`")) {
			/* A path breaks after a slash, the way a path should, rather than
			   mid-word at the edge of a phone column. */
			const body = token.slice(1, -1);
			out.push(
				<code
					key={key}
					className="mono border border-[var(--hairline)] bg-[var(--panel)] px-[0.35em] py-[0.05em] text-[0.85em] [overflow-wrap:anywhere] text-[var(--ink)]"
				>
					{body.includes("/")
						? body.split("/").map((part, i, all) => (
								<Fragment key={i}>
									{part}
									{i < all.length - 1 ? (
										<>
											<span aria-hidden="true">/</span>
											<wbr />
										</>
									) : null}
								</Fragment>
							))
						: body}
				</code>,
			);
		} else if (token.startsWith("**")) {
			out.push(
				<strong key={key} className="font-semibold text-[var(--ink)]">
					{token.slice(2, -2)}
				</strong>,
			);
		} else {
			const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
			if (link) {
				out.push(
					<a
						key={key}
						href={link[2]}
						target="_blank"
						rel="noopener noreferrer"
						className="text-[var(--accent)] underline underline-offset-2 transition-colors hover:text-[var(--ink)]"
					>
						{link[1]}
					</a>,
				);
			} else {
				out.push(token);
			}
		}
		last = match.index + token.length;
	}
	if (last < text.length) out.push(text.slice(last));
	return out;
}

function CodeBlock({
	file,
	note,
	lines,
}: {
	file?: string;
	note?: string;
	lines: string[];
}) {
	return (
		<figure className="m-0 min-w-0 max-w-full border border-[var(--hairline)] bg-[var(--panel)]">
			{file || note ? (
				<figcaption className="flex flex-col items-start gap-y-1 border-b border-[var(--hairline)] px-4 py-2.5 md:flex-row md:flex-wrap md:items-baseline md:gap-x-3">
					{file ? (
						<span className="mono min-w-0 flex-1 text-[12px] leading-[1.6] text-[var(--ink-3)] md:text-[12px]">
							{/* Break opportunities after each slash, so a long path wraps
							    where a path should rather than mid-word. */}
							{file.split("/").map((part, i, all) => (
								<Fragment key={i}>
									{part}
									{i < all.length - 1 ? (
										<>
											<span aria-hidden="true">/</span>
											<wbr />
										</>
									) : null}
								</Fragment>
							))}
						</span>
					) : null}
					{note ? (
						<span className="mono shrink-0 text-[12px] text-[var(--ink-3)]">
							{note}
						</span>
					) : null}
				</figcaption>
			) : null}
			<CodeScroll>
			<pre
				tabIndex={0}
				aria-label="Code block, scrolls horizontally"
				className="code-scroll mono m-0 min-w-0 max-w-full overflow-x-auto px-4 py-3 text-[12px] leading-[1.7] md:text-[12px] md:leading-[1.7]"
			>
				{lines.map((line, i) => (
					<div
						key={i}
						className="whitespace-pre text-[var(--ink-2)]"
					>
						{line || " "}
					</div>
				))}
			</pre>
			</CodeScroll>
		</figure>
	);
}

export default function FindingArticle({
	blocks,
	id,
	title = "The finding in full",
	reveal = false,
}: {
	blocks: ArticleBlock[];
	/** Anchor for the page, so the write-up can be linked to directly. */
	id?: string;
	/** The section's own heading. A write-up that covers more than one finding says so. */
	title?: string;
	/**
	 * Let the headings arrive as the reader reaches them. Off by default: this
	 * article also sits under the console on a finding's own page, where the
	 * console is the thing that moves and the prose should hold still.
	 */
	reveal?: boolean;
}) {
	// The stagger the console gives its own four lines, kept for the headings:
	// a section heading leads, the sub-headings under it step 60ms apart, and
	// the fourth step is the last one used.
	let step = 0;
	const delays = blocks.map((block) => {
		if (block.kind === "h") {
			step = 0;
			return 0;
		}
		if (block.kind === "h4") {
			step = Math.min(step + 1, 3);
			return step * 60;
		}
		return 0;
	});

	// Nothing is hidden until the script has armed it, so the attributes alone
	// are inert on a page that does not render the reveal.
	const arriving = (delay: number) =>
		reveal
			? {
					"data-reveal": "",
					style: { "--reveal-delay": `${delay}ms` } as React.CSSProperties,
				}
			: {};

	return (
		<section
			id={id}
			aria-labelledby="write-up-title"
			className="relative z-10 mx-auto max-w-6xl px-6 pb-4 pt-2 md:pb-6"
		>
			{reveal && id ? <RevealOnEnter scope={`#${id}`} /> : null}
			<div className="border-t border-[var(--hairline)] pt-10 md:pt-12">
				<p className="label">the full write-up</p>
				<h2
					id="write-up-title"
					{...arriving(0)}
					className="mt-3 text-[clamp(1.35rem,2.6vw,1.9rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--ink)]"
				>
					{title}
				</h2>
			</div>

			<div className="mt-8 max-w-3xl">
				{blocks.map((block, i) => {
					switch (block.kind) {
						case "h":
							return (
								<h3
									key={i}
									{...arriving(delays[i])}
									className="mt-10 text-[clamp(1.15rem,1.9vw,1.5rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--ink)] first:mt-0"
								>
									{block.text}
								</h3>
							);
						case "p":
							return (
								<p
									key={i}
									className="mt-4 max-w-[66ch] text-[15px] leading-[1.7] text-[var(--ink-2)]"
								>
									{inline(block.text)}
								</p>
							);
						case "h4":
							return (
								<h4
									key={i}
									{...arriving(delays[i])}
									className="mt-8 text-[clamp(1.02rem,1.5vw,1.15rem)] font-semibold leading-[1.3] tracking-[-0.015em] text-[var(--ink)]"
								>
									{block.text}
								</h4>
							);
						case "list":
							return (
								<ul key={i} className="mt-4 space-y-2">
									{block.items.map((item, j) => (
										<li
											key={j}
											className="relative max-w-[66ch] pl-5 text-[15px] leading-[1.7] text-[var(--ink-2)]"
										>
											<span
												aria-hidden="true"
												className="mono absolute left-0 top-0 text-[var(--ink-3)]"
											>
												·
											</span>
											{inline(item)}
										</li>
									))}
								</ul>
							);
						case "code":
							return (
								<div key={i} className="mt-5">
									<CodeBlock
										file={block.file}
										note={block.note}
										lines={block.lines}
									/>
								</div>
							);
						default:
							return null;
					}
				})}
			</div>
		</section>
	);
}
