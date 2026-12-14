"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The character, standing in the hero.
 *
 * It used to sit behind a full-screen gate that covered the page and locked
 * the scroll until the voice had finished. It does not any more: the page is
 * the first frame, the figure is placed beside the copy, and the only thing
 * the visitor has to do is tap if they want to hear him. Nothing covers the
 * content, nothing locks the page, and there is no second stage to dissolve.
 *
 * The voice is unchanged: his own four clips, his own words. What changed is
 * where the timing comes from. Each line's length is read from its own clip
 * once the browser knows it (loadedmetadata), and the words are typed from
 * that clip's playback position, so the text lands with the voice instead of
 * running a fixed script behind it. Four clips of 2.24, 9.56, 9.44 and 4.04
 * seconds, three short breaths between them: about 27 seconds from the tap to
 * the last word, which is what the voice actually is.
 *
 * The rules it keeps:
 *  - The page is readable from the first frame. No overlay, no scroll lock,
 *    no modal, nothing in front of the content.
 *  - One small control, and only because no browser plays sound without a
 *    gesture. If the browser refuses the sound, the control says so and
 *    nothing is left running.
 *  - Once the visitor reaches the findings section the character is gone: not
 *    faded, not voice-only, removed, with the audio stopped.
 *  - Under reduced motion the voice and the words stay and the motion goes.
 */

const KEY = "ms-hero-voice-v1";

type Line = { text: string; src: string; fallbackMs: number };

/* The fallbacks are the clips' own lengths, measured from the files. They are
   only used if a clip's metadata never arrives; when it does, it wins. */
const LINES: Line[] = [
	{
		text: "I'm Muhammad Sayyid.",
		src: "/voice/line-1.mp3",
		fallbackMs: 2240,
	},
	{
		text: "I'm an application security engineer. I read the code that moves money, and I find where it trusts the wrong person.",
		src: "/voice/line-2.mp3",
		fallbackMs: 9560,
	},
	{
		text: "Everything behind me is evidence. A bank API I attacked. A transaction system I reviewed before merge. The findings I filed.",
		src: "/voice/line-3.mp3",
		fallbackMs: 9440,
	},
	{
		text: "I'm looking for an AppSec role. Take your time.",
		src: "/voice/line-4.mp3",
		fallbackMs: 4040,
	},
];

/* The breath between clips: short enough that the figure never stands mute,
   long enough that two lines never touch. */
const GAP_MS = 520;

/* What the phone's line reads before anything has been played: an invitation,
   not the first half of a sentence. */
const INVITE = "Four lines, in his own voice. Tap to hear it.";

type Phase = "idle" | "speaking" | "done" | "blocked";

