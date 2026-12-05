/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 (design-refs/todo-start-v3/) — the pure half: the greeting and the reason (To-do welcome v1), and
 * the waiting line capped at 120 days. The population is lib/todoArrival's; every day count is handed in (`daysOf`: the task's own
 * desk's, ws/wsStartDays, v3.1), never counted here.
 */
import { agentFirst, greetingFor, hawkHead, runPiles, type LinePoint } from "./todoArrival";
import { type WsTask } from "./todoWs";

/** a task's one day count, or null where it has none */
export type DaysOf = (t: WsTask) => number | null;

/* ── the greeting and the reason (To-do welcome v1) ─────────────────────────────────────────────────── */

export interface StartWords { greeting: string; reason: string | null }
/**
 * Where to start's words, in two: the greeting ("{Greeting}, {name}." or "{Greeting}.") is the headline; the reason sits
 * under the first task. For a request for pages: "{First} asked {n} days ago, so this is the one to start with."; for every
 * other task, the reason Where to start already gave (`hawkHead`'s, without its greeting). ⚠️ That reason speaks of the
 * list's first group and its first task ("…so start with Marcus", "Nothing from agents needs you today"), so it is given
 * only where that task IS the first: a list narrowed or grouped another way can open on any other, and then there is none.
 */
export function startWords(first: WsTask, sections: readonly { id: string; tasks: WsTask[] }[], userFirst: string, now: Date, daysOf: DaysOf): StartWords {
  const greeting = `${greetingFor(now)}${userFirst ? `, ${userFirst}` : ""}.`;
  const who = agentFirst(first);
  const n = daysOf(first);
  if (who && n != null && (first.kind === "send" || first.kind === "rr")) {
    return { greeting, reason: `${who} asked ${n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`}, so this is the one to start with.` };
  }
  const piles = runPiles(sections);
  return { greeting, reason: piles[0]?.tasks[0]?.key === first.key ? hawkHead(piles, userFirst, now, daysOf).reason : null };
}

/** the line under the greeting: "{n} things need you today." (n: the header ring's figure, `needYou`); none at 0 */
export const needLine = (n: number): string | null => (n <= 0 ? null : n === 1 ? "1 thing needs you today." : `${n} things need you today.`);

/* ── the waiting line ────────────────────────────────────────────────────────────────────────────── */

export const LINE_CAP = 120;
export const LINE_TICKS: readonly number[] = [0, 30, 60, 90, 120];
/** up to 120 days, on the line; older, past its end (oldest first): up to two pills, then "and {n} more" (v3.2) */
export const LINE_PILLS = 2;
export function cappedLine(points: readonly LinePoint[]): { on: LinePoint[]; pills: LinePoint[]; more: number } {
  const past = points.filter((p) => p.days > LINE_CAP).sort((a, b) => b.days - a.days);
  const pills = past.slice(0, LINE_PILLS);
  return { on: points.filter((p) => p.days <= LINE_CAP), pills, more: past.length - pills.length };
}
