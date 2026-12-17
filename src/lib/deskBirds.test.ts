/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 — the desktop's layout (lib/deskBirds), the shared day words (lib/birdsWorld `dayState`),
 * the lifted rows adapter (the phone's output unchanged) and the view's reuse of the phone's rules.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus } from "../types";
import { eyeRows, type EyeRow } from "./qcBirdsEye";
import type { QcRow } from "./qcSummary";
import type { V3Query } from "./phoneV3";
import { DAY, aheadLead, bwGroups, rowSegs, setAxis, bwRow, bwRowsFromQc, dayState, groupLabel, num, type BwRow } from "./birdsWorld";
import { bwRowsOf } from "../components/phone/birds/bwRows";
import {
  ANCHOR, DB_DATES_PPD, DB_TICKS_PPD, DB_ZOOM_DAYS, anchorDay, cursorDay, dayUnder, dbFigure, dbNameAt, dbAxis, dbCol, dbFades, dbLabelW, dbPieceBox, dbPieceEnd, dbRuler, dbScale, dbSizes,
  dbUnder, keepDayAt, scrollFor, sliderToZoom, zoomToSlider,
} from "./deskBirds";

const NOW = new Date(2026, 10, 25, 12).getTime();
const T0 = new Date(2026, 10, 25).getTime();
const at = (d: number) => T0 + d * DAY;
const Q = QueryStatus;
function qc(id: string, spans: [QueryStatus, number][], due: number | null, kind: "reply" | "sendBy" = "reply"): QcRow {
  const status = spans[spans.length - 1][0];
  return {
    id, query: { id, agentId: `a-${id}` }, agentName: `Agent ${id}`, agency: "Hale & Finch", status, expectedMs: due == null ? null : at(due), expectedKind: due == null ? null : kind,
    stageStartMs: at(spans[spans.length - 1][1]), sentMs: at(spans[0][1]), lastMs: at(spans[spans.length - 1][1]),
    history: { spans: spans.map(([s, d], i) => ({ status: s, startMs: at(d), endMs: i < spans.length - 1 ? at(spans[i + 1][1]) : null, current: i === spans.length - 1 })), currentStartMs: at(spans[spans.length - 1][1]), dated: true },
  } as unknown as QcRow;
}
const E = (r: QcRow) => ({ id: r.id, row: r, court: "agent" }) as unknown as EyeRow;
const R = (r: QcRow, closed = false): BwRow => bwRow(E(r), NOW, closed);
const OPEN = [
  qc("five", [[Q.QUERIED, -150], [Q.PARTIAL_REQUESTED, -96], [Q.PARTIAL_SENT, -90], [Q.FULL_REQUESTED, -44], [Q.FULL_SENT, -40]], 30),
  qc("chase", [[Q.QUERIED, -60]], -4),
  qc("quiet", [[Q.QUERIED, -100]], -58),
  qc("near", [[Q.QUERIED, -45]], 11),
  qc("you", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy"),
  qc("offer", [[Q.QUERIED, -95], [Q.FULL_SENT, -55], [Q.OFFER, -3]], null),
  qc("nodate", [[Q.QUERIED, -20]], null),
];
const CLOSED = [qc("passed", [[Q.QUERIED, -120], [Q.REJECTED, -70]], null)];
const QUIET = 42;
const rows = () => bwRowsFromQc(OPEN, CLOSED, NOW);
const by = (id: string) => rows().find((r) => r.id === id)!;

describe("Desktop Birds-eye world v1 — the shared rules, lifted with the phone's output unchanged", () => {
  it("bwRowsOf (the phone) returns exactly what its old body did, now that the body is bwRowsFromQc", () => {
    const qs = [...OPEN.map((row) => ({ id: row.id, row, court: "agent" })), ...CLOSED.map((row) => ({ id: row.id, row, court: "closed" }))] as unknown as V3Query[];
    /* the old body, verbatim (bwRows.ts before the lift) */
    const open = qs.filter((x) => x.court !== "closed"), closed = qs.filter((x) => x.court === "closed");
    const live = eyeRows(open.map((x) => x.row as QcRow), NOW).map((e) => bwRow(e, NOW));
    const shut = closed.map((x) => bwRow({ id: x.id, row: x.row as QcRow, court: "agent" } as unknown as EyeRow, NOW, true));
    expect(bwRowsOf(qs, NOW)).toEqual([...live, ...shut]);
    expect(bwRowsOf(qs, NOW).length).toBe(8);
  });
  it("the view calls the phone's rules from lib/birdsWorld and forks none of them", () => {
    const src = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
    const imp = /import \{([^}]+)\} from "\.\.\/\.\.\/\.\.\/lib\/birdsWorld"/.exec(src)?.[1] ?? "";
    /* v1.4.1: bwGroups left with the phone's groups (lib/birdsPiles: the panel's piles). v1.1: bwCounts left with the band's own filter (the page's filter panel filters Birds-eye) */
    /* v1.4.2: the hawk's lines count the panel's piles (lib/birdsPiles `birdsHawk`), no longer the phone's `tips` */
    expect(src).toMatch(/birdsHawk\(tops, rows, rowOf, nowMs\)/);
    /* Birds-eye first v1.1 (A): the desktop's replay is gone, so replayStart / replayAt are no longer read here (the phone keeps them) */
    for (const fn of ["changes", "searchRows", "markOf"]) expect(imp).toMatch(new RegExp(`\\b${fn}\\b`));
    expect(imp).not.toMatch(/\breplay(Start|At)\b/);
    /* v1.4.2: the day words are the bar's (lib/deskBars `dbDayState`), which keeps the phone's dayState for every bar not waiting on the agent */
    expect(readFileSync(new URL("./deskBars.ts", import.meta.url), "utf8")).toMatch(/import \{[^}]*\bdayState\b[^}]*\} from "\.\/birdsWorld"/);
    /* v1.4.2: the bar is the desktop's own (lib/deskBars), which still starts from the phone's pieces for all but the offer */
    expect(src).toMatch(/import \{[^}]*\bdbBar\b[^}]*\} from "\.\.\/\.\.\/\.\.\/lib\/deskBars"/);
    expect(readFileSync(new URL("./deskBars.ts", import.meta.url), "utf8")).toMatch(/import \{[^}]*\browSegs\b[^}]*\} from "\.\/birdsWorld"/);
    /* and defines none of them itself */
    expect(src).not.toMatch(/function (bwGroups|rowSegs|isGoneQuiet|changes|tips)\b/);
  });
});

