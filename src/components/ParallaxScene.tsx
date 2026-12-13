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

export default function ParallaxScene() {
	return (
		<>
			<div className="ms-depth-scene" aria-hidden="true">
				{LAYERS.map((layer) => (
					<div
						key={layer.className}
						className={"ms-depth-layer " + layer.className}
						style={{ "--depth": layer.depth } as CSSProperties}
					/>
				))}
			</div>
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
		</>
	);
}
