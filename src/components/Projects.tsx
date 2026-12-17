"use client";
import { Terminal, Shield, Code, Database, Globe, Layers, Bug } from "lucide-react";
import SectionHeader from "./SectionHeader";
import ProjectCard from "./ProjectCard";
import DrawIn from "./DrawIn";

type Project = {
	icon: React.ElementType;
	title: string;
	desc: string;
	bullets?: string[];
	link?: string;
	tags: string[];
};

const projects: Project[] = [
	{
		icon: Shield,
		title: "DVBank: REST API Vulnerability Assessment",
		desc: "Vulnerability assessment of a banking application's REST API that a four-person team built as an assessment target.",
		bullets: [
			"6 findings, 3 critical and 3 high, in a written report (WPT-001 to WPT-006): a missing JWT signature verification (CWE-347), account takeover through a password-reset IDOR, IDOR on transaction history and receipts, stored XSS through an SVG upload and through the transaction description, and a negative-amount transfer",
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
				desc="Security assessments and applications I've built and secured."
			/>
			<div className="grid grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] md:grid-cols-2">
				{projects.map((project, index) => (
					<DrawIn key={project.title} delay={index * 70} className="h-full bg-[var(--ground)]">
						<ProjectCard {...project} />
					</DrawIn>
				))}
				{/* An odd card count leaves the last row half empty, and the grid's own
				    background would fill that cell with a hairline slab. One ground-
				    coloured cell keeps the row looking like a row. */}
				{projects.length % 2 === 1 && (
					<div aria-hidden="true" className="hidden bg-[var(--ground)] md:block" />
				)}
			</div>
		</section>
	);
}
