"use client";
import { useEffect, useState } from "react";

const titles = [
	"Microservice-Based",
	"Cloud-Native",
	"API-Driven",
	"Event-Driven",
];

/**
 * The rotating half of the hero headline. Plain ink, no gradient: the
 * accent is reserved for the exhibit and for measured values.
 */
export default function DigitalTitle() {
	const [index, setIndex] = useState(0);
	const [reduced, setReduced] = useState(false);

	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		setReduced(mq.matches);
		if (mq.matches) return;
		const timer = setInterval(() => {
			setIndex((prev) => (prev + 1) % titles.length);
		}, 3000);
		return () => clearInterval(timer);
	}, []);

	return (
		<span className="inline-block min-w-[9ch] text-left align-baseline">
			<span className="text-[var(--ink)]">{titles[index]}</span>
			{!reduced && (
				<span
					aria-hidden="true"
					className="ml-1 inline-block w-[2px] h-[0.9em] translate-y-[0.08em] bg-[var(--accent)] animate-pulse"
				/>
			)}
		</span>
	);
}
