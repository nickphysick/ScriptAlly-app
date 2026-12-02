/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4.2 (design-refs/desktop-birds-eye-world-v12.html) — THE DESKTOP'S BAR, pure. Until v1.4.1 the
 * desktop drew the phone's pieces (lib/birdsWorld `rowSegs`) and trimmed them; from v1.4.2 a bar is worked out here, so the
 * desktop's own rules have one home and the phone's engine is left as it is:
 *   - THE OFFER, IN INK (Phase 1): from the day it came in to its answer-by date the bar is solid ink (the offer's stage
 *     colour, lib/stageColours) with a sheen, running past today when the date is ahead. Past the date: a two-ink pinstripe
 *     to today, never beyond, and a white "!" with an ink ring at the date. No answer-by date: solid ink to today, no "!".
 *   - Every other query keeps the phone's pieces, with the desktop's two guards (v1.3): nothing but the part still to come
 *     right of today (`dbPieceEnd`), and a closed query ending at its closing.
 *   - THE "!" FOLLOWS THE PILE (Phase 3): past its date but still in No action needed (the 1–13 days over, lib/smart172
 *     `stand172`), it is soft — white, a 1px grey ring, muted. In Nudge due, Consider closing or Materials requested it is
 *     navy. The hatch from the first day past the date is unchanged.
 *   - AN UNDATED QUERY THAT HAS GONE QUIET (Phase 4): one the classifier puts in Consider closing with no date to wait on
 *     draws as gone quiet — its stages up to the day it crossed the classifier's undated mark (84 days in its stage, held
 *     off by a reply entry: lib/queryState `daysQuiet`), then that stage hatched and fading to today. No dashed tail,
 *     nothing right of today, and no "!" (there is no date for it to mark). Any other undated query keeps the no-date
 *     drawing (`nodate`), as built.
 * A piece's `cur` is the current stage (full colour); `first` and `end` round the bar's two ends.
 * ⚠️ COPY: never "overdue" or "late".
 */
import { stageOf } from "./stageColours";
import { isNoDate, rowSegs, type BwRow } from "./birdsWorld";
import { CLOSE_UNDATED_DAYS } from "./nudgeWindow";
import { dbPieceEnd } from "./deskBirds";
import type { PileKey } from "./birdsPiles";

export type DbPieceK = "stage" | "ahead" | "past" | "quiet" | "opast";
export interface DbPiece {
  /** its span, in days from today */
  a: number; b: number;
  st: string;
  k: DbPieceK;
  /** the current stage: full colour (an earlier stage is faded) */
  cur: boolean;
  /** the bar's left end, and its right end: rounded */
  first: boolean; end: boolean;
  /** the offer's ink while it is inside its answer-by date (or has none): the sheen passes over it */
  sheen?: boolean;
}
/** the "!" at a date: navy (the query needs you), soft (past its date, still in No action needed), inv (an offer past its answer-by date) */
export type DbBangK = "navy" | "soft" | "inv";
export interface DbBar {
  pieces: DbPiece[];
  bang: { d: number; k: DbBangK } | null;
  /** where the bar's words start (days): the offer's own piece, not the faded stages before it; null: the bar's start */
  wordsFrom: number | null;
  /** waiting with no reply date and not gone quiet: the no-date drawing (its stage to today, then a dashed tail) */
  nodate: boolean;
}

/** an offer past its answer-by date (Phase 1): 6px of the ink, 2px of the ink lightened 10%, at 135° */
export const dbPinstripe = (ink: string): string => `repeating-linear-gradient(135deg,${ink} 0 6px,color-mix(in srgb,${ink} 90%,#fff) 6px 8px)`;
const isOfferSt = (st: string) => stageOf(st) === "offer";

/** what the classifier says of the query (lib/birdsPiles: the panel's own pile) */
export interface DbBarIn {
  pile?: PileKey | null;
  /** the date the classifier waits on, in days from today (lib/smart172 `nextMs172`); null: none */
  due?: number | null;
  /** an undated query gone quiet: the day it crossed the classifier's mark, in days from today */
  quietFrom?: number | null;
}
/** the day an undated query went quiet: from the stamped days quiet (lib/queryState `daysQuiet`, which a reply entry holds
 *  off), else its stage's start plus the classifier's 84 days */
