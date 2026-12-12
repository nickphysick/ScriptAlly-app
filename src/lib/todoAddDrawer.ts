/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do workspace v2 · B (design-refs/todo-workspace-v2, the drawer) — WHAT THE ADD DRAWER WRITES, AND WHAT IT SAYS.
 *
 * One drawer, two forms. A task always has a date; a note never has one and lives on the Corkboard.
 *   · "Add task"  → the built create (`addUserTask`) with the words, `dueDate` (today, or the picked day) and the notes
 *                   in `detail` (the field the old form's "Notes" box wrote).
 *   · "Make note" → the same built create with no date (a dateless UserTask is a note: TodoNoteboardPage, WsThought),
 *                   the "More" box in `detail` (the note's second line, which the Corkboard draws under its words).
 * The words are cut to ADD_TEXT_MAX (WsThought's TEXT_MAX, the reference's 80) by the field itself.
 */
export type AddForm = "task" | "note";
export type AddWhen = "today" | "day";

export const ADD_TEXT_MAX = 80;

export interface AddDraft {
  form: AddForm;
  text: string;
  /** the second box: "Notes (optional)" on the task form, "More (optional)" on the note form — one value, kept across a swap */
  more: string;
  when: AddWhen;
  /** "YYYY-MM-DD": the day picked under "Another day" */
  day: string;
}

export const emptyDraft = (form: AddForm, tomorrowYmd: string): AddDraft => ({ form, text: "", more: "", when: "today", day: tomorrowYmd });

/** the fields handed to `addUserTask`; null when there are no words (the button is disabled, Enter does nothing) */
export function addFields(d: AddDraft, todayYmd: string): { text: string; dueDate?: string; detail?: string } | null {
  const text = d.text.trim().slice(0, ADD_TEXT_MAX);
  if (!text) return null;
  const detail = d.more.trim();
  if (d.form === "note") return { text, ...(detail ? { detail } : {}) };
  const day = d.when === "today" || d.day < todayYmd ? todayYmd : d.day;
  return { text, dueDate: day, ...(detail ? { detail } : {}) };
}

/** "Today" → "today"; any other day "Sat 19 Dec" (no comma) */
export function dayWords(ymd: string, todayYmd: string): string {
  if (ymd === todayYmd) return "today";
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getDay()];
  const mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][dt.getMonth()];
  return `${wd} ${dt.getDate()} ${mo}`;
}

/** the confirmation after the words in bold: "… is in Your tasks, for today." / "… is pinned to your Corkboard." */
export function confirmTail(fields: { dueDate?: string }, todayYmd: string): string {
  return fields.dueDate ? ` is in Your tasks, for ${dayWords(fields.dueDate, todayYmd)}.` : " is pinned to your Corkboard.";
}
