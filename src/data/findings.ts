/**
 * The DVBank REST API assessment, counted once.
 *
 * The hero states these numbers and the intro types them, and the project
 * card lists them as prose. They are one set of facts about one assessment,
 * so they live here and every surface reads this file: when a finding is
 * added or re-rated, one edit moves the whole page with it, and the terminal
 * cannot drift from the numbers the page actually claims.
 */
const findings = {
	/** Findings written up and closed against the assessment target. */
	closed: 6,
	/** Of those, how many were rated critical. */
	critical: 3,
	/** Of those, how many were rated high. */
	high: 3,
} as const;

export default findings;
