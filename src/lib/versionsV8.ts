/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the workspace's pure helpers (design-refs/versions-v8): the Making changes card's change list and the
 * columns' order and words. ("Samples sent" went in Versions v15: lib/versionsV15 `seenOf`, "What agents have seen".)
 */
import { MAX_CHANGES, MAX_CHANGE_LEN } from "./bookVersions";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/* ── the Making changes card's change list ── */

/** The line under the changes box before any change is listed. */
export const CHANGES_HINT = "Press Enter after each change. You can paste a list too.";

/** "{n} changes so far. Keep typing to add another." once one is listed. */
export const changesHint = (n: number): string => (n ? `${plural(n, "change", "changes")} so far. Keep typing to add another.` : CHANGES_HINT);

/** A leading bullet or list number ("- ", "• ", "* ", "3. ", "2) "), never a number inside the change. */
const LEAD = /^[\s\-–•*·]*(?:\d+[.)]\s+)?[\s\-–•*·]*/;

/** Pasted text with line breaks → one change per line, bullets and numbers stripped, each cut to 80 characters. */
export function pastedChanges(text: string): string[] {
  return text.split(/\r?\n|\r/).map((l) => l.replace(LEAD, "").trim().slice(0, MAX_CHANGE_LEN)).filter(Boolean);
}

/** The list with `incoming` appended, trimmed, blanks dropped, never past eight. */
export function addChanges(list: readonly string[], incoming: readonly string[]): string[] {
  const out = [...list];
  for (const raw of incoming) {
    const t = raw.trim().slice(0, MAX_CHANGE_LEN);
    if (t && out.length < MAX_CHANGES) out.push(t);
  }
  return out;
}

/* ── the columns ── */

/** One column per live version, in number order (Original is 0). */
export const columnOrder = <T extends { num: number }>(vs: readonly T[]): T[] => [...vs].sort((a, b) => a.num - b.num);

/** "1–3 of 5" from the 1-based positions of the columns in view. */
export function viewPos(inView: readonly number[], total: number): string {
  if (!inView.length) return "";
  const a = inView[0], b = inView[inView.length - 1];
  return `${a === b ? a : `${a}–${b}`} of ${total}`;
}
