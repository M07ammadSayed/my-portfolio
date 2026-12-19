"use client";

import { Fragment, useEffect, useRef } from "react";
import Link from "next/link";
import BeatRun, { type BeatStep } from "@/components/BeatRun";
import { isDocked } from "@/components/beatArrival";
import TypedCode from "@/components/TypedCode";
import { BEAT_ORDER, type Finding } from "@/data/walkthroughs/types";
import counts from "@/data/findings";

const COUNT = BEAT_ORDER.length;
const PAD = (n: number) => String(n).padStart(2, "0");

/**
 * Where the console stops when the section scrolls under it. Below the fixed
 * nav (which ends around 92px) with room to breathe, and high enough that the
 * console and the beat beside it share a band on a 800px-tall screen.
 */
const PIN_TOP_RATIO = 0.18;

/**
 * The axis a wide console is held on: the share of the viewport its centre
 * sits at. A beat's text is centred in its own row, and at the moment the
 * beat is the one being read its text runs roughly from the reading line to
 * the middle of the screen, so the console's centre goes just under the
 * middle. Each console is placed by its own height around this line, so the
 * six of them sit the same way against their text without sharing a height.
 */
const PIN_CENTRE_RATIO = 0.43;

/**
 * The reading line: where a beat counts as the one being read. A beat takes
 * over when its own text reaches this line, so the console changes on the
 * frame the new headline arrives and never a beat behind the words on screen.
 */
const READING_LINE = 0.3;

/**
 * Where a docked console is held on a narrow screen: the top of the screen,
 * with the nav's 96px kept clear inside it, so nothing scrolling past shows
 * through above the console. The stylesheet reserves the same 516px.
 */
const DOCK_TOP = 0;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* ------------------------------------------------------------------
   One frame, reused by every beat. The chrome never changes between
   beats, so the console reads as one object advancing rather than six
   cards appearing.
   ------------------------------------------------------------------ */
export function Frame({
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
				<span className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
					{caption}
				</span>
				<span className="mono ml-auto flex items-center gap-2.5 text-[12px] uppercase tracking-[0.1em]">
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
					<p className="mono break-words text-[12px] leading-[1.7] text-[var(--ink-3)]">
						{note}
					</p>
				</div>
			) : null}
		</div>
	);
}

/* --- 01: the request ------------------------------------------------ */
function RequestPanel({ step, f }: PanelProps) {
	return (
		<Frame
			step={step}
			caption="http request"
			chip="authenticated"
			note="Account numbers and balances in this walkthrough are synthetic."
		>
			<div className="mono text-[12px] leading-[1.7]">
				<div className="flex flex-wrap items-baseline gap-x-2">
					<span className="text-[var(--accent)]">POST</span>
					<span className="text-[var(--ink)]">
						/api/v1/transactions/withdraw
					</span>
				</div>
				<div className="text-[var(--ink-3)]">
					Authorization: Basic ···· {f.demo.caller}
				</div>
				<div className="text-[var(--ink-3)]">
					Content-Type: {f.demo.contentType}
				</div>
			</div>

			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<div className="mono text-[12px] leading-[1.7]">
					<div className="text-[var(--ink-3)]">{"{"}</div>
					<div className="-mx-2 flex flex-wrap items-baseline gap-x-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5">
						<span data-packet="request" className="text-[var(--ink)]">
							&quot;accountNumber&quot;: &quot;{f.demo.requestedAccount}&quot;
						</span>
						<span className="ml-auto text-[12px] uppercase tracking-[0.1em] text-[var(--accent)]">
							customer B
						</span>
					</div>
					<div className="text-[var(--ink-2)]">
						&quot;amountEgp&quot;: {f.demo.amount}
					</div>
					<div className="text-[var(--ink-3)]">{"}"}</div>
				</div>
			</div>

			<p className="mt-4 text-[12px] leading-[1.7] text-[var(--ink-3)]">
				The caller&apos;s own account is {f.demo.callerAccount}. The number in
				the body is not.
			</p>
		</Frame>
	);
}

/* --- 02: the gap ---------------------------------------------------- */
/**
 * When each step of the trace resolves. The step that should have compared
 * owner to caller is reached and then holds dark through the rest of the run:
 * the handler went on and loaded the account, which is the finding. Only when
 * the trace is over does that row resolve to its verdict.
 */
const TRACE_RUN: BeatStep[] = [
	{ seq: "trace-0", at: 0, state: "run" },
	{ seq: "trace-0", at: 230, state: "done" },
	{ seq: "trace-1", at: 290, state: "run" },
	{ seq: "trace-1", at: 520, state: "done" },
	{ seq: "trace-2", at: 580, state: "run" },
	{ seq: "trace-2", at: 810, state: "done" },
	{ seq: "trace-3", at: 870, state: "gap" },
	{ seq: "trace-4", at: 970, state: "run" },
	{ seq: "trace-4", at: 1200, state: "done" },
	{ seq: "trace-3", at: 1700, state: "missed" },
];

