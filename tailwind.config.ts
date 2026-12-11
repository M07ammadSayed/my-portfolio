import type { Config } from "tailwindcss";

/**
 * The palette is not defined here. Every colour on the site is a CSS variable
 * declared in src/app/globals.css (--ground, --panel, --ink, --hairline,
 * --accent), which is what the metrics script measures contrast against.
 * This file only carries the content globs and the font variables so any tool
 * that reads a Tailwind config still finds a coherent one.
 */
const config: Config = {
	content: [
		"./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
		"./src/components/**/*.{js,ts,jsx,tsx,mdx}",
		"./src/app/**/*.{js,ts,jsx,tsx,mdx}",
	],
	theme: {
		extend: {
			fontFamily: {
				sans: ["var(--font-sans)"],
				mono: ["var(--font-mono)"],
			},
			colors: {
				ground: "var(--ground)",
				panel: "var(--panel)",
				"panel-2": "var(--panel-2)",
				ink: "var(--ink)",
				"ink-2": "var(--ink-2)",
				"ink-3": "var(--ink-3)",
				hairline: "var(--hairline)",
				"hairline-2": "var(--hairline-2)",
				accent: "var(--accent)",
			},
		},
	},
	plugins: [],
};

export default config;
