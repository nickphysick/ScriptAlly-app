/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 (11 Dec; design-refs/materials-four-tabs-v1) — The book's words and rules. Nothing here writes.
 */
export const BOOK = {
  addLogline: "Add your logline",
  addPitch: "Add your elevator pitch",
  pitch: "Elevator pitch",
  /* Manuscript v31: the section and panel headings */
  logline: "Logline",
  bookDetails: "Book details",
  openSynopses: "Open synopses",
  /* Materials shelves v1 (11 Dec): the Synopses shelf of the Materials page (the old page redirects there too) */
  synopsesPath: "/materials/library#synopses",
} as const;

/**
 * BRIEF-1 Phase 3: words ÷ 2.5, to the nearest 5 seconds (the reference's `Math.round(wn / 2.5 / 5) * 5`).
 * ⚠️ NEVER UNDER 5 WHILE THERE ARE WORDS: by the formula alone a pitch of six words or fewer reads "about 0 seconds",
 *    which is not true of anything written (a decision the brief did not settle; in the report).
 */
export const readAloudSeconds = (words: number): number => (words > 0 ? Math.max(5, Math.round(words / 2.5 / 5) * 5) : 0);

/** "{n} words · about {s} seconds read aloud" */
export const pitchFootLine = (words: number): string =>
  `${words} ${words === 1 ? "word" : "words"} · about ${readAloudSeconds(words)} seconds read aloud`;

/** "Your synopses are kept with your materials. You have {n} saved." — {n} counts the book's live synopses (not retired ones) */
export const synopsesLine = (n: number): string => `Your synopses are kept with your materials. You have ${n} saved.`;
