/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4.2 — the desktop's own bar (lib/deskBars).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus } from "../types";
import type { BwRow } from "./birdsWorld";
import { dbBar, dbDayState, dbPinstripe, dbQuietFrom } from "./deskBars";

const Q = QueryStatus;
const row = (ev: [QueryStatus, number][], due: number | null, x: Partial<BwRow> = {}): BwRow => ({
  id: "r", name: "Agent", agency: "", status: ev[ev.length - 1][0], you: false, sendBy: false, closed: false, outcome: "",
  ev: ev.map(([status, d]) => ({ d, status })), due, fromMs: null, toMs: null, pasts: "", dueMs: null, ...x,
});
const kinds = (r: BwRow) => dbBar(r, 28).pieces.map((p) => `${p.k}:${p.a}→${p.b}${p.cur ? "" : " (earlier)"}${p.sheen ? " sheen" : ""}`);

describe("Phase 1 — the offer, in ink", () => {
  it("inside its answer-by date: solid ink from the day it came in to the date, past today, with the sheen; no \"!\"", () => {
    const r = row([[Q.QUERIED, -95], [Q.FULL_SENT, -55], [Q.OFFER, -3]], 11);
    expect(kinds(r)).toEqual(["stage:-95→-55 (earlier)", "stage:-55→-3 (earlier)", "stage:-3→11 sheen"]);
    expect(dbBar(r, 28).bang).toBeNull();
    /* the words start at the offer's own piece */
    expect(dbBar(r, 28).wordsFrom).toBe(-3);
  });
  it("past it: solid to the date, then the pinstripe to today and never beyond, and the white \"!\" at the date", () => {
    const r = row([[Q.QUERIED, -120], [Q.OFFER, -20]], -6);
    const b = dbBar(r, 28);
    expect(kinds(r)).toEqual(["stage:-120→-20 (earlier)", "stage:-20→-6", "opast:-6→0"]);
    expect(b.bang).toEqual({ d: -6, k: "inv" });
    expect(Math.max(...b.pieces.map((p) => p.b))).toBe(0);
    /* the sheen passes only while it is inside its date */
    expect(b.pieces.some((p) => p.sheen)).toBe(false);
  });
  it("no answer-by date: solid ink to today, no \"!\"", () => {
    const r = row([[Q.QUERIED, -60], [Q.OFFER, -9]], null);
    expect(kinds(r)).toEqual(["stage:-60→-9 (earlier)", "stage:-9→0 sheen"]);
    expect(dbBar(r, 28).bang).toBeNull();
  });
  it("the pinstripe is two inks at 135°: 6px of the ink, 2px of it lightened 10%", () => {
    expect(dbPinstripe("#2a3a52")).toBe("repeating-linear-gradient(135deg,#2a3a52 0 6px,color-mix(in srgb,#2a3a52 90%,#fff) 6px 8px)");
  });
  it("the view reads the ink from the offer's stage colour, never a value of its own", () => {
    const desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
    expect(desk).toMatch(/dbPinstripe\(bandOf\(g\.st\)\)/);
    expect(desk).toMatch(/ink = bandOf\(QueryStatus\.OFFER\)/);
    expect(desk).not.toMatch(/#2a3a52/i);
  });
  it("reduced motion: the sheen holds still", () => {
    const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.dbw-bar\.sh::after \{ animation: none !important; background-position: [^;]+; \} \}/);
    expect(css).toMatch(/rgba\(255, 255, 255, \.16\)/);
  });
});

describe("every other query keeps its pieces, with the desktop's guards", () => {
  it("past its date: hatched to today, and the navy \"!\" at the date", () => {
    const r = row([[Q.QUERIED, -60]], -4);
    expect(kinds(r)).toEqual(["stage:-60→-4", "past:-4→0"]);
    expect(dbBar(r, 28).bang).toEqual({ d: -4, k: "navy" });
  });
  it("inside its date: the stage to today, then the part still to come", () => {
    expect(kinds(row([[Q.QUERIED, -45]], 11))).toEqual(["stage:-45→0", "ahead:0→11"]);
  });
  it("closed: it ends at the closing", () => {
    const r = row([[Q.QUERIED, -120], [Q.REJECTED, -70]], null, { closed: true, outcome: "Passed" });
    const b = dbBar(r, 28);
    expect(b.pieces.map((p) => [p.k, p.a, p.b, p.end])).toEqual([["stage", -120, -70, true]]);
  });
});

