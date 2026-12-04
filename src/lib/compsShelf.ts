/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v28 (design-refs/comps-v28/comps-v28.html), restyled by v30 (design-refs/comps-v30/): the shelf's
 * own logic, pure. Where a comp is used, its age chip, the shelf's sort, the podium (v32 §D) and the picker's record
 * and tip. (v46 retired the stat card, the shelf filter, the band's letter and the Comp-pendium with v32's page.) Every figure comes from `lib/compUsage` through `compsLibrary.buildRows`;
 * nothing here is stored, and no rate is computed anywhere but here and compUsage.
 *
 * ⚠️ "NOW" IS A PARAMETER (`currentYear()` at the call site), so every age is testable. The mock fixes 2026.
 */
import type { CompTitle } from "../types";
import type { CompWhere } from "./compUsage";
import type { CompRow } from "./compsLibrary";
import { letterShort } from "./compsLibrary";

/* ══ where a comp is used ═════════════════════════════════════════════════════════════════════ */

/** The shelf's three places: in a letter that went out, in one that has not, in none. */
export type ShelfWhere = "sent" | "draft" | "shelf";
export const shelfWhere = (w: CompWhere): ShelfWhere => (w === "sent" ? "sent" : w === "unsent" ? "draft" : "shelf");
/* ══ the card ═════════════════════════════════════════════════════════════════════════════════ */

export const MEDIA_WORD: Record<NonNullable<CompTitle["media"]>, string> = { book: "Book", film: "Film", tv: "TV", other: "Other" };

/** The age past which a comp's chip turns rust: agents usually look for comps from the last five years. */
export const OLD_AFTER = 5;
export const OLD_TITLE = "Agents usually look for comps from the last five years";
/** ⚠️ v30: TWO TONES. v28's sage "new" tone is retired with every green on the page; every age up to five is plain. */
export type AgeTone = "plain" | "old";
export interface AgeChip { age: number; text: string; tone: AgeTone; title: string | null }

/** The age chip: none without a year; up to five plain, six and over rust. A year ahead of now reads "This year". */
export function ageChip(year: number | undefined, now: number): AgeChip | null {
  if (typeof year !== "number" || !Number.isFinite(year)) return null;
  const age = Math.max(0, now - year);
  const text = age === 0 ? "This year" : age === 1 ? "1 yr old" : `${age} yrs old`;
  const tone: AgeTone = age > OLD_AFTER ? "old" : "plain";
  return { age, text, tone, title: tone === "old" ? OLD_TITLE : null };
}
export const isOld = (year: number | undefined, now: number): boolean => ageChip(year, now)?.tone === "old";

/** The catalogue line's parts: the type word, the publisher (or `missing`), the year. */
export function catalogueLine(c: CompTitle): { type: string; publisher: string | null; missing: boolean; year: string | null } {
  const media = c.media ?? "book";
  const pub = c.publisher?.trim() || null;
  return { type: MEDIA_WORD[media], publisher: pub, missing: media === "book" && !pub, year: c.year ? String(c.year) : null };
}

/** A comp's asked-for-more rate (null when it has gone out with no query). */
export const compRate = (r: Pick<CompRow, "queries" | "askedForMore">): number | null =>
  r.queries.length ? Math.round((r.askedForMore / r.queries.length) * 100) : null;

/* ══ the shelf's sort and filters ═════════════════════════════════════════════════════════════ */

export type ShelfSort = "own" | "queries" | "rate" | "newest" | "az";
const azKey = (t: string): string => t.trim().replace(/^the\s+/i, "").toLowerCase();

