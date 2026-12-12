"use client";
import { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Github, Linkedin, Menu, X } from "lucide-react";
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

	useEffect(() => {
		document.body.style.overflow = isMobileMenuOpen ? "hidden" : "unset";
		return () => {
			document.body.style.overflow = "unset";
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
			setTimeout(() => {
				const element = document.getElementById(id);
				if (element) {
					const offset =
						element.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
					window.scrollTo({ top: offset, behavior: "smooth" });
				}
			}, 100);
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
				className="fixed top-[calc(1.25rem_+_env(safe-area-inset-top))] left-1/2 -translate-x-1/2 w-[92%] md:w-auto z-[10001]"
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
						onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
						aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
						aria-expanded={isMobileMenuOpen}
					>
						{isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
					</button>
				</div>
			</nav>

			{mounted &&
				typeof document !== "undefined" &&
				createPortal(
					isMobileMenuOpen ? (
						<>
							<div
								onClick={() => setIsMobileMenuOpen(false)}
								className="fixed inset-0 z-[9998] bg-[var(--ground)]/85 backdrop-blur-sm md:hidden"
							/>
							<div className="fixed top-[calc(6rem_+_env(safe-area-inset-top))] left-1/2 z-[9999] flex max-h-[calc(100dvh_-_7rem_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom))] w-[90%] -translate-x-1/2 flex-col gap-0.5 overflow-y-auto overscroll-contain border border-[var(--hairline-2)] bg-[var(--panel)] p-3 md:hidden">
								{NAV_ITEMS.map((item) => (
									<a
										key={item}
										href={hrefFor(item)}
										onClick={(e) => {
											handleNavClick(e, item);
											setIsMobileMenuOpen(false);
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
						</>
					) : null,
					document.body,
				)}
		</>
	);
}
