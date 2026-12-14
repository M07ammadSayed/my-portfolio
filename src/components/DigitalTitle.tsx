"use client";
import { useEffect, useRef, useState } from "react";

const titles = [
	"Microservice-Based",
	"Cloud-Native",
	"API-Driven",
	"Event-Driven",
];

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#<>";

/** How long a word takes to resolve, in milliseconds. */
const MUTATE_MS = 800;
/** How long the settled word holds before the next one starts resolving. */
const HOLD_MS = 2800;

const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

/**
 * The rotating half of the hero headline.
 *
 * A word resolves the way a buffer fills: each character position flips
 * through glyphs on its own cadence, and each one locks onto its final letter
 * in turn, left to right, over MUTATE_MS. A locked position never moves again,
 * and the string is always exactly as long as the word being resolved, so the
 * decode can never be a different length from its target. The wrap from the
 * last word back to the first runs the same code as every other transition.
 *
 * The box does not move while that happens. Every word is laid out in the same
 * cell of an invisible ruler, which reserves the width of the longest one from
 * the first frame, and the resolving text is painted over it. A word can
 * therefore never shrink the line as it resolves.
 *
 * The text is written to the node directly rather than through a render: this
 * runs on every animation frame, and a scroll-independent decoration should
 * not make React render sixty times a second. It runs on its own clock, needs
 * no interaction, and does not run at all under prefers-reduced-motion, where
 * the first word simply stays.
 */
export default function DigitalTitle() {
	const node = useRef<HTMLSpanElement | null>(null);
	const [reduced, setReduced] = useState(false);

	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		const apply = () => setReduced(mq.matches);
		apply();
		mq.addEventListener("change", apply);
		return () => mq.removeEventListener("change", apply);
	}, []);

	useEffect(() => {
		const text = node.current;
		if (!text) return;

		if (reduced) {
			text.textContent = titles[0];
			return;
		}

		let cancelled = false;
		let frame = 0;
		let timer = 0;
		let from = 0;
		let to = 1;

		const resolve = () => {
			const oldWord = titles[from];
			const target = titles[to];
			const length = target.length;
			// Each position starts on the word it is replacing and locks onto its
			// own letter in turn. A position past the end of the old word starts on
			// a glyph, so the string is the target's length from the first frame.
			const shown = Array.from({ length }, (_, i) => oldWord[i] ?? glyph());
			const lockAt = Array.from(
				{ length },
				(_, i) => (MUTATE_MS * (i + 1)) / length,
			);
			// Staggered phases and per-position cadences, so a frame turns over a
			// couple of positions instead of the whole unresolved tail at once.
			const nextFlip = Array.from({ length }, (_, i) => 16 + i * 11);
			const cadence = Array.from(
				{ length },
				(_, i) => 110 + (i % 4) * 35,
			);
			const started = performance.now();
			let last = "";

			const paint = () => {
				if (cancelled) return;
				const t = performance.now() - started;
				for (let i = 0; i < length; i += 1) {
					const c = target[i];
					if (c === " " || c === "-") {
						shown[i] = c;
						continue;
					}
					if (t >= lockAt[i]) shown[i] = c;
					else if (t >= nextFlip[i]) {
						shown[i] = glyph();
						nextFlip[i] = t + cadence[i];
					}
				}
				const s = shown.join("");
				if (s !== last) {
					text.textContent = s;
					last = s;
				}
				if (t < MUTATE_MS) {
					frame = window.requestAnimationFrame(paint);
					return;
				}
				text.textContent = target;
				from = to;
				to = (to + 1) % titles.length;
				timer = window.setTimeout(resolve, HOLD_MS);
			};

			frame = window.requestAnimationFrame(paint);
		};

		timer = window.setTimeout(resolve, HOLD_MS);

		return () => {
			cancelled = true;
			window.cancelAnimationFrame(frame);
			window.clearTimeout(timer);
		};
	}, [reduced]);

	return (
		<span className="relative inline-block text-center align-baseline">
			{/* The ruler: every word in the same cell, invisible. It reserves the
			    width of the longest word, so the line is the same width at every
			    frame of every transition. */}
			<span aria-hidden="true" className="invisible inline-grid">
				{titles.map((title) => (
					<span key={title} style={{ gridArea: "1 / 1" }}>
						{title}
					</span>
				))}
			</span>
			{/* What the eye follows, painted over the ruler and out of the
			    accessibility tree: the heading carries a name of its own that
			    does not change while a word resolves. */}
			<span
				aria-hidden="true"
				className="absolute inset-0 flex items-center justify-center whitespace-nowrap text-[var(--ink)]"
			>
				<span ref={node}>{titles[0]}</span>
				{!reduced && (
					<span className="ml-1 inline-block h-[0.9em] w-[2px] translate-y-[0.08em] bg-[var(--accent)] animate-pulse" />
				)}
			</span>
		</span>
	);
}
