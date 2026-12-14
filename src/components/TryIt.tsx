"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { sec02Demo } from "@/data/walkthroughs/sec-02-demo";

/**
 * The finding, performed by the reader.
 *
 * The console above walks the six beats on its own clock, which makes the
 * defect something you watch. This makes it something you do: the visitor is
 * customer A, holding a valid session, and the only thing that decides whose
 * balance comes back is the account number in the request body. One edit, one
 * press, and the answer arrives.
 *
 * It is a simulation of the recorded exchange, not a live endpoint, and it
 * says so: every value comes from sec-02-demo, the same object the walkthrough
 * and the hero read, so this panel cannot show a different endpoint, account
 * number or error code than the write-up it links to.
 */

type Outcome = "own" | "other" | "missing";

type Result = {
	outcome: Outcome;
	status: string;
	account: string;
	body: string;
	note: string;
};

function answerFor(raw: string): Result {
	const account = raw.trim().toUpperCase();

	if (account === sec02Demo.requestedAccount) {
		return {
			outcome: "other",
			status: "201 Created",
			account,
			body: `{ "account": "${account}", "owner": "customer B", "withdrawn": "${sec02Demo.amount}", "balance": "${sec02Demo.balance}", "currency": "${sec02Demo.currency}" }`,
			note: "That is not your account. The server did it anyway.",
		};
	}

	if (account === sec02Demo.callerAccount) {
		return {
			outcome: "own",
			status: "201 Created",
			account,
			body: `{ "account": "${account}", "owner": "customer A", "withdrawn": "${sec02Demo.amount}", "currency": "${sec02Demo.currency}" }`,
			note: "That one is yours. Nothing to see yet.",
		};
	}

	return {
		outcome: "missing",
		status: "404 Not Found",
		account,
		body: `{ "error": "${sec02Demo.error}" }`,
		note: "No such account. Notice it answers the same way for a number that exists and is not yours.",
	};
}

