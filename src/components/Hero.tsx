"use client";
import { Github, Download, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import DigitalTitle from "@/components/DigitalTitle";
import { useRef, useState } from "react";

const ease = [0.25, 0.1, 0, 1] as const;

function MagneticWrapper({
	children,
	className = "",
}: {
	children: React.ReactNode;
	className?: string;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [position, setPosition] = useState({ x: 0, y: 0 });

	const handleMouse = (e: React.MouseEvent<HTMLDivElement>) => {
		if (!ref.current) return;
		const { clientX, clientY } = e;
		const { height, width, left, top } =
			ref.current.getBoundingClientRect();
		const middleX = clientX - (left + width / 2);
		const middleY = clientY - (top + height / 2);
		setPosition({ x: middleX * 0.3, y: middleY * 0.3 });
	};

	const reset = () => {
		setPosition({ x: 0, y: 0 });
	};

	const { x, y } = position;

	return (
		<motion.div
			ref={ref}
			onMouseMove={handleMouse}
			onMouseLeave={reset}
			animate={{ x, y }}
			transition={{
				type: "spring",
				stiffness: 150,
				damping: 15,
				mass: 0.1,
			}}
			className={className}
		>
			{children}
		</motion.div>
	);
}

export default function Hero() {
	return (
		<section
			id="about"
			className="relative pt-28 md:pt-40 pb-20 md:pb-28 px-6 flex flex-col items-center justify-center min-h-[100dvh] text-center z-10 overflow-hidden"
			aria-label="About Me"
		>
			<div className="absolute top-1/2 left-1/2 w-[600px] h-[600px] border border-[#06b6d4]/10 rounded-full animate-spin-slow pointer-events-none md:w-[800px] md:h-[800px] select-none"></div>
			<div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] border border-dashed border-[#06b6d4]/20 rounded-full animate-spin-reverse-slower pointer-events-none select-none"></div>

			{/* Name: the visitor should know who this is before reading the pitch */}
			<motion.p
				initial={{ opacity: 0, y: -12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, ease }}
				className="text-[11px] sm:text-xs md:text-sm font-mono font-semibold uppercase tracking-[0.3em] text-slate-200 mb-4 md:mb-7"
			>
				Muhammad Sayyid
			</motion.p>

			<motion.div
				initial={{
					opacity: 0,
					y: -20,
					filter: "blur(10px)",
					scale: 0.9,
				}}
				animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
				transition={{ duration: 0.8, delay: 0.1, ease }}
				className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#080810]/50 border border-[#06b6d4]/15 text-[#06b6d4] text-[11px] md:text-xs font-mono mb-7 md:mb-14 backdrop-blur-sm hover:bg-[#080810]/80 transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.08)] uppercase tracking-[0.15em]"
			>
				<span className="relative flex h-1.5 w-1.5 pointer-events-none select-none">
					<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#06b6d4] opacity-75 pointer-events-none select-none"></span>
					<span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#06b6d4] pointer-events-none select-none"></span>
				</span>
				Available for AppSec Roles
			</motion.div>

			{/* Main heading */}
			<motion.h1
				initial={{ opacity: 0, scale: 0.95, filter: "blur(15px)" }}
				animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
				transition={{ duration: 1, delay: 0.15, ease }}
				className="text-[2.25rem] sm:text-5xl md:text-7xl lg:text-[5.5rem] font-bold tracking-[-0.03em] mb-3 md:mb-4 relative z-10 leading-[1.05]"
			>
				Securing <br />
				<div className="relative inline-block mt-1">
					<span className="absolute -inset-3 bg-gradient-to-r from-[#ff6ec7] via-[#a855f7] to-[#06b6d4] opacity-15 blur-2xl rounded-full"></span>
					<DigitalTitle />
				</div>
				<span className="block text-slate-200 text-xl sm:text-2xl md:text-3xl lg:text-4xl font-normal mt-3 tracking-[-0.01em]">
					Applications
				</span>
			</motion.h1>

			<motion.p
				initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
				animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
				transition={{ duration: 0.8, delay: 0.35, ease }}
				className="text-[15px] md:text-base lg:text-lg text-slate-400 max-w-xl leading-[1.7] mb-8 md:mb-14 mt-5 md:mt-8"
			>
				<strong className="text-[#ffffff] font-semibold">
					Application Security Engineer
				</strong>{" "}
				working on API security across containerized and cloud-native
				environments. Experienced in threat modeling, secure code review,
				and hardening applications. My{" "}
				<span className="text-[#06b6d4] font-semibold glow-text">
					Full-Stack background
				</span>{" "}
				enables a deep understanding of application internals, from API
				design to deployment security.
			</motion.p>

			{/* CTAs */}
			<motion.div
				initial={{ opacity: 0, y: 40, filter: "blur(10px)" }}
				animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
				transition={{ duration: 0.8, delay: 0.55, ease }}
				className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto relative z-20"
			>
				<MagneticWrapper className="w-full sm:w-auto">
					<a
						href="/Muhammad_Sayyid_Resume.pdf?v=2"
						download="Muhammad_Sayyid_Resume.pdf"
						target="_blank"
						rel="me noopener noreferrer"
						aria-label="Download CV (PDF)"
						className="group relative px-7 py-3.5 bg-[#a855f7] text-slate-300 rounded-xl font-semibold text-sm overflow-hidden transition-all duration-200 hover:scale-[1.03] active:scale-95 shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] w-full sm:w-auto flex justify-center"
					>
						<div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:animate-shimmer" />
						<span className="flex items-center gap-2">
							<Download size={16} /> Download CV
						</span>
					</a>
				</MagneticWrapper>
				<MagneticWrapper className="w-full sm:w-auto">
					<a
						href="https://github.com/M07ammadSayed"
						target="_blank"
						rel="me noopener noreferrer"
						aria-label="GitHub Profile"
						className="px-7 py-3.5 bg-transparent text-slate-300 rounded-xl font-medium text-sm border border-slate-700/80 hover:border-slate-600 hover:text-white hover:bg-white/[0.03] transition-all duration-200 flex items-center justify-center gap-2 hover:scale-[1.03] active:scale-95 w-full sm:w-auto"
					>
						<Github size={16} /> View GitHub
					</a>
				</MagneticWrapper>
			</motion.div>

			{/* Scroll Indicator */}
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 1.8, duration: 1.2 }}
				className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20"
			>
				<motion.button
					onClick={() => {
						const el = document.getElementById("skills");
						if (el) el.scrollIntoView({ behavior: "smooth" });
					}}
					aria-label="Scroll to Skills section"
					className="flex flex-col items-center gap-1.5 text-slate-600 hover:text-slate-400 transition-colors duration-500 group p-2"
				>
					<span className="text-[9px] uppercase tracking-[0.25em] font-mono">
						Scroll
					</span>
					<motion.div
						animate={{ y: [0, 5, 0] }}
						transition={{
							duration: 2.5,
							repeat: Infinity,
							ease: "easeInOut",
						}}
					>
						<ChevronDown
							size={14}
							className="opacity-50 group-hover:opacity-80 transition-opacity"
						/>
					</motion.div>
				</motion.button>
			</motion.div>
		</section>
	);
}
