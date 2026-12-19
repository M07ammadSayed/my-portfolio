"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A code block wider than its box, with the edge saying so.
 *
 * The lines in these write-ups are longer than a phone is wide, and the block
 * scrolls sideways. Nothing on screen said that: the last visible characters
 * simply met the panel edge and stopped, which reads as a line that was cut
 * rather than a line that continues. The fade is that missing cue.
 *
 * It is only there while there is something past the edge, and the same fade
 * appears on the left once the block has been scrolled, so a line that starts
 * mid-word at the left edge reads the same way. Each one goes when there is
 * nothing beyond it, because a fade sitting over the characters at the edge
 * hides exactly the part the reader scrolled across to see. It is drawn in the
 * panel's own colour, so it is the code going out of the light rather than a
 * veil laid over it, and it never takes a click.
 *
 * With scripting off the block is the plain scroller it always was, with the
 * thin scrollbar and the focus ring that make it operable.
 */
export default function CodeScroll({
	children,
}: {
	children: React.ReactNode;
}) {
	const box = useRef<HTMLDivElement | null>(null);
	const [more, setMore] = useState(false);
	const [past, setPast] = useState(false);

	useEffect(() => {
		const wrap = box.current;
		if (!wrap) return;
		const pre = wrap.querySelector("pre");
		if (!pre) return;

		const measure = () => {
			setMore(pre.scrollWidth - pre.clientWidth - pre.scrollLeft > 2);
			setPast(pre.scrollLeft > 2);
		};

		measure();
		pre.addEventListener("scroll", measure, { passive: true });
		window.addEventListener("resize", measure);
		/* The block is measured before the webfont lands, and the font decides
		   how wide the longest line is. */
		const observer =
			typeof ResizeObserver !== "undefined"
				? new ResizeObserver(measure)
				: null;
		observer?.observe(pre);

		return () => {
			pre.removeEventListener("scroll", measure);
			window.removeEventListener("resize", measure);
			observer?.disconnect();
		};
	}, []);

	return (
		<div
			ref={box}
			className="relative min-w-0 max-w-full"
			data-more={more}
			data-past={past}
		>
			{children}
			<span aria-hidden="true" className="code-edge code-edge-start" />
			<span aria-hidden="true" className="code-edge" />
		</div>
	);
}
