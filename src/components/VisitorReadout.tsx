"use client";

import { useEffect, useMemo, useState } from "react";

/**
 * The live read.
 *
 * Before the page says anything about Muhammad, it says what it can already
 * see about the person reading it: the city their connection resolves to,
 * their own clock, the device in their hand, the language their browser asks
 * for, the page they arrived from, the network they are on.
 *
 * Nothing is asked for and nothing is stored. There is no cookie, no
 * fingerprint and no request to our own server: every fragment but the city
 * is read from the browser already in front of them, and the city comes from
 * one lookup that keeps nothing.
 *
 * It is a strip above the hero, never an overlay: the page is readable from
 * the first frame and the scroll is never taken away. Under reduced motion
 * the line is simply there.
 */

const STEP_MS = 130;
const GEO_TIMEOUT_MS = 1800;

function deviceName(ua: string): string {
	if (/iPhone/.test(ua)) return "iPhone";
	if (/iPad/.test(ua)) return "iPad";
	if (/Android/.test(ua)) return "Android";
	if (/Macintosh/.test(ua)) return "Mac";
	if (/Windows/.test(ua)) return "Windows";
	if (/CrOS/.test(ua)) return "Chromebook";
	if (/Linux/.test(ua)) return "Linux";
	return "Desktop";
}

function browserName(ua: string): string {
	if (/Edg\//.test(ua)) return "Edge";
	if (/OPR\//.test(ua)) return "Opera";
	if (/Firefox\//.test(ua)) return "Firefox";
	if (/Chrome\//.test(ua)) return "Chrome";
	if (/Safari\//.test(ua)) return "Safari";
	return "Browser";
}

function sourceName(ref: string): string {
	if (!ref) return "";
	try {
		const host = new URL(ref).hostname.replace(/^www\./, "");
		if (/linkedin/.test(host)) return "from LinkedIn";
		if (/google\./.test(host)) return "from Google";
		if (/github/.test(host)) return "from GitHub";
		if (/(^|\.)x\.com$|twitter/.test(host)) return "from X";
		return `from ${host}`;
	} catch {
		return "";
	}
}

type Geo = { place: string; tz?: string };

async function lookupCity(): Promise<Geo | null> {
	const sources: {
		url: string;
		pick: (j: Record<string, unknown>) => Geo | null;
	}[] = [
		{
			url: "https://get.geojs.io/v1/ip/geo.json",
			pick: (j) => {
				const place = [j.city, j.country].filter(Boolean).join(", ");
				return place ? { place, tz: j.timezone as string } : null;
			},
		},
		{
			url: "https://ipwho.is/",
			pick: (j) => {
				if (j.success === false) return null;
				const place = [j.city, j.country].filter(Boolean).join(", ");
				const tz = (j.timezone as { id?: string } | undefined)?.id;
				return place ? { place, tz } : null;
			},
		},
	];

	for (const source of sources) {
		try {
			const ctrl = new AbortController();
			const timer = setTimeout(() => ctrl.abort(), GEO_TIMEOUT_MS);
			const res = await fetch(source.url, {
				signal: ctrl.signal,
				cache: "no-store",
			});
			clearTimeout(timer);
			if (!res.ok) continue;
			const found = source.pick(await res.json());
			if (found) return found;
		} catch {
			/* the next source, or no city fragment at all */
		}
	}
	return null;
}

function clock(tz?: string): string {
	const now = new Date();
	const options: Intl.DateTimeFormatOptions = {
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
	};
	try {
		return new Intl.DateTimeFormat("en-GB", {
			...options,
			timeZone: tz,
		}).format(now);
	} catch {
		return new Intl.DateTimeFormat("en-GB", options).format(now);
	}
}

export default function VisitorReadout() {
	const [mounted, setMounted] = useState(false);
	const [geo, setGeo] = useState<Geo | null>(null);
	const [shown, setShown] = useState(0);
	const [settled, setSettled] = useState(false);

	useEffect(() => {
		const reduced = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;

		/* One frame, so the strip is in the DOM before the fragments start
		   arriving and the first paint never waits on this. */
		const frame = requestAnimationFrame(() => {
			setMounted(true);
			if (reduced) {
				setShown(99);
				setSettled(true);
			}
		});

		let alive = true;
		lookupCity().then((found) => {
			if (alive && found) setGeo(found);
		});
		return () => {
			alive = false;
			cancelAnimationFrame(frame);
		};
	}, []);

	const parts = useMemo<string[]>(() => {
		if (typeof window === "undefined") return [];
		const ua = navigator.userAgent;
		const connection = (
			navigator as Navigator & {
				connection?: { effectiveType?: string; type?: string };
			}
		).connection;
		const net = connection?.type
			? connection.type === "wifi"
				? "on Wi-Fi"
				: `on ${connection.type}`
			: connection?.effectiveType
				? `on ${connection.effectiveType.toUpperCase()}`
				: "";

		return [
			geo?.place ? `Your connection says you are in ${geo.place}` : "",
			`it is ${clock(geo?.tz)} there`,
			`${deviceName(ua)}, ${browserName(ua)}`,
			navigator.language || "",
			sourceName(document.referrer),
			net,
		].filter(Boolean);
	}, [geo]);

	useEffect(() => {
		if (!mounted || shown >= 99) return;
		if (shown >= parts.length) {
			const done = setTimeout(() => setSettled(true), 260);
			return () => clearTimeout(done);
		}
		const step = setTimeout(() => setShown((n) => n + 1), STEP_MS);
		return () => clearTimeout(step);
	}, [mounted, shown, parts.length]);

	/* The line is one sentence, so a screen reader hears it as one sentence
	   however many fragments the eye sees arrive. */
	const sentence = parts.join(", ");

	return (
		<div className="visitor-readout mb-8 border-y border-[var(--hairline)] py-3">
			<p
				aria-label={sentence}
				className="mono text-[11px] leading-[1.7] tracking-[0.02em] text-[var(--ink-2)] sm:text-[12px]"
			>
				<span aria-hidden="true">
					{parts.map((part, i) => (
						<span
							key={part}
							className="transition-opacity duration-500"
							style={{ opacity: i < shown ? 1 : 0 }}
						>
							{i > 0 && (
								<span className="text-[var(--ink-3)]">
									{" · "}
								</span>
							)}
							{part}
						</span>
					))}
					{parts.length > 0 && (
						<span
							aria-hidden="true"
							className="ml-1 inline-block h-[1em] w-[6px] translate-y-[2px] bg-[var(--accent)] transition-opacity duration-500"
							style={{ opacity: settled ? 0 : 1 }}
						/>
					)}
				</span>
			</p>

			<p
				className="mt-1.5 max-w-2xl text-[12.5px] leading-[1.6] text-[var(--ink-2)] transition-opacity duration-700 sm:text-[13px]"
				style={{ opacity: settled ? 1 : 0 }}
			>
				Every site you open sees this. My job is making sure it cannot see
				anything it should not.
			</p>
		</div>
	);
}