describe("Phase 2 — slim pile lines under Needs action", () => {
  const desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../components/queries/centre/QcSmart172.tsx", import.meta.url), "utf8");
  it("a pile is a 24px line on #faf8f5 with a hairline under it; its name in small capitals, 600 12px, 0.06em", () => {
    const sl = css.match(/^\.dbw-sl \{[^}]*\}/m)![0], words = css.match(/^\.dbw-sl > div \{[^}]*\}/m)![0];
    expect(sl).toMatch(/box-sizing: border-box; height: 24px; background: #faf8f5; box-shadow: inset 0 -1px 0 #f3efe9;/);
    expect(words).toMatch(/height: 24px;[^}]*box-shadow: inset 0 -1px 0 #f3efe9;/);
    expect(words).toMatch(/position: sticky; left: 0;/);
    /* over the column it covers the today line, as a heading's solid column part does */
    expect(words).toMatch(/min-width: var\(--dbw-nc\);/);
    expect(words).toMatch(/font: 600 12px\/23px var\(--dbw-serif\); letter-spacing: \.06em; text-transform: uppercase; color: var\(--dbw-muted\);/);
    expect(css).toMatch(/\.dbw-sl i\.dt \{ flex: none; width: 8px; height: 8px; border-radius: 50%; \}/);
  });
  it("its dot is the panel's own colour for that pile (one table, lib/smart172), its count \"· N\", and it has no fold of its own", () => {
    expect(desk).toMatch(/style=\{\{ background: SW172\[g\.k\] \}\}/);
    expect(panel).not.toMatch(/const SW172/);
    expect(panel).toMatch(/\bSW172\b[^\n]*from "\.\.\/\.\.\/\.\.\/lib\/smart172"/);
    const line = desk.slice(desk.indexOf('className="dbw-sl"'), desk.indexOf('className="dbw-sl"') + 400);
    expect(line).toContain("· {g.rows.length}");
    expect(line).not.toMatch(/button|fold\(/);
  });
  it("Closed opens folded on every visit; only Needs action and No action needed keep their fold", () => {
    expect(desk).toContain('return new Set([...keepPileFolds(Array.isArray(v) ? v.map(String) : []), "closed"]);');
    expect(desk).toContain("JSON.stringify(keepPileFolds([...n]))");
    expect(desk).toMatch(/setFolded\(readFolded\(\)\)/);
  });
});

describe("Phase 3 — the soft \"!\"", () => {
  const over = (n: number) => row([[Q.QUERIED, -60]], -n);
  it("past its date but still in No action needed (1–13 days over): soft; once Nudge due or Consider closing: navy", () => {
    expect(dbBar(over(3), 28, { pile: "window" }).bang).toEqual({ d: -3, k: "soft" });
    expect(dbBar(over(13), 28, { pile: "window" }).bang).toEqual({ d: -13, k: "soft" });
    expect(dbBar(over(14), 28, { pile: "nudge" }).bang).toEqual({ d: -14, k: "navy" });
    expect(dbBar(over(40), 28, { pile: "close" }).bang).toEqual({ d: -40, k: "navy" });
  });
  it("the hatch from the first day past the date is the same either way", () => {
    expect(dbBar(over(3), 28, { pile: "window" }).pieces).toEqual(dbBar(over(3), 28, { pile: "nudge" }).pieces);
  });
  it("materials past their send-by date keep the navy \"!\" — they are in Needs action", () => {
    const r = row([[Q.QUERIED, -63], [Q.PARTIAL_REQUESTED, -35]], -21, { you: true, sendBy: true });
    expect(dbBar(r, 28, { pile: "req" }).bang).toEqual({ d: -21, k: "navy" });
  });
  it("the soft \"!\" is white with a 1px #cfc8bb ring and muted text", () => {
    const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
    expect(css).toContain(".dbw-ovd.soft { background: #fff; color: var(--dbw-muted); box-shadow: 0 0 0 1px #cfc8bb; }");
  });
});

