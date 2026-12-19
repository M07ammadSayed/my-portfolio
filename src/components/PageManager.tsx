"use client";
import { useEffect } from "react";
import dynamic from "next/dynamic";

const ScrollToTop = dynamic(() => import("@/components/ScrollToTop"), {
	ssr: false,
});

/* The install offer lives in the shell, not on one page: it is about the site
   as an app, and a reader can land on a write-up first and never see the
   homepage. It renders nothing until the browser says the site is installable,
   and it steps aside where a console owns the bottom of the screen. */
const InstallPrompt = dynamic(() => import("@/components/InstallPrompt"), {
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
			{/* The first Tab on every page used to land on the logo and then walk
			    the seven nav links, which on a phone is a long way from the words.
			    This is the first thing a keyboard reaches, and it is invisible
			    until it is focused. */}
			<a href="#main" className="skip-link">
				Skip to content
			</a>
			<ScrollToTop />
			<InstallPrompt />
			{children}
		</div>
	);
}
