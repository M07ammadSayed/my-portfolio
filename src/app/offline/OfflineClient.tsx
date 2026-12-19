"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCcw } from "lucide-react";

/**
 * The offline fallback, served by the service worker when a navigation fails.
 * Same page shell as the 404 and the error boundary: one hairline, one mono
 * label, one accent button. It carries no imagery, so it also renders with
 * every stylesheet and font still missing from the cache.
 */
export default function OfflinePage() {
	const [isChecking, setIsChecking] = useState(false);

	useEffect(() => {
		const handleOnline = () => window.location.assign("/");
		window.addEventListener("online", handleOnline);
		return () => window.removeEventListener("online", handleOnline);
	}, []);

	const handleReconnect = useCallback(
		async (event: React.MouseEvent<HTMLButtonElement>) => {
			event.preventDefault();
			if (isChecking) return;

			setIsChecking(true);
			try {
				await fetch(`/?t=${Date.now()}`, {
					cache: "no-store",
					mode: "no-cors",
				});
				window.location.assign("/");
			} catch {
				// Still offline: hand the button back rather than pretending
				// the page reloaded.
				setIsChecking(false);
			}
		},
		[isChecking],
	);

	return (
		<main id="main" className="flex min-h-[100dvh] flex-col justify-center bg-[var(--ground)] px-6 py-24">
			<div className="mx-auto w-full max-w-2xl">
				<p className="label">Offline</p>
				<h1 className="mt-4 text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold tracking-[-0.02em] text-[var(--ink)]">
					No connection.
				</h1>
				<p className="mt-4 max-w-md text-[15px] leading-[1.7] text-[var(--ink-2)]">
					The page could not reach the network. It loads again on its
					own as soon as the connection is back, or check now.
				</p>
				<button
					type="button"
					onClick={handleReconnect}
					disabled={isChecking}
					aria-live="polite"
					className="mono mt-8 inline-flex items-center gap-2 border border-[var(--accent)] px-4 py-2.5 text-[12px] uppercase tracking-[0.1em] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--ground)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent disabled:hover:text-[var(--accent)]"
				>
					<RefreshCcw
						size={13}
						aria-hidden="true"
						className={isChecking ? "animate-spin" : undefined}
					/>
					{isChecking ? "Checking" : "Retry connection"}
				</button>

				<p className="mono mt-16 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
					© {new Date().getFullYear()} Muhammad Sayyid
				</p>
			</div>
		</main>
	);
}
