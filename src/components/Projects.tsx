"use client";
import { Terminal, Shield, Code, Database, Globe, Layers } from "lucide-react";
import { motion } from "framer-motion";
import SectionHeader from "./SectionHeader";
import ProjectCard from "./ProjectCard";

const cardVariants = {
	hidden: { opacity: 0, y: 50, filter: "blur(6px)" },
	visible: (i: number) => ({
		opacity: 1,
		y: 0,
		filter: "blur(0px)",
		transition: {
			duration: 0.6,
			delay: i * 0.15,
			ease: [0.25, 0.1, 0.25, 1.0] as any,
		},
	}),
};

type Project = {
	icon: React.ElementType;
	color: "cyan" | "purple" | "blue";
	title: string;
	desc: string;
	bullets?: string[];
	link?: string;
	tags: string[];
};

const projects: Project[] = [
	{
		icon: Shield,
		color: "purple" as const,
		title: "DVBank: REST API Vulnerability Assessment",
		desc: "Vulnerability assessment of a banking application's REST API, built as a team assessment target.",
		bullets: [
			"6 findings, 3 critical and 3 high, including a JWT signature bypass, IDOR, stored XSS and business-logic flaws",
			"Owned the vulnerability assessment and severity-rating phase for a 4-person team",
		],
		tags: ["Burp Suite Professional", "JWT", "IDOR", "OWASP API Top 10"],
	},
	{
		icon: Code,
		color: "blue" as const,
		title: "DEPI Capstone: Banking Transaction System",
		desc: "Java 21 / Spring Boot 3.5 transaction system. I ran the security review of the codebase before merge.",
		bullets: [
			"Caught missing ownership checks on the withdraw and transfer endpoints (broken object-level authorization)",
			"Found a passwordHash leak in an admin endpoint, plus 403-vs-404 account enumeration",
			"Every finding went into the regression suite so a fix could not silently regress",
		],
		tags: ["Java 21", "Spring Boot 3.5", "Secure Code Review", "BOLA"],
	},
	{
		icon: Globe,
		color: "cyan" as const,
		title: "Black-Box Penetration Test: Live WordPress Site",
		desc: "Independent black-box penetration test of a live production WordPress-based website.",
		bullets: [
			"Identified and confirmed two high-severity CORS misconfigurations on Contact Form 7 endpoints",
			"Developed working PoC exploits demonstrating real-world exploitability",
			"Documented findings in a structured security assessment report",
		],
		tags: ["Burp Suite Professional", "Manual Testing"],
	},
	{
		icon: Layers,
		color: "purple" as const,
		title: "Hardened Node.js Runtime",
		desc: "Secure containerization workflow for a Node.js application, focusing on attack surface reduction.",
		bullets: [
			"Migrated to Alpine Linux, reducing image size by 83% and minimizing CVEs",
			"Prevented privilege escalation by running containers as non-root",
			"Integrated Trivy for automated vulnerability detection",
			"Configured Express.js security middleware (helmet, rate limiting, sanitization)",
		],
		link: "https://github.com/M07ammadSayed/secure-node-docker-lab",
		tags: ["Docker", "Trivy", "Linux", "Node.js"],
	},
	{
		icon: Database,
		color: "cyan" as const,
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
		color: "blue" as const,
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
			className="py-28 md:py-40 px-6 max-w-6xl mx-auto relative z-10"
		>
			<SectionHeader
				icon={Code}
				title="Featured Projects"
				desc="Security assessments and applications I've built and secured."
			/>
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
				{projects.map((project, index) => (
					<motion.div
						key={project.title}
						custom={index}
						variants={cardVariants}
						initial="hidden"
						whileInView="visible"
						viewport={{ once: true, margin: "-10%" }}
						className="h-full"
					>
						<ProjectCard {...project} />
					</motion.div>
				))}
			</div>
		</section>
	);
}
