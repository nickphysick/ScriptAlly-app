/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4.1 — ONE SET OF PILES. Birds-eye's groups are the filter panel's and the List's own: the one
 * classifier (lib/smart172 `stand172`) read off each query's List row, in the List's order (`LIST172`), under three
 * headings — Needs action (its five piles as sub-headings), No action needed, Closed. Every query given is in exactly one
 * group, a query with no dated history included, so the counts cannot part from the panel's.
 * The phone's groups (lib/birdsWorld `bwGroups`) are its own; only their order inside a group is borrowed.
 */
import { bwGroups, type BwRow } from "./birdsWorld";
import { ACT172, LIST172, LIST_LABEL172, stand172, type Stand172 } from "./smart172";
import type { QcRow } from "./qcSummary";

export type PileKey = Stand172 | "closed";
export interface BirdsPile { k: PileKey; label: string; rows: BwRow[] }
/** a heading: `act` holds its piles as sub-headings; the other two are their one pile */
export interface BirdsTop { k: "act" | "window" | "closed"; label: string; n: number; piles: BirdsPile[] }

export function birdsPiles(rows: readonly BwRow[], rowOf: (id: string) => QcRow | null, nowMs: number, quietDays: number): BirdsTop[] {
  /* inside a pile, Birds-eye's own order (most of its window used first; the latest closed first), then the undated */
  const drawn = bwGroups(rows, "all", quietDays).flatMap((g) => g.rows), seen = new Set(drawn.map((r) => r.id));
  const all = [...drawn, ...rows.filter((r) => !seen.has(r.id))];
  const of = new Map<PileKey, BwRow[]>(LIST172.map((k) => [k, []]));
  for (const r of all) { const q = rowOf(r.id); of.get(q ? stand172(q, nowMs) : r.closed ? "closed" : "window")!.push(r); }
  const isAct = (k: PileKey) => (ACT172 as readonly string[]).includes(k);
  const piles = LIST172.map((k) => ({ k, label: LIST_LABEL172[k], rows: of.get(k)! })).filter((p) => p.rows.length);
  const top = (k: BirdsTop["k"], label: string, ps: BirdsPile[]): BirdsTop => ({ k, label, n: ps.reduce((n, p) => n + p.rows.length, 0), piles: ps });
  return [top("act", "Needs action", piles.filter((p) => isAct(p.k))), top("window", LIST_LABEL172.window, piles.filter((p) => p.k === "window")), top("closed", LIST_LABEL172.closed, piles.filter((p) => p.k === "closed"))].filter((t) => t.piles.length);
}
/** the folds kept on this device: Needs action and No action needed. v1.4.2: a pile is a slim line under Needs action and
 *  never folds on its own, and Closed opens folded on every visit, so neither is kept */
export const keepPileFolds = (xs: readonly string[]): string[] => xs.filter((x) => x === "act" || x === "window");
