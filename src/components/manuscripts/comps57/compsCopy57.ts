/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57 (7 Dec; design-refs/comps-v57/comparable-titles-v57.html) — the page's words, in one place, so
 * the page and its tests read the same strings. The plain Materials header (materials/MaterialsPageHeader), the
 * explainer card (materials/ExplainerCard) and the solid blush notice (Query letters' `.ql7-nq`).
 *
 * ⚠️ "OUT WITH QUERIES" IS A COMP NAMED BY A LETTER THAT HAS AT LEAST ONE SENT QUERY: `CompRow.letters[].sent`
 *    (compUsage's `sentLetters`), never a count of its own.
 */

export const COMPS_TITLE57 = "Comparable titles";
export const ADD_COMP57 = "+ Add a comp";
export const ADD_FIRST57 = "+ Add your first comp";
/** "+ Add a comp" with the library full (the header's button cannot be disabled; v46's was). */
export const FULL_LINE57 = `You’ve reached the most comps a manuscript can hold. Remove one to add another.`;

export const compsEmptyLine57 = (book: string): string => `No comparable titles yet for ${book}`;

/* the explainer card's memory key (lib/explainerCard: `sa.explainer.comps.<uid>`), unchanged since v57 */
export const EXPLAINER_CARD57 = "comps";
/** The drawing (design-refs/comps-v57/assets/comparable_titles.png, 1000 × 1000, as a 400 × 400 WebP). */
export const EXPLAINER_ART57 = "/images/comps/comparable-titles-explainer.webp?v=33f892e8";

/* the notice: one sent letter with no comps recorded, oldest first; no "Later" */
export const noticeLead57 = (name: string, queries: number): string =>
  `${name} went out with ${queries === 1 ? "1 query" : `${queries} queries`} and no comps recorded.`;
export const NOTICE_REST57 = "Say which comps it mentioned, so they count.";
export const NOTICE_BUTTON57 = "Choose its comps";

/* ── v61 (design-refs/comps-v61): no page header; the opening card leads, and closed it is one slim row ── */
export const OPEN_LABEL61 = "Comparable titles";
export const OPEN_HEADING61 = "Comparable titles help position your book in the market";
/** As written in the brief, hyphen and no full stop included. */
export const OPEN_LINE61 = "Books, films, TV shows - add titles similar to yours, then link them to a query letter and track which ones work best";
export const HIDE_CARD61 = "Hide this";
export const REOPEN61 = "What comparable titles are for";
export const HOW61 = "How it works";
/** The slim row's line: "N comparable titles for <title>, M of them out with queries"; one comp, or none out: no clause. */
export function compsLine61(total: number, out: number, book: string): string {
  const lead = `${total} comparable ${total === 1 ? "title" : "titles"} for ${book}`;
  return total === 1 || !out ? lead : `${lead}, ${out} of them out with queries`;
}
