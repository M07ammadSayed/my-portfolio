"use client";

import { useEffect, useState } from "react";
import { RefreshCcw } from "lucide-react";

export default function Error({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	const [offline, setOffline] = useState(false);

	useEffect(() => {
		console.error("Runtime error:", error);
		setOffline(!navigator.onLine);
	}, [error]);

	return (
		<main id="main" className="flex min-h-[100dvh] flex-col justify-center bg-[var(--ground)] px-6 py-24">
			<div className="mx-auto w-full max-w-2xl">
				<p className="label">{offline ? "Offline" : "Error"}</p>
				<h1 className="mt-4 text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold tracking-[-0.02em] text-[var(--ink)]">
					{offline ? "No connection." : "Something broke on my side."}
				</h1>
				<p className="mt-4 max-w-md text-[15px] leading-[1.7] text-[var(--ink-2)]">
					{offline
						? "The page could not reach the network. It will load again once the connection is back."
						: "This page failed to render. Reloading usually fixes it. The error itself is in your browser's console."}
				</p>
				<button
					type="button"
					onClick={() => (offline ? window.location.reload() : reset())}
					className="mono mt-8 inline-flex items-center gap-2 border border-[var(--accent)] px-4 py-2.5 text-[12px] uppercase tracking-[0.1em] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--ground)]"
				>
					<RefreshCcw size={13} aria-hidden="true" />
					{offline ? "Retry" : "Reload"}
				</button>
				{error.digest && (
					<p className="mono mt-8 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
						Reference {error.digest}
					</p>
				)}
			</div>
		</main>
	);
}