export default function HeroFigure() {
	const [phase, setPhase] = useState<Phase>("idle");
	const [line, setLine] = useState(0);
	const [chars, setChars] = useState(0);
	const [away, setAway] = useState(false);
	const [reduced, setReduced] = useState(false);
	const [heard, setHeard] = useState(false);

	const audio = useRef<(HTMLAudioElement | null)[]>([null, null, null, null]);
	const lengths = useRef<number[]>(LINES.map((entry) => entry.fallbackMs));
	const raf = useRef(0);
	const gap = useRef(0);
	const active = useRef(-1);
	const stopped = useRef(false);
	const reducedRef = useRef(false);
	const stage = useRef<HTMLDivElement | null>(null);
	const shown = useRef({ chars: -1, pct: -1 });

	/* Everything that can still be running, stopped in one place: the frame
	   loop, the breath between clips, and every clip. */
	const quiet = useCallback(() => {
		stopped.current = true;
		active.current = -1;
		window.cancelAnimationFrame(raf.current);
		window.clearTimeout(gap.current);
		for (const clip of audio.current) {
			if (!clip) continue;
			try {
				clip.pause();
			} catch {
				/* nothing to stop */
			}
		}
	}, []);

	/* One clip at a time. The line is typed from that clip's own clock, so
	   the words and the voice cannot drift apart: no fixed script, no dead
	   air where the caret types in silence. */
	const type = useCallback((index: number) => {
		const clip = audio.current[index];
		if (!clip) return;
		const total = LINES[index].text.length;
		const paint = () => {
			if (active.current !== index || stopped.current) return;
			const span = lengths.current[index] || LINES[index].fallbackMs;
			const into = Math.min(span, Math.max(0, clip.currentTime * 1000));
			const printed = Math.round((into / span) * total);
			if (printed !== shown.current.chars) {
				shown.current.chars = printed;
				setChars(printed);
			}
			if (stage.current) {
				// The camera, from how far through the four lines this is.
				let before = 0;
				for (let i = 0; i < index; i += 1) before += lengths.current[i] + GAP_MS;
				const totalMs =
					lengths.current.reduce((sum, ms) => sum + ms, 0) +
					GAP_MS * (LINES.length - 1);
				const progress = Math.min(1, (before + into) / totalMs);
				if (!reducedRef.current && Math.abs(progress - shown.current.pct) > 0.004) {
					shown.current.pct = progress;
					stage.current.style.setProperty("--p", progress.toFixed(4));
				}
			}
			raf.current = window.requestAnimationFrame(paint);
		};
		raf.current = window.requestAnimationFrame(paint);
	}, []);

	const end = useCallback(() => {
		quiet();
		setChars(LINES[LINES.length - 1].text.length);
		setLine(LINES.length - 1);
		setPhase("done");
	}, [quiet]);

	/* The chain: this clip ends, a short breath, the next clip. Nothing here
	   is on a fixed clock, so a clip that plays long or short takes the words
	   with it. */
	const after = useCallback(
		(index: number) => {
			if (stopped.current) return;
			window.cancelAnimationFrame(raf.current);
			active.current = -1;
			setChars(LINES[index].text.length);
			if (index + 1 >= LINES.length) {
				end();
				return;
			}
			window.clearTimeout(gap.current);
			gap.current = window.setTimeout(() => {
				if (stopped.current) return;
				const next = index + 1;
				const clip = audio.current[next];
				if (!clip) {
					after(next);
					return;
				}
				active.current = next;
				setLine(next);
				setChars(0);
				shown.current.chars = -1;
				try {
					clip.currentTime = 0;
				} catch {
					/* it starts where it starts */
				}
				let attempt: Promise<void> | null = null;
				try {
					attempt = clip.play() ?? null;
				} catch {
					after(next);
					return;
				}
				if (!attempt || typeof attempt.then !== "function") {
					type(next);
					return;
				}
				attempt
					.then(() => type(next))
					.catch(() => {
						// A clip that will not play is skipped rather than left
						// standing silent with a caret running.
						after(next);
					});
			}, GAP_MS);
		},
		[end, type],
	);

	useEffect(() => {
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		reducedRef.current = still;
		setReduced(still);

		try {
			if (window.sessionStorage.getItem(KEY) === "1") setHeard(true);
		} catch {
			// Storage blocked: the control just says "Hear it".
		}

		/* Four clips, fetched while the visitor is still reading the hero. The
		   lengths come from the clips themselves, which is the only source
		   that cannot be out of date with the audio. */
		const handlers: { clip: HTMLAudioElement; onMeta: () => void; onEnd: () => void }[] = [];
		LINES.forEach((entry, index) => {
			const clip = new Audio();
			clip.preload = "auto";
			clip.setAttribute("playsinline", "");
			const onMeta = () => {
				const ms = clip.duration * 1000;
				if (Number.isFinite(ms) && ms > 0) lengths.current[index] = ms;
			};
			const onEnd = () => {
				if (active.current === index) after(index);
			};
			clip.addEventListener("loadedmetadata", onMeta);
			clip.addEventListener("ended", onEnd);
			clip.src = entry.src;
			audio.current[index] = clip;
			handlers.push({ clip, onMeta, onEnd });
		});

		return () => {
			stopped.current = true;
			window.cancelAnimationFrame(raf.current);
			window.clearTimeout(gap.current);
			for (const { clip, onMeta, onEnd } of handlers) {
				clip.removeEventListener("loadedmetadata", onMeta);
				clip.removeEventListener("ended", onEnd);
				try {
					clip.pause();
				} catch {
					/* nothing to stop */
				}
			}
		};
	}, [after]);

	/* The findings section is where he leaves. Not faded and not muted: the
	   figure is removed and every clip is stopped the moment the section
	   arrives, and it comes back when the visitor scrolls up to the hero
	   again, idle: no autoplay, and nothing resumes where it stopped. */
	useEffect(() => {
		const section = document.getElementById("finding");
		if (!section) return;
		const io = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						quiet();
						setAway(true);
					} else {
						// Back in the hero: the same figure, standing still.
						stopped.current = true;
						active.current = -1;
						shown.current = { chars: -1, pct: -1 };
						setChars(0);
						setLine(0);
						setPhase("idle");
						setAway(false);
					}
				}
			},
			{ threshold: 0, rootMargin: "0px 0px -8% 0px" },
		);
		io.observe(section);
		return () => io.disconnect();
	}, [quiet]);

	const begin = () => {
		if (away) return;
		stopped.current = false;
		shown.current = { chars: -1, pct: -1 };
		const first = audio.current[0];
		if (!first) {
			setPhase("blocked");
			return;
		}
		try {
			first.currentTime = 0;
		} catch {
			/* it starts where it starts */
		}
		let attempt: Promise<void> | null = null;
		try {
			attempt = first.play() ?? null;
		} catch {
			setPhase("blocked");
			return;
		}
		if (!attempt || typeof attempt.then !== "function") {
			// No promise to inspect: the clip's own clock runs the scene.
			active.current = 0;
			setPhase("speaking");
			setLine(0);
			setChars(0);
			type(0);
			return;
		}
		attempt
			.then(() => {
				if (stopped.current) return;
				active.current = 0;
				setPhase("speaking");
				setLine(0);
				setChars(0);
				setHeard(true);
				try {
					window.sessionStorage.setItem(KEY, "1");
				} catch {
					/* storage blocked: it simply plays again next visit */
				}
				type(0);
			})
			.catch(() => {
				// The browser refused the sound. Say so, and leave nothing
				// running: no clock, no timer, no caret.
				quiet();
				setChars(0);
				setPhase("blocked");
			});
	};

	const at = Math.min(line, LINES.length - 1);
	const text = LINES[at].text;
	const printed = reduced || phase === "done" ? text.length : chars;

	/* The phone's line. It is a real row of text under the heading, written
	   straight to the node the way the rotating title is, so a frame of
	   typing does not re-render the hero. It reads as an invitation until
	   the voice starts, follows the words as they are spoken, and holds the
	   last line at the end. */
	useEffect(() => {
		const row = document.getElementById("ms-hero-line");
		if (!row) return;
		const state = away ? "away" : phase;
		if (row.dataset.state !== state) row.dataset.state = state;
		const words =
			away ? "" : phase === "idle" ? INVITE : text.slice(0, printed);
		if (row.textContent !== words) {
			row.textContent = words;
			// Follow the caret: the longest line is wider than a phone.
			row.scrollLeft = row.scrollWidth;
			row.dataset.scrolled = row.scrollLeft > 2 ? "true" : "false";
		}
	}, [away, phase, text, printed]);

	if (away) return null;

	const label =
		phase === "speaking"
			? "Speaking"
			: phase === "blocked"
				? "Sound blocked · tap to allow"
				: phase === "done" || heard
					? "Hear it again"
					: "Hear it";

	return (
		<div
			id="ms-hero-figure"
			ref={stage}
			className="ms-hero-figure"
			data-phase={phase}
			data-typing={phase === "speaking" ? "true" : "false"}
		>
			<div className="ms-hero-body" aria-hidden="true">
				<div className="ms-camera">
					<svg
						className="ms-figure"
						viewBox="0 56 320 420"
						preserveAspectRatio="xMidYMax meet"
						role="presentation"
						aria-hidden="true"
					>
						<defs>
							<linearGradient id="mhf-head-fill" x1="0.15" y1="0" x2="0.7" y2="1">
								<stop offset="0" stopColor="#1b2027" />
								<stop offset="0.55" stopColor="#111419" />
								<stop offset="1" stopColor="#0a0c0f" />
							</linearGradient>
							<linearGradient id="mhf-rim" x1="0" y1="0.2" x2="1" y2="0.9">
								<stop offset="0.42" stopColor="#e8a33d" stopOpacity="0" />
								<stop offset="0.82" stopColor="#e8a33d" stopOpacity="0.3" />
								<stop offset="1" stopColor="#e8a33d" stopOpacity="0.7" />
							</linearGradient>
							<linearGradient id="mhf-rim-cool" x1="1" y1="0.3" x2="0" y2="1">
								<stop offset="0.5" stopColor="#8fa6c4" stopOpacity="0" />
								<stop offset="1" stopColor="#8fa6c4" stopOpacity="0.32" />
							</linearGradient>
							<radialGradient id="mhf-plinth" cx="0.5" cy="0" r="0.9">
								<stop offset="0" stopColor="#e8a33d" stopOpacity="0.12" />
								<stop offset="1" stopColor="#e8a33d" stopOpacity="0" />
							</radialGradient>
							<linearGradient id="mhf-reflect-fade" x1="0" y1="398" x2="0" y2="474" gradientUnits="userSpaceOnUse">
								<stop offset="0" stopColor="#fff" stopOpacity="0.55" />
								<stop offset="0.55" stopColor="#fff" stopOpacity="0.12" />
								<stop offset="1" stopColor="#fff" stopOpacity="0" />
							</linearGradient>
							<mask id="mhf-reflect-mask">
								<rect x="0" y="396" width="320" height="80" fill="url(#mhf-reflect-fade)" />
							</mask>
							<clipPath id="mhf-head-clip">
								<path d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z" />
							</clipPath>
						</defs>

						{/* the ground the figure stands on, and the figure's own
						    reflection in it */}
						<ellipse cx="160" cy="352" rx="150" ry="34" fill="url(#mhf-plinth)" />

						<g className="ms-halo" fill="none" stroke="#242a31">
							<circle cx="160" cy="166" r="134" strokeDasharray="2 11" />
							<circle cx="160" cy="166" r="107" strokeDasharray="1 7" opacity="0.75" />
							<path d="M160 22 v14 M160 296 v14 M16 166 h14 M290 166 h14" />
						</g>

						<g className="ms-mirror" transform="translate(0, 480) scale(1, -0.2)" mask="url(#mhf-reflect-mask)">
							<use href="#mhf-art" />
						</g>

						<g id="mhf-art">
							{/* shoulders, then neck, then the head on top of both */}
							<path
								d="M26 400 C33 336 82 300 120 289 L200 289 C238 300 287 336 294 400 Z"
								fill="#11151b"
								stroke="#272d35"
							/>
							<path d="M120 289 L200 289 L196 306 L124 306 Z" fill="#0b0d10" />
							<path d="M139 248 h42 l3 44 h-48 Z" fill="#0c0e12" stroke="#20252c" />
							<path d="M104 318 C124 310 196 310 216 318" fill="none" stroke="#1d2229" />
							<path d="M92 340 h136" stroke="#1a1e24" />

							<g className="ms-head">
								<path
									d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z"
									fill="url(#mhf-head-fill)"
									stroke="#262c34"
								/>
								<path
									d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z"
									fill="none"
									stroke="url(#mhf-rim)"
									strokeWidth="1.8"
								/>
								<path
									d="M160 76 C113 76 87 111 87 161 C87 208 111 245 139 259"
									fill="none"
									stroke="url(#mhf-rim-cool)"
									strokeWidth="1.2"
								/>
								<path
									d="M186 84 C214 100 226 128 224 160"
									fill="none"
									stroke="#e8a33d"
									strokeOpacity="0.24"
								/>

								<g className="ms-visor">
									<rect
										x="106"
										y="145"
										width="108"
										height="35"
										rx="17"
										fill="#050608"
										stroke="#2b3138"
									/>
									<g className="ms-eyes" fill="#e8a33d">
										<rect x="123" y="158" width="27" height="7" rx="3.5" />
										<rect x="170" y="158" width="27" height="7" rx="3.5" />
									</g>
								</g>

								<path d="M126 200 C142 213 178 213 194 200" fill="none" stroke="#20252c" />
								<path d="M112 120 C122 106 138 98 152 96" fill="none" stroke="#20252c" />

								<g className="ms-voice" fill="#e8a33d">
									<rect x="149" y="228" width="4" height="8" rx="2" />
									<rect x="157" y="225" width="4" height="13" rx="2" />
									<rect x="165" y="228" width="4" height="8" rx="2" />
								</g>

								<g clipPath="url(#mhf-head-clip)">
									<rect
										className="ms-scan"
										x="86"
										y="78"
										width="148"
										height="2"
										fill="#e8a33d"
										opacity="0.16"
									/>
								</g>
							</g>
						</g>
					</svg>
				</div>
			</div>

			<div className="ms-hero-say">
				<p className="ms-dialogue" aria-hidden="true">
					{text.slice(0, printed)}
					{phase === "speaking" && !reduced ? (
						<span className="ms-caret" />
					) : null}
				</p>
				<button
					type="button"
					onClick={begin}
					disabled={phase === "speaking"}
					className="ms-hear"
					aria-describedby="ms-hero-figure-note"
				>
					<span className="ms-hear-dot" aria-hidden="true" />
					{label}
				</button>
				<p id="ms-hero-figure-note" className="sr-only" aria-live="polite">
					{phase === "speaking"
						? text.slice(0, printed)
						: phase === "blocked"
							? "The browser blocked the sound. Tap the control to allow it."
							: "Four lines, in his own voice, about half a minute."}
				</p>
			</div>
		</div>
	);
}
