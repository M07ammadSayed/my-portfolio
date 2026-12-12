"use client";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The card sits in the footer, in the page's own flow, so there is nothing for
// it to cover at any width. It is offered once per visit and dismissed with a
// click; a dismissal silences it for a while rather than forever, because one
// stray click should not cost a visitor the feature for good. The stored value
// is the time of dismissal in milliseconds.
const DISMISS_KEY = "ms-install-prompt-dismissed";
const DISMISS_DAYS = 30;

function recentlyDismissed(): boolean {
	try {
		const stored = window.localStorage.getItem(DISMISS_KEY);
		if (!stored) return false;
		const at = Number(stored);
		// Anything that is not a recent timestamp is treated as expired. That
		// includes the old permanent "1" flag, so visitors who dismissed the
		// card before this change see it again.
		if (!Number.isFinite(at) || at <= 0) return false;
		return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
	} catch {
		return false;
	}
}

export default function InstallPrompt() {
	const [deferredPrompt, setDeferredPrompt] =
		useState<BeforeInstallPromptEvent | null>(null);
	const [dismissed, setDismissed] = useState(false);

	useEffect(() => {
		if (window.matchMedia("(display-mode: standalone)").matches) return;

		// Storage can throw in private mode; the card is not important enough
		// to break the page for it.
		if (recentlyDismissed()) return;

		const handleBeforeInstallPrompt = (e: Event) => {
			e.preventDefault();
			setDeferredPrompt(e as BeforeInstallPromptEvent);
		};

		window.addEventListener(
			"beforeinstallprompt",
			handleBeforeInstallPrompt
		);

		return () => {
			window.removeEventListener(
				"beforeinstallprompt",
				handleBeforeInstallPrompt
			);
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

	const visible = Boolean(deferredPrompt) && !dismissed;

	return visible ? (
		<div className="mt-12 flex flex-col gap-3 border border-[var(--hairline-2)] bg-[var(--panel)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
			<div className="min-w-0">
				<p className="mono text-[0.7rem] uppercase tracking-[0.16em] text-[var(--accent)]">
					Install
				</p>
				<p className="mt-1 text-[0.8rem] text-[var(--ink-2)]">
					Add this page to your device. It works offline.
				</p>
			</div>
			<div className="flex shrink-0 items-center justify-between gap-2">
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
	) : null;
}
