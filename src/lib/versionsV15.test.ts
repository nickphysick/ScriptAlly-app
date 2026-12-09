/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v15 — "What agents have seen" and the timeline's axis (lib/versionsV15). Carries the cases of v8's retired
 * `samplesSent` tests that still apply (Withdrawn left out, partials and the full sent after a request).
 */
import { describe, expect, it } from "vitest";
import { QueryStatus, type Query } from "../types";
import type { AnalyticsRow } from "./analytics";
import { WORDS_PER_CHAPTER, WORDS_PER_PAGE, axisOf, lenWords, lengthOf, nothingSeenLine, seenOf, seenSentence, sentToLine, stackTip } from "./versionsV15";

const Q = (id: string, materialsWanted: Query["materialsWanted"], more: Partial<Query> = {}): Query =>
  ({ id, status: QueryStatus.QUERIED, materialsWanted, ...more }) as unknown as Query;
const R = (id: string, stageMs: AnalyticsRow["stageMs"] = {}, fullSentMs: number | null = null): AnalyticsRow =>
  ({ id, stageMs, fullSentMs }) as unknown as AnalyticsRow;
const M = (type: string, quantity: number | string, extra: object = {}) => [{ material: "Sample Pages", type, quantity, ...extra }] as unknown as Query["materialsWanted"];
const p5 = M("pages", 5), p10 = M("pages", 10), ch3 = M("chapters", 3), w10k = M("words", 10000);

describe("lengths", () => {
  it("words as recorded, pages × 250, chapters × 3,200; 'about' only for estimates", () => {
    expect(WORDS_PER_PAGE).toBe(250);
    expect(WORDS_PER_CHAPTER).toBe(3200);
    expect(lengthOf("pages", 5)).toEqual({ words: 1250, est: true });
    expect(lengthOf("chapters", "3")).toEqual({ words: 9600, est: true });
    expect(lengthOf("words", 10000)).toEqual({ words: 10000, est: false });
    expect(lengthOf("other", "a scene")).toBeNull();
    expect(lengthOf("pages", 0)).toBeNull();
    expect(lenWords({ words: 1250, est: true })).toBe("about 1,250 words");
    expect(lenWords({ words: 10000, est: false })).toBe("10,000 words");
  });
});

describe("seenOf", () => {
  it("one row per sample, shortest first, counted queries only; the sentence's figure is the longest partial", () => {
    const qs = [Q("a", ch3), Q("b", p5), Q("c", p10), Q("d", p5), Q("e", ch3, { status: QueryStatus.WITHDRAWN })];
    const s = seenOf(qs, new Map(), 89100);
    expect(s.rows.map((r) => [r.label, r.n, r.len?.words])).toEqual([["First 5 pages", 2, 1250], ["First 10 pages", 1, 2500], ["First 3 chapters", 1, 9600]]);
    expect(s.maxP?.words).toBe(9600);
    expect(seenSentence(s, 89100)).toEqual({ bold: "About the first 9,600 words", rest: " of 89,100 have been seen by at least one agent" });
    expect(s.segs.map((g) => [g.to, g.k])).toEqual([[1250, 4], [2500, 2], [9600, 1]]);
  });
  it("a partial sent on request extends the reach only with its recorded amount; the full sent is the whole book", () => {
    const qs = [
      Q("a", p5, { materialsRequestedType: "pages", materialsRequestedQuantity: "100" } as Partial<Query>),
      Q("b", p5, { materialsRequestedType: "other", materialsRequestedQuantity: "a scene" } as Partial<Query>),
      Q("c", ch3),
    ];
    const rows = new Map([["a", R("a", { [QueryStatus.PARTIAL_SENT]: 5 })], ["b", R("b", { [QueryStatus.PARTIAL_SENT]: 6 })], ["c", R("c", {}, 9)]]);
    const s = seenOf(qs, rows, 89100);
    expect(s.rows.map((r) => [r.label, r.n, r.len?.words ?? null, r.full])).toEqual([
      ["First 5 pages", 2, 1250, false], ["First 3 chapters", 1, 9600, false], ["First 100 pages", 1, 25000, false], ["Partial", 1, null, false], ["Full manuscript", 1, 89100, true],
    ]);
    expect(s.fullN).toBe(1);
    expect(seenSentence(s, 89100)?.rest).toBe(" of 89,100 have been seen by at least one agent. 1 agent has the full manuscript");
  });
  it("words are said plainly; only the full gone out reads 'All … words have been seen'", () => {
    expect(seenSentence(seenOf([Q("a", w10k)], new Map(), 80000), 80000)?.bold).toBe("The first 10,000 words");
    const full = seenOf([Q("a", [])], new Map([["a", R("a", {}, 3)]]), 80000);
    expect(seenSentence(full, 80000)).toEqual({ bold: "All 80,000 words", rest: " have been seen" });
  });
  it("a sample with no usable amount keeps its row, with no bar, and stays out of the sentence and the top bar", () => {
    const s = seenOf([Q("a", ["First 50 pages"] as Query["materialsWanted"]), Q("b", M("pages", 20, { from: 30, fromUnit: "page" }))], new Map(), 80000);
    expect(s.rows).toHaveLength(2);
    expect(s.rows.every((r) => r.len === null)).toBe(true);
    expect(s.maxP).toBeNull();
    expect(s.segs).toEqual([]);
    expect(seenSentence(s, 80000)).toBeNull();
  });
  it("nothing sent: no rows, and the empty line names the version", () => {
    expect(seenOf([], new Map(), 1000).rows).toEqual([]);
    expect(nothingSeenLine("Prologue cut")).toBe("Nothing sent yet. Once Prologue cut goes out with a query, this shows how much of it agents have seen.");
    expect(sentToLine(1)).toBe("sent to 1 agent");
    expect(sentToLine(3)).toBe("sent to 3 agents");
  });
});

describe("the timeline's axis", () => {
  it("runs from the first month to the end of this one; early in the month Today takes the last label", () => {
    const a = axisOf("2026-05-12", "2026-12-02");
    expect(a.months.map((m) => m.label)).toEqual(["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]);
    expect(a.today.label).toBe("Today, 2 Dec");
    expect(a.x("2026-05-01")).toBe(0);
    expect(a.x("2027-01-01")).toBe(100);
    const b = axisOf("2026-05-12", "2026-12-20");
    expect(b.months.map((m) => m.label).at(-1)).toBe("Dec");
    expect(b.today.label).toBe("Today");
    expect(stackTip(10, "28 May – 2 Jun")).toBe("10 sent 28 May – 2 Jun");
  });
});
