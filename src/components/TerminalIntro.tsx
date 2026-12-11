"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import findings from "@/data/findings";

/**
 * The first frame of the page.
 *
 * It is a terminal because the page already speaks in one: mono type, a
 * prompt, findings counted in plain sentences. Four short lines type
 * themselves out, the cursor keeps blinking, and the overlay fades off the
 * page it was painted over. Two seconds, once per session.
 *
 * The rules it is built to keep:
 *  - It never gates the page. The overlay is fixed and sits on top of a page
 *    that has already been sent and rendered; nothing waits for it, and if
 *    scripting never runs the markup stays hidden (globals.css).
 *  - A pointer press, wheel, key, scroll or focus moving into the page ends
 *    it in the same frame, with no fade to sit through.
 *  - prefers-reduced-motion gets the finished frame: no typing, no blinking
 *    cursor, dismissed on the same clock. The visitor loses the motion, not
 *    the page.
 *  - The exit runs in two stages: the terminal's own lines fade out while the
 *    ground is still black, then the black ground dissolves onto the page that
 *    was already painted under it. No frame ever carries both sets of text.
 *  - It is decoration, so it is hidden from assistive tech, holds nothing
 *    focusable and traps no focus.
 */

const INTRO_KEY = "ms-intro-v1";

/* Typing at 14ms a character puts the last line on screen at ~1.2s, and the
   hold plus the fade closes it out around 1.9s: inside the three-second
   ceiling, well clear of it. */
const CHAR_MS = 14;
const LINE_PAUSE_MS = 90;
const HOLD_MS = 420;
/* Two stages, so the intro's text is gone before any of the page shows
   through. 150ms for the lines, 200ms for the ground. */
const TEXT_FADE_MS = 150;
const GROUND_FADE_MS = 200;

type Line = { prompt: boolean; text: string };

const LINES: Line[] = [
	{ prompt: true, text: "whoami" },
	{ prompt: false, text: "Muhammad Sayyid, application security engineer" },
	{ prompt: true, text: "ls findings/" },
	{
		prompt: false,
		text: `${findings.closed} closed, ${findings.critical} critical.`,
	},
];

/**
 * When every character arrives, worked out once. One comparison per frame
 * beats a timer per character, which drifts and keeps firing after a skip.
 */
const STEPS: { at: number; line: number; chars: number }[] = [];
{
	let at = 0;
	LINES.forEach((line, index) => {
		if (index > 0) at += LINE_PAUSE_MS;
		for (let chars = 1; chars <= line.text.length; chars++) {
			at += CHAR_MS;
			STEPS.push({ at, line: index, chars });
		}
	});
}

const TYPED_MS = STEPS.length ? STEPS[STEPS.length - 1].at : 0;
const TOTAL_MS = TYPED_MS + HOLD_MS;

