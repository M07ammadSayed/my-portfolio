"use client";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The banner must never sit on top of the hero CTAs, so it only appears once
// the visitor has scrolled past the first screen (or after a long idle read).
const DISMISS_KEY = "ms-install-prompt-dismissed";
const SCROLL_TRIGGER = 0.9;
const IDLE_TRIGGER_MS = 25000;
// A dismissal silences the banner for a while, not forever: one stray click
// should not cost a visitor the feature for good. The stored value is the time
// of dismissal in milliseconds.
const DISMISS_DAYS = 30;

function recentlyDismissed(): boolean {
	try {
		const stored = window.localStorage.getItem(DISMISS_KEY);
		if (!stored) return false;
		const at = Number(stored);
		// Anything that is not a recent timestamp is treated as expired. That
		// includes the old permanent "1" flag, so visitors who dismissed the
		// banner before this change see it again.
		if (!Number.isFinite(at) || at <= 0) return false;
		return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
	} catch {
		return false;
	}
}

export default function InstallPrompt() {
	const [deferredPrompt, setDeferredPrompt] =
		useState<BeforeInstallPromptEvent | null>(null);
	const [pastHero, setPastHero] = useState(false);
	const [atContact, setAtContact] = useState(false);
	const [dismissed, setDismissed] = useState(false);

	useEffect(() => {
		if (window.matchMedia("(display-mode: standalone)").matches) return;

		// Storage can throw in private mode; the prompt is not important enough
		// to break the page for it.
		if (recentlyDismissed()) return;

		const handleBeforeInstallPrompt = (e: Event) => {
			e.preventDefault();
			setDeferredPrompt(e as BeforeInstallPromptEvent);
		};

		const handleScroll = () => {
			if (window.scrollY > window.innerHeight * SCROLL_TRIGGER) {
				setPastHero(true);
			}
		};

		window.addEventListener(
			"beforeinstallprompt",
			handleBeforeInstallPrompt
		);
		window.addEventListener("scroll", handleScroll, { passive: true });
		const idleTimer = window.setTimeout(
			() => setPastHero(true),
			IDLE_TRIGGER_MS
		);
		handleScroll();

		// Never let the banner sit on top of the contact links: that is the
		// moment the visitor is deciding to get in touch.
		const contact = document.getElementById("contact");
		const observer = contact
			? new IntersectionObserver(
					([entry]) => setAtContact(entry.isIntersecting),
					{ threshold: 0.01 }
			  )
			: null;
		if (contact && observer) observer.observe(contact);

		return () => {
			window.removeEventListener(
				"beforeinstallprompt",
				handleBeforeInstallPrompt
			);
			window.removeEventListener("scroll", handleScroll);
			window.clearTimeout(idleTimer);
			observer?.disconnect();
		};
	}, []);

	const dismiss = () => {
		setDismissed(true);
		try {
			window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
		} catch {
			// ignore
		}
	};

	const handleInstallClick = async () => {
		if (!deferredPrompt) return;

		try {
			await deferredPrompt.prompt();
			const { outcome } = await deferredPrompt.userChoice;

			if (outcome === "accepted") {
				setDeferredPrompt(null);
				dismiss();
			}
		} catch (error) {
			console.error("Install prompt failed:", error);
		}
	};

	const visible =
		Boolean(deferredPrompt) && pastHero && !atContact && !dismissed;

	// The strip is pointer-transparent so it never eats clicks aimed at the
	// scroll-to-top control in the corner; only the card takes the pointer. On
	// narrow screens the card also moves up, clear of that corner entirely.
	return (
		visible ? (
			<div className="pointer-events-none fixed bottom-6 left-0 right-0 z-[100] flex justify-center px-4 max-md:bottom-24">
				<div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-6 border border-[var(--hairline-2)] bg-[var(--panel)] px-4 py-3">
					<div className="min-w-0">
						<p className="mono text-[0.7rem] uppercase tracking-[0.16em] text-[var(--accent)]">
							Install
						</p>
						<p className="mt-1 truncate text-[0.8rem] text-[var(--ink-2)]">
							Add this page to your device, offline capable.
						</p>
					</div>
					<div className="flex shrink-0 items-center gap-2">
						<button
							onClick={handleInstallClick}
							className="border border-[var(--accent)] px-3 py-1.5 mono text-[0.7rem] uppercase tracking-[0.14em] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--ground)]"
						>
							Install
						</button>
						<button
							onClick={dismiss}
							aria-label="Close install prompt"
							className="px-2 py-1.5 text-[0.9rem] leading-none text-[var(--ink-3)] transition-colors hover:text-[var(--ink)]"
						>
							✕
						</button>
					</div>
				</div>
			</div>
		) : null
	);
}