function TracePanel({ step, f }: PanelProps) {
	return (
		<Frame
			step={step}
			caption="handler trace"
			chip="no ownership check"
			note="Reconstruction of the defect from the review notes, not the application's source."
		>
			{/* The trace runs when the beat arrives: each step lights as it is
			    reached, and the step that never ran never lights. The wording of
			    every step is the review's, unchanged. */}
			<BeatRun plan={TRACE_RUN} className="mono text-[12px]">
				{f.trace.map((row, i) => {
					const missing = row.state === "missing";
					return (
						<div
							key={row.step}
							data-seq={`trace-${i}`}
							data-state={missing ? "missed" : "done"}
							className={
								"walk-trace-row flex items-baseline gap-3 border-b border-[var(--hairline)] py-2 last:border-b-0 " +
								(missing
									? "walk-trace-miss -mx-2 border-l-2 border-dashed px-2"
									: "")
							}
						>
							<span className="walk-trace-step">{row.step}</span>
							<span className="walk-trace-detail ml-auto">{row.detail}</span>
							<span
								aria-hidden="true"
								className="walk-seq-mark w-3 shrink-0 text-right"
							>
								{missing ? "✕" : "✓"}
							</span>
						</div>
					);
				})}
			</BeatRun>
			<p className="mt-4 text-[12px] leading-[1.7] text-[var(--ink-3)]">
				The row that never ran is the whole finding: the account was loaded
				for a caller who does not own it, and nothing asked the question.
			</p>
		</Frame>
	);
}

/* --- 03: the response ----------------------------------------------- */
/**
 * The payload as it came back: the envelope, then the body field by field,
 * with the balance landing in the field the server wrote it into. The line
 * that reads the response for the reader lands last, once the body is closed.
 */
const RESPONSE_RUN: BeatStep[] = [
	{ seq: "status", at: 0, state: "on" },
	{ seq: "open", at: 150, state: "on" },
	{ seq: "account", at: 300, state: "on" },
	{ seq: "amount", at: 430, state: "on" },
	{ seq: "balance-line", at: 560, state: "on" },
	{ seq: "balance-value", at: 730, state: "landed" },
	{ seq: "currency-field", at: 860, state: "on" },
	{ seq: "close", at: 950, state: "on" },
	{ seq: "verdict", at: 1150, state: "on" },
];

function ResponsePanel({ step, f }: PanelProps) {
	return (
		<Frame
			step={step}
			caption="http response"
			chip="customer B"
			note="Synthetic values. The shape of the response is from the review."
		>
			{/* The body is the payload, not a picture of one: the fields are the
			    response's own, in the order it sends them, and the balance lands
			    in the body rather than being printed there. */}
			<BeatRun plan={RESPONSE_RUN} className="walk-response">
				<div className="mono text-[12px] leading-[1.7]">
					<div
						data-seq="status"
						data-state="on"
						className="text-[var(--accent)]"
					>
						HTTP/1.1 201 Created
					</div>
					<div
						data-seq="open"
						data-state="on"
						className="mt-1 text-[var(--ink-3)]"
					>
						{"{"}
					</div>
					<div
						data-seq="account"
						data-state="on"
						className="text-[var(--ink)]"
					>
						<span data-packet="response">
							&nbsp;&nbsp;&quot;accountNumber&quot;:{" "}
							&quot;{f.demo.requestedAccount}&quot;,
						</span>
					</div>
					<div
						data-seq="amount"
						data-state="on"
						className="text-[var(--ink-2)]"
					>
						&nbsp;&nbsp;&quot;amountEgp&quot;: {f.demo.amount},
					</div>
					<div
						data-seq="balance-line"
						data-state="on"
						className="text-[var(--ink)]"
					>
						&nbsp;&nbsp;&quot;balanceAfter&quot;:{" "}
						<span
							data-seq="balance-value"
							data-state="on"
							className="walk-balance"
						>
							{f.demo.balance}
						</span>
						,
					</div>
					<div
						data-seq="currency-field"
						data-state="on"
						className="text-[var(--ink-2)]"
					>
						&nbsp;&nbsp;&quot;currency&quot;: &quot;{f.demo.currency}&quot;
					</div>
					<div
						data-seq="close"
						data-state="on"
						className="text-[var(--ink-3)]"
					>
						{"}"}
					</div>
				</div>
				<div
					data-seq="verdict"
					data-state="on"
					className="mt-4 border-t border-[var(--hairline)] pt-3"
				>
					<p className="mono text-[12px] leading-[1.7] text-[var(--ink-3)]">
						customer A asked. customer B&apos;s balance came back.
					</p>
				</div>
			</BeatRun>
		</Frame>
	);
}

/* --- 04: the fix ---------------------------------------------------- */
function FixPanel({ step, f }: PanelProps) {
	return (
		<Frame
			step={step}
			caption="after the fix"
			chip="scoped lookup"
			note="The call that closes it, from the fix that landed after the review."
		>
			{/* The statement that closes the finding writes itself as the beat
			    arrives, so the reader watches it happen instead of reading a
			    picture of it. The text is in the markup either way. */}
			<TypedCode lines={f.fixSnippet} accentLines={[0]} />
			<p className="mt-4 text-[12px] leading-[1.7] text-[var(--ink-3)]">
				The account is loaded, then handed to the guard with the caller&apos;s
				own id. A mismatch denies and audits, and the debit is never reached.
			</p>
		</Frame>
	);
}

