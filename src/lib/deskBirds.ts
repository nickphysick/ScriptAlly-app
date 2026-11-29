/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 (design-refs/desktop-birds-eye-world-v3.html) — THE DESKTOP'S LAYOUT, pure.
 *   - THE RULES ARE THE PHONE'S (lib/birdsWorld): the rows (`bwRowsFromQc`), the groups and their sort (`bwGroups`), the
 *     segments (`rowSegs`), gone quiet (`isGoneQuiet`), the marks (`markOf`), the news (`changes`), the one-liners
 *     (`tips`), the filter counts (`bwCounts`), search (`searchRows`), the timeline (`sheetOf`), the day words
 *     (`dayState`). This file holds only what a desktop sheet adds: the three levels' sizes, the time scale over a
 *     scrolling track, the ruler, the figure words and the recap's four figures.
 *   - THE LEVELS (the ref's `LV`): All fits the whole campaign to the width (24px rows, 16px bars, no name column);
 *     Months shows about 120 days (34 / 22, a 250px name column); Weeks about 42 days (48 / 32, 270px, the agency too).
 *   - SWITCHING A LEVEL keeps its anchor day at 72% across the track (`ANCHOR`); arrival puts today there.
 * ⚠️ COPY: never "overdue" or "late" — "wks past", "Past its reply date".
 */
import { QueryStatus } from "../types";
import { STAGE_NAME } from "./qcSummary";
import { dm, isGoneQuiet, num, setAxis, type BwExt, type BwRow } from "./birdsWorld";
import { MONTHS_SHORT, dayMonth } from "./dates";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const DB_DAY = 86_400_000;
export type DbLevel = 0 | 1 | 2;
export interface DbLevelSpec { t: "All" | "Months" | "Weeks"; rh: number; bh: number; mk: number; days: number | null; nw: number }
/** the three levels (ref `LV`): row height, bar height, mark size, days across (null: the whole campaign), name column */
export const DB_LEVELS: readonly DbLevelSpec[] = [
  { t: "All", rh: 24, bh: 16, mk: 16, days: null, nw: 0 },
  { t: "Months", rh: 34, bh: 22, mk: 20, days: 120, nw: 0 },
  { t: "Weeks", rh: 48, bh: 32, mk: 24, days: 42, nw: 0 },
];
/** the band, the ruler and a heading's height (px): the first row sits at BAND + RULER + HEAD from the sheet's top */
export const DB_BAND = 56, DB_RULER = 32, DB_HEAD = 44, DB_FOLDED_GAP = 8, DB_FOOT = 24;
/* ── v1.2 (design-refs/desktop-birds-eye-world-v6.html): NO NAME COLUMN at any zoom — the name rides in the bar, by
   the bar's height on screen, as on the phone ── */
/** a bar this tall (px) carries its name, one line: the glyph track and the name */
export const DB_NAMED = 21;
/** a bar this tall carries two lines: the track, the name and the agency on top; each stage's short name and date under */
export const DB_TWO = 40;
export const dbNamed = (bh: number): boolean => bh >= DB_NAMED;
export const dbTwoLine = (bh: number): boolean => bh >= DB_TWO;
/** where a name sits (ref `place`), in track px: 12px in from the bar's start or from the visible area's left edge,
 *  whichever is further right (so it slides along the edge as the world pans); a bar too short for it puts the name
 *  just before the bar on the white, and with no room there, just after the bar. `l` is the visible area's left edge. */
export function dbNameAt(a: number, b: number, w: number, l: number): { x: number; out: "in" | "before" | "after" } {
  const x = Math.max(a, l) + 12;
  if (x + w <= b - 10) return { x, out: "in" };
  if (a - w - 14 >= l) return { x: a - w - 14, out: "before" };
  return { x: Math.max(b, l) + 12, out: "after" };
}
/** a mark (centre `mx`, radius `r`) under a name's box [x, x + w] (4px clear each side) fades so the name reads */
export const dbUnder = (mx: number, r: number, x: number, w: number): boolean => mx + r > x - 4 && mx - r < x + w + 4;
/** where an anchor day sits across the visible track on a level switch and on arrival */
export const ANCHOR = 0.72;

export interface DbScale {
  ext: BwExt;
  /** the name column's width (0 at All) */
  NW: number;
  /** the track's width */
  TW: number;
  /** px per day */
  PPD: number;
  /** a day (from today) → its x on the track */
  X: (d: number) => number;
  /** an x on the track → its day, snapped */
  dayAt: (x: number) => number;
}
/** the time scale for a level in a sheet `sheetW` wide (ref `render`): All fits; Months and Weeks show their days across
 *  the visible track, never narrower than it */
export function dbScale(rows: readonly BwRow[], lv: DbLevel, sheetW: number): DbScale {
  const ext = setAxis(rows), L = DB_LEVELS[lv], NW = L.nw, vis = Math.max(120, sheetW - NW), span = ext.D1 - ext.D0;
  const TW = L.days == null ? vis - 2 : Math.max(vis, (span * vis) / L.days);
  const PPD = TW / span;
  return {
    ext, NW, TW, PPD,
    X: (d: number) => (Math.max(ext.D0, Math.min(ext.D1, d)) - ext.D0) * PPD,
    dayAt: (x: number) => Math.round(x / PPD + ext.D0),
  };
}
/** the scrollLeft that puts `day` at the anchor across the visible track */
export const scrollFor = (s: DbScale, day: number, vis: number): number => Math.max(0, s.X(day) - vis * ANCHOR);
/** the day at the anchor for a scroll position (the day a level switch keeps) */
export const anchorDay = (s: DbScale, scrollLeft: number, vis: number): number => (scrollLeft + vis * ANCHOR) / s.PPD + s.ext.D0;

/* ── the ruler (ref): a month name on each 1st (with its year on January), a tick on each Monday at Months and Weeks,
   and the date on each Monday at Weeks. Month names keep 56px clear of the Today pill. ── */
export interface DbMark { x: number; t: string; k: "month" | "day" | "tick"; d: number }
const dateAt = (d: number, nowMs: number): Date => { const t = new Date(nowMs); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + d); return t; };
export function dbRuler(s: DbScale, lv: DbLevel, nowMs: number): DbMark[] {
  const out: DbMark[] = [], x0 = s.X(0);
  for (let d = s.ext.D0; d <= s.ext.D1; d++) {
    const t = dateAt(d, nowMs), x = s.X(d);
    if (t.getDate() === 1) {
      /* clear of the Today pill, and never overhanging the track's end (v1.1: a narrow card scrolled sideways by 4px) */
      if (Math.abs(x - x0) < 56 || x > s.TW - 64) continue;
      out.push({ x, t: `${MONTHS_SHORT[t.getMonth()]}${t.getMonth() === 0 ? ` ${t.getFullYear()}` : ""}`, k: "month", d });
    } else if (lv > 0 && t.getDay() === 1) {
      out.push({ x, t: "", k: "tick", d });
      if (lv === 2 && Math.abs(d) > 2 && t.getDate() > 3) out.push({ x, t: String(t.getDate()), k: "day", d });
    }
  }
  return out;
}
/** the cursor date's words (ref `wday`): "Tue 13 Oct", with the year when it is not this year; "Today" on today */
export function cursorDay(d: number, nowMs: number): string {
  return d === 0 ? "Today" : weekdayDay(d, nowMs);
}
/** "Tue 13 Oct" for any day, today included (the year when it is not this year) — the Dashboard's Coming up tooltip */
export function weekdayDay(d: number, nowMs: number): string {
  const t = dateAt(d, nowMs), y = new Date(nowMs).getFullYear();
  return `${WEEKDAY[t.getDay()]} ${dayMonth(t)}${t.getFullYear() !== y ? ` ${t.getFullYear()}` : ""}`;
}

