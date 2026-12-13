"use client";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const R = 20;
const C = 2 * Math.PI * R;

/**
 * Back to top. One ring only: the arc is the scroll progress, and nothing
 * else draws a circle around it. It rests in the muted ink and takes the
 * accent on hover, where the arrow lifts 2px. No border, no glow, no scale.
 */
export default function ScrollToTop() {
	const [visible, setVisible] = useState(false);
	const [progress, setProgress] = useState(0);

	useEffect(() => {
		const onScroll = () => {
			const y = window.scrollY;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			setVisible(y > 300);
			setProgress(max > 0 ? Math.min(1, y / max) : 0);
		};
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
		};
	}, []);

	return (
		<button
			type="button"
			aria-label="Back to top"
			onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
			tabIndex={visible ? 0 : -1}
			className={
				// No background and no blur: the button's box is the ring's own
				// 44px touch target, and a filled box behind a 1.5px ring reads as
				// a black square wherever it floats over a card. The ring is the
				// affordance, and --ink-3 on --panel-2 is the site's own measured
				// 4.67:1 pair, so the contrast is the same without it.
				"group fixed bottom-[max(2rem,env(safe-area-inset-bottom))] right-8 z-[90] flex h-11 w-11 items-center justify-center transition-opacity duration-300 " +
				(visible ? "opacity-100" : "pointer-events-none opacity-0")
			}
		>
			<svg
				className="absolute inset-0 h-full w-full -rotate-90"
				viewBox="0 0 44 44"
				aria-hidden="true"
			>
				<circle
					cx="22"
					cy="22"
					r={R}
					fill="none"
					strokeWidth="1.5"
					strokeLinecap="round"
					strokeDasharray={C}
					strokeDashoffset={C * (1 - progress)}
					className="stroke-[var(--ink-3)] transition-[stroke] duration-200 group-hover:stroke-[var(--accent)] group-focus-visible:stroke-[var(--accent)]"
				/>
			</svg>
			<ArrowUp
				size={16}
				className="relative text-[var(--ink-2)] transition-[transform,color] duration-200 group-hover:-translate-y-0.5 group-hover:text-[var(--ink)]"
			/>
		</button>
	);
}
