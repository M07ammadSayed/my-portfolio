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
}: {
	children: React.ReactNode;
	className?: string;
	delay?: number;
}) {
	const { ref, shown } = useShown<HTMLDivElement>();
	return (
		<div
			ref={ref}
			data-shown={shown ? "true" : "false"}
			style={delay ? { transitionDelay: delay + "ms" } : undefined}
			className={"draw-in " + className}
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
