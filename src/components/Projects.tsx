"use client";
import { Terminal, Shield, Code, Database, Globe, Layers, Bug } from "lucide-react";
import SectionHeader from "./SectionHeader";

type Project = {
	icon: React.ElementType;
	title: string;
	desc: string;
	bullets?: string[];
	link?: string;
	tags: string[];
	stats?: { value: string; label: string }[];
};

const projects: Project[] = [
	{
		icon: Shield,
		stats: [
			{ value: "06", label: "findings" },
			{ value: "03", label: "critical" },
			{ value: "03", label: "high" },
		],
		title: "DVBank: REST API Vulnerability Assessment",
		desc: "Vulnerability assessment of a banking application's REST API that a four-person team built as an assessment target.",
		bullets: [
			"6 findings, 3 critical and 3 high (WPT-001 to WPT-006): missing JWT signature verification (CWE-347), a password-reset account takeover, and stored XSS through an SVG upload",
			"Owned the vulnerability assessment and severity-rating phase for a four-person team",
			"The report carries the methodology, the CVSS ratings and a proof-of-concept request per finding; shared on request",
		],
		tags: ["Burp Suite Professional", "JWT", "IDOR", "OWASP API Top 10"],
	},
	{
		icon: Code,
		title: "DEPI Capstone: Banking Transaction System",
		desc: "Java 21 / Spring Boot 3.5 transaction system. I ran the security review of the codebase before merge.",
		bullets: [
			"Caught missing ownership checks on the withdraw and transfer endpoints (broken object-level authorization)",
			"Found a passwordHash leak in an admin endpoint, plus an account-enumeration oracle in the close endpoint's status codes",
			"Every finding went into the regression suite so a fix could not silently regress",
		],
		tags: ["Java 21", "Spring Boot 3.5", "Secure Code Review", "BOLA"],
	},
	{
		icon: Globe,
		title: "Authorized Black-Box Test: WordPress/WooCommerce",
		desc: "I conducted an authorized black-box penetration test of a WordPress/WooCommerce e-commerce app.",
		bullets: [
			"Confirmed two CORS misconfigurations with proof-of-concept requests",
			"Documented both findings in a security assessment report",
		],
		tags: ["Burp Suite Professional", "Manual Testing"],
	},
	{
		icon: Bug,
		title: "Mass Assignment Lab: OWASP API #6",
		desc: "An intentionally vulnerable Express API showing how mass assignment escalates a customer to admin, and the whitelist that closes it.",
		bullets: [
			"The profile endpoint merged the whole request body with Object.assign, so adding \"role\": \"admin\" to a PATCH escalated a normal user to admin in one request",
			"The fix binds only name and email, so the same request comes back with role untouched",
			"Authenticated with a valid JWT throughout: the flaw is which fields get bound, not a broken token check",
		],
		link: "https://github.com/M07ammadSayed/mass-assignment-lab",
		tags: ["Node.js", "Express", "JWT", "OWASP API Top 10"],
	},
	{
		icon: Layers,
		title: "Hardened Node.js Runtime",
		desc: "Secure containerization workflow for a Node.js application, focusing on attack surface reduction.",
		bullets: [
			"Migrated to Alpine Linux, reducing image size by 83% and minimizing CVEs",
			"Prevented privilege escalation by running containers as non-root",
			"Integrated Trivy for automated vulnerability detection",
			"A Jenkinsfile gates the image with Trivy, failing the build on HIGH or CRITICAL findings before it can be pushed",
			"Configured Express.js security middleware (helmet, rate limiting, sanitization)",
		],
		link: "https://github.com/M07ammadSayed/secure-node-docker-lab",
		tags: ["Docker", "Trivy", "Linux", "Node.js"],
	},
	{
		icon: Database,
		title: "The Wild Oasis (Hotel System)",
		desc: "Based on Jonas Schmedtmann's course project; extended with a security-focused layer.",
		bullets: [
			"Implemented RBAC via Supabase and applied strict input validation",
			"Developed a secure React SPA with efficient state management",
		],
		tags: ["React.js", "Supabase", "React Query"],
	},
	{
		icon: Terminal,
		title: "WorldWise (Travel App)",
		desc: "Based on Jonas Schmedtmann's course project; extended with API and data-exposure security hardening.",
		bullets: [
			"Secured user routes and sanitized third-party API inputs to prevent vulnerabilities",
			"Managed global state securely via Context API to avoid data exposure",
		],
		tags: ["React.js", "Context API", "CSS Modules"],
	},
];

