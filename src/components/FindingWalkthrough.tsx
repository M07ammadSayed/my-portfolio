"use client";

import { Fragment, useEffect, useRef } from "react";
import TypedCode from "@/components/TypedCode";
import { exhibit } from "@/data/exhibit";
import { beats, demo, trace, fixSnippet } from "@/data/finding";
import findings from "@/data/findings";

const COUNT = beats.length;
const PAD = (n: number) => String(n).padStart(2, "0");

/**
 * Where the console stops when the section scrolls under it. Below the fixed
 * nav (which ends around 92px) with room to breathe, and high enough that the
 * console and the beat beside it share a band on a 800px-tall screen.
 */
const PIN_TOP_RATIO = 0.18;

/**
 * The reading line: where a beat counts as the one being read. A beat takes
 * over when its own text reaches this line, so the console changes on the
 * frame the new headline arrives and never a beat behind the words on screen.
 */
const READING_LINE = 0.3;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* ------------------------------------------------------------------
   One frame, reused by every beat. The chrome never changes between
   beats, so the console reads as one object advancing rather than six
   cards appearing.
   ------------------------------------------------------------------ */
function Frame({
	step,
	caption,
	chip,
	note,
	children,
}: {
	step: number;
	caption: string;
	chip?: string;
	note?: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex h-full flex-col border border-[var(--hairline)] bg-[var(--panel)]">
			<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[var(--hairline)] px-4 py-2.5 md:px-5">
				<span className="mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--ink-3)]">
					{caption}
				</span>
				<span className="mono ml-auto flex items-center gap-2.5 text-[10px] uppercase tracking-[0.14em]">
					{chip ? (
						<span className="border border-[var(--hairline-2)] px-2 py-0.5 text-[var(--ink-2)]">
							{chip}
						</span>
					) : null}
					<span className="text-[var(--ink-3)]">
						{PAD(step)} / {PAD(COUNT)}
					</span>
				</span>
			</div>
			<div className="flex-1 px-4 py-4 md:px-5 md:py-5">{children}</div>
			{note ? (
				<div className="border-t border-[var(--hairline)] px-4 py-2.5 md:px-5">
					<p className="mono text-[10.5px] leading-[1.65] text-[var(--ink-3)]">
						{note}
					</p>
				</div>
			) : null}
		</div>
	);
}

/* --- 01: the request ------------------------------------------------ */
function RequestPanel({ step }: { step: number }) {
	return (
		<Frame
			step={step}
			caption="http request"
			chip="authenticated"
			note="Account numbers and balances in this walkthrough are synthetic."
		>
			<div className="mono text-[11.5px] leading-[1.95]">
				<div className="flex flex-wrap items-baseline gap-x-2">
					<span className="text-[var(--accent)]">POST</span>
					<span className="text-[var(--ink)]">
						/api/v1/transactions/withdraw
					</span>
				</div>
				<div className="text-[var(--ink-3)]">
					Authorization: Basic ···· {demo.caller}
				</div>
				<div className="text-[var(--ink-3)]">
					Content-Type: {demo.contentType}
				</div>
			</div>

			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<div className="mono text-[11.5px] leading-[1.9]">
					<div className="text-[var(--ink-3)]">{"{"}</div>
					<div className="-mx-2 flex flex-wrap items-baseline gap-x-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5">
						<span className="text-[var(--ink)]">
							&quot;accountNumber&quot;: &quot;{demo.requestedAccount}&quot;
						</span>
						<span className="ml-auto text-[10px] uppercase tracking-[0.14em] text-[var(--accent)]">
							customer B
						</span>
					</div>
					<div className="text-[var(--ink-2)]">
						&quot;amountEgp&quot;: {demo.amount}
					</div>
					<div className="text-[var(--ink-3)]">{"}"}</div>
				</div>
			</div>

			<p className="mt-4 text-[12px] leading-[1.65] text-[var(--ink-3)]">
				The caller&apos;s own account is {demo.callerAccount}. The number in
				the body is not.
			</p>
		</Frame>
	);
}

