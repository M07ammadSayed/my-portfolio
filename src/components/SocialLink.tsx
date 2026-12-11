export default function SocialLink({
	href,
	icon: Icon,
	label,
	large = false,
}: {
	href: string;
	icon: React.ElementType;
	label?: string;
	large?: boolean;
}) {
	// A hairline box and the accent on hover. No glow, no lift, no rounded
	// pill: the nav is a rule-and-label surface like the rest of the page.
	return (
		<a
			href={href}
			target="_blank"
			rel="me noopener noreferrer"
			aria-label={label || "Social Link"}
			title={label}
			className={`flex min-h-[44px] min-w-[44px] items-center justify-center text-[var(--ink-3)] transition-colors duration-200 hover:text-[var(--accent)] ${
				large
					? "border border-[var(--hairline)] p-3 hover:border-[var(--hairline-2)]"
					: "p-2"
			}`}
		>
			<Icon size={large ? 20 : 16} aria-hidden="true" />
		</a>
	);
}
