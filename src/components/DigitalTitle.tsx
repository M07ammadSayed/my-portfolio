"use client";
import { useEffect, useState } from "react";

const titles = [
	"Microservice-Based",
	"Cloud-Native",
	"API-Driven",
	"Event-Driven",
];

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#<>";

/** The settled prefix plus noise for the rest, like a buffer resolving. */
function decode(target: string, revealed: number) {
	let out = target.slice(0, revealed);
	for (let i = revealed; i < target.length; i += 1) {
		const c = target[i];
		out += c === " " || c === "-" ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
	}
	return out;
}

/**
 * The rotating half of the hero headline. Each new word resolves character by
 * character instead of swapping instantly, which is the whole visible motion
 * on the first screen. It runs on its own timer, needs no interaction, and
 * does not run at all under prefers-reduced-motion.
 */
export default function DigitalTitle() {
	const [index, setIndex] = useState(0);
	const [display, setDisplay] = useState(titles[0]);
	const [reduced, setReduced] = useState(false);

	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		setReduced(mq.matches);
		if (mq.matches) return;
		const id = window.setInterval(() => {
			setIndex((prev) => (prev + 1) % titles.length);
		}, 3600);
		return () => window.clearInterval(id);
	}, []);

	useEffect(() => {
		const target = titles[index];
		if (reduced || index === 0) {
			setDisplay(target);
			return;
		}
		let revealed = 0;
		setDisplay(decode(target, 0));
		const id = window.setInterval(() => {
			revealed += 1;
			if (revealed >= target.length) {
				setDisplay(target);
				window.clearInterval(id);
				return;
			}
			setDisplay(decode(target, revealed));
		}, 26);
		return () => window.clearInterval(id);
	}, [index, reduced]);

	return (
		<span className="inline-block min-w-[9ch] text-left align-baseline">
			{/* One text node, no visually hidden duplicate: the accessible name is
			    the settled word, so the h1 never reads the word twice. */}
			<span aria-label={titles[index]} className="text-[var(--ink)]">
				{display}
			</span>
			{!reduced && (
				<span
					aria-hidden="true"
					className="ml-1 inline-block h-[0.9em] w-[2px] translate-y-[0.08em] bg-[var(--accent)] animate-pulse"
				/>
			)}
		</span>
	);
}