describe("Desktop Birds-eye world v1.2 — one smooth zoom", () => {
  it("zoom 1 fits the whole campaign to the chart; v1.3: a 24px margin inside it on both sides; v1.4: after the 250px agent column", () => {
    const s = dbScale(rows(), 1, 1100);
    expect(s.TW).toBe(1098);
    expect(s.nc).toBe(250);
    expect(s.X(s.ext.D0)).toBe(250 + 24);
    expect(s.X(s.ext.D1)).toBeCloseTo(1098 - 24, 6);
    expect([s.rh, s.bh, s.mk]).toEqual([50, 26, 18]);
    /* v1.4: 200px in a card narrower than 860 */
    expect([dbCol(859), dbCol(860)]).toEqual([200, 250]);
  });
  it("the most zoom is about one month across the chart, and it clamps there", () => {
    const s = dbScale(rows(), 1e6, 1100);
    expect(s.z).toBeCloseTo(s.zmax, 9);
    expect((1100 - 250) / s.PPD).toBeCloseTo(DB_ZOOM_DAYS, 6);
    expect(dbScale(rows(), 0.2, 1100).z).toBe(1);
  });
  it("v1.4: rows grow 50 → 64 and bars 26 → 34 by the zoom's log position, full by ×5", () => {
    expect(dbSizes(1, 20)).toEqual({ rh: 50, bh: 26, mk: 18 });
    expect(dbSizes(Math.sqrt(5), 20)).toEqual({ rh: 57, bh: 30, mk: 20 });
    expect(dbSizes(5, 20)).toEqual({ rh: 64, bh: 34, mk: 22 });
    expect(dbSizes(12, 20)).toEqual({ rh: 64, bh: 34, mk: 22 });
    /* a campaign whose most zoom is under ×5 reaches full size at its most */
    expect(dbSizes(3, 3)).toEqual({ rh: 64, bh: 34, mk: 22 });
  });
  it("the slider is logarithmic: 0 fits all, 100 is the most, and it round-trips", () => {
    expect(zoomToSlider(1, 16)).toBe(0);
    expect(zoomToSlider(16, 16)).toBe(100);
    expect(zoomToSlider(4, 16)).toBe(50);
    expect(sliderToZoom(50, 16)).toBeCloseTo(4, 9);
  });
  it("a zoom keeps the day under its point; arrival and + / − use 72% across", () => {
    const a = dbScale(rows(), 2, 1200), b = dbScale(rows(), 3.7, 1200);
    const day = dayUnder(a, 140, 500);
    expect(dayUnder(b, keepDayAt(b, day, 500), 500)).toBeCloseTo(day, 6);
    expect(b.X(day) - keepDayAt(b, day, 500)).toBeCloseTo(500, 6);
    /* a point over the column is the chart's own left edge */
    expect(dayUnder(a, 140, 30)).toBe(dayUnder(a, 140, 250));
    const left = scrollFor(b, -30, 1200);
    expect(anchorDay(b, left, 1200)).toBeCloseTo(-30, 6);
    expect(b.X(-30) - left).toBeCloseTo(250 + 950 * ANCHOR, 6);
  });
  it("the ruler adapts: months always (the year on January), Monday ticks from 5px a day, their dates from 14px", () => {
    const at = (z: number) => { const s = dbScale(rows(), z, 900); return { s, m: dbRuler(s, NOW) }; };
    const fit = at(1);
    expect(fit.s.PPD).toBeLessThan(DB_TICKS_PPD);
    expect(fit.m.every((m) => m.k === "month")).toBe(true);
    const wide = dbRuler(dbScale(rows(), 1, 1200), NOW).map((m) => m.t);
    expect(wide).toContain("Jan 2027");
    expect(wide).toContain("Sep");
    const mid = at(DB_TICKS_PPD / fit.s.PPD + 0.01);
    expect(mid.m.some((m) => m.k === "tick")).toBe(true);
    expect(mid.m.some((m) => m.k === "day")).toBe(false);
    const close = at(DB_DATES_PPD / fit.s.PPD + 0.01);
    expect(close.m.some((m) => m.k === "month")).toBe(true);
    const d2 = close.m.filter((m) => m.k === "day");
    expect(d2.length).toBeGreaterThan(4);
    for (let i = 1; i < d2.length; i++) expect(d2[i].d).toBeGreaterThan(d2[i - 1].d);
    /* labels step aside from the Today pill */
    const x0 = close.s.X(0);
    expect(close.m.filter((m) => m.k !== "tick").every((m) => Math.abs(m.x - x0) >= 40)).toBe(true);
  });
  it("the cursor's words: \"Today\", a weekday and date, the year only in another year", () => {
    expect(cursorDay(0, NOW)).toBe("Today");
    expect(cursorDay(-1, NOW)).toBe("Tue 24 Nov");
    expect(cursorDay(40, NOW)).toBe("Mon 4 Jan 2027");
  });
});

