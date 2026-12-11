"use client";
import { useState, useEffect, useCallback } from "react";
import { Github, Linkedin, Menu, X } from "lucide-react";
import { createPortal } from "react-dom";
import SocialLink from "./SocialLink";

const NAV_ITEMS = ["about", "skills", "experience", "projects", "contact"] as const;

export default function NavBar() {
	const [mounted, setMounted] = useState(false);
	const [activeSection, setActiveSection] = useState("about");
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [isScrolled, setIsScrolled] = useState(false);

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
			e.preventDefault();
			setIsMobileMenuOpen(false);
			setTimeout(() => {
				const element = document.getElementById(id);
				if (element) {
					const offset =
						element.getBoundingClientRect().top + window.scrollY - 100;
					window.scrollTo({ top: offset, behavior: "smooth" });
				}
			}, 100);
		},
		[],
	);

	useEffect(() => {
		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
						setActiveSection(entry.target.id);
					}
				});
			},
			{ threshold: [0.2, 0.5], rootMargin: "-15% 0px -50% 0px" },
		);
		const refreshObserver = () => {
			document.querySelectorAll("section[id]").forEach((s) => observer.observe(s));
		};
		refreshObserver();
		const timeoutId = setTimeout(refreshObserver, 1500);
		return () => {
			observer.disconnect();
			clearTimeout(timeoutId);
		};
	}, []);

	return (
		<>
			<nav
				className="fixed top-5 left-1/2 -translate-x-1/2 w-[92%] md:w-auto z-[10001]"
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
					<button
						type="button"
						className="mono px-1 text-sm font-semibold tracking-tight text-[var(--accent)] transition-colors duration-200 hover:text-[var(--ink)] md:whitespace-nowrap"
						onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
						aria-label="Scroll to top"
					>
						&lt;0xMS /&gt;
					</button>

					<div className="hidden md:flex gap-0.5">
						{NAV_ITEMS.map((item) => (
							<a
								key={item}
								href={`#${item}`}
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
							<div className="fixed top-20 left-1/2 z-[9999] flex w-[90%] -translate-x-1/2 flex-col gap-0.5 border border-[var(--hairline-2)] bg-[var(--panel)] p-3 md:hidden">
								{NAV_ITEMS.map((item) => (
									<a
										key={item}
										href={`#${item}`}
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