export default function Projects() {
	const [flagship, second, ...rest] = projects;

	return (
		<section
			id="projects"
			className="relative z-10 mx-auto max-w-6xl px-6 pt-8 pb-16 md:pt-10 md:pb-24"
		>
			<SectionHeader
				icon={Code}
				label="Projects"
				title="Featured Projects"
				meta={`${projects.length} projects`}
				desc="Seven builds and assessments, from a banking-system review with three critical findings to a hardened Node.js service."
			/>

			{/* The strongest assessment, at full width: the report numbers are
			    read before any sentence is. */}
			<article className="border border-[var(--hairline)] bg-[var(--panel)]">
				<div className="border-b border-[var(--hairline)] px-6 py-4 md:px-8">
					<span className="label">Flagship assessment</span>
				</div>

				<div className="px-6 py-6 md:px-8 md:py-7">
					<h3 className="max-w-2xl text-[1.35rem] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--ink)] md:text-[1.6rem]">
						{flagship.title}
					</h3>
					<p className="mt-3 max-w-2xl text-[15px] leading-[1.6] text-[var(--ink-2)]">
						{flagship.desc}
					</p>

					{flagship.stats && (
						<dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-y border-[var(--hairline)] py-5">
							{flagship.stats.map((stat) => (
								<div key={stat.label}>
									<dt className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
										{stat.label}
									</dt>
									<dd className="m-0 mt-1 font-mono text-[1.75rem] leading-none text-[var(--accent)]">
										{stat.value}
									</dd>
								</div>
							))}
						</dl>
					)}

					<ul className="m-0 mt-5 grid list-none gap-2 p-0 md:grid-cols-2 md:gap-x-10">
						{flagship.bullets?.map((bullet) => (
							<li key={bullet} className="flex gap-2.5 text-[15px] leading-[1.6] text-[var(--ink-2)]">
								<span aria-hidden="true" className="mono mt-[1px] shrink-0 text-[var(--accent)]">
									—
								</span>
								<span>{bullet}</span>
							</li>
						))}
					</ul>
				</div>

				<div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--hairline)] px-6 py-3 md:px-8">
					{flagship.tags.map((tag) => (
						<span key={tag} className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
							{tag}
						</span>
					))}
				</div>
			</article>

			{/* The second assessment keeps its evidence, at a step down in size:
			    its findings sit beside the claim rather than under it. */}
			<article className="mt-6 border border-[var(--hairline)] bg-[var(--panel)] md:mt-8">
				{/* On a phone the card ends on its tags, the way the flagship does;
				    at 1440 the tags sit under the sentence, beside the evidence. */}
				<div className="grid gap-y-5 px-6 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-x-10 md:gap-y-3 md:px-8 md:py-7">
					<div className="md:col-start-1 md:row-start-1">
						<h3 className="text-[1.05rem] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--ink)] md:text-[1.15rem]">
							{second.title}
						</h3>
						<p className="mt-2 text-[15px] leading-[1.6] text-[var(--ink-2)]">
							{second.desc}
						</p>
					</div>
					<ul className="m-0 list-none space-y-2 p-0 md:col-start-2 md:row-span-2 md:row-start-1">
						{second.bullets?.map((bullet) => (
							<li key={bullet} className="flex gap-2.5 text-[15px] leading-[1.6] text-[var(--ink-2)]">
								<span aria-hidden="true" className="mono mt-[1px] shrink-0 text-[var(--accent)]">
									—
								</span>
								<span>{bullet}</span>
							</li>
						))}
					</ul>
					<div className="flex flex-wrap gap-x-3 gap-y-1 md:col-start-1 md:row-start-2">
						{second.tags.map((tag) => (
							<span key={tag} className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
								{tag}
							</span>
						))}
					</div>
				</div>
			</article>

			{/* The rest as an index: a title to scan, a sentence to place it. */}
			<ul className="m-0 mt-8 list-none border-t border-[var(--hairline)] p-0">
				{rest.map((project) => (
					<li
						key={project.title}
						className={
							"border-b " +
							(project.link
								? "group border-[var(--hairline)] transition-colors duration-300 hover:border-[var(--hairline-2)]"
								: "border-[var(--hairline)]")
						}
					>
						<div className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
							<h3 className="text-[15px] font-semibold leading-[1.35] tracking-[-0.01em] text-[var(--ink)] md:text-base">
								{project.link ? (
									<a
										href={project.link}
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex min-h-6 items-center underline decoration-[var(--hairline-2)] underline-offset-4 transition-colors hover:decoration-[var(--accent)] group-hover:decoration-[var(--accent)]"
									>
										{project.title}
									</a>
								) : (
									project.title
								)}
							</h3>
							<p className="m-0 text-[15px] leading-[1.7] text-[var(--ink-2)]">
								{project.desc}
							</p>
							<div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 md:col-span-2">
								{project.tags.map((tag) => (
									<span key={tag} className="mono text-[12px] uppercase tracking-[0.1em] text-[var(--ink-3)]">
										{tag}
									</span>
								))}
							</div>
						</div>
					</li>
				))}
			</ul>
		</section>
	);
}