export default function TerminalIntro({ nonce }: { nonce?: string }) {
	const pathname = usePathname();
	const [typed, setTyped] = useState({ line: 0, chars: 0 });
	const [exit, setExit] = useState<"idle" | "text" | "ground">("idle");
	const [gone, setGone] = useState(false);

	useEffect(() => {
		if (pathname !== "/") return;

		const root = document.documentElement;

		let seen = false;
		try {
			seen = window.sessionStorage.getItem(INTRO_KEY) === "1";
			// Written as it plays, so a reload in the middle of it does not
			// replay it either.
			window.sessionStorage.setItem(INTRO_KEY, "1");
		} catch {
			// Storage blocked: nothing to remember with, so it plays. It is
			// two seconds of decoration, not worth a page that fails.
		}

		if (seen) {
			root.removeAttribute("data-intro");
			setGone(true);
			return;
		}

		let frame = 0;
		let timer = 0;
		let ended = false;

		const handlers: [string, EventListener, AddEventListenerOptions][] = [];
		const release = () => {
			for (const [type, handler, options] of handlers) {
				window.removeEventListener(type, handler, options);
			}
		};

		const finish = () => {
			ended = true;
			window.clearTimeout(timer);
			release();
			root.removeAttribute("data-intro");
			setGone(true);
		};

		const dismiss = (instant: boolean) => {
			if (ended) return;
			if (instant) {
				finish();
				return;
			}
			// The lines go first, on black; then the ground dissolves.
			setExit("text");
			timer = window.setTimeout(() => {
				setExit("ground");
				timer = window.setTimeout(finish, GROUND_FADE_MS);
			}, TEXT_FADE_MS);
		};

		// The press that dismisses the intro must not also press whatever sat
		// underneath it: one gesture, one effect.
		const swallow = (event: Event) => {
			event.preventDefault();
			event.stopPropagation();
		};
		const skip = (event: Event) => {
			if (event.type === "pointerdown" || event.type === "touchstart") {
				window.addEventListener("click", swallow, {
					capture: true,
					once: true,
				});
				window.setTimeout(
					() => window.removeEventListener("click", swallow, true),
					500
				);
			}
			dismiss(true);
		};

		const triggers: [string, AddEventListenerOptions][] = [
			["pointerdown", { capture: true, passive: true }],
			["touchstart", { capture: true, passive: true }],
			["touchmove", { capture: true, passive: true }],
			["wheel", { capture: true, passive: true }],
			["keydown", { capture: true }],
			["scroll", { capture: true, passive: true }],
			["focusin", { capture: true }],
		];
		for (const [type, options] of triggers) {
			const handler = (event: Event) => {
				// A scroll event at the very top is the browser settling, not a
				// reader taking over.
				if (type === "scroll" && window.scrollY === 0) return;
				skip(event);
			};
			window.addEventListener(type, handler, options);
			handlers.push([type, handler, options]);
		}

		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;

		if (reduced) {
			// The finished frame at once, held for the same beat as the typed
			// one, then dismissed: the same page, minus the motion.
			setTyped({ line: LINES.length, chars: 0 });
			timer = window.setTimeout(() => dismiss(false), TOTAL_MS);
		} else {
			const start = performance.now();
			let shown = -1;
			const tick = () => {
				const elapsed = performance.now() - start;
				let index = 0;
				while (index < STEPS.length && STEPS[index].at <= elapsed) index++;
				if (index !== shown) {
					shown = index;
					const step = STEPS[index - 1];
					setTyped(
						step
							? { line: step.line, chars: step.chars }
							: { line: 0, chars: 0 }
					);
				}
				if (elapsed >= TOTAL_MS) {
					dismiss(false);
					return;
				}
				frame = window.requestAnimationFrame(tick);
			};
			frame = window.requestAnimationFrame(tick);
		}

		return () => {
			ended = true;
			window.cancelAnimationFrame(frame);
			window.clearTimeout(timer);
			release();
		};
	}, [pathname]);

	if (gone || pathname !== "/") return null;

	const cursorLine = Math.min(typed.line, LINES.length - 1);

	return (
		<div
			id="ms-intro"
			aria-hidden="true"
			data-exit={exit === "idle" ? undefined : exit}
			className="fixed inset-0 z-[10002]"
		>
			{/* Runs as the parser reaches it, before the first paint, so the
			    intro is either there from the first frame or never there at
			    all. It is the only thing that decides whether the overlay
			    shows; with scripting off the CSS keeps it hidden. */}
			<script
				nonce={nonce}
				dangerouslySetInnerHTML={{
					__html: `try{if(!sessionStorage.getItem("${INTRO_KEY}"))document.documentElement.dataset.intro="on"}catch(e){}`,
				}}
			/>
			<div className="ms-intro-body mx-auto max-w-6xl px-5 pt-28 sm:px-6 md:pt-36">
				{/* One clamp, not three breakpoints: the longest line is 44 mono
				    characters, so the size has to shrink with the viewport to keep
				    it on one line. At 3.1vw the line and its cursor stay inside the
				    padding down to a 320px screen, and it lands on 13px from 420px
				    up. */}
				<p className="mono m-0 whitespace-pre text-[clamp(10px,3.1vw,13px)] leading-[1.9]">
					{LINES.map((line, index) => {
						if (index > typed.line) return null;
						const text =
							index < typed.line
								? line.text
								: line.text.slice(0, typed.chars);
						return (
							<span key={index} className="block">
								{line.prompt ? (
									<>
										<span className="text-[var(--accent)]">
											{"$ "}
										</span>
										<span className="text-[var(--ink)]">
											{text}
										</span>
									</>
								) : (
									<span className="text-[var(--ink-2)]">
										{text}
									</span>
								)}
								{index === cursorLine && (
									<span className="ms-cursor" />
								)}
							</span>
						);
					})}
				</p>
			</div>
		</div>
	);
}
