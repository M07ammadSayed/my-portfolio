"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The banner must never sit on top of the hero CTAs, so it only appears once
// the visitor has scrolled past the first screen (or after a long idle read).
const DISMISS_KEY = "ms-install-prompt-dismissed";
const SCROLL_TRIGGER = 0.9;
const IDLE_TRIGGER_MS = 25000;

export default function InstallPrompt() {
	const [deferredPrompt, setDeferredPrompt] =
		useState<BeforeInstallPromptEvent | null>(null);
	const [pastHero, setPastHero] = useState(false);
	const [atContact, setAtContact] = useState(false);
	const [dismissed, setDismissed] = useState(false);

	useEffect(() => {
		if (window.matchMedia("(display-mode: standalone)").matches) return;

		try {
			if (window.localStorage.getItem(DISMISS_KEY) === "1") return;
		} catch {
			// Storage can throw in private mode; the prompt is not important
			// enough to break the page for it.
		}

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
			window.localStorage.setItem(DISMISS_KEY, "1");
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

	return (
		<AnimatePresence>
			{visible && (
				<motion.div
					initial={{ y: 50, opacity: 0 }}
					animate={{ y: 0, opacity: 1 }}
					exit={{ y: 50, opacity: 0 }}
					transition={{ type: "spring", stiffness: 300, damping: 30 }}
					className="fixed bottom-6 left-0 right-0 z-[100] flex justify-center px-4"
				>
					<div className="bg-[#080810]/95 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-between gap-6 max-w-md w-full ring-1 ring-white/5">
						<div className="flex items-center gap-3">
							<div className="bg-[#06b6d4]/20 p-2 rounded-xl">
								📱
							</div>
							<div className="text-white">
								<p className="font-semibold text-sm">
									Install the app
								</p>
								<p className="text-slate-400 text-[11px] leading-tight">
									For a better and faster experience
								</p>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<button
								onClick={handleInstallClick}
								className="bg-white text-black hover:bg-slate-200 px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95"
							>
								Install
							</button>
							<button
								onClick={dismiss}
								className="text-[#ffffff] hover:text-white p-2 transition-colors"
								aria-label="Close install prompt"
							>
								✕
							</button>
						</div>
					</div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
