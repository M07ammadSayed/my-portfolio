"use client";
import { Briefcase } from "lucide-react";
import SectionHeader from "./SectionHeader";
import DrawIn from "./DrawIn";

const services = [
	{
		title: "API Security Assessment",
		description:
			"Testing of REST and GraphQL APIs against the OWASP API Top 10: broken object-level authorization (BOLA), broken authentication, and data exposure.",
	},
	{
		title: "Secure Code Review",
		description:
			"Static analysis of Node.js, Next.js and React codebases, tracing each finding to the line that causes it.",
	},
	{
		title: "Web App Pentesting",
		description:
			"Black-box assessment of live applications, with proof-of-concept exploits and remediation guidance.",
	},
];

const notes = [
	{
		label: "Consulting focus",
		body: "I offer API security assessments and secure code reviews.",
	},
	{
		label: "Applied security work",
		body: "My independent security work includes an authorized black-box penetration test of a WordPress/WooCommerce e-commerce app.",
	},
	{
		label: "Clients",
		body: "Startups, small companies and individuals.",
	},
];

/** Two programmes, two subjects: they are listed apart because they are not the same training. */
const training = [
	{ name: "DEPI", subject: "Software Testing", period: "Jul 2026 – Dec 2026" },
	{
		name: "NTI",
		subject: "Penetration Testing and Application Security",
		period: "Sep 2026 – Oct 2026",
	},
];

export default function Experience() {
	return (
		<section
			id="experience"
			data-install-avoid=""
			className="pt-8 pb-16 md:pt-10 md:pb-24 px-6 max-w-6xl mx-auto relative z-10"
		>
			<SectionHeader
				icon={Briefcase}
				label="Experience"
				title="Professional Experience"
				meta="Since 2024"
				desc="Two years of independent API and application security work, for startups, small companies and individuals."
			/>

			<DrawIn className="mt-12">
				<div className="border border-[var(--hairline)] bg-[var(--panel)]">
					<div className="flex flex-col gap-3 px-6 py-6 md:flex-row md:items-baseline md:justify-between md:px-8">
						<h3 className="text-[1.15rem] font-semibold tracking-tight text-[var(--ink)]">
							Independent AppSec Consultant
						</h3>
						<span className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--accent)]">
							2024 — Present
						</span>
					</div>

					<div className="border-t border-[var(--hairline)]">
						<p className="label px-6 pt-5 pb-4 md:px-8">
							Direct service offerings
						</p>
						<div className="grid grid-cols-1 border-t border-[var(--hairline)] md:grid-cols-3">
							{services.map((service, idx) => (
								<div
									key={service.title}
									className={
										"px-6 py-5 md:px-8" +
										(idx > 0
											? " border-t border-[var(--hairline)] md:border-l md:border-t-0"
											: "")
									}
								>
									<h4 className="text-[1rem] font-medium text-[var(--ink)]">
										<span className="mr-2 text-[var(--accent)]">–</span>
										{service.title}
									</h4>
									<p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--ink-2)]">
										{service.description}
									</p>
								</div>
							))}
						</div>
					</div>

					<div className="grid grid-cols-1 border-t border-[var(--hairline)] md:grid-cols-3">
						{notes.map((note, idx) => (
							<div
								key={note.label}
								className={
									"px-6 py-5 md:px-8" +
									(idx > 0
										? " border-t border-[var(--hairline)] md:border-l md:border-t-0"
										: "")
								}
							>
								<p className="label">{note.label}</p>
								<p className="mt-2 text-[0.9375rem] leading-[1.6] text-[var(--ink-2)]">
									{note.body}
								</p>
							</div>
						))}
					</div>
				</div>
			</DrawIn>

			<DrawIn className="mt-6" delay={60}>
				<div className="border border-[var(--hairline)] bg-[var(--panel)]">
					<p className="label px-6 pt-5 pb-4 md:px-8">Training</p>
					<ul className="border-t border-[var(--hairline)]">
						{training.map((t, idx) => (
							<li
								key={t.name}
								className={
									"flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 py-4 md:px-8" +
									(idx > 0 ? " border-t border-[var(--hairline)]" : "")
								}
							>
								<span className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-2)]">
									{t.name} — {t.subject}
								</span>
								<span className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
									{t.period}
								</span>
							</li>
						))}
					</ul>
				</div>
			</DrawIn>
		</section>
	);
}
