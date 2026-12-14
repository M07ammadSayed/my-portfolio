/**
 * The DEPI capstone review, counted once.
 *
 * This tally is the code review of the banking API (PR #28 and the commits
 * that closed each finding), not the DVBank lab assessment: that one is a
 * separate piece of work with its own written report, WPT-001 to WPT-006, and
 * its own numbers on the DVBank card. The two are kept apart on purpose so a
 * reader can check each against its own source.
 *
 * The hero states these numbers and the intro types them, and the project
 * card lists them as prose. They are one set of facts about one assessment,
 * so they live here and every surface reads this file: when a finding is
 * added or re-rated, one edit moves the whole page with it, and the terminal
 * cannot drift from the numbers the page actually claims.
 *
 * The ratings are the repository's, not mine, wherever the repository rates
 * one: one Critical (the IDOR), four High, and one the review filed as
 * BLOCKING on no Critical/High scale. The counts add up to `closed` and the
 * page says so, because a reader can open the repository and check.
 */
const findings = {
	/** Findings written up and closed against the assessment target. */
	closed: 6,
	/** Of those, how many the repository rates critical. */
	critical: 1,
	/** Of those, how many it rates high. */
	high: 4,
	/** Of those, how many it filed as blocking without a severity rating. */
	blocking: 1,
} as const;

/**
 * The four that were closed in the review and have no page of their own.
 *
 * They are not less real than the two that are written up: they blocked the
 * merge, each one is closed by a commit, and a reader who wants the detail
 * can follow the commit. What they do not have is a write-up, so they are
 * listed rather than linked, with the same facts a card would carry.
 */
export type ClosedFinding = {
	id: string;
	severity: "Critical" | "High" | "Blocking";
	name: string;
	title: string;
	surface: string;
	summary: string;
	/** The commit that closed it, as the repository names it. */
	fix: string;
};

export const closedInReview: ClosedFinding[] = [
	{
		id: "DEPI-03",
		severity: "Blocking",
		name: "DB entity mismatch",
		title: "The account was opened for a customer who does not exist",
		surface: "POST /api/v1/accounts",
		summary:
			"The controller built a synthetic UUID instead of loading the authenticated user, so the account was saved against an unsaved in-memory customer and the ownership and account-quota checks all ran against someone who was never there.",
		fix: "5554f69",
	},
	{
		id: "DEPI-04",
		severity: "High",
		name: "Idempotency",
		title: "One idempotency key, every customer",
		surface: "POST /api/v1/transfers",
		summary:
			"The key was looked up globally rather than per customer and never expired, and the check, the transfer and the key write were not one transaction, so a replay could cross customers or half-apply.",
		fix: "bf967ff",
	},
	{
		id: "DEPI-05",
		severity: "High",
		name: "Clock and config",
		title: "The rules the tests measured were not the rules that ran",
		surface: "transfers, withdrawals, account opening",
		summary:
			"Several services built themselves with a hardcoded UTC clock and hardcoded limits instead of the injected Africa/Cairo clock and the values in application.yml, so the business rules under test were not the ones production used.",
		fix: "bf967ff",
	},
	{
		id: "DEPI-06",
		severity: "High",
		name: "Ledger",
		title: "Two ledger rows, one balance",
		surface: "TRANSFER_OUT and FEE on /api/v1/transfers",
		summary:
			"Both rows recorded the same post-fee balance, so a statement could not show the debit and the fee apart, and a fixed-deposit transfer could leave that account negative by the fee.",
		fix: "bf967ff",
	},
];

export default findings;
