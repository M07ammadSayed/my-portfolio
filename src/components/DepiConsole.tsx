"use client";

import BeatRun, { type BeatStep } from "@/components/BeatRun";
import FindingWalkthrough, {
	Frame,
	type WalkthroughSpec,
} from "@/components/FindingWalkthrough";
import TypedCode from "@/components/TypedCode";
import { consoleBeats, consoleValues } from "@/data/walkthroughs/depi-console";
import type { WriteUp } from "@/data/walkthroughs/types";

const V = consoleValues;

const step = (rows: number, from = 120, gap = 90): BeatStep[] =>
	rows > 0
		? Array.from({ length: rows }, (_, i) => ({
				seq: `r${i}`,
				at: from + i * gap,
				state: "on",
			}))
		: [];

const RESPONSE_RUN = step(V.response.length, 140, 80);
const PROOF_RUN = step(V.proof.length, 140, 110);

/* --- 01: the request ------------------------------------------------ */
function RequestPanel() {
	return (
		<Frame
			step={1}
			caption="http request"
			chip="administrator"
			note={V.request.role + " on the method; the filter chain does the same for /api/v1/admin/**. The quoted service elides status, minBalance and maxBalance with // ... ."}
		>
			<div className="mono text-[11.5px] leading-[1.95]">
				<div className="flex flex-wrap items-baseline gap-x-2">
					<span className="text-[var(--accent)]">{V.request.method}</span>
					<span className="text-[var(--ink)]">{V.request.path}</span>
				</div>
				<div className="text-[var(--ink-3)]">Authorization: session · administrator</div>
			</div>

			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<div className="mono text-[11px] leading-[1.6]">
					{V.request.param.map((filter) => (
						<div
							key={filter.name}
							className="flex items-baseline gap-x-2 border-b border-[var(--hairline)] py-1 last:border-b-0"
						>
							<span className="shrink-0 text-[var(--ink)]">{filter.name}</span>
							<span className="min-w-0 text-[var(--ink-3)]">{filter.narrows}</span>
						</div>
					))}
				</div>
			</div>
		</Frame>
	);
}

/* --- 02: the response ----------------------------------------------- */
function ResponsePanel() {
	return (
		<Frame
			step={2}
			caption="http response"
			chip="200 ok"
			note="Read from the entity and its getters at 77554c2^, before the fix. The values are placeholders, not captured traffic."
		>
			<div className="mono text-[11px] leading-[1.7]">
				<BeatRun plan={RESPONSE_RUN} className="walk-response">
					{V.response.map((line, i) => (
						<div
							key={i}
							data-seq={`r${i}`}
							className={
								line.accent
									? "-mx-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2 text-[var(--ink)]"
									: "text-[var(--ink-2)]"
							}
						>
							{line.text || "\u00a0"}
						</div>
					))}
				</BeatRun>
			</div>
		</Frame>
	);
}

/* --- 03: the fix ---------------------------------------------------- */
function FixPanel() {
	return (
		<Frame
			step={3}
			caption="the fix"
			chip="77554c2"
			note="src/main/java/com/depi/bank/domain/User.java, after the fix. The annotation is on the entity, so it covers every response that serializes a User."
		>
			<TypedCode lines={V.fix} accentLines={[0, 4, 8]} />
		</Frame>
	);
}

/* --- 04: the request, again ----------------------------------------- */
function ClosePanel() {
	return (
		<Frame
			step={4}
			caption="account closure"
			chip="bf967ffe^"
			note="src/main/java/com/depi/bank/service/AccountClosureService.java, before the fix. The owner is passed as null and nothing compares it to the caller."
		>
			<div className="mono text-[11.5px] leading-[1.9]">
				<div className="text-[var(--ink-2)]">{V.close.call}</div>
				<div className="mt-1 flex flex-wrap items-baseline gap-x-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--ink)]">
					<span data-packet="request">↳ {V.close.body}</span>
				</div>
			</div>

			<div className="mt-4 border-t border-[var(--hairline)] pt-3">
				<div className="mono text-[10.5px] leading-[1.6]">
					{V.close.checks.map((check) => (
						<span key={check.code} className="mr-2 inline-block text-[var(--ink-3)]">
							<span className="text-[var(--ink)]">{check.state}</span> → {check.code}
						</span>
					))}
				</div>
			</div>
		</Frame>
	);
}