/* --- 02: the gap ---------------------------------------------------- */
function TracePanel({ step }: { step: number }) {
	return (
		<Frame
			step={step}
			caption="handler trace"
			chip="no ownership check"
			note="Reconstruction of the defect from the review notes, not the application's source."
		>
			<div className="mono text-[11px]">
				{trace.map((row) => {
					const missing = row.state === "missing";
					return (
						<div
							key={row.step}
							className={
								"flex items-baseline gap-3 border-b border-[var(--hairline)] py-2 last:border-b-0 " +
								(missing
									? "-mx-2 border-l-2 border-dashed border-[var(--accent)] bg-[var(--accent-soft)] px-2"
									: "")
							}
						>
							<span
								className={
									missing ? "text-[var(--accent)]" : "text-[var(--ink-2)]"
								}
							>
								{row.step}
							</span>
							<span
								className={
									"ml-auto " +
									(missing ? "text-[var(--accent)]" : "text-[var(--ink)]")
								}
							>
								{row.detail}
							</span>
							<span
								aria-hidden="true"
								className={
									"w-3 shrink-0 text-right " +
									(missing ? "text-[var(--accent)]" : "text-[var(--ink-3)]")
								}
							>
								{missing ? "✕" : "✓"}
							</span>
						</div>
					);
				})}
			</div>
			<p className="mt-4 text-[12px] leading-[1.65] text-[var(--ink-3)]">
				Step 3 is the whole finding: the account was loaded for a caller who
				does not own it, and nothing asked the question.
			</p>
		</Frame>
	);
}

/* --- 03: the response ----------------------------------------------- */
function ResponsePanel({ step }: { step: number }) {
	return (
		<Frame
			step={step}
			caption="http response"
			chip="customer B"
			note="Synthetic values. The shape of the response is from the review."
		>
			<div className="mono text-[11.5px] leading-[1.9]">
				<div className="text-[var(--accent)]">HTTP/1.1 200 OK</div>
				<div className="mt-1 text-[var(--ink-3)]">{"{"}</div>
				<div className="text-[var(--ink)]">
					&nbsp;&nbsp;&quot;accountNumber&quot;: &quot;{demo.requestedAccount}&quot;,
				</div>
				<div className="text-[var(--ink)]">
					&nbsp;&nbsp;&quot;balanceEgp&quot;: {demo.balance},
				</div>
				<div className="text-[var(--ink)]">
					&nbsp;&nbsp;&quot;status&quot;: &quot;COMPLETED&quot;
				</div>
				<div className="text-[var(--ink-3)]">{"}"}</div>
			</div>
			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<p className="mono text-[11px] leading-[1.7] text-[var(--ink-3)]">
					customer A asked. customer B&apos;s balance came back.
				</p>
			</div>
		</Frame>
	);
}

/* --- 04: the fix ---------------------------------------------------- */
function FixPanel({ step }: { step: number }) {
	return (
		<Frame
			step={step}
			caption="after the fix"
			chip="scoped lookup"
			note="The shape of the fix, from the review. Not the application's source."
		>
			{/* The statement that closes the finding writes itself as the beat
			    arrives, so the reader watches it happen instead of reading a
			    picture of it. The text is in the markup either way. */}
			<TypedCode lines={fixSnippet} accentLines={3} />
			<p className="mt-4 text-[12px] leading-[1.65] text-[var(--ink-3)]">
				The owner is part of the lookup. A number from another customer
				returns nothing, because there is nothing of theirs to return.
			</p>
		</Frame>
	);
}

/* --- 05: the status code -------------------------------------------- */
function StatusPanel({ step }: { step: number }) {
	const rows = [
		{ label: "account exists, belongs to customer B", value: demo.requestedAccount },
		{ label: "account does not exist", value: demo.unknownAccount },
	];
	return (
		<Frame
			step={step}
			caption="the same answer twice"
			chip="404 · not 403"
			note="403 would have answered a different question: does this account exist."
		>
			<div className="space-y-3.5">
				{rows.map((row) => (
					<div key={row.value}>
						<div className="mono text-[11px] text-[var(--ink-3)]">{row.label}</div>
						<div className="mt-1 flex flex-wrap items-baseline gap-x-2">
							<span className="mono text-[11.5px] text-[var(--ink)]">
								{row.value}
							</span>
							<span aria-hidden="true" className="text-[var(--ink-3)]">
								→
							</span>
							<span className="mono text-[11.5px] text-[var(--accent)]">
								404 {demo.error}
							</span>
						</div>
					</div>
				))}
			</div>
			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<p className="text-[12px] leading-[1.65] text-[var(--ink-3)]">
					Same status, same body, both times. The response cannot tell the two
					apart, so it cannot be used to enumerate accounts.
				</p>
			</div>
		</Frame>
	);
}

