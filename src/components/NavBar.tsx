"use client";
import { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Github, Linkedin } from "lucide-react";
import { createPortal } from "react-dom";
import SocialLink from "./SocialLink";

const NAV_ITEMS = [
	"about",
	"skills",
	"experience",
	"finding",
	"projects",
	"contact",
] as const;

// Where a nav jump parks a section's top, and the reading line the active
// item is measured against. The line has to sit below the jump offset, or a
// jump would leave the previous item marked as current.
const NAV_OFFSET = 100;
const READING_LINE = NAV_OFFSET + 24;

export default function NavBar() {
	const [mounted, setMounted] = useState(false);
	const [activeSection, setActiveSection] = useState("about");
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [isScrolled, setIsScrolled] = useState(false);
	const menuToggle = useRef<HTMLButtonElement>(null);
	const menuPanel = useRef<HTMLDivElement>(null);

	// The nav is shared by every page. On any page but the homepage the
	// sections it names are not here, so the link has to carry the reader back
	// to the homepage and then to the section: a link that goes nowhere is
	// worse than no link at all.
	const pathname = usePathname();
	const onHome = pathname === "/";
	const hrefFor = (id: string) => (onHome ? `#${id}` : `/#${id}`);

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
			>
				<div
					className={`flex items-center justify-between rounded-full border px-4 py-2.5 transition-colors duration-300 md:gap-6 ${
						isScrolled
							? "border-[var(--hairline-2)] bg-[var(--ground)]/80 backdrop-blur-xl"
							: "border-[var(--hairline)] bg-[var(--ground)]/45 backdrop-blur-md"
					}`}
				>
					<Link
						href="/"
						className="mono inline-flex items-center px-1 text-sm font-semibold tracking-tight text-[var(--accent)] transition-colors duration-200 hover:text-[var(--ink)] md:whitespace-nowrap"
						aria-label="Muhammad Sayyid, home"
					>
						&lt;0xMS /&gt;
					</Link>

					<div className="hidden md:flex gap-0.5">
						{NAV_ITEMS.map((item) => (
							<a
								key={item}
								href={hrefFor(item)}
								onClick={(e) => handleNavClick(e, item)}
								aria-current={activeSection === item ? "true" : undefined}
								className={`relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-200 ${
									activeSection === item
										? "text-[var(--ink)]"
										: "text-[var(--ink-3)] hover:text-[var(--ink-2)]"
								}`}
							>
								{activeSection === item && (
									<span className="absolute inset-0 rounded-full border border-[var(--hairline-2)] bg-white/[0.05]" />
								)}
								<span className="relative z-10 capitalize">{item}</span>
							</a>
						))}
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

					<button
						type="button"
						className="flex min-h-[44px] min-w-[44px] items-center justify-center p-2 text-[var(--ink)] md:hidden"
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
			</nav>

			{mounted &&
				typeof document !== "undefined" &&
				createPortal(
					<>
						<div
							onClick={() => {
								setIsMobileMenuOpen(false);
								menuToggle.current?.focus();
							}}
							data-open={isMobileMenuOpen}
							aria-hidden="true"
							className="ms-menu-backdrop fixed inset-0 z-[9998] bg-[var(--ground)]/85 backdrop-blur-sm md:hidden"
						/>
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
							className="ms-menu-panel fixed top-[calc(6rem_+_env(safe-area-inset-top))] left-1/2 z-[9999] flex max-h-[calc(100dvh_-_7rem_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom))] w-[90%] -translate-x-1/2 flex-col gap-0.5 overflow-y-auto overscroll-contain border border-[var(--hairline-2)] bg-[var(--panel)] p-3 md:hidden">
							{NAV_ITEMS.map((item, index) => (
								<a
									key={item}
									data-index={index}
									href={hrefFor(item)}
									onClick={(e) => {
										handleNavClick(e, item);
										setIsMobileMenuOpen(false);
										menuToggle.current?.focus({ preventScroll: true });
									}}
									className={`flex min-h-[44px] items-center justify-center p-3.5 text-center text-sm font-medium capitalize transition-colors duration-200 ${
										activeSection === item
											? "text-[var(--accent)]"
											: "text-[var(--ink-2)] hover:text-[var(--ink)]"
									}`}
								>
									{item}
								</a>
							))}
							<div className="mt-2 flex justify-center gap-6 border-t border-[var(--hairline)] pt-3 pb-2">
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
						</div>
					</>,
					document.body,
				)}
		</>
	);
}
