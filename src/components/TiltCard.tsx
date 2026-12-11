"use client";
import React from "react";

/**
 * The card surface. It used to tilt with the pointer and carry a gradient
 * border; both read as decoration. A hairline and a single accent line on
 * hover carry the same hierarchy without moving under the reader.
 */
export default function TiltCard({
	children,
	className = "",
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={`relative border border-[var(--hairline)] bg-[var(--panel)] transition-colors duration-200 hover:border-[var(--hairline-2)] ${className}`}
		>
			{children}
		</div>
	);
}
