/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 → v1.2 — THE DESKTOP'S LAYOUT, pure.
 *   - THE RULES ARE THE PHONE'S (lib/birdsWorld): the rows (`bwRowsFromQc`), the groups and their sort (`bwGroups`), the
 *     segments (`rowSegs`), gone quiet (`isGoneQuiet`), the marks (`markOf`), the news (`changes`), the one-liners
 *     (`tips`), the filter counts (`bwCounts`), search (`searchRows`), the timeline (`sheetOf`), the day words
 *     (`dayState`). This file holds only what a desktop sheet adds: the zoom's sizes, the time scale over a scrolling
 *     track, the ruler, where a name sits, the figure words and the recap's four figures.
 *   - v1.2 (design-refs/desktop-birds-eye-world-v6.html): ONE SMOOTH ZOOM, from the whole campaign fitted to the card to
 *     about a month across it; rows and bars grow with it, which brings in the names and then the two-line detail. No
 *     name column at any zoom. Arrival, back to today and + / − put their day at 72% across (`ANCHOR`).
 * ⚠️ COPY: never "overdue" or "late" — "wks over", "Past its reply date".
 */
import { QueryStatus } from "../types";
import { STAGE_NAME } from "./qcSummary";
import { dm, isGoneQuiet, num, setAxis, type BwExt, type BwRow } from "./birdsWorld";
import { MONTHS_SHORT, dayMonth } from "./dates";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const DB_DAY = 86_400_000;
/* ── v1.2 (design-refs/desktop-birds-eye-world-v6.html): ONE SMOOTH ZOOM replaces All / Months / Weeks. Zoom 1 fits the
   whole campaign to the card; the most is about a month across it (`DB_ZOOM_DAYS`). Zoom sets the time scale AND the
   rows: 24px rows and 16px bars at 1, growing by the zoom's log position to about 60 / 44 by ×5 (ref `scale`). ── */
export const DB_ZOOM_DAYS = 32;
/** v1.3: the chart keeps this margin (px) inside the card on both sides at every zoom (ref `GUT`) */
export const DB_GUT = 24;
/** fit all's px a day: the span across the visible track, less a margin each side */
const fitPpd = (span: number, vis: number): number => (vis - 2 - 2 * DB_GUT) / span;
/** the most zoom for a span of days in a visible track `vis` px wide: about a month across (never under ×2) */
export const dbZoomMax = (span: number, vis: number): number => Math.max(2, (vis / DB_ZOOM_DAYS) / fitPpd(span, vis));
/** the row, bar and mark sizes at a zoom (ref `scale`): full size by ×5, or by the most zoom when that is less */
export function dbSizes(z: number, zmax: number): { rh: number; bh: number; mk: number } {
  const k = Math.min(1, Math.max(0, Math.log(z) / Math.log(Math.min(zmax, 5))));
  return { rh: Math.round(24 + k * 36), bh: Math.round(16 + k * 28), mk: Math.round(16 + k * 6) };
}
/** the slider (0 to 100) is logarithmic: 0 fits the campaign, 100 is the most zoom */
export const zoomToSlider = (z: number, zmax: number): number => Math.round((Math.log(z) / Math.log(zmax)) * 100);
export const sliderToZoom = (v: number, zmax: number): number => Math.exp((v / 100) * Math.log(zmax));
/** + / − step the zoom by this */
export const DB_ZOOM_STEP = 1.6;
/** the band, the ruler and a heading's height (px): the first row sits at BAND + RULER + HEAD from the sheet's top */
export const DB_BAND = 56, DB_RULER = 32, DB_HEAD = 44, DB_FOLDED_GAP = 8, DB_FOOT = 24;
/** where an anchor day sits across the visible track on arrival, back to today and + / − */
export const ANCHOR = 0.72;

export interface DbScale {
  ext: BwExt;
  /** the zoom, clamped to 1…zmax, and the most there is */
  z: number;
  zmax: number;
  /** the track's width */
  TW: number;
  /** px per day */
  PPD: number;
  /** the row, bar and mark sizes at this zoom */
  rh: number;
  bh: number;
  mk: number;
  /** a day (from today) → its x on the track */
  X: (d: number) => number;
  /** an x on the track → its day, snapped */
  dayAt: (x: number) => number;
}
/** v1.3: the desktop's span — the phone's (`setAxis`), its start moved earlier when any query drawn (a closed one
 *  too, which `setAxis` leaves out, and one older than its year's cap) started before it, so fit all shows every start */
