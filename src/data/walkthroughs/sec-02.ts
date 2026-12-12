import { exhibit } from "@/data/exhibit";
import type { Finding } from "@/data/walkthroughs/types";

/**
 * SEC-02: broken object-level authorization on the DVBank withdraw endpoint.
 *
 * Found in the code review before merge. The account numbers and the balance
 * are synthetic and are labelled as such on the page; the handler trace and
 * the fix snippet are the shape of the defect and of the fix as the review
 * recorded them, not the application's source.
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
		"The withdraw endpoint authenticated the caller, then acted on the account number in the body. It answered 200 OK with the balance of an account the caller does not own.",
	lede: "The withdraw endpoint authenticated the caller, then acted on the account number in the body. This is the request, the check that was missing, and the answer after the fix.",
	scope: "DEPI banking system · 4-person team",
	honesty:
		"Reconstructed from my review notes. Account numbers and balances are synthetic. The regression test at the end is verbatim from the repository.",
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
			body: "Customer A authenticates and calls the withdraw endpoint. The credentials are real and the customer is real. The account number in the body belongs to customer B. Both facts arrived in the same request, and the handler used one of them.",
			notice: "Authenticated is not authorized.",
		},
		gap: {
			id: "gap",
			label: "02 · the gap",
			title: "No step compared the two.",
			body: "The handler read accountNumber from the body and asked the repository for it. Nothing compared that number to the authenticated customer: no scoping to the caller's accounts, no ownership check on the row that came back. The request was authorized as a customer, then executed as an account.",
			notice: "The caller chooses the account.",
		},
		response: {
			id: "response",
			label: "03 · the response",
			title: "200 OK, another customer's balance.",
			body: "The endpoint returned success with the balance of an account customer A does not own. The 100 EGP is the smallest part of it: because the account number comes from the caller, every account in the system is reachable from this one endpoint.",
			notice: "One request, two customers.",
		},
		fix: {
			id: "fix",
			label: "04 · the fix",
			title: "The account comes from the session.",
			body: "After the fix the number in the body is a key inside the caller's own accounts, not an instruction. The handler resolves the account from the authenticated customer and the number it was given, so a number that belongs to someone else finds nothing to act on.",
			notice: "Lookup scoped to the principal.",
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
			body: "The fix shipped with a regression test: customer A withdraws from customer B's account, the suite asserts 404 with ACCOUNT_NOT_FOUND, then asserts the balance did not move. It runs on every merge.",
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
		error: "ACCOUNT_NOT_FOUND",
	},
	trace: [
		{ step: "authenticate", detail: "customer A", state: "ok" },
		{ step: "read accountNumber", detail: "ACC-B-0002", state: "ok" },
		{ step: "compare owner to caller", detail: "never ran", state: "missing" },
		{ step: "load account", detail: "ACC-B-0002", state: "ok" },
		{ step: "respond", detail: "200 · balance", state: "ok" },
	],
	fixSnippet: [
		"var account = accounts.findByOwnerAndNumber(",
		"        principal.customerId(),",
		"        request.accountNumber());",
		"",
		"if (account.isEmpty()) {",
		'    return notFound("ACCOUNT_NOT_FOUND");',
		"}",
	],
};

export default sec02;
