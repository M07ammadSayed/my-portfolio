"use client";
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Github, Linkedin } from "lucide-react";
import SocialLink from "./SocialLink";

const NAV_ITEMS = [
	"about",
	"skills",
	"experience",
	"projects",
	"finding",
	"contact",
] as const;

/** The id is the anchor; the label is what a reader sees. */
const NAV_LABELS: Record<string, string> = { finding: "Findings" };

/** The phone's menu gives the same address as the footer, subject and all. */
const MAILTO = "mailto:contact@muhammadsayyid.com?subject=Contact%20from%20Portfolio";

// Where a nav jump parks a section's top, and the reading line the active
// item is measured against. The line has to sit below the jump offset, or a
// jump would leave the previous item marked as current.
const NAV_OFFSET = 100;
const READING_LINE = NAV_OFFSET + 24;

/**
 * Which of the three indicator treatments this build ships. The motion itself
 * lives in globals.css, one block per name, so the treatments can be compared
 * without touching the component:
 *
 *   spring    the box overshoots the gap by about 4% and settles back.
 *   measured  no overshoot; the width lands a beat after the position, so the
 *             box reads as morphing between the two labels.
 *   trail     the box goes in 200ms and a hairline outline follows it, 120ms
 *             behind, then fades.
 *
 * All three land instantly under prefers-reduced-motion, which is what the
 * stylesheet's reduced-motion block does to every transition on the site.
 */
const NAV_MOTION: "spring" | "measured" | "trail" = "measured";

/** Where the marker sits, in its container's own coordinates. */
type MarkerRect = { x: number; y: number; w: number; h: number };

/**
 * The active label's box, in the coordinates an absolutely positioned child
 * of the same offset parent is placed in.
 *
 * getBoundingClientRect rather than offsetLeft/offsetWidth: those round to
 * whole pixels, and a box that is a fraction wider than its label on each
 * side is a box that never looks settled on it. The offset parent's own
 * border is added back because `left: 0` starts inside it.
 */
function measure(el: HTMLElement): MarkerRect {
	const box = el.getBoundingClientRect();
	const parent = el.offsetParent as HTMLElement | null;
	if (!parent) return { x: box.left, y: box.top, w: box.width, h: box.height };
	const anchor = parent.getBoundingClientRect();
	const style = window.getComputedStyle(parent);
	return {
		x: box.left - anchor.left - (parseFloat(style.borderLeftWidth) || 0),
		y: box.top - anchor.top - (parseFloat(style.borderTopWidth) || 0),
		w: box.width,
		h: box.height,
	};
}

/**
 * The same box, in layout numbers instead of painted ones.
 *
 * The panel is scaled and its rows travel while it opens, and
 * getBoundingClientRect reports where a box is drawn: measured mid-gesture it
 * would hand back a box a few percent too small, sitting where the row was
 * passing rather than where it lands. offset* are the layout values, so the
 * box is the row's own box whatever the frame is doing.
 */
function measureInFlow(el: HTMLElement): MarkerRect {
	return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
}

const sameRect = (a: MarkerRect | null, b: MarkerRect | null) =>
	a === b ||
	(a !== null &&
		b !== null &&
		a.x === b.x &&
		a.y === b.y &&
		a.w === b.w &&
		a.h === b.h);

/**
 * The marker's position and whether it is currently travelling.
 *
 * It is measured from the active item itself rather than from a box drawn
 * around it, so the one box can move: offsetLeft/offsetTop are used because
 * the marker and the item share an offset parent, and the two then agree at
 * every scroll position and under any font.
 *
 * A move is only declared when the marked item changes. A resize, a font
 * arriving late or a late section chunk re-measures and the box is simply
 * somewhere else: animating that would be the page twitching at a moment the
 * reader did not ask for.
 */
