"use client";

import { useEffect, useRef, useState } from "react";
import { Github, Download, ArrowDown } from "lucide-react";
import DigitalTitle from "@/components/DigitalTitle";
import Robot3D from "@/components/Robot3D";

/**
 * The hero, as a stage.
 *
 * The figure is not a column beside the copy any more: it stands in the
 * middle of the screen at full height, the section is three screens tall, and
 * the copy moves through three beats over the top of it while the figure
 * stays put. Each beat hands the figure a line, so the thing on screen is
 * always talking about the thing you are reading.
 *
 * The pointer work is the same as the prototype: the eyes lead, the head
 * follows in three dimensions, and the eyes make small movements of their own
 * so the face is never quite still.
 */

const BEATS = 3;

export default function HeroStageLive() {
	const section = useRef<HTMLElement | null>(null);
	const figure = useRef<HTMLDivElement | null>(null);
	const [beat, setBeat] = useState(0);

	/* Pointer: eyes lead, head follows, small saccades in between. */
	useEffect(() => {
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (reduced) return;
		let frame = 0;
		let saccade = 0;

		const onMove = (event: PointerEvent) => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				const node = figure.current;
				if (!node) return;
				const box = node.getBoundingClientRect();
				const cx = box.left + box.width / 2;
				const cy = box.top + box.height * 0.3;
				const x = Math.max(-1, Math.min(1, (event.clientX - cx) / (window.innerWidth * 0.45)));
				const y = Math.max(-1, Math.min(1, (event.clientY - cy) / (window.innerHeight * 0.45)));
				node.style.setProperty("--eye-x", `${(x * 9).toFixed(2)}px`);
				node.style.setProperty("--eye-y", `${(y * 5).toFixed(2)}px`);
				node.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
				node.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
				node.style.setProperty("--shift", `${(x * 5).toFixed(2)}px`);
			});
		};

		const tick = () => {
			const node = figure.current;
			if (node) {
				const x = Math.max(-1, Math.min(1, Number.parseFloat(node.style.getPropertyValue("--eye-x")) / 9 || 0));
				const y = Math.max(-1, Math.min(1, Number.parseFloat(node.style.getPropertyValue("--eye-y")) / 5 || 0));
				node.style.setProperty("--eye-x", `${((x + (Math.random() - 0.5) * 0.22) * 9).toFixed(2)}px`);
				node.style.setProperty("--eye-y", `${((y + (Math.random() - 0.5) * 0.16) * 5).toFixed(2)}px`);
			}
			saccade = window.setTimeout(tick, 1500 + Math.random() * 2200);
		};
		saccade = window.setTimeout(tick, 1800);

		window.addEventListener("pointermove", onMove, { passive: true });
		return () => {
			window.removeEventListener("pointermove", onMove);
			if (frame) cancelAnimationFrame(frame);
			window.clearTimeout(saccade);
		};
	}, []);

	/* Which of the three beats the reader is on. */
	useEffect(() => {
		let frame = 0;
		const onScroll = () => {
			if (frame) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				const node = section.current;
				if (!node) return;
				const top = node.offsetTop;
				const span = node.offsetHeight - window.innerHeight;
				const p = span > 0 ? (window.scrollY - top) / span : 0;
				const clamped = Math.max(0, Math.min(1, p));
				setBeat(Math.min(BEATS - 1, Math.floor(clamped * BEATS)));
				/* The figure steps back as its own copy arrives over it, so the
				   paragraph and the buttons are never read through a face. It dims
				   rather than leaving: on a phone it is the ground the copy sits on.
				   The curve is on the same scroll position the beats use, so the two
				   cannot drift apart, and it runs back to full on the way up. Only
				   the narrow layout needs it - the desktop copy never crosses the
				   figure - so the wide layout keeps the opacity it always had. */
				const figureNode = figure.current;
				if (figureNode) {
					if (window.matchMedia("(max-width: 640px)").matches) {
						const t = Math.max(0, Math.min(1, (clamped - 0.08) / 0.26));
						const eased = t * t * (3 - 2 * t);
						figureNode.style.opacity = (1 - 0.76 * eased).toFixed(3);
					} else {
						figureNode.style.opacity = "";
					}
				}
			});
		};
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, []);

	const lines = [
		"I'm Muhammad Sayyid. This is me, and everything after this is proof.",
		"I test APIs in containerized and cloud-native environments, and I read the code that moves money.",
		"Two findings written up in full. I'm looking for an application security role.",
	];

	return (
		<section
			id="about"
			ref={section}
			aria-label="About Me"
			className="hero-stage relative z-10"
		>
			<div className="hero-stage-pin">
				<div className="hero-figure" ref={figure} aria-hidden="true">
					<div className="hero-figure-camera">
						<Robot3D className="h-full w-full" />
					</div>
				</div>

				{/* The install offer floats over the bottom-left corner of a phone, which
				    is where this copy sits. It already steps aside for the code exhibit
				    and for the walkthrough; the hero copy joins them. */}
				<div className="hero-beats" data-install-avoid="">
					<div className="hero-beat" data-on={beat === 0 ? "true" : "false"}>
						{/* The heading is his name now.
						    It used to be an h1 that only said what the figure secures, so the
						    one phrase a search for him should match sat outside the heading, and
						    the rotating word pulled four different titles into it. The name is
						    the page's subject, so the name is the h1. The line under it is a
						    paragraph that looks exactly as it did, and stays out of the
						    accessibility tree because its middle word changes on its own clock. */}
						<h1 className="mono m-0 text-[12px] font-normal uppercase leading-[1.6] tracking-[0.13em] text-[var(--ink-3)]">
							Muhammad Sayyid · Application Security Engineer
						</h1>
						<p
							aria-hidden="true"
							className="mt-5 text-[clamp(1.75rem,3.4vw,2.9rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--ink)]"
						>
							Securing{" "}
							<br />
							<DigitalTitle />{" "}
							<br />
							Applications
						</p>
					</div>

					<div className="hero-beat" data-on={beat === 1 ? "true" : "false"}>
						<p className="mx-auto max-w-xl text-[15px] leading-[1.7] text-[var(--ink-2)] md:text-base">
							I test APIs in containerized and cloud-native environments. I
							review code and harden Node.js and containerized applications.
							A full-stack background means I read application internals the
							way the developer who wrote them does, from API design to
							deployment security.
						</p>
						<div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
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
					</div>

					<div className="hero-beat" data-on={beat === 2 ? "true" : "false"}>
						<a
							href="#finding"
							aria-label="SEC-02 walkthrough: one request, two customers, walked through beat by beat"
							className="mx-auto flex min-h-6 max-w-xl items-start gap-3 text-left text-[13px] leading-[1.7] text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
						>
							<ArrowDown size={14} aria-hidden="true" className="mt-[3px] shrink-0 text-[var(--accent)]" />
							<span>
								<span className="mono mr-2 text-[12px] uppercase tracking-[0.1em] text-[var(--accent)]">
									SEC-02
								</span>
								One request, two customers, walked through beat by beat.
							</span>
						</a>
						<p className="mono mt-6 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
							Available for application security roles.
						</p>
					</div>
				</div>

				<p className="hero-stage-line" aria-live="polite">
					{lines[beat]}
				</p>
			</div>
		</section>
	);
}
