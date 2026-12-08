/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v67, Phase 2 — the Show menu as tabs (design-refs/comps-v67: `SH`, `CN`). Pure.
 * Four tabs: "All", "Recommended", "Sent with queries", "Not used yet" — v46's `showOptions` keys `all`, `rec`, `sent`,
 * `shelf` with the ref's words; v46's fifth, "In a draft", is not a tab (the ref has none). Counts are v46's, taken from
 * every comp: the search never changes them. A tab with nothing in it is not shown ("All" always is); a selected tab that
 * empties falls back to "All".
 */
import { showOptions, type Item46, type Show46 } from "../../../lib/compsLibrary46";

export type Tab67 = "all" | "rec" | "sent" | "shelf";
export const TAB_WORDS67: Record<Tab67, string> = { all: "All", rec: "Recommended", sent: "Sent with queries", shelf: "Not used yet" };
const ORDER: Tab67[] = ["all", "rec", "sent", "shelf"];

/** the tabs to show, in order, each with its count (search-blind) */
export function tabs67(items: readonly Item46[]): { key: Tab67; label: string; n: number }[] {
  const n = new Map(showOptions(items).map((o) => [o.key, o.n]));
  return ORDER.map((key) => ({ key, label: TAB_WORDS67[key], n: n.get(key) ?? 0 })).filter((t) => t.key === "all" || t.n > 0);
}

/** the tab in force: the one chosen while it has comps, otherwise "All" */
export function tabInForce67(items: readonly Item46[], chosen: Show46): Tab67 {
  return tabs67(items).find((t) => t.key === chosen)?.key ?? "all";
}