describe("Phase 4 — undated queries that have gone quiet", () => {
  const und = (ev: [QueryStatus, number][]) => row(ev, null);
  it("in Consider closing: its stage to the day it crossed the mark, then hatched and fading to today; no tail, nothing past today, no \"!\"", () => {
    const r = und([[Q.QUERIED, -100]]);
    const b = dbBar(r, 28, { pile: "close", due: null, quietFrom: null });
    expect(dbBar(r, 28).nodate).toBe(true); // without the classifier: the phone's no-date drawing
    expect(b.nodate).toBe(false);
    expect(b.pieces.map((p) => `${p.k}:${p.a}→${p.b}`)).toEqual(["stage:-100→-16", "quiet:-16→0"]);
    expect(Math.max(...b.pieces.map((p) => p.b))).toBe(0);
    expect(b.bang).toBeNull();
  });
  it("the crossing day is the stamped days quiet when there is one (a reply entry holds it off)", () => {
    const r = und([[Q.QUERIED, -150], [Q.PARTIAL_SENT, -120]]);
    expect(dbQuietFrom(r, 9)).toBe(-9);
    expect(dbQuietFrom(r, null)).toBe(-36);
    const b = dbBar(r, 28, { pile: "close", due: null, quietFrom: dbQuietFrom(r, 9) });
    expect(b.pieces.map((p) => `${p.k}:${p.a}→${p.b}${p.cur ? "" : " (earlier)"}`)).toEqual(["stage:-150→-120 (earlier)", "stage:-120→-9", "quiet:-9→0"]);
  });
  it("an undated query not yet in Consider closing keeps the no-date drawing", () => {
    expect(dbBar(und([[Q.QUERIED, -40]]), 28, { pile: "nodate", due: null }).nodate).toBe(true);
    /* and with nothing from the classifier, the phone's own test */
    expect(dbBar(und([[Q.QUERIED, -40]]), 28).nodate).toBe(true);
    expect(dbBar(row([[Q.QUERIED, -40]], 9), 28).nodate).toBe(false);
  });
});

