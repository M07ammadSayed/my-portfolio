import { serializeJsonLd } from "@/lib/structured-data";
import {
	CONTENT_UPDATED,
	NAME_ALTERNATES,
	OG_CARD_ALT,
	OG_CARD_PATH,
	PORTRAIT_URL,
	PROFILES,
	TWITTER_HANDLE,
} from "@/lib/site-metadata";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import ReadingProgress from "@/components/ReadingProgress";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";

const inter = Inter({
	subsets: ["latin"],
	display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
	subsets: ["latin"],
	display: "swap",
	variable: "--font-mono",
});

// One description, one wording, everywhere a link can be unfurled: the page
// meta, the Open Graph card and the Twitter card. Keep the three in step by
// reading DESCRIPTION, never by editing a copy of it.
const DESCRIPTION =
	"Application security engineer in Egypt. API security in cloud-native environments, secure code review of Node.js and Java.";

export const metadata: Metadata = {
	title: "Muhammad Sayyid | Application Security Engineer",
	description: DESCRIPTION,
	// The page says who wrote it, and the crawler is told it may show the
	// full snippet and a large preview: a profile page is the one kind of
	// page where the whole paragraph is the answer.
	authors: [{ name: "Muhammad Sayyid", url: "https://www.muhammadsayyid.com" }],
	creator: "Muhammad Sayyid",
	publisher: "Muhammad Sayyid",
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			"max-image-preview": "large",
			"max-snippet": -1,
			"max-video-preview": -1,
		},
	},
	applicationName: "Muhammad Sayyid",
	keywords: [
		"Application Security Engineer",
		"Muhammad Sayyid",
		"AppSec",
		"API Security",
		"Secure Code Review",
		"OWASP API Top 10",
		"Penetration Testing",
		"Node.js security",
		"DevSecOps",
	],
	metadataBase: new URL("https://www.muhammadsayyid.com"),
	openGraph: {
		title: "Muhammad Sayyid | Application Security Engineer",
		description: DESCRIPTION,
		url: "https://www.muhammadsayyid.com/",
		siteName: "Muhammad Sayyid",
		type: "website",
		// The home page is about a person, so its card is his face and his
		// name. The SEC-02 page keeps the annotated test, because that page is
		// about the test.
		images: [
			{
				url: OG_CARD_PATH,
				type: "image/jpeg",
				width: 1200,
				height: 630,
				alt: OG_CARD_ALT,
			},
		],
		locale: "en_US",
	},
	twitter: {
		card: "summary_large_image",
		title: "Muhammad Sayyid | Application Security Engineer",
		description: DESCRIPTION,
		images: [
			{
				url: OG_CARD_PATH,
				alt: OG_CARD_ALT,
			},
		],
		site: TWITTER_HANDLE,
		creator: TWITTER_HANDLE,
	},
	alternates: { canonical: "https://www.muhammadsayyid.com" },
	icons: {
		icon: [
			{ url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
			{ url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
		],
		other: [{ rel: "shortcut icon", url: "/favicon.ico" }],
		apple: [
			{
				url: "/apple-touch-icon.png",
				sizes: "180x180",
				type: "image/png",
			},
		],
	},
	verification: { google: "THFxf1VSo42NqnEMbGPsjkHxmLNUwef2LRZl8WWjO9w" },
	appleWebApp: { capable: true, statusBarStyle: "default", title: "<MS />" },
	category: "technology",
};

export const viewport: Viewport = {
	themeColor: "#0a0b0d",
	width: "device-width",
	initialScale: 1,
	viewportFit: "cover",
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const jsonLd = {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebSite",
				"@id": "https://www.muhammadsayyid.com/#website",
				url: "https://www.muhammadsayyid.com",
				name: "Muhammad Sayyid",
				description:
					"The portfolio of Muhammad Sayyid, an application security engineer: findings from code review and penetration testing, and the projects behind them.",
				inLanguage: "en",
				publisher: {
					"@id": "https://www.muhammadsayyid.com/#person",
				},
			},
			{
				"@type": "ProfilePage",
				"@id": "https://www.muhammadsayyid.com/#profile",
				url: "https://www.muhammadsayyid.com",
				inLanguage: "en",
				dateModified: CONTENT_UPDATED,
				mainEntity: {
					"@id": "https://www.muhammadsayyid.com/#person",
				},
			},
			{
				"@type": "Person",
				"@id": "https://www.muhammadsayyid.com/#person",
				name: "Muhammad Sayyid",
				givenName: "Muhammad",
				familyName: "Sayyid",
				additionalName: "Ahmad",
				// Every spelling of the name a person might search, so a search on
				// any of them lands on the same entity. The Latin variants cover the
				// transliterations an Egyptian name gets (Muhammad/Mohammed/Mohamed,
				// Sayyid/Sayed), the two- and three-part forms, the full four-part
				// name, and the Arabic. The handle is how the work is published.
				alternateName: NAME_ALTERNATES,
				url: "https://www.muhammadsayyid.com",
				jobTitle: "Application Security Engineer",
				knowsLanguage: ["ar", "en"],
				// Absolute, and square: this is the picture a knowledge panel or a
				// rich result reaches for when it shows a person.
				image: PORTRAIT_URL,
				sameAs: PROFILES,
				description:
					"Application Security Engineer working on API security across containerized and cloud-native environments. Experienced in secure code review and hardening of Node.js applications.",
				knowsAbout: [
					"Application Security",
					"API Security",
					"Cloud-Native Security",
					"Penetration Testing",
					"OWASP",
					"React.js",
					"Node.js",
					"Next.js",
					"Secure Code Review",
					"White-box Testing",
					"DevSecOps",
				],
			},
		],
	};

	return (
		<html lang="en" className="scroll-smooth">
			<head>
				<link
					rel="dns-prefetch"
					href="https://www.googletagmanager.com"
				/>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
				/>
				<link
					rel="manifest"
					href="/manifest.json"
					crossOrigin="use-credentials"
				/>
			</head>
			<body
				className={`${inter.className} ${jetbrainsMono.variable} bg-[var(--ground)] text-[var(--ink-2)] antialiased selection:bg-[var(--accent)]/30`}
				suppressHydrationWarning={true}
			>
				{/* Every page, console or not: how far down the reader is. */}
				<ReadingProgress />
				{children}
				<Analytics />
				<SpeedInsights />
				<ServiceWorkerRegister />
				<Script
					src="https://www.googletagmanager.com/gtag/js?id=G-WGWDPQMLKR"
					strategy="lazyOnload"
				/>
				{/* The GA4 config, as an element in the document rather than a
				    next/script child. next/script builds its inline children on
				    the client, so the policy that protects the page never sees
				    the text and cannot allow it by hash - it would be blocked,
				    and GA4 would silently stop counting. Written here, the
				    snippet is part of the prerendered HTML, so scripts/csp.mjs
				    hashes it with the rest and the browser runs it. gtag only
				    queues until gtag.js arrives, so this order is safe. */}
				<script
					id="google-analytics"
					dangerouslySetInnerHTML={{
						__html: `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-WGWDPQMLKR');`,
					}}
				/>
			</body>
		</html>
	);
}
