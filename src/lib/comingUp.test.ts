/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "Coming up" v1 — the model's locks: which queries, their order, the words, the ruler.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus } from "../types";
import type { EyeRow } from "./qcBirdsEye";
import type { QcRow } from "./qcSummary";
import { DAY, bwRow, type BwRow } from "./birdsWorld";
import {
  CU_AHEAD, CU_BACK, CU_MAX, CU_NAME_MIN, cuEmptyScale, expectedBack, cuEligible, cuRuler, cuScale, cuTip, cuWhen, ebCap, ebCapText, ebPolicyOf, ebPolicyLine, EB_POLICY_ICON,
} from "./comingUp";

const NOW = new Date(2026, 10, 28, 12).getTime(); // Sat 28 Nov 2026
const T0 = new Date(2026, 10, 28).getTime();
const at = (d: number) => T0 + d * DAY;
const Q = QueryStatus;
function qc(id: string, spans: [QueryStatus, number][], due: number | null, kind: "reply" | "sendBy" = "reply"): QcRow {
  const status = spans[spans.length - 1][0];
  return {
    id, query: {}, agentName: `Agent ${id}`, agency: "Hale & Finch", status, expectedMs: due == null ? null : at(due), expectedKind: due == null ? null : kind,
    stageStartMs: at(spans[spans.length - 1][1]), sentMs: at(spans[0][1]), lastMs: at(spans[spans.length - 1][1]),
    history: { spans: spans.map(([s, d], i) => ({ status: s, startMs: at(d), endMs: i < spans.length - 1 ? at(spans[i + 1][1]) : null, current: i === spans.length - 1 })), currentStartMs: at(spans[spans.length - 1][1]), dated: true },
  } as unknown as QcRow;
}
const R = (row: QcRow): BwRow => bwRow({ id: row.id, row, court: "agent" } as unknown as EyeRow, NOW);
const QUIET = 42;

const NONE = new Set<string>();