/* --- 05: the status code -------------------------------------------- */
/**
 * Two different questions, the same answer: each row asks, and the 404 lands
 * in it. Nothing to time but the arrival, because that is the whole point of
 * the beat: the two answers are indistinguishable.
 */
const STATUS_RUN: BeatStep[] = [
	{ seq: "status-0", at: 0, state: "on" },
	{ seq: "status-0-code", at: 260, state: "landed" },
	{ seq: "status-1", at: 560, state: "on" },
	{ seq: "status-1-code", at: 820, state: "landed" },
];

function StatusPanel({ step, f }: PanelProps) {
	const rows = [
		{ label: "account exists, belongs to customer B", value: f.demo.requestedAccount },
		{ label: "account does not exist", value: f.demo.unknownAccount },
	];
	return (
		<Frame
			step={step}
			caption="the same answer twice"
			chip="404 · not 403"
			note="403 would have answered a different question: does this account exist."
		>
			<BeatRun plan={STATUS_RUN} className="walk-status">
				<div className="space-y-3.5">
					{rows.map((row, i) => (
						<div
							key={row.value}
							data-seq={`status-${i}`}
							data-state="on"
						>
							<div className="mono text-[12px] text-[var(--ink-3)]">
								{row.label}
							</div>
							<div className="mt-1 flex flex-wrap items-baseline gap-x-2">
								<span className="mono text-[12px] text-[var(--ink)]">
									{row.value}
								</span>
								<span aria-hidden="true" className="text-[var(--ink-3)]">
									→
								</span>
								<span
									data-seq={`status-${i}-code`}
									data-state="landed"
									className="walk-status-code mono text-[12px] text-[var(--accent)]"
								>
									404 {f.demo.error}
								</span>
							</div>
						</div>
					))}
				</div>
			</BeatRun>
			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<p className="text-[12px] leading-[1.7] text-[var(--ink-3)]">
					Same status, same body, both times. The response cannot tell the two
					apart, so it cannot be used to enumerate accounts.
				</p>
			</div>
		</Frame>
	);
}

/* --- 06: the proof -------------------------------------------------- */
/** The assertions pass one after another, in the order the test makes them. */
const PROOF_RUN: BeatStep[] = [
	{ seq: "assert-0", at: 0, state: "run" },
	{ seq: "assert-0", at: 280, state: "passed" },
	{ seq: "assert-1", at: 360, state: "run" },
	{ seq: "assert-1", at: 640, state: "passed" },
	{ seq: "assert-2", at: 720, state: "run" },
	{ seq: "assert-2", at: 1000, state: "passed" },
];

function ProofPanel({ step, f }: PanelProps) {
	const asserts = [
		"404, not 403, on a cross-customer withdrawal",
		`error ${f.demo.error}`,
		`the victim's balance did not move (${f.demo.balance})`,
	];
	return (
		<Frame
			step={step}
			caption="regression"
			chip={`${f.id} · ${f.severity}`}
			note={`${f.proof.file} · line ${f.proof.mark}. ${f.proof.note}`}
		>
			{/* The assertions tick as the suite passes them, so the proof of the
			    fix lands as evidence instead of as text. */}
			<BeatRun plan={PROOF_RUN} className="walk-proof">
				<div className="mono text-[12px] leading-[1.7]">
					<div className="text-[var(--ink-3)]">{f.name}</div>
					{asserts.map((line, i) => (
						<div
							key={line}
							data-seq={`assert-${i}`}
							data-state="passed"
							className="flex items-baseline gap-2.5"
						>
							<span className="text-[var(--accent)]">assert</span>
							<span className="text-[var(--ink)]">{line}</span>
							<span aria-hidden="true" className="walk-seq-mark ml-auto pl-3">
								✓
							</span>
						</div>
					))}
				</div>
			</BeatRun>
			<p className="mt-4 text-[12px] leading-[1.7] text-[var(--ink-3)]">
				The suite runs on every merge. I asked for this test in the review
				and it landed with the fix; if the check disappears, the build fails
				on the line the hero marks.
			</p>
		</Frame>
	);
}

type PanelProps = { step: number; f: Finding };

const PANELS: React.ComponentType<PanelProps>[] = [
	RequestPanel,
	TracePanel,
	ResponsePanel,
	FixPanel,
	StatusPanel,
	ProofPanel,
];

/**
 * One beat, as the engine sees it: what the text column says while the console
 * is on that step. The engine never reads a finding, only these.
 */
export type ConsoleBeat = {
	id: string;
	label: string;
	title: string;
	body: string;
	notice: string;
};

/**
 * A console's content, with none of the machine in it.
 *
 * Six beats, like every console: the chrome prints the step as `01 / 06` and
 * the docked band is measured for six, so a spec with a different count would
 * still move correctly but would print the wrong total.
 */
