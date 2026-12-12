/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, the Materials tab; brief 2) — ONE Materials page at
 * `/materials/library`, four material types: Query letters, Comparable titles, Synopses, Supplementary materials. Since
 * Materials tabs v1 (12 Dec; design-refs/materials-overview-v5, the Materials tab's `.mtab`) they are tabs, one type on
 * the page at a time, the selected one in the hash; the fold and its stored preference are gone.
 *
 * Here: the page's words (the reference's `NAME`, `ADD`, `WHAT` and `matHead`), the shelves' order and hashes, the tabs'
 * ids, the desktop redirects
 * from the three old addresses. The supplementary material's own words and rules are lib/supplementary.
 * ⚠️ NO NEW MATHS. Every number on a card is the derivation its old page already uses (named where each card is drawn).
 */

export const LIBRARY_PATH = "/materials/library";

export type ShelfKey = "letters" | "comps" | "synopses" | "supplementary";
/** the reference's order, baked (brief 2: do not reopen) */
export const SHELVES: readonly ShelfKey[] = ["letters", "comps", "synopses", "supplementary"];
export const isShelfKey = (x: string | null | undefined): x is ShelfKey => !!x && (SHELVES as readonly string[]).includes(x);

/* ── the reference's words ── */
export const PAGE_TITLE = "Materials";
/** Materials fixes v2 (A1): the plain header's one line, the same for every book */
export const HEADER_LINE = "Your query letters, comparable titles, synopses and supplementary materials, kept by type";
export const ADD_MATERIAL = "+ Add material";
export const SHELF_NAME: Record<ShelfKey, string> = {
  letters: "Query letters", comps: "Comparable titles", synopses: "Synopses", supplementary: "Supplementary materials",
};
/** the shelf's own add button */
export const SHELF_ADD: Record<ShelfKey, string> = {
  letters: "New letter", comps: "Add a comparable title", synopses: "New synopsis", supplementary: "Add supplementary material",
};
/** the line under each shelf's heading */
export const SHELF_WHAT: Record<ShelfKey, string> = {
  letters: "Every letter you’ve sent out, with the comparable titles each one mentions.",
  comps: "The books, films and TV shows your manuscript sits alongside.",
  synopses: "The synopses you send when an agent asks for one.",
  supplementary: "Anything else an agent asks for, like an author bio or a chapter outline.",
};
/** the "+ Add material" menu: the four add journeys, in the shelves' order */
export const ADD_MENU: Record<ShelfKey, string> = {
  letters: "A query letter", comps: "A comparable title", synopses: "A synopsis", supplementary: "A supplementary material",
};
export const CLOSE = "Close";
export const retiredLink = (what: "letters" | "synopses", n: number): string => `Retired ${what} (${n})`;
export const HOW_IT_WORKS = "How it works";

/* ── the tabs (Materials tabs v1): the ref's `aria-label`, and the ids that tie a tab to its panel (`shelf-{k}`, as
   before, so the open views that look their shelf up by id still find it) ── */
export const TABS_LABEL = "Material type";
export const DEFAULT_SHELF: ShelfKey = "letters";
export const shelfTabId = (k: ShelfKey): string => `msh-tab-${k}`;
export const shelfPanelId = (k: ShelfKey): string => `shelf-${k}`;
/** Left / Right (wrapping), Home / End: the tab a key moves to, else null */
export function shelfTabStep(from: ShelfKey, key: string): ShelfKey | null {
  const i = SHELVES.indexOf(from);
  if (key === "ArrowRight") return SHELVES[(i + 1) % SHELVES.length];
  if (key === "ArrowLeft") return SHELVES[(i + SHELVES.length - 1) % SHELVES.length];
  if (key === "Home") return SHELVES[0];
  if (key === "End") return SHELVES[SHELVES.length - 1];
  return null;
}

/* ── addresses ── */
/** the shelf a hash names (`#letters`, `#comps`, `#synopses`, `#supplementary`), else null */
export const shelfOfHash = (hash: string): ShelfKey | null => { const h = hash.replace(/^#/, ""); return isShelfKey(h) ? h : null; };
/** `?new=` on the Materials page: which shelf's add journey to open on arrival */
export const NEW_PARAM = "new";

/**
 * The three old addresses, on a computer. The query string travels, so a deep link lands with the same item or journey
 * open: `?syn={id}` (a synopsis; Submission packages) stays; Synopses' `?new=1` becomes `?new=synopses`. Letters and
 * Comparable titles had no deep links of their own (Step 0).
 */
export function libraryRedirectFor(path: string, search: string): string | null {
  const p = path.replace(/\/+$/, "") || "/";
  const shelf: ShelfKey | null = p === "/materials/letters" ? "letters" : p === "/materials/synopses" ? "synopses" : p === "/manuscripts/comps" ? "comps" : null;
  if (!shelf) return null;
  const q = new URLSearchParams(search);
  if (q.get(NEW_PARAM) === "1") q.set(NEW_PARAM, shelf);
  const s = q.toString();
  return `${LIBRARY_PATH}${s ? `?${s}` : ""}#${shelf}`;
}
/** where a shelf lives, for links from elsewhere in the app */
export const shelfPath = (k: ShelfKey, search = ""): string => `${LIBRARY_PATH}${search}#${k}`;

/* ── the cards' words (the reference's `sub` and `extra`); every number is passed in from its page's own derivation ── */
export const plural = (n: number, one: string, many: string): string => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;
/** a letter: "{n} queries · {m} asked for more", or "Not sent yet" (lib/queryLetters `letterFacts` sent and more) */
export const letterCardSub = (sent: number, more: number): string => (sent ? `${plural(sent, "query", "queries")} · ${more} asked for more` : "Not sent yet");
/** a letter: "Mentions {titles}", or "No comparable titles in this one" (the letter's own `compIds`) */
export const letterCardExtra = (titles: readonly string[]): string => (titles.length ? `Mentions ${titles.join(", ")}` : "No comparable titles in this one");
/** a comp: "{author} · {year}" (the comps panel's own byline rule, comps57 `byLine57`, which a lock keeps out of this page's imports) */
export const compByLine = (author?: string, year?: number): string => [author?.trim(), year ? String(year) : ""].filter(Boolean).join(" · ");
/** a comp: "Shares {n} of {of} with your manuscript · in {k} letters" (lib/compMatch `matchComp`; compsLibrary `buildRows` letters) */
export const compCardExtra = (n: number, of: number, letters: number): string =>
  `Shares ${n} of ${of} with your manuscript · ${letters ? `in ${plural(letters, "letter", "letters")}` : "not in a letter yet"}`;
/** a synopsis: "Goes out in {n} packages · sent with {q} queries" (lib/synopsesV1 `synRows` pkgs and counts.sent) */
export const synCardExtra = (packages: number, sent: number): string =>
  `Goes out in ${plural(packages, "package", "packages")} · sent with ${plural(sent, "query", "queries")}`;
