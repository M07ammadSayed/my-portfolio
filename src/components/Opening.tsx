"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * The first thing a visitor meets: a figure that speaks as Muhammad.
 *
 * The page opens on black with the figure dimmed and one prompt. One tap is
 * the only thing asked for, and it is asked because no browser will play
 * sound without a gesture. From that tap the scene runs to the end: four
 * recorded lines in his own voice, the frame closing slowly on the face, the
 * visor answering each line, then a two-stage dissolve onto the hero.
 *
 * The rules it is built to keep:
 *  - It is authored here: paths, gradients and keyframes, no image, no video,
 *    no 3D library, nothing fetched but the four voice clips it ships with.
 *  - The voice is the timing. Each line's typewriter and its hold are read
 *    from the length of its clip, so the words land with the voice and no two
 *    clips overlap or leave dead air.
 *  - There is no skip, no mute and no silent fallback: nothing plays until
 *    the tap, and once it plays it plays with sound.
 *  - Once per session, and only on the home page: a link straight to a
 *    finding never plays it, and a return visit never sees it.
 *  - prefers-reduced-motion keeps the voice and all four lines and drops the
 *    motion: no dolly, no typing, no breathing, no dissolve.
 *  - The exit is two stages, so no frame ever carries two sets of text: the
 *    scene fades on black, then the black dissolves off the page underneath.
 */

const KEY = "ms-opening-v1";

type Line = { text: string; src: string; ms: number };

/* Durations measured from the clips themselves, not guessed: line-1 3.61s,
   line-2 10.73s, line-3 13.97s, line-4 4.93s. */
const LINES: Line[] = [
	{
		text: "I'm Muhammad Sayyid.",
		src: "/voice/line-1.mp3",
		ms: 3610,
	},
	{
		text: "I'm an application security engineer. I read the code that moves money, and I find where it trusts the wrong person.",
		src: "/voice/line-2.mp3",
		ms: 10730,
	},
	{
		text: "Everything behind me is evidence. A bank API I attacked. A transaction system I reviewed before merge. The findings I filed.",
		src: "/voice/line-3.mp3",
		ms: 13970,
	},
	{
		text: "I'm looking for an AppSec role. Take your time.",
		src: "/voice/line-4.mp3",
		ms: 4930,
	},
];

/* The breath between clips. Short enough that the figure never stands mute,
   long enough that two lines never touch. */
const GAP_MS = 520;
const SCENE_FADE_MS = 260;
const GROUND_FADE_MS = 380;

const START: number[] = [];
const END: number[] = [];
{
	let at = 0;
	for (const line of LINES) {
		START.push(at);
		END.push(at + line.ms);
		at += line.ms + GAP_MS;
	}
}
/* From the first word to the last, then one gap before the dissolve. */
const BODY_MS = END[END.length - 1] + GAP_MS;

