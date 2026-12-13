"use client";

import { useEffect } from "react";

/**
 * Reveals a section's headings as the reader reaches them.
 *
 * The page's head arrives once, from the stylesheet, on the frame it is
 * painted. Everything under it arrives as it is read: a heading rises and
 * fades in as it comes up from below, once, and is still after that.
 *
 * The markup ships every heading the way the reader should end up seeing it,
 * and this arms only the ones still below the fold. So a heading already on
 * screen never flashes, and a visitor without scripting, or one who asked for
 * less motion, keeps every heading exactly as it was sent. Nothing here
 * touches layout: a state changes opacity and transform only.
 *
 * The check is the reader's own scroll, once a frame, rather than one
 * observer per heading: a jump — an anchor, a restored position, a flick that
 * skips a whole section — has to land every heading it passed in its settled
 * state, and an observer never reports the ones that were never on screen.
 */
export default function RevealOnEnter({ scope }: { scope: string }) {
	useEffect(() => {
		const root = document.querySelector(scope);
		if (!root) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

		// Only what the reader cannot see yet. Everything else is left alone.
		const armed = Array.from(
			root.querySelectorAll<HTMLElement>("[data-reveal]"),
		).filter((el) => el.getBoundingClientRect().top > window.innerHeight);
		if (armed.length === 0) return;
		for (const el of armed) el.dataset.revealState = "armed";

		let frame = 0;
		const check = () => {
			frame = 0;
			const edge = window.innerHeight * 0.9;
			let left = 0;
			for (const el of armed) {
				if (el.dataset.revealState !== "armed") continue;
				if (el.getBoundingClientRect().top > edge) {
					left += 1;
					continue;
				}
				el.dataset.revealState = "shown";
			}
			if (left === 0) release();
		};
		const request = () => {
			if (!frame) frame = window.requestAnimationFrame(check);
		};
		const release = () => {
			if (frame) window.cancelAnimationFrame(frame);
			frame = 0;
			window.removeEventListener("scroll", request);
			window.removeEventListener("resize", request);
		};

		check();
		window.addEventListener("scroll", request, { passive: true });
		window.addEventListener("resize", request);

		return release;
	}, [scope]);

	return null;
}