/* --- 06: the proof -------------------------------------------------- */
function ProofPanel({ step }: { step: number }) {
	const asserts = [
		"404, not 403, on a cross-customer withdrawal",
		`error ${demo.error}`,
		`the victim's balance did not move (${demo.balance})`,
	];
	return (
		<Frame
			step={step}
			caption="regression"
			chip={`${exhibit.finding.id} · ${exhibit.finding.severity}`}
			note={`${exhibit.file} · line ${exhibit.mark}. The hero shows that line; this is what it asserts.`}
		>
			<div className="mono text-[11.5px] leading-[1.95]">
				<div className="text-[var(--ink-3)]">{exhibit.finding.name}</div>
				{asserts.map((line) => (
					<div key={line} className="flex items-baseline gap-2.5">
						<span className="text-[var(--accent)]">assert</span>
						<span className="text-[var(--ink)]">{line}</span>
					</div>
				))}
			</div>
			<p className="mt-4 text-[12px] leading-[1.65] text-[var(--ink-3)]">
				The suite runs on every merge. If the check disappears, the build
				fails on the line the hero marks.
			</p>
		</Frame>
	);
}

const PANELS = [
	RequestPanel,
	TracePanel,
	ResponsePanel,
	FixPanel,
	StatusPanel,
	ProofPanel,
];

/**
 * SEC-02, walked through. Scroll is the only input.
 *
 * The component writes three numbers as it scrolls: --p, how far the section
 * has travelled; --q, how far one beat has travelled past the reading line;
 * and --pin, how far the console has been pushed down to stay in view. Every
 * moving thing below is a function of those, so nothing runs on a timer and
 * nothing moves at a speed of its own. The DOM is written directly rather than
 * through React state: a scroll frame must not wait for a render.
 *
 * Wide screen: the console holds position and the beats cross-fade beside it.
 * Narrow screen, or a visitor who asked for less motion: the same DOM becomes
 * one column, each beat then its console, all of it visible at once.
 */