export default function Opening() {
	const pathname = usePathname();
	const [gone, setGone] = useState(false);
	const [phase, setPhase] = useState<"gate" | "playing" | "scene" | "ground">(
		"gate"
	);
	const [line, setLine] = useState(0);
	const [chars, setChars] = useState(0);
	const [pct, setPct] = useState(0);
	const [reduced, setReduced] = useState(false);

	const startedAt = useRef(0);
	const raf = useRef(0);
	const timers = useRef<number[]>([]);
	const ended = useRef(false);
	const reducedRef = useRef(false);
	const audio = useRef<(HTMLAudioElement | null)[]>([null, null, null, null]);
	const played = useRef(-1);
	const shown = useRef({ line: -1, chars: -1, pct: -1 });
	const stage = useRef<HTMLDivElement | null>(null);

	const finish = useCallback(() => {
		if (ended.current) return;
		ended.current = true;
		window.cancelAnimationFrame(raf.current);
		for (const t of timers.current) window.clearTimeout(t);
		timers.current = [];
		for (const a of audio.current) {
			if (a) {
				try {
					a.pause();
				} catch {
					/* nothing to stop */
				}
			}
		}
		document.documentElement.classList.remove("ms-locked");
		document.documentElement.removeAttribute("data-intro");
		// Whatever happened under the scene, the visitor lands on the hero.
		window.scrollTo(0, 0);
		setGone(true);
	}, []);

	const dissolve = useCallback(() => {
		if (ended.current) return;
		window.cancelAnimationFrame(raf.current);
		if (reducedRef.current) {
			finish();
			return;
		}
		setPhase("scene");
		timers.current.push(
			window.setTimeout(() => {
				setPhase("ground");
				timers.current.push(window.setTimeout(finish, GROUND_FADE_MS));
			}, SCENE_FADE_MS)
		);
	}, [finish]);

	useEffect(() => {
		if (pathname !== "/") return;
		const root = document.documentElement;
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		reducedRef.current = still;
		setReduced(still);

		let seen = false;
		try {
			seen = window.sessionStorage.getItem(KEY) === "1";
			// Written as it plays, so a reload in the middle does not replay it.
			window.sessionStorage.setItem(KEY, "1");
		} catch {
			// Storage blocked: it plays. It is a scene, not the page.
		}
		if (seen) {
			root.removeAttribute("data-intro");
			setGone(true);
			return;
		}

		// Four clips, fetched while the visitor is still reading the prompt.
		LINES.forEach((entry, index) => {
			const element = new Audio(entry.src);
			element.preload = "auto";
			element.setAttribute("playsinline", "");
			audio.current[index] = element;
		});

		return () => {
			ended.current = true;
			window.cancelAnimationFrame(raf.current);
			for (const t of timers.current) window.clearTimeout(t);
			for (const a of audio.current) {
				if (a) {
					try {
						a.pause();
					} catch {
						/* nothing to stop */
					}
				}
			}
		};
	}, [pathname]);

	const begin = () => {
		if (phase !== "gate" || ended.current) return;
		// The one gesture: line one starts inside it, so the browser counts it
		// as the visitor's own tap.
		const first = audio.current[0];
		if (first) {
			try {
				first.currentTime = 0;
				void first.play().catch(() => {});
			} catch {
				/* the scene still runs; the words are on screen either way */
			}
		}
		played.current = 0;
		startedAt.current = performance.now();
		// Nothing behind the scene scrolls while it plays. The class is
		// removed at the handoff, and the scroll position is restored to the
		// top in the same frame, so the lock is never visible as a jump.
		document.documentElement.classList.add("ms-locked");
		setPhase("playing");

		const tick = () => {
			const at = performance.now() - startedAt.current;

			let index = 0;
			while (index < LINES.length - 1 && at >= END[index] + GAP_MS) index++;
			const current = LINES[index];
			const into = Math.max(0, Math.min(current.ms, at - START[index]));
			const printed = Math.floor((into / current.ms) * current.text.length);

			if (index !== played.current) {
				played.current = index;
				const clip = audio.current[index];
				if (clip) {
					try {
						clip.currentTime = 0;
						void clip.play().catch(() => {});
					} catch {
						/* silent clip, same scene */
					}
				}
			}

			// The camera: one number a frame, written straight to the element.
			const progress = Math.min(1, at / BODY_MS);
			if (!reducedRef.current && stage.current) {
				const eased = progress * progress * (3 - 2 * progress);
				stage.current.style.setProperty("--p", eased.toFixed(4));
				const typing = at < END[index];
				if (stage.current.dataset.typing !== String(typing)) {
					stage.current.dataset.typing = typing ? "true" : "false";
				}
			}

			if (
				shown.current.line !== index ||
				shown.current.chars !== printed
			) {
				shown.current.line = index;
				shown.current.chars = printed;
				setLine(index);
				setChars(printed);
			}
			if (Math.abs(progress - shown.current.pct) > 0.004) {
				shown.current.pct = progress;
				setPct(progress);
			}

			if (at >= BODY_MS) {
				dissolve();
				return;
			}
			raf.current = window.requestAnimationFrame(tick);
		};

		raf.current = window.requestAnimationFrame(tick);
	};

	if (gone || pathname !== "/") return null;

	const atGate = phase === "gate";
	const progress = reduced ? 1 : pct;

	return (
		<div
			id="ms-opening"
			ref={stage}
			role="dialog"
			aria-modal="true"
			aria-label="Introduction: Muhammad Sayyid, Application Security Engineer"
			data-phase={phase}
			data-exit={atGate || phase === "playing" ? undefined : phase}
			className="fixed inset-0 z-[10002] overflow-hidden"
		>
			{/* Runs as the parser reaches it, before the first paint, so the
			    scene is either there from the first frame or never there at
			    all. It is the only thing that decides whether it shows; with
			    scripting off the CSS keeps it hidden and the page is the page. */}
			<script
				dangerouslySetInnerHTML={{
					__html: `try{if(!sessionStorage.getItem("${KEY}"))document.documentElement.dataset.intro="on"}catch(e){}`,
				}}
			/>

			<div className="ms-scene" aria-hidden="true">
				<div className="ms-scene-plane" />
				<div className="ms-scene-floor" />
				<div className="ms-scene-marks">
					<span />
					<span />
					<span />
					<span />
					<span />
				</div>
			</div>

			{atGate && (
				<div className="ms-gate">
					<button type="button" onClick={begin} className="ms-enter">
						<span className="ms-enter-dot" aria-hidden="true" />
						Hear it
					</button>
					<p className="label ms-gate-note">Sound on. One tap starts it.</p>
				</div>
			)}

			<div className="ms-stage-body relative z-10 mx-auto flex h-full max-w-6xl flex-col px-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
				<header className="flex items-start justify-between gap-4">
					<p className="label leading-[1.6]">
						Muhammad Sayyid
						<span className="hidden sm:inline">
							{" · Application Security Engineer"}
						</span>
					</p>
					<p className="label hidden leading-[1.6] sm:block" aria-hidden="true">
						{atGate ? "with sound" : "speaking"}
					</p>
				</header>

				<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 py-2 md:gap-8">
					<div className="ms-camera">
						<svg
							className="ms-figure"
							viewBox="0 56 320 420"
							preserveAspectRatio="xMidYMax meet"
							role="presentation"
							aria-hidden="true"
						>
							<defs>
								<linearGradient id="ms-head-fill" x1="0.15" y1="0" x2="0.7" y2="1">
									<stop offset="0" stopColor="#1b2027" />
									<stop offset="0.55" stopColor="#111419" />
									<stop offset="1" stopColor="#0a0c0f" />
								</linearGradient>
								<linearGradient id="ms-rim" x1="0" y1="0.2" x2="1" y2="0.9">
									<stop offset="0.42" stopColor="#e8a33d" stopOpacity="0" />
									<stop offset="0.82" stopColor="#e8a33d" stopOpacity="0.3" />
									<stop offset="1" stopColor="#e8a33d" stopOpacity="0.7" />
								</linearGradient>
								<linearGradient id="ms-rim-cool" x1="1" y1="0.3" x2="0" y2="1">
									<stop offset="0.5" stopColor="#8fa6c4" stopOpacity="0" />
									<stop offset="1" stopColor="#8fa6c4" stopOpacity="0.32" />
								</linearGradient>
								<radialGradient id="ms-plinth" cx="0.5" cy="0" r="0.9">
									<stop offset="0" stopColor="#e8a33d" stopOpacity="0.12" />
									<stop offset="1" stopColor="#e8a33d" stopOpacity="0" />
								</radialGradient>
								<linearGradient id="ms-reflect-fade" x1="0" y1="398" x2="0" y2="474" gradientUnits="userSpaceOnUse">
									<stop offset="0" stopColor="#fff" stopOpacity="0.55" />
									<stop offset="0.55" stopColor="#fff" stopOpacity="0.12" />
									<stop offset="1" stopColor="#fff" stopOpacity="0" />
								</linearGradient>
								<mask id="ms-reflect-mask">
									<rect x="0" y="396" width="320" height="80" fill="url(#ms-reflect-fade)" />
								</mask>
								<clipPath id="ms-head-clip">
									<path d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z" />
								</clipPath>
							</defs>

							{/* the ground the figure stands on, and the figure's own
							    reflection in it */}
							<ellipse cx="160" cy="352" rx="150" ry="34" fill="url(#ms-plinth)" />

							<g className="ms-halo" fill="none" stroke="#242a31">
								<circle cx="160" cy="166" r="134" strokeDasharray="2 11" />
								<circle cx="160" cy="166" r="107" strokeDasharray="1 7" opacity="0.75" />
								<path d="M160 22 v14 M160 296 v14 M16 166 h14 M290 166 h14" />
							</g>

							<g className="ms-mirror" transform="translate(0, 480) scale(1, -0.2)" mask="url(#ms-reflect-mask)">
								<use href="#ms-art" />
							</g>

							<g id="ms-art">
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
										fill="url(#ms-head-fill)"
										stroke="#262c34"
									/>
									<path
										d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z"
										fill="none"
										stroke="url(#ms-rim)"
										strokeWidth="1.8"
									/>
									<path
										d="M160 76 C113 76 87 111 87 161 C87 208 111 245 139 259"
										fill="none"
										stroke="url(#ms-rim-cool)"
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

									<g clipPath="url(#ms-head-clip)">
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

					<div className="ms-dialogue w-full" aria-hidden="true">
						{reduced ? (
							LINES.map((entry, index) => <p key={index}>{entry.text}</p>)
						) : (
							<p>
								{LINES[line].text.slice(0, chars)}
								<span className="ms-caret" />
							</p>
						)}
					</div>
				</div>

				<div className="pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					<p className="label">
						{atGate
							? "Four lines · sound on · about half a minute"
							: "Muhammad Sayyid · speaking"}
					</p>
					<div className="ms-open-track" aria-hidden="true">
						<span style={{ transform: "scaleX(" + progress.toFixed(3) + ")" }} />
					</div>
				</div>
			</div>
		</div>
	);
}
