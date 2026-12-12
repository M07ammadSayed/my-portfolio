"use client";
import { Github, Linkedin, Mail, Phone, MessageCircle } from "lucide-react";
import DrawIn from "./DrawIn";
import MetricsRail from "./MetricsRail";
import InstallPrompt from "./InstallPrompt";

const EMAIL = "msayed.ms2005@gmail.com";
const MAILTO = "mailto:" + EMAIL + "?subject=Contact%20from%20Portfolio";
const PHONE = "+201068461815";
const WHATSAPP = "https://wa.me/201068461815";

const channels = [
	{ href: "tel:" + PHONE, icon: Phone, label: PHONE, note: "Call" },
	{ href: MAILTO, icon: Mail, label: EMAIL, note: "Email" },
	{ href: WHATSAPP, icon: MessageCircle, label: "WhatsApp", note: "Message" },
	{
		href: "https://github.com/M07ammadSayed",
		icon: Github,
		label: "github.com/M07ammadSayed",
		note: "Code",
	},
	{
		href: "https://www.linkedin.com/in/muhammad-sayyid/",
		icon: Linkedin,
		label: "linkedin.com/in/muhammad-sayyid",
		note: "Profile",
	},
];

export default function Footer() {
	return (
		<footer id="contact" className="relative z-20 mx-auto max-w-6xl px-6 pb-[max(4rem,env(safe-area-inset-bottom))] pt-24 md:pt-32">
			<div className="rule" />
			<div className="mt-14 grid gap-12 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
				<DrawIn>
					<span className="label">Get in touch</span>
					<h2 className="mt-3 text-[clamp(1.7rem,3.4vw,2.7rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--ink)]">
						Let&apos;s talk AppSec.
					</h2>
					<p className="mt-4 max-w-md text-[14px] leading-[1.7] text-[var(--ink-2)]">
						Open to application security roles. I find the
						vulnerabilities before attackers do, and I leave the fix
						and the test behind.
					</p>

					<ul className="m-0 mt-8 list-none p-0">
						{channels.map((channel) => (
							<li key={channel.label}>
								<a
									href={channel.href}
									target={channel.href.startsWith("http") ? "_blank" : undefined}
									rel={channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
									className="group flex items-center gap-3 border-b border-[var(--hairline)] py-3 transition-colors hover:border-[var(--hairline-2)]"
								>
									<channel.icon
										size={14}
										aria-hidden="true"
										className="shrink-0 text-[var(--ink-3)] transition-colors group-hover:text-[var(--accent)]"
									/>
									<span className="mono text-[12px] text-[var(--ink)]">
										{channel.label}
									</span>
									<span className="label ml-auto">
										{channel.note}
									</span>
								</a>
							</li>
						))}
					</ul>
				</DrawIn>

				<DrawIn delay={100}>
					<MetricsRail />
					<p className="mono mt-4 text-[10px] leading-[1.7] text-[var(--ink-3)]">
						The three figures in the rail above are measured from the
						build. Nothing there is typed in by hand.
					</p>
				</DrawIn>
			</div>

			<InstallPrompt />

			<div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
				<p className="mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-3)]">
					© {new Date().getFullYear()} Muhammad Sayyid
				</p>
				<p className="mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-3)]">
					Next.js · deployed on Vercel
				</p>
			</div>
		</footer>
	);
}