export default function FindingWalkthrough() {
	const sectionRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		const section = sectionRef.current;
		if (!section) return;

		const texts = Array.from(
			section.querySelectorAll<HTMLElement>("[data-beat-text]"),
		);
		const bodies = Array.from(
			section.querySelectorAll<HTMLElement>("[data-beat-content]"),
		);
		const panels = Array.from(
			section.querySelectorAll<HTMLElement>("[data-beat-panel]"),
		);
		const pinQuery = window.matchMedia(
			"(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
		);

		let frame = 0;

		const measure = () => {
			frame = 0;

			// Read everything first, then write. The writes below are custom
			// properties and attributes, so they never invalidate the reads.
			const line = window.innerHeight * READING_LINE;
			const box = section.getBoundingClientRect();
			const rects = texts.map((el) => el.getBoundingClientRect());
			const contentTops = bodies.map(
				(el) => el.getBoundingClientRect().top,
			);

			// One number drives everything: s, the reader's position in beats.
			// A whole number is a beat sitting on the reading line; x.5 is the
			// hand-off between two beats. The console shows round(s), and each
			// beat's opacity is a function of |s - i|, so the beat that is more
			// than half visible is always the beat the console shows, and two
			// neighbouring alphas sum to one: no lag, no empty column.
			let below = 0;
			for (let i = 0; i < COUNT; i += 1) {
				if (contentTops[i] <= line) below = i;
			}
			const gap =
				below < COUNT - 1
					? contentTops[below + 1] - contentTops[below]
					: contentTops[below] - contentTops[Math.max(below - 1, 0)] ||
						rects[below].height;
			const raw =
				below + clamp01((line - contentTops[below]) / Math.max(gap, 1));
			const s = Math.max(0, Math.min(COUNT - 1, raw));
			const current = Math.min(COUNT - 1, Math.round(s));

			const alphas = beats.map((_, i) => {
				const u = Math.min(Math.abs(s - i), 1);
				const under = Math.pow(u, 1.8);
				const over = Math.pow(1 - u, 1.8);
				return {
					q: Math.max(-1, Math.min(1, s - i)),
					alpha: u >= 1 ? 0 : over / (under + over),
				};
			});

			const pin = pinQuery.matches
				? (() => {
						const top = Math.round(window.innerHeight * PIN_TOP_RATIO);
						const areaTop = rects[0].top;
						const areaBottom = rects[COUNT - 1].bottom;
						const height = panels[current].offsetHeight;
						const held = Math.min(
							Math.max(top, areaTop),
							areaBottom - height,
						);
						return Math.max(0, held - areaTop);
					})()
				: 0;

			section.style.setProperty(
				"--p",
				clamp01((line - box.top) / Math.max(box.height, 1)).toFixed(4),
			);
			section.style.setProperty("--pin", pin.toFixed(1) + "px");

			texts.forEach((el, i) => {
				el.style.setProperty("--a", alphas[i].alpha.toFixed(3));
				el.style.setProperty("--q", alphas[i].q.toFixed(4));
				panels[i].style.setProperty("--q", alphas[i].q.toFixed(4));
				panels[i].dataset.active = i === current ? "true" : "false";
			});
		};

		const request = () => {
			if (!frame) frame = window.requestAnimationFrame(measure);
		};

		section.dataset.live = "true";
		measure();

		// The arrival cue. One shot, the first time the section's own header
		// reaches the upper part of the screen: the reader who came down from
		// the hero line lands on a section that assembles itself once and then
		// holds still. Nothing is retriggered by scrolling back over it.
		const arrival = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					arrival.disconnect();
					section.dataset.arrived = "true";
					return;
				}
			},
			{ rootMargin: "0px 0px -60% 0px" },
		);
		arrival.observe(section);

		window.addEventListener("scroll", request, { passive: true });
		window.addEventListener("resize", request);
		// The sections above arrive with their own chunks and the fonts settle
		// after first paint; measure again once the page has stopped moving.
		const late = window.setTimeout(request, 900);

		return () => {
			if (frame) window.cancelAnimationFrame(frame);
			window.clearTimeout(late);
			arrival.disconnect();
			window.removeEventListener("scroll", request);
			window.removeEventListener("resize", request);
		};
	}, []);

	return (
		<section
			ref={sectionRef}
			id="finding"
			aria-labelledby="finding-title"
			data-live="false"
			data-arrived="false"
			className="walk relative z-10 mx-auto max-w-6xl px-6 py-20 md:py-28"
		>
			<div className="walk-head max-w-3xl">
				<p className="label">{exhibit.finding.id} · walkthrough</p>
				<h2
					id="finding-title"
					className="mt-3 text-[clamp(1.55rem,3.1vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]"
				>
					One request, two customers.
				</h2>
				<p className="mt-5 max-w-2xl text-[15px] leading-[1.75] text-[var(--ink-2)]">
					The withdraw endpoint authenticated the caller, then acted on the
					account number in the body. This is the request, the check that was
					missing, and the answer after the fix.
				</p>
				<p className="mono mt-4 text-[11px] leading-[1.7] text-[var(--ink-3)]">
					Reconstructed from my review notes. Account numbers and balances are
					synthetic. The regression test at the end is verbatim from the
					repository.
				</p>
			</div>

			<div className="mt-10 flex items-center gap-4 md:mt-12">
				<div className="walk-rail relative h-px flex-1 bg-[var(--hairline)]">
					<div className="walk-rail-fill absolute inset-0 origin-left bg-[var(--accent)]" />
					{beats.map((beat, i) => (
						<span
							key={beat.id}
							aria-hidden="true"
							className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-[var(--hairline-2)]"
							style={{ left: ((i + 1) / COUNT) * 100 + "%" }}
						/>
					))}
				</div>
			</div>

			<div className="walk-grid mt-8 md:mt-2">
				{beats.map((beat, i) => {
					const Panel = PANELS[i];
					return (
						<Fragment key={beat.id}>
							<div
								data-beat-text=""
								style={{ gridRow: i + 1, gridColumn: 1 }}
								className="walk-text"
							>
								<div data-beat-content="" className="walk-content">
								<p className="label">{beat.label}</p>
								<h3 className="mt-3 text-[clamp(1.15rem,1.9vw,1.5rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--ink)]">
									{beat.title}
								</h3>
								<p className="mt-4 max-w-[46ch] text-[14.5px] leading-[1.75] text-[var(--ink-2)]">
									{beat.body}
								</p>
								<p className="mono mt-4 text-[11px] leading-[1.7] text-[var(--accent)]">
									<span aria-hidden="true">↳ </span>
									{beat.notice}
								</p>
								</div>
							</div>

							<figure
								data-beat-panel=""
								data-active={i === 0 ? "true" : "false"}
								style={{
									gridRow: `1 / span ${COUNT}`,
									gridColumn: 2,
								}}
								className="walk-panel m-0"
							>
								<div className="walk-fade h-full">
									<div className="walk-settle h-full">
										<div className="walk-drift h-full">
											<Panel step={i + 1} />
										</div>
									</div>
								</div>
							</figure>
						</Fragment>
					);
				})}
			</div>

			<div className="mt-14 border-t border-[var(--hairline)] pt-5 md:mt-6">
				<p className="max-w-3xl text-[12px] leading-[1.7] text-[var(--ink-3)]">
					{exhibit.finding.scope}. This is one of {findings.closed} findings
					closed against the assessment, {findings.critical} of them rated
					critical. I reviewed the code before merge and rated the severities.
					The application is not mine; the review and the test are the part I
					did.
				</p>
			</div>
		</section>
	);
}
