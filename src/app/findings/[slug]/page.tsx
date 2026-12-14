import { breadcrumbList, serializeJsonLd } from "@/lib/structured-data";
import { TWITTER_HANDLE } from "@/lib/site-metadata";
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

const BASE = "https://muhammadsayyid.vercel.app";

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

	const title = `${finding.id}: ${finding.name} | Muhammad Sayyid`;
	const url = `${BASE}/findings/${finding.slug}`;

	return {
		title,
		description: finding.summary,
		alternates: { canonical: url },
		openGraph: {
			title,
			description: finding.summary,
			url,
			siteName: "Muhammad Sayyid",
			type: "article",
			// The site's card shows the SEC-02 test, so only that finding may
			// carry it. A later finding without a card of its own shows none
			// rather than someone else's code.
			...(finding.id === exhibit.finding.id
				? {
						images: [
							{
								url: "/og-image.png",
								type: "image/png",
								width: 1200,
								height: 630,
								alt: `${finding.id}: ${finding.name}, the marked assertion from the regression test.`,
							},
						],
					}
				: {}),
		},
		twitter: {
			site: TWITTER_HANDLE,
			creator: TWITTER_HANDLE,
			card: finding.id === exhibit.finding.id ? "summary_large_image" : "summary",
			title,
			description: finding.summary,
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
	};

	return (
		<PageManager>
			{/* the homepage's room, one step back, so a write-up reads as the
			    same place rather than a second, flatter site */}
			<ParallaxScene variant="quiet" />
			<NavBar />

			<div className="mx-auto max-w-6xl px-6 pt-28 md:pt-32">
				<nav
					aria-label="Breadcrumb"
					className="mono flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]"
				>
					<Link href="/" className="inline-flex items-center transition-colors hover:text-[var(--ink-2)]">
						Home
					</Link>
					<span aria-hidden="true">/</span>
					<Link
						href="/findings"
						className="inline-flex items-center transition-colors hover:text-[var(--ink-2)]"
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

			<div className="mx-auto max-w-6xl px-6 pb-20 md:pb-24">
				<Link
					href="/findings"
					className="mono group inline-flex items-center gap-2 text-[11px] text-[var(--ink-3)] transition-colors hover:text-[var(--accent)]"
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
