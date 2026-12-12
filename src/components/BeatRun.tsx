"use client";

import { useEffect, useRef } from "react";
import { onBeatArrival, prefersReducedMotion } from "@/components/beatArrival";

/**
 * One step of a panel's sequence: the row it addresses, when it happens in
 * milliseconds from the start of the run, and what that row becomes.
 */
export type BeatStep = { seq: string; at: number; state: string };

/** A short beat after the panel arrives, before the first step fires. */
const START_DELAY_MS = 120;

/**
 * Runs a panel's sequence once, when its beat arrives.
 *
 * Three rules, the same ones the typing in beat 04 keeps:
 *
 *  - The markup ships every row in its finished state, so with scripting off
 *    or with reduced motion asked for, the reader gets the result rather than
 *    a still frame of something that never ran.
 *  - The run is driven by a clock that starts with the panel, not by the
 *    scroll position, so a reader who stops mid-beat watches it finish and a
 *    reader who scrolls back over the beat finds the result, not a replay.
 *    The console still shows whatever the scroll measurement says: nothing
 *    here can move the console off the beat whose text is on the reading line.
 *  - No step touches layout. A state changes colour, opacity and transform
 *    only, so the console keeps the height the pin is measured against and
 *    nothing below a row moves as it runs.
 *
 * The CSS owns what each state looks like; this owns which state a row is in.
 */
export default function BeatRun({
	plan,
	className,
	children,
}: {
	plan: BeatStep[];
	className?: string;
	children: React.ReactNode;
}) {
	const rootRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		if (prefersReducedMotion()) return;

		const panel = root.closest<HTMLElement>("[data-beat-panel]");
		if (!panel) return;

		const rows = Array.from(root.querySelectorAll<HTMLElement>("[data-seq]"));
		if (rows.length === 0) return;

		const steps = [...plan].sort((a, b) => a.at - b.at);
		const total = steps[steps.length - 1].at;

		let frame = 0;
		let started = false;

		// One pass over the steps per frame, and an attribute write only where
		// the state actually changed.
		const paint = (elapsed: number) => {
			const state = new Map<string, string>();
			for (const step of steps) {
				if (step.at > elapsed) break;
				state.set(step.seq, step.state);
			}
			for (const row of rows) {
				const next = state.get(row.dataset.seq ?? "") ?? "idle";
				if (row.dataset.state !== next) row.dataset.state = next;
			}
		};

		const begin = () => {
			if (started) return;
			started = true;
			// The rows go back to where they started in a single frame with the
			// transitions off, so the panel does not visibly un-finish itself in
			// front of whoever is looking at it.
			root.dataset.run = "arming";
			paint(0);
			void root.offsetWidth;
			root.dataset.run = "on";

			const start = performance.now() + START_DELAY_MS;
			const tick = () => {
				const elapsed = performance.now() - start;
				paint(elapsed);
				if (elapsed < total) {
					frame = window.requestAnimationFrame(tick);
					return;
				}
				frame = 0;
			};
			frame = window.requestAnimationFrame(tick);
		};

		const release = onBeatArrival(panel, begin);

		return () => {
			release();
			if (frame) window.cancelAnimationFrame(frame);
		};
	}, [plan]);

	return (
		<div ref={rootRef} className={className} data-run="off">
			{children}
		</div>
	);
}
