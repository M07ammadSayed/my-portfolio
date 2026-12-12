/**
 * When a panel becomes the beat being read.
 *
 * The console marks exactly one panel active at a time, and the frame that
 * attribute flips is the frame that panel comes into view, so anything that
 * should start with a beat hangs off it. On the stacked narrow layout every
 * panel is on the page at once, so there the trigger is the panel coming up
 * from below, a little before it is in view; the docked narrow layout holds a
 * single console, so it takes the pinned trigger instead.
 *
 * This says when and nothing else: the caller decides what to run. It returns
 * a release function. A visitor who asked for less motion never hears from it,
 * because the caller checks first and leaves the finished state the markup
 * already carries on screen.
 */
const PINNED = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";

/**
 * The docked narrow-screen layout: one console held at the top of the screen
 * with the beats passing underneath it. It is the same shape as the pinned
 * wide layout, so it needs the same trigger, and it is the same breakpoint the
 * stylesheet draws it at. Anyone who asked for less motion never matches it.
 */
export const DOCKED =
	"(max-width: 1023px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)";

export function isDocked(): boolean {
	return window.matchMedia(DOCKED).matches;
}

export function prefersReducedMotion(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function onBeatArrival(
	panel: HTMLElement,
	begin: () => void,
): () => void {
	if (window.matchMedia(PINNED).matches || isDocked()) {
		// Already the beat being read: a reader who landed mid-section, or who
		// came back to the tab, gets the run from the start of its beat.
		if (panel.dataset.active === "true") {
			begin();
			return () => {};
		}
		const watcher = new MutationObserver(() => {
			if (panel.dataset.active !== "true") return;
			watcher.disconnect();
			begin();
		});
		watcher.observe(panel, {
			attributes: true,
			attributeFilter: ["data-active"],
		});
		return () => watcher.disconnect();
	}

	const watcher = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				watcher.disconnect();
				begin();
				return;
			}
		},
		{ rootMargin: "0px 0px 200px 0px" },
	);
	watcher.observe(panel);
	return () => watcher.disconnect();
}
