/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 → v1.2 — THE DESKTOP'S LAYOUT, pure.
 *   - THE RULES ARE THE PHONE'S (lib/birdsWorld): the rows (`bwRowsFromQc`), the groups and their sort (`bwGroups`), the
 *     segments (`rowSegs`), gone quiet (`isGoneQuiet`), the marks (`markOf`), the news (`changes`), the one-liners
 *     (`tips`), the filter counts (`bwCounts`), search (`searchRows`), the timeline (`sheetOf`), the day words
 *     (`dayState`). This file holds only what a desktop sheet adds: the zoom's sizes, the time scale over a scrolling
 *     track, the ruler, where a name sits, and the figure words (Birds-eye first v1.1: the recap went with the desktop's replay).
 *   - v1.2 (design-refs/desktop-birds-eye-world-v6.html): ONE SMOOTH ZOOM, from the whole campaign fitted to the card to
 *     about a month across it; rows and bars grow with it. Arrival, back to today and + / − put their day at 72% across
 *     the chart (`ANCHOR`).
 *   - v1.4 (design-refs/desktop-birds-eye-world-v11.html): A FIXED AGENT COLUMN (`dbCol`). The track's x still starts at
 *     the card's left, so a day's x includes the column; the chart is what is right of it. Each bar carries the List's Next
 *     words (lib/birdsCard), placed by `dbNameAt`. Birds-eye opens on about 12 weeks (`dbOpenZoom`).
 * ⚠️ COPY: never "overdue" or "late" — "wks over", "Past its reply date".
 */
import { QueryStatus } from "../types";
import { STAGE_NAME } from "./qcSummary";
import { dm, isGoneQuiet, num, setAxis, type BwExt, type BwRow } from "./birdsWorld";
import { MONTHS_SHORT, dayMonth } from "./dates";

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const DB_DAY = 86_400_000;
/* ── v1.2 (design-refs/desktop-birds-eye-world-v6.html): ONE SMOOTH ZOOM replaces All / Months / Weeks. Zoom 1 fits the
   whole campaign to the chart; the most is about a month across it (`DB_ZOOM_DAYS`). Zoom sets the time scale AND the
   rows. v1.4 (ref v11 `scale`): 50px rows and 26px bars at 1 (the column's two lines need the room), growing by the
   zoom's log position to 64 / 34 by ×5. ── */
export const DB_ZOOM_DAYS = 32;
/** v1.3: the chart keeps this margin (px) inside the card on both sides at every zoom (ref `GUT`) */
export const DB_GUT = 24;
/** v1.4: the agent column's width — 250px, 200 in a card narrower than 860 */
export const DB_COL = 250, DB_COL_NARROW = 200, DB_COL_AT = 860;
export const dbCol = (sheetW: number): number => (sheetW < DB_COL_AT ? DB_COL_NARROW : DB_COL);
/** fit all's px a day: the span across the visible track, less a margin each side */
const fitPpd = (span: number, vis: number): number => (vis - 2 - 2 * DB_GUT) / span;
/** the most zoom for a span of days in a visible track `vis` px wide: about a month across (never under ×2) */
export const dbZoomMax = (span: number, vis: number): number => Math.max(2, (vis / DB_ZOOM_DAYS) / fitPpd(span, vis));
/** the row, bar and mark sizes at a zoom (ref v11 `scale`): full size by ×5, or by the most zoom when that is less */
export function dbSizes(z: number, zmax: number): { rh: number; bh: number; mk: number } {
  const k = Math.min(1, Math.max(0, Math.log(z) / Math.log(Math.min(zmax, 5))));
  return { rh: Math.round(50 + k * 14), bh: Math.round(26 + k * 8), mk: Math.round(18 + k * 4) };
}
/** the slider (0 to 100) is logarithmic: 0 fits the campaign, 100 is the most zoom */
export const zoomToSlider = (z: number, zmax: number): number => Math.round((Math.log(z) / Math.log(zmax)) * 100);
export const sliderToZoom = (v: number, zmax: number): number => Math.exp((v / 100) * Math.log(zmax));
/** + / − step the zoom by this */
export const DB_ZOOM_STEP = 1.6;
/** the band, the ruler and a heading's height (px): the first row sits at BAND + RULER + HEAD from the sheet's top */
export const DB_BAND = 56, DB_RULER = 32, DB_HEAD = 44, DB_FOLDED_GAP = 8, DB_FOOT = 24;
/** where an anchor day sits across the visible chart (right of the agent column) for + / − with Today off screen and a
 *  change of the card's width. Birds-eye first v1.1 (C): no longer the opening's (`dbOpenRange` decides where Today lands) */
export const ANCHOR = 0.72;

export interface DbScale {
  ext: BwExt;
  /** the zoom, clamped to 1…zmax, and the most there is */
  z: number;
  zmax: number;
  /** the agent column's width */
  nc: number;
  /** the track's width, the agent column's included */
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
 *  v1.3: day D0 sits `DB_GUT` in from the chart's start and D1 as far from its end. v1.4: the chart starts after the column */
export function dbScale(rows: readonly BwRow[], zoom: number, sheetW: number): DbScale {
  const nc = dbCol(sheetW), ext = dbAxis(rows), vis = Math.max(120, sheetW - nc), span = ext.D1 - ext.D0, fit = fitPpd(span, vis);
  const zmax = dbZoomMax(span, vis), z = Math.max(1, Math.min(zmax, zoom));
  const PPD = fit * z, TW = nc + Math.max(vis - 2, span * PPD + 2 * DB_GUT);
  return {
    ext, z, zmax, nc, TW, PPD, ...dbSizes(z, zmax),
    X: (d: number) => nc + DB_GUT + (Math.max(ext.D0, Math.min(ext.D1, d)) - ext.D0) * PPD,
    dayAt: (x: number) => Math.round((x - nc - DB_GUT) / PPD + ext.D0),
  };
}
/** v1.4.1: the campaign's first dated day, in days before today — read over the WHOLE campaign, so a filter never decides it */
export const dbFirstDay = (rows: readonly BwRow[]): number => rows.reduce((m, r) => (r.ev.length ? Math.min(m, r.ev[0].d) : m), 0);
/* ── Birds-eye first v1.1 (C1): IT OPENS ON THE CAMPAIGN'S OWN DATES — from the first query to the last expected reply, and
   Today lands wherever that puts it (this replaces v1.4's 12 weeks with today at 72%, for every campaign age). The left
   edge is 5 days before the first query (read over the whole campaign: `first`), never more than 183 days back; the right
   edge 7 days after the last reply date among the open queries drawn, at least 28 and at most 98 days after today. ── */
export const DB_OPEN_BEFORE = 5, DB_OPEN_BACK = 183, DB_OPEN_AFTER = 7, DB_OPEN_MIN = 28, DB_OPEN_MAX = 98;
export function dbOpenRange(rows: readonly BwRow[], first = dbFirstDay(rows)): { L: number; R: number } {
  const ext = dbAxis(rows);
  const dues = rows.filter((r) => !r.closed && r.due != null).map((r) => r.due as number);
  const last = dues.length ? Math.max(...dues) : 0;
  /* inside the track's own span (dbAxis), which already reaches 21 days past the last reply date */
  const L = Math.min(0, Math.max(ext.D0, first - DB_OPEN_BEFORE, -DB_OPEN_BACK));
  const R = Math.min(ext.D1, Math.max(DB_OPEN_MIN, Math.min(DB_OPEN_MAX, last + DB_OPEN_AFTER)));
  return { L, R };
}
/** the opening zoom: [L, R] across the visible chart, a `DB_GUT` margin inside each edge (as fit all keeps) */
export function dbOpenZoom(rows: readonly BwRow[], sheetW: number, first = dbFirstDay(rows)): number {
  const { L, R } = dbOpenRange(rows, first), ext = dbAxis(rows), vis = Math.max(120, sheetW - dbCol(sheetW)), span = ext.D1 - ext.D0;
  const z = ((vis - 2 - 2 * DB_GUT) / Math.max(1, R - L)) / fitPpd(span, vis);
  return Math.max(1, Math.min(dbZoomMax(span, vis), z));
}
/** the scrollLeft that opens the view: day L at the visible chart's left, `DB_GUT` in */
export const dbOpenScroll = (s: DbScale, L: number): number => Math.max(0, s.X(L) - s.nc - DB_GUT);
/** where Today sits across the visible chart (0…1) for a scroll position — the opening's, kept for "back to today" */
export const todayAt = (s: DbScale, scrollLeft: number, vis: number): number => (s.X(0) - scrollLeft - s.nc) / Math.max(1, vis - s.nc);
/** the x in the visible card (from its left) where the anchor sits: `at` across the chart (`ANCHOR` by default), right of the column */
export const anchorX = (s: DbScale, vis: number, at = ANCHOR): number => s.nc + (vis - s.nc) * at;
/** the scrollLeft that puts `day` at the anchor across the visible chart */
export const scrollFor = (s: DbScale, day: number, vis: number, at = ANCHOR): number => Math.max(0, s.X(day) - anchorX(s, vis, at));

/* ── Birds-eye first v1.1 (C2): ROWS SHRINK WITH THE ZOOM, AND ONLY WHEN THEY NEED TO. From the height as built fully zoomed
   in (`dbSizes` at its most: 64px) down to 42px at the opening zoom and beyond, on the slider's own log scale; never
   shorter than every drawn row needs to fit the sheet on screen (`fitH`, up to 64); never under 42. Under 64 a row is
   compact (deskBirds.css `[data-compact]`): one line for name and agency, a 26px disc, the bar at most 28px. ── */
export const DB_ROW_MIN = 42, DB_ROW_FULL = 64, DB_BAR_COMPACT = 28, DB_DISC = 32, DB_DISC_COMPACT = 26;
export function dbRowH(z: number, zOpen: number, zmax: number, fitH = 0): number {
  const span = Math.log(zmax) - Math.log(Math.min(zOpen, zmax));
  const t = span > 1e-6 ? Math.min(1, Math.max(0, (Math.log(z) - Math.log(zOpen)) / span)) : 1;
  return Math.round(Math.max(DB_ROW_MIN, DB_ROW_MIN + t * (DB_ROW_FULL - DB_ROW_MIN), Math.min(fitH, DB_ROW_FULL)));
}
export const dbCompact = (rh: number): boolean => rh < DB_ROW_FULL;
/** Birds-eye first v1.1 (D1): "reply expected {d MMM}" starts this far right of the Today line */
export const DB_RX_GAP = 12;
/** Birds-eye first v1.1 (D2): a drag of the Today pill stops with Today this far in from either edge of the chart */
export const DB_PILL_EDGE = 0.08;
/** the row's bar: as built when the row is not compact; compact, the row's height less 14, at most 28 */
export const dbBarH = (rh: number, built: number): number => (dbCompact(rh) ? Math.min(DB_BAR_COMPACT, rh - 14) : built);
/** the day at `at` (0…1) across the visible chart for a scroll position */
export const anchorDay = (s: DbScale, scrollLeft: number, vis: number, at = ANCHOR): number => dayUnder(s, scrollLeft, anchorX(s, vis, at));
/** the day under a point `px` across the visible card (from its left; over the column: the chart's edge) */
export const dayUnder = (s: DbScale, scrollLeft: number, px: number): number => (scrollLeft + Math.max(s.nc, px) - s.nc - DB_GUT) / s.PPD + s.ext.D0;
/** the scrollLeft that keeps `day` under the same point `px` across after a zoom (ref `zoomTo`) */
export const keepDayAt = (s: DbScale, day: number, px: number): number => Math.max(0, s.X(day) - Math.max(s.nc, px));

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
/* ── v1.4 (design-refs/desktop-birds-eye-world-v11.html): THE WORDS ON THE BAR — the List's Next words, where the names
   used to ride. The names are in the agent column ── */
/** how far in from the visible chart's edges the words' edge sits (px), clear of the 28px fades — left and right */
export const DB_NAME_IN = 16;
/** where a bar's words sit (ref `place`), in track px: 14px in from the bar's start or from the visible chart's left edge,
 *  whichever is further right (so they slide along the edge as the world pans); a bar too short for them puts them just
 *  before the bar on the white, and with no room there, just after it. `l` / `r` are the visible chart's left and right
 *  edges (the column's edge is the left). They never run off the visible right edge: in a bar that runs off the right, they
 *  move left inside the bar while they fit there, else just before the bar. `end` is where the bar itself ends, when the
 *  part words may sit on ends sooner (an offer's navy, which ink cannot be read on). */
export function dbNameAt(a: number, b: number, w: number, l: number, r = Infinity, end = b): { x: number; out: "in" | "before" | "after" } {
  const e = l + DB_NAME_IN, rr = r - DB_NAME_IN - 12;
  const lo = Math.max(a, e) + 14, hi = Math.min(b - 10, rr) - w;
  if (lo <= hi) return { x: lo, out: "in" };
  if (a - w - 14 >= e) return { x: Math.min(a - w - 14, rr - w), out: "before" };
  /* the bar runs off the right and starts too near it: against the right edge, over the bar */
  if (b - 10 > rr && b === end) return { x: Math.max(e + 14, rr - w), out: "in" };
  return { x: Math.max(end, e) + 12, out: "after" };
}
/** v1.3: the edge fades' width (px); each shows only while there is more of the world off its side */
export const DB_FADE = 28;
export const dbFades = (scrollLeft: number, clientWidth: number, scrollWidth: number): { l: boolean; r: boolean } =>
  ({ l: scrollLeft > 0.5, r: scrollLeft + clientWidth < scrollWidth - 0.5 });
/** a mark (centre `mx`, radius `r`) under the words' box [x, x + w] (4px clear each side) fades so the words read */
export const dbUnder = (mx: number, r: number, x: number, w: number): boolean => mx + r > x - 4 && mx - r < x + w + 4;

/* ── v1.3 (design-refs/desktop-birds-eye-world-v9.html): NOTHING OF A QUERY PAST ITS DATE IS DRAWN RIGHT OF TODAY. A
   piece's day span is the engine's (`rowSegs`, the phone's); the desktop adds two guards. An open query's pieces other
   than the part still to come ("ahead") end at today at the latest (the engine runs an offer on 3 days at least — the
   phone keeps that; the desktop ends it at today). And a piece drawn wider than its span (its 2–3px least width) grows
   LEFT from its end, never past it. The v1.2 fault was CSS, not these spans: a piece's side padding made it 32px wide
   at least, and `place` padded two-line pieces inline, which outlived a zoom back out — so a piece carries no padding.
   v1.4: nor any words of its own. ── */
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
/** v1.4: the stage a query's disc shows — its own, or for a closed one the stage it reached before it closed */
export const reachedStatus = (r: Pick<BwRow, "closed" | "status" | "ev">): string => (r.closed ? r.ev[r.ev.length - 2]?.status ?? QueryStatus.QUERIED : r.status);

/** "since Saturday" words are the phone's (`seenLabel`); the date helper, re-exported for the view */
export { dm };
