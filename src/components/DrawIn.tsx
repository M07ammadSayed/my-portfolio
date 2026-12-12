"use client";
import { useEffect, useRef, useState } from "react";

function useShown<T extends HTMLElement>() {
	const ref = useRef<T | null>(null);
	const [shown, setShown] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setShown(true);
			return;
		}
		const io = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						setShown(true);
						io.disconnect();
					}
				}
			},
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	return { ref, shown };
}

/**
 * Reveals its children when they scroll into view. Transform and opacity
 * only: no layout change, no scroll listener, no scroll hijacking, and it
 * does nothing when the visitor asks for reduced motion.
 */
export default function DrawIn({
	children,
	className = "",
	delay = 0,
	now = false,
}: {
	children: React.ReactNode;
	className?: string;
	delay?: number;
	/**
	 * Reveal on the first frame the stylesheet is applied instead of waiting
	 * for an observer. For the hero, which is the first screen: the fade then
	 * starts with the page rather than with hydration, so a slow connection
	 * never leaves the first screen empty.
	 */
	now?: boolean;
}) {
	const { ref, shown } = useShown<HTMLDivElement>();
	return (
		<div
			ref={ref}
			data-shown={now || shown ? "true" : "false"}
			style={
				delay
					? now
						? { animationDelay: delay + "ms" }
						: { transitionDelay: delay + "ms" }
					: undefined
			}
			className={(now ? "draw-in draw-in-now " : "draw-in ") + className}
		>
			{children}
		</div>
	);
}

/** A hairline that draws itself in from the left when it enters view. */
export function DrawRule({ className = "" }: { className?: string }) {
	const { ref, shown } = useShown<HTMLDivElement>();
	return (
		<div
			ref={ref}
			data-shown={shown ? "true" : "false"}
			className={"draw-line rule " + className}
		/>
	);
}
