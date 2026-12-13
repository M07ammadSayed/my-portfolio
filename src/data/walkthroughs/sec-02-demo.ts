/**
 * SEC-02's exchange, in one place.
 *
 * The walkthrough (src/data/walkthroughs/sec-02.ts) and the hero demo both
 * read this object, so the first screen cannot show a different endpoint, a
 * different account number or a different error code than the page it points
 * at. There is one copy and it does not drift.
 *
 * Every value here is what the review recorded. The account numbers and the
 * balance are synthetic and the pages that print them say so.
 */
export const sec02Demo = {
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
};
