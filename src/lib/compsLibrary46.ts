/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 — the library's show, group and sort (design-refs/comps-v46/, `shown()`, `groupsOf()`).
 * Pure: the page hands in each comp's row (lib/compsLibrary `buildRows`) and its match (lib/compMatch), and these
 * decide which cards show, under which heading, in which order.
 *
 * ⚠️ TIES KEEP THE WRITER'S OWN ORDER (the stored array position, `CompRow.index`), as every sort on this page does.
 * ⚠️ GROUPED BY RECOMMENDED WITH THE SORT ON "YOUR ORDER", the Recommended group is ordered by the largest share first.
 */
import type { CompRow } from "./compsLibrary";
import type { CompMatch } from "./compMatch";
import { shareRatio } from "./compMatch";
import { READY_AT, shelfWhere, sortShelf, type ShelfSort, type ShelfWhere } from "./compsShelf";

export interface Item46 { row: CompRow; m: CompMatch; current: boolean }

export type Show46 = "all" | "rec" | ShelfWhere;
export type Group46 = "rec" | "used" | "kind" | "none";
export type Sort46 = ShelfSort | "match";

export const SORTS46: { key: Sort46; label: string }[] = [
  { key: "own", label: "Your order" },
  { key: "match", label: "Shares the most" },
  { key: "queries", label: "Most queries" },
  { key: "rate", label: "Best response" },
  { key: "newest", label: "Newest first" },
  { key: "az", label: "A to Z" },
];
export const GROUPS46: { key: Group46; label: string }[] = [
  { key: "rec", label: "Grouped by recommended" },
  { key: "used", label: "Grouped by where it’s used" },
  { key: "kind", label: "Grouped by book, film or TV" },
  { key: "none", label: "Not grouped" },
];

/** The "show" menu's options with their counts: All / Recommended / Sent / In a draft / Not used. */
export function showOptions(items: readonly Item46[]): { key: Show46; label: string; n: number }[] {
  const w = (x: ShelfWhere) => items.filter((i) => shelfWhere(i.row.where) === x).length;
  return [
    { key: "all", label: "All", n: items.length },
    { key: "rec", label: "Recommended", n: items.filter((i) => i.m.status === "rec").length },
    { key: "sent", label: "Sent", n: w("sent") },
    { key: "draft", label: "In a draft", n: w("draft") },
    { key: "shelf", label: "Not used", n: w("shelf") },
  ];
}

/** Show and find narrow each other. Find matches the title, the author or the publisher. */
export function filter46(items: readonly Item46[], show: Show46, find: string): Item46[] {
  const q = find.trim().toLowerCase();
  return items.filter((i) =>
    (show === "all" || (show === "rec" ? i.m.status === "rec" : shelfWhere(i.row.where) === show))
    && (!q || `${i.row.comp.title} ${i.row.comp.author ?? ""} ${i.row.comp.publisher ?? ""}`.toLowerCase().includes(q)));
}

const byShare = (a: Item46, b: Item46): number => (shareRatio(b.m) - shareRatio(a.m)) || (a.row.index - b.row.index);

export function sort46(items: readonly Item46[], sort: Sort46): Item46[] {
  if (sort === "match") return [...items].sort(byShare);
  const order = sortShelf(items.map((i) => i.row), sort);
  const at = new Map(order.map((r, i) => [r.key, i]));
  return [...items].sort((a, b) => at.get(a.row.key)! - at.get(b.row.key)!);
}

export interface Group46Out { key: string; heading: string | null; items: Item46[] }
const DEFS: Record<Exclude<Group46, "none">, [string, string][]> = {
  rec: [["rec", "Recommended"], ["needs", "Need a few details before we can check them"], ["miss", "Not recommended"]],
  used: [["cur", "In your current letter"], ["sent", "In letters you’ve sent"], ["draft", "In a draft letter"], ["shelf", "Not used yet"]],
  kind: [["book", "Books"], ["film", "Films"], ["tv", "TV"]],
};

/** The groups, each in the sorted order; an empty group is left out. Not grouped is one group with no heading. */
export function groups46(sorted: readonly Item46[], group: Group46, sort: Sort46): Group46Out[] {
  if (group === "none") return [{ key: "all", heading: null, items: [...sorted] }];
  const keyOf = (i: Item46): string =>
    group === "rec" ? i.m.status : group === "kind" ? i.row.kind : i.current ? "cur" : shelfWhere(i.row.where);
  return DEFS[group]
    .map(([key, heading]) => {
      let items = sorted.filter((i) => keyOf(i) === key);
      if (group === "rec" && key === "rec" && sort === "own") items = [...items].sort(byShare);
      return { key, heading, items };
    })
    .filter((g) => g.items.length);
}

/** A comp is ranked (and wears the postmark) once it has gone out with READY_AT queries. */
export const isRanked = (r: Pick<CompRow, "queries">): boolean => r.queries.length >= READY_AT;
