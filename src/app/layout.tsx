import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import InstallPrompt from "@/components/InstallPrompt";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { headers } from "next/headers";
import Script from "next/script";

const inter = Inter({
	subsets: ["latin"],
	display: "swap",
	variable: "--font-sans",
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
	"Application Security Engineer working on API security across containerized and cloud-native environments. Secure code review and hardening of Node.js applications, with the findings to show for it.";

export const metadata: Metadata = {
	title: "Muhammad Sayyid | Application Security Engineer",
	description: DESCRIPTION,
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
	metadataBase: new URL("https://muhammadsayyid.vercel.app"),
	openGraph: {
		title: "Muhammad Sayyid | Application Security Engineer",
		description: DESCRIPTION,
		url: "https://muhammadsayyid.vercel.app/",
		siteName: "Muhammad Sayyid",
		type: "website",
		images: [
			{
				url: "/og-image.png",
				width: 1200,
				height: 630,
				alt: "Muhammad Sayyid, Application Security Engineer: an annotated DVBank test with the failing assertion marked.",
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
				url: "/og-image.png",
				alt: "Muhammad Sayyid, Application Security Engineer: an annotated DVBank test with the failing assertion marked.",
			},
		],
		creator: "@M07ammad_Sayed",
	},
	alternates: { canonical: "https://muhammadsayyid.vercel.app" },
	robots: { index: true, follow: true },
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

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const headerList = await headers();
	const nonce = headerList.get("x-nonce") || "";

	const jsonLd = {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebSite",
				"@id": "https://muhammadsayyid.vercel.app/#website",
				url: "https://muhammadsayyid.vercel.app",
				name: "Muhammad Sayyid",
				publisher: {
					"@id": "https://muhammadsayyid.vercel.app/#person",
				},
			},
			{
				"@type": "ProfilePage",
				"@id": "https://muhammadsayyid.vercel.app/#profile",
				url: "https://muhammadsayyid.vercel.app",
				mainEntity: {
					"@id": "https://muhammadsayyid.vercel.app/#person",
				},
			},
			{
				"@type": "Person",
				"@id": "https://muhammadsayyid.vercel.app/#person",
				name: "Muhammad Sayyid",
				alternateName: "M07ammadSayed",
				url: "https://muhammadsayyid.vercel.app",
				image: "https://muhammadsayyid.vercel.app/icon.svg",
				jobTitle: "Application Security Engineer",
				sameAs: [
					"https://github.com/M07ammadSayed",
					"https://www.linkedin.com/in/muhammad-sayyid/",
				],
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
					nonce={nonce}
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
				/>
				<link
					rel="manifest"
					href="/manifest.json"
					crossOrigin="use-credentials"
				/>
				<meta name="apple-mobile-web-app-title" content="<MS />" />
				<meta name="application-name" content="Muhammad Sayyid" />
			</head>
			<body
				className={`${inter.className} ${jetbrainsMono.variable} bg-[var(--ground)] text-[var(--ink-2)] antialiased selection:bg-[var(--accent)]/30`}
				suppressHydrationWarning={true}
			>
				{children}
				<Analytics />
				<SpeedInsights />
				<InstallPrompt />
				<Script
					src="https://www.googletagmanager.com/gtag/js?id=G-WGWDPQMLKR"
					strategy="lazyOnload"
					nonce={nonce}
				/>
				<Script
					id="google-analytics"
					strategy="lazyOnload"
					nonce={nonce}
				>{`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', 'G-WGWDPQMLKR');
                `}</Script>
				<Script
					id="register-sw"
					strategy="afterInteractive"
					nonce={nonce}
				>{`
                    if ('serviceWorker' in navigator) {
                        window.addEventListener('load', function() {
                            navigator.serviceWorker.register('/sw.js').then(function(reg) {
                                reg.update();
                            }).catch(function(err) {
                                console.error('SW registration failed:', err);
                            });
                        });
                    }
                `}</Script>
			</body>
		</html>
	);
}
