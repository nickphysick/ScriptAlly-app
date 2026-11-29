/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD "COMING UP" v1 (28 Nov; ref design-refs/dashboard-coming-up-v6.html) — the model behind the middle column's
 * second card: a slice of Birds-eye, 14 days back to 42 ahead, at most five rows. DASHBOARD "WITH YOU" + "EXPECTED BACK"
 * v1 (29 Nov; ref design-refs/dashboard-with-you-expected-back-v4.html) gives the card one job: it is Expected back.
 *
 * ⚠️ THE ROWS ARE BIRDS-EYE'S OWN (`bwRowsFromQc` over the Query Centre's rows) and the bar is drawn by Birds-eye's
 * rules (`rowSegs`), so the card and the Queries page can never disagree about a date.
 *
 *   which    ONLY a query waiting on the agent whose reply-by date is today or up to 42 days ahead. Never a send-by
 *            (a requested partial or full), a date already passed, an offer, a closed query, a query with no date —
 *            and never a query With you holds (`withYou` ids: its nudges, closes and the rest). One job per card.
 *   order    soonest date first, then the name; five rows at most. The header counts every match.
 *   words    "Reply due", then "today", "tomorrow", "in N days" up to 13, "in N weeks" after (spanDays). No word
 *            that scolds a date (CLAUDE.md copy).
 */
import { QueryStatus } from "../types";
import { bwRowsFromQc, dateOf, dm, type BwRow } from "./birdsWorld";
import { stageWord, weekdayDay } from "./deskBirds";
import { spanDays } from "./phoneV5";
import { dayMonth } from "./dates";
import type { QcRow } from "./qcSummary";

/** the window, in days from today */
export const CU_BACK = 14, CU_AHEAD = 42;
export const CU_MAX = 5;
/* the slice's geometry (the ref's caption layout) */
export const CU_RULER = 22, CU_ROW = 52, CU_BAR = 16, CU_BAR_TOP = 30, CU_CAP_GAP = 8, CU_CAP_H = 16;
/** the row is 52px (v1: 50), matched to With you's rows (ref v4 "Row rhythm: Matched"); the bar 22px above its foot.
    The caption's top in the row: 21px above the bar's (ref `y - 21`) */
export const CU_CAP_TOP = CU_BAR_TOP - 21;
export const CU_NAME_MIN = 168, CU_NAME_SHARE = 0.31;
/** the ruler: no label within this of the Today pill (the prompt's 52; the ref's 50 between labels) */
export const CU_PILL_CLEAR = 52, CU_LABEL_GAP = 50, CU_EDGE = 20;

export interface CuItem {
  r: BwRow;
  /** the reply-by date, in days from today (`r.due`) */
  d: number;
  /** the caption: the first part in 600 ink, then the rest */
  verb: string;
  when: string;
  /** the tooltip's two lines */
  tip: [string, string];
}

const isOffer = (s: string) => s === QueryStatus.OFFER || s === QueryStatus.SIGNED;

/** the timing: "today", "tomorrow", "in 6 days", "in 3 weeks" */
export function cuWhen(d: number): string {
  return d <= 0 ? "today" : d === 1 ? "tomorrow" : `in ${spanDays(d)}`;
}
export const CU_VERB = "Reply due";

/** is this row Expected back's? (before the cap) — the agent's move, a reply-by date from today to 42 days ahead */
export function cuEligible(r: BwRow, withYou: ReadonlySet<string>): boolean {
  if (r.closed || r.you || r.sendBy || r.due == null || !r.ev.length || isOffer(r.status)) return false;
  if (withYou.has(r.id)) return false;
  return r.due >= 0 && r.due <= CU_AHEAD;
}

export function cuTip(r: BwRow, nowMs: number): [string, string] {
  const d = r.due as number, last = r.ev[r.ev.length - 1];
  return [`${r.name}${r.agency ? `, ${r.agency}` : ""}`, `${stageWord(r.status)} ${dm(last.d, nowMs)} · reply by ${weekdayDay(d, nowMs)}`];
}

export interface ExpectedBack {
  /** the rows shown: five at most, soonest first */
  items: CuItem[];
  /** every query matching the rule (the header's count) */
  total: number;
  /** past five: how many more, and the sixth's reply-by date in days from today */
  more: { n: number; d: number } | null;
}

