"use client";

import { Download, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "ms-install-prompt-dismissed";
const DISMISS_MS = 30 * 24 * 60 * 60 * 1000;

function recentlyDismissed() {
	try {
		const at = Number(window.localStorage.getItem(DISMISS_KEY));
		return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_MS;
	} catch {
		return false;
	}
}

export default function InstallPrompt() {
	const [offer, setOffer] = useState<BeforeInstallPromptEvent | null>(null);
	const [expanded, setExpanded] = useState(false);
	const [dismissed, setDismissed] = useState(false);
	// The walkthrough is a console that fills the bottom of a phone screen, and
	// this button sits on top of it. While that section is on screen the offer
	// steps aside; it comes back when the section leaves.
	const [covered, setCovered] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		const standalone = window.matchMedia("(display-mode: standalone)");
		if (standalone.matches) return;
		const onOffer = (event: Event) => {
			if (standalone.matches) return;
			event.preventDefault();
			if (!recentlyDismissed()) setOffer(event as BeforeInstallPromptEvent);
		};
		const onInstalled = () => setOffer(null);
		window.addEventListener("beforeinstallprompt", onOffer);
		window.addEventListener("appinstalled", onInstalled);
		return () => {
			window.removeEventListener("beforeinstallprompt", onOffer);
			window.removeEventListener("appinstalled", onInstalled);
		};
	}, []);

	useEffect(() => {
		// Everything the offer must not sit on top of: the walkthrough, and the
		// code exhibit in the hero, which fills the same corner of a phone
		// screen before the walkthrough is reached. Any of them on screen is
		// enough to make the offer step aside.
		const avoided = Array.from(
			document.querySelectorAll("[data-install-avoid], #finding"),
		);
		if (avoided.length === 0) return;
		const onScreen = new Set<Element>();
		const watcher = new IntersectionObserver((entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) onScreen.add(entry.target);
				else onScreen.delete(entry.target);
			}
			setCovered(onScreen.size > 0);
		});
		for (const element of avoided) watcher.observe(element);
		return () => watcher.disconnect();
	}, []);

	const dismiss = () => {
		setOffer(null);
		setDismissed(true);
		try {
			window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
		} catch {
			// The current page still stays dismissed if storage is blocked.
		}
	};

	const install = async () => {
		if (!offer) return;
		// A browser install offer is single-use, even if the user declines.
		setOffer(null);
		setExpanded(false);
		try {
			await offer.prompt();
			if ((await offer.userChoice).outcome === "dismissed") dismiss();
		} catch (error) {
			console.error("Install prompt failed:", error);
		}
	};

	if (!offer || dismissed || covered) return null;

	return (
		<aside
			aria-label="Install portfolio"
			className="pointer-events-none fixed bottom-[calc(1rem_+_env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] right-[calc(5.5rem_+_env(safe-area-inset-right))] z-[80] max-w-sm"
			onKeyDown={(event) => {
				if (expanded && event.key === "Escape") {
					setExpanded(false);
					trigger.current?.focus();
				}
			}}
		>
			<button
				ref={trigger}
				type="button"
				aria-expanded={expanded}
				aria-controls="portfolio-install-card"
				onClick={() => setExpanded((open) => !open)}
				className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--hairline-2)] bg-[var(--panel)] px-3.5 mono text-xs text-[var(--accent)] shadow-md hover:border-[var(--accent)]"
			>
				<Download size={14} aria-hidden="true" />
				Install app
			</button>
			<div
				id="portfolio-install-card"
				hidden={!expanded}
				className="pointer-events-auto absolute bottom-[calc(100%_+_.5rem)] left-0 w-full max-h-[max(6rem,calc(100dvh_-_11rem_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom)))] overflow-y-auto overscroll-contain rounded-lg border border-[var(--hairline-2)] bg-[var(--panel)] p-3 shadow-xl"
			>
				<div className="flex items-center justify-between gap-2">
					<p className="mono text-xs uppercase tracking-widest text-[var(--accent)]">Install app</p>
					<button type="button" onClick={dismiss} aria-label="Hide install offer for 30 days" className="grid min-h-11 min-w-11 place-items-center text-[var(--ink-2)] hover:text-[var(--ink)]">
						<X size={18} aria-hidden="true" />
					</button>
				</div>
				<p className="pb-2 text-xs leading-relaxed text-[var(--ink-2)]">Add this page to your device. It works offline.</p>
				<button type="button" onClick={install} className="min-h-11 rounded border border-[var(--accent)] px-3 mono text-xs uppercase text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--ground)]">Install</button>
			</div>
		</aside>
	);
}
