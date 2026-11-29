/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD "COMING UP" v1 (28 Nov; ref design-refs/dashboard-coming-up-v6.html) — the model behind the card that
 * replaced Expected back: a slice of Birds-eye, 14 days back to 42 ahead, at most five rows.
 *
 * ⚠️ THE ROWS ARE BIRDS-EYE'S OWN (`bwRowsFromQc` over the Query Centre's rows) and the bar is drawn by Birds-eye's
 * rules (`rowSegs`), so the card and the Queries page can never disagree about a date.
 *
 *   which    open, with a date from 14 days ago to 42 ahead: a requested partial or full's send-by date (with you), or
 *            the agent's reply-by date (waiting). Never closed, an offer, no date, or gone quiet (Next up has those).
 *   order    soonest date first (so past dates lead), then the name; five at most.
 *   words    "Send partial" / "Send full" / "Reply due" / "Nudge", then the timing: "today", "tomorrow", "in N days" up
 *            to 13, "in N weeks" after (spanDays); past: "was due N days ago". No word that scolds a date (CLAUDE.md copy).
 */
import { QueryStatus } from "../types";
import { bwRowsFromQc, dateOf, dm, isGoneQuiet, type BwRow } from "./birdsWorld";
import { stageWord, weekdayDay } from "./deskBirds";
import { spanDays } from "./phoneV5";
import { dayMonth } from "./dates";
import type { QcRow } from "./qcSummary";

/** the window, in days from today */
export const CU_BACK = 14, CU_AHEAD = 42;
export const CU_MAX = 5;
/* the slice's geometry (the ref's caption layout) */
export const CU_RULER = 22, CU_ROW = 50, CU_BAR = 16, CU_BAR_TOP = 28, CU_CAP_GAP = 8, CU_CAP_H = 16;
/** the caption's top in the row: 21px above the bar's (ref `y - 21`) */
export const CU_CAP_TOP = CU_BAR_TOP - 21;
export const CU_NAME_MIN = 168, CU_NAME_SHARE = 0.31;
/** the ruler: no label within this of the Today pill (the prompt's 52; the ref's 50 between labels) */
export const CU_PILL_CLEAR = 52, CU_LABEL_GAP = 50, CU_EDGE = 20;

export type CuKind = "send-partial" | "send-full" | "reply" | "nudge";
export interface CuItem {
  r: BwRow;
  /** the date the row is about, in days from today (`r.due`) */
  d: number;
  kind: CuKind;
  /** the caption: the first part in 600 ink, then the rest */
  verb: string;
  when: string;
  /** the tooltip's two lines */
  tip: [string, string];
}

const isOffer = (s: string) => s === QueryStatus.OFFER || s === QueryStatus.SIGNED;
const ASKED = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED]);

/** the timing: "today", "tomorrow", "in 6 days", "in 3 weeks"; past: "was due 4 days ago" */
export function cuWhen(d: number): string {
  if (d < 0) return `was due ${spanDays(-d)} ago`;
  return d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${spanDays(d)}`;
}

export function cuKind(r: BwRow): CuKind {
  if (r.you) return r.status === QueryStatus.FULL_REQUESTED ? "send-full" : "send-partial";
  return (r.due ?? 0) < 0 ? "nudge" : "reply";
}
export const CU_VERB: Record<CuKind, string> = { "send-partial": "Send partial", "send-full": "Send full", reply: "Reply due", nudge: "Nudge" };

/** is this row one of the card's? (before the window and the cap) */
export function cuEligible(r: BwRow, quietDays: number): boolean {
  if (r.closed || r.due == null || !r.ev.length || isOffer(r.status)) return false;
  if (r.you && !ASKED.has(r.status)) return false;
  if (isGoneQuiet(r, quietDays)) return false;
  return r.due >= -CU_BACK && r.due <= CU_AHEAD;
}

export function cuTip(r: BwRow, nowMs: number): [string, string] {
  const d = r.due as number, last = r.ev[r.ev.length - 1];
  const which = r.you ? "send by" : d < 0 ? "reply was due" : "reply by";
  return [`${r.name}${r.agency ? `, ${r.agency}` : ""}`, `${stageWord(r.status)} ${dm(last.d, nowMs)} · ${which} ${weekdayDay(d, nowMs)}`];
}

/** the card's rows, from the Query Centre's rows (`buildQcRows`) */
export function comingUp(qcRows: readonly QcRow[], nowMs: number, quietDays: number): CuItem[] {
  return bwRowsFromQc(qcRows, [], nowMs)
    .filter((r) => cuEligible(r, quietDays))
    .sort((a, b) => (a.due as number) - (b.due as number) || a.name.localeCompare(b.name, "en-GB") || a.id.localeCompare(b.id))
    .slice(0, CU_MAX)
    .map((r): CuItem => {
      const kind = cuKind(r);
      return { r, d: r.due as number, kind, verb: CU_VERB[kind], when: cuWhen(r.due as number), tip: cuTip(r, nowMs) };
    });
}

/* ── the slice's scale ── */
export interface CuScale { W: number; NW: number; TW: number; PPD: number; X: (d: number) => number; tx: number; c0: number }
/** W: the card body's inner width. The name column is max(168, 31% of it); the track takes the rest. */
export function cuScale(W: number): CuScale {
  const NW = Math.round(Math.max(CU_NAME_MIN, W * CU_NAME_SHARE)), TW = Math.max(0, W - NW), PPD = TW / (CU_AHEAD + CU_BACK);
  const X = (d: number) => (Math.max(-CU_BACK, Math.min(CU_AHEAD, d)) + CU_BACK) * PPD;
  return { W, NW, TW, PPD, X, tx: X(0), c0: X(0) + CU_CAP_GAP };
}

/* ── the ruler: a tick on each Monday; the first label in a month is "d Mon" (600), the rest the day ── */
export interface CuTick { x: number; d: number }
export interface CuLabel { x: number; d: number; text: string; month: boolean }
export function cuRuler(s: CuScale, nowMs: number): { ticks: CuTick[]; labels: CuLabel[]; pill: number } {
  const ticks: CuTick[] = [], labels: CuLabel[] = [];
  let seen = false, lastX = -99;
  for (let d = -CU_BACK; d <= CU_AHEAD; d++) {
    const t = dateOf(d, nowMs);
    if (t.getDay() !== 1) continue;
    const x = s.X(d);
    ticks.push({ x, d });
    if (Math.abs(x - s.tx) < CU_PILL_CLEAR || x < CU_EDGE || x > s.TW - CU_EDGE || x - lastX < CU_LABEL_GAP) continue;
    const month = !seen || t.getDate() <= 7;
    seen = true; lastX = x;
    labels.push({ x, d, text: month ? dayMonth(t) : String(t.getDate()), month });
  }
  return { ticks, labels, pill: Math.max(24, Math.min(s.TW - 24, s.tx)) };
}

/** the day under a pointer at x px along the track */
export const cuDayAt = (s: CuScale, x: number): number => Math.round(x / (s.PPD || 1) - CU_BACK);

/* ── the empty state's words (the prompt's, from the ref's v1) ── */
export const CU_TITLE = "Coming up";
export const CU_BIRDS = "Birds-eye view →";
export const CU_EMPTY_HEAD = "Nothing with a date in the next six weeks.";
export const CU_EMPTY_LINE = "Dates show here once a query has a reply time, or an agent asks for more.";
export const CU_EMPTY_LINK = "Log a query";
/** the Queries page, opened on Birds-eye (`readBirdsEyeOpen`: `?view=calendar`) */
export const CU_BIRDS_SEARCH = "?view=calendar";