describe("Desktop Birds-eye world v1.4 — where a bar's words sit", () => {
  it("14px in from the bar's start, sliding along the visible chart's left edge (16px in, clear of the fade)", () => {
    expect(dbNameAt(100, 600, 120, 0)).toEqual({ x: 114, out: "in" });
    expect(dbNameAt(100, 600, 120, 300)).toEqual({ x: 330, out: "in" });
  });
  it("a bar too short for them: just before the bar on the white, else just after it", () => {
    expect(dbNameAt(400, 450, 120, 0)).toEqual({ x: 266, out: "before" });
    expect(dbNameAt(100, 150, 120, 0)).toEqual({ x: 162, out: "after" });
    expect(dbNameAt(400, 450, 120, 300)).toEqual({ x: 462, out: "after" });
  });
  it("never off the visible right edge: inside the bar while they fit, else just before the bar", () => {
    expect(dbNameAt(100, 3000, 120, 0, 1000)).toEqual({ x: 114, out: "in" });
    expect(dbNameAt(940, 3000, 120, 0, 1000)).toEqual({ x: 806, out: "before" });
    expect(dbNameAt(940, 3000, 120, 900, 1000)).toEqual({ x: 930, out: "in" });
    expect(dbNameAt(1100, 1400, 120, 0, 1000)).toEqual({ x: 852, out: "before" });
  });
  it("an offer's words stay off its navy: before it while they fit, else after the whole bar", () => {
    expect(dbNameAt(100, 600, 120, 0, 1000, 700)).toEqual({ x: 114, out: "in" });
    expect(dbNameAt(100, 600, 120, 560, 1000, 700)).toEqual({ x: 712, out: "after" });
  });
  it("a mark under a name's box (4px clear each side) fades; one clear of it does not", () => {
    expect(dbUnder(150, 8, 112, 120)).toBe(true);
    expect(dbUnder(244, 8, 112, 120)).toBe(false);
    expect(dbUnder(101, 8, 112, 120)).toBe(true);
    expect(dbUnder(99, 8, 112, 120)).toBe(false);
  });
});

