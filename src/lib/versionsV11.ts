/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 (6 Dec; design-refs/versions-v11) — the page's pure parts: the list's two orders (number order, and the
 * tree "Show how they connect" draws), the one "Most asked for more" version, the batches by month, and the words.
 * Every figure comes from lib/versionsV2's `versionFacts` (via `factsCounts`); nothing here reads Firestore or writes.
 *
 * ⚠️ A BATCH IS A RUN OF ONE VERSION'S QUERIES, EACH SENT WITHIN 6 DAYS OF THE ONE BEFORE IT (`BATCH_GAP_DAYS`). A block
 *    sits in the month of its batch's FIRST query.
 * ⚠️ THE LIST'S TREE IS DRAWN FROM `parentId`. A version whose parent is archived hangs from the nearest live ancestor;
 *    one whose chain reaches no live version is a root. The indent stops at `MAX_INDENT` levels.
 * ⚠️ "MOST ASKED FOR MORE" GOES TO AT MOST ONE LIVE VERSION: the highest asked-for-more count; a tie on count goes to the
 *    higher asked-for-more ÷ sent; still level, or a top count of 0, and nobody gets it.
 */
import type { Query } from "../types";
import type { AnalyticsRow } from "./analytics";
import type { V2Version } from "./bookVersions";
import { MONTHS_SHORT } from "./dates";
import { dayOfStored, isMore } from "./versionsV2";

/* ══ words ═════════════════════════════════════════════════════════════════════════════════════════════════════════ */
export const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** the header's line: "{n} versions of {title}" */
export const versionsLine = (n: number, title: string): string => `${plural(n, "version", "versions")} of ${title}`;
/** a tile's and an archived strip's figure */
export const askedFor = (more: number, sent: number): string => (sent ? `${more} of ${sent} asked for more` : "Not sent yet");
/** the first box's heading on "The changes" */
export const changesFrom = (n: number, parent: string): string => `${plural(n, "change", "changes")} from ${parent}`;
/** a row's line in batches by month */
export const batchesLine = (queries: number, batches: number): string =>
  queries ? `${plural(queries, "query", "queries")} in ${plural(batches, "batch", "batches")}` : "Not sent yet";

export const V11 = {
  title: "Versions",
  newVersion: "+ New version",
  how: "How it works",
  explainerHeading: "Changed your manuscript? Save it as a version.",
  explainerLine: "Pick the version when you log a query, and this page shows which ones agents ask to read more of.",
  connect: "Show how they connect",
  plain: "Show as a plain list",
  inUse: "In use",
  use: "Use for new queries",
  edit: "Edit name and word count",
  newFrom: "New version from this",
  archive: "Archive",
  tabChanges: "The changes",
  tabResults: "Results",
  whereStarted: "Where you started",
  originalNote: "This is the manuscript before any changes. Every other version starts from it.",
  samples: "Samples sent",
  replies: "Replies so far",
  sentWith: "Queries sent with this version",
  most: "Most asked for more",
  whenHeading: "When they went and where they're at",
  whenLine: "Each batch of queries you sent, and the version that went with it.",
  whenArt: "the Courier with a mailbag",
  archived: "Archived",
  archivedLine: "Versions you've stopped sending. Their results stay.",
  bringBack: "Bring back",
} as const;

/* ══ numbers ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
/** Each version's number as the page draws it: its place in number order, Original 1 (archived ones keep theirs). */
export function displayNumbers(versions: readonly V2Version[]): Map<string, number> {
  return new Map([...versions].sort((a, b) => a.num - b.num).map((v, i) => [v.id, i + 1]));
}

/* ══ the list ══════════════════════════════════════════════════════════════════════════════════════════════════════ */
/** The guide cells before a tile in the tree: "" a line runs on past this row, "s" nothing, "t" a branch with more
 *  below, "l" the last branch (the line turns into the tile). */
export type Gut = "" | "s" | "t" | "l";
export interface ListRow { v: V2Version; depth: number; gut: Gut[] }
export const MAX_INDENT = 4;

export const plainOrder = (live: readonly V2Version[]): ListRow[] =>
  [...live].sort((a, b) => a.num - b.num).map((v) => ({ v, depth: 0, gut: [] }));

/** The nearest live ancestor of `v` (its parent, or the parent's parent when that is archived …), or null. */
export function liveParent(v: V2Version, all: readonly V2Version[]): V2Version | null {
  const by = new Map(all.map((x) => [x.id, x]));
  const seen = new Set<string>([v.id]);
  let p = v.parentId ? by.get(v.parentId) ?? null : null;
  while (p && p.archived) {
    if (seen.has(p.id)) return null;
    seen.add(p.id);
    p = p.parentId ? by.get(p.parentId) ?? null : null;
  }
  return p && !seen.has(p.id) ? p : null;
}

