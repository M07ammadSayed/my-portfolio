"use client";
import { Shield, Code, Award } from "lucide-react";
import SectionHeader from "./SectionHeader";
import DrawIn from "./DrawIn";

const SKILL_CATEGORIES = [
	{
		title: "AppSec & Security",
		skills: [
			"Secure Code Review",
			"OWASP Top 10",
			"White-box Testing",
			"Vulnerability Management (Trivy)",
			"Burp Suite",
			"OWASP ZAP",
			"RBAC",
			"OWASP API Security Top 10",
			"JWT Security",
			"API Security Testing",
			"Broken object-level authorization (BOLA)",
			"SAST",
			"DAST",
			"Penetration Testing",
			"DevSecOps",
			"XSS",
			"SQLi",
			"CSRF",
			"IDOR",
			"SSRF",
			"Secure SDLC",
			"OAuth2",
			"Nmap",
		],
	},
	{
		title: "Tools & Infrastructure",
		skills: [
			"Docker (Security)",
			"Linux (Bash)",
			"Git/GitHub",
			"Postman",
			"CI/CD Security",
		],
	},
	{
		title: "Backend Development",
		skills: [
			"Node.js",
			"NestJS",
			"Express.js",
			"Java",
			"Supabase",
			"MongoDB",
			"PostgreSQL",
			"Python (Basics)",
		],
	},
	{
		title: "Frontend Development",
		skills: [
			"React.js",
			"Next.js",
			"Redux Toolkit",
			"Tailwind CSS",
			"React Query",
			"Context API",
		],
	},
];

const CERTIFICATIONS = [
	{
		name: "Penetration Testing & Application Security (NTI / DEPI)",
		status: "Active",
		link: "https://drive.google.com/file/d/1DJmy6_Kx5-KeB3Fbd1EdybeNpvyuQqx8/view?usp=sharing",
	},
	{ name: "Burp Suite Certified Practitioner (BSCP)", status: "In Progress" },
	{
		name: "TryHackMe — Linux PrivEsc badge",
		status: "Earned",
		link: "https://tryhackme.com/Kyvex/badges/linux-privesc",
	},
];

const SKILL_COUNT = SKILL_CATEGORIES.reduce(
	(total, category) => total + category.skills.length,
	0,
);

export default function Skills() {
	return (
		<section
			id="skills"
			className="relative z-10 mx-auto max-w-6xl px-6 pt-8 pb-16 md:pt-10 md:pb-24"
		>
			<SectionHeader
				icon={Code}
				label="Skills"
				title="Skills & Technologies"
				meta={`${SKILL_CATEGORIES.length} categories · ${SKILL_COUNT} tools`}
				desc="Node.js and TypeScript daily, Java and Spring Boot by review, Burp Suite Pro for testing."
			/>

			<dl className="m-0 grid grid-cols-1 gap-x-14 gap-y-8 md:grid-cols-2">
				{SKILL_CATEGORIES.map((category, index) => (
					<DrawIn key={category.title} delay={index * 60}>
						<dt className="mono border-b border-[var(--hairline)] pb-2 text-[11px] uppercase tracking-[0.14em] text-[var(--ink-3)]">
							{category.title}
						</dt>
						<dd className="m-0 mt-3 text-[14px] leading-[1.85] text-[var(--ink-2)]">
							{category.skills.join(" · ")}
						</dd>
					</DrawIn>
				))}
			</dl>

			<div className="mt-14 md:mt-16">
				<SectionHeader
					icon={Award}
					label="Certifications"
					title="Certifications"
					level="md"
					meta={`${CERTIFICATIONS.length} certifications`}
				/>
				<ul className="m-0 list-none p-0">
					{CERTIFICATIONS.map((cert, index) => (
						<DrawIn key={cert.name} delay={index * 60}>
							<li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-[var(--hairline)] py-4">
								{cert.link ? (
									<a
										href={cert.link}
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex min-h-6 items-center text-[14px] text-[var(--ink)] underline decoration-[var(--hairline-2)] underline-offset-4 transition-colors hover:decoration-[var(--accent)]"
									>
										{cert.name}
									</a>
								) : (
									<span className="text-[14px] text-[var(--ink)]">
										{cert.name}
									</span>
								)}
								{cert.status && (
									<span
										className={
											"mono text-[11px] uppercase tracking-[0.13em] " +
											(cert.status === "Active"
												? "text-[var(--accent)]"
												: "text-[var(--ink-3)]")
										}
									>
										{cert.status}
									</span>
								)}
							</li>
						</DrawIn>
					))}
				</ul>
			</div>
		</section>
	);
}