export type WalkthroughSpec = {
	/** Used for the panel ids and the way to a page of its own. */
	slug: string;
	/** The line above the headline, e.g. `SEC-02 · Broken object-level
	    authorization`. */
	id: string;
	/** The class of defect, printed after the id: the words a reader would
	    search for it by. Falls back to "walkthrough" when a spec has none. */
	name?: string;
	title: string;
	lede: string;
	honesty: string;
	beats: ConsoleBeat[];
	/** The console panel for a step. Elements, not component types: React must
	    be able to match them across a render without remounting a run. */
	renderPanel: (index: number) => React.ReactNode;
	/** The chip that travels from the request body to the response body. */
	packet?: string;
	/** The sentence under the console. */
	closing: React.ReactNode;
};

/** The console a finding describes: its six beats, and the panels that show them. */
function specFromFinding(finding: Finding): WalkthroughSpec {
	return {
		slug: finding.slug,
		id: finding.id,
		name: finding.name,
		title: finding.title,
		lede: finding.lede,
		honesty: finding.honesty,
		beats: BEAT_ORDER.map((id) => ({ ...finding.beats[id] })),
		renderPanel: (i) => {
			const Panel = PANELS[i];
			return Panel ? <Panel step={i + 1} f={finding} /> : null;
		},
		packet: finding.demo.requestedAccount,
		closing: (
			<>
				{finding.scope}. This is one of {counts.closed} findings closed against
				the assessment, {counts.critical} of them rated critical. I reviewed the
				code before merge and rated the severities. The application is not mine;
				the review, the rating and the merge are.
			</>
		),
	};
}

/**
 * One finding, walked through. Scroll picks the beat; four of the beats then
 * run. The console is the same machine for every finding: the finding decides
 * what it says, never how it moves.
 *
 * The component writes three numbers as it scrolls: --p, how far the section
 * has travelled; --q, how far one beat has travelled past the reading line;
 * and --pin, how far the console has been pushed down to stay in view. Every
 * frame that moves with the reader is a function of those, so nothing drifts
 * against the scrollbar. The DOM is written directly rather than through React
 * state: a scroll frame must not wait for a render.
 *
 * The trace, the response and the test execute on top of that. Each runs once,
 * on the frame its beat becomes the one being read, timed from its own start
 * rather than from the scroll position: a reader who stops mid-beat watches it
 * finish, and one who scrolls back over it finds the result instead of a
 * replay. Which beat the console shows is still the scroll measurement alone,
 * so a run cannot put the console a beat away from the text being read.
 *
 * Wide screen: the console holds position and the beats cross-fade beside it.
 * Narrow screen: the console docks to the top of the screen and the beats pass
 * beneath it, or, where there is not enough height for both, the same DOM
 * becomes one column with a rail marking each beat. A visitor who asked for
 * less motion gets that column with every console on the page.
 */