function useMarker(
	itemRefs: React.RefObject<(HTMLElement | null)[]>,
	index: number,
	enabled: boolean,
	measureItem: (el: HTMLElement) => MarkerRect = measure,
) {
	const [rect, setRect] = useState<MarkerRect | null>(null);
	const [move, setMove] = useState(0);
	const lastRect = useRef<MarkerRect | null>(null);
	const lastIndex = useRef(-1);
	const [, reflow] = useState(0);

	// Every render, because the refs arrive with the DOM: the panel is
	// portalled in on the first effect, and the labels themselves can land
	// after the first paint. A measurement is a few reads on a small subtree.
	useLayoutEffect(() => {
		const el = enabled ? itemRefs.current[index] : null;
		const next: MarkerRect | null = el ? measureItem(el) : null;
		if (!sameRect(lastRect.current, next)) {
			lastRect.current = next;
			setRect(next);
		}
		if (!enabled) {
			lastIndex.current = -1;
			return;
		}
		if (lastIndex.current !== -1 && lastIndex.current !== index) {
			setMove((m) => m + 1);
		}
		lastIndex.current = index;
	});

	// The travel flag clears once the slowest treatment has landed, so the
	// ghost of the trail treatment can go away and no transition is left
	// armed to catch a resize.
	useEffect(() => {
		if (!move) return;
		const id = window.setTimeout(() => setMove(0), 760);
		return () => window.clearTimeout(id);
	}, [move]);

	// A width the labels change under the box: a resize, a font that arrives
	// after first paint, or the nav growing with the viewport.
	useEffect(() => {
		let live = true;
		const measure = () => {
			if (live) reflow((v) => v + 1);
		};
		window.addEventListener("resize", measure);
		const observer = new ResizeObserver(measure);
		for (const el of itemRefs.current) if (el) observer.observe(el);
		document.fonts?.ready.then(measure).catch(() => {});
		return () => {
			live = false;
			window.removeEventListener("resize", measure);
			observer.disconnect();
		};
	}, [itemRefs]);

	return { rect, moving: move > 0 };
}

/**
 * The one box that marks the current section. Two spans on the same
 * measurement: the box, and the hairline outline that only the trail
 * treatment shows, a beat behind it.
 */
function NavMarker({
	rect,
	moving,
	axis,
	motion,
}: {
	rect: MarkerRect | null;
	moving: boolean;
	axis: "x" | "y";
	motion: string;
}) {
	if (!rect) return null;
	const style = {
		transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
		width: rect.w,
		height: rect.h,
	};
	const shared = {
		"data-motion": motion,
		"data-axis": axis,
		"data-move": moving,
	} as const;
	return (
		<>
			<span
				aria-hidden="true"
				className="nav-marker-ghost"
				{...shared}
				style={style}
			/>
			<span aria-hidden="true" className="nav-marker" {...shared} style={style} />
		</>
	);
}

