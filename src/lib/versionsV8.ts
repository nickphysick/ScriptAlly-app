/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the workspace's pure helpers (design-refs/versions-v8): the Making changes card's change list, the
 * columns' order and words, and each column's "Samples sent".
 *
 * ⚠️ NOTHING HERE DERIVES QUERY STATE. Samples are read three ways, each through the app's existing reader:
 *    · the sample that went with the query: its `materialsWanted` item, named by lib/materials `formatQueryMaterial`
 *      (the one place a material becomes words) and drawn by lib/materialIcon `materialIconKind`;
 *    · a partial sent after a request: the analytics row's Partial Sent rung (`stageMs`, lib/analytics, read off the
 *      activity log), named by lib/qcCardStory `partialAsked` (the query card's own words for what was asked);
 *    · the full manuscript sent: the analytics row's `fullSentMs`.
 * ⚠️ WITHDRAWN IS LEFT OUT (v2's `counts`), as everywhere else on the page.
 */
import { QueryStatus, type Query, type QueryMaterial } from "../types";
import type { AnalyticsRow } from "./analytics";
import { MAX_CHANGES, MAX_CHANGE_LEN } from "./bookVersions";
import { formatQueryMaterial } from "./materials";
import { materialIconKind, type MaterialIconKind } from "./materialIcon";
import { partialAsked } from "./qcCardStory";
import { SAMPLE_MATERIAL, isSampleItem, sampleOfItem } from "./sentSample";
import { counts } from "./versionsV2";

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

/** The tile's line: "The same manuscript, {n} changes on from {parent}" / "{title} as you first sent it". */
export function columnSub(v: { original: boolean; changes: readonly string[] }, parentName: string | null, title: string): string {
  return v.original || !parentName ? `${title} as you first sent it` : `The same manuscript, ${plural(v.changes.length, "change", "changes")} on from ${parentName}`;
}

/** "1–3 of 5" from the 1-based positions of the columns in view. */
export function viewPos(inView: readonly number[], total: number): string {
  if (!inView.length) return "";
  const a = inView[0], b = inView[inView.length - 1];
  return `${a === b ? a : `${a}–${b}`} of ${total}`;
}

/* ── Samples sent ── */

export interface SampleRow { label: string; icon: MaterialIconKind | "full" | null; n: number }

/** The last line for counted queries that record no opening sample (Versions v8 follow-up, 5 Dec). */
export const NO_SAMPLE = "No sample recorded";

/** The sample item that went with a query, or null (the same test as lib/sentSample `sampleOfMaterials`). */
const openingItem = (q: Pick<Query, "materialsWanted">): string | QueryMaterial | null => {
  for (const it of (q.materialsWanted ?? []) as (string | QueryMaterial)[]) if (isSampleItem(it) && sampleOfItem(it)) return it;
  return null;
};

/**
 * One row per sample label, most-sent first (ties keep the order first met): the sample each counted query went with,
 * then a partial and the full manuscript sent after a request. Counted queries that record no opening sample are one
 * last line, "No sample recorded" (no icon), so the opening lines plus it equal the version's sent.
 */
export function samplesSent(queries: readonly Query[], rows: ReadonlyMap<string, AnalyticsRow>): SampleRow[] {
  const out = new Map<string, SampleRow>();
  const bump = (label: string, icon: SampleRow["icon"]) => {
    const r = out.get(label);
    if (r) r.n++; else out.set(label, { label, icon, n: 1 });
  };
  let none = 0;
  for (const q of queries) {
    if (!counts(q)) continue;
    const it = openingItem(q);
    if (it) bump(formatQueryMaterial(it), materialIconKind(it));
    else none++;
    const row = rows.get(q.id);
    if (row?.stageMs?.[QueryStatus.PARTIAL_SENT] != null) {
      const kind = materialIconKind({ material: SAMPLE_MATERIAL, type: q.materialsRequestedType, quantity: q.materialsRequestedQuantity } as QueryMaterial);
      bump(partialAsked(q), kind ?? "pages");
    }
    if (row?.fullSentMs != null) bump("Full manuscript", "full");
  }
  const ranked = [...out.values()].map((r, i) => ({ r, i })).sort((a, b) => b.r.n - a.r.n || a.i - b.i).map((x) => x.r);
  return none ? [...ranked, { label: NO_SAMPLE, icon: null, n: none }] : ranked;
}
