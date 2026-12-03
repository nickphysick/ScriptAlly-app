/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ══ VERSIONS v7 — the family tree's pure helpers (design-refs/versions-v7: `treeHtml`, `treeMove`, `timeline`) ═══════
 *
 * Additive to lib/versionsV2 and lib/bookVersions, whose logic does not change. Nothing here reads a query or writes.
 *
 *   · `treeLayout` — Original top-left, read left to right. A version's FIRST child (lowest num) continues the same row;
 *     each later child starts a new row below; a parent sits on its first child's row. Archived versions are not in the
 *     tree: a live version whose parent is archived connects to its NEAREST LIVE ANCESTOR.
 *   · `pathToRoot` — the open version back to Original (the navy path).
 *   · `treeMove` — the arrow keys: Left = parent, Right = first child, Up / Down = the nearest card in the row above /
 *     below (the ref's metric: rows count ten times columns).
 *   · `cardWidth` — min(276, share of the width), never under 216; under that the tree box scrolls sideways.
 *   · `connectorPath` — squared connectors: 22 across from the parent's edge, a 14px rounded corner, down or up, another
 *     corner, across to the child.
 *   · the timeline's axis, positions and lanes; the page's few counted words.
 */
import type { VersionFields } from "./bookVersions";
import { MONTHS_SHORT } from "./dates";

/* ══ the tree ═══════════════════════════════════════════════════════════════════════════════════════════════════ */

/** The gap between columns. */
export const TREE_GAP = 72;
export const CARD_MAX = 276;
export const CARD_MIN = 216;
/** How far a connector runs from the parent's right edge before it turns. */
export const CONNECT_RUN = 22;
export const CONNECT_R = 14;

export interface TreeNodeIn { id: string; num: number; parentId: string | null; archived: boolean }
export interface TreePos { col: number; row: number }
export interface TreeLayout {
  /** live versions only */
  pos: Map<string, TreePos>;
  /** each live version's nearest live ancestor (null at a root) */
  parent: Map<string, string | null>;
  /** each live version's live children, by number */
  kids: Map<string, string[]>;
  /** the walk order (depth first, children by number) */
  order: string[];
  cols: number;
  rows: number;
}

export function treeLayout(versions: readonly TreeNodeIn[]): TreeLayout {
  const byId = new Map(versions.map((v) => [v.id, v]));
  const live = versions.filter((v) => !v.archived);
  const liveParent = (v: TreeNodeIn): string | null => {
    const seen = new Set<string>([v.id]);
    let p = v.parentId ? byId.get(v.parentId) ?? null : null;
    while (p && p.archived && !seen.has(p.id)) { seen.add(p.id); p = p.parentId ? byId.get(p.parentId) ?? null : null; }
    return p && !p.archived && !seen.has(p.id) ? p.id : null;
  };
  const parent = new Map<string, string | null>();
  const kids = new Map<string, string[]>();
  for (const v of live) parent.set(v.id, liveParent(v));
  const byNum = (a: string, b: string) => (byId.get(a)!.num - byId.get(b)!.num) || (a < b ? -1 : 1);
  for (const v of live) {
    const p = parent.get(v.id);
    if (p) kids.set(p, [...(kids.get(p) ?? []), v.id]);
  }
  for (const [k, list] of kids) kids.set(k, [...list].sort(byNum));
  const pos = new Map<string, TreePos>();
  const order: string[] = [];
  const placed = new Set<string>();
  let next = 0, cols = 0;
  const walk = (ids: readonly string[], depth: number) => {
    for (const id of ids) {
      if (placed.has(id)) continue;
      placed.add(id);
      order.push(id);
      cols = Math.max(cols, depth + 1);
      const k = (kids.get(id) ?? []).filter((c) => !placed.has(c));
      if (k.length) { walk(k, depth + 1); pos.set(id, { col: depth, row: pos.get(k[0])!.row }); }
      else pos.set(id, { col: depth, row: next++ });
    }
  };
  const roots = live.filter((v) => !parent.get(v.id)).map((v) => v.id).sort(byNum);
  walk(roots, 0);
  /* a cycle leaves its members unreached from any root: lay each out as a root of its own rather than drop it */
  for (const v of [...live].sort((a, b) => byNum(a.id, b.id))) if (!placed.has(v.id)) walk([v.id], 0);
  return { pos, parent, kids, order, cols, rows: next };
}

/** The open version back to its root, through live versions (the navy path), the version itself first. */
export function pathToRoot(t: TreeLayout, id: string): Set<string> {
  const out = new Set<string>();
  for (let x: string | null | undefined = t.pos.has(id) ? id : null; x && !out.has(x); x = t.parent.get(x)) out.add(x);
  return out;
}

export function treeMove(t: TreeLayout, id: string, key: string): string | null {
  const me = t.pos.get(id);
  if (!me) return null;
  if (key === "ArrowLeft") return t.parent.get(id) ?? null;
  if (key === "ArrowRight") return t.kids.get(id)?.[0] ?? null;
  if (key !== "ArrowUp" && key !== "ArrowDown") return null;
  let best: string | null = null, bd = Infinity;
  for (const other of t.order) {
    if (other === id) continue;
    const q = t.pos.get(other)!;
    const dr = q.row - me.row;
    if (key === "ArrowDown" ? dr <= 0 : dr >= 0) continue;
    const d = Math.abs(dr) * 10 + Math.abs(q.col - me.col);
    if (d < bd) { bd = d; best = other; }
  }
  return best;
}

/** A card's width for `avail` px across `cols` columns; `scroll` when it would go under the minimum. */
export function cardWidth(avail: number, cols: number): { width: number; scroll: boolean } {
  const c = Math.max(1, cols);
  const share = Math.floor((avail - (c - 1) * TREE_GAP) / c);
  if (share < CARD_MIN) return { width: CARD_MIN, scroll: true };
  return { width: Math.min(CARD_MAX, share), scroll: false };
}

/** A squared connector from (x1, y1) — the parent's right edge — to (x2, y2), the child's left edge. */
export function connectorPath(x1: number, y1: number, x2: number, y2: number): string {
  if (y1 === y2) return `M${x1} ${y1}H${x2}`;
  const mx = x1 + CONNECT_RUN, s = y2 > y1 ? 1 : -1, r = Math.min(CONNECT_R, Math.abs(y2 - y1) / 2);
  return `M${x1} ${y1}H${mx - r}Q${mx} ${y1} ${mx} ${y1 + s * r}V${y2 - s * r}Q${mx} ${y2} ${mx + r} ${y2}H${x2}`;
}

/* ══ words ══════════════════════════════════════════════════════════════════════════════════════════════════════ */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** The header's title: live versions counted. */
export const versionsTitle = (n: number): string => (n === 0 ? "No versions yet" : plural(n, "version", "versions"));
export const changesWord = (n: number): string => plural(n, "change", "changes");
export const askedLine = (more: number, sent: number): string => (sent ? `${more} of ${sent} asked for more` : "Not sent yet");

/**
 * "Use it for new queries" off: `saveNewVersion` always makes the new version in use, so put the version that was in use
 * back. With nothing in use before (the first save) the new one stays in use.
 */
export function keepInUse(f: VersionFields, use: boolean, was: string | null): VersionFields {
  return use || !was ? f : { ...f, inUseBookVersionId: was };
}

/* ══ "When each version went out" ═══════════════════════════════════════════════════════════════════════════════ */

const at = (day: string) => Date.parse(`${day}T12:00:00Z`);

/** Where a day sits between the axis start and today, 0–100, clamped. */
export function timelinePct(day: string, start: string, today: string): number {
  const span = at(today) - at(start);
  if (!(span > 0)) return 100;
  return Math.max(0, Math.min(100, ((at(day) - at(start)) / span) * 100));
}

/**
 * Where the axis starts (ruling 10, 3 Dec): whichever is earlier, the first version saved or the first query sent on
 * the book (`sentDays`, any order, blanks ignored). Queries sent before Original was saved then sit on the axis.
 */
export function axisFrom(firstSaved: string, sentDays: readonly (string | null)[]): string {
  return sentDays.reduce<string>((min, d) => (d && d < min ? d : min), firstSaved);
}

/** The month axis: from the first of `from`'s month (`axisFrom`), a tick at each month's first day. */
export function monthTicks(from: string, today: string): { start: string; ticks: { label: string; pct: number }[] } {
  const start = `${from.slice(0, 7)}-01`;
  const ticks: { label: string; pct: number }[] = [];
  let y = +start.slice(0, 4), m = +start.slice(5, 7) - 1;
  for (let guard = 0; guard < 240; guard++) {
    const day = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    if (at(day) > at(today)) break;
    ticks.push({ label: MONTHS_SHORT[m], pct: timelinePct(day, start, today) });
    m += 1; if (m > 11) { m = 0; y += 1; }
  }
  return { start, ticks };
}

/** The ref's lanes: a mark within 1.7% of the one before steps to the next lane (three, then round again). */
export function markLanes(pcts: readonly number[]): number[] {
  let last = -99, lane = 0;
  return pcts.map((p) => { lane = p - last < 1.7 ? (lane + 1) % 3 : 0; last = p; return lane; });
}
