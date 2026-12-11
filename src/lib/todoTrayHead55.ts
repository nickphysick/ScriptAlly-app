/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do list v55 (design-refs/todo-list-v55/todo-tray-head-v2.html) — the tray head's words and the two derivations it
 * draws: the filter line (D4). Pure: no React, no IO. (The collapsed strip's counts, D5, went with the strip in Tasks
 * overview v1.1: the folded list is the labelled rail, WsRail.)
 */
import { type WsFilters, type WsGrouping, type WsTask, type WsWhen } from "./todoWs";

/** the "Group by" hints, verbatim from the mock */
export const TRAY_GROUP_HINT: Record<WsGrouping, string> = {
  category: "Agents waiting · Nudges · Gone quiet · Housekeeping",
  urgency: "Needs you now · Housekeeping",
  when: "Past expected · This week · Coming up · No date",
  agent: "What you owe each person",
  none: "One flat list",
};

/** a when chip's word, verbatim from the mock (the brief names "No date") */
export const TRAY_WHEN_WORD: Record<WsWhen, string> = { Overdue: "Past expected", "Due this week": "Due this week", "Coming up": "Coming up", "No date": "No date" };

/** the filters on, in the menu's order, as the line names them; empty when none is on (grouping is never a filter) */
export function filterWords(f: WsFilters): string[] {
  return [...f.types, ...[...f.whens].map((w) => TRAY_WHEN_WORD[w])];
}

/** "Showing {x} of {y}: {filters}", or null when no filter is on */
export function filterLine(f: WsFilters, shown: number, total: number): string | null {
  const w = filterWords(f);
  return w.length ? `Showing ${shown} of ${total}: ${w.join(", ")}` : null;
}
