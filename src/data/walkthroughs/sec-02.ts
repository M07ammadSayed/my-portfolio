import { exhibit } from "@/data/exhibit";
import article from "@/data/walkthroughs/sec-02-article";
import type { Finding } from "@/data/walkthroughs/types";

/**
 * SEC-02: broken object-level authorization on the money endpoints.
 *
 * Found in the review of the pull request that combined the feature work into
 * main. The account numbers and the balance are synthetic and are labelled as
 * such on the page; the trace is a reconstruction of the defect from that
 * review. The code is not reconstructed: every block in the write-up under the
 * console is quoted from the repository at the commit named above it, so the
 * vulnerable version and the fixed one can be read side by side.
 *
 * To add the next finding, copy this file, change what it says, and add the
 * export to src/data/walkthroughs/index.ts. Nothing else moves.
 */
const sec02: Finding = {
	id: "SEC-02",
	slug: "sec-02",
	name: "Broken object-level authorization",
	severity: "Critical",
	title: "One request, two customers.",
	summary:
		"The money endpoints authenticated the caller, then acted on the account number in the body, so any customer could move money out of any other customer's account.",
	lede: "The money endpoints read an account number from the request body and acted on it without ever comparing that account to the customer who sent the request. Any authenticated customer could withdraw from, transfer out of, deposit into or close any other customer's account by typing its number. The caller was authenticated on every request and never authorized for the account.",
	scope: "DEPI capstone · Biscuit Bank banking API",
	honesty:
		"Account numbers and balances in the walkthrough are synthetic, and the trace is a reconstruction from my review of PR #28. The code in the write-up below is quoted from the repository at the commits named under each block.",
	proof: {
		file: exhibit.file,
		mark: exhibit.mark,
		note: "The marked line is the assertion that closes the finding. This is what it asserts.",
	},
	beats: {
		request: {
			id: "request",
			label: "01 · the request",
			title: "A valid session, an account it does not own.",
			body: "Customer A authenticates with their own credentials and calls the withdraw endpoint. The account number in the body belongs to customer B. Both facts arrive in the same request, and the handler used one of them.",
			notice: "Authenticated is not authorized.",
		},
		gap: {
			id: "gap",
			label: "02 · the gap",
			title: "Nothing compared the two.",
			body: "The handler read accountNumber from the body and asked the repository for it. Withdraw and deposit never took the caller at all. The transfer path compared the two accounts' owners to each other, to pick a fee, never to the caller. Close called the overload that passed null and skipped the check. The guard that answers this question was already in the codebase, with a passing unit test and no callers.",
			notice: "The caller chooses the account.",
		},
		response: {
			id: "response",
			label: "03 · the response",
			title: "201 Created, another customer's balance.",
			body: "The endpoint returned success with the balance of an account customer A does not own. The 100 EGP is the smallest part of it: because the account number comes from the caller, every account in the system is reachable from this one endpoint.",
			notice: "One request, two customers.",
		},
		fix: {
			id: "fix",
			label: "04 · the fix",
			title: "The account is compared to the caller.",
			body: "After the fix the number in the body is a key, not an instruction. The handler resolves the authenticated customer, loads the account, and hands both to the ownership guard before anything moves, so a number that belongs to someone else never reaches the debit.",
			notice: "The guard runs before the movement.",
		},
		status: {
			id: "status",
			label: "05 · the status code",
			title: "404, not 403.",
			body: '403 is the obvious answer and the wrong one. It says the account exists and is not yours, which turns the endpoint into a way to test whether an account number is real. 404 makes "not yours" and "does not exist" the same answer, so probing returns nothing.',
			notice: "Same status and same body, both times.",
		},
		proof: {
			id: "proof",
			label: "06 · the proof",
			title: "A test that fails if it comes back.",
			body: "The fix shipped with a controller level regression test: customer A withdraws from customer B's account, the suite asserts 404 with ACCOUNT_NOT_FOUND, then asserts the balance did not move. I asked for these tests in the review, one per endpoint that was broken, and they run on every merge.",
			notice: "Verbatim from the repository.",
		},
	},
	demo: {
		endpoint: "POST /api/v1/transactions/withdraw",
		contentType: "application/json",
		caller: "customer A",
		callerAccount: "ACC-A-0001",
		requestedAccount: "ACC-B-0002",
		unknownAccount: "ACC-Z-9999",
		amount: "100.00",
		balance: "5000.00",
		currency: "EGP",
		error: "ACCOUNT_NOT_FOUND",
	},
	trace: [
		{ step: "authenticate", detail: "customer A", state: "ok" },
		{ step: "read accountNumber", detail: "ACC-B-0002", state: "ok" },
		{ step: "load account", detail: "ACC-B-0002", state: "ok" },
		{ step: "compare owner to caller", detail: "never ran", state: "missing" },
		{ step: "debit, respond", detail: "201 · balance", state: "ok" },
	],
	fixSnippet: [
		"ownershipGuard.verifyAccountOwnership(",
		"        ownerId,",
		"        customerId,",
		"        authentication.getName(),",
		"        accountNumber,",
		"        httpRequest.getRemoteAddr());",
	],
	article,
};

export default sec02;
