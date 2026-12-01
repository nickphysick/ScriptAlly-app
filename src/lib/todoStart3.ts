/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 (design-refs/todo-start-v3/) — the pure half: the sub-line, the groups' row and the waiting
 * line capped at 120 days. The population is lib/todoArrival's; every day count is handed in (`daysOf`: the task's own
 * desk's, ws/wsStartDays, v3.1), never counted here.
 */
import { agentFirst, greetingFor, hawkHead, runPiles, type LinePoint } from "./todoArrival";
import { type WsGroupId, type WsTask } from "./todoWs";

/** a task's one day count, or null where it has none */
export type DaysOf = (t: WsTask) => number | null;
const dayWords = (n: number): string => `${n} ${n === 1 ? "day" : "days"}`;

/* ── the second line ─────────────────────────────────────────────────────────────────────────────── */

/**
 * "{Greeting}, {name}. {First} asked {n} days ago, so this is the one to start with." for a request for pages; for every
 * other task, the line Where to start already had (`hawkHead`). ⚠️ That line speaks of the list's first group and its first task
 * ("…so start with Marcus", "Nothing from agents needs you today"), so it is said only where that task IS the first: a
 * list narrowed or grouped another way can open on any other, and then the greeting stands alone.
 */
export function startSub(first: WsTask, sections: readonly { id: string; tasks: WsTask[] }[], userFirst: string, now: Date, daysOf: DaysOf): string {
  const hi = `${greetingFor(now)}${userFirst ? `, ${userFirst}` : ""}.`;
  const who = agentFirst(first);
  const n = daysOf(first);
  if (who && n != null && (first.kind === "send" || first.kind === "rr")) {
    return `${hi} ${who} asked ${n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`}, so this is the one to start with.`;
  }
  const piles = runPiles(sections);
  return piles[0]?.tasks[0]?.key === first.key ? hawkHead(piles, userFirst, now, daysOf).sub : hi;
}

/* ── the groups' row ─────────────────────────────────────────────────────────────────────────────── */

export interface GroupOldest { who: string; days: string | null }
/** the group's oldest: who (an own task, its words) and how long, as its desk counts it; null for Housekeeping */
export function groupOldest(id: WsGroupId, tasks: readonly WsTask[], daysOf: DaysOf): GroupOldest | null {
  if (id === "house" || !tasks.length) return null;
  const added = (t: WsTask) => Date.parse(t.userTask?.createdAt ?? "") || Infinity;
  const t = [...tasks].sort((a, b) => (daysOf(b) ?? -1) - (daysOf(a) ?? -1) || added(a) - added(b))[0];
  const d = daysOf(t);
  return { who: agentFirst(t) ?? t.title, days: d == null || t.kind === "own" && d === 0 ? null : d === 0 ? "today" : dayWords(d) };
}

/* ── the waiting line ────────────────────────────────────────────────────────────────────────────── */

export const LINE_CAP = 120;
export const LINE_TICKS: readonly number[] = [0, 30, 60, 90, 120];
/** up to 120 days, on the line; older, past its end (oldest first): both where there are two or fewer, else the oldest and a count */
export function cappedLine(points: readonly LinePoint[]): { on: LinePoint[]; pills: LinePoint[]; more: number } {
  const past = points.filter((p) => p.days > LINE_CAP).sort((a, b) => b.days - a.days);
  const pills = past.length > 2 ? past.slice(0, 1) : past;
  return { on: points.filter((p) => p.days <= LINE_CAP), pills, more: past.length - pills.length };
}
