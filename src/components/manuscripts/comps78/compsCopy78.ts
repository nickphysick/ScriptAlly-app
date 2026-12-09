/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78 (9 Dec; design-refs/comps-v78/comparable-titles-v78.html) — the words of the page tidy-up, the
 * How it works panel, Add a comp as a journey and Choose its comps as a journey, in one place, so the page and its tests
 * read the same strings. The reference's typographic quotes and apostrophes, as it ships them.
 *
 * ⚠️ NO COPY HERE SAYS QUERIES "COUNT TOWARDS" A COMP OR THAT A COMP "KEEPS COUNT" (v78 brief): a query letter's comps are
 *    what its queries reference.
 */
import type { CompMedia } from "../../../types";

/* ── Phase 2: the page ── */
export const SLIM_TITLE78 = "Comparable titles";
export const ADD_FIRST78 = "+ Add your first comp";
export const EMPTY_HEAD78 = "No comparable titles yet";
export const EMPTY_LINE78 = "Add a book, film or show an agent would shelve beside yours. We’ll check it against your manuscript and show how it does in your letters.";
export const ADD_FIRST_CARD78 = "Add your first comp";
export const DISCOVER78 = "Discover";
/** the notice's second sentence (v78: no "so they count") */
export const NOTICE_REST78 = "Say which comps it mentioned.";
/** the ring's accessible name on a card: the figures are compMatch's, the percentage `Math.round(n / of * 100)` */
export const ringPctLabel78 = (n: number, of: number): string => `Shares ${n} of ${of}, a ${pct78(n, of)}% match`;
export const pct78 = (n: number, of: number): number => (of ? Math.round((n / of) * 100) : 0);

/* ── Phase 2: How it works, a short panel from the right ── */
export const HOW_H78 = "How comparable titles work";
export const HOW_LINE78 = "A comp is a recent book, film or show an agent would shelve beside yours. Naming two or three in your query letter shows where your book sits.";
export const HOW_STEPS78 = [
  { h: "Add it", p: "The title and who made it is enough to start." },
  { h: "We check it against your book", p: "Same genre and age category, out in the last five years, did well without being a household name, and shares at least half of ten things with yours." },
  { h: "Link it to a letter", p: "Say which comps each query letter mentions. Queries including that letter then reference them." },
  { h: "See which ones work", p: "Each comp shows how many agents asked to read more." },
] as const;

/* ── Phase 3: Add a comp ── */
export const ADD_HEAD78: [string, string] = ["Found one like yours?", "Let’s add it to your list."];
export const ADD_STEPS78 = ["What", "Title", "Details", "Why", "Add"] as const;
/** the four types: the form's MEDIA values, the reference's words */
export const KIND_WORDS78: Record<CompMedia, { label: string; sub: string }> = {
  book: { label: "Book", sub: "A novel or a non-fiction title" },
  film: { label: "Film", sub: "" },
  tv: { label: "TV show", sub: "" },
  other: { label: "Something else", sub: "A play, a podcast, a game" },
};
/** step 2's question follows the type (the field labels are the form's FIELD_COPY) */
export const WHICH78: Record<CompMedia, string> = { book: "Which book?", film: "Which film?", tv: "Which show?", other: "What’s it called?" };
export const IF_KNOWN78 = "if you know it";
export const YEAR_LABEL78 = "Year it came out";
export const NEED_TITLE78 = "Give it a title first.";
export const SIX_MOST78 = "Six is the most.";
export const ON_LIST78 = "On your list.";
export const onListLine78 = (title: string) => ({ title, rest: " is in My comparable titles. When a query letter mentions it, link the two to see how its queries do." });
/** the details a comp still needs before it can be checked, from compMatch's key checks not filled in */
export const NEED_WORD78: Record<"genre" | "age" | "recent" | "fame", string> = { genre: "genre", age: "age category", recent: "year", fame: "how well known it is" };

/* ── Phase 4: Choose its comps ── */
export const CHOOSE_STEPS78 = ["Comps", "Details", "Save"] as const;
export const chooseHead78 = (name: string) => `Your query letter ‘${name}’ has no comps recorded.`;
export const chosenHead78 = (name: string) => `Comps recorded for ‘${name}’.`;
export const NO_PICK78 = "Pick at least one, or say it didn’t mention any.";
export const tooMany78 = (max: number) => `${numberWord78(max)} is the most a letter can hold.`;
export const queriesN78 = (n: number) => `${n} ${n === 1 ? "query" : "queries"}`;
export const willRef78 = (n: number, name: string) => ({ lead: "The ", n: queriesN78(n), mid: " including the letter ", name: `‘${name}’`, rest: " will reference these as comparable titles:" });
export const willNone78 = (n: number, name: string) => ({ lead: "The ", n: queriesN78(n), mid: " including the letter ", name: `‘${name}’`, rest: " will be recorded as referencing no comparable titles." });
export const ONCE78 = "You can only set this once for a letter. To change its comps later, start a new version of the letter.";
/** the done screen's sentence, and the toast's (v78: the save's toast says the same) */
export const nowRef78 = (name: string, list: string) => `Queries including the letter ‘${name}’ now reference ${list} as comparable titles.`;
export const nowNone78 = (name: string) => `Queries including the letter ‘${name}’ are recorded as referencing no comparable titles.`;

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
/** a small count as a word at the start of a sentence ("Twelve"), else its figure */
export const numberWord78 = (n: number): string => WORDS[n] ?? String(n);
