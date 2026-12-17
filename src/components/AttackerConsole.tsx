"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CornerDownLeft } from "lucide-react";
import { sec02Demo as D } from "@/data/walkthroughs/sec-02-demo";

/**
 * The attacker console.
 *
 * A visitor plays the attacker: they type a command, the simulated API answers,
 * and in two commands they are reading another customer's balance. Nothing here
 * is canned: the command parser decides what happens, unknown input is answered
 * as unknown, and the breach is a state the visitor caused, not a video.
 *
 * Every value is SEC-02's own (src/data/walkthroughs/sec-02-demo.ts, which the
 * walkthrough and the hero demo read too), so the site tells one story. The
 * endpoint, the account numbers, the balance and the error code are the review's
 * recorded ones; the console says on its face that it is a simulation and that
 * no request leaves the page.
 *
 * No backend, no fetch, no dependency beyond React: the API is this file.
 */

type Kind = "cmd" | "out" | "json" | "note" | "err" | "hit" | "help";

type Line = { kind: Kind; text: string; cmd?: string; desc?: string };

const INTRO: Line[] = [
	{ kind: "note", text: "simulated banking api · you are signed in as customer A" },
	{ kind: "note", text: "type `help`, or tap a command below." },
];

/**
 * The command list is a table on a wide screen and a stacked list on a phone:
 * a two-column layout wraps mid-phrase at 390, which is the width most people
 * will read this on.
 */
const HELP: { cmd: string; desc: string }[] = [
	{ cmd: "whoami", desc: "who the session belongs to" },
	{ cmd: "withdraw <accountNumber>", desc: "POST /api/v1/transactions/withdraw" },
	{ cmd: "help · clear · reset", desc: "this list, the log, the demo" },
];

const TONE: Record<Kind, string> = {
	cmd: "text-[var(--ink)]",
	out: "text-[var(--ink-2)]",
	json: "text-[var(--ink)]",
	note: "text-[var(--ink-3)]",
	err: "text-[var(--fail)]",
	hit: "text-[var(--accent)]",
	help: "text-[var(--ink-2)]",
};

const CMD_RE = /^\s*(\w+)\s*(.*)$/;