/** Expected back, from the Query Centre's rows (`buildQcRows`); `withYou` is every query id With you holds */
export function expectedBack(qcRows: readonly QcRow[], nowMs: number, withYou: ReadonlySet<string>): ExpectedBack {
  const all = bwRowsFromQc(qcRows, [], nowMs)
    .filter((r) => cuEligible(r, withYou))
    .sort((a, b) => (a.due as number) - (b.due as number) || a.name.localeCompare(b.name, "en-GB") || a.id.localeCompare(b.id));
  const items = all.slice(0, CU_MAX).map((r): CuItem => ({ r, d: r.due as number, verb: CU_VERB, when: cuWhen(r.due as number), tip: cuTip(r, nowMs) }));
  return { items, total: all.length, more: all.length > CU_MAX ? { n: all.length - CU_MAX, d: all[CU_MAX].due as number } : null };
}

/* ── the slice's scale ── */
export interface CuScale { W: number; NW: number; TW: number; PPD: number; X: (d: number) => number; tx: number; c0: number; D0: number }
/** W: the card body's inner width. The name column is max(168, 31% of it); the track takes the rest. */
export function cuScale(W: number): CuScale {
  const NW = Math.round(Math.max(CU_NAME_MIN, W * CU_NAME_SHARE)), TW = Math.max(0, W - NW), PPD = TW / (CU_AHEAD + CU_BACK);
  const X = (d: number) => (Math.max(-CU_BACK, Math.min(CU_AHEAD, d)) + CU_BACK) * PPD;
  return { W, NW, TW, PPD, X, tx: X(0), c0: X(0) + CU_CAP_GAP, D0: -CU_BACK };
}
/** the empty state's ruler (ref v4): the whole body's width, a week back to six weeks ahead, no name column */
export const CU_EMPTY_BACK = 7;
export function cuEmptyScale(W: number): CuScale {
  const PPD = W / (CU_AHEAD + CU_EMPTY_BACK);
  const X = (d: number) => (Math.max(-CU_EMPTY_BACK, Math.min(CU_AHEAD, d)) + CU_EMPTY_BACK) * PPD;
  return { W, NW: 0, TW: W, PPD, X, tx: X(0), c0: X(0) + CU_CAP_GAP, D0: -CU_EMPTY_BACK };
}

/* ── the ruler: a tick on each Monday; the first label in a month is "d Mon" (600), the rest the day ── */
export interface CuTick { x: number; d: number }
export interface CuLabel { x: number; d: number; text: string; month: boolean }
export function cuRuler(s: CuScale, nowMs: number): { ticks: CuTick[]; labels: CuLabel[]; pill: number } {
  const ticks: CuTick[] = [], labels: CuLabel[] = [];
  let seen = false, lastX = -99;
  for (let d = s.D0; d <= CU_AHEAD; d++) {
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

/* ── the card's words ── */
export const CU_TITLE = "Expected back";
export const CU_BIRDS = "Birds-eye view →";
export const CU_EMPTY_HEAD = "No replies expected in the next six weeks.";
export const CU_EMPTY_LINE = "Reply dates show here once a query has one. Anything past its date is in With you.";
export const CU_EMPTY_LINK = "Log a query";
/** the footnote (ref v4, Info icon "Footnote") and its "more" line: "2 more, from Tue 5 Jan →" */
export const EB_FOOT = "Past its reply date? It moves to With you.";
export const ebMore = (n: number, d: number, nowMs: number): string => `${n} more, from ${weekdayDay(d, nowMs)} →`;
/** the info popover. ⚠️ The ref's last sentence ("Log a nudge and it comes back here.") is not said: logging a nudge
    sets no new reply-by date (saveNudgeSent; expectedFor), so the query would not come back. */
export const EB_INFO_LABEL = "How Expected back works";
export const EB_INFO_HEAD = "Replies you're waiting on, soonest first.";
export const EB_INFO_TEXT = "When a reply date passes, the query moves to With you so you can nudge or close it.";
/** the Queries page, opened on Birds-eye (`readBirdsEyeOpen`: `?view=calendar`) */
export const CU_BIRDS_SEARCH = "?view=calendar";
