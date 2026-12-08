/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v69 — one comp's results, as the slide-in panel has always computed them (v57 Phase 3), lifted out
 * of the page so the card's bar, the performance table and the panel read ONE computation: each query the comp has gone
 * with, grouped by how far it got as Query letters groups a letter's (`resultGroupOf` over the analytics rows, which read
 * the history), furthest first, then by date; "asked for more" is the row's own `askedForMore`.
 *
 * ⚠️ NO NEW COUNTING RULE: this is the v57 panel code moved, not rewritten.
 */
import type { Activity, Query } from "../../../types";
import type { CompRow } from "../../../lib/compsLibrary";
import { buildRows as buildAnalyticsRows } from "../../../lib/analytics";
import { RESULT_GROUPS, resultGroupOf } from "../../../lib/queryLetters";
import type { PanelResults57 } from "./CompPanel57";

export function compResults69(row: CompRow, queries: readonly Query[], activities: readonly Activity[]): PanelResults57 {
  const ids = new Set(row.queries.map((q) => q.id));
  const mine = queries.filter((q) => ids.has(q.id));
  const arows = new Map(buildAnalyticsRows(mine, [...activities], [], 0).map((r) => [r.id, r]));
  const nameOf = new Map(row.letters.map((l) => [l.id, l.name]));
  const byId = new Map(mine.map((q) => [q.id, q]));
  const rowsOut = row.queries.flatMap((q) => {
    const full = byId.get(q.id);
    return full ? [{ q, group: resultGroupOf(full, arows), letter: nameOf.get(q.letterId) ?? "" }] : [];
  })
    .sort((a, b) => (RESULT_GROUPS.indexOf(a.group) - RESULT_GROUPS.indexOf(b.group)) || (a.q.dateSent ?? "").localeCompare(b.q.dateSent ?? ""));
  const groups = { full: 0, partial: 0, waiting: 0, closed: 0 };
  for (const r of rowsOut) groups[r.group] += 1;
  return { sent: rowsOut.length, more: row.askedForMore, groups, rows: rowsOut, letters: new Set(rowsOut.map((r) => r.q.letterId)).size };
}
