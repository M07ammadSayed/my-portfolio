"use client";

import { useEffect } from "react";
import type { CSSProperties } from "react";

/**
 * Depth.
 *
 * Two things move at their own rate behind the page as it scrolls: a scene of
 * hairlines fixed to the viewport, and a handful of marks that sit in the
 * flow of the page and drift past the sections they belong to. The page
 * itself is the fastest layer, so everything behind it reads as distance.
 *
 * It is CSS only. The layers are driven by the scroll timeline the browser
 * already has (animation-timeline), so there is no scroll handler, no
 * getBoundingClientRect per frame and no layout work at all: the compositor
 * moves a transform. Where a browser has no scroll timeline the layers simply
 * hold still, which is the same page minus the depth. Under reduced motion
 * they hold still by design.
 */

const LAYERS = [
	{ className: "ms-depth-far", depth: "0.08" },
	{ className: "ms-depth-mid", depth: "0.18" },
	{ className: "ms-depth-near", depth: "0.34" },
];

/* Placed as a share of the page's height, so they land near section
   boundaries rather than inside a paragraph. */
const MARKS: { top: string; left?: string; right?: string; depth: string; turn?: string }[] = [
	{ top: "9%", left: "5%", depth: "0.45" },
	{ top: "23%", right: "6%", depth: "0.7", turn: "90deg" },
	{ top: "37%", left: "8%", depth: "0.55", turn: "-90deg" },
	{ top: "52%", right: "9%", depth: "0.85", turn: "180deg" },
	{ top: "66%", left: "5%", depth: "0.6" },
	{ top: "81%", right: "7%", depth: "0.5", turn: "90deg" },
	{ top: "93%", left: "11%", depth: "0.75", turn: "-90deg" },
];

export default function ParallaxScene({
	variant = "full",
}: {
	/* "quiet" is for the reading pages: the same room, dimmer, and without the
	   marks that belong to the homepage's sections. */
	variant?: "full" | "quiet";
} = {}) {
	/* The pointer leans the room. Fine pointers only: on a phone there is no
	   hover position to lean against, and a touch drag is the page scrolling.
	   The value is damped toward the pointer once a frame and written as two
	   custom properties, so the layers move without React or layout work. */
	useEffect(() => {
		// Touch-only devices get nothing: there is no hover position to lean
		// against, and a drag is the page scrolling. Everything else leans.
		const coarse = window.matchMedia("(pointer: coarse)").matches;
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (coarse || still) return;

		const root = document.documentElement;
		let wantX = 0, wantY = 0, atX = 0, atY = 0, frame = 0;
		const tick = () => {
			atX += (wantX - atX) * 0.07;
			atY += (wantY - atY) * 0.07;
			root.style.setProperty("--px", atX.toFixed(4));
			root.style.setProperty("--py", atY.toFixed(4));
			const settled = Math.abs(wantX - atX) < 0.0015 && Math.abs(wantY - atY) < 0.0015;
			frame = settled ? 0 : window.requestAnimationFrame(tick);
		};
		const move = (event: PointerEvent) => {
			wantX = (event.clientX / window.innerWidth - 0.5) * 2;
			wantY = (event.clientY / window.innerHeight - 0.5) * 2;
			if (!frame) frame = window.requestAnimationFrame(tick);
		};
		window.addEventListener("pointermove", move, { passive: true });
		return () => {
			window.removeEventListener("pointermove", move);
			if (frame) window.cancelAnimationFrame(frame);
			root.style.removeProperty("--px");
			root.style.removeProperty("--py");
		};
	}, []);

	return (
		<>
			<div
				className={
					"ms-depth-scene" + (variant === "quiet" ? " ms-depth-quiet" : "")
				}
				aria-hidden="true"
			>
				{LAYERS.map((layer) => (
					<div
						key={layer.className}
						className={"ms-depth-layer " + layer.className}
						style={{ "--depth": layer.depth } as CSSProperties}
					/>
				))}
			</div>
			{variant === "full" && (
			<div className="ms-depth-marks" aria-hidden="true">
				{MARKS.map((mark, index) => (
					<span
						key={index}
						className="ms-depth ms-depth-mark"
						style={
							{
								top: mark.top,
								left: mark.left,
								right: mark.right,
								"--depth": mark.depth,
								"--turn": mark.turn ?? "0deg",
							} as CSSProperties
						}
					/>
				))}
			</div>
			)}
		</>
	);
}
