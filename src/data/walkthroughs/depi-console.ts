import type { ConsoleBeat } from "@/components/FindingWalkthrough";

/**
 * The console for the DEPI write-up, as data.
 *
 * Every string here is taken from src/data/walkthroughs/depi-two-findings.ts,
 * which is where the write-up itself lives. Nothing is invented: the endpoint,
 * the status codes, the error codes, the placeholder body, the commit hashes
 * and the audit masking are all things that file says. Where the write-up
 * records that it has no evidence, the console says so too, in the panel's own
 * note, rather than staging an exchange that never happened.
 *
 * The shape is six beats because the console is six beats: act one is the
 * request that leaks a password hash (request, response, fix), act two is the
 * request that leaks existence (request, response, proof).
 */
export const consoleBeats: ConsoleBeat[] = [
	{
		id: "request-1",
		label: "01 · the request",
		title: "An administrator asks for every account.",
		body: "GET /api/v1/admin/accounts/search, five optional filters, none of them set. Two role checks stand in front of it: the filter chain sends /api/v1/admin/** to hasRole(\"ADMIN\"), and the method repeats the check with @PreAuthorize. The caller is entitled to ask.",
		notice: "The question is allowed. The answer is the finding.",
	},
	{
		id: "response-1",
		label: "02 · the response",
		title: "200, and the customer's record came with it.",
		body: "The return type is List<Account>, the JPA entity and not a response object, built straight from the repository. Jackson serializes whatever a getter exposes, and User carried no serialization annotations at all.",
		notice: "One request, every customer, three fields that were never meant to leave.",
	},
	{
		id: "fix-1",
		label: "03 · the fix",
		title: "Three fields stop serializing.",
		body: "Commit 77554c2 adds @JsonIgnore to passwordHash, failedAttempts and lockedUntil, and to their getters. Because the annotation sits on the entity it covers every response that serializes a User, the freeze and unfreeze responses included.",
		notice: "The body still carries the rest of the record. That part is written up as it is.",
	},
	{
		id: "request-2",
		label: "04 · the request, again",
		title: "The same request, on a number that is not yours.",
		body: "Close, before the fix. The controller called closeAccount(accountNumber, actorEmail, clientIp), which called closeValidated(findAccount(accountNumber), null, actorEmail, clientIp): the owner is passed as null and nothing compares it to the caller.",
		notice: "The refusal exists. It just answers a question first.",
	},
	{
		id: "refusal",
		label: "05 · the refusal",
		title: "One answer instead of three.",
		body: "A number nobody owns used to get three different answers, two of which confirm the number is real. The fix calls the ownership guard first and throws ACCOUNT_NOT_FOUND, so a stranger's number answers 404 whether the account holds money, holds nothing, or does not exist.",
		notice: "403 was available and wrong. It would have answered the same question in a tidier form.",
	},
	{
		id: "proof",
		label: "06 · the proof",
		title: "Two tests hold the refusal.",
		body: "The guard test asserts the status code, the error code and the audit record, and the audit record holds the last four digits rather than the number. The HTTP test drives close, where the status code is actually chosen, and asserts the account did not change.",
		notice: "A 404 that came after the write would still fail.",
	},
];

/** What the panels print, quoted from the write-up. */
export const consoleValues = {
	request: {
		method: "GET",
		path: "/api/v1/admin/accounts/search",
		role: '@PreAuthorize("hasRole(\'ADMIN\')")',
		filters: "no filters",
		/**
		 * The five optional filters, named as the controller names them, with
		 * what the service does with each. Two of them are shown in full in the
		 * quoted service; the status and the balance range are the ones it
		 * elides with "// ...", so they carry the write-up's own words and no
		 * invented behaviour.
		 */
		param: [
			{ name: "accountNumber", narrows: "exact match on the account number", shown: true },
			{ name: "type", narrows: "case-insensitive match on the account type", shown: true },
			{ name: "status", narrows: "the account's status", shown: false },
			{ name: "minBalance", narrows: "the balance range, lower bound", shown: false },
			{ name: "maxBalance", narrows: "the balance range, upper bound", shown: false },
		],
	},
	/** The placeholder body the write-up publishes, abridged and labelled. */
	response: [
		{ text: "200 OK", accent: false },
		{ text: '  "id": 12,', accent: false },
		{ text: '  "accountNumber": "100000007701",', accent: false },
		{ text: '  "user": {', accent: false },
		{ text: '    "fullName": "...",', accent: false },
		{ text: '    "email": "...",', accent: false },
		{ text: '    "phone": "...",', accent: false },
		{ text: '    "passwordHash": "$2a$10$...",', accent: true },
		{ text: '    "failedAttempts": 0,', accent: true },
		{ text: '    "lockedUntil": null,', accent: true },
		{ text: '    "role": "CUSTOMER",', accent: false },
		{ text: '    "createdAt": "..."', accent: false },
		{ text: "  },", accent: false },
		{ text: '  "accountType": "CHECKING",', accent: false },
		{ text: '  "balance": 5000.00,', accent: false },
		{ text: '  "status": "ACTIVE"', accent: false },
	],
	fix: [
		"@JsonIgnore",
		"private String passwordHash;",
		"@JsonIgnore",
		"private int failedAttempts = 0;",
		"@JsonIgnore",
		"private Instant lockedUntil;",
		"// ...",
		"@JsonIgnore",
		"public String getPasswordHash() { return passwordHash; }",
	],
	close: {
		call: "closeAccount(accountNumber, actorEmail, clientIp)",
		body: "closeValidated(findAccount(accountNumber), null, actorEmail, clientIp)",
		path: "/api/v1/accounts/{accountNumber}/close",
		/** The overload it lands in, and the four checks it runs before returning. */
		signature: "closeValidated(Account account, Long ownerCustomerId, String actorEmail, String clientIp)",
		checks: [
			{ state: '"FROZEN"', code: "ACCOUNT_FROZEN" },
			{ state: '"CLOSED"', code: "ACCOUNT_CLOSED" },
			{ state: '!"ACTIVE"', code: "ACCOUNT_NOT_ACTIVE" },
			{ state: "balance != 0", code: "NON_ZERO_BALANCE" },
		],
		/** The same method after the fix: the owner id, and the guard before it. */
	},
	/** The three answers before the fix, and the one after it. */
	refusal: [
		{ case: "does not exist", before: "404", code: "ACCOUNT_NOT_FOUND" },
		{ case: "exists, holds money", before: "422", code: "NON_ZERO_BALANCE" },
		{ case: "exists, holds nothing", before: "200", code: "closed" },
	],
	after: { status: "404", code: "ACCOUNT_NOT_FOUND" },
	/** The same leak, in fewer steps, as the write-up describes it. */
	moneyEndpoints: "The money endpoints did the same thing with fewer steps, by returning 201 Created.",
	proof: [
		{ test: "TC-SEC-01", line: "assertThrows(BankException.class, () -> ownershipGuard.verifyAccountOwnership(...));" },
		{ test: "", line: "assertEquals(404, ex.getErrorCode().getHttpStatus().value());" },
		{ test: "", line: '"****7701".equals(log.getTargetResource())' },
		{ test: "close", line: 'assertEquals("ACTIVE", unchanged.getStatus());' },
	],
};