export default function FindingWalkthrough({
	finding,
	spec: given,
	level = 2,
	permalink = false,
	followed = false,
}: {
	/** The finding to walk through. The console itself is the same for all. */
	finding?: Finding;
	/**
	 * A console described directly, for a page that has no Finding to hand: a
	 * write-up with its own beats and its own panels. One of the two is given.
	 */
	spec?: WalkthroughSpec;
	/** 1 on a finding's own page, where its headline is the page's h1. */
	level?: 1 | 2;
	/** Show the way to the finding's permanent page. Off on that page. */
	permalink?: boolean;
	/** Something follows this section: end it on a section break, not a page end. */
	followed?: boolean;
}) {
	// The headline is the page's own heading where this section is the page,
	// and the beats step down from it without skipping a level.
	const Heading = level === 1 ? "h1" : "h2";
	const BeatHeading = level === 1 ? "h2" : "h3";

	// What the console says. A finding is one way to describe it; a write-up
	// with beats of its own is the other.
	const spec = given ?? (finding ? specFromFinding(finding) : null);
	const beats = spec?.beats ?? [];
	const count: number = beats.length || COUNT;

	const sectionRef = useRef<HTMLElement | null>(null);
	const packetRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		const section = sectionRef.current;
		if (!section || !spec) return;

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

		// The docked console sizes its band to the content of the beat on
		// screen instead of a fixed 516px: a short panel leaves no dead space
		// under it, and the beat's own text is on screen sooner. Each panel's
		// own height is measured once by letting it take its content height;
		// the measurement is taken and put back inside one frame, so nothing is
		// painted at the temporary size.
		let dockHeights: number[] = [];
		/* The natural height of every console: the frame measured with its own
		   height released, put back inside the same frame so nothing is painted
		   at the temporary size. Two things come out of it. On the wide layout
		   the tallest one is the console's one height, written as --walk-h, so
		   the chrome holds still between beats and no beat is left with dead
		   space under its content. On the docked layout each beat's own height
		   is the band the console paints for it. */
		const measureFrames = () => {
			dockHeights = panels.map((panel) => {
				const fade = panel.querySelector<HTMLElement>(".walk-fade");
				const settle = panel.querySelector<HTMLElement>(".walk-settle");
				const drift = panel.querySelector<HTMLElement>(".walk-drift");
				const frameEl = drift?.firstElementChild as HTMLElement | null;
				if (!fade || !settle || !drift || !frameEl) return 420;
				const saved = [
					panel.style.height,
					fade.style.height,
					settle.style.height,
					drift.style.height,
				];
				panel.style.height = "auto";
				fade.style.height = "auto";
				settle.style.height = "auto";
				drift.style.height = "auto";
				const height = Math.round(frameEl.getBoundingClientRect().height);
				panel.style.height = saved[0];
				fade.style.height = saved[1];
				settle.style.height = saved[2];
				drift.style.height = saved[3];
				return height;
			});
			section.style.setProperty("--dock-first", dockHeights[0] + "px");
			const tallest = dockHeights.reduce((a, b) => Math.max(a, b), 0);
			if (tallest > 0) {
				section.style.setProperty("--walk-h", Math.round(tallest) + "px");
			}
			// The wide layout: each console is exactly as tall as what it holds,
			// so no beat carries dead space under its last line. The change
			// happens on the beat, inside the cross-fade, when both consoles are
			// half-faded: the edge moves while the reader is looking at two
			// consoles, not at one. The top is pinned, so the console grows and
			// shrinks from its foot and its header never moves. The docked layout
			// keeps its own band, written by --dock-h, so the inline height is
			// only set where the pin runs.
			const pinnedLayout = pinQuery.matches;
			panels.forEach((panel, i) => {
				panel.style.height =
					pinnedLayout && dockHeights[i]
						? Math.round(dockHeights[i]) + "px"
						: "";
			});
		};
		measureFrames();
		// The beat the docked console is on. The rule is the one a reader would
		// state: the console shows the beat whose text sits directly beneath
		// it, and when no beat is beneath it, it keeps the one it was on. Each
		// beat is tested against the band its own console would draw, so the
		// answer for a beat cannot change when that beat becomes the one on
		// screen: no flicker at a boundary, and no skipping a beat whose
		// console is taller than the one before it.
		let dockedBeat = -1;
		// The band the console is painting this frame, in px from the top of the
		// screen: the docked selection writes it, and the panel reads it.
		let dockBand = 0;
		// The empty half-frame below the last beat's text, in px, as last
		// written to the section. Written only when it moves.
		let walkTail = -1;

		const measure = () => {
			frame = 0;

			// Read everything first, then write. The writes below are custom
			// properties and attributes, so they never invalidate the reads.
			// Where a beat counts as read. The stacked and pinned layouts measure
			// it from the viewport. In the docked layout the console owns the top
			// of the screen, so the line is the console's own lower edge: a beat
			// is being read once its text has come back out from under it.
			const docked = isDocked();
			// A docked console is held at a fixed place by --pin, so its lower
			// edge is a constant, not something to read off a rect that this
			// same frame is about to move. Reading the rect would compare the
			// beats against where the console was one frame ago.
			const line = window.innerHeight * READING_LINE;
			const box = section.getBoundingClientRect();
			const rects = texts.map((el) => el.getBoundingClientRect());
			const contentTops = bodies.map(
				(el) => el.getBoundingClientRect().top,
			);
			const contentBottoms = bodies.map(
				(el) => el.getBoundingClientRect().bottom,
			);

			// One number drives everything: s, the reader's position in beats.
			// A whole number is a beat sitting on the reading line; x.5 is the
			// hand-off between two beats. The console shows round(s), and each
			// beat's opacity is a function of |s - i|, so the beat that is more
			// than half visible is always the beat the console shows, and two
			// neighbouring alphas sum to one: no lag, no empty column.
			let s: number;
			if (docked) {
				// The console hides whatever has scrolled behind it, so the beat
				// being read is the first one whose text is below the console, not
				// the last one to have crossed a line: that one is behind the
				// console, where nobody can see it.
				const bandFor = (i: number) =>
					DOCK_TOP + 96 + (dockHeights[i] ?? 420);
				// The band the console paints for a beat, which is its own content
				// height unless that would uncover the beat just before it: while
				// the previous beat's text is still above the shorter band, the
				// taller one is kept. That is what stops the console naming a beat
				// while the beat before it is the text under the band.
				const heldBand = (i: number) => {
					const own = bandFor(i);
					if (i === 0) return own;
					return contentBottoms[i - 1] > own
						? Math.max(own, bandFor(i - 1))
						: own;
				};
				// The beat the reader is on is the one whose text the band's lower
				// edge is inside: its block has started and has not finished. The
				// band the edge belongs to is the one the console paints for that
				// beat, so the answer is settled by trying the candidate's own band
				// until it stops moving. While the edge sits in the gap between two
				// blocks no beat's text is under it, and the console keeps the beat
				// it was already on.
				let idx = dockedBeat;
				if (idx === -1) {
					// First measurement: the last block that has started, so
					// landing mid-section shows the beat being read.
					idx = 0;
					for (let i = 0; i < count; i += 1) {
						if (contentTops[i] <= bandFor(i)) idx = i;
					}
				}
				for (let pass = 0; pass < 3; pass += 1) {
					const band = heldBand(idx);
					let next = -1;
					for (let i = 0; i < count; i += 1) {
						if (
							contentTops[i] <= band &&
							contentBottoms[i] > band
						) {
							next = i;
							break;
						}
					}
					if (next === -1 || next === idx) break;
					idx = next;
				}
				dockedBeat = idx;
				dockBand = heldBand(idx);
				s = idx;
			} else {
				let below = 0;
				for (let i = 0; i < count; i += 1) {
					if (contentTops[i] <= line) below = i;
				}
				const gap =
					below < count - 1
						? contentTops[below + 1] - contentTops[below]
						: contentTops[below] - contentTops[Math.max(below - 1, 0)] ||
							rects[below].height;
				const raw =
					below + clamp01((line - contentTops[below]) / Math.max(gap, 1));
				s = Math.max(0, Math.min(count - 1, raw));
			}
			const current = Math.min(count - 1, Math.round(s));

			const alphas = beats.map((_, i) => {
				const u = Math.min(Math.abs(s - i), 1);
				const under = Math.pow(u, 1.8);
				const over = Math.pow(1 - u, 1.8);
				return {
					q: Math.max(-1, Math.min(1, s - i)),
					alpha: u >= 1 ? 0 : over / (under + over),
				};
			});

			// The console is held in view by one number, on both layouts: where
			// it would sit if it were free, clamped to the band its own section
			// gives it. Wide screens hold it below the nav at a share of the
			// viewport; a docked phone holds it directly under the nav, where
			// the stylesheet reserves its height at the top of every beat.
			const held = pinQuery.matches || docked;
			// The last row is a viewport-tall frame with its beat centred in it,
			// so half of that frame sits empty below the last line. The console's
			// track ends where the text ends, not where the frame does: the row
			// gives that empty half back to the page (--walk-tail), and the pin
			// is clamped to the last line, so it releases as the last line is
			// read instead of holding the console over a void. The docked phone
			// layout is left exactly as it was.
			const tail =
				held && !docked
					? Math.max(
							0,
							Math.round(
								rects[count - 1].bottom - contentBottoms[count - 1],
							),
						)
					: 0;
			const pin = held
				? (() => {
						const top = docked
							? DOCK_TOP
							: Math.round(window.innerHeight * PIN_TOP_RATIO);
						const areaTop = rects[0].top;
						const areaBottom = docked
							? rects[count - 1].bottom
							: contentBottoms[count - 1];
						const height = panels[current].offsetHeight;
						const at = Math.min(Math.max(top, areaTop), areaBottom - height);
						return Math.max(0, at - areaTop);
					})()
				: 0;

			section.style.setProperty(
				"--p",
				clamp01((line - box.top) / Math.max(box.height, 1)).toFixed(4),
			);
			if (held && !docked) {
				/* Every console is held by its own centre, not by one shared top.
				   The six are no longer one height, so a shared top would put a
				   short beat's foot well above the text beside it while a tall
				   one ran past the text's last line. Centred on one axis, each
				   beat sits against its own text the same way, and because each
				   console is placed before it is faded in, the arriving one and
				   the leaving one are already on the same axis: nothing moves as
				   they cross. The clamp still gives the last beat's console back
				   to the page at the end of the text. */
				const axis = Math.round(window.innerHeight * PIN_CENTRE_RATIO);
				const areaTop = rects[0].top;
				const areaBottom = contentBottoms[count - 1];
				panels.forEach((panel, i) => {
					const height = dockHeights[i] || panel.offsetHeight;
					const at = Math.min(
						Math.max(axis - height / 2, areaTop),
						areaBottom - height,
					);
					panel.style.setProperty(
						"--pin",
						Math.max(0, at - areaTop).toFixed(1) + "px",
					);
				});
				section.style.setProperty("--pin", "0px");
			} else {
				panels.forEach((panel) => panel.style.removeProperty("--pin"));
				section.style.setProperty("--pin", pin.toFixed(1) + "px");
			}
			if (tail !== walkTail) {
				walkTail = tail;
				section.style.setProperty("--walk-tail", tail + "px");
			}
			if (docked && dockBand > 0) {
				section.style.setProperty(
					"--dock-h",
					dockBand - DOCK_TOP - 96 + "px",
				);
			}

			// The packet. Its position is a function of s like everything else
			// that moves with the reader: it lifts out of the request body,
			// runs down the console's gutter while the handler is on screen,
			// and comes back up into the response body. Nothing about it is on
			// a timer, so it can never be ahead of the beat being read.
			if (packet && packetPath) {
				const { fromX, fromY, toX, toY, dip } = packetPath;
				// The console's left gutter: wide enough at every width the
				// pinned layout runs at for the chip to travel beside the frame
				// without covering a line of the panel.
				const gutter = -72;
				// The response builds on its own clock, so a reader who covers
				// two beats in one flick would otherwise land the value in a body
				// that is still empty. The packet waits at the edge of the body
				// until the line it belongs to is on the page, then goes in. If
				// the console is not on the response at all, its run has not
				// started and may never start, so there is nothing to wait for.
				// `current` and not the attribute: this runs before the active
				// panel is written below, so on the frame the console arrives at
				// the response the attribute still says the beat before it.
				const onResponse = current === 2;
				const armed = packetRun?.dataset.run === "on";
				const built =
					!packetWait ||
					!onResponse ||
					(armed && packetWait.dataset.state !== "idle");
				const span = built ? s : Math.min(s, 1.7);
				if (!built) request();
				const at = (a: number, b: number) => clamp01((span - a) / (b - a));
				const ease = (v: number) => v * v * (3 - 2 * v);
				let x: number;
				let y: number;
				if (span < 0.45) {
					x = fromX + (gutter - fromX) * ease(at(0.18, 0.45));
					y = fromY;
				} else if (span < 1.05) {
					x = gutter;
					y = fromY + (dip - fromY) * ease(at(0.45, 1.05));
				} else if (span < 1.7) {
					x = gutter;
					y = dip + (toY - dip) * ease(at(1.05, 1.7));
				} else {
					y = toY;
					x = gutter + (toX - gutter) * ease(at(1.7, 1.95));
				}
				const alpha = Math.min(
					ease(at(0.18, 0.34)),
					1 - ease(at(1.82, 1.98)),
				);
				packet.style.setProperty("--px", x.toFixed(1) + "px");
				packet.style.setProperty("--py", y.toFixed(1) + "px");
				packet.style.setProperty("--pa", alpha.toFixed(3));
			}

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

		// Where the packet starts, where it ends, and how far down it has to go
		// in between, in the console's own coordinates. Measured once: the
		// figure carries the pin, so these do not move as the page scrolls.
		const packet = packetRef.current;
		const packetFigure = packet?.parentElement ?? null;
		const packetFrom = section.querySelector<HTMLElement>(
			'[data-packet="request"]',
		);
		const packetTo = section.querySelector<HTMLElement>(
			'[data-packet="response"]',
		);
		const packetWait = section.querySelector<HTMLElement>(
			'[data-seq="account"]',
		);
		const packetRun = section.querySelector<HTMLElement>(".walk-response");
		let packetPath: {
			fromX: number;
			fromY: number;
			toX: number;
			toY: number;
			dip: number;
		} | null = null;

		section.dataset.live = "true";

		if (packet && packetFigure && packetFrom && packetTo) {
			const frame = packetFigure.getBoundingClientRect();
			const from = packetFrom.getBoundingClientRect();
			const to = packetTo.getBoundingClientRect();
			packetPath = {
				fromX: from.left - frame.left + 6,
				fromY: from.top + from.height / 2 - frame.top,
				toX: to.left - frame.left + 6,
				toY: to.top + to.height / 2 - frame.top,
				dip: frame.height - 14,
			};
		}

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

		// The disclosure rows. A tap opens one beat's console and closes the
		// rest: on a short screen there is only room for one of them, and the
		// reader chose which. The panel runs its trace when it opens, because
		// that is the frame it first becomes visible.
		const toggles = Array.from(
			section.querySelectorAll<HTMLButtonElement>("[data-walk-open]"),
		);
		const toggle = (event: Event) => {
			const button = event.currentTarget as HTMLButtonElement;
			const panel = button.closest<HTMLElement>("[data-beat-panel]");
			if (!panel) return;
			const open = panel.dataset.open !== "true";
			for (const other of panels) {
				if (other === panel) continue;
				other.dataset.open = "false";
				const row = other.querySelector<HTMLButtonElement>("[data-walk-open]");
				if (!row) continue;
				row.setAttribute("aria-expanded", "false");
				const label = row.querySelector<HTMLElement>("[data-walk-open-label]");
				if (label) label.textContent = "show trace";
				const mark = row.querySelector<HTMLElement>(".walk-open-mark");
				if (mark) mark.textContent = "+";
			}
			panel.dataset.open = open ? "true" : "false";
			button.setAttribute("aria-expanded", open ? "true" : "false");
			const label = button.querySelector<HTMLElement>("[data-walk-open-label]");
			if (label) label.textContent = open ? "hide trace" : "show trace";
			const mark = button.querySelector<HTMLElement>(".walk-open-mark");
			if (mark) mark.textContent = open ? "\u2212" : "+";
			request();
		};
		for (const row of toggles) row.addEventListener("click", toggle);

		const onResize = () => {
			measureFrames();
			request();
		};
		window.addEventListener("scroll", request, { passive: true });
		window.addEventListener("resize", onResize);
		// The sections above arrive with their own chunks and the fonts settle
		// after first paint; measure again once the page has stopped moving.
		const late = window.setTimeout(() => {
			measureFrames();
			request();
		}, 900);
		/* The face decides how tall a console is, so the height is taken again
		   once it has landed. */
		void document.fonts?.ready.then(() => {
			measureFrames();
			request();
		});

		return () => {
			if (frame) window.cancelAnimationFrame(frame);
			window.clearTimeout(late);
			arrival.disconnect();
			for (const row of toggles) row.removeEventListener("click", toggle);
			window.removeEventListener("scroll", request);
			window.removeEventListener("resize", onResize);
		};
	}, []);

	if (!spec) return null;

	return (
		<section
			ref={sectionRef}
			id="finding"
			aria-labelledby="finding-title"
			data-live="true"
			data-arrived="false"
			className={
				"walk relative z-10 mx-auto max-w-6xl px-6 " +
				(level === 1
					? followed
						? "pb-6 pt-10 md:pb-8 md:pt-12"
						: "pb-20 pt-10 md:pb-28 md:pt-12"
					: "pt-8 pb-16 md:pt-10 md:pb-24")
			}
		>
			{/* The live arrangement is in the markup rather than applied after
			    hydration: the first frame is the frame the section settles in, so
			    the console never collapses and nothing below it moves. A visitor
			    without scripting keeps the stacked column, where every console is
			    on the page. */}
			<noscript>
				<style>{`
					.walk[data-live="true"] .walk-grid { display: block; }
					.walk[data-live="true"] .walk-text {
						display: block;
						min-height: 0;
						padding: 2.5rem 0 1.5rem;
						opacity: 1;
					}
					.walk[data-live="true"] .walk-panel {
						display: block;
						position: static;
						z-index: auto;
						height: auto;
						min-height: 21rem;
						padding-top: 0;
						margin: 0 0 2.75rem;
						transform: none;
					}
					.walk[data-live="true"] .walk-fade,
					.walk[data-live="true"] .walk-drift {
						opacity: 1;
						transform: none;
						overflow: visible;
					}
					.walk[data-live="true"] .walk-open { display: none; }
				`}</style>
			</noscript>

			<div className="walk-head max-w-3xl">
				<p className="label">{spec.id} · {spec.name ?? "walkthrough"}</p>
				<Heading
					id="finding-title"
					className="mt-3 text-[clamp(1.55rem,3.1vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]"
				>
					{spec.title}
				</Heading>
				<p className="mt-5 max-w-2xl text-[15px] leading-[1.7] text-[var(--ink-2)]">
					{spec.lede}
				</p>
				<p className="mono mt-4 max-w-[68ch] text-[12px] leading-[1.7] text-[var(--ink-3)]">
					{spec.honesty}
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
							style={{ left: ((i + 1) / count) * 100 + "%" }}
						/>
					))}
				</div>
			</div>

			<div className="walk-grid mt-8 md:mt-2">
				{beats.map((beat, i) => {
					return (
						<Fragment key={beat.id}>
							<div
								data-beat-text=""
								style={{ gridRow: i + 1, gridColumn: 1 }}
								className="walk-text"
							>
								<div data-beat-content="" className="walk-content">
								<p className="label">{beat.label}</p>
								<BeatHeading className="mt-3 text-[clamp(1.15rem,1.9vw,1.5rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--ink)]">
									{beat.title}
								</BeatHeading>
								<p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-[var(--ink-2)]">
									{beat.body}
								</p>
								<p className="mono mt-4 text-[12px] leading-[1.7] text-[var(--accent)]">
									<span aria-hidden="true">↳ </span>
									{beat.notice}
								</p>
								</div>
							</div>

							<figure
								data-beat-panel=""
								data-active={i === 0 ? "true" : "false"}
								data-open="false"
								style={{
									gridRow: `1 / span ${count}`,
									gridColumn: 2,
								}}
								className="walk-panel m-0"
							>
								{/* Short screens cannot hold a console and the beat it
								    belongs to at the same time, so there the console
								    waits behind this row instead of fighting for the
								    height. Hidden everywhere else. */}
								<button
									type="button"
									data-walk-open=""
									aria-expanded="false"
									aria-controls={`walk-panel-${spec.slug}-${i}`}
									className="walk-open"
								>
									<span data-walk-open-label="">show trace</span>
									<span aria-hidden="true" className="walk-open-mark">
										+
									</span>
								</button>
								<div
									id={`walk-panel-${spec.slug}-${i}`}
									className="walk-fade h-full"
								>
									<div className="walk-settle h-full">
										<div className="walk-drift h-full">
											{spec.renderPanel(i)}
										</div>
									</div>
								</div>
								{/* The account number the caller supplied, carried
								    from the request body to the response body. It
								    belongs to the console, not to a beat, so it
								    lives beside the panels and outlives all of them. */}
								{i === 0 && spec.packet ? (
									<div
										ref={packetRef}
										aria-hidden="true"
										className="walk-packet mono"
									>
										{spec.packet}
									</div>
								) : null}
							</figure>
						</Fragment>
					);
				})}
			</div>

			{/* The rule belongs to the caption, not to the console: the page's own
			    step above a rule is 48px (the rail's md:mt-12, the section openers'
			    md:pt-12), and the caption sits 20px under it, so the gap reads as the
			    page starting again rather than as the bottom of the box. */}
			<div className="mt-14 border-t border-[var(--hairline)] pt-5 md:mt-12">
				<p className="max-w-3xl text-[12px] leading-[1.7] text-[var(--ink-3)]">
					{spec.closing}
				</p>
				{permalink ? (
					<Link
						href={`/findings/${spec.slug}`}
						className="mono group mt-4 inline-flex min-h-6 items-center gap-2 text-[12px] leading-[1.7] text-[var(--ink-3)] transition-colors hover:text-[var(--accent)]"
					>
						<span aria-hidden="true">→</span>
						{spec.id} has a page of its own
					</Link>
				) : null}
			</div>
		</section>
	);
}