/** Original (and any other root) first; under each version the versions that started from it, in number order. */
export function treeOrder(live: readonly V2Version[], all: readonly V2Version[]): ListRow[] {
  const liveIds = new Set(live.map((v) => v.id));
  const kids = new Map<string | null, V2Version[]>();
  for (const v of live) {
    const p = liveParent(v, all);
    const k = p && liveIds.has(p.id) ? p.id : null;
    kids.set(k, [...(kids.get(k) ?? []), v]);
  }
  for (const list of kids.values()) list.sort((a, b) => a.num - b.num);
  const out: ListRow[] = [];
  const seen = new Set<string>();
  /** `trail`: for each ancestor level below the root, whether that ancestor has more siblings after it */
  const walk = (v: V2Version, depth: number, trail: boolean[], last: boolean) => {
    if (seen.has(v.id)) return;
    seen.add(v.id);
    const gut: Gut[] = depth === 0 ? [] : [...trail.map((more): Gut => (more ? "" : "s")), last ? "l" : "t"];
    out.push({ v, depth: Math.min(depth, MAX_INDENT), gut: gut.slice(-MAX_INDENT) });
    const ch = kids.get(v.id) ?? [];
    ch.forEach((c, i) => walk(c, depth + 1, depth === 0 ? [] : [...trail, !last], i === ch.length - 1));
  };
  (kids.get(null) ?? []).forEach((r) => walk(r, 0, [], true));
  /* a cycle in parentId (never written by the app) would leave versions out: they go last, flat */
  for (const v of [...live].sort((a, b) => a.num - b.num)) if (!seen.has(v.id)) out.push({ v, depth: 0, gut: [] });
  return out;
}

/* ══ "Most asked for more" ═════════════════════════════════════════════════════════════════════════════════════════ */
export interface MoreSent { id: string; more: number; sent: number }
export function mostAskedForMore(list: readonly MoreSent[]): string | null {
  const top = Math.max(0, ...list.map((x) => x.more));
  if (top === 0) return null;
  const atTop = list.filter((x) => x.more === top);
  if (atTop.length === 1) return atTop[0].id;
  const share = (x: MoreSent) => (x.sent ? x.more / x.sent : 0);
  const best = Math.max(...atTop.map(share));
  const atBest = atTop.filter((x) => share(x) === best);
  return atBest.length === 1 ? atBest[0].id : null;
}

/* ══ batches by month ══════════════════════════════════════════════════════════════════════════════════════════════ */
export const BATCH_GAP_DAYS = 6;
export interface Batch { first: string; last: string; n: number; more: number; ids: string[] }

const dayNo = (day: string) => Math.round(Date.parse(`${day}T12:00:00Z`) / 864e5);
/** a query's sent day: the stored day, else the history's send time */
export const sentDayOf = (q: Query, rows: ReadonlyMap<string, AnalyticsRow>): string | null => {
  const d = dayOfStored(q.dateSent);
  if (d) return d;
  const ms = rows.get(q.id)?.sentMs;
  return typeof ms === "number" ? new Date(ms).toISOString().slice(0, 10) : null;
};

/** One version's counted queries (Withdrawn already left out by `versionFacts`) cut into batches; undated ones left out. */
export function batchesOf(qs: readonly Query[], rows: ReadonlyMap<string, AnalyticsRow>): Batch[] {
  const dated = qs.map((q) => ({ q, d: sentDayOf(q, rows) })).filter((x): x is { q: Query; d: string } => !!x.d)
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  const out: Batch[] = [];
  let prev: string | null = null;
  for (const { q, d } of dated) {
    const cur = out[out.length - 1];
    if (cur && prev && dayNo(d) - dayNo(prev) <= BATCH_GAP_DAYS) {
      cur.last = d; cur.n += 1; cur.ids.push(q.id);
      if (isMore(q, rows as Map<string, AnalyticsRow>)) cur.more += 1;
    } else {
      out.push({ first: d, last: d, n: 1, more: isMore(q, rows as Map<string, AnalyticsRow>) ? 1 : 0, ids: [q.id] });
    }
    prev = d;
  }
  return out;
}

/** "13 May", "6–10 Jul", "28 May – 2 Jun" */
export function batchRange(first: string, last: string): string {
  const f = first.split("-").map(Number);
  const l = last.split("-").map(Number);
  const day = (p: number[]) => `${p[2]} ${MONTHS_SHORT[p[1] - 1]}`;
  if (first === last) return day(f);
  if (f[0] === l[0] && f[1] === l[1]) return `${f[2]}–${day(l)}`;
  return `${day(f)} – ${day(l)}`;
}

/** a month as a number (year × 12 + month index) */
export const monthKey = (day: string): number => { const [y, m] = day.split("-").map(Number); return y * 12 + (m - 1); };
export interface MonthCol { key: number; label: string }
/** Every calendar month from `from`'s to `to`'s, short names. */
export function monthColumns(from: string, to: string): MonthCol[] {
  const out: MonthCol[] = [];
  for (let k = monthKey(from), end = monthKey(to); k <= end; k++) out.push({ key: k, label: MONTHS_SHORT[k % 12] });
  return out;
}
/** The first column: the month the earliest live version was saved — or, if any batch went out earlier (queries logged
 *  before Original was saved count towards it), that batch's month, so no block falls off the left. */
export function firstMonthDay(saved: readonly string[], batchFirsts: readonly string[], today: string): string {
  const all = [...saved, ...batchFirsts].filter(Boolean).sort();
  return all[0] ?? today;
}
