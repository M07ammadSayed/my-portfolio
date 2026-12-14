"use client";
import { useEffect } from "react";
import dynamic from "next/dynamic";

const ScrollToTop = dynamic(() => import("@/components/ScrollToTop"), {
	ssr: false,
});

/**
 * The page shell.
 *
 * It clips horizontally with `clip`, not `hidden`: `hidden` would make this
 * div a scroll container, and every view() timeline inside it would then
 * measure against a box that never scrolls. `clip` keeps the horizontal
 * guard and leaves the page's own scroller as the reference. The blocking intro loader, the cursor particle field and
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
			className="relative isolate min-h-[100dvh] overflow-x-clip bg-[var(--ground)] text-[var(--ink-2)]"
		>
			<ScrollToTop />
			{children}
		</div>
	);
}
