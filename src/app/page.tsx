import nextDynamic from "next/dynamic";
import PageManager from "@/components/PageManager";
import ParallaxScene from "@/components/ParallaxScene";
import NavBar from "@/components/NavBar";
import Findings from "@/components/Findings";
import TryIt from "@/components/TryIt";
import { featured } from "@/data/walkthroughs";
import Link from "next/link";

const HeroStageLive = nextDynamic(() => import("@/components/HeroStageLive"), { ssr: true });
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
			<main id="main">
				<HeroStageLive />
				<Skills />
				<Experience />
				<Projects />
				<FindingWalkthrough finding={featured} permalink />
				<TryIt />
				<Findings />
			</main>
			<Footer />
			<div style={{ display: "none" }}>
				<Link href="/offline">Offline</Link>
			</div>
		</PageManager>
	);
}