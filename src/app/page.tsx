import nextDynamic from "next/dynamic";
import PageManager from "@/components/PageManager";
import ParallaxScene from "@/components/ParallaxScene";
import NavBar from "@/components/NavBar";
import Findings from "@/components/Findings";
import { featured } from "@/data/walkthroughs";
import Link from "next/link";

const Hero = nextDynamic(() => import("@/components/Hero"), { ssr: true });
const AttackerConsole = nextDynamic(
	() => import("@/components/AttackerConsole"),
	{ ssr: true },
);
const Skills = nextDynamic(() => import("@/components/Skills"), { ssr: true });
const Experience = nextDynamic(() => import("@/components/Experience"), { ssr: true });
const FindingWalkthrough = nextDynamic(
	() => import("@/components/FindingWalkthrough"),
	{ ssr: true },
);
const Projects = nextDynamic(() => import("@/components/Projects"), {
	ssr: true,
});
const Footer = nextDynamic(() => import("@/components/Footer"), { ssr: true });

export default function Portfolio() {
	return (
		<PageManager>
			<ParallaxScene />
			<NavBar />
			<Hero />
			<AttackerConsole />
			<Skills />
			<Experience />
			<FindingWalkthrough finding={featured} permalink />
			<Findings />
			<Projects />
			<Footer />
			<div style={{ display: "none" }}>
				<Link href="/offline">Offline</Link>
			</div>
		</PageManager>
	);
}