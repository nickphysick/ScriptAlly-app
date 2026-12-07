/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 (7 Dec; design-refs/submission-packages-v64, `.tb`) — the toolbar's words and the list's
 * three orders, pure and unit-locked. Counts, verdicts and thresholds stay lib/packagesV62's.
 *
 * ⚠️ NOT REMEMBERED: the order and Live / Retired are page state, reset on every visit.
 * ⚠️ "MOST SUCCESSFUL" IS ASKED ÷ SENT, as the chart's sort (lib/packagesV63 `chartOrder`): ties to more sent, then the
 *    list's order; nothing sent last.
 */
import { chartOrder, type ChartFigures } from "./packagesV63";

export const TOOLBAR_HEADING = "Your packages";
export type ListView = "live" | "ret";
export const liveLabel = (n: number): string => `Live ${n}`;
export const retiredLabel = (n: number): string => `Retired ${n}`;
export const NO_RETIRED = "No retired packages.";

export type ListOrder = "use" | "new" | "best";
export const ORDER_MENU_TITLE = "Order the list";
/** the menu's order; the first is where the page opens */
export const LIST_ORDERS: readonly { k: ListOrder; label: string }[] = [
  { k: "use", label: "In use first" },
  { k: "new", label: "Newest first" },
  { k: "best", label: "Most successful first" },
];
export const orderLabel = (k: ListOrder): string => LIST_ORDERS.find((o) => o.k === k)!.label;

export interface ListItem { id: string; createdDate: string }

/**
 * The list in the chosen order. `items` arrive in the built order (v63's), which every tie falls back on.
 *   use  — the package in use, then the built order
 *   new  — by created date, newest first (an unreadable date goes last)
 *   best — asked ÷ sent, highest first; ties to more sent; nothing sent last
 */
export function listOrder<T extends ListItem>(items: readonly T[], k: ListOrder, inUseId: string | null, fig: (x: T) => ChartFigures): T[] {
  if (k === "best") return chartOrder(items, "best", fig);
  if (k === "use") {
    const u = items.find((x) => x.id === inUseId);
    return u ? [u, ...items.filter((x) => x !== u)] : [...items];
  }
  const at = (x: T) => { const t = Date.parse(x.createdDate); return Number.isFinite(t) ? t : -Infinity; };
  return items.map((x, i) => ({ x, i })).sort((a, b) => at(b.x) - at(a.x) || a.i - b.i).map((r) => r.x);
}