export function dbAxis(rows: readonly BwRow[]): BwExt {
  const ext = setAxis(rows), firsts = rows.filter((r) => r.ev.length).map((r) => r.ev[0].d);
  return { D0: Math.min(ext.D0, ...firsts.map((d) => d - 2)), D1: ext.D1 };
}
/** the time scale at a zoom in a sheet `sheetW` wide (ref `scale`): 1 fits, more opens the track out past the card.
 *  v1.3: day D0 sits `DB_GUT` in from the track's start and D1 as far from its end */
export function dbScale(rows: readonly BwRow[], zoom: number, sheetW: number): DbScale {
  const ext = dbAxis(rows), vis = Math.max(120, sheetW), span = ext.D1 - ext.D0, fit = fitPpd(span, vis);
  const zmax = dbZoomMax(span, vis), z = Math.max(1, Math.min(zmax, zoom));
  const PPD = fit * z, TW = Math.max(vis - 2, span * PPD + 2 * DB_GUT);
  return {
    ext, z, zmax, TW, PPD, ...dbSizes(z, zmax),
    X: (d: number) => DB_GUT + (Math.max(ext.D0, Math.min(ext.D1, d)) - ext.D0) * PPD,
    dayAt: (x: number) => Math.round((x - DB_GUT) / PPD + ext.D0),
  };
}
/** the scrollLeft that puts `day` at the anchor across the visible track */
export const scrollFor = (s: DbScale, day: number, vis: number): number => Math.max(0, s.X(day) - vis * ANCHOR);
/** the day at `at` (0…1) across the visible track for a scroll position */
export const anchorDay = (s: DbScale, scrollLeft: number, vis: number, at = ANCHOR): number => (scrollLeft + vis * at - DB_GUT) / s.PPD + s.ext.D0;
/** the scrollLeft that keeps `day` under the same point `px` across after a zoom (ref `zoomTo`) */
export const keepDayAt = (s: DbScale, day: number, px: number): number => Math.max(0, s.X(day) - px);

/* ── the ruler adapts (ref `render`): a month name on each 1st (with its year on January) always; a tick on each Monday
   from 5px a day; the Monday's date from 14px a day. Month names keep 56px clear of the Today pill, dates 40px. ── */
export interface DbMark { x: number; t: string; k: "month" | "day" | "tick"; d: number }
export const DB_TICKS_PPD = 5, DB_DATES_PPD = 14;
const dateAt = (d: number, nowMs: number): Date => { const t = new Date(nowMs); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + d); return t; };
/** a ruler label's width on screen, estimated (600 13px serif, 6px in from its line) — for the collision test only */
export const dbLabelW = (t: string): number => 6 + t.length * 7.4;
export function dbRuler(s: DbScale, nowMs: number): DbMark[] {
  const out: DbMark[] = [], x0 = s.X(0), ticks = s.PPD >= DB_TICKS_PPD, dates = s.PPD >= DB_DATES_PPD;
  for (let d = s.ext.D0; d <= s.ext.D1; d++) {
    const t = dateAt(d, nowMs), x = s.X(d);
    if (t.getDate() === 1) {
      /* clear of the Today pill, and never overhanging the track's end (v1.1: a narrow card scrolled sideways by 4px) */
      if (Math.abs(x - x0) < 56 || x > s.TW - 64) continue;
      const label = `${MONTHS_SHORT[t.getMonth()]}${t.getMonth() === 0 ? ` ${t.getFullYear()}` : ""}`;
      /* v1.3: a label that would run into the one before keeps its month line and drops its words — except a January
         (it carries the year), which takes the place of the label before it */
      const prev = [...out].reverse().find((m) => m.k === "month" && m.t);
      if (prev && x < prev.x + dbLabelW(prev.t) + 8) {
        if (t.getMonth() === 0 && !/\d/.test(prev.t)) prev.t = "";
        else { out.push({ x, t: "", k: "month", d }); continue; }
      }
      out.push({ x, t: label, k: "month", d });
    } else if (ticks && t.getDay() === 1) {
      out.push({ x, t: "", k: "tick", d });
      if (dates && d !== 0 && t.getDate() > 3 && Math.abs(x - x0) > 40) out.push({ x, t: String(t.getDate()), k: "day", d });
    }
  }
  return out;
}
/* ── v1.2 (design-refs/desktop-birds-eye-world-v6.html): NO NAME COLUMN at any zoom — the name rides in the bar, by
   the bar's height on screen, as on the phone ── */
