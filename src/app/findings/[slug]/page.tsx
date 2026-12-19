import { breadcrumbList, serializeJsonLd } from "@/lib/structured-data";
import {
	ARTICLE_PUBLISHED,
	CONTENT_UPDATED,
	OG_CARD_ALT,
	OG_CARD_PATH,
	TWITTER_HANDLE,
} from "@/lib/site-metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageManager from "@/components/PageManager";
import NavBar from "@/components/NavBar";
import ParallaxScene from "@/components/ParallaxScene";
import Footer from "@/components/Footer";
import FindingWalkthrough from "@/components/FindingWalkthrough";
import FindingArticle from "@/components/FindingArticle";
import DepiConsole from "@/components/DepiConsole";
import AttackerConsole from "@/components/AttackerConsole";
import { exhibit } from "@/data/exhibit";
import { allFindings, bySlug, featured, isWriteUp } from "@/data/walkthroughs";

const BASE = "https://www.muhammadsayyid.com";

/**
 * One finding's permanent page.
 *
 * The homepage walks through the featured finding inline; this is where that
 * finding, and every later one, actually lives. Both render the same
 * component from the same data, so the page can never be a staler copy of the
 * homepage: there is one write-up and two places that show it.
 */
export function generateStaticParams() {
	return allFindings.map((finding) => ({ slug: finding.slug }));
}

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
	params,
}: PageProps): Promise<Metadata> {
	const { slug } = await params;
	const finding = bySlug(slug);
	if (!finding) return {};

	// The class of defect leads: it is the phrase the page can actually be
	// found by, and the id is the site's own handle for it.
	const title = `${finding.name} (${finding.id}) | Muhammad Sayyid`;
	const url = `${BASE}/findings/${finding.slug}`;

	return {
		title,
		description: finding.summary,
		authors: [{ name: "Muhammad Sayyid", url: BASE }],
		alternates: { canonical: url },
		openGraph: {
			title,
			description: finding.summary,
			url,
			siteName: "Muhammad Sayyid",
			type: "article",
			locale: "en_US",
			// The test card belongs to the finding it quotes, so only SEC-02
			// carries it. Every other write-up unfurls with the portrait card
			// rather than with no image at all, which is what it used to do.
			images: [
				finding.id === exhibit.finding.id
					? {
							url: "/og-image.png",
							type: "image/png",
							width: 1200,
							height: 630,
							alt: `${finding.id}: ${finding.name}, the marked assertion from the regression test.`,
						}
					: {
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
			title,
			description: finding.summary,
			images: [
				{
					url: finding.id === exhibit.finding.id ? "/og-image.png" : OG_CARD_PATH,
					alt:
						finding.id === exhibit.finding.id
							? `${finding.id}: ${finding.name}, the marked assertion from the regression test.`
							: OG_CARD_ALT,
				},
			],
		},
	};
}

export default async function FindingPage({ params }: PageProps) {
	const { slug } = await params;
	const finding = bySlug(slug);
	if (!finding) notFound();

	const path = `/findings/${finding.slug}`;
	const url = `${BASE}${path}`;
	const breadcrumbs = breadcrumbList([
		{ name: "Home", path: "/" },
		{ name: "Findings", path: "/findings" },
		{ name: finding.id, path },
	]);
	const jsonLd = {
		"@context": "https://schema.org",
		"@type": ["Article", "TechArticle"],
		headline: `${finding.id}: ${finding.name}`,
		description: finding.summary,
		url,
		mainEntityOfPage: url,
		...(finding.id === exhibit.finding.id ? { image: `${BASE}/og-image.png` } : {}),
		author: {
			"@type": "Person",
			"@id": `${BASE}/#person`,
			name: "Muhammad Sayyid",
			url: BASE,
			jobTitle: "Application Security Engineer",
		},
		isPartOf: { "@id": `${BASE}/#website` },
		// A DateTime, not a date: Google rejects a bare date on both fields, which
		// is the same complaint the ProfilePage node got. Published is the commit
		// that put the write-up up; modified is the site's content time, because a
		// write-up's own words change with the rest of the site.
		datePublished: ARTICLE_PUBLISHED[finding.slug] ?? CONTENT_UPDATED,
		dateModified: CONTENT_UPDATED,
	};

	return (
		<PageManager>
			{/* the homepage's room, one step back, so a write-up reads as the
			    same place rather than a second, flatter site */}
			<ParallaxScene variant="quiet" />
			<NavBar />

			<div id="main" className="mx-auto max-w-6xl px-6 pt-28 md:pt-32">
				<nav
					aria-label="Breadcrumb"
					className="mono flex flex-wrap items-center gap-2 text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]"
				>
					<Link href="/" className="inline-flex min-h-6 items-center transition-colors hover:text-[var(--ink-2)]">
						Home
					</Link>
					<span aria-hidden="true">/</span>
					<Link
						href="/findings"
						className="inline-flex min-h-6 items-center transition-colors hover:text-[var(--ink-2)]"
					>
						Findings
					</Link>
					<span aria-hidden="true">/</span>
					<span className="text-[var(--ink-2)]">{finding.id}</span>
				</nav>
			</div>

			{/* The write-up itself. The headline inside it is this page's h1. */}
			{isWriteUp(finding) ? (
				<>
					{/* The write-up walks its own six beats, two findings at a time,
					    and keeps the whole article under them. */}
					<DepiConsole finding={finding} />
					<FindingArticle
						blocks={finding.article}
						id="write-up"
						title="The findings in full"
						reveal
					/>
				</>
			) : (
				<>
					<FindingWalkthrough
						finding={finding}
						level={1}
						followed={Boolean(finding.article)}
					/>

					{/* The long-form record under the console, for the finding that has
					    one. A finding without an article is still a whole page: the
					    console is the walkthrough, and this section simply is not there.
					    Its headings arrive as the reader reaches them, the same way the
					    write-up page's do. */}
					{finding.article ? (
						<FindingArticle blocks={finding.article} id="write-up" reveal />
					) : null}
				</>
			)}

			{/* The attacker console lives here, under the walkthrough, and only on
			    the finding it replays. A reader who has come this far has the
			    context to type a command; a visitor on the home page does not.
			    Same component, same simulation labels, same behaviour. */}
			{finding.slug === featured.slug ? <AttackerConsole /> : null}

			{/* The way out sits on the same seam as every other band: the
			    footer's own top padding carries it, 96 on a phone and 136 on a
			    wide screen, so the article ends where the rest of the site ends
			    instead of on a gap of its own. */}
			<div className="mx-auto max-w-6xl px-6 pb-0 md:pb-2">
				{/* The way back to the person, in the words a reader would use for
				    him. A write-up that only links to the other write-ups is a dead
				    end for anyone who arrived from a search for the defect. */}
				<p className="max-w-3xl text-[13px] leading-[1.7] text-[var(--ink-3)]">
					Written by{" "}
					<Link
						href="/"
						className="text-[var(--ink-2)] underline decoration-[var(--hairline-2)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
					>
						Muhammad Sayyid
					</Link>
					, an application security engineer working on API security and secure
					code review. The projects behind these findings are on the home page.
				</p>

				<Link
					href="/findings"
					className="mono group -mb-3 inline-flex min-h-6 items-center gap-2 text-[12px] text-[var(--ink-3)] transition-colors hover:text-[var(--accent)] md:-mb-1"
				>
					<span
						aria-hidden="true"
						className="transition-transform duration-300 group-hover:-translate-x-1"
					>
						←
					</span>
					All findings
				</Link>
			</div>

			<Footer />
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }}
			/>

			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
			/>
		</PageManager>
	);
}
