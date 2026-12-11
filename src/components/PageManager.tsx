"use client";
import { useEffect } from "react";
import dynamic from "next/dynamic";

const ScrollToTop = dynamic(() => import("@/components/ScrollToTop"), {
	ssr: false,
});

/**
 * The page shell. The blocking intro loader, the cursor particle field and
 * the gradient scroll bar are gone: the first screen is the content, and
 * nothing covers it or moves under the reader.
 */
export default function PageManager({
	children,
}: {
	children: React.ReactNode;
}) {
	useEffect(() => {
		window.history.scrollRestoration = "manual";
	}, []);

	return (
		<div
			role="main"
			className="relative min-h-[100dvh] overflow-x-hidden bg-[var(--ground)] text-[var(--ink-2)]"
		>
			<ScrollToTop />
			{children}
		</div>
	);
}
