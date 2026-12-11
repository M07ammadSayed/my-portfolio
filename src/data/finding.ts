/**
 * The SEC-02 walkthrough.
 *
 * One finding, told in order: the request, the check that was missing, the
 * response, the fix, the status code, the regression test.
 *
 * Two rules hold this file together:
 *
 *  - The finding is real (broken object-level authorization on the DVBank
 *    withdraw endpoint, found in the code review before merge, severity rated
 *    by Muhammad). The account numbers and the balance below are synthetic and
 *    are labelled as such on the page. The handler trace and the fix snippet
 *    are the shape of the defect and of the fix as the review recorded them,
 *    not the application's source; the page says so where the code appears.
 *  - Nothing here restates a number the site already owns. The finding id and
 *    its severity come from src/data/exhibit.ts, which the hero panel reads,
 *    and the regression test shown at the end is the same array the hero
 *    shows. There is no second copy to drift.
 */
export type Beat = {
	id: string;
	label: string;
	title: string;
	body: string;
	notice: string;
};

export const beats: Beat[] = [
	{
		id: "request",
		label: "01 · the request",
		title: "A valid session, an account it does not own.",
		body: "Customer A authenticates and calls the withdraw endpoint. The credentials are real and the customer is real. The account number in the body belongs to customer B. Both facts arrived in the same request, and the handler used one of them.",
		notice: "Authenticated is not authorized.",
	},
	{
		id: "gap",
		label: "02 · the gap",
		title: "No step compared the two.",
		body: "The handler read accountNumber from the body and asked the repository for it. Nothing compared that number to the authenticated customer: no scoping to the caller's accounts, no ownership check on the row that came back. The request was authorized as a customer, then executed as an account.",
		notice: "The caller chooses the account.",
	},
	{
		id: "response",
		label: "03 · the response",
		title: "200 OK, another customer's balance.",
		body: "The endpoint returned success with the balance of an account customer A does not own. The 100 EGP is the smallest part of it: because the account number comes from the caller, every account in the system is reachable from this one endpoint.",
		notice: "One request, two customers.",
	},
	{
		id: "fix",
		label: "04 · the fix",
		title: "The account comes from the session.",
		body: "After the fix the number in the body is a key inside the caller's own accounts, not an instruction. The handler resolves the account from the authenticated customer and the number it was given, so a number that belongs to someone else finds nothing to act on.",
		notice: "Lookup scoped to the principal.",
	},
	{
		id: "status",
		label: "05 · the status code",
		title: "404, not 403.",
		body: "403 is the obvious answer and the wrong one. It says the account exists and is not yours, which turns the endpoint into a way to test whether an account number is real. 404 makes \"not yours\" and \"does not exist\" the same answer, so probing returns nothing.",
		notice: "Same status and same body, both times.",
	},
	{
		id: "proof",
		label: "06 · the proof",
		title: "A test that fails if it comes back.",
		body: "The fix shipped with a regression test: customer A withdraws from customer B's account, the suite asserts 404 with ACCOUNT_NOT_FOUND, then asserts the balance did not move. It runs on every merge.",
		notice: "Verbatim from the repository.",
	},
];

/**
 * The exchange as the review recorded it. Account numbers and the balance are
 * synthetic, and the page labels them so nobody reads them as real customers.
 */
export const demo = {
	endpoint: "POST /api/v1/transactions/withdraw",
	contentType: "application/json",
	caller: "customer A",
	callerAccount: "ACC-A-0001",
	requestedAccount: "ACC-B-0002",
	unknownAccount: "ACC-Z-9999",
	amount: "100.00",
	balance: "5000.00",
	error: "ACCOUNT_NOT_FOUND",
};

/** What the handler did, in order. The missing step is the finding. */
export const trace: { step: string; detail: string; state: "ok" | "missing" }[] = [
	{ step: "authenticate", detail: "customer A", state: "ok" },
	{ step: "read accountNumber", detail: "ACC-B-0002", state: "ok" },
	{ step: "compare owner to caller", detail: "never ran", state: "missing" },
	{ step: "load account", detail: "ACC-B-0002", state: "ok" },
	{ step: "respond", detail: "200 · balance", state: "ok" },
];

/** The shape of the fix, as the review recorded it. Not the app's source. */
export const fixSnippet = [
	"var account = accounts.findByOwnerAndNumber(",
	"        principal.customerId(),",
	"        request.accountNumber());",
	"",
	"if (account.isEmpty()) {",
	"    return notFound(\"ACCOUNT_NOT_FOUND\");",
	"}",
];