export const dbQuietFrom = (r: BwRow, stampedQuietDays: number | null | undefined): number | null =>
  typeof stampedQuietDays === "number" ? -stampedQuietDays : r.ev.length ? r.ev[r.ev.length - 1].d + CLOSE_UNDATED_DAYS : null;
const NONE = { bang: null, wordsFrom: null, nodate: false } as const;

export function dbBar(r: BwRow, quietDays: number, o: DbBarIn = {}): DbBar {
  const ev = r.ev;
  if (!ev.length) return { pieces: [], ...NONE };
  if (!r.closed && isOfferSt(r.status)) return offerBar(r);
  /* Phase 4 — undated: gone quiet when the classifier says so, else the no-date drawing */
  const undated = "due" in o ? !r.closed && !r.you && o.pile !== "req" && o.due == null : isNoDate(r);
  if (undated) return o.pile === "close" ? quietUndated(r, o) : { pieces: [], ...NONE, nodate: true };
  /* the phone's pieces, with the desktop's guards */
  let segs = rowSegs(r, quietDays);
  /* closed: the bar ends at the closing (the phone's short grey cap is dropped; the pass's own mark sits there) */
  if (r.closed && segs.length > 1) segs = segs.slice(0, -1).map((g, i, xs) => (i === xs.length - 1 ? { ...g, last: true, cont: false } : g));
  let bang: DbBar["bang"] = null;
  const pieces: DbPiece[] = segs.map((g) => {
    if (g.mark && bang == null) bang = { d: g.a, k: o.pile === "window" ? "soft" : "navy" };
    const b = dbPieceEnd(g, r.closed);
    const cur = g.k !== "stage" || g.last;
    return { a: g.a, b, st: g.st, k: g.k, cur, first: g.first, end: g.k === "quiet" || (cur && !g.cont) };
  });
  return { pieces, bang, wordsFrom: null, nodate: false };
}

/** the stages before the current one, faded, end to end */
function earlier(ev: BwRow["ev"]): DbPiece[] {
  return ev.slice(0, -1).map((e, i) => ({ a: e.d, b: ev[i + 1].d, st: e.status, k: "stage", cur: false, first: i === 0, end: false }));
}

/** Phase 4 — an undated query gone quiet: its stage to the day it crossed the mark, then hatched and fading to today */
function quietUndated(r: BwRow, o: DbBarIn): DbBar {
  const ev = r.ev, pieces = earlier(ev), cur = ev[ev.length - 1], solo = ev.length === 1;
  const q = Math.min(0, Math.max(cur.d, o.quietFrom ?? cur.d + CLOSE_UNDATED_DAYS));
  if (q > cur.d) pieces.push({ a: cur.d, b: q, st: cur.status, k: "stage", cur: true, first: solo, end: false });
  pieces.push({ a: q, b: 0, st: cur.status, k: "quiet", cur: true, first: solo && q === cur.d, end: true });
  return { pieces, ...NONE };
}

/** Phase 1 — an open offer: the stages before it as usual, then the ink */
function offerBar(r: BwRow): DbBar {
  const ev = r.ev, pieces = earlier(ev);
  const o = ev[ev.length - 1], first = ev.length === 1, by = r.due;
  if (by == null || by >= 0) {
    /* inside its answer-by date (or none): solid ink to the date, past today when it is ahead; with none, to today */
    pieces.push({ a: o.d, b: by == null ? Math.max(o.d, 0) : Math.max(o.d, by), st: o.status, k: "stage", cur: true, first, end: true, sheen: true });
    return { pieces, bang: null, wordsFrom: o.d, nodate: false };
  }
  /* past it: solid to the date, then the pinstripe to today — never beyond — and the "!" at the date */
  const at = Math.max(o.d, by);
  if (at > o.d) pieces.push({ a: o.d, b: at, st: o.status, k: "stage", cur: true, first, end: false });
  pieces.push({ a: at, b: 0, st: o.status, k: "opast", cur: true, first: first && at === o.d, end: true });
  return { pieces, bang: { d: at, k: "inv" }, wordsFrom: o.d, nodate: false };
}
