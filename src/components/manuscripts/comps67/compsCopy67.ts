/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v67 (8 Dec; design-refs/comps-v67/comparable-titles-v67.html), "Materials page layout rules v1" —
 * the words of the title row, the tools row, the Scout and the landing page, in one place, so the page and its tests
 * read the same strings. v57's notice words stay in comps57/compsCopy57.
 */

/* ── the title row ── */
export const TITLE67 = "Your comparable titles";
export const HOW67 = "How it works";
/**
 * The title row's hawk (and the landing page's hero picture). ⚠️ ONE CONSTANT, SO A CUT-OUT IS A ONE-LINE SWAP: there is
 * no cut-out of the magnifying-glass hawk under public/images/ yet (Step 0), so this is the drawing the explainer card used
 * — with its bookshelf and brush stroke, cut off at the waist — as the reference does. It faces the title; not flipped.
 */
export const TITLE_HAWK67 = "/images/comps/comparable-titles-explainer.webp?v=33f892e8";

/* ── the tools row: the Show menu as tabs (four of v46's five; "In a draft" is not a tab) ── */
export const TABS_LABEL67 = "Which comps";
export const FIND_PLACEHOLDER67 = "Find a comp";
/** the library's id, which every tab controls */
export const LIBRARY_ID67 = "cp67-library";
