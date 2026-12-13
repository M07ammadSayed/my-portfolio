"use client";

import { useState } from "react";
import { sec02Demo as D } from "@/data/walkthroughs/sec-02-demo";

/**
 * The hero demo: SEC-02's exchange, printed in order, with one control to see
 * the same request answered by the fixed handler.
 *
 * It lands without a click. On the frame the page paints, the request prints,
 * the response comes back with the balance that belongs to another customer
 * marked, and the sentence under it says what happened. The control is for the
 * visitor who wants the other half of the finding, not for the visitor who
 * only has three seconds.
 *
 * Every value is the walkthrough's own (src/data/walkthroughs/sec-02-demo.ts,
 * which the SEC-02 page reads too), so the first screen cannot tell a
 * different story than the page it points at. Nothing here is captured
 * traffic: the account numbers and the balance are synthetic, and the panel
 * says so on its last line.
 *
 * Each row is in the markup from the first paint and only its arrival is
 * animated, so nothing under the panel moves while it prints. The response
 * body has a floor the height of the longer answer, so flipping the control
 * moves nothing either.
 */

const [METHOD, PATH] = D.endpoint.split(" ");

/* Where each row arrives, in ms from mount. The panel itself draws in at
   120ms, so the first line waits for it rather than printing behind it. */
const REQ_AT = [320, 480, 630, 760, 860, 990, 1110];
const RES_AT = [1320, 1440, 1550, 1660, 1770, 1890, 2010];
const VERDICT_AT = 2160;

/* Once the visitor has used the control, the answer re-prints at once: the
   request above it is the same request, and re-running it would only delay
   the thing they asked to see. */
const RES_FLIP_AT = [60, 160, 260, 360];
const VERDICT_FLIP_AT = 460;

function Row({
	at,
	className = "",
	children,
}: {
	at: number;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div className={"hero-demo-row " + className} style={{ animationDelay: at + "ms" }}>
			{children}
		</div>
	);
}

