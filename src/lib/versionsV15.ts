/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 (9 Dec; design-refs/versions-v15) — the figures behind "What agents have seen" and the batch timeline.
 * Both only re-draw what the page already holds: the samples each counted query went with (and the partial or full sent
 * after a request), and Versions v11's batches (`batchesOf`, unchanged).
 *
 * ⚠️ LENGTHS COME FROM THE STORED TYPE AND AMOUNT, NEVER FROM A LABEL: words as recorded, pages × 250, chapters × 3,200
 *    (the two estimates live here and nowhere else), the full manuscript = the version's word count. A sample with no
 *    usable amount (a legacy text entry, "other", a sample that does not start at the opening) gets its row, no bar,
 *    and stays out of the sentence and the top bar.
 * ⚠️ A FIGURE FROM PAGES OR CHAPTERS IS ALWAYS SAID WITH "about".
 * ⚠️ HOW FAR AN AGENT HAS READ = the larger of the opening sample and anything sent later: a partial only when the query
 *    records its amount (`materialsRequestedType` / `…Quantity`) and it was sent; the full manuscript when it was sent.
 */
import { QueryStatus, type Query, type QueryMaterial } from "../types";
import type { AnalyticsRow } from "./analytics";
import { formatQueryMaterial } from "./materials";
import { partialAsked } from "./qcCardStory";
import { isSampleItem, sampleOfItem } from "./sentSample";
import { counts } from "./versionsV2";

/** the two estimates: words in a page, words in a chapter */
export const WORDS_PER_PAGE = 250;
export const WORDS_PER_CHAPTER = 3200;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const fmt = (n: number) => n.toLocaleString("en-GB");

/** a length in words; `est` when it came from pages or chapters */
export interface Len { words: number; est: boolean }

