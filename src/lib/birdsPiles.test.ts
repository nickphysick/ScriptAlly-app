/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4.1 — one set of piles: over the 32-query campaign of every pile (tests/e2e/qldFixture.mjs),
 * stamped as the desktop page stamps it, plus a query with no dated history, Birds-eye's groups hold the panel's counts.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus as Q } from "../types";
import { birdsPiles, keepPileFolds } from "./birdsPiles";
import { bwGroups, type BwRow } from "./birdsWorld";
import { LIST172, group172 } from "./smart172";
import { stampRows } from "./queryState";
import type { QcRow } from "./qcSummary";

const DAY = 86_400_000, NOW = new Date(2026, 11, 1, 12).getTime();
/* [status, days in stage, due] */
const DATA: [Q, number, number | null][] = [
  [Q.OFFER, -3, 11], [Q.FULL_REQUESTED, -20, -6], [Q.PARTIAL_REQUESTED, -5, null], [Q.QUERIED, -12, null], [Q.QUERIED, -70, -15],
  [Q.QUERIED, -110, -40], [Q.QUERIED, -100, null], [Q.QUERIED, -50, -1], [Q.QUERIED, -60, -13], [Q.QUERIED, -6, 50], [Q.REJECTED, -5, null], [Q.WITHDRAWN, -9, null],
  [Q.QUERIED, NaN, null],
];
const qc = stampRows(DATA.map(([status, d, due], i) => ({ id: `q${i}`, status, expectedMs: due == null ? null : NOW + due * DAY, stageStartMs: Number.isNaN(d) ? null : NOW + d * DAY, sentMs: null, query: {}, history: { spans: [], dated: false } }) as never), [], { quietWeeks: 4, nowMs: NOW, reminders: false }) as unknown as QcRow[];
const bw: BwRow[] = DATA.map(([status, d, due], i) => { const closed = [Q.REJECTED, Q.WITHDRAWN].includes(status), you = [Q.OFFER, Q.FULL_REQUESTED, Q.PARTIAL_REQUESTED].includes(status);
  return { id: `q${i}`, name: `A${i}`, agency: "", status, you, sendBy: you, closed, outcome: closed ? "Passed" : "", ev: Number.isNaN(d) ? [] : [{ d, status }], due: closed ? null : due, fromMs: null, toMs: null, pasts: "", dueMs: null }; });
const rowOf = (id: string) => qc.find((r) => r.id === id) ?? null;
const tops = birdsPiles(bw, rowOf, NOW, 28), piles = tops.flatMap((t) => t.piles);

describe("Birds-eye's piles are the panel's", () => {
  it("every pile holds exactly the List's rows, in the List's order, and every query is in one", () => {
    const list = group172(qc, NOW);
    expect(piles.map((p) => [p.k, p.label, p.rows.map((r) => r.id).sort()])).toEqual(list.map((g) => [g.key, g.label, g.rows.map((r) => r.id).sort()]));
    expect(piles.map((p) => p.k)).toEqual([...LIST172]);
    expect(piles.flatMap((p) => p.rows)).toHaveLength(DATA.length);
  });
  it("three headings: Needs action over its five, No action needed, Closed; each counts its piles", () => {
    expect(tops.map((t) => [t.label, t.n, t.piles.length])).toEqual([["Needs action", 8, 5], ["No action needed", 3, 1], ["Closed", 2, 1]]);
  });
  it("what it corrects: the phone's groups count Needs action from day one past the date and leave out the undated", () => {
    const g = bwGroups(bw, "all", 28);
    expect(g.find((x) => x.t === "Needs action")!.rows).toHaveLength(7);
    expect(g.find((x) => x.t === "Needs action")!.rows.map((r) => r.id)).toContain("q7");
    expect(g.flatMap((x) => x.rows).map((r) => r.id)).not.toContain("q12");
  });
  it("one pile alone is its heading alone; retired fold names are dropped", () => {
    expect(birdsPiles(bw.filter((r) => ["q4"].includes(r.id)), rowOf, NOW, 28).map((t) => [t.k, t.piles.map((p) => p.k)])).toEqual([["act", ["nudge"]]]);
    /* v1.4.2: a pile never folds on its own and Closed opens folded every visit, so only the two headings are kept */
    expect(keepPileFolds(["act", "Needs action", "closed", "No reply date yet", "window", "nudge", "offer"])).toEqual(["act", "window"]);
  });
});