describe("Expected back (With you + Expected back v1) — which queries", () => {
  it("waiting on the agent, until 14 days past its reply-by date (v1.1) and up to 42 ahead; never a send-by, an offer, no date, or beyond", () => {
    const ok = (row: QcRow) => cuEligible(R(row), NONE, NOW);
    expect(ok(qc("reply", [[Q.QUERIED, -20]], 10))).toBe(true);
    expect(ok(qc("today", [[Q.QUERIED, -20]], 0))).toBe(true);
    expect(ok(qc("edge-ahead", [[Q.QUERIED, -6]], CU_AHEAD))).toBe(true);
    expect(ok(qc("too-far", [[Q.QUERIED, -6]], CU_AHEAD + 1))).toBe(false);
    /* v1.1 — a date already passed stays until the nudge is due: 14 days past it, to the instant (`pastGrace`) */
    expect(ok(qc("past", [[Q.QUERIED, -60]], -1))).toBe(true);
    expect(ok(qc("past13", [[Q.QUERIED, -60]], -13))).toBe(true);
    expect(ok({ ...qc("just-in", [[Q.QUERIED, -60]], -14), expectedMs: NOW - 14 * DAY + 1 })).toBe(true);
    expect(ok({ ...qc("just-out", [[Q.QUERIED, -60]], -14), expectedMs: NOW - 14 * DAY })).toBe(false);
    expect(ok(qc("past20", [[Q.QUERIED, -60]], -20))).toBe(false);
    expect(ok(qc("nodate", [[Q.QUERIED, -20]], null))).toBe(false);
    expect(ok(qc("offer", [[Q.QUERIED, -60], [Q.OFFER, -3]], 5))).toBe(false);
    expect(ok(qc("partial", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy"))).toBe(false);
    expect(ok(qc("full", [[Q.QUERIED, -40], [Q.FULL_REQUESTED, -5]], 16, "sendBy"))).toBe(false);
    /* a query With you holds (a booked nudge, a recheck) is never Expected back's */
    expect(cuEligible(R(qc("held", [[Q.QUERIED, -20]], 10)), new Set(["held"]), NOW)).toBe(false);
  });
  it("soonest first, five rows; the count is every match", () => {
    const rows = [
      qc("c", [[Q.QUERIED, -24]], 32), qc("a", [[Q.QUERIED, -63]], -7), qc("b", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy"),
      qc("d", [[Q.QUERIED, -32]], 10), qc("e", [[Q.QUERIED, -30], [Q.PARTIAL_REQUESTED, -8], [Q.PARTIAL_SENT, -4]], 38),
      qc("f", [[Q.QUERIED, -56]], 16), qc("g", [[Q.QUERIED, -10]], null), qc("h", [[Q.QUERIED, -12]], 6), qc("i", [[Q.QUERIED, -12]], 40),
    ];
    const got = expectedBack(rows, NOW, NONE);
    expect(got.items.length).toBe(CU_MAX);
    /* v1.1 — "a", 7 days past its date, is still Expected back's and sorts first */
    expect(got.items.map((x) => x.r.id)).toEqual(["a", "h", "d", "f", "c"]);
    expect(got.items.map((x) => x.d)).toEqual([-7, 6, 10, 16, 32]);
    expect(got.items.map((x) => x.cap)[0]).toEqual(["Was due ", "7 days ago"]);
    expect(got.total).toBe(7);
  });
});

describe("Expected back — the words", () => {
  it("Expected back v2 — the window: Tomorrow, Next N days to 13, then Next N weeks rounded up", () => {
    expect([1, 2, 6, 13, 14, 15, 18, 21, 22, 36, 42].map((d) => ebCapText(ebCap(d)))).toEqual([
      "Tomorrow", "Next 2 days", "Next 6 days", "Next 13 days", "Next 2 weeks", "Next 3 weeks", "Next 3 weeks", "Next 3 weeks",
      "Next 4 weeks", "Next 6 weeks", "Next 6 weeks"]);
    /* the bold part is the window itself */
    expect(ebCap(18)).toEqual(["Next ", "3 weeks"]);
    expect(ebCap(1)).toEqual(["", "Tomorrow"]);
  });
  it("v2 — today, and a date passed: Was due yesterday, then N days ago; never Reply due", () => {
    expect(ebCap(0)).toEqual(["", "Today"]);
    expect([-1, -2, -10, -13].map((d) => ebCapText(ebCap(d)))).toEqual(["Was due yesterday", "Was due 2 days ago", "Was due 10 days ago", "Was due 13 days ago"]);
    expect(ebCap(-10)).toEqual(["Was due ", "10 days ago"]);
    for (let d = -14; d <= 42; d++) expect(ebCapText(ebCap(d))).not.toMatch(/Reply due|overdue|late/i);
  });
  it("With you's empty panel keeps its own words (cuWhen): today, tomorrow, in N days, in N weeks", () => {
    expect([0, 1, 2, 13, 14, 18, 42, -1, -6].map(cuWhen)).toEqual(["today", "tomorrow", "in 2 days", "in 13 days", "in 2 weeks", "in 3 weeks", "in 6 weeks", "yesterday", "6 days ago"]);
  });
  it("the tooltip: Name, Agency / Stage d Mon · reply by Ddd d Mon", () => {
    expect(cuTip(R(qc("r", [[Q.QUERIED, -20]], 10)), NOW)).toEqual(["Agent r, Hale & Finch", "Queried 8 Nov · reply by Tue 8 Dec"]);
  });
  it("never says overdue or late, and never tap", () => {
    const src = readFileSync(new URL("./comingUp.ts", import.meta.url), "utf8") + readFileSync(new URL("../components/dashboard/cu1/ComingUp.tsx", import.meta.url), "utf8");
    const copy = (src.match(/"[^"\n]*"|`[^`]*`/g) ?? []).join(" ");
    for (const w of [/\boverdue\b/i, /\blate\b/i, /\btap\b/i]) expect(copy, String(w)).not.toMatch(w);
  });
});

describe("Coming up v1 — the slice", () => {
  it("the name column is max(168, 31% of the body); the track takes the rest; today sits 14 of 56 days in", () => {
    const a = cuScale(440), b = cuScale(700);
    expect([a.NW, a.TW]).toEqual([CU_NAME_MIN, 440 - CU_NAME_MIN]);
    expect([b.NW, b.TW]).toEqual([217, 483]);
    expect(b.tx).toBeCloseTo(483 * 14 / 56, 5);
    expect(b.c0).toBeCloseTo(b.tx + 8, 5);
  });
  it("the ruler: a tick each Monday; no label within 52px of the pill or 50 of another; the first in a month says the month", () => {
    const s = cuScale(700), r = cuRuler(s, NOW);
    expect(r.ticks.length).toBe(8);
    for (const l of r.labels) expect(Math.abs(l.x - s.tx), l.text).toBeGreaterThanOrEqual(52);
    r.labels.forEach((l, i) => { if (i) expect(l.x - r.labels[i - 1].x).toBeGreaterThanOrEqual(50); });
    expect(r.labels[0].month).toBe(true);
    expect(r.labels.every((l) => (l.month ? /^\d+ \w+$/.test(l.text) : /^\d+$/.test(l.text)))).toBe(true);
  });
});

describe("Expected back — the empty ruler (Phase 3)", () => {
  it("the whole body's width, a week back to six ahead; Today 7 of 49 days in; the pill clear of every label", () => {
    const s = cuEmptyScale(440), r = cuRuler(s, NOW);
    expect([s.NW, s.TW, s.D0]).toEqual([0, 440, -7]);
    expect(s.tx).toBeCloseTo(440 * 7 / 49, 5);
    expect(r.ticks.length).toBe(7);
    for (const l of r.labels) expect(Math.abs(l.x - s.tx), l.text).toBeGreaterThanOrEqual(52);
    expect(r.pill).toBeCloseTo(Math.max(24, s.tx), 5);
  });
});


describe("Expected back v2 — the agent's reply policy on the tooltip", () => {
  it("maps the one field (Agent.noResponseMeansNo), the query's own answer first; anything else is not recorded", () => {
    expect(ebPolicyOf({}, { noResponseMeansNo: true })).toBe("no");
    expect(ebPolicyOf({}, { noResponseMeansNo: false })).toBe("all");
    expect(ebPolicyOf({}, {})).toBe("un");
    expect(ebPolicyOf(undefined, undefined)).toBe("un");
    expect(ebPolicyOf({}, { noResponseMeansNo: "yes" })).toBe("un");
    expect(ebPolicyOf({ nrmnOverride: false }, { noResponseMeansNo: true })).toBe("all");
    expect(ebPolicyOf({ nrmnOverride: true }, {})).toBe("no");
  });
  it("the three lines, in the ref's words; only not-recorded has no sub-line", () => {
    expect(ebPolicyLine("no", 10, NOW)).toEqual({ title: "No reply means no", sub: "If nothing comes by Tue 8 Dec, treat it as a pass." });
    expect(ebPolicyLine("all", 10, NOW)).toEqual({ title: "Replies to everyone", sub: "If nothing comes, a nudge is worth sending." });
    expect(ebPolicyLine("un", 10, NOW)).toEqual({ title: "Reply policy not recorded", sub: "" });
    expect(EB_POLICY_ICON).toEqual({ no: "✕", all: "✓", un: "?" });
  });
  it("expectedBack reads each row's agent", () => {
    const rows = [qc("a", [[Q.QUERIED, -20]], 6), qc("b", [[Q.QUERIED, -20]], 8), qc("c", [[Q.QUERIED, -20]], 9)];
    (rows[0].query as { agentId?: string }).agentId = "ag-no";
    (rows[1].query as { agentId?: string }).agentId = "ag-all";
    (rows[2].query as { agentId?: string }).agentId = "ag-none";
    const agents = [{ id: "ag-no", noResponseMeansNo: true }, { id: "ag-all", noResponseMeansNo: false }, { id: "ag-none" }];
    expect(expectedBack(rows, NOW, NONE, agents).items.map((x) => [x.r.id, x.pol])).toEqual([["a", "no"], ["b", "all"], ["c", "un"]]);
    expect(expectedBack(rows, NOW, NONE).items.every((x) => x.pol === "un")).toBe(true);
  });
});