describe("Phase 5 — bars after a logged nudge", () => {
  const NOW = new Date(2026, 11, 2, 12).getTime();
  const p = (b: ReturnType<typeof dbBar>) => b.pieces.map((g) => `${g.k}:${g.a}→${g.b}${g.due != null ? ` by ${g.due}` : ""}`);
  it("nudged 10 days ago, new date 18 days ahead (quiet window 28): the hatch stops at the nudge, solid from it on past today", () => {
    const r = row([[Q.QUERIED, -80]], -30);
    const b = dbBar(r, 28, { pile: "window", due: 18, nudges: [-10], counted: -10 });
    expect(p(b)).toEqual(["stage:-80→-30 by -30", "past:-30→-10", "stage:-10→0 by 18", "ahead:0→18 by 18"]);
    expect(b.nudges).toEqual([-10]);
    expect(b.bang).toBeNull();
    /* the tooltip on a day between the nudge and the new date: waiting, never gone quiet */
    expect(dbDayState(b, r, -5, 28, NOW)).toBe("Waiting, expect reply by 20 Dec");
    expect(dbDayState(b, r, -20, 28, NOW)).toBe("Past its reply date");
    expect(dbDayState(b, r, 10, 28, NOW)).toBe("Waiting, expect reply by 20 Dec");
  });
  it("the new date has passed too: hatched from it, and the pile's \"!\" there (after a nudge the classifier goes straight to Consider closing)", () => {
    const r = row([[Q.QUERIED, -90]], -50);
    const b = dbBar(r, 28, { pile: "close", due: -12, nudges: [-40], counted: -40 });
    expect(p(b)).toEqual(["stage:-90→-50 by -50", "past:-50→-40", "stage:-40→-12 by -12", "quiet:-12→0"]);
    expect(b.bang).toEqual({ d: -12, k: "navy" });
    expect(Math.max(...b.pieces.map((g) => g.b))).toBe(0);
  });
  it("several nudges: each restarts the bar from its own day, with a mark at each", () => {
    const r = row([[Q.QUERIED, -120]], -90);
    const b = dbBar(r, 28, { pile: "window", due: 23, nudges: [-60, -5, -60], counted: -5 });
    expect(b.nudges).toEqual([-60, -5]);
    expect(p(b)).toEqual(["stage:-120→-90 by -90", "past:-90→-60", "stage:-60→-32 by -32", "past:-32→-5", "stage:-5→0 by 23", "ahead:0→23 by 23"]);
  });
  it("a nudge in the log the classifier does not count is marked but moves no date: the bar keeps to the classifier's", () => {
    /* the log has a nudge 73 days ago; the query's own last nudge is unset, so its date is still the stored one */
    const r = row([[Q.QUERIED, -331]], -275);
    const b = dbBar(r, 28, { pile: "close", due: -275, nudges: [-73], counted: null });
    expect(b.nudges).toEqual([-73]);
    expect(p(b)).toEqual(["stage:-331→-275 by -275", "past:-275→-247", "quiet:-247→0"]);
    /* a later logged nudge than the one it counts: the bar restarts at the counted one only */
    const t = dbBar(row([[Q.QUERIED, -137]], -110), 28, { pile: "close", due: -75, nudges: [-103, -73], counted: -103 });
    expect(t.nudges).toEqual([-103, -73]);
    expect(p(t)).toEqual(["stage:-137→-110 by -110", "past:-110→-103", "stage:-103→-75 by -75", "quiet:-75→0"]);
  });
  it("a nudge from an earlier stage is not this stage's", () => {
    const r = row([[Q.QUERIED, -120], [Q.PARTIAL_SENT, -50]], 9);
    expect(dbBar(r, 28, { pile: "window", due: 9, nudges: [-80], counted: null }).nudges).toEqual([]);
  });
  it("no nudge: the bar reads the classifier's date; Consider closing fades from the quiet window past it, or 14 days for \"no reply means no\"", () => {
    const r = row([[Q.QUERIED, -100]], -40);
    expect(p(dbBar(r, 28, { pile: "close", due: -40, nudges: [] }))).toEqual(["stage:-100→-40 by -40", "past:-40→-12", "quiet:-12→0"]);
    expect(p(dbBar(r, 28, { pile: "close", due: -40, nudges: [], policyClose: true }))).toEqual(["stage:-100→-40 by -40", "past:-40→-26", "quiet:-26→0"]);
    expect(p(dbBar(r, 28, { pile: "nudge", due: -20, nudges: [] })).slice(-1)).toEqual(["past:-20→0"]);
  });
  it("the view takes the nudges from the activity log and the query's last nudge, and draws the query card's nudge glyph", () => {
    const desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
    const page = readFileSync(new URL("../components/Queries.tsx", import.meta.url), "utf8");
    expect(desk).toMatch(/nudgesOf\?\.\(r\.id\)/);
    expect(desk).toMatch(/anyToMs\(q\.query\?\.lastNudgeSentDate\)/);
    expect(desk).toMatch(/const counted = q \? nudgeMsOf\(\{ \.\.\.q, nrmn: false \}, nowMs\) : null;/);
    expect(desk).toMatch(/\{NUDGE_MARK\}<\/i>/);
    expect(desk).toMatch(/dbDayState\(barOf\(r\), r, d, quietDays, nowMs\)/);
    expect(page).toMatch(/nudgesOf=\{\(id\) => qcNudges\.get\(id\) \?\? \[\]\}/);
    expect(page).toMatch(/!isNudge\(a\)/);
  });
});