export default function TryIt() {
	const [account, setAccount] = useState(sec02Demo.callerAccount);
	const [result, setResult] = useState<Result | null>(null);
	const [sends, setSends] = useState(0);

	const other = sec02Demo.requestedAccount;
	const current = account.trim().toUpperCase();
	const isOwn = current === sec02Demo.callerAccount;
	const isOther = current === sec02Demo.requestedAccount;
	const changed = useMemo(
		() => account.trim().toUpperCase() !== sec02Demo.callerAccount,
		[account],
	);

	const send = () => {
		setResult(answerFor(account));
		setSends((n) => n + 1);
	};

	const tone =
		result?.outcome === "other"
			? "border-[var(--fail)]/55"
			: result?.outcome === "missing"
				? "border-[var(--hairline-2)]"
				: "border-[var(--hairline-2)]";

	const statusColour =
		result?.outcome === "other"
			? "text-[var(--fail)]"
			: result?.outcome === "own"
				? "text-[var(--accent)]"
				: "text-[var(--ink-2)]";

	return (
		<section
			id="try-it"
			aria-labelledby="try-it-title"
			className="relative z-10 mx-auto max-w-6xl px-6 py-10 md:py-14"
		>
			<div className="border-t border-[var(--hairline)] pt-10 md:pt-12">
				<div className="grid gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-14">
					<div>
						<p className="label">Try it</p>
						<h2
							id="try-it-title"
							className="mt-3 text-[clamp(1.35rem,2.6vw,1.9rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-[var(--ink)]"
						>
							You are customer A. Change one number.
						</h2>
						<p className="mt-3 max-w-md text-[13.5px] leading-[1.7] text-[var(--ink-2)]">
							The session below is valid. The account number is not checked
							against it, so the only thing that decides whose balance comes
							back is the number you send.
						</p>
						<p className="mono mt-4 max-w-md text-[11px] leading-[1.7] text-[var(--ink-3)]">
							A simulation of the recorded exchange, not a live endpoint. Every
							value is synthetic.
						</p>
					</div>

					<div data-scroll-avoid="">
						<div className="border border-[var(--hairline)] bg-[var(--panel)]">
							<div className="flex items-center gap-3 border-b border-[var(--hairline)] px-4 py-3">
								<span className="mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
									POST
								</span>
								<span className="mono truncate text-[12px] text-[var(--ink-2)]">
									/api/v1/transactions/withdraw
								</span>
							</div>

							<div className="space-y-3 px-4 py-4">
								<label className="block">
									<span className="mono block text-[10.5px] uppercase tracking-[0.14em] text-[var(--ink-3)]">
										accountNumber
									</span>
									<input
										value={account}
										onChange={(event) => setAccount(event.target.value)}
										onKeyDown={(event) => {
											if (event.key === "Enter") send();
										}}
										spellCheck={false}
										autoComplete="off"
										aria-label="Account number in the request body"
										className="mono mt-1.5 w-full border border-[var(--hairline-2)] bg-[var(--ground)] px-3 py-2 text-[13px] text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)]"
									/>
								</label>

								<div className="flex flex-wrap items-center gap-2">
									<button
										type="button"
										onClick={() => setAccount(sec02Demo.callerAccount)}
										className={
											"mono border px-2 py-1 text-[10.5px] uppercase tracking-[0.1em] transition-colors " +
											(isOwn
												? "border-[var(--accent)]/60 text-[var(--accent)]"
												: "border-[var(--hairline-2)] text-[var(--ink-3)] hover:text-[var(--ink)]")
										}
									>
										yours
									</button>
									<button
										type="button"
										onClick={() => setAccount(other)}
										className={
											"mono border px-2 py-1 text-[10.5px] uppercase tracking-[0.1em] transition-colors " +
											(isOther
												? "border-[var(--accent)]/60 bg-[var(--accent)]/10 text-[var(--accent)]"
												: "border-[var(--hairline-2)] text-[var(--ink-3)] hover:text-[var(--ink)]")
										}
									>
										someone else&rsquo;s
									</button>
									<span className="mono ml-auto text-[11px] text-[var(--ink-3)]">
										amount {sec02Demo.amount} {sec02Demo.currency}
									</span>
								</div>

								<button
									type="button"
									onClick={send}
									className="mono w-full border border-[var(--ink)] bg-[var(--ink)] px-3 py-2.5 text-[11px] uppercase tracking-[0.14em] text-[var(--ground)] transition-opacity hover:opacity-90 active:scale-[0.99]"
								>
									Send request
								</button>
							</div>
						</div>

						<div
							className={
								"mt-3 border bg-[var(--panel-2)] transition-colors " +
								(result ? tone : "border-[var(--hairline)]")
							}
						>
							<div className="flex items-baseline justify-between gap-3 border-b border-[var(--hairline)] px-4 py-2.5">
								<span className="mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--ink-3)]">
									response
								</span>
								<span
									className={
										"mono text-[12px] " +
										(result ? statusColour : "text-[var(--ink-3)]")
									}
								>
									{result ? result.status : "waiting"}
								</span>
							</div>
							<div className="px-4 py-4">
								{result ? (
									<>
										<pre className="mono m-0 overflow-x-auto whitespace-pre-wrap break-words text-[11.5px] leading-[1.7] text-[var(--ink-2)]">
											{result.body}
										</pre>
										<p
											className={
												"mt-3 text-[12.5px] leading-[1.6] " +
												(result.outcome === "other"
													? "text-[var(--fail)]"
													: "text-[var(--ink-2)]")
											}
										>
											{result.note}
										</p>
									</>
								) : (
									<p className="text-[12.5px] leading-[1.6] text-[var(--ink-3)]">
										Nothing sent yet.
									</p>
								)}
							</div>
						</div>

						{sends > 0 && result?.outcome === "other" && (
							<div className="mt-6 border-l-2 border-[var(--accent)] pl-4">
								<p className="text-[13.5px] leading-[1.7] text-[var(--ink)]">
									Nothing was broken and nothing was guessed. The handler
									used the number in the body and never asked who sent it.
									That is the whole bug, and it is the most common serious
									one in APIs.
								</p>
								<p className="mt-3 text-[12.5px] leading-[1.6] text-[var(--ink-2)]">
									The fix is one comparison before anything moves, and an
									answer that does not tell the caller whether the account
									exists.
								</p>
								<Link
									href="/findings/sec-02"
									className="mono mt-4 inline-block border-b border-[var(--accent)]/50 pb-0.5 text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]"
								>
									The review, the fix, the test
								</Link>
							</div>
						)}

						{changed && result?.outcome !== "other" && (
							<p className="mono mt-3 text-[11px] text-[var(--ink-3)]">
								press send
							</p>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
