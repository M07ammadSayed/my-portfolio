"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

const R = 24;
const C = 2 * Math.PI * R;
/** The control is there from the first scroll and leaves only at the very top,
 *  so it never vanishes halfway through its own climb. */
const START = 24;

/**
 * Back to top: a solid disc with the page's progress drawn around its edge.
 *
 * Filled, not a ring floating on nothing, because a filled object is something
 * a visitor can aim at, and the edge is the progress: the accent arc grows from
 * twelve o'clock as the page is read, so the control also says how far down the
 * page you are.
 *
 * It is there for the whole page, not only on the way back up: past the first
 * screen it is visible whatever direction the reader is moving, so it can be
 * found when it is wanted. It steps aside entirely while a surface that needs
 * its corner is on screen: the console and the hero
 * panel carry data-install-avoid for the install offer, and the footer carries
 * data-scroll-avoid because its measured figures are right-aligned under this
 * corner, so the same test keeps this control off their text. Reduced motion drops the
 * transition and the smooth scroll, and the control is simply there.
 */
export default function ScrollToTop() {
	const [visible, setVisible] = useState(false);
	const [progress, setProgress] = useState(0);
	const button = useRef<HTMLButtonElement | null>(null);
	const avoided = useRef<Element[]>([]);
	/* pointerdown starts the climb; the click that follows must not restart it */
	const climbing = useRef(false);

	useEffect(() => {
		avoided.current = Array.from(
			document.querySelectorAll(
				"[data-install-avoid], [data-scroll-avoid]",
			),
		);
	}, []);

	useEffect(() => {
		let queued = false;

		const measure = () => {
			queued = false;
			const y = window.scrollY;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			setProgress(max > 0 ? Math.min(1, y / max) : 0);

			// Does anything that owns this corner sit under the disc right now?
			const el = button.current;
			let taken = false;
			if (el) {
				const box = el.getBoundingClientRect();
				for (const other of avoided.current) {
					const o = other.getBoundingClientRect();
					if (
						o.left < box.right + 8 &&
						o.right > box.left - 8 &&
						o.top < box.bottom + 8 &&
						o.bottom > box.top - 8
					) {
						taken = true;
						break;
					}
				}
			}

			setVisible(y > START && !taken);
		};

		const onScroll = () => {
			if (queued) return;
			queued = true;
			requestAnimationFrame(measure);
		};

		measure();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
		};
	}, []);

	/**
	 * A fixed-length climb, not the browser's smooth scroll.
	 *
	 * The native smooth scroll takes its duration from the distance, so from the
	 * foot of a long page it runs for several seconds and reads as a dead
	 * button. This always takes the same short beat, whatever the distance, and
	 * it turns the document's own scroll-behavior off for the ride so the two
	 * do not fight over the same frames.
	 */
	const toTop = () => {
		if (climbing.current) return;
		climbing.current = true;
		const root = document.documentElement;
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const from = window.scrollY;
		if (from <= 0) {
			climbing.current = false;
			return;
		}
		if (still) {
			root.style.scrollBehavior = "auto";
			window.scrollTo(0, 0);
			root.style.scrollBehavior = "";
			climbing.current = false;
			return;
		}

		const MS = 320;
		const started = performance.now();
		root.style.scrollBehavior = "auto";

		const step = (now: number) => {
			const p = Math.min(1, (now - started) / MS);
			const eased = 1 - Math.pow(1 - p, 3);
			window.scrollTo(0, Math.round(from * (1 - eased)));
			if (p < 1) {
				requestAnimationFrame(step);
			} else {
				root.style.scrollBehavior = "";
				climbing.current = false;
			}
		};
		requestAnimationFrame(step);
	};

	return (
		<button
			ref={button}
			type="button"
			aria-label="Back to top"
			aria-hidden={!visible}
			onClick={toTop}
			onPointerDown={toTop}
			tabIndex={visible ? 0 : -1}
			className={
				"group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[90] flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline-2)] bg-[var(--panel-2)] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.2,0.85,0.25,1)] md:bottom-[max(2rem,env(safe-area-inset-bottom))] md:right-8 md:h-[52px] md:w-[52px] " +
				(visible
					? "translate-y-0 scale-100 opacity-100 active:scale-90"
					: "pointer-events-none translate-y-4 scale-90 opacity-0")
			}
		>
			<svg
				className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
				viewBox="0 0 52 52"
				aria-hidden="true"
			>
				<circle
					cx="26"
					cy="26"
					r={R}
					fill="none"
					strokeWidth="2"
					className="stroke-[var(--hairline-2)]"
				/>
				<circle
					cx="26"
					cy="26"
					r={R}
					fill="none"
					strokeWidth="2"
					strokeLinecap="round"
					strokeDasharray={C}
					strokeDashoffset={C * (1 - progress)}
					className="stroke-[var(--accent)] transition-[stroke-dashoffset] duration-150 ease-linear"
				/>
			</svg>
			<ArrowUp
				size={16}
				aria-hidden="true"
				className="relative text-[var(--ink)] transition-transform duration-200 group-hover:-translate-y-0.5"
			/>
		</button>
	);
}
