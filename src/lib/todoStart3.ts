/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 (design-refs/todo-start-v3/) — the pure half: the sub-line, the groups' row and the waiting
 * line capped at 120 days. The population and every day count are lib/todoArrival's (the number the tray row shows).
 */
import { agentFirst, greetingFor, hawkHead, lineDays, runPiles, type LinePoint } from "./todoArrival";
import { daysWaiting, type WsGroupId, type WsTask } from "./todoWs";

const dayWords = (n: number): string => `${n} ${n === 1 ? "day" : "days"}`;

/* ── the second line ─────────────────────────────────────────────────────────────────────────────── */

/**
 * "{Greeting}, {name}. {First} asked {n} days ago, so this is the one to start with." for a request for pages; for every
 * other task, the line Where to start already had (`hawkHead`). ⚠️ That line speaks of the list's first group and its first task
 * ("…so start with Marcus", "Nothing from agents needs you today"), so it is said only where that task IS the first: a
 * list narrowed or grouped another way can open on any other, and then the greeting stands alone.
 */
export function startSub(first: WsTask, sections: readonly { id: string; tasks: WsTask[] }[], userFirst: string, now: Date): string {
  const hi = `${greetingFor(now)}${userFirst ? `, ${userFirst}` : ""}.`;
  const who = agentFirst(first);
  const n = daysWaiting(first, now.getTime());
  if (who && n != null && (first.kind === "send" || first.kind === "rr")) {
    return `${hi} ${who} asked ${n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`}, so this is the one to start with.`;
  }
  const piles = runPiles(sections);
  return piles[0]?.tasks[0]?.key === first.key ? hawkHead(piles, userFirst, now).sub : hi;
}

/* ── the groups' row ─────────────────────────────────────────────────────────────────────────────── */

export interface GroupOldest { who: string; days: string | null }
/** the group's oldest: who (an own task, its words) and how long its row says; null for Housekeeping */
export function groupOldest(id: WsGroupId, tasks: readonly WsTask[], nowMs: number): GroupOldest | null {
  if (id === "house" || !tasks.length) return null;
  const added = (t: WsTask) => Date.parse(t.userTask?.createdAt ?? "") || Infinity;
  const t = [...tasks].sort((a, b) => (lineDays(b, nowMs) ?? -1) - (lineDays(a, nowMs) ?? -1) || added(a) - added(b))[0];
  const d = lineDays(t, nowMs);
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
