"use client";

import { useEffect } from "react";

/**
 * Registers the service worker in public/sw.js.
 *
 * Mounted from the root layout, so it runs once the page is interactive. It
 * deliberately does not wait for the window load event: Next runs client code
 * after load on a fast page, and a load listener attached at that point never
 * fires. That is how the site ended up with a valid worker that was never
 * registered.
 */
export default function ServiceWorkerRegister() {
	useEffect(() => {
		if (!("serviceWorker" in navigator)) return;

		navigator.serviceWorker
			.register("/sw.js", { scope: "/" })
			.catch((error) => {
				console.error("Service worker registration failed:", error);
			});
	}, []);

	return null;
}
