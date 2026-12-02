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
import { ACT172, LIST172, LIST_LABEL172, nextMs172, stand172, type Stand172 } from "./smart172";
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

/** v1.4.2 — THE HAWK'S LINES on the desktop, with every count from the panel's piles (lib/smart172 `stand172`, as above).
 *  The first: "{N} need you: an offer to answer, 3 to send, 2 to date and 11 to nudge or close." — empty parts left out, the
 *  last two joined with "and"; "Nothing needs you right now." when none do. The others are the phone's (lib/birdsWorld
 *  `tips`), counted the panel's way: what waits on you (offers and materials), replies due this week (No action needed with
 *  its date 0–7 days ahead, `nextMs172`), the first query gone quiet (Consider closing), and the days on the hunt. */
export function birdsHawk(tops: readonly BirdsTop[], rows: readonly BwRow[], rowOf: (id: string) => QcRow | null, nowMs: number): string[] {
  const pile = (k: PileKey) => tops.flatMap((t) => t.piles).find((p) => p.k === k)?.rows ?? [];
  const n = (k: PileKey) => pile(k).length;
  const offers = n("offer"), chase = n("nudge") + n("close");
  const parts = [offers ? (offers === 1 ? "an offer to answer" : `${offers} offers to answer`) : "", n("req") ? `${n("req")} to send` : "", n("nodate") ? `${n("nodate")} to date` : "", chase ? `${chase} to nudge or close` : ""].filter(Boolean);
  const need = ACT172.reduce((t, k) => t + n(k), 0);
  const out = [need ? `${need} need${need === 1 ? "s" : ""} you: ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0]}.` : "Nothing needs you right now."];
  const you = offers + n("req");
  if (you) out.push(`${you} ${you === 1 ? "thing is" : "things are"} waiting on you. The ball’s in your court.`);
  const sod = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const wk = pile("window").filter((r) => { const q = rowOf(r.id), t = q ? nextMs172(q, nowMs) : null; if (t == null) return false; const d = Math.round((sod(t) - sod(nowMs)) / 86_400_000); return d >= 0 && d <= 7; }).length;
  out.push(wk ? `${wk} ${wk === 1 ? "reply is" : "replies are"} due this week. Fingers crossed.` : "No replies due this week. A good week to send a few more.");
  const quiet = pile("close")[0];
  if (quiet) out.push(`${quiet.name} has gone quiet. A nudge, or time to let it go?`);
  const firsts = rows.filter((r) => r.ev.length).map((r) => r.ev[0].d);
  if (firsts.length) { const d = -Math.min(...firsts); out.push(`${d} ${d === 1 ? "day" : "days"} on the hunt. Most searches take months, not weeks. Keep going.`); }
  return out;
}
