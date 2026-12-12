/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do workspace v2 · A5 (design-refs/todo-workspace-v2, `.gi i`) — THE CORNER MARK ON A TO-DO LIST ROW'S ICON.
 *
 *   · "late"  ("!", white on ink): the task is past its date — a nudge that is due, a query gone quiet, or any task
 *             whose date has passed (an own task, housekeeping, a waiting task with a date).
 *   · "in"    (arrow down-left): the task is there because the agent asked for something (the "Agents are waiting" pile).
 *   · "out"   (arrow up-right): the task follows something the writer sent (a nudge, gone quiet) and is not yet past
 *             its date.
 *   · null    no mark (own tasks and housekeeping not past their date).
 *
 * "late" wins over an arrow. Read off the task as the list holds it (`dueDays`: whole days to its date, negative past
 * it; null with no date), never stored.
 */
import type { WsTask } from "./todoWs";

export type RowMark = "in" | "out" | "late";

export const ROW_MARK_WORDS: Record<RowMark, string> = { in: "They asked", out: "You sent", late: "Past its date" };

export function rowMark(t: Pick<WsTask, "kind" | "group" | "dueDays">): RowMark | null {
  const past = t.dueDays != null && t.dueDays < 0;
  /* a nudge is on the list because it is due (today or before); one with no date of its own is due by being there */
  const nudgeDue = t.kind === "nudge" && (t.dueDays == null || t.dueDays <= 0);
  if (past || nudgeDue || t.kind === "quiet") return "late";
  if (t.group === "wait") return "in";
  if (t.kind === "nudge") return "out";
  return null;
}
