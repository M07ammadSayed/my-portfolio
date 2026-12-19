/**
 * The site's identity, in one place.
 *
 * The root metadata, the structured data and the sitemap's dates all read from
 * here. A name, a URL or a date written twice is one that will disagree with
 * itself, and the two surfaces Google reads hardest, the <title> and the Person
 * node, are exactly the two that would drift.
 */

export const SITE_URL = "https://www.muhammadsayyid.com";
export const SITE_NAME = "Muhammad Sayyid";
export const JOB_TITLE = "Application Security Engineer";

// The portfolio's existing creator handle is also used for site attribution.
export const TWITTER_HANDLE = "@M07ammad_Sayed";

/**
 * The moment the words on the site last changed, not the date it was deployed.
 *
 * Full ISO 8601 with the offset, because schema.org's dateModified is a
 * DateTime and Google rejects a bare date there ("Invalid datetime value for
 * dateModified"). The offset is Cairo's, which is where the work is done, so
 * the instant is the one a person here would recognise.
 *
 * The sitemap prints the same value as <lastmod>. A <lastmod> that moves on
 * every deploy is one Google learns to ignore, so this is a content time: bump
 * it when a page's text changes, and leave it alone for a dependency bump.
 * 2026-12-17T23:53:26+02:00 is the certifications fix, the last commit that
 * changed a word a visitor reads.
 */
export const CONTENT_UPDATED = "2026-12-17T23:53:26+02:00";

/**
 * When each write-up first went up, for the Article node's datePublished.
 *
 * Google wants a full DateTime there too, and it wants the truth, so these are
 * not hand-written: each is the commit that added that write-up's words, in
 * Cairo time, read out of the repository's own history.
 *
 *   sec-02                          ad84758  2026-12-12 22:04:08 +0200
 *   data-exposure-and-enumeration   41a73c3  2026-12-12 22:53:33 +0200
 *
 * A write-up with no entry falls back to CONTENT_UPDATED rather than to a
 * guessed date, so a new page is never published with a made-up timestamp.
 */
export const ARTICLE_PUBLISHED: Record<string, string> = {
	"sec-02": "2026-12-12T22:04:08+02:00",
	"data-exposure-and-enumeration": "2026-12-12T22:53:33+02:00",
};

/**
 * Every spelling of the name a person might type, so a search on any of them
 * lands on the same entity: the transliterations an Egyptian name gets
 * (Muhammad, Mohammed, Mohamed, Mohamad, Mohammad, with Sayyid or Sayed), the
 * two-, three- and four-part forms, and the Arabic. The handle is how the work
 * is published.
 *
 * This is a list of one person's names, which is what schema.org's
 * alternateName is for. It is not a keyword list: nothing here is a term he
 * does not answer to.
 */
export const NAME_ALTERNATES = [
	"Muhammad Sayyid",
	"Mohammed Sayyid",
	"Mohamed Sayyid",
	"Mohamad Sayyid",
	"Mohammad Sayyid",
	"Muhammad Sayed",
	"Mohammed Sayed",
	"Mohamed Sayed",
	"Mohamad Sayed",
	"Mohammad Sayed",
	"Muhammad Sayyid Ahmad",
	"Mohamed Sayed Ahmed",
	"Mohammad Sayyid Ahmed",
	"Muhammad Sayyid Ahmed Ahmed Mohamed",
	"محمد سيد أحمد",
	"محمد سيد احمد",
	"محمد سيداحمد احمد محمد",
	"M07ammadSayed",
];

/**
 * The portrait, and the card a shared link unfurls into. Both are files in
 * public/. The structured data needs the portrait as an absolute URL, because
 * a crawler fetches it from somewhere that is not this page; the metadata
 * takes the path and resolves it against metadataBase.
 */
export const PORTRAIT_PATH = "/muhammad-sayyid-portrait.jpg";
export const OG_CARD_PATH = "/og-card.jpg";
export const PORTRAIT_URL = `${SITE_URL}${PORTRAIT_PATH}`;
export const OG_CARD_URL = `${SITE_URL}${OG_CARD_PATH}`;

/** The card's alt text, in the one wording every surface repeats. */
export const OG_CARD_ALT =
	"Portrait of Muhammad Sayyid, an application security engineer, beside his name and the site address.";

/** The profiles that are him, for Person.sameAs. */
export const PROFILES = [
	"https://github.com/M07ammadSayed",
	"https://www.linkedin.com/in/muhammad-sayyid/",
	"https://x.com/M07ammad_Sayed",
	"https://khamsat.com/user/mohammad_sayed",
];
