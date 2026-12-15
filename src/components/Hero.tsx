"use client";
import { Github, Download, ArrowDown } from "lucide-react";
import DigitalTitle from "@/components/DigitalTitle";
import HeroDemo from "@/components/HeroDemo";
import HeroFigure from "@/components/HeroFigure";
import DrawIn from "@/components/DrawIn";
import VisitorReadout from "@/components/VisitorReadout";
import findings from "@/data/findings";

const facts = [
	{ label: "Findings closed", value: `${findings.closed} · ${findings.critical} critical`, note: "DEPI capstone review, severity-rated by me" },
	{ label: "Review surface", value: "Java 21", note: "Spring Boot 3.5, reviewed before merge" },
	{ label: "Container", value: "83% smaller", note: "1 GB to 170 MB, non-root, Trivy in the build" },
];

export default function Hero() {
	return (
		<section
			id="about"
			aria-label="About Me"
			className="relative z-10 px-6 pb-16 pt-24 md:pb-24 md:pt-24"
		>
			<div className="mx-auto max-w-6xl">
				{/* What the page can already see, before it says anything about
				    him. It sits above the grid, not inside it: the figure and the
				    copy keep the exact geometry they had, and nothing covers
				    anything. */}
				<VisitorReadout />

				<div className="relative grid items-start gap-y-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-x-14">
					{/* The character. It is placed, not laid out: absolutely positioned
					    against this grid, so nothing below it moves by a pixel. */}
					<HeroFigure />
					{/* Two columns on a desktop, one on a phone. The wrappers are
					    display:contents below lg, so their children become the grid
					    items and can be ordered: on a phone the exchange comes straight
					    after the heading, inside the first screen, and the copy follows
					    it. At lg the wrappers are plain blocks again and the two columns
					    are exactly what they were. */}
					<div className="contents lg:block lg:min-w-0">
						<DrawIn now className="relative order-1 min-w-0">
							{/* The heading is his name now.
							    It used to be an h1 that only said what the figure secures, so the
							    one phrase a search for him should match sat outside the heading, and
							    the rotating word pulled four different titles into it. The name is
							    the page's subject, so the name is the h1. The line under it is a
							    paragraph that looks exactly as it did, and stays out of the
							    accessibility tree because its middle word changes on its own clock. */}
							<h1 className="mono m-0 text-[11px] font-normal uppercase leading-[1.6] tracking-[0.2em] text-[var(--ink-3)]">
								Muhammad Sayyid · Application Security Engineer
							</h1>
							<p
								aria-hidden="true"
								className="mt-5 text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.03em] text-[var(--ink)]"
							>
								Securing{" "}
								<br />
								<DigitalTitle />{" "}
								<br />
								Applications
							</p>

							{/* A phone's screen has no room for a caption beside the
							    figure, so the line he is speaking is printed here,
							    in the row the grid already leaves between the
							    heading and the exchange card. HeroFigure writes
							    the words into it; it takes no height of its own,
							    so nothing below it moves. */}
							<p
								id="ms-hero-line"
								className="ms-hero-line"
								aria-hidden="true"
							/>
						</DrawIn>

						<DrawIn now delay={160} className="order-3 min-w-0 lg:mt-6">
							<p className="max-w-xl text-[15px] leading-[1.7] text-[var(--ink-2)] md:text-base">
								I test APIs in containerized and cloud-native environments.
								I review code and harden Node.js and containerized
								applications. A
								full-stack background means I read application internals
								the way the developer who wrote them does, from API design
								to deployment security.
							</p>

							<div className="mt-8 flex flex-col gap-3 sm:flex-row">
								<a
									href="/Muhammad_Sayyid_Resume.pdf?v=3"
									download="Muhammad_Sayyid_Resume.pdf"
									target="_blank"
									rel="me noopener noreferrer"
									aria-label="Download CV (PDF)"
									className="inline-flex items-center justify-center gap-2 bg-[var(--accent)] px-6 py-3 text-[13px] font-semibold text-[#0a0b0d] transition-opacity hover:opacity-90"
								>
									<Download size={15} aria-hidden="true" /> Download CV
								</a>
								<a
									href="https://github.com/M07ammadSayed"
									target="_blank"
									rel="me noopener noreferrer"
									aria-label="GitHub profile"
									className="inline-flex items-center justify-center gap-2 border border-[var(--hairline-2)] px-6 py-3 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-3)]"
								>
									<Github size={15} aria-hidden="true" /> View GitHub
								</a>
						</div>

						{/* One line, and the whole reason the section below is reachable:
						    a reviewer skimming the first screen has somewhere to go
						    that is the work, not a summary of it. */}
						<a
							href="#finding"
							aria-label="SEC-02 walkthrough: one request, two customers, walked through beat by beat"
							className="hero-route group mt-8 flex max-w-xl items-start gap-3 border-t border-[var(--hairline)] pt-4 text-[13px] leading-[1.65] text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
						>
							<ArrowDown
								size={14}
								aria-hidden="true"
								className="hero-route-arrow mt-[3px] shrink-0 text-[var(--accent)]"
							/>
							<span className="min-w-0">
								<span className="mono mr-2 text-[11px] uppercase tracking-[0.15em] text-[var(--accent)]">
									SEC-02
								</span>
								One request, two customers, walked through beat by
								beat.
							</span>
						</a>

						<p className="mono mt-6 text-[11px] text-[var(--ink-3)]">
							Available for application security roles.
						</p>
					</DrawIn>
					</div>

					<div className="contents lg:block lg:min-w-0">
						<DrawIn now delay={120} className="order-2 min-w-0">
							<HeroDemo />
						</DrawIn>
					</div>
				</div>

				<DrawIn now delay={120}>
					<dl className="m-0 mt-14 grid gap-6 border-t border-[var(--hairline)] pt-6 sm:grid-cols-3 sm:gap-8">
						{facts.map((fact) => (
							<div key={fact.label}>
								<dt className="label">{fact.label}</dt>
								<dd className="mono m-0 mt-2 text-[19px] text-[var(--ink)]">
									{fact.value}
								</dd>
								<p className="mt-1 text-[12px] leading-[1.6] text-[var(--ink-3)]">
									{fact.note}
								</p>
							</div>
						))}
					</dl>
				</DrawIn>
			</div>
		</section>
	);
}