export default function HeroDemo() {
	const [after, setAfter] = useState(false);
	const [used, setUsed] = useState(false);
	const res = used ? RES_FLIP_AT : RES_AT;
	const verdictAt = used ? VERDICT_FLIP_AT : VERDICT_AT;

	const choose = (next: boolean) => {
		setAfter(next);
		setUsed(true);
	};

	return (
		<figure
			data-install-avoid=""
			className="m-0 min-w-0 max-w-full border border-[var(--hairline)] bg-[var(--panel)]"
		>
			<figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[var(--hairline)] px-4 py-2.5">
				<span className="mono text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
					the exchange
				</span>
				<span className="mono ml-auto border border-[var(--accent)]/40 px-2 py-0.5 text-[11px] uppercase tracking-[0.13em] text-[var(--accent)]">
					SEC-02
				</span>
			</figcaption>

			{/* 01 · the request. The same one in both states: customer A's
			    session, customer B's account number. */}
			<div className="px-4 py-3">
				<div className="mono text-[11px] leading-[1.85] md:text-[11.5px]">
					<Row at={REQ_AT[0]} className="flex flex-wrap items-baseline gap-x-2">
						<span className="text-[var(--accent)]">{METHOD}</span>
						<span className="min-w-0 [overflow-wrap:anywhere] text-[var(--ink)]">
							{PATH}
						</span>
					</Row>
					<Row at={REQ_AT[1]} className="text-[var(--ink-3)]">
						Authorization: Basic ···· {D.caller}
					</Row>
					<Row at={REQ_AT[2]} className="text-[var(--ink-3)]">
						Content-Type: {D.contentType}
					</Row>
					<Row at={REQ_AT[3]} className="text-[var(--ink-3)]">
						{"{"}
					</Row>
					<Row at={REQ_AT[4]}>
						<div className="-mx-2 flex flex-wrap items-baseline gap-x-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5">
							<span className="text-[var(--ink)]">
								&quot;accountNumber&quot;: &quot;{D.requestedAccount}&quot;,
							</span>
							<span className="ml-auto text-[10.5px] uppercase tracking-[0.13em] text-[var(--accent)]">
								customer B
							</span>
						</div>
					</Row>
					<Row at={REQ_AT[5]} className="text-[var(--ink-2)]">
						&quot;amountEgp&quot;: {D.amount}
					</Row>
					<Row at={REQ_AT[6]} className="text-[var(--ink-3)]">
						{"}"}
					</Row>
				</div>
			</div>

			{/* 02 · the response. Before the fix the account number comes back
			    with a balance customer A has no right to know; after it, the
			    same request gets one answer for "not yours" and "not there". */}
			<div className="border-t border-[var(--hairline)] px-4 py-3">
				<div
					key={after ? "after" : "before"}
					className="hero-demo-body mono text-[11px] leading-[1.85] md:text-[11.5px]"
				>
					{after ? (
						<>
							<Row at={res[0]} className="text-[var(--accent)]">
								HTTP/1.1 404 Not Found
							</Row>
							<Row at={res[1]} className="text-[var(--ink-3)]">
								{"{"}
							</Row>
							<Row at={res[2]} className="text-[var(--ink)]">
								&nbsp;&nbsp;&quot;error&quot;: &quot;{D.error}&quot;
							</Row>
							<Row at={res[3]} className="text-[var(--ink-3)]">
								{"}"}
							</Row>
						</>
					) : (
						<>
							<Row at={res[0]} className="text-[var(--accent)]">
								HTTP/1.1 201 Created
							</Row>
							<Row at={res[1]} className="text-[var(--ink-3)]">
								{"{"}
							</Row>
							<Row at={res[2]} className="text-[var(--ink)]">
								&nbsp;&nbsp;&quot;accountNumber&quot;: &quot;{D.requestedAccount}&quot;,
							</Row>
							<Row at={res[3]} className="text-[var(--ink-2)]">
								&nbsp;&nbsp;&quot;amountEgp&quot;: {D.amount},
							</Row>
							<Row at={res[4]}>
								<div className="-mx-2 flex flex-wrap items-baseline gap-x-2 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5">
									<span className="text-[var(--ink)]">
										&nbsp;&nbsp;&quot;balanceAfter&quot;: {D.balance},
									</span>
									<span className="ml-auto text-[10.5px] uppercase tracking-[0.13em] text-[var(--accent)]">
										customer B
									</span>
								</div>
							</Row>
							<Row at={res[5]} className="text-[var(--ink-2)]">
								&nbsp;&nbsp;&quot;currency&quot;: &quot;{D.currency}&quot;
							</Row>
							<Row at={res[6]} className="text-[var(--ink-3)]">
								{"}"}
							</Row>
						</>
					)}
				</div>
			</div>

			<div className="border-t border-[var(--hairline)] px-4 py-2.5">
				<p
					role="status"
					className="mono min-h-[3.2em] text-[11px] leading-[1.6] text-[var(--ink-3)]"
				>
					<span className="hero-demo-row" style={{ animationDelay: verdictAt + "ms" }}>
						{after
							? "customer A asked. 404, not 403. Not yours and does not exist are the same answer."
							: "customer A asked. customer B's balance came back."}
					</span>
				</p>
			</div>

			{/* One control, two states, and both are named. A visitor who does
			    not read code can still see which half of the finding they are
			    looking at, and a keyboard reaches it with Tab. */}
			<div className="grid grid-cols-2 border-t border-[var(--hairline)]">
				<button
					type="button"
					aria-pressed={!after}
					onClick={() => choose(false)}
					className={
						"mono px-3 py-2.5 text-[11px] uppercase tracking-[0.13em] transition-colors " +
						(after
							? "text-[var(--ink-3)] hover:text-[var(--ink)]"
							: "bg-[var(--accent-soft)] text-[var(--accent)]")
					}
				>
					before the fix
				</button>
				<button
					type="button"
					aria-pressed={after}
					onClick={() => choose(true)}
					className={
						"mono border-l border-[var(--hairline)] px-3 py-2.5 text-[11px] uppercase tracking-[0.13em] transition-colors " +
						(after
							? "bg-[var(--accent-soft)] text-[var(--accent)]"
							: "text-[var(--ink-3)] hover:text-[var(--ink)]")
					}
				>
					after the fix
				</button>
			</div>

			<div className="border-t border-[var(--hairline)] px-4 py-2.5">
				<p className="text-[11px] leading-[1.6] text-[var(--ink-3)]">
					Synthetic values. The exchange the SEC-02 walkthrough records.
				</p>
			</div>
		</figure>
	);
}
