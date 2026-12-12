import type { Metadata } from "next";
import OfflineClient from "./OfflineClient";

export const dynamic = "force-static";

export const metadata: Metadata = {
	title: "Offline | Muhammad Sayyid",
	description: null,
	robots: { index: false },
	alternates: { canonical: null },
	openGraph: null,
	twitter: null,
};

export default function OfflinePage() {
	return <OfflineClient />;
}
