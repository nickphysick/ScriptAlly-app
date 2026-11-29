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
  CU_AHEAD, CU_BACK, CU_MAX, CU_NAME_MIN, comingUp, cuEligible, cuKind, cuRuler, cuScale, cuTip, cuWhen, CU_VERB,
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

describe("Coming up v1 — which queries", () => {
  it("open with a date from 14 days ago to 42 ahead; never offers, no date, gone quiet, or outside the window", () => {
    const ok = (row: QcRow) => cuEligible(R(row), QUIET);
    expect(ok(qc("reply", [[Q.QUERIED, -20]], 10))).toBe(true);
    expect(ok(qc("edge-back", [[Q.QUERIED, -60]], -CU_BACK))).toBe(true);
    expect(ok(qc("edge-ahead", [[Q.QUERIED, -6]], CU_AHEAD))).toBe(true);
    expect(ok(qc("too-old", [[Q.QUERIED, -60]], -CU_BACK - 1))).toBe(false);
    expect(ok(qc("too-far", [[Q.QUERIED, -6]], CU_AHEAD + 1))).toBe(false);
    expect(ok(qc("nodate", [[Q.QUERIED, -20]], null))).toBe(false);
    expect(ok(qc("offer", [[Q.QUERIED, -60], [Q.OFFER, -3]], 5))).toBe(false);
    /* gone quiet (waiting, more than the setting's days past the date) stays with Next up */
    expect(cuEligible(R(qc("quiet", [[Q.QUERIED, -60]], -10)), 7)).toBe(false);
    expect(cuEligible(R(qc("quiet", [[Q.QUERIED, -60]], -10)), 42)).toBe(true);
    /* with you: only a requested partial or full, by its send-by date */
    expect(ok(qc("partial", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy"))).toBe(true);
    expect(ok(qc("full", [[Q.QUERIED, -40], [Q.FULL_REQUESTED, -5]], 16, "sendBy"))).toBe(true);
  });
  it("soonest first (past dates lead), five at most, through Birds-eye's own rows", () => {
    const rows = [
      qc("c", [[Q.QUERIED, -24]], 32), qc("a", [[Q.QUERIED, -63]], -7), qc("b", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy"),
      qc("d", [[Q.QUERIED, -32], [Q.PARTIAL_REQUESTED, -4]], 10, "sendBy"), qc("e", [[Q.QUERIED, -30], [Q.PARTIAL_REQUESTED, -8], [Q.PARTIAL_SENT, -4]], 38),
      qc("f", [[Q.QUERIED, -56], [Q.FULL_REQUESTED, -5]], 16, "sendBy"), qc("g", [[Q.QUERIED, -10]], null),
    ];
    const got = comingUp(rows, NOW, QUIET);
    expect(got.length).toBe(CU_MAX);
    expect(got.map((x) => x.r.id)).toEqual(["a", "b", "d", "f", "c"]);
    expect(got.map((x) => x.d)).toEqual([-7, 3, 10, 16, 32]);
  });
});

describe("Coming up v1 — the words", () => {
  it("the timing: today, tomorrow, in N days to 13, then weeks; past: was due N days ago", () => {
    expect([0, 1, 2, 13, 14, 16, 18, 32, 42].map(cuWhen)).toEqual(["today", "tomorrow", "in 2 days", "in 13 days", "in 2 weeks", "in 2 weeks", "in 3 weeks", "in 5 weeks", "in 6 weeks"]);
    expect([-1, -7, -14].map(cuWhen)).toEqual(["was due 1 day ago", "was due 7 days ago", "was due 2 weeks ago"]);
  });
  it("the first part: Send partial / Send full with you; Reply due or Nudge waiting", () => {
    expect(CU_VERB[cuKind(R(qc("p", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy")))]).toBe("Send partial");
    expect(CU_VERB[cuKind(R(qc("f", [[Q.QUERIED, -40], [Q.FULL_REQUESTED, -5]], 16, "sendBy")))]).toBe("Send full");
    expect(CU_VERB[cuKind(R(qc("r", [[Q.QUERIED, -20]], 10)))]).toBe("Reply due");
    expect(CU_VERB[cuKind(R(qc("n", [[Q.QUERIED, -63]], -7)))]).toBe("Nudge");
  });
  it("the tooltip: Name, Agency / Stage d Mon · reply by / send by / reply was due Ddd d Mon", () => {
    expect(cuTip(R(qc("r", [[Q.QUERIED, -20]], 10)), NOW)).toEqual(["Agent r, Hale & Finch", "Queried 8 Nov · reply by Tue 8 Dec"]);
    expect(cuTip(R(qc("n", [[Q.QUERIED, -63]], -7)), NOW)[1]).toBe("Queried 26 Sep · reply was due Sat 21 Nov");
    expect(cuTip(R(qc("p", [[Q.QUERIED, -40], [Q.PARTIAL_REQUESTED, -11]], 3, "sendBy")), NOW)[1]).toBe("Partial requested 17 Nov · send by Tue 1 Dec");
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
