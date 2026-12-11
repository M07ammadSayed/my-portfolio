"use client";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

const R = 46;
const C = 2 * Math.PI * R;

/**
 * Back to top with a progress ring. Plain SVG and a passive scroll listener:
 * no animation library, and the ring is drawn in the accent, not the old cyan.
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
			aria-label="Scroll to top"
			onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
			tabIndex={visible ? 0 : -1}
			className={
				"fixed bottom-8 right-8 z-[90] flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline-2)] bg-[var(--ground)]/85 backdrop-blur-md transition-opacity duration-300 hover:border-[var(--accent)] " +
				(visible ? "opacity-100" : "pointer-events-none opacity-0")
			}
		>
			<svg
				className="absolute inset-0 h-full w-full -rotate-90"
				viewBox="0 0 100 100"
				aria-hidden="true"
			>
				<circle
					cx="50"
					cy="50"
					r={R}
					fill="none"
					stroke="var(--hairline-2)"
					strokeWidth="2"
				/>
				<circle
					cx="50"
					cy="50"
					r={R}
					fill="none"
					stroke="var(--accent)"
					strokeWidth="2"
					strokeLinecap="round"
					strokeDasharray={C}
					strokeDashoffset={C * (1 - progress)}
				/>
			</svg>
			<ArrowUp size={16} className="relative text-[var(--ink-2)]" />
		</button>
	);
}
