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


/* the notice: one sent letter with no comps recorded, oldest first; no "Later" */
export const noticeLead57 = (name: string, queries: number): string =>
  `${name} went out with ${queries === 1 ? "1 query" : `${queries} queries`} and no comps recorded.`;
export const NOTICE_REST57 = "Say which comps it mentioned, so they count.";
export const NOTICE_BUTTON57 = "Choose its comps";
