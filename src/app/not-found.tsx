import Link from "next/link";

export default function NotFound() {
	return (
		<main className="flex min-h-[100dvh] flex-col justify-center bg-[var(--ground)] px-6 py-24">
			<div className="mx-auto w-full max-w-2xl">
				<p className="label">404 · not found</p>
				<h1 className="mt-4 text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold tracking-[-0.02em] text-[var(--ink)]">
					This page does not exist.
				</h1>
				<p className="mt-4 max-w-md text-[15px] leading-[1.7] text-[var(--ink-2)]">
					The address you followed is not one of mine. Everything I have
					written up is on the home page.
				</p>
				<Link
					href="/"
					className="mono mt-8 inline-block border border-[var(--accent)] px-4 py-2.5 text-[0.72rem] uppercase tracking-[0.14em] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--ground)]"
				>
					Back to the home page
				</Link>
			</div>
		</main>
	);
}
