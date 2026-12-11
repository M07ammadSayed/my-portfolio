"use client";

import { useEffect, useRef } from "react";

/**
 * The decisive code, written the way the terminal at the top of the page
 * writes: one character at a time, with a block cursor.
 *
 * Three rules hold it together:
 *
 *  - Nothing is hidden from a reader the motion does not reach. The full
 *    text ships in the HTML and the untyped remainder is only hidden once
 *    the script has taken over, so with scripting off, with
 *    prefers-reduced-motion, or before hydration the code is simply printed.
 *  - It never reflows. The remainder keeps its width while it is hidden and
 *    the cursor is an inline block inside the line box, so a line does not
 *    grow as it is written and the console cannot change height mid-beat.
 *  - It types once, when its beat arrives: on the wide pinned layout that is
 *    the frame the console switches to this panel, on the stacked layout it
 *    is the panel reaching the bottom of the viewport. Nothing loops and
 *    nothing retypes, so scrolling back over the beat cannot make it stutter.
 */

const CHAR_MS = 7;
const LINE_PAUSE_MS = 45;
const START_DELAY_MS = 130;

export default function TypedCode({
	lines,
	accentLines,
}: {
	lines: string[];
	accentLines: number;
}) {
	const preRef = useRef<HTMLPreElement | null>(null);

	useEffect(() => {
		const pre = preRef.current;
		if (!pre) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		const panel = pre.closest<HTMLElement>("[data-beat-panel]");
		if (!panel) return;

		const rows = Array.from(
			pre.querySelectorAll<HTMLElement>("[data-code-line]"),
		);
		const typed = rows.map((row) =>
			row.querySelector<HTMLElement>("[data-code-typed]"),
		);
		const rest = rows.map((row) =>
			row.querySelector<HTMLElement>("[data-code-rest]"),
		);
		if (
			rows.length === 0 ||
			typed.some((el) => !el) ||
			rest.some((el) => !el)
		)
			return;

		// What each line says, read once from the markup the server sent.
		const full = rows.map(
			(_, i) => (typed[i]?.textContent ?? "") + (rest[i]?.textContent ?? ""),
		);

		// Every character's arrival time, worked out once. One comparison per
		// frame beats a timer per character, which drifts.
		const plan: { line: number; chars: number; at: number }[] = [];
		{
			let at = 0;
			full.forEach((text, index) => {
				if (index > 0) at += LINE_PAUSE_MS;
				for (let chars = 1; chars <= text.length; chars += 1) {
					at += CHAR_MS;
					plan.push({ line: index, chars, at });
				}
			});
		}
		const total = plan.length ? plan[plan.length - 1].at : 0;

		let frame = 0;
		let started = false;

		const paint = (index: number) => {
			const step = index > 0 ? plan[index - 1] : null;
			full.forEach((text, i) => {
				const cut = !step
					? 0
					: i < step.line
						? text.length
						: i > step.line
							? 0
							: step.chars;
				const typedEl = typed[i];
				const restEl = rest[i];
				if (typedEl) typedEl.textContent = text.slice(0, cut);
				if (restEl) restEl.textContent = text.slice(cut);
				if (step && i === step.line) rows[i].dataset.typing = "true";
				else delete rows[i].dataset.typing;
			});
		};

		const finish = () => {
			full.forEach((text, i) => {
				if (typed[i]) typed[i].textContent = text;
				if (rest[i]) rest[i].textContent = "";
				delete rows[i].dataset.typing;
			});
			delete pre.dataset.type;
		};

		const begin = () => {
			if (started) return;
			started = true;
			// Hand the text to the script inside one frame: the typed span is
			// emptied and the remainder moves into the span that carries it
			// while it waits, so the block is the same shape empty as full.
			paint(0);
			pre.dataset.type = "on";
			const start = performance.now() + START_DELAY_MS;
			let shown = -1;
			const tick = () => {
				const elapsed = performance.now() - start;
				let index = 0;
				while (index < plan.length && plan[index].at <= elapsed) index += 1;
				if (index !== shown) {
					shown = index;
					paint(index);
				}
				if (elapsed >= total) {
					finish();
					return;
				}
				frame = window.requestAnimationFrame(tick);
			};
			frame = window.requestAnimationFrame(tick);
		};

		const pinned = window.matchMedia(
			"(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
		);

		let release = () => {};

		if (pinned.matches) {
			// The console reports which beat it is on; this panel types on the
			// frame it becomes that beat.
			if (panel.dataset.active === "true") {
				begin();
			} else {
				const watcher = new MutationObserver(() => {
					if (panel.dataset.active !== "true") return;
					watcher.disconnect();
					begin();
				});
				watcher.observe(panel, {
					attributes: true,
					attributeFilter: ["data-active"],
				});
				release = () => watcher.disconnect();
			}
		} else {
			// Stacked: the panel is on the page already, so it types as it
			// comes up from below, a little before it is in view.
			const watcher = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (!entry.isIntersecting) continue;
						watcher.disconnect();
						begin();
						return;
					}
				},
				{ rootMargin: "0px 0px 200px 0px" },
			);
			watcher.observe(panel);
			release = () => watcher.disconnect();
		}

		return () => {
			release();
			if (frame) window.cancelAnimationFrame(frame);
		};
	}, []);

	return (
		<pre
			ref={preRef}
			className="walk-code mono m-0 overflow-x-auto text-[11.5px] leading-[1.85]"
		>
			{lines.map((line, i) => (
				<div
					key={i}
					data-code-line=""
					className={
						i < accentLines
							? "-mx-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2"
							: "border-l-2 border-transparent px-2"
					}
				>
					<span
						className={
							i < accentLines ? "text-[var(--ink)]" : "text-[var(--ink-2)]"
						}
					>
						<span data-code-typed="">{line || " "}</span>
						<span aria-hidden="true" className="walk-cursor" />
						<span data-code-rest="" className="walk-rest" />
					</span>
				</div>
			))}
		</pre>
	);
}