describe("Desktop Birds-eye world v1.2 — the zoom control replaces the levels", () => {
  const src = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  it("the band carries − [slider] +, and no All / Months / Weeks", () => {
    expect(src).toMatch(/data-dbw="zoom-out"/);
    expect(src).toMatch(/type="range"[^>]*data-dbw="zoom-range"/);
    expect(src).toMatch(/data-dbw="zoom-in"/);
    expect(src).not.toMatch(/data-dbw="level"|"Months"|"Weeks"/);
  });
  it("\"See it all\" shows only zoomed in, and fits all", () => {
    expect(src).toMatch(/data-dbw="fit" hidden=\{!zoomed\} onClick=\{fitAll\}>See it all</);
  });
  it("+ / − / 0 are the registry's keys, bound here", () => {
    for (const k of ["qcZoomIn", "qcZoomOut", "qcZoomFit"]) expect(src).toContain(`matchesShortcut(SHORTCUTS.${k}, e)`);
  });
});

describe("Desktop Birds-eye world v1.2 — only bars open queries, the background drags", () => {
  const src = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  it("the bar parts are the segments, the no-date tail, the marks, the \"!\", the words and the agent — and nothing else", () => {
    const line = src.split("\n").find((l) => l.startsWith("export const DBW_BARPART = ")) ?? "";
    const parts = [...line.matchAll(/data-dbw=\\"([a-z-]+)\\"/g)].map((x) => x[1]);
    /* v1.3: and the lifted bar's ground (`hit`), live only while its row is lifted */
    expect(parts).toEqual(["bar", "ndt", "evmark", "due-mark", "words", "hit", "who"]);
  });
  it("a row has no click of its own: the world's one click handler opens a bar part and closes on the background", () => {
    const row = src.slice(src.indexOf('data-dbw="row" data-id={r.id}'), src.indexOf('data-dbw="track"'));
    expect(row).not.toMatch(/onClick=/);
    expect(src).toMatch(/onClick=\{onWorldClick\}/);
    expect(src).toMatch(/if \(!id\) \{ setPeek\(null\); setMenu\(null\);/);
  });
  it("a move of 4px or more is a drag, wherever it started", () => {
    expect(src).toMatch(/Math\.hypot\(dx, dy\) >= 4/);
  });
});

describe("Desktop Birds-eye world v1 — the words", () => {
  it("figures only for past its date, an offer and closed; never for time still to run", () => {
    expect(dbFigure(by("chase"), QUIET)).toEqual(["4", "days over"]);
    expect(dbFigure(by("quiet"), QUIET)).toEqual(["", "Gone quiet"]);
    expect(dbFigure(by("offer"), QUIET)).toEqual(["", "Offer received"]);
    expect(dbFigure(by("passed"), QUIET)).toEqual(["", "Passed"]);
    expect(dbFigure(by("near"), QUIET)).toEqual(["", ""]);
  });
  it("what a query was doing on a day: from the segments the bars are drawn from", () => {
    const r = by("five");
    expect(dayState(r, -160, QUIET, NOW)).toBe("Not sent yet");
    expect(dayState(r, -100, QUIET, NOW)).toBe("Queried");
    expect(dayState(r, -92, QUIET, NOW)).toBe("Partial requested");
    expect(dayState(r, -60, QUIET, NOW)).toBe("Partial sent");
    expect(dayState(r, 10, QUIET, NOW)).toBe("Waiting, expect reply by 25 Dec");
    expect(dayState(by("chase"), -2, QUIET, NOW)).toBe("Past its reply date");
    expect(dayState(by("quiet"), -5, QUIET, NOW)).toBe("Gone quiet");
    expect(dayState(by("you"), 2, QUIET, NOW)).toBe("Send by 28 Nov");
    expect(dayState(by("nodate"), 5, QUIET, NOW)).toBe("Waiting, no reply date set");
    expect(dayState(by("passed"), -60, QUIET, NOW)).toBe("Closed: passed");
    expect(dayState(by("passed"), -100, QUIET, NOW)).toBe("Queried");
    for (const r of rows()) for (let d = -200; d <= 60; d += 7) expect(dayState(r, d, QUIET, NOW) ?? "").not.toMatch(/overdue|late/i);
  });
  /* Birds-eye first v1.1 (A): RETIRED "the recap: sent over days; …" — the recap card went with the desktop's replay */
  it("the groups are the phone's, gone quiet last in Needs action", () => {
    const g = bwGroups(rows(), "all", QUIET);
    expect(g.map((x) => x.t)).toEqual(["Needs action", "Within their window", "No reply date yet", "Closed"]);
    expect(g[0].rows[g[0].rows.length - 1].id).toBe("quiet");
  });
});

describe("Dashboard \"Coming up\" v1 — no end-of-bar mark on any Birds-eye view", () => {
  it("the desktop sheet draws no vertical mark at a bar's end (the bar's rounded end is the date); the !, today line, cursor line and marks stay", () => {
    const tsx = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
    const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
    expect(tsx).not.toMatch(/dbw-tick|data-dbw="tick"/);
    expect(css).not.toMatch(/\.dbw-tick\b/);
    /* Birds-eye first v1.1 (A): "dbw-scrub" (the replay's line) left with the desktop's replay */
    for (const keep of ['data-dbw="due-mark"', 'data-dbw="evmark"']) expect(tsx, keep).toContain(keep);
    const phone = readFileSync(new URL("../components/phone/birds/drawWorld.ts", import.meta.url), "utf8")
      + readFileSync(new URL("../components/phone/birds/birdsWorld.css", import.meta.url), "utf8");
    expect(phone).not.toMatch(/bw-tick|data-bw="tick"/);
  });
});

describe("Desktop Birds-eye world v1.2 — the final wording, at its one source for phone and desktop", () => {
  const bird = readFileSync(new URL("./birdsWorld.ts", import.meta.url), "utf8");
  const desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  const draw = readFileSync(new URL("../components/phone/birds/drawWorld.ts", import.meta.url), "utf8");
  const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  it("the no-date group's heading is \"No reply date set\" (its id, the fold key, stays)", () => {
    expect(groupLabel("No reply date yet", "all")).toBe("No reply date set");
    expect(bwGroups(rows()).map((g) => g.label)).toContain("No reply date set");
  });
  it("inside the bar ahead of today, on the phone: \"Expect reply by\" for the agent's date, \"Send by\" for the writer's (v1.4: the desktop's bar carries the List's words)", () => {
    expect(aheadLead({ sendBy: false })).toBe("Expect reply by");
    expect(aheadLead({ sendBy: true })).toBe("Send by");
    expect(code(draw)).toMatch(/aheadTx\(aheadLead\(r\)/);
  });
  it("figures: N days / 1 day / N wks over, and an offer is \"Offer received\"", () => {
    const at = (due: number) => num({ due, closed: false, outcome: "", status: QueryStatus.QUERIED });
    expect([at(-1), at(-9), at(-21)]).toEqual([["1", "day over"], ["9", "days over"], ["3", "wks over"]]);
  });
  it("the old words are gone from Birds-eye's code, phone and desktop; \"Past its reply date\" stays", () => {
    for (const old of ["wks past", "days past", "day past", "Offer in\"", "Waiting, reply by", "Still to send", "Waiting, no reply date\"", "No reply date given", "A pass came in"]) {
      expect(code(bird), old).not.toContain(old);
      expect(code(desk), old).not.toContain(old);
      expect(code(draw), old).not.toContain(old);
    }
    expect(code(desk)).not.toMatch(/"Reply by"/);
    expect(code(draw)).not.toMatch(/"Reply by"/);
    expect(desk).toContain(">Agent passed<");
    expect(code(bird)).toContain("Past its reply date");
  });
});

describe("Desktop Birds-eye world v1.3 — nothing of a query past its date is drawn right of today", () => {
  const desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
  it("an open query's pieces end at today at the latest; the part still to come and a closed query keep their ends", () => {
    expect(dbPieceEnd({ b: 3, k: "stage" }, false)).toBe(0);
    expect(dbPieceEnd({ b: 0, k: "quiet" }, false)).toBe(0);
    expect(dbPieceEnd({ b: -5, k: "past" }, false)).toBe(-5);
    expect(dbPieceEnd({ b: 9, k: "ahead" }, false)).toBe(9);
    expect(dbPieceEnd({ b: 4, k: "stage" }, true)).toBe(4);
  });
  it("the engine's offer runs on past today (the phone's 3-day least); the desktop ends it at today", () => {
    const fresh = R(qc("o1", [[Q.QUERIED, -40], [Q.OFFER, -1]], null));
    const last = rowSegs(fresh, QUIET).at(-1)!;
    expect(last.b).toBeGreaterThan(0);
    expect(dbPieceEnd(last, fresh.closed)).toBe(0);
  });
  it("a piece drawn wider than its span grows left from its end, never past it", () => {
    expect(dbPieceBox(100, 101, 3)).toEqual({ left: 98, w: 3 });
    expect(dbPieceBox(100, 160, 3)).toEqual({ left: 100, w: 60 });
    for (const [a, b] of [[0, 0.4], [50, 51.5], [10, 10]]) { const x = dbPieceBox(a, b, 2); expect(x.left + x.w).toBeLessThanOrEqual(b + 1e-9); }
  });
  it("a piece carries no side padding and no words (v1.4), and nothing pads it", () => {
    expect(css.match(/^\.dbw-bar \{[^}]*\}/m)![0]).toMatch(/padding: 0;/);
    expect(css + desk).not.toMatch(/dbw-pw/);
    expect(desk).not.toMatch(/\.style\.padding/);
    /* v1.4.2: the pieces' ends are the desktop bar's (lib/deskBars, through dbPieceEnd); the view draws them as given */
    expect(readFileSync(new URL("./deskBars.ts", import.meta.url), "utf8")).toMatch(/dbPieceEnd\(g, r\.closed\)/);
    expect(desk).toMatch(/const a = X\(g\.a\), b = X\(g\.b\);/);
  });
});

describe("Desktop Birds-eye world v1.3 — the left edge", () => {
  it("fit all's axis starts before every drawn query's first event — closed ones and ones older than a year too", () => {
    const old = R(qc("old", [[Q.QUERIED, -420], [Q.REJECTED, -380]], null), true);
    const all = [...rows(), old];
    /* the phone's span leaves the closed query out (and caps at a year): its start falls before the axis */
    expect(setAxis(all).D0).toBeGreaterThan(old.ev[0].d);
    const ax = dbAxis(all);
    for (const r of all.filter((x) => x.ev.length)) expect(ax.D0).toBeLessThan(r.ev[0].d);
    const s = dbScale(all, 1, 1100);
    for (const r of all.filter((x) => x.ev.length)) expect(s.X(r.ev[0].d)).toBeGreaterThanOrEqual(s.nc + 24);
    /* the open campaign alone keeps the phone's span */
    expect(dbAxis(rows()).D0).toBe(Math.min(setAxis(rows()).D0, ...rows().filter((x) => x.ev.length).map((x) => x.ev[0].d - 2)));
  });
  it("the margin holds at every zoom: day D0 24px after the column, D1 24px before the track's end", () => {
    for (const z of [1, 1.7, 3, 8, 1e6]) { const s = dbScale(rows(), z, 1200); expect(s.X(s.ext.D0)).toBe(s.nc + 24); expect(s.TW - s.X(s.ext.D1)).toBeCloseTo(24, 6); }
  });
  it("each fade shows only while there is more of the world off its side", () => {
    expect(dbFades(0, 1000, 1000)).toEqual({ l: false, r: false });
    expect(dbFades(0, 1000, 3000)).toEqual({ l: false, r: true });
    expect(dbFades(400, 1000, 3000)).toEqual({ l: true, r: true });
    expect(dbFades(2000, 1000, 3000)).toEqual({ l: true, r: false });
  });
});

describe("Desktop Birds-eye world v1.3 — lift on hover", () => {
  const desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
  it("the whole bar lifts 2px with the translate property (never a transform that fights the marks' centring)", () => {
    expect(css).toContain(".dbw-row:is(.hov, .sel) .dbw-tr > *:not(.dbw-hit) { translate: 0 -2px; }");
    expect(css).toMatch(/\.dbw-hit \{ position: absolute; pointer-events: none; \}/);
    expect(css).toContain(".dbw-row:is(.hov, .sel) .dbw-hit { pointer-events: auto; cursor: pointer; }");
    expect(css).toMatch(/\.dbw-tr > \* \{ transition: translate \.16s cubic-bezier\(\.22, 1, \.36, 1\)/);
    expect(css).not.toMatch(/\.hov[^{]*\{[^}]*transform:/);
  });
  it("a shadow under the bar's full length, shaped to its ends, shows on the lifted row only", () => {
    expect(css).toMatch(/\.dbw-shd \{[^}]*box-shadow: 0 8px 18px -4px rgba\(31, 38, 51, \.28\), 0 2px 5px rgba\(31, 38, 51, \.12\)/);
    expect(css).toContain(".dbw-row:is(.hov, .sel) .dbw-shd { opacity: 1; }");
    expect(desk).toMatch(/className="dbw-shd"[^>]*borderRadius: px\(rad\)/);
  });
  it("the bar brightens a touch and never darkens; no other row dims; reduced motion keeps it still", () => {
    expect(css).toContain(".dbw-row:is(.hov, .sel) .dbw-bar { filter: brightness(1.02) saturate(1.08); }");
    expect(css).not.toMatch(/brightness\(\.9/);
    expect(css).not.toMatch(/:not\(\.hov\)/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \.dbw-row:is\(\.hov, \.sel\) \.dbw-tr > \* \{ translate: none !important; \} \}/);
  });
});

describe("Desktop Birds-eye world v1.3 — the pink dates bar", () => {
  const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
  const list = readFileSync(new URL("../components/queries/centre/qcv169.css", import.meta.url), "utf8");
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pink = css.match(/--dbw-ruler: (#[0-9a-f]{6});/)![1];
  /* Queries: Birds-eye first v1 (B1) — EDITED: this asserted the pink equals the List's column header. B1 gave the List a
     pale #faf8f4 strip and left the Birds-eye body exactly as built, so the pink is now pinned on its own. */
  it("the dates bar keeps its pink (the List's header no longer shares it), and the bar has no hairline", () => {
    const head = list.match(/\.qc151 \.qc169\.qc169 \.qc169-th \{[^}]*background: (#[0-9a-f]{6})/)![1];
    expect(pink).toBe("#e8bdb4");
    expect(head).toBe("#faf8f4");
    expect(css).toMatch(/\.dbw-ruler \{[^}]*background: var\(--dbw-ruler\); border-bottom: 0;/);
  });
  it("on the pink: labels in ink (≥ 4.5:1 — the muted ink fails), ticks 22% and month lines 10% ink", () => {
    expect(ratio("#1c130f", pink)).toBeGreaterThanOrEqual(4.5);
    expect(ratio("#6b6f78", pink)).toBeLessThan(4.5);
    expect(css).toMatch(/\.dbw-rm\.wk \{[^}]*color: var\(--dbw-ink\)/);
    expect(css).toMatch(/\.dbw-rk \{[^}]*background: rgba\(28, 19, 15, \.22\)/);
    expect(css).toMatch(/\.dbw-rk\.m \{[^}]*background: rgba\(28, 19, 15, \.1\)/);
  });
  it("the cursor chip: white, a 1.5px navy outline, navy words, and no halo", () => {
    const chip = css.match(/\.dbw-hchip \{[^}]*\}/)![0];
    expect(chip).toMatch(/background: #fff;/);
    expect(chip).toMatch(/box-shadow: inset 0 0 0 1\.5px var\(--dbw-navy\);/);
    expect(chip).toMatch(/color: var\(--dbw-navy\)/);
  });
});

describe("Desktop Birds-eye world v1.3 — the ruler's month labels never run into each other", () => {
  it("on a long axis at fit all, each label clears the next; a January keeps its year; every month keeps its line", () => {
    const old = R(qc("old", [[Q.QUERIED, -960], [Q.REJECTED, -900]], null), true);
    for (const w of [900, 1100, 1400]) {
      const s = dbScale([...rows(), old], 1, w), m = dbRuler(s, NOW).filter((x) => x.k === "month");
      const shown = m.filter((x) => x.t);
      for (let i = 1; i < shown.length; i++) expect(shown[i].x).toBeGreaterThanOrEqual(shown[i - 1].x + dbLabelW(shown[i - 1].t) + 8);
      expect(shown.some((x) => /^Jan \d{4}$/.test(x.t))).toBe(true);
      expect(m.length).toBeGreaterThan(shown.length);
    }
  });
});
