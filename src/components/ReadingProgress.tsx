"use client";
import { useEffect, useRef } from "react";

/**
 * How far down the page the reader is, as a hairline along the top edge.
 *
 * The same language the walkthrough rail already speaks: a 2px track in the
 * page's hairline, filled in the accent, no radius and no glow. It sits on the
 * viewport's top edge, below the notch where there is one, which is 20px clear
 * of the floating nav pill on every width, so the two never touch.
 *
 * One number, written on a scroll frame: no state, no re-render, no listener
 * per page. The bar is a transform, so it cannot shift layout, and it carries
 * no transition of its own under reduced motion: a reader who asked for less
 * motion gets the same reading, moving only when the page does.
 */
export default function ReadingProgress() {
	const fill = useRef<HTMLSpanElement | null>(null);

	useEffect(() => {
		const el = fill.current;
		if (!el) return;

		let frame = 0;
		const write = () => {
			frame = 0;
			const max =
				document.documentElement.scrollHeight - window.innerHeight;
			const at = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
			el.style.transform = "scaleX(" + at.toFixed(4) + ")";
		};
		const request = () => {
			if (!frame) frame = window.requestAnimationFrame(write);
		};

		write();
		window.addEventListener("scroll", request, { passive: true });
		window.addEventListener("resize", request);
		// The page can get taller without anyone scrolling: a console measuring
		// itself, an image landing, a route changing under the reader. The
		// observer re-reads the height when that happens, so the bar cannot
		// point at the wrong place on a page that grew after it was drawn.
		const observer = new ResizeObserver(request);
		observer.observe(document.documentElement);

		return () => {
			if (frame) window.cancelAnimationFrame(frame);
			window.removeEventListener("scroll", request);
			window.removeEventListener("resize", request);
			observer.disconnect();
		};
	}, []);

	return (
		<div
			aria-hidden="true"
			className="read-progress pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-[10000] h-[2px] bg-[var(--hairline)]"
		>
			<span
				ref={fill}
				className="read-progress-fill block h-full origin-left bg-[var(--accent)]"
				style={{ transform: "scaleX(0)" }}
			/>
		</div>
	);
}
