"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

const R = 24;
const C = 2 * Math.PI * R;
/** How far the page must move before a direction counts as a direction. */
const TURN = 6;
/** Where the page counts as long enough to offer the control. */
const START = 320;

/**
 * Back to top: a solid disc with the page's progress drawn around its edge.
 *
 * Filled, not a ring floating on nothing, because a filled object is something
 * a visitor can aim at, and the edge is the progress: the accent arc grows from
 * twelve o'clock as the page is read, so the control also says how far down the
 * page you are.
 *
 * It stays out of the way while you are reading. It arrives when you scroll
 * back up (and leaves when you scroll down again), and it steps aside entirely
 * while a surface that needs its corner is on screen: the console and the hero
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
	const lastY = useRef(0);
	const up = useRef(true);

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

			const delta = y - lastY.current;
			if (Math.abs(delta) > TURN) up.current = delta < 0;
			lastY.current = y;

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

			setVisible(y > START && up.current && !taken);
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

	const toTop = () => {
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
	};

	return (
		<button
			ref={button}
			type="button"
			aria-label="Back to top"
			aria-hidden={!visible}
			onClick={toTop}
			tabIndex={visible ? 0 : -1}
			className={
				"group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[90] flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline-2)] bg-[var(--panel-2)] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.2,0.85,0.25,1)] md:bottom-[max(2rem,env(safe-area-inset-bottom))] md:right-8 md:h-[52px] md:w-[52px] " +
				(visible
					? "translate-y-0 scale-100 opacity-100"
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