export default function NavBar() {
	const [mounted, setMounted] = useState(false);
	const [activeSection, setActiveSection] = useState("about");
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [isScrolled, setIsScrolled] = useState(false);
	const menuToggle = useRef<HTMLButtonElement>(null);
	const menuPanel = useRef<HTMLDivElement>(null);
	const desktopItems = useRef<(HTMLAnchorElement | null)[]>([]);
	const panelItems = useRef<(HTMLAnchorElement | null)[]>([]);

	// The nav is shared by every page. On any page but the homepage the
	// sections it names are not here, so the link has to carry the reader back
	// to the homepage and then to the section: a link that goes nowhere is
	// worse than no link at all.
	const pathname = usePathname();
	const onHome = pathname === "/";
	const hrefFor = (id: string) => (onHome ? `#${id}` : `/#${id}`);

	const activeIndex = Math.max(
		0,
		(NAV_ITEMS as readonly string[]).indexOf(activeSection),
	);
	// Off the homepage there is nothing here to be current, so the box is not
	// drawn at all: an empty marker parked on the first item would be a claim.
	const marked = activeSection !== "";

	const desktop = useMarker(desktopItems, activeIndex, marked);

	// The phone's menu is the only place the box can be on a narrow screen, and
	// it is closed while the reader scrolls, so there is no continuous
	// movement to show there: the box is simply in place on the item that is
	// current when the panel opens. Animating it from wherever it last sat
	// would be movement with nothing to connect it to.
	const panelMarker = useMarker(panelItems, activeIndex, marked, measureInFlow);

	useEffect(() => {
		setMounted(true);
	}, []);

	useLayoutEffect(() => {
		if (!isMobileMenuOpen) return;
		const saved = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = saved;
		};
	}, [isMobileMenuOpen]);

	// The card grows out of the control that opened it, so the point it scales
	// from is that control's own centre and not the middle of the card. It is
	// written as a distance from the card's left edge because the two are
	// different widths and neither is the viewport: the toggle's box comes from
	// the page, the card's left edge from the centring rule the stylesheet
	// applies. offsetWidth is a layout number, so it holds while the card is
	// mid-scale. It is measured while the menu is still shut as well as when it
	// opens: the value has to be on the element before the opening commits,
	// because measuring at that moment would flush the stylesheet with the card
	// already open and start the scale from the middle instead.
	useLayoutEffect(() => {
		const panel = menuPanel.current;
		const toggle = menuToggle.current;
		if (!panel || !toggle) return;
		const place = () => {
			const box = toggle.getBoundingClientRect();
			const left = (window.innerWidth - panel.offsetWidth) / 2;
			const centre = box.left + box.width / 2 - left;
			panel.style.setProperty("--ms-menu-origin-x", `${Math.round(centre)}px`);
		};
		place();
		window.addEventListener("resize", place);
		return () => window.removeEventListener("resize", place);
	}, [isMobileMenuOpen, mounted]);

	useEffect(() => {
		if (!isMobileMenuOpen) return;
		const panel = menuPanel.current;
		const desktop = window.matchMedia("(min-width: 768px)");
		const onResize = () => {
			if (desktop.matches) setIsMobileMenuOpen(false);
		};
		// The open panel is the only thing on the page that can be reached:
		// focus moves into it on open, Tab and Shift+Tab wrap inside it, and
		// Escape closes it and puts focus back on the control that opened it.
		const items = () =>
			Array.from(
				panel?.querySelectorAll<HTMLElement>(
					'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
				) ?? [],
			).filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0);
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setIsMobileMenuOpen(false);
				menuToggle.current?.focus();
				return;
			}
			if (event.key !== "Tab" || !panel) return;
			const focusable = items();
			if (focusable.length === 0) {
				event.preventDefault();
				panel.focus({ preventScroll: true });
				return;
			}
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			const active = document.activeElement as HTMLElement | null;
			if (!active || !panel.contains(active)) {
				event.preventDefault();
				(event.shiftKey ? last : first).focus();
				return;
			}
			if (event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		};
		desktop.addEventListener("change", onResize);
		window.addEventListener("keydown", onKey);
		onResize();
		const enter = window.requestAnimationFrame(() => {
			items()[0]?.focus({ preventScroll: true });
		});
		return () => {
			window.cancelAnimationFrame(enter);
			desktop.removeEventListener("change", onResize);
			window.removeEventListener("keydown", onKey);
		};
	}, [isMobileMenuOpen]);

	useEffect(() => {
		const handleScroll = () => setIsScrolled(window.scrollY > 50);
		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	const handleNavClick = useCallback(
		(e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
			// Only take the click over when the section is on this page.
			// Otherwise the link is a real navigation and has to be left alone.
			if (!document.getElementById(id)) return;
			e.preventDefault();
			setIsMobileMenuOpen(false);
			requestAnimationFrame(() => {
				const element = document.getElementById(id);
				if (element) {
					const offset =
						element.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
					window.scrollTo({
						top: offset,
						behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
					});
				}
			});
		},
		[],
	);

	// The active item is the section the reading line is inside, in either
	// scroll direction. It is measured on every scroll rather than from an
	// IntersectionObserver ratio, which a tall section can never satisfy.
	// Off the homepage there is nothing to measure: the page names where the
	// reader is itself, so the finding pages mark the finding part of the site
	// and every other page marks nothing.
	useEffect(() => {
		if (onHome) return;
		setActiveSection(pathname.startsWith("/findings") ? "finding" : "");
	}, [onHome, pathname]);

	useEffect(() => {
		if (!onHome) return;
		let frame = 0;
		let targets: HTMLElement[] = [];

		const collect = () => {
			targets = NAV_ITEMS.map((id) => document.getElementById(id)).filter(
				(el): el is HTMLElement => el !== null,
			);
		};

		const update = () => {
			frame = 0;
			if (targets.length !== NAV_ITEMS.length) collect();
			if (targets.length === 0) return;

			// At the bottom the last item wins: the footer can be too short to
			// ever carry the reading line into view on its own.
			const atBottom =
				window.scrollY + window.innerHeight >=
				document.documentElement.scrollHeight - 4;
			if (atBottom) {
				setActiveSection(targets[targets.length - 1].id);
				return;
			}

			const line = window.scrollY + READING_LINE;
			let current = targets[0].id;
			for (const el of targets) {
				if (el.getBoundingClientRect().top + window.scrollY > line) break;
				current = el.id;
			}
			setActiveSection(current);
		};

		const request = () => {
			if (frame) return;
			frame = window.requestAnimationFrame(update);
		};

		collect();
		update();
		window.addEventListener("scroll", request, { passive: true });
		window.addEventListener("resize", request);
		window.addEventListener("hashchange", request);
		// Sections arrive with their own chunks, and fonts shift the layout
		// after first paint; measure again once they have settled.
		const lateMeasure = window.setTimeout(() => {
			collect();
			update();
		}, 600);

		return () => {
			if (frame) window.cancelAnimationFrame(frame);
			window.clearTimeout(lateMeasure);
			window.removeEventListener("scroll", request);
			window.removeEventListener("resize", request);
			window.removeEventListener("hashchange", request);
		};
	}, [onHome]);

	return (
		<>
			<nav
				className="ms-nav-pill fixed top-[calc(1.25rem_+_env(safe-area-inset-top))] left-1/2 -translate-x-1/2 w-[92%] md:w-auto z-[10001]"
				role="navigation"
				aria-label="Main navigation"
				data-scrolled={isScrolled ? "true" : "false"}
			>
				<div
					className={`ms-nav-body flex items-center justify-between rounded-full border px-4 py-2.5 transition-colors duration-300 md:gap-6 ${
						isScrolled
							? "border-[var(--hairline-2)] bg-[var(--ground)]/80 backdrop-blur-xl"
							: "border-[var(--hairline)] bg-[var(--ground)]/45 backdrop-blur-md"
					}`}
				>
					<Link
						href="/"
						className="mono inline-flex min-h-6 items-center px-1 text-sm font-semibold tracking-tight text-[var(--accent)] transition-colors duration-300 hover:text-[var(--ink)] md:whitespace-nowrap"
						aria-label="Muhammad Sayyid, home"
					>
						&lt;0xMS /&gt;
					</Link>

					<div
						className="relative hidden md:flex gap-0.5"
						data-nav-motion={NAV_MOTION}
					>
						<NavMarker rect={desktop.rect} moving={desktop.moving} axis="x" motion={NAV_MOTION} />
						{NAV_ITEMS.map((item, index) => {
							const current = activeSection === item;
							return (
								<a
									key={item}
									href={hrefFor(item)}
									onClick={(e) => handleNavClick(e, item)}
									ref={(el) => {
										desktopItems.current[index] = el;
									}}
									aria-current={current ? "true" : undefined}
									data-current={current ? "true" : "false"}
									// The word arriving brightens on the box's own curve and
									// duration (see .nav-link in globals.css), so the
									// emphasis lands with the box instead of ahead of it;
									// the word leaving dims at once.
									className={`nav-link relative rounded-full px-4 py-2 text-[13px] font-medium ${
										current
											? "text-[var(--ink)]"
											: "text-[var(--ink-2)] hover:text-[var(--ink)]"
									}`}
								>
									<span className="relative z-10 capitalize">{NAV_LABELS[item] ?? item}</span>
									<span aria-hidden="true" className="nav-rule" />
								</a>
							);
						})}
					</div>

					<div className="hidden md:flex gap-2 pl-3 border-l border-[var(--hairline)]">
						<SocialLink
							href="https://github.com/M07ammadSayed"
							icon={Github}
							label="Visit GitHub Profile"
							aria-label="GitHub Profile"
						/>
						<SocialLink
							href="https://www.linkedin.com/in/muhammad-sayyid/"
							icon={Linkedin}
							label="Visit LinkedIn Profile"
							aria-label="LinkedIn Profile"
						/>
					</div>

					{/* The control that opened the panel is the one that closes it, and
					    it stays where it was: the same square, now an X and now on the
					    accent, so the way out is the thing already under the thumb. */}
					<div className="ml-auto flex items-center gap-1.5 md:hidden">
						{/* A phone has no room for the labels, so the pill names the
						    one section the reader is in: the same mono label the
						    sections use, and it arrives when the section changes
						    rather than swapping in place. aria-hidden because the
						    links below already carry aria-current, and the menu
						    gives the same list again. */}
						{activeSection && !isMobileMenuOpen && (
							<span
								key={activeSection}
								aria-hidden="true"
								className="ms-nav-locale mono max-w-[8.5rem] truncate text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]"
							>
								{NAV_LABELS[activeSection] ?? activeSection}
							</span>
						)}
					<button
						type="button"
						className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2 transition-colors duration-300 md:hidden ${
							isMobileMenuOpen
								? "bg-[var(--accent-soft)] text-[var(--accent)]"
								: "text-[var(--ink)]"
						}`}
						ref={menuToggle}
						onClick={() => setIsMobileMenuOpen((open) => !open)}
						aria-controls="mobile-nav-panel"
						aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
						aria-expanded={isMobileMenuOpen}
					>
						<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="ms-menu-toggle" aria-hidden="true">
							<path d="M4 6h16" />
							<path d="M4 12h16" />
							<path d="M4 18h16" />
						</svg>
					</button>
					</div>
				</div>
			</nav>

			{/* The backdrop and the panel stay in the page, next to the nav,
			    rather than being portalled to <body>: the page shell isolates its
			    own stacking context, so anything portalled out of it paints above
			    the nav whatever z-index the nav carries, and the header would
			    vanish under the backdrop with no way back. Here the three keep
			    their ladder: nav 10001, panel 9999, backdrop 9998. */}
			{mounted && (
				<>
					<div
						onClick={() => {
							setIsMobileMenuOpen(false);
							menuToggle.current?.focus();
						}}
						data-open={isMobileMenuOpen}
						aria-hidden="true"
						className="ms-menu-backdrop fixed inset-0 z-[9998] bg-[var(--ground)]/90 backdrop-blur-md md:hidden"
					/>
					{/* The sheet hangs under the pill and keeps a margin on all four
					    sides, so the header it belongs to is still on screen above it.
					    Its own chrome is fixed at the top and the bottom; the rows take
					    whatever height is left and are centred in it, which on a phone
					    puts them at the reader's thumb rather than under the pill. */}
					<div
						id="mobile-nav-panel"
						ref={menuPanel}
						role="dialog"
						aria-modal="true"
						aria-label="Menu"
						tabIndex={-1}
						data-open={isMobileMenuOpen}
						inert={!isMobileMenuOpen}
						aria-hidden={!isMobileMenuOpen}
						className="ms-menu-panel fixed left-1/2 z-[9999] flex w-[92%] -translate-x-1/2 flex-col overflow-hidden border border-[var(--hairline-2)] bg-[var(--panel)] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)] md:hidden"
					>
						<div className="flex shrink-0 items-center border-b border-[var(--hairline)] px-5 py-3.5">
							<span className="label">Menu</span>
						</div>

						<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
							<div className="ms-menu-rows relative flex flex-col gap-1 px-3 py-3">
								<NavMarker rect={panelMarker.rect} moving={panelMarker.moving} axis="y" motion="none" />
								{NAV_ITEMS.map((item, index) => {
									const current = activeSection === item;
									return (
										<a
											key={item}
											data-index={index}
											ref={(el) => {
												panelItems.current[index] = el;
											}}
											href={hrefFor(item)}
											onClick={(e) => {
												handleNavClick(e, item);
												setIsMobileMenuOpen(false);
												menuToggle.current?.focus({ preventScroll: true });
											}}
											aria-current={current ? "true" : undefined}
											className={`flex min-h-[56px] items-center gap-4 rounded-[14px] px-4 py-3 transition-colors duration-300 ${
												current
													? "text-[var(--accent)]"
													: "text-[var(--ink-2)] hover:text-[var(--ink)]"
											}`}
										>
											<span aria-hidden="true" className="mono text-[12px] tabular-nums tracking-[0.1em] text-[var(--ink-3)]">
												{String(index + 1).padStart(2, "0")}
											</span>
											<span className="text-[17px] font-medium capitalize tracking-[-0.01em]">
												{NAV_LABELS[item] ?? item}
											</span>
										</a>
									);
								})}
							</div>
						</div>

						<div className="shrink-0 border-t border-[var(--hairline)] px-5 pb-4 pt-3.5">
							<a
								href={MAILTO}
								className="mono flex min-h-6 items-center justify-center text-[12px] tracking-[0.02em] text-[var(--ink-3)] transition-colors duration-300 hover:text-[var(--accent)]"
							>
								contact@muhammadsayyid.com
							</a>
							<div className="mt-3 flex items-center justify-center gap-3">
								<SocialLink
									href="https://github.com/M07ammadSayed"
									icon={Github}
									label="Visit GitHub Profile"
									large
								/>
								<SocialLink
									href="https://www.linkedin.com/in/muhammad-sayyid/"
									icon={Linkedin}
									label="Visit LinkedIn Profile"
									large
								/>
							</div>
						</div>
					</div>
				</>
			)}
		</>
	);
}