/** The shelf in the chosen order. Ties keep the writer's own order. "Best response" puts never-sent comps last. */
export function sortShelf(rows: readonly CompRow[], key: ShelfSort): CompRow[] {
  const by: Record<ShelfSort, ((r: CompRow) => number | string) | null> = {
    own: null,
    queries: (r) => -r.queries.length,
    rate: (r) => { const p = compRate(r); return p === null ? 1 : -p; },
    newest: (r) => -(r.comp.year ?? 0),
    az: (r) => azKey(r.comp.title),
  };
  const f = by[key];
  if (!f) return [...rows];
  return [...rows].sort((a, b) => {
    const x = f(a), y = f(b);
    return x < y ? -1 : x > y ? 1 : a.index - b.index;
  });
}

/* ══ the threshold ════════════════════════════════════════════════════════════════════════════ */

/** A comp or letter needs about this many queries before its figure means much. */
export const READY_AT = 5;

/** "A and B", "A, B and C". */
export function andList(xs: readonly string[]): string {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}

/* ══ the picker ═══════════════════════════════════════════════════════════════════════════════ */

export type PickRecord = { kind: "rate"; pct: number; queries: number } | { kind: "old"; age: number } | { kind: "unsent" };
/** What a picker row shows on its right: its record if it has gone out, else its age past five years, else "not sent yet". */
export function pickRecord(r: Pick<CompRow, "queries" | "askedForMore" | "comp">, now: number): PickRecord {
  const pct = compRate(r);
  if (pct !== null) return { kind: "rate", pct, queries: r.queries.length };
  const a = ageChip(r.comp.year, now);
  if (a && a.tone === "old") return { kind: "old", age: a.age };
  return { kind: "unsent" };
}

/** Most letters name two or three; more than this draws the tip. */
export const TIP_MORE_THAN = 3;
export interface TipPart { strong: string; rest: string }
/** The picker's advice for the ticked comps. Never a block: Save stays enabled whatever it says. */
export function pickTip(ticked: readonly Pick<CompTitle, "title" | "year">[], now: number): TipPart[] {
  const out: TipPart[] = [];
  if (ticked.length > TIP_MORE_THAN) out.push({ strong: `${ticked.length} comps`, rest: " is more than most letters name. Two or three usually reads cleaner." });
  const old = ticked.filter((c) => isOld(c.year, now));
  if (old.length) out.push({ strong: old.map((c) => c.title).join(", "), rest: ` ${old.length === 1 ? "is" : "are"} more than five years old. Agents tend to prefer recent comps.` });
  return out;
}

/** The letter a draft chip names, shortened as the picker's chips are. */
export { letterShort };

/* ══ v32 §D · the podium ══════════════════════════════════════════════════════════════════════ */

export interface PodiumPlace {
  row: CompRow;
  /** 1, 2 or 3; equal rates share a place, so two firsts are followed by a third (1, 1, 3) */
  place: 1 | 2 | 3;
  /** another comp on the podium has the same rate */
  equal: boolean;
  /** `compRate`, never computed again here */
  pct: number;
}

/** The ranked comps, best first: at least `READY_AT` queries, by `compRate` descending, then more queries, then the
 *  writer's own order. Every ranked comp, not only the top three (v32's Comp-pendium listed them all in this order). */
export function rankedOf(rows: readonly CompRow[]): CompRow[] {
  return rows
    .filter((r) => r.queries.length >= READY_AT)
    .sort((a, b) => (compRate(b)! - compRate(a)!) || (b.queries.length - a.queries.length) || (a.index - b.index));
}

/**
 * The podium: up to three comps from `rankedOf`. A comp's place is one more than the number of comps on the podium
 * with a higher rate, so equal rates share a place (1, 1, 3) and say so (`equal`).
 * ⚠️ EVERY RATE IS `compRate`, over compUsage's figures (`CompRow.queries`, `askedForMore`).
 */
export function podiumOf(rows: readonly CompRow[]): PodiumPlace[] {
  const top = rankedOf(rows).slice(0, 3);
  return top.map((row, i) => {
    const pct = compRate(row)!;
    const place = (top.findIndex((x) => compRate(x) === pct) + 1) as 1 | 2 | 3;
    return { row, place, equal: top.some((x, k) => k !== i && compRate(x) === pct), pct };
  });
}
