/**
 * The shape of one finding's walkthrough.
 *
 * Every finding is told in the same six beats, in the same order, because the
 * console is one object advancing rather than six cards appearing: the
 * request, the gap, the response, the fix, the status code, the proof. A
 * finding supplies the words and the values of each beat; it never supplies
 * new machinery, so a second finding cannot move like a different product.
 *
 * Two rules hold every finding file together:
 *
 *  - The finding is real (found in the review, severity rated by Muhammad).
 *    The account numbers, balances and payloads are synthetic and are labelled
 *    as such on the page. The handler trace and the fix snippet are the shape
 *    of the defect and of the fix as the review recorded them, not the
 *    application's source; the page says so where the code appears.
 *  - Nothing here restates a number the site already owns. The finding id and
 *    its severity come from the entry itself, which the hero panel and the
 *    project card read through src/data/findings.ts, and the regression test
 *    shown at the end is the same one the hero shows. There is no second copy
 *    to drift.
 */
export type BeatId =
	| "request"
	| "gap"
	| "response"
	| "fix"
	| "status"
	| "proof";

/** The six beats, in the order the console walks them. */
export const BEAT_ORDER: BeatId[] = [
	"request",
	"gap",
	"response",
	"fix",
	"status",
	"proof",
];

export type Beat = {
	id: BeatId;
	label: string;
	title: string;
	body: string;
	notice: string;
};

/** The exchange as the review recorded it. Synthetic, and labelled so. */
export type Demo = {
	endpoint: string;
	contentType: string;
	caller: string;
	callerAccount: string;
	requestedAccount: string;
	unknownAccount: string;
	amount: string;
	balance: string;
	currency: string;
	error: string;
};

/**
 * One block of the long-form write-up that sits under the console.
 *
 * The walkthrough is the short version: six beats and the console. This is the
 * record: the prose and the code, in the order a reader who wants the whole
 * finding would read them. It is plain text in a fixed set of block kinds so
 * the page renders it with the typography it already has, and a finding that
 * has no article simply does not carry one.
 */
export type ArticleBlock =
	/** A paragraph. Inline `code`, **bold** and [links](url) are understood. */
	| { kind: "p"; text: string }
	/** A section heading inside the article. */
	| { kind: "h"; text: string }
	/** A sub-heading under one of those sections. */
	| { kind: "h4"; text: string }
	| { kind: "list"; items: string[] }
	/** A code block: the file it is quoted from, where in the history, and its lines. */
	| { kind: "code"; file?: string; note?: string; lines: string[] };

/** What the handler did, in order. The missing step is the finding. */
export type TraceStep = {
	step: string;
	detail: string;
	state: "ok" | "missing";
};

/**
 * A finding written up without the console.
 *
 * The console walks one request through six beats, so it fits one finding at a
 * time. A write-up that covers more than one finding is prose and code only,
 * and it keeps the same article blocks the console page carries underneath it.
 */
export type WriteUp = {
	/** The finding's id in the assessment, e.g. SEC-02. */
	id: string;
	/** The route it lives at: /findings/<slug>. */
	slug: string;
	/** The class of defect, as the report names it. */
	name: string;
	/** Critical, High, Medium or Low, as Muhammad rated it. */
	severity: string;
	/** The headline the page opens with. */
	title: string;
	/** One line for the card. */
	summary: string;
	/** The paragraph under the headline. */
	lede: string;
	/** What was assessed, and with whom. */
	scope: string;
	/** The honesty line that sits under the headline, verbatim. */
	honesty: string;
	/** The whole write-up. */
	article: ArticleBlock[];
};

/** What a card needs. Both kinds of finding have these. */
export type FindingSummary = Pick<
	Finding,
	"id" | "slug" | "name" | "severity" | "title" | "summary" | "scope"
>;

/** Where the regression test lives and what the marked line asserts. */
export type Proof = {
	file: string;
	mark: number;
	note: string;
};

export type Finding = {
	/** The finding's id in the assessment, e.g. SEC-02. */
	id: string;
	/** The route it lives at: /findings/<slug>. */
	slug: string;
	/** The class of defect, as the report names it. */
	name: string;
	/** Critical, High, Medium or Low, as Muhammad rated it. */
	severity: string;
	/** The headline the walkthrough opens with. */
	title: string;
	/** One line for the card. */
	summary: string;
	/** The paragraph under the headline. */
	lede: string;
	/** What was assessed, and with whom. */
	scope: string;
	/** The honesty line that sits under the headline, verbatim. */
	honesty: string;
	proof: Proof;
	beats: Record<BeatId, Beat>;
	demo: Demo;
	trace: TraceStep[];
	fixSnippet: string[];
	/** The long-form write-up under the console. Omitted by a finding that has none. */
	article?: ArticleBlock[];
};