export default function AttackerConsole() {
	const [lines, setLines] = useState<Line[]>(INTRO);
	const [value, setValue] = useState("");
	const [phase, setPhase] = useState<"open" | "breached" | "fixed">("open");
	const log = useRef<HTMLDivElement | null>(null);
	const field = useRef<HTMLInputElement | null>(null);

	// The log keeps its own scroll, the page never moves.
	useEffect(() => {
		const el = log.current;
		if (el) el.scrollTop = el.scrollHeight;
	}, [lines, phase]);

	const say = (next: Line[]) => setLines((prev) => [...prev, ...next]);

	/** The vulnerable exchange, exactly as the review recorded it. */
	const vulnerable = (account: string): Line[] => [
		{ kind: "note", text: `${D.endpoint}` },
		{ kind: "note", text: `{"accountNumber": "${account}", "amountEgp": ${D.amount}}` },
		{ kind: "json", text: "HTTP/1.1 201 Created" },
		{
			kind: "json",
			text: `{"accountNumber": "${account}", "amountEgp": ${D.amount}, "balanceAfter": ${D.balance}, "currency": "${D.currency}"}`,
		},
		{ kind: "hit", text: `↑ customer B's balance. you are ${D.caller}.` },
	];

	/** The same request after the fix: one answer for "not yours" and "not there". */
	const patched = (account: string): Line[] => [
		{ kind: "note", text: `${D.endpoint}` },
		{ kind: "note", text: `{"accountNumber": "${account}", "amountEgp": ${D.amount}}` },
		{ kind: "json", text: "HTTP/1.1 404 Not Found" },
		{ kind: "json", text: `{"error": "${D.error}"}` },
		{ kind: "hit", text: "404, not 403. not yours and does not exist answer the same way." },
	];

	const withdraw = (args: string) => {
		const [account, amount] = args.split(/\s+/).filter(Boolean);
		if (!account) {
			say([{ kind: "err", text: "usage: withdraw <accountNumber>" }]);
			return;
		}
		if (account === D.callerAccount) {
			say([
				{ kind: "out", text: `${account} is your own account.` },
				{ kind: "note", text: "this simulation only replays the recorded cross-customer request." },
			]);
			return;
		}
		if (amount && amount.replace(",", ".") !== D.amount) {
			say([{ kind: "note", text: `one recorded amount: ${D.amount} ${D.currency}. running that.` }]);
		}
		if (account !== D.requestedAccount) {
			say([
				{ kind: "note", text: `${D.endpoint}` },
				{ kind: "json", text: "HTTP/1.1 404 Not Found" },
				{ kind: "json", text: `{"error": "${D.error}"}` },
				{ kind: "note", text: "no such account. this one is not in the demo." },
			]);
			return;
		}
		if (phase === "fixed") {
			say(patched(account));
			return;
		}
		say(vulnerable(account));
		setPhase("breached");
	};

	const run = (raw: string) => {
		const text = raw.trim();
		if (!text) return;
		setValue("");
		const m = text.match(CMD_RE);
		const name = (m?.[1] ?? "").toLowerCase();
		const args = (m?.[2] ?? "").trim();

		if (name !== "clear") say([{ kind: "cmd", text }]);

		switch (name) {
			case "help":
				say(HELP.map((entry) => ({ kind: "help" as const, text: "", cmd: entry.cmd, desc: entry.desc })));
				break;
			case "whoami":
				say([{ kind: "out", text: `${D.caller} · ${D.callerAccount} · session valid` }]);
				break;
			case "withdraw":
				withdraw(args);
				break;
			case "fix":
			case "patched":
				say([{ kind: "note", text: "the handler now compares the account's owner to the caller." }]);
				break;
			case "clear":
				setLines([]);
				break;
			case "reset":
				setLines(INTRO);
				setPhase("open");
				break;
			default:
				say([
					{ kind: "err", text: `unknown command: ${name || text}` },
					{ kind: "note", text: "type `help`." },
				]);
		}
	};

	const applyFix = () => {
		if (phase === "fixed") return;
		setPhase("fixed");
		say([
			{ kind: "note", text: "→ the handler resolves the caller, loads the account, and verifies the owner first." },
			{ kind: "cmd", text: `withdraw ${D.requestedAccount}` },
			...patched(D.requestedAccount),
		]);
	};

	const chips =
		phase === "open"
			? ["help", "whoami", `withdraw ${D.requestedAccount}`]
			: ["reset"];

	return (
		<section
			id="attack"
			aria-label="Attacker console"
			className="relative z-10 px-6 pb-16 md:pb-24"
		>
			<div className="mx-auto max-w-6xl">
				<div className="mb-8 md:mb-10">
					<span className="label">Simulation · synthetic data</span>
					<h2 className="mt-3 text-[clamp(1.55rem,3.1vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]">
						You are the attacker.
					</h2>
					<p className="mt-4 max-w-2xl text-[14px] leading-[1.7] text-[var(--ink-2)] md:text-[15px]">
						Two commands and you are reading another customer&apos;s balance
						out of this API. It is the SEC-02 finding, replayed in your
						browser. Nothing is sent anywhere and no account here is real.
					</p>
				</div>

				<div
					data-install-avoid=""
					className="border border-[var(--hairline)] bg-[var(--panel)]"
				>
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[var(--hairline)] px-4 py-2.5">
						<span className="mono text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
							terminal · customer a
						</span>
						<span className="mono ml-auto border border-[var(--hairline-2)] px-2 py-0.5 text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)]">
							simulation
						</span>
					</div>

					<div
						ref={log}
						role="log"
						aria-live="polite"
						aria-label="Console output"
						className="mono max-h-[19rem] min-h-[11rem] overflow-y-auto overscroll-contain px-4 py-3 text-[11.5px] leading-[1.75] md:max-h-[17rem] md:text-[12px]"
					>
						{lines.map((line, i) => (
							<div key={i} className={TONE[line.kind]}>
								{line.kind === "cmd" ? (
									<span>
										<span className="text-[var(--accent)]">$ </span>
										{line.text}
									</span>
								) : line.kind === "help" ? (
									<div className="flex flex-col md:flex-row md:gap-4">
										<span className="text-[var(--ink)] md:w-[19rem] md:shrink-0">
											{line.cmd}
										</span>
										<span className="pl-4 text-[var(--ink-3)] [overflow-wrap:anywhere] md:pl-0">
											{line.desc}
										</span>
									</div>
								) : (
									<span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{line.text}</span>
								)}
							</div>
						))}
					</div>

					{phase !== "open" ? (
						<div className="draw-in-now border-t border-[var(--hairline)] bg-[var(--panel-2)] px-4 py-4">
							{phase === "breached" ? (
								<>
									<p className="mono text-[11px] uppercase tracking-[0.13em] text-[var(--accent)]">
										broken object-level authorization (BOLA)
									</p>
									<p className="mt-2 max-w-2xl text-[13px] leading-[1.65] text-[var(--ink-2)]">
										You authenticated as customer A and the API handed you
										customer B&apos;s balance. The endpoint checked who you
										were, then acted on the account number in the body.
										Nothing compared the two, so every account in the system
										was reachable from this one request.
									</p>
									<button
										type="button"
										onClick={applyFix}
										className="mono mt-3 inline-flex min-h-11 items-center gap-2 border border-[var(--accent)] px-3 text-[11px] uppercase tracking-[0.13em] text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)]"
									>
										run it against the fixed handler
										<ArrowRight size={13} aria-hidden="true" />
									</button>
								</>
							) : (
								<>
									<p className="mono text-[11px] uppercase tracking-[0.13em] text-[var(--ink-3)]">
										after the fix
									</p>
									<p className="mt-2 max-w-2xl text-[13px] leading-[1.65] text-[var(--ink-2)]">
										The account number in the body is a key now, not an
										instruction. The handler loads the account and checks
										its owner against the caller before anything moves, and
										the answer is 404 rather than 403 so the endpoint cannot
										be used to test whether an account exists.
									</p>
								</>
							)}
						</div>
					) : null}

					<div className="flex flex-wrap gap-2 border-t border-[var(--hairline)] px-4 py-3">
						{chips.map((chip) => (
							<button
								key={chip}
								type="button"
								onClick={() => run(chip)}
								className="mono inline-flex min-h-11 items-center border border-[var(--hairline-2)] px-3 text-[11px] text-[var(--ink-2)] transition-colors hover:border-[var(--ink-3)] hover:text-[var(--ink)]"
							>
								{chip}
							</button>
						))}
					</div>

					<form
						onSubmit={(event) => {
							event.preventDefault();
							run(value);
						}}
						className="flex items-center gap-2 border-t border-[var(--hairline)] px-4 py-3"
					>
						<label htmlFor="attack-input" className="mono text-[11.5px] text-[var(--accent)]">
							$
						</label>
						<input
							id="attack-input"
							ref={field}
							value={value}
							onChange={(event) => setValue(event.target.value)}
							placeholder="withdraw ACC-B-0002"
							autoComplete="off"
							autoCapitalize="off"
							autoCorrect="off"
							spellCheck={false}
							enterKeyHint="send"
							className="mono min-h-8 min-w-0 flex-1 bg-transparent text-[12px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-3)]"
						/>
						<button
							type="submit"
							aria-label="Run command"
							className="mono inline-flex min-h-11 items-center gap-1.5 border border-[var(--hairline-2)] px-3 text-[11px] text-[var(--ink-2)] transition-colors hover:border-[var(--ink-3)] hover:text-[var(--ink)]"
						>
							run
							<CornerDownLeft size={12} aria-hidden="true" />
						</button>
					</form>

					<div className="border-t border-[var(--hairline)] px-4 py-2.5">
						<p className="text-[11px] leading-[1.6] text-[var(--ink-3)]">
							A simulation, built from the SEC-02 review. Account numbers and
							balances are synthetic, the API is this page, and no request
							leaves the browser. This site is not a banking API.
						</p>
					</div>
				</div>
			</div>
		</section>
	);
}