/* ── figures: only past its date, an offer or closed (the phone's `hasFig`); the desktop's words (ref `figure`) ── */
const isOffer = (s: string) => s === QueryStatus.OFFER || s === QueryStatus.SIGNED;
/** [number, words]: ["3", "wks past"], ["", "Gone quiet"], ["", "Offer in"], ["", "Passed"]; ["", ""] for time still to run */
export function dbFigure(r: BwRow, quietDays: number): [string, string] {
  if (r.closed) return ["", r.outcome];
  if (isOffer(r.status)) return ["", "Offer in"];
  if (isGoneQuiet(r, quietDays)) return ["", "Gone quiet"];
  if (r.due != null && r.due < 0) return num(r);
  return ["", ""];
}

/** a stage's words in the peek and the tooltip: the app's names ("Partial requested", "Full sent") */
export const stageWord = (status: string): string => STAGE_NAME[status as QueryStatus] ?? status;
/** the peek's hollow last step (ref `peek`): "Send by" for the writer's own date, "Reply expected by" for the agent's */
export const nextWord = (r: Pick<BwRow, "you" | "sendBy">): string => (r.you || r.sendBy ? "Send by" : "Reply expected by");

/* ── the recap card (ref `recap`): N queries sent over X days; asked for more, offers, still open, passes ── */
export interface DbRecap { sent: number; days: number; more: number; offers: number; open: number; passes: number }
const ASKED = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT]);
export function dbRecap(rows: readonly BwRow[]): DbRecap {
  const dated = rows.filter((r) => r.ev.length);
  const offer = (r: BwRow) => r.ev.some((e) => isOffer(e.status));
  return {
    sent: dated.length,
    days: dated.length ? -Math.min(...dated.map((r) => r.ev[0].d)) : 0,
    more: dated.filter((r) => r.ev.some((e) => ASKED.has(e.status))).length,
    offers: dated.filter(offer).length,
    open: dated.filter((r) => !r.closed && !offer(r)).length,
    passes: dated.filter((r) => r.closed && r.status === QueryStatus.REJECTED).length,
  };
}
/** "since Saturday" words are the phone's (`seenLabel`); the date helper, re-exported for the view */
export { dm };
