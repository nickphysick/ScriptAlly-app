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

/* ── the Scout, the page's second section ── */
export const SCOUT_TITLE67 = "The Scout";
export const SCOUT_SOON67 = "Coming soon";
export const SCOUT_LINE67 = "Finds recent books, films and shows like yours.";
export const SCOUT_TEXT67 = "It looks through the last five years, checks every title is real, and measures each one against your manuscript. You choose what joins your list.";
export const SCOUT_TELL67 = "Tell me when it’s ready";
export const SCOUT_TOLD67 = "We’ll let you know";
/** the Scout's drawing (the ref's SCOUT_SRC is this drawing at 420 px) */
export const SCOUT_ART67 = "/images/contact/discover-binoculars-bird.webp";
/** the one find lifted out of the pile: the ref's sample, fixed, never live data. Its ring is its own figure, not a match. */
export const SCOUT_FIND67 = { title: "Harbour Lights Out", author: "Tess Cavanagh", year: 2025, n: 9, of: 10 } as const;
