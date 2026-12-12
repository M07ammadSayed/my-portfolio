import metrics from "@/data/metrics.json";

const rows = [
	{
		label: "Contrast",
		value: metrics.contrast.toFixed(1) + ":1",
		detail: "lowest measured contrast across text and background colors, WCAG 2.1",
	},
	{
		label: "JS shipped",
		value: metrics.jsKb + " KiB",
		detail:
			"gzipped home-page scripts: " +
			metrics.jsFrameworkKb +
			" KiB framework, " +
			metrics.jsAppKb +
			" KiB app code",
	},
	{
		label: "CSS shipped",
		value: metrics.cssKb + " KiB",
		detail: "gzipped stylesheets in the build",
	},
];

/**
 * Build measurements, always visible. The numbers come from
 * src/data/metrics.json, which scripts/metrics.mjs writes from the build
 * output and the palette itself, and verifies again after the final build.
 */
export default function MetricsRail({
	className = "",
	compact = false,
}: {
	className?: string;
	compact?: boolean;
}) {
	return (
		<div className={"border border-[var(--hairline)] bg-[var(--panel)] " + className}>
			<div className="border-b border-[var(--hairline)] px-4 py-2.5">
				<span className="label">Measured at build</span>
			</div>
			<dl className="m-0">
				{rows.map((row) => (
					<div
						key={row.label}
						className="flex items-baseline justify-between gap-4 border-b border-[var(--hairline)] px-4 py-2.5 last:border-b-0"
					>
						<dt className="mono text-[11px] text-[var(--ink-3)]">
							{row.label}
							{!compact && (
								<span className="mt-0.5 block text-[11px] leading-[1.5]">
									{row.detail}
								</span>
							)}
						</dt>
						<dd className="mono m-0 shrink-0 text-[12px] text-[var(--ink)]">
							{row.value}
						</dd>
					</div>
				))}
			</dl>
			<div className="px-4 py-2.5">
				<p className="mono text-[11px] leading-[1.6] text-[var(--ink-3)]">
					{metrics.measuredAt} · {metrics.source}
				</p>
			</div>
		</div>
	);
}
