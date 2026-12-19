"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

const R = 24;
const C = 2 * Math.PI * R;
/** The control is there from the first scroll and leaves only at the very top,
 *  so it never vanishes halfway through its own climb. */
const START = 24;
/** The line a section has to cross to be the one being read, in the same terms
 *  the nav uses: the header is fixed over the page, so the reading line sits
 *  just below it. */
const READING_LINE = 124;

/**
 * Back to top: a solid disc with the page's progress drawn around its edge.
 *
 * Filled, not a ring floating on nothing, because a filled object is something
 * a visitor can aim at, and the edge is the progress: the accent arc grows from
 * twelve o'clock as the page is read, so the control also says how far down the
 * page you are. It arrives with that arc drawing itself in, and while it climbs
 * it keeps following the real scroll position, so the progress it shows is the
 * progress that is happening.
 *
 * It belongs to the page below the hero. The hero is where the work is shown
 * rather than read, and a control for climbing back up has nothing to say
 * there, so it is not on screen at all until the Skills section is the one
 * being read; from that point it stays, through the findings, the projects and
 * the contact block, so it is never missing at the moment the reader wants it.
 * It used to step aside whenever a panel owned its corner, which took it away
 * for most of the findings walkthrough and for the whole of the contact block.
 * Reduced motion drops the transitions and the climb, and the control is
 * simply there.
 */
export default function ScrollToTop() {
	const [visible, setVisible] = useState(false);
	const [progress, setProgress] = useState(0);
	const button = useRef<HTMLButtonElement | null>(null);
	/* The hero, measured once: the control appears when the reader has left it.
	   Its own box is asked for the boundary rather than a hard-coded height,
	   because the hero is as tall as its pinned stage and its own copy. */
	const hero = useRef<HTMLElement | null>(null);
	/* pointerdown starts the climb; the click that follows must not restart it */
	const climbing = useRef(false);

	useEffect(() => {
		hero.current = document.getElementById("about");
	}, []);

	useEffect(() => {
		let queued = false;

		const measure = () => {
			queued = false;
			const y = window.scrollY;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			setProgress(max > 0 ? Math.min(1, y / max) : 0);

			// Past the hero, and only past it: on a page with no hero of its own
			// (a findings write-up) the boundary is the top of the page, which is
			// where the control has always lived.
			const about = hero.current;
			const heroEnd = about ? about.offsetTop + about.offsetHeight : 0;

			setVisible(y > START && y + READING_LINE >= heroEnd);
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
	 * The climb back up.
	 *
	 * Not the browser's smooth scroll: its duration grows with the distance, so
	 * from the foot of a long page it runs for several seconds and reads as a
	 * dead button. Not a fixed snap either, which from the same distance reads
	 * as a jump cut. This takes a beat that scales gently with the distance and
	 * stops growing at about a second, and it eases in and out so the start and
	 * the landing both have somewhere to go. The document's own scroll-behavior
	 * is turned off for the ride so the two do not fight over the same frames.
	 */
	const toTop = () => {
		if (climbing.current) return;
		const from = window.scrollY;
		if (from <= 0) return;
		climbing.current = true;

		const root = document.documentElement;
		root.style.scrollBehavior = "auto";

		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			window.scrollTo(0, 0);
			root.style.scrollBehavior = "";
			climbing.current = false;
			return;
		}

		const MS = Math.min(1150, Math.max(560, 420 + from * 0.07));
		const started = performance.now();

		const step = (now: number) => {
			const p = Math.min(1, (now - started) / MS);
			// ease in and out, so the start of the ride is not a jerk and the
			// landing is not a stop
			const eased =
				p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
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
			data-visible={visible}
			className="ms-to-top group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[90] flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline-2)] bg-[var(--panel-2)] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.9)] hover:border-[var(--accent)]/60 md:bottom-[max(2rem,env(safe-area-inset-bottom))] md:right-8 md:h-[52px] md:w-[52px]"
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
					strokeDashoffset={C * (1 - (visible ? progress : 0))}
					className="stroke-[var(--accent)]"
				/>
			</svg>
			<ArrowUp
				size={16}
				aria-hidden="true"
				className="relative text-[var(--ink)] transition-transform duration-300 group-hover:-translate-y-0.5"
			/>
		</button>
	);
}
