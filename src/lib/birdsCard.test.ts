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
import { DAY, type BwRow } from "./birdsWorld";
import { DB_DISC_COMPACT, DB_GUT, DB_PILL_EDGE, DB_RX_GAP, dbBarH, dbCompact, dbRowH, dbOpenRange, dbOpenScroll, dbOpenZoom, dbScale, reachedStatus, todayAt } from "./deskBirds";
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
  ["within window", row(Q.FULL_SENT, -40, 30), "Full sent on 20 October. *Expect a reply by 29 December*, in 4 wks.", "Record a response → resp"],
  ["inside the grace", row(Q.QUERIED, -60, -13), "Queried on 30 September. *Reply was due 16 November*, 13 days over.", "Record a response → resp"],
  ["nudge due", row(Q.QUERIED, -70, -15), "Queried on 20 September. Their reply was due 14 November, *2 wks over*.", "Log a nudge → nudge"],
  ["gone quiet", row(Q.QUERIED, -140, -80), "Queried on 12 July. Their reply was due 10 September, 11 wks over. *Gone quiet*: nudge or close it.", "Nudge or close → nudge"],
  ["gone quiet, no date", row(Q.QUERIED, -100, null), "Queried on 21 August. No reply in 14 wks. *Gone quiet*: nudge or close it.", "Nudge or close → nudge"],
  ["within window, nudged", row(Q.QUERIED, -60, -20, { query: { id: "r", agentId: "a", lastNudgeSentDate: new Date(at(-10)).toISOString() } }), "Queried on 30 September. *Expect a reply by 17 December*, in 3 wks. Nudged 19 Nov.", "Record a response → resp"],
  ["no reply date", row(Q.QUERIED, -12, null), "Queried on 17 November. *No reply date set*, so we can’t tell you when to nudge.", "Add a reply date → date"],
  ["passed", row(Q.REJECTED, -5, null), "Passed on 24 November, after 20 days.", null],
  ["closed with no reply", row(Q.NO_RESPONSE, -30, null), "Closed with no reply on 30 October, after 20 days.", null],
];
describe("Birds-eye's card", () => {
  for (const [name, r, s, a] of CASES) it(name, () => { expect(said(r)).toBe(s); expect(act(r)).toBe(a); });
  it("never says overdue or late, and a date in another year carries it", () => {
    for (const [, r] of CASES) expect(said(r)).not.toMatch(/overdue|\blate\b|\btap\b/i);
    expect(said(row(Q.QUERIED, -20, 50))).toContain("*Expect a reply by 18 January 2027*");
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
  /* Birds-eye first v1.1 (C1) retired v1.4's "12 weeks, today at 72%, fit all under 12 weeks": it opens on the campaign's
     own dates, first query to last expected reply */
  it("the opening range: 5 days before the first query (at most 183 back), 7 after the last reply date (28 to 98 ahead)", () => {
    expect(dbOpenRange([bw(-20, 60), bw(-10, 30)])).toEqual({ L: -25, R: 67 });
    expect(dbOpenRange([bw(-300, 10), bw(-10, 30)]).L).toBe(-183);
    expect(dbOpenRange([bw(-10, 5)]).R).toBe(28);
    expect(dbOpenRange([bw(-10, 200)]).R).toBe(98);
    /* the first query is the whole campaign's, never the part a filter leaves (inside the track drawn: its 60 days at
       least); closed queries' dates never stretch it */
    expect(dbOpenRange([bw(-100, 40)], -120).L).toBe(-114);
    expect(dbOpenRange([bw(-10, 40)], -120).L).toBe(-60);
    expect(dbOpenRange([{ ...bw(-10, 90), closed: true, due: null }, bw(-10, 20)]).R).toBe(28);
  });
  it("opens with [L, R] across the visible chart, today wherever that puts it", () => {
    for (const w of [992, 1288, 1680]) {
      const a = [bw(-14, 70), bw(-7, 50)], { L, R } = dbOpenRange(a), s = dbScale(a, dbOpenZoom(a, w), w), left = dbOpenScroll(s, L);
      expect(s.X(L) - left).toBeCloseTo(s.nc + DB_GUT, 6);
      expect(s.X(R) - left).toBeLessThanOrEqual(w);
      const t = todayAt(s, left, w); expect(t).toBeGreaterThan(0.15); expect(t).toBeLessThan(0.35);
      const b = [bw(-150, -60), bw(-20, 40)], rb = dbOpenRange(b), sb = dbScale(b, dbOpenZoom(b, w), w), lb = dbOpenScroll(sb, rb.L);
      const tb = todayAt(sb, lb, w); expect(tb).toBeGreaterThan(0.6); expect(tb).toBeLessThan(0.85);
    }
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

describe("Birds-eye first v1.1 (C2) — rows shrink with the zoom, and only when they need to", () => {
  it("42px at the opening zoom and beyond, the built 64px fully in, on the slider's log scale between", () => {
    expect(dbRowH(2, 2, 8)).toBe(42);
    expect(dbRowH(1, 2, 8)).toBe(42);
    expect(dbRowH(8, 2, 8)).toBe(64);
    expect(dbRowH(4, 2, 8)).toBe(53);
  });
  it("never shorter than every drawn row needs to fill the sheet (up to 64); never under 42", () => {
    expect(dbRowH(2, 2, 8, 58)).toBe(58);
    expect(dbRowH(2, 2, 8, 120)).toBe(64);
    expect(dbRowH(2, 2, 8, 20)).toBe(42);
  });
  it("compact under 64: the bar at most 28px, the row's height less 14", () => {
    expect(dbCompact(63)).toBe(true); expect(dbCompact(64)).toBe(false);
    expect(dbBarH(42, 26)).toBe(28); expect(dbBarH(40, 26)).toBe(26); expect(dbBarH(64, 34)).toBe(34);
  });
  it("DeskBirds sizes its rows by them, and the compact row is one line with a 26px disc", () => {
    const src = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
    const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
    expect(src).toContain("const rowH = scale ? dbRowH(scale.z, zOpen, scale.zmax, fitH) : 50;");
    expect(src).toContain("const L = { rh: rowH, bh: scale ? dbBarH(rowH, scale.bh) : 26, mk: scale?.mk ?? 18 };");
    expect(src).toContain("{compact ? disc(r, DB_DISC_COMPACT, 16) : disc(r, DB_DISC, 20)}");
    expect(DB_DISC_COMPACT).toBe(26);
    expect(css).toMatch(/\n\.dbw\[data-compact="1"\] \.dbw-nc > span:last-child \{ flex-direction: row;/);
    expect(css).toMatch(/\n\.dbw\[data-compact="1"\] \.dbw-wd \{ font-size: 14\.5px; \}/);
  });
});

describe("Birds-eye first v1.1 (D) — the reply date after Today; the Today pill drags", () => {
  const src = readFileSync(new URL("../components/queries/centre/DeskBirds.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../components/queries/centre/deskBirds.css", import.meta.url), "utf8");
  it("only a query waiting on the agent with a reply date still ahead says \"reply expected {d MMM}\", 12px right of Today", () => {
    /* Nick's ruling, 18 Dec: a reply date already passed (due ≤ 0) is never written after Today */
    expect(src).toContain('{!r.you && !r.closed && r.due != null && r.due > 0 ? <span className="dbw-rx" data-dbw="reply" style={{ left: px(tx + DB_RX_GAP) }} hidden>reply expected {dm(r.due, nowMs)}</span> : null}');
    expect(DB_RX_GAP).toBe(12);
    expect(css).toMatch(/\n\.dbw-rx \{[^}]*font: 400 14\.5px\/18px var\(--dbw-type\); color: #6b6058;/);
    /* whole or not at all, only while wholly in view */
    expect(src).toContain("n.hidden = !(rxL >= l && rxL + w <= rr - 2) || clash;");
    expect(src.match(/data-dbw="reply"/g)?.length).toBe(1);
    /* never "overdue" or "late" in the words after Today (the page's whole text is checked by birdsEyeFirst11 check 5) */
    const line = src.split("\n").find((x) => x.includes('data-dbw="reply"'))!;
    expect(line).not.toMatch(/overdue|late/i);
  });
  it("the pill's drag is the timeline's, held with Today 8% in from either edge; a still press does nothing", () => {
    expect(DB_PILL_EDGE).toBe(0.08);
    expect(src).toContain('pill: !!(e.target as Element).closest("[data-dbw=\\"today-pill\\"]")');
    expect(src).toContain("left = Math.max(t0 - cw * (1 - DB_PILL_EDGE), Math.min(t0 - cw * DB_PILL_EDGE, left));");
    expect(src).toContain("onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>Today</span>");
    expect(css).toMatch(/\n\.dbw-tpill \{ cursor: grab;/);
    expect(css).toMatch(/\n\.dbw-sc\.drag \.dbw-tpill \{ cursor: grabbing; \}/);
  });
});
