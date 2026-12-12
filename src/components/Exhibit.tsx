import { exhibit } from "@/data/exhibit";

/**
 * The hero exhibit: real code, the marked line, the finding named beside it.
 * It is on screen at first paint. Nothing here needs a key, a hover or a
 * click to be read.
 */
export default function Exhibit() {
	const { file, finding, lines, mark, annotation, note } = exhibit;

	return (
		<figure
			data-install-avoid=""
			className="m-0 min-w-0 max-w-full border border-[var(--hairline)] bg-[var(--panel)]"
		>
			<figcaption className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--hairline)] px-4 py-3">
				{/* The path is the finding's address: it wraps onto a second line
				    rather than losing its end to an ellipsis, which is the part
				    that says which test file this is. */}
				<span className="mono min-w-0 flex-1 [overflow-wrap:anywhere] text-[11px] text-[var(--ink-3)]">
					{file}
				</span>
				<span className="mono shrink-0 border border-[var(--accent)]/40 px-2 py-0.5 text-[11px] uppercase tracking-[0.13em] text-[var(--accent)]">
					{finding.id} · {finding.severity}
				</span>
			</figcaption>

			<div className="min-w-0 max-w-full overflow-x-auto">
				<pre className="mono m-0 w-full py-3 [overflow-wrap:anywhere] text-[11px] leading-[1.75] md:text-[11.5px]">
					{lines.map((line) => {
						const marked = line.n === mark;
						return (
							<div
								key={line.n}
								className={
									marked
										? "flex bg-[var(--accent-soft)] border-l-2 border-[var(--accent)]"
										: "flex border-l-2 border-transparent"
								}
							>
								<span
									className={
										"w-9 shrink-0 select-none pr-2 text-right " +
										(marked
											? "text-[var(--ink-2)]"
											: "text-[var(--ink-3)]")
									}
								>
									{line.n}
								</span>
								<span
									className={
										marked
											? "whitespace-pre-wrap pr-4 text-[var(--ink)]"
											: "whitespace-pre-wrap pr-4 text-[var(--ink-2)]"
									}
								>
									{line.text || " "}
								</span>
							</div>
						);
					})}
				</pre>
			</div>

			<div className="border-t border-[var(--hairline)] px-4 py-3">
				<p className="mono text-[11px] leading-[1.6] text-[var(--accent)]">
					<span aria-hidden="true">↳ </span>
					{annotation}
				</p>
				<p className="mt-2 text-[12px] leading-[1.6] text-[var(--ink-3)]">
					{finding.name} · {finding.scope}
				</p>
			</div>

			<div className="border-t border-[var(--hairline)] px-4 py-2.5">
				<p className="text-[11px] leading-[1.6] text-[var(--ink-3)]">
					{note}
				</p>
			</div>
		</figure>
	);
}