/* --- 05: the refusal ------------------------------------------------ */
function RefusalPanel() {
	return (
		<Frame
			step={5}
			caption="the refusal"
			chip="before / after"
			note="The guarded overload resolves the account, verifies the owner, and only then validates its state."
		>
			<div className="mono text-[11.5px] leading-[1.8]">
				<div className="text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)]">
					before
				</div>
				{V.refusal.map((row, i) => (
					<div
						key={i}
						className="mt-1.5 flex flex-wrap items-baseline gap-x-3 border-b border-[var(--hairline)] pb-1.5 last:border-b-0"
					>
						<span className="text-[var(--ink-2)]">{row.case}</span>
						<span className="ml-auto text-[var(--ink)]">{row.before}</span>
						<span className="w-full text-[var(--ink-3)] md:w-auto">{row.code}</span>
					</div>
				))}

				<div className="mt-4 text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)]">
					after
				</div>
				<div className="mt-1.5 flex flex-wrap items-baseline gap-x-3">
					<span className="text-[var(--ink-2)]">any number that is not yours</span>
					<span className="walk-status-code mono ml-auto text-[11.5px] text-[var(--accent)]">
						{V.after.status}
					</span>
					<span className="w-full text-[var(--ink-3)] md:w-auto">{V.after.code}</span>
				</div>
			</div>

		</Frame>
	);
}

/* --- 06: the proof -------------------------------------------------- */
function ProofPanel() {
	return (
		<Frame
			step={6}
			caption="the regression tests"
			chip="security suite"
			note="SecurityAndArchitectureTest and CustomerAccessControlTest. The audit record holds the last four digits, not the number."
		>
			<BeatRun plan={PROOF_RUN} className="walk-proof">
				<div className="mono text-[11px] leading-[1.8]">
					{V.proof.map((row, i) => (
						<div
							key={i}
							data-seq={`r${i}`}
							className="flex items-baseline gap-x-2 border-b border-[var(--hairline)] py-1.5 last:border-b-0"
						>
							<span className="mono shrink-0 text-[11px] text-[var(--accent)]">
								{row.test === V.proof[i - 1]?.test ? "" : row.test}
							</span>
							<span className="mono min-w-0 break-words text-[11px] leading-[1.6] text-[var(--ink-2)]">
								{row.line}
							</span>
						</div>
					))}
				</div>
			</BeatRun>
		</Frame>
	);
}

const PANELS = [RequestPanel, ResponsePanel, FixPanel, ClosePanel, RefusalPanel, ProofPanel];

/**
 * The DEPI write-up, walked through.
 *
 * Same machine as the SEC-02 console: this only says what it says. Six beats,
 * two acts of three, and the panels print strings the write-up already holds.
 */
export default function DepiConsole({ finding }: { finding: WriteUp }) {
	const spec: WalkthroughSpec = {
		slug: finding.slug,
		id: finding.id,
		name: finding.name,
		title: finding.title,
		lede: finding.lede,
		honesty: finding.honesty,
		beats: consoleBeats,
		renderPanel: (i) => {
			const Panel = PANELS[i];
			if (!Panel) return null;
			// One height for all six panels. The docked band is measured from
			// the panel on screen, so a taller panel would move everything under
			// the console the moment the console switched to it: the floor keeps
			// the band still while the beats change.
			return (
				<div className="flex h-full min-h-[460px] flex-col">
					<Panel />
				</div>
			);
		},
		// The write-up's own placeholder account number, carried from the
		// request to the response the way the console carries SEC-02's.
		packet: "100000007701",
		closing: (
			<>
				{finding.scope}. Both findings came out of the same review. I reviewed
				the code before merge and rated the severities. The application is not
				mine; the review, the ratings and the merge are.
			</>
		),
	};

	return <FindingWalkthrough spec={spec} level={1} followed />;
}
