"use client";
import { Github, Linkedin, Mail, Phone, MessageCircle } from "lucide-react";
import DrawIn from "./DrawIn";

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
		<footer id="contact" data-scroll-avoid="" className="relative z-20 mx-auto max-w-6xl px-6 pb-[max(4rem,env(safe-area-inset-bottom))] pt-24 md:pt-32">
			<div className="rule" />
			<div className="mx-auto mt-14 max-w-xl text-center">
				<DrawIn>
					<span className="label">Get in touch</span>
					<h2 className="mt-3 text-[clamp(1.7rem,3.4vw,2.7rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--ink)]">
						Let&apos;s talk AppSec.
					</h2>
					<p className="mx-auto mt-4 max-w-md text-[14px] leading-[1.7] text-[var(--ink-2)]">
						Open to application security roles. The SEC-02 write-up shows
						the review, the fix and the test that holds it.
					</p>

					{/* The address is the whole point of this block, so it is the one
					    thing set large enough to read across a room and to copy
					    without aiming. The other channels sit under it as cards, each
					    with its value in full: a contact you have to hover to read is
					    a contact nobody uses. */}
					<a
						href={MAILTO}
						className="mono mt-8 inline-block border-b border-[var(--accent)]/30 pb-1 text-[clamp(0.95rem,1.9vw,1.3rem)] tracking-[-0.01em] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
					>
						{EMAIL}
					</a>

					<ul className="m-0 mx-auto mt-7 grid max-w-2xl list-none grid-cols-1 gap-3 p-0 text-left sm:grid-cols-2">
						{channels
							.filter((channel) => channel.note !== "Email")
							.map((channel) => (
								<li key={channel.label}>
									<a
										href={channel.href}
										target={channel.href.startsWith("http") ? "_blank" : undefined}
										rel={channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
										className="group flex h-full flex-col border border-[var(--hairline)] bg-[var(--panel)] px-4 py-4 transition-colors duration-300 hover:border-[var(--hairline-2)]"
									>
										<span className="flex items-center gap-2.5">
											<channel.icon
												size={17}
												aria-hidden="true"
												className="shrink-0 text-[var(--ink-3)] transition-colors duration-300 group-hover:text-[var(--accent)]"
											/>
											<span className="label">{channel.note}</span>
										</span>
										<span className="mono mt-2.5 break-words text-[12px] leading-[1.5] text-[var(--ink)]">
											{channel.label}
										</span>
									</a>
								</li>
							))}
					</ul>
				</DrawIn>
			</div>

			<div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
				{/* His name as his family writes it, once, in the one place a
				    bilingual page puts it. Letter-spacing is reset inside it:
				    tracking breaks the joins in Arabic script. */}
				<p className="mono text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
					© {new Date().getFullYear()} Muhammad Sayyid{" "}
					<span lang="ar" dir="rtl" className="tracking-normal">
						محمد سيد أحمد
					</span>
				</p>
				<p className="mono text-[11px] uppercase tracking-[0.15em] text-[var(--ink-3)]">
					Next.js · deployed on Vercel
				</p>
			</div>
		</footer>
	);
}
