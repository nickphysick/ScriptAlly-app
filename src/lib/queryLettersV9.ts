/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v9, Phase 2 (design-refs/query-letters-v9 `compare()`) — "How your letters compare": the card under the
 * workspace, one column per live letter. This file is its arithmetic and its words; the card is letters/v9/CompareV9.
 *
 * ⚠️ RETIRED LETTERS NEVER APPEAR, and the card shows only with two or more live letters (`showCompare`).
 * ⚠️ THE THRESHOLD IS THE APP'S "Early days" ONE (`EARLY_DAYS_BELOW`, lib/queryLetters): 10 sent before a letter's
 *    numbers are judged. Its figures are the page's own (`letterFacts`: sent, and `more` = `reachedRequest`).
 * ⚠️ THE COLUMN ORDER IS FIXED (`compareOrder`); the list's order menu never changes it.
 */
import { EARLY_DAYS_BELOW } from "./queryLetters";

/** one letter as the card reads it; `at` is its place in the list's own order (the tie-break of last resort) */
export interface CompareItem { id: string; name: string; sent: number; more: number; at: number }

/** two or more live letters (retired ones are never passed in) */
export const showCompare = (live: readonly unknown[]): boolean => live.length >= 2;

/** judged = 10 or more sent; started = 1 to 9; not sent */
const tier = (c: CompareItem): number => (c.sent >= EARLY_DAYS_BELOW ? 0 : c.sent > 0 ? 1 : 2);
const share = (c: CompareItem): number => (c.sent ? c.more / c.sent : 0);

/**
 * Letters with 10 or more sent, by the share that asked for more, highest first (ties: more sent, then the list's order);
 * then letters with 1 to 9 sent, most sent first (ties: the list's order); then letters not sent yet, in the list's order.
 */
export function compareOrder<T extends CompareItem>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = tier(a), tb = tier(b);
    if (ta !== tb) return ta - tb;
    if (ta === 0) {
      /* cross-multiplied, so equal shares (4 of 12, 5 of 15) tie exactly */
      const d = b.more * a.sent - a.more * b.sent;
      if (d) return d;
    }
    return b.sent - a.sent || a.at - b.at;
  });
}

/** the sentence under the band: plain text with the one name, if any, to set in semibold */
export interface CompareLead { name: string | null; before: string; after: string }

export const LEAD_NONE = "None of your letters has gone out yet. Once they have, this is where you’ll see them side by side.";
export const LEAD_EARLY = `It’s too soon to compare. A letter needs ${EARLY_DAYS_BELOW} queries sent before its numbers mean much.`;

export function compareLead(items: readonly CompareItem[]): CompareLead {
  if (!items.some((c) => c.sent > 0)) return { name: null, before: LEAD_NONE, after: "" };
  const judged = compareOrder(items).filter((c) => tier(c) === 0);
  if (!judged.length) return { name: null, before: LEAD_EARLY, after: "" };
  const top = judged[0];
  if (judged.length === 1) {
    return {
      name: top.name, before: "",
      after: ` is the only letter with enough sent to judge: ${top.more} of ${top.sent} asked for more. The others need ${EARLY_DAYS_BELOW} queries sent each.`,
    };
  }
  return { name: top.name, before: "", after: " is getting the most requests so far." };
}

/** the sentence as one string (tests, the text alternative) */
export const leadText = (l: CompareLead): string => `${l.before}${l.name ?? ""}${l.after}`;

/** columns showing at once, by the card's own width: four at 880 and wider, three from 640, two from 420, one below */
export const COMPARE_STEPS = [880, 640, 420] as const;
export const perView = (cardW: number): number => (cardW >= 880 ? 4 : cardW >= 640 ? 3 : cardW >= 420 ? 2 : 1);

/** the band's count, "{a}–{b} of {total}" (a single column reads "{a} of {total}") */
export const compareCount = (a: number, b: number, total: number): string => `${a}${b > a ? `–${b}` : ""} of ${total}`;

/** where a press lands: one full set on, snapped to a column's left edge, within the strip */
export function stepTo(scrollLeft: number, colW: number, per: number, total: number, dir: 1 | -1): number {
  if (colW <= 0) return 0;
  const at = Math.round(scrollLeft / colW);
  const next = Math.max(0, Math.min(total - per, at + dir * per));
  return next * colW;
}