/** a stored type and amount → its length, or null when there is no usable amount */
export function lengthOf(type: unknown, quantity: unknown): Len | null {
  const t = String(type ?? "").toLowerCase();
  const n = typeof quantity === "number" ? quantity : Number(String(quantity ?? "").replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  if (t === "words") return { words: Math.round(n), est: false };
  if (t === "pages") return { words: Math.round(n) * WORDS_PER_PAGE, est: true };
  if (t === "chapters") return { words: Math.round(n) * WORDS_PER_CHAPTER, est: true };
  return null;
}

/** the sample item a query went with (lib/versionsV8's test: a sample item that names an amount), or null */
const openingItem = (q: Pick<Query, "materialsWanted">): string | QueryMaterial | null => {
  for (const it of (q.materialsWanted ?? []) as (string | QueryMaterial)[]) if (isSampleItem(it) && sampleOfItem(it)) return it;
  return null;
};

/** the opening sample's length: structured, from the opening (no `from`), a known unit and amount */
const openingLen = (it: string | QueryMaterial): Len | null => {
  if (typeof it === "string") return null;
  if (it.from != null && Number(it.from) > 1) return null;
  return lengthOf(it.type, it.quantity);
};

/** a partial sent on request: its recorded type and amount, from the opening */
const partialLen = (q: Query): Len | null => {
  if (q.requestFrom != null && q.requestFrom > 1) return null;
  return lengthOf(q.materialsRequestedType, q.materialsRequestedQuantity);
};

export const FULL_LABEL = "Full manuscript";

export interface SeenRow {
  label: string;
  /** how many counted queries it went with */
  n: number;
  /** its length, null with no usable amount (the full manuscript with no word count on the version, too) */
  len: Len | null;
  full: boolean;
}

export interface Seen {
  /** one row per sample: the partial ones shortest first, the ones with no usable amount after them, the full last */
  rows: SeenRow[];
  /** the longest partial sample with a usable amount (the sentence's figure), else null */
  maxP: Len | null;
  /** how many queries have the full manuscript */
  fullN: number;
  /** the whole-manuscript bar's segments, Page 1 onwards: each ends at a partial length, shaded by how many have read it */
  segs: { to: number; k: number; tone: 1 | 2 | 3 | 4 }[];
  /** queries that have read anything with a known length */
  top: number;
}

/** "What agents have seen" for one version's counted queries, `total` its word count (null when not recorded). */
export function seenOf(queries: readonly Query[], rows: ReadonlyMap<string, AnalyticsRow>, total: number | null): Seen {
  const by = new Map<string, SeenRow>();
  const bump = (label: string, len: Len | null, full: boolean) => {
    const r = by.get(label);
    if (r) { r.n++; if (!r.len && len) r.len = len; } else by.set(label, { label, n: 1, len, full });
  };
  const reach: number[] = [];
  for (const q of queries) {
    if (!counts(q)) continue;
    let far = 0;
    const it = openingItem(q);
    if (it) {
      const len = openingLen(it);
      const full = !!len && total != null && len.words >= total;
      bump(full ? FULL_LABEL : formatQueryMaterial(it), full ? { words: total!, est: false } : len, full);
      if (len) far = Math.max(far, len.words);
    }
    const row = rows.get(q.id);
    if (row?.stageMs?.[QueryStatus.PARTIAL_SENT] != null) {
      const len = partialLen(q);
      bump(partialAsked(q), len, false);
      if (len) far = Math.max(far, len.words);
    }
    if (row?.fullSentMs != null) {
      bump(FULL_LABEL, total != null ? { words: total, est: false } : null, true);
      if (total != null) far = Math.max(far, total);
    }
    if (far > 0) reach.push(total != null ? Math.min(far, total) : far);
  }
  const all = [...by.values()];
  const part = all.filter((r) => !r.full && r.len && (total == null || r.len.words < total)).sort((a, b) => a.len!.words - b.len!.words);
  const none = all.filter((r) => !r.full && !r.len);
  const full = all.filter((r) => r.full);
  const maxP = part.length ? part[part.length - 1].len : null;
  const top = reach.length;
  const at = (w: number) => reach.filter((x) => x >= w).length;
  const tone = (k: number): 1 | 2 | 3 | 4 => { const f = top ? k / top : 0; return f > 0.75 ? 1 : f > 0.45 ? 2 : f > 0.2 ? 3 : 4; };
  const cuts = [...new Set(part.map((r) => r.len!.words))];
  return {
    rows: [...part, ...none, ...full],
    maxP,
    fullN: full.reduce((s, r) => s + r.n, 0),
    segs: cuts.map((to) => ({ to, k: at(to), tone: tone(at(to)) })),
    top,
  };
}

/* ── copy ── */

/** a length as said: "about 1,250 words" (pages or chapters), "10,000 words" (words) */
export const lenWords = (l: Len): string => `${l.est ? "about " : ""}${fmt(l.words)} words`;

/** the sentence: its bold part, then the rest */
export function seenSentence(s: Seen, total: number | null): { bold: string; rest: string } | null {
  const of = total != null ? ` of ${fmt(total)}` : "";
  const full = s.fullN ? `. ${plural(s.fullN, "agent has", "agents have")} the full manuscript` : "";
  if (s.maxP) {
    return { bold: s.maxP.est ? `About the first ${fmt(s.maxP.words)} words` : `The first ${fmt(s.maxP.words)} words`, rest: `${of} have been seen by at least one agent${full}` };
  }
  if (s.fullN && total != null) return { bold: `All ${fmt(total)} words`, rest: " have been seen" };
  return null;
}

export const sentToLine = (n: number): string => `sent to ${plural(n, "agent", "agents")}`;
export const nothingSeenLine = (name: string): string => `Nothing sent yet. Once ${name} goes out with a query, this shows how much of it agents have seen.`;
export const THE_END = (total: number): string => `The end · ${fmt(total)} words`;

export const V15 = {
  seen: "What agents have seen",
  page1: "Page 1",
  squareKey: "Each square is one query",
  version: "Version",
  today: "Today",
  slim: "Versions",
  newShort: "New from this",
  newPanel: "Create a new version of your manuscript",
  firstPanel: "Create your first version",
  /** Versions v15.2: no word count on the version or the manuscript */
  addWords: "Add a word count",
  addWordsRest: " to see how much of the manuscript that is.",
} as const;

/** Versions v15.2 (Nick, 9 Dec): the whole-manuscript total is the version's word count, else the manuscript's (a
 *  version saved with a blank word count keeps the manuscript's, as the New version panel says). Null: neither has one,
 *  and no total is guessed. */
export const seenTotal = (versionWords: number | null, msWords: number | null | undefined): number | null =>
  versionWords != null && versionWords > 0 ? versionWords : msWords != null && msWords > 0 ? msWords : null;

/* ── the batch timeline ── */

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const utc = (day: string) => Date.parse(`${day.slice(0, 10)}T12:00:00Z`);

export interface Axis {
  /** a day → its place on the line, 0–100 */
  x: (day: string) => number;
  /** month labels at their first day (the last one left out when today takes its place) */
  months: { label: string; at: number; first: boolean }[];
  today: { label: string; at: number };
}

/** The line runs from the first day of `startDay`'s month to the end of `todayDay`'s month. */
export function axisOf(startDay: string, todayDay: string): Axis {
  const s = new Date(utc(startDay));
  const t = new Date(utc(todayDay));
  const a = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), 1, 12);
  const e = Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1, 12);
  const X = (ms: number) => ((ms - a) / (e - a)) * 100;
  const early = t.getUTCDate() <= 10;
  const months: Axis["months"] = [];
  for (let d = new Date(a); +d < e; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 12))) {
    months.push({ label: MON[d.getUTCMonth()], at: X(+d), first: +d === a });
  }
  if (early && months.length > 1) months.pop();
  return {
    x: (day) => X(utc(day)),
    months,
    today: { label: early ? `Today, ${t.getUTCDate()} ${MON[t.getUTCMonth()]}` : V15.today, at: X(+t) },
  };
}

/** the stack's hover line: "10 sent 28 May – 2 Jun" */
export const stackTip = (n: number, range: string): string => `${n} sent ${range}`;
