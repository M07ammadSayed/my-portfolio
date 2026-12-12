import type { ArticleBlock } from "@/data/walkthroughs/types";

/**
 * SEC-02, in full.
 *
 * The console above is the short version: six beats and the console. This is
 * the record the page keeps: what the endpoints did, the three shapes the
 * missing check took, why one request is enough, how the review found it, the
 * rating, the fix as it landed, and the test that holds it.
 *
 * Every code block is quoted from the repository at the commit named under it.
 * `bf967ffe^` is the commit before the fix, so the vulnerable version and the
 * fixed one can be read side by side instead of described.
 */
const article: ArticleBlock[] = [
	{ kind: "h", text: "What the endpoints do" },
	{
		kind: "list",
		items: [
			"`POST /api/v1/transactions/withdraw` debits a checking, savings or fixed deposit account.",
			"`POST /api/v1/transactions/deposit` credits an account.",
			"`POST /api/v1/transactions/transfer-own` moves money between two accounts that must share an owner, with no fee.",
			"`POST /api/v1/transfers` and `POST /api/v1/transfers/own` move money between two accounts and charge 0.1% when the two owners differ. `POST /api/v1/transfers/quote` previews that fee.",
			"`POST /api/v1/accounts/{accountNumber}/close` closes a zero balance account.",
		],
	},
	{
		kind: "p",
		text: "All of them sit behind a filter chain that requires `ROLE_CUSTOMER` on `/api/v1/transactions/**` and `/api/v1/transfers/**` (`src/main/java/com/depi/bank/config/SecurityConfig.java`). That check answers \"is this a logged in customer\". It says nothing about which account the request may touch, so the account number in the body was the only input that decided that.",
	},

	{ kind: "h", text: "What was wrong" },
	{
		kind: "p",
		text: "The same missing comparison appeared in three different shapes.",
	},
	{
		kind: "p",
		text: "**1. The handler never looked at the caller at all.** The withdraw handler took no `Authentication` argument:",
	},
	{
		kind: "code",
		file: "src/main/java/com/depi/bank/api/TransactionController.java",
		note: "at bf967ffe^, before the fix",
		lines: [
			"@PostMapping(\"/withdraw\")",
			"@ResponseStatus(HttpStatus.CREATED)",
			"public WithdrawResponse withdraw(@Valid @RequestBody WithdrawRequest request) {",
			"    Account existing = accountRepository.findByAccountNumber(request.accountNumber())",
			"            .orElseThrow(() -> new BankException(ErrorCode.ACCOUNT_NOT_FOUND));",
			"    ...",
			"}",
		],
	},
	{
		kind: "p",
		text: "Deposit and `transfer-own` had the same signature. The account number in the JSON was the whole decision.",
	},
	{
		kind: "p",
		text: "**2. The transfer handlers compared the wrong pair of owners.** Both transfer paths compared two owners, but not the caller's:",
	},
	{
		kind: "code",
		file: "src/main/java/com/depi/bank/api/TransferController.java",
		note: "at bf967ffe^, before the fix",
		lines: [
			"OwnAccountTransferService.TransferResult result;",
			"Long srcUser = source.getUser() == null ? null : source.getUser().getId();",
			"Long dstUser = destination.getUser() == null ? null : destination.getUser().getId();",
			"if (java.util.Objects.equals(srcUser, dstUser)) {",
			"    result = ownAccountTransferService.transfer(",
			"            request.sourceAccountNumber(),",
			"            request.destinationAccountNumber(),",
			"            request.amountEgp());",
			"} else {",
			"    InterCustomerTransferService.TransferResult ic = interCustomerTransferService.transfer(",
			"            request.sourceAccountNumber(),",
			"            request.destinationAccountNumber(),",
			"            request.amountEgp());",
			"    result = new OwnAccountTransferService.TransferResult(",
			"            ic.sourceBalanceAfter(),",
			"            ic.destinationBalanceAfter(),",
			"            ic.feeEgp());",
			"}",
		],
	},
	{
		kind: "p",
		text: "That comparison picks the fee model: zero fee for your own accounts, 0.1% between customers. It reads like an ownership check and is not one. It asks whether the two accounts share an owner, never whether the caller is that owner. `/api/v1/transfers` and `/api/v1/transfers/own` both ran that same unguarded `execute()`, so a body with a stranger's account as source and your own as destination went through the inter-customer path and paid out.",
	},
	{
		kind: "p",
		text: "One path was narrower by accident. `/api/v1/transactions/transfer-own` called `OwnAccountTransferService.transfer`, and that service does reject two different owners with `ACCOUNT_NOT_FOUND`. So the most an attacker got there was moving money between two accounts of the same victim. It is still an unauthorized write to someone else's money, and the caller's number still decided it, but it could not pay the attacker.",
	},
	{
		kind: "p",
		text: "**3. One ownership check existed and was bypassed by the method that got called.** `AccountClosureService` had a guarded overload that verified the owner and an unguarded one that did not:",
	},
	{
		kind: "code",
		file: "src/main/java/com/depi/bank/service/AccountClosureService.java",
		note: "at bf967ffe^, before the fix",
		lines: [
			"public Account closeAccount(String accountNumber, String actorEmail, String clientIp) {",
			"    Account closed = closeValidated(findAccount(accountNumber), null, actorEmail, clientIp);",
			"    return closed;",
			"}",
		],
	},
	{
		kind: "p",
		text: "The controller called that one (`AccountController.closeAccount`, `src/main/java/com/depi/bank/api/AccountController.java` at `bf967ffe^`). The guarded overload a few lines above was never reached from HTTP.",
	},
	{
		kind: "p",
		text: "The guard itself was already written and already in the repository: `src/main/java/com/depi/bank/config/OwnershipGuard.java`, my commit on 4 November 2026 (`599f673`) along with the filter chains, the audit log and the security test suite. Before the fix, the only caller of `verifyAccountOwnership` anywhere in the repository was its own unit test. `git grep verifyAccountOwnership bf967ffe^` returns one hit, in `src/test/java/com/depi/bank/security/SecurityAndArchitectureTest.java`. The mechanism was there. Nothing used it.",
	},
	{
		kind: "p",
		text: "The statements endpoint shows the same pattern done right, and it is the contrast that made the gap obvious: `StatementService.verifyOwnership` (`src/main/java/com/depi/bank/service/StatementService.java`) looks the account up, compares its owner's email to the authenticated principal and throws `ACCOUNT_NOT_FOUND` on a mismatch. Statements were scoped to the caller. The endpoints that move money were not.",
	},

	{ kind: "h", text: "Why it matters: one request, two customers" },
	{
		kind: "p",
		text: "Take the withdraw endpoint. Customer A is logged in with their own valid credentials. The body names customer B's account:",
	},
	{
		kind: "code",
		note: "the request the review described",
		lines: [
			"POST /api/v1/transactions/withdraw",
			"Authorization: Basic <customer A>",
			"",
			"{\"accountNumber\":\"<customer B's account>\",\"amountEgp\":100.00}",
		],
	},
	{
		kind: "p",
		text: "Before the fix this returned `201 Created` with customer B's balance after the debit. Two consequences in one request. Customer A learns a balance they have no right to know, and customer B's money is gone, with a `WITHDRAWAL` ledger entry written under B's account as if B had done it.",
	},
	{
		kind: "p",
		text: "The caps in `src/main/resources/application.yml` still applied, so one request could not take everything: 70,000 EGP per transaction, 120,000 per day, 400,000 per month, and a checking account could go to its overdraft floor of -1,000 EGP. Those limits cap what a single request can move. They do nothing about a sequence of requests, and they are the victim's limits, not the attacker's.",
	},
	{
		kind: "p",
		text: "The transfer endpoint, `POST /api/v1/transfers`, is the one that pays the attacker. The body names the victim as source and an account the attacker controls as destination. The handler sees two different owners, correctly charges the inter-customer fee of 0.1% (minimum 0.50 EGP, maximum 20.00 EGP), and moves the money. The attacker ends the request richer by the amount, minus at most 20 EGP, and the response confirms both resulting balances.",
	},
	{
		kind: "p",
		text: "Account numbers are not secrets. They are 12 digit Luhn-validated values generated from a `SecureRandom` seed (`LuhnAccountNumberService.generateDeterministic`), so guessing one is not the route. The route is the number you were given: the account number you hand out to receive a payment. The bug turns a shared identifier into an authorization bypass.",
	},
	{
		kind: "p",
		text: "Deposit and close are writes to another customer's record rather than theft: up to 100,000 EGP credited into someone else's account, and a status flip on an account with a zero balance. Neither pays an attacker directly. Both put entries in a stranger's record that they did not make, and the deposit response hands back the resulting balance.",
	},

	{ kind: "h", text: "How it was found" },
	{
		kind: "p",
		text: "This was found in the pre-merge review of pull request #28 ([github.com/biscuit-bank/banking-transaction-system/pull/28](https://github.com/biscuit-bank/banking-transaction-system/pull/28)), the branch that combined the feature work into `main`. I reviewed that pull request and sent it back three times before it merged. The first two rounds were about other things: a duplicate account entity that split the database into two disconnected tables, then a fake in-memory `User` with a `UUID` where the persisted id belonged. The third round was the security audit.",
	},
	{
		kind: "p",
		text: "By then the unit suite was green, 79 tests, and the reason that mattered: those tests mock the services and call them directly. They never build an HTTP request, so they never enter a controller. A controller that forgets to check ownership is invisible to them. The security suite was green too, including `TC-SEC-01`, which calls `OwnershipGuard.verifyAccountOwnership` with a fake owner id and a fake caller id and asserts a 404 plus an audit entry. That test proves the guard works. It cannot prove the guard is used, and it was not.",
	},
	{
		kind: "p",
		text: "So I walked every endpoint that touches money and asked one question: which line compares the account to the caller. Deposit and withdraw had no identity to compare. The two transfer paths compared the owners to each other. Close called the overload that skipped the check. Nothing compared the account to the person who sent the request.",
	},
	{
		kind: "p",
		text: "I requested changes with that finding, endpoint by endpoint, in the words of that review: \"None of the endpoints accept `Authentication` or verify that the authenticated customer owns the account\". I asked for a specific shape of fix rather than a general instruction: take `Authentication` in every endpoint, resolve the customer, verify the owner, throw `ACCOUNT_NOT_FOUND` as a 404 on a mismatch, make `/api/v1/transfers/own` refuse a different owner instead of falling through to the inter-customer path, scope the idempotency key to the customer with a 24 hour TTL inside the transaction, and add controller level MockMvc tests for cross-customer withdraw, transfer and close plus a replay case.",
	},
	{
		kind: "p",
		text: "The fix landed in `bf967ffe` that evening, written by the teammate who opened the pull request. I re-verified it against the review, the branch came back with 85 tests passing including the new `CustomerAccessControlTest`, and I approved and merged it.",
	},

	{ kind: "h", text: "Severity" },
	{
		kind: "p",
		text: "Critical. I rated it that, and the project's README records it the same way. The amount one request can move is not the reason. The finding is an authorization check that is absent on every money path, reachable by any customer, against any account whose number is known, with no tooling beyond a request body. There is no precondition to satisfy and no race to win. The only thing between a customer and another customer's balance was a number the other customer had been handing out.",
	},
	{
		kind: "p",
		text: "I did not attach a CVSS vector. The project rated defects Critical, High, Medium or Low and that is the rating here; inventing a decimal score after the fact would not add anything the rating does not already say.",
	},

	{ kind: "h", text: "The fix" },
	{
		kind: "p",
		text: "Every endpoint that names an account now resolves the caller first and compares, before it acts. In `TransactionController`:",
	},
	{
		kind: "code",
		file: "src/main/java/com/depi/bank/api/TransactionController.java",
		note: "at bf967ffe, after the fix",
		lines: [
			"@PostMapping(\"/withdraw\")",
			"@ResponseStatus(HttpStatus.CREATED)",
			"public WithdrawResponse withdraw(@Valid @RequestBody WithdrawRequest request,",
			"                                 Authentication authentication,",
			"                                 HttpServletRequest httpRequest) {",
			"    Account existing = requireOwnedAccount(request.accountNumber(), authentication, httpRequest);",
			"    ...",
			"}",
			"",
			"private Account requireOwnedAccount(String accountNumber, Authentication authentication,",
			"                                    HttpServletRequest httpRequest) {",
			"    Account account = accountRepository.findByAccountNumber(accountNumber)",
			"            .orElseThrow(() -> new BankException(ErrorCode.ACCOUNT_NOT_FOUND));",
			"    Long customerId = resolveCustomerId(authentication);",
			"    Long ownerId = account.getUser() == null ? null : account.getUser().getId();",
			"    ownershipGuard.verifyAccountOwnership(",
			"            ownerId,",
			"            customerId,",
			"            authentication.getName(),",
			"            accountNumber,",
			"            httpRequest.getRemoteAddr());",
			"    return account;",
			"}",
		],
	},
	{
		kind: "p",
		text: "Deposit, withdraw and `transfer-own` all go through that method. `TransferController` has the same shape for the source account, applied to `/api/v1/transfers`, `/api/v1/transfers/own` and `/api/v1/transfers/quote`, and the transfer path was moved into `TransferExecutionService` so the idempotency check, the funds movement and the key write share one transaction. The close endpoint now resolves the customer id and calls the overload that verifies:",
	},
	{
		kind: "code",
		file: "src/main/java/com/depi/bank/api/AccountController.java",
		note: "at bf967ffe, after the fix",
		lines: [
			"Long customerId = resolveCustomerId(authentication);",
			"String actorEmail = authentication.getName();",
			"Account closed = accountClosureService.closeAccount(",
			"        accountNumber, customerId, actorEmail, request.getRemoteAddr());",
		],
	},
	{
		kind: "p",
		text: "The guard it calls is the one I wrote in November, and it does two things on a mismatch:",
	},
	{
		kind: "code",
		file: "src/main/java/com/depi/bank/config/OwnershipGuard.java",
		lines: [
			"public void verifyAccountOwnership(Long resourceOwnerUserId, Long authenticatedUserId,",
			"                                   String authenticatedEmail, String accountNumber, String clientIp) {",
			"    if (resourceOwnerUserId == null || !Objects.equals(resourceOwnerUserId, authenticatedUserId)) {",
			"        auditLogService.logFailure(",
			"                authenticatedUserId,",
			"                authenticatedEmail,",
			"                \"IDOR_ACCESS_DENIED\",",
			"                accountNumber,",
			"                ErrorCode.ACCOUNT_NOT_FOUND.name(),",
			"                \"Cross-customer resource access blocked with uniform 404\",",
			"                clientIp",
			"        );",
			"        throw new BankException(ErrorCode.ACCOUNT_NOT_FOUND);",
			"    }",
			"}",
		],
	},
	{
		kind: "p",
		text: "It denies and it records the attempt, with the account number masked to its last four digits.",
	},
	{
		kind: "p",
		text: "The status code is 404, not 403, and that is deliberate. 403 tells the caller the account exists and is not theirs, which turns the endpoint into a way to test whether a number is real. 404 makes \"not yours\" and \"does not exist\" the same answer with the same body, so probing returns nothing. After the fix, a malformed number and a valid number the caller does not own both come back as `404 ACCOUNT_NOT_FOUND`, so the response never distinguishes them. The quote endpoint is the one place a malformed number is caught earlier, with `400 INVALID_ACCOUNT_NUMBER`, before the ownership check runs.",
	},

	{ kind: "h", text: "The regression test" },
	{
		kind: "p",
		text: "The fix shipped with `src/test/java/com/depi/bank/security/CustomerAccessControlTest.java`, four tests that drive the real HTTP layer with MockMvc and HTTP Basic against a real SQLite database, which is the layer the mocked unit tests never reached. I asked for these tests in the review, one per endpoint I had found broken, because the existing suite could not see a controller. The withdraw test:",
	},
	{
		kind: "code",
		file: "src/test/java/com/depi/bank/security/CustomerAccessControlTest.java",
		lines: [
			"@Test",
			"@DisplayName(\"SEC-02: customer cannot withdraw from another customer's account (uniform 404)\")",
			"void crossCustomerWithdrawReturns404() throws Exception {",
			"    Account victimAccount = accountOpeningService.openCheckingAccount(",
			"            customerB.getId(), new BigDecimal(\"5000.00\"));",
			"",
			"    mockMvc.perform(post(\"/api/v1/transactions/withdraw\")",
			"                    .with(httpBasic(CUSTOMER_A_EMAIL, CUSTOMER_A_PASSWORD))",
			"                    .contentType(MediaType.APPLICATION_JSON)",
			"                    .content(\"{\\\"accountNumber\\\":\\\"\" + victimAccount.getAccountNumber()",
			"                            + \"\\\",\\\"amountEgp\\\":100.00}\"))",
			"            .andExpect(status().isNotFound())",
			"            .andExpect(jsonPath(\"$.error\").value(\"ACCOUNT_NOT_FOUND\"));",
			"",
			"    Account unchanged = accountRepository.findByAccountNumber(victimAccount.getAccountNumber()).orElseThrow();",
			"    assertEquals(0, unchanged.getBalance().compareTo(new BigDecimal(\"5000.00\")));",
			"}",
		],
	},
	{
		kind: "p",
		text: "The assertion that matters is the last one. A 404 alone only says the request was refused; the balance check says the money did not move, which is the property the finding is about. Written against the pre-fix build, that test fails at the status assertion, because the endpoint returned `201 Created`.",
	},
	{
		kind: "p",
		text: "The other three cover the rest of what the review asked for: the transfer endpoints in a loop over `/api/v1/transfers`, `/api/v1/transfers/own` and `/api/v1/transfers/quote` with the victim's account as source, the close endpoint against a zero balance account (asserting the status stays `ACTIVE`), and idempotency replay, where the same key must return the stored result without moving money twice and a changed payload on the same key must return `409 IDEMPOTENCY_CONFLICT` and move nothing.",
	},
	{
		kind: "p",
		text: "The API suite covers the deposit path separately: `TC-ACC-11` in `docs/postman/BTS_Postman_API_Test_Collection.json` has customer B deposit into customer A's account and asserts the same uniform 404.",
	},

	{ kind: "h", text: "What the repository does not establish" },
	{
		kind: "p",
		text: "I have not reproduced the vulnerable response in this write-up. There is no recorded 200 OK from the pre-fix build in the repository, and the pre-fix behaviour above is read from the source at `bf967ffe^`, not from captured traffic. The regression test is written to fail on that build, which is the check I would point to.",
	},
	{
		kind: "p",
		text: "The same commit also fixed the ledger: `TRANSFER_OUT` had been recording the balance after the fee was taken instead of the balance after the transfer, and a matured fixed deposit could be driven below zero by a fee. That is an accounting defect, not this finding, and it has its own test (`InterCustomerTransferServiceTest.transferOutAndFeeLedgerEntriesRecordTheirOwnBalanceAfter`). It is mentioned here only so the diff does not look unexplained.",
	},
];

export default article;
