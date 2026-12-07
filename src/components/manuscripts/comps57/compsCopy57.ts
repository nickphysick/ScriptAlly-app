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

/** The header's line: "N comparable titles for <title>, M of them out with queries" (no clause when none are out). */
export function compsLine57(total: number, out: number, book: string): string {
  const lead = `${total} comparable ${total === 1 ? "title" : "titles"} for ${book}`;
  if (!out) return lead;
  return total === 1 ? `${lead}, out with queries` : `${lead}, ${out} of them out with queries`;
}
export const compsEmptyLine57 = (book: string): string => `No comparable titles yet for ${book}`;

/* the explainer card (the ref's `.ex`, words as written in the brief) */
export const EXPLAINER_CARD57 = "comps";
export const EXPLAINER_LABEL57 = "What comparable titles are for";
export const EXPLAINER_HEADING57 = "Position your book in the market";
export const EXPLAINER_LINE57 = "Add the books, films or TV shows your manuscript is most comparable to, then add them to a query letter and track which ones work best.";
/** The drawing (design-refs/comps-v57/assets/comparable_titles.png, 1000 × 1000, as a 400 × 400 WebP). */
export const EXPLAINER_ART57 = "/images/comps/comparable-titles-explainer.webp?v=33f892e8";

/* the notice: one sent letter with no comps recorded, oldest first; no "Later" */
export const noticeLead57 = (name: string, queries: number): string =>
  `${name} went out with ${queries === 1 ? "1 query" : `${queries} queries`} and no comps recorded.`;
export const NOTICE_REST57 = "Say which comps it mentioned, so they count.";
export const NOTICE_BUTTON57 = "Choose its comps";
