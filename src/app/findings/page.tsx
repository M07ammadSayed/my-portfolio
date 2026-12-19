import { breadcrumbList, serializeJsonLd } from "@/lib/structured-data";
import { OG_CARD_ALT, OG_CARD_PATH, TWITTER_HANDLE } from "@/lib/site-metadata";
import type { Metadata } from "next";
import Link from "next/link";
import PageManager from "@/components/PageManager";
import NavBar from "@/components/NavBar";
import ParallaxScene from "@/components/ParallaxScene";
import Footer from "@/components/Footer";
import FindingCard from "@/components/FindingCard";
import ClosedFindings from "@/components/ClosedFindings";
import counts from "@/data/findings";
import { allFindings } from "@/data/walkthroughs";

const BASE = "https://www.muhammadsayyid.com";

const TITLE = "Security Findings: API & Code Review Write-ups | Muhammad Sayyid";
const breadcrumbs = breadcrumbList([
	{ name: "Home", path: "/" },
	{ name: "Findings", path: "/findings" },
]);
const DESCRIPTION =
	"Code review and penetration test findings written up in full: the request, the missing check, the fix, and the test that holds it. By Muhammad Sayyid.";

export const metadata: Metadata = {
	title: TITLE,
	description: DESCRIPTION,
	alternates: { canonical: `${BASE}/findings` },
	openGraph: {
		title: TITLE,
		description: DESCRIPTION,
		url: `${BASE}/findings`,
		siteName: "Muhammad Sayyid",
		type: "website",
		// The root layout declares it; a page that replaces openGraph replaces
		// this with it, and these two pages were shipping no locale at all.
		locale: "en_US",
		images: [
			{
				url: OG_CARD_PATH,
				type: "image/jpeg",
				width: 1200,
				height: 630,
				alt: OG_CARD_ALT,
			},
		],
	},
	twitter: {
		site: TWITTER_HANDLE,
		creator: TWITTER_HANDLE,
		card: "summary_large_image",
		title: TITLE,
		description: DESCRIPTION,
		images: [
			{
				url: OG_CARD_PATH,
				alt: OG_CARD_ALT,
			},
		],
	},
};

export default function FindingsIndex() {
	const unwritten = Math.max(counts.closed - allFindings.length, 0);

	return (
		<PageManager>
			{/* the homepage's room, one step back, so following a card off the
			    homepage does not land the reader in a flatter site */}
			<ParallaxScene variant="quiet" />
			<NavBar />

			<div id="main" className="mx-auto max-w-6xl px-6 pt-28 md:pt-32">
				<nav
					aria-label="Breadcrumb"
					className="mono flex items-center gap-2 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]"
				>
					<Link href="/" className="inline-flex min-h-6 items-center transition-colors hover:text-[var(--ink-2)]">
						Home
					</Link>
					<span aria-hidden="true">/</span>
					<span className="text-[var(--ink-2)]">Findings</span>
				</nav>

				<p className="label mt-10">Findings</p>
				<h1 className="mt-3 text-[clamp(1.7rem,3.4vw,2.6rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--ink)]">
					Security findings, written up in full.
				</h1>
				<p className="mono mt-3 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
					{allFindings.length} of {counts.closed} closed findings have a page
				</p>
				<p className="mt-5 max-w-2xl text-[15px] leading-[1.7] text-[var(--ink-2)]">
					Each of these is a review of code I did not write. The write-up is
					the whole story of the finding: the request that carried it, the check
					that was missing, the fix, and the test that fails if it comes back.{" "}
					{unwritten > 0
						? `The other ${unwritten} were closed in the review that blocked the merge. They have no write-up yet, so they are listed below with the surface, the rating and the commit that closed each one.`
						: "All of them are here."}
				</p>

				<p className="mt-4 max-w-2xl text-[15px] leading-[1.7] text-[var(--ink-2)]">
					All of it is my own work:{" "}
					<Link
						href="/"
						className="text-[var(--ink)] underline decoration-[var(--hairline-2)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
					>
						Muhammad Sayyid
					</Link>
					, an application security engineer working on API security and secure
					code review.
				</p>

				<div
					className={
						"mt-10 " +
						(allFindings.length > 1 ? "grid gap-5 md:grid-cols-2" : "")
					}
				>
					{allFindings.map((finding) => (
						<FindingCard key={finding.slug} finding={finding} level={2} />
					))}
				</div>

				<ClosedFindings />

				<p className="mono mt-8 max-w-3xl text-[12px] leading-[1.7] text-[var(--ink-3)]">
					Account numbers, balances and payloads in the write-ups are
					synthetic, and each page says so where they appear.
				</p>
			</div>

			<Footer />
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }}
			/>
		</PageManager>
	);
}