/** a bar this tall (px) carries its name, one line: the glyph track and the name */
export const DB_NAMED = 21;
/** a bar this tall carries two lines: the track, the name and the agency on top; each stage's short name and date under */
export const DB_TWO = 40;
export const dbNamed = (bh: number): boolean => bh >= DB_NAMED;
export const dbTwoLine = (bh: number): boolean => bh >= DB_TWO;
/** v1.3: how far in from the visible area's edges a name's edge sits (px), clear of the 28px fades — left and right */
export const DB_NAME_IN = 16;
/** where a name sits (ref `place`), in track px: 12px in from the bar's start or from the visible area's left edge,
 *  whichever is further right (so it slides along the edge as the world pans); a bar too short for it puts the name
 *  just before the bar on the white, and with no room there, just after the bar. `l` / `r` are the visible area's left
 *  and right edges. v1.2 (the brief's rule, past the ref): a name never runs off the visible area's right edge either —
 *  in a bar that runs off the right, it moves left inside the bar while it fits there, else just before the bar. */
export function dbNameAt(a: number, b: number, w: number, l: number, r = Infinity): { x: number; out: "in" | "before" | "after" } {
  /* v1.3 (ref `place`): the left edge a name slides along sits 16px in, clear of the 28px edge fade */
  const e = l + DB_NAME_IN;
  const lo = Math.max(a, e) + 12, hi = Math.min(b - 10, r - DB_NAME_IN - 12) - w;
  if (lo <= hi) return { x: lo, out: "in" };
  /* no room inside — before the bar on the white, where it fits on screen. v1.3: a bar that starts off the visible
     area's right edge (panned past today) keeps its name against that edge, never past it (v1.2's rule) */
  if (a - w - 14 >= e) return { x: Math.min(a - w - 14, r - DB_NAME_IN - 12 - w), out: "before" };
  /* the bar runs off the right and starts too near it: against the right edge, over the bar */
  if (b - 10 > r - DB_NAME_IN - 12) return { x: Math.max(e + 12, r - DB_NAME_IN - 12 - w), out: "in" };
  return { x: Math.max(b, e) + 12, out: "after" };
}
/** v1.3: the edge fades' width (px); each shows only while there is more of the world off its side */
export const DB_FADE = 28;
export const dbFades = (scrollLeft: number, clientWidth: number, scrollWidth: number): { l: boolean; r: boolean } =>
  ({ l: scrollLeft > 0.5, r: scrollLeft + clientWidth < scrollWidth - 0.5 });
/** a mark (centre `mx`, radius `r`) under a name's box [x, x + w] (4px clear each side) fades so the name reads */
export const dbUnder = (mx: number, r: number, x: number, w: number): boolean => mx + r > x - 4 && mx - r < x + w + 4;

/* ── v1.3 (design-refs/desktop-birds-eye-world-v9.html): NOTHING OF A QUERY PAST ITS DATE IS DRAWN RIGHT OF TODAY. A
   piece's day span is the engine's (`rowSegs`, the phone's); the desktop adds two guards. An open query's pieces other
   than the part still to come ("ahead") end at today at the latest (the engine runs an offer on 3 days at least — the
   phone keeps that; the desktop ends it at today). And a piece drawn wider than its span (its 2–3px least width) grows
   LEFT from its end, never past it. The v1.2 fault was CSS, not these spans: a piece's side padding made it 32px wide
   at least, and `place` padded two-line pieces inline, which outlived a zoom back out — so a piece carries no padding;
   its words do (`.dbw-pw`). ── */
/** the day a piece ends on the desktop: an open query's stage, past and quiet pieces stop at today */
export const dbPieceEnd = (g: { b: number; k: string }, closed: boolean): number => (closed || g.k === "ahead" ? g.b : Math.min(g.b, 0));
/** a piece's left and width in px from its span [a, b]: at least `min` wide, and never reaching past b */
export function dbPieceBox(a: number, b: number, min: number): { left: number; w: number } {
  const w = Math.max(min, b - a);
  return { left: Math.min(a, b - w), w };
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
/** [number, words]: ["3", "wks over"], ["", "Gone quiet"], ["", "Offer received"], ["", "Passed"]; ["", ""] for time still to run */
export function dbFigure(r: BwRow, quietDays: number): [string, string] {
  if (r.closed) return ["", r.outcome];
  if (isOffer(r.status)) return ["", "Offer received"];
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
