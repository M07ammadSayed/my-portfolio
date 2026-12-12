/**
 * The hero exhibit.
 *
 * Every line is copied verbatim from the SEC-02 regression test in the DEPI
 * banking system repository (Java 21 / Spring Boot 3.5), with its original
 * line numbers. `mark` names the line the annotation points at.
 *
 * To swap in a different exhibit, change this object only. The component
 * knows nothing about what the code says.
 */
export type ExhibitLine = { n: number; text: string };

export const exhibit = {
	file: "src/test/java/com/depi/bank/security/CustomerAccessControlTest.java",
	finding: {
		id: "SEC-02",
		name: "Broken object-level authorization",
		severity: "Critical",
		scope: "DEPI capstone · Biscuit Bank banking API",
	},
	lines: [
 {
  "n": 63,
  "text": "    @Test"
 },
 {
  "n": 64,
  "text": "    @DisplayName(\"SEC-02: customer cannot withdraw from another customer's account (uniform 404)\")"
 },
 {
  "n": 65,
  "text": "    void crossCustomerWithdrawReturns404() throws Exception {"
 },
 {
  "n": 66,
  "text": "        Account victimAccount = accountOpeningService.openCheckingAccount("
 },
 {
  "n": 67,
  "text": "                customerB.getId(), new BigDecimal(\"5000.00\"));"
 },
 {
  "n": 68,
  "text": ""
 },
 {
  "n": 69,
  "text": "        mockMvc.perform(post(\"/api/v1/transactions/withdraw\")"
 },
 {
  "n": 70,
  "text": "                        .with(httpBasic(CUSTOMER_A_EMAIL, CUSTOMER_A_PASSWORD))"
 },
 {
  "n": 71,
  "text": "                        .contentType(MediaType.APPLICATION_JSON)"
 },
 {
  "n": 72,
  "text": "                        .content(\"{\\\"accountNumber\\\":\\\"\" + victimAccount.getAccountNumber()"
 },
 {
  "n": 73,
  "text": "                                + \"\\\",\\\"amountEgp\\\":100.00}\"))"
 },
 {
  "n": 74,
  "text": "                .andExpect(status().isNotFound())"
 },
 {
  "n": 75,
  "text": "                .andExpect(jsonPath(\"$.error\").value(\"ACCOUNT_NOT_FOUND\"));"
 },
 {
  "n": 76,
  "text": ""
 },
 {
  "n": 77,
  "text": "        Account unchanged = accountRepository.findByAccountNumber(victimAccount.getAccountNumber()).orElseThrow();"
 },
 {
  "n": 78,
  "text": "        assertEquals(0, unchanged.getBalance().compareTo(new BigDecimal(\"5000.00\")));"
 },
 {
  "n": 79,
  "text": "    }"
 }
],
	mark: 74,
	annotation:
		"Uniform 404, not 403. The endpoint must never confirm that another customer's account exists.",
	note:
		"Verbatim from the repository. The marked line is the assertion that closes the finding, and it runs on every merge.",
};
