/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4 — the words on the bar are the List's Next cell, and the card's sentence and action per state.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus as Q } from "../types";
import type { QcRow } from "./qcSummary";
import { DAY, rowSegs, type BwRow } from "./birdsWorld";
import { DB_OPEN_DAYS, dbOpenZoom, dbScale, dbSegs, reachedStatus } from "./deskBirds";
import { nextCell172 } from "./nextCell172";
import { birdsCard, birdsFull, birdsWords } from "./birdsCard";

const T0 = new Date(2026, 10, 29).getTime(), NOW = T0 + DAY / 2;
const at = (d: number) => T0 + d * DAY;
function row(status: Q, since: number, due: number | null, x: Record<string, unknown> = {}): QcRow {
  const closed = [Q.REJECTED, Q.NO_RESPONSE, Q.WITHDRAWN].includes(status), you = [Q.PARTIAL_REQUESTED, Q.FULL_REQUESTED, Q.REVISE_RESUBMIT, Q.OFFER].includes(status);
  return { id: "r", query: { id: "r", agentId: "a" }, agentName: "Harriet Vance", agency: "Vance & Wren", status, court: closed ? "closed" : you ? "you" : "agent", expectedMs: due == null ? null : at(due), stageStartMs: at(since), sentMs: at(since - 20), lastMs: at(since),
    history: { spans: [{ status, startMs: at(since), endMs: null, current: true }], currentStartMs: at(since), dated: true }, ...x } as unknown as QcRow;
}
const said = (r: QcRow) => birdsCard(r, NOW).lead.map((x) => (x.b ? `*${x.t}*` : x.t)).join("");
const act = (r: QcRow) => { const a = birdsCard(r, NOW).act; return a && `${a.label} → ${a.mode}`; };
const CASES: [string, QcRow, string, string | null][] = [
  ["materials, partial", row(Q.PARTIAL_REQUESTED, -11, 3), "Partial requested on 18 November. *Send it by 2 December*, in 3 days.", "Mark partial sent → sent"],
  ["materials, full, past its date", row(Q.FULL_REQUESTED, -39, -21), "Full requested on 21 October. *Send it by 8 November*, 3 wks ago.", "Mark full sent → sent"],
  ["materials, no date", row(Q.PARTIAL_REQUESTED, -5, null), "Partial requested on 24 November. *No send-by date set*.", "Mark partial sent → sent"],
  ["offer", row(Q.OFFER, -3, 11), "Offer received on 26 November. *Answer the offer*, and tell the others.", "Answer the offer → offer"],
  ["within window", row(Q.FULL_SENT, -40, 30), "Full sent on 20 October. *They reply by 29 December*, in 4 wks.", "Record a response → resp"],
  ["inside the grace", row(Q.QUERIED, -60, -13), "Queried on 30 September. *Reply was due 16 November*, 13 days over.", "Record a response → resp"],
  ["nudge due", row(Q.QUERIED, -70, -15), "Queried on 20 September. Their reply was due 14 November, *2 wks over*.", "Log a nudge → nudge"],
  ["gone quiet", row(Q.QUERIED, -140, -80), "Queried on 12 July. Their reply was due 10 September, 11 wks over. *Gone quiet*: nudge or close it.", "Nudge or close → nudge"],
  ["gone quiet, no date", row(Q.QUERIED, -100, null), "Queried on 21 August. No reply in 14 wks. *Gone quiet*: nudge or close it.", "Nudge or close → nudge"],
  ["within window, nudged", row(Q.QUERIED, -60, -20, { query: { id: "r", agentId: "a", lastNudgeSentDate: new Date(at(-10)).toISOString() } }), "Queried on 30 September. *They reply by 17 December*, in 3 wks. Nudged 19 Nov.", "Record a response → resp"],
  ["no reply date", row(Q.QUERIED, -12, null), "Queried on 17 November. *No reply date set*, so we can’t tell you when to nudge.", "Add a reply date → date"],
  ["passed", row(Q.REJECTED, -5, null), "Passed on 24 November, after 20 days.", null],
  ["closed with no reply", row(Q.NO_RESPONSE, -30, null), "Closed with no reply on 30 October, after 20 days.", null],
];
describe("Birds-eye's card", () => {
  for (const [name, r, s, a] of CASES) it(name, () => { expect(said(r)).toBe(s); expect(act(r)).toBe(a); });
  it("never says overdue or late, and a date in another year carries it", () => {
    for (const [, r] of CASES) expect(said(r)).not.toMatch(/overdue|\blate\b|\btap\b/i);
    expect(said(row(Q.QUERIED, -20, 50))).toContain("*They reply by 18 January 2027*");
  });
});
describe("Birds-eye's words are the List's Next cell", () => {
  it("the bar the cell's first line, the tooltip both, for every state, from the same function", () => {
    for (const [, r] of CASES) { const c = nextCell172(r, NOW); expect(birdsWords(r, NOW)).toBe(c.value); expect(birdsFull(r, NOW)).toBe([c.value, c.line].filter(Boolean).join(" · ")); }
    const src = readFileSync(new URL("./birdsCard.ts", import.meta.url), "utf8"), desk = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
    expect(src).not.toMatch(/function (nextCell|stand|queryState)/);
    expect(desk).toMatch(/data-dbw="words"[^\n]*birdsWords\(q, nowMs\)/);
    expect(desk).toMatch(/"tip-next"; x\.textContent = birdsFull\(q, nowMs\)/);
    expect(desk).not.toMatch(/data-dbw="(figure|name)"/);
  });
});
describe("Birds-eye's opening view and disc", () => {
  const bw = (d: number, due: number | null): BwRow => ({ id: `${d}`, name: "", agency: "", status: Q.QUERIED, you: false, sendBy: false, closed: false, outcome: "", ev: [{ d, status: Q.QUERIED }], due, fromMs: null, toMs: null, pasts: "", dueMs: null });
  it("about 12 weeks across the chart, right of the column", () => {
    const rows = [bw(-200, -100), bw(-20, 40)];
    for (const w of [992, 832, 1400]) { const s = dbScale(rows, dbOpenZoom(rows, w), w); expect((w - s.nc) / s.PPD).toBeCloseTo(DB_OPEN_DAYS, 6); }
  });
  it("a campaign shorter than that opens at fit all", () => {
    expect(dbOpenZoom([bw(-6, 50), bw(-3, 39), bw(0, 84)], 992)).toBe(1);
    expect(dbOpenZoom([bw(-83, 10)], 992)).toBe(1);
    expect(dbOpenZoom([bw(-84, 10), bw(-10, 70)], 992)).toBeGreaterThan(1);
    expect(dbOpenZoom([], 992)).toBe(1);
    /* v1.4.1: the whole campaign decides, never the part a filter leaves */
    expect(dbOpenZoom([bw(-10, 40)], 992, -200)).toBeGreaterThan(1);
    const s = dbScale([bw(-10, 40)], dbOpenZoom([bw(-10, 40)], 992, -200), 992); expect((992 - s.nc) / s.PPD).toBeCloseTo(DB_OPEN_DAYS, 6);
  });
  it("an offer ends at today, with or without an answer-by date", () => {
    const r = { ...bw(-40, 11), status: Q.OFFER, ev: [{ d: -40, status: Q.QUERIED }, { d: -3, status: Q.OFFER }] };
    expect(rowSegs(r, 28).some((g) => g.k === "ahead")).toBe(true);
    const s = dbSegs(rowSegs(r, 28), true);
    expect(s.map((g) => g.k)).toEqual(["stage", "stage"]);
    expect([s[1].b, s[1].last, s[1].cont]).toEqual([0, true, false]);
    expect(dbSegs(rowSegs(r, 28), false).length).toBe(3);
  });
  it("a closed query's disc shows the stage it reached", () => {
    expect(reachedStatus({ closed: true, status: Q.REJECTED, ev: [{ d: -90, status: Q.QUERIED }, { d: -60, status: Q.PARTIAL_SENT }, { d: -5, status: Q.REJECTED }] })).toBe(Q.PARTIAL_SENT);
    expect(reachedStatus({ closed: false, status: Q.FULL_SENT, ev: [] })).toBe(Q.FULL_SENT);
  });
});
describe("the hovered row is the landing page's", () => {
  it("blush, the landing's rust, and nothing dims", () => {
    const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
    const rust = readFileSync(new URL("../marketing/marketing.css", import.meta.url), "utf8").match(/--mk-rust: (#[0-9a-f]{6})/)![1];
    expect(css).toContain(`--dbw-rust: ${rust};`);
    expect(css).toContain("--dbw-blush: #fbf4f1;");
    expect(css).not.toMatch(/:not\(\.hov\)/);
  });
});
