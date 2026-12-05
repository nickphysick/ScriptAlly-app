/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the pure helpers (lib/versionsV8). Run red against a stub before the code went in (P1).
 */
import { describe, expect, it } from "vitest";
import { QueryStatus, type Query } from "../types";
import type { AnalyticsRow } from "./analytics";
import {
  CHANGES_HINT, addChanges, changesHint, columnOrder, columnSub, pastedChanges, samplesSent, viewPos, type SampleRow,
} from "./versionsV8";

describe("pastedChanges", () => {
  it("splits on line breaks and strips leading bullets and numbers", () => {
    expect(pastedChanges("- Cut the prologue\n• Opened on chapter one\n3. Trimmed chapter two\n* Moved a scene\n2) Named the town"))
      .toEqual(["Cut the prologue", "Opened on chapter one", "Trimmed chapter two", "Moved a scene", "Named the town"]);
  });
  it("drops blank lines and trims, and handles Windows line ends", () => {
    expect(pastedChanges("\r\n  One  \r\n\r\n\tTwo\r\n")).toEqual(["One", "Two"]);
  });
  it("keeps a change that merely contains a number", () => {
    expect(pastedChanges("Moved the harbour scene to page 1\nStated the premise on page 3")).toEqual(["Moved the harbour scene to page 1", "Stated the premise on page 3"]);
  });
  it("cuts each change to 80 characters", () => {
    expect(pastedChanges("x".repeat(95))[0]).toHaveLength(80);
  });
});

describe("addChanges", () => {
  it("appends up to eight and no more", () => {
    const seven = ["1a", "2b", "3c", "4d", "5e", "6f", "7g"].map((s) => `Change ${s}`);
    expect(addChanges(seven, ["eighth", "ninth"])).toEqual([...seven, "eighth"]);
    expect(addChanges([...seven, "eighth"], ["ninth"])).toHaveLength(8);
  });
  it("ignores empty entries and trims", () => {
    expect(addChanges(["One"], ["  ", " Two "])).toEqual(["One", "Two"]);
  });
  it("never mutates its input", () => {
    const a = ["One"];
    addChanges(a, ["Two"]);
    expect(a).toEqual(["One"]);
  });
});

describe("changesHint", () => {
  it("reads the ref's two lines", () => {
    expect(changesHint(0)).toBe(CHANGES_HINT);
    expect(CHANGES_HINT).toBe("Press Enter after each change. You can paste a list too.");
    expect(changesHint(1)).toBe("1 change so far. Keep typing to add another.");
    expect(changesHint(3)).toBe("3 changes so far. Keep typing to add another.");
  });
});

describe("columnOrder", () => {
  it("orders live versions by number, Original first", () => {
    const vs = [{ id: "c", num: 4 }, { id: "a", num: 0 }, { id: "b", num: 2 }];
    expect(columnOrder(vs).map((v) => v.id)).toEqual(["a", "b", "c"]);
  });
});

describe("columnSub", () => {
  it("says what a version changed and from which", () => {
    expect(columnSub({ original: false, changes: ["a", "b"] }, "Original", "The Salt Road")).toBe("The same manuscript, 2 changes on from Original");
    expect(columnSub({ original: false, changes: ["a"] }, "Prologue cut", "The Salt Road")).toBe("The same manuscript, 1 change on from Prologue cut");
  });
  it("names the book for Original", () => {
    expect(columnSub({ original: true, changes: [] }, null, "The Salt Road")).toBe("The Salt Road as you first sent it");
  });
});

describe("viewPos", () => {
  it("names the columns in view", () => {
    expect(viewPos([1, 2, 3], 5)).toBe("1–3 of 5");
    expect(viewPos([4], 5)).toBe("4 of 5");
    expect(viewPos([], 5)).toBe("");
  });
});

/* ── samples ── */
const Q = (id: string, materialsWanted: Query["materialsWanted"], more: Partial<Query> = {}): Query =>
  ({ id, status: QueryStatus.QUERIED, materialsWanted, ...more }) as unknown as Query;
const R = (id: string, stageMs: AnalyticsRow["stageMs"] = {}, fullSentMs: number | null = null): AnalyticsRow =>
  ({ id, stageMs, fullSentMs }) as unknown as AnalyticsRow;
const ch3 = [{ material: "Query Letter" }, { material: "Sample Pages", type: "chapters", quantity: 3 }] as unknown as Query["materialsWanted"];
const p50 = [{ material: "Sample Pages", type: "pages", quantity: 50 }] as unknown as Query["materialsWanted"];
const pick = (rows: SampleRow[]) => rows.map((r) => [r.label, r.n]);

describe("samplesSent", () => {
  it("counts each query's opening sample by the app's formatter, most-sent first", () => {
    const qs = [Q("a", ch3), Q("b", p50), Q("c", ch3)];
    expect(pick(samplesSent(qs, new Map()))).toEqual([["First 3 chapters", 2], ["First 50 pages", 1]]);
  });
  it("counts a query that records no sample on a last \"No sample recorded\" line; Withdrawn is left out", () => {
    const qs = [Q("a", ch3), Q("b", []), Q("c", ch3, { status: QueryStatus.WITHDRAWN }), Q("d", undefined)];
    expect(pick(samplesSent(qs, new Map()))).toEqual([["First 3 chapters", 1], ["No sample recorded", 2]]);
  });
  it("keeps \"No sample recorded\" last even when it is the most, with no icon; opening lines plus it equal sent", () => {
    const qs = [Q("a", ch3), Q("b", []), Q("c", []), Q("d", [{ material: "Synopsis" }] as unknown as Query["materialsWanted"])];
    const out = samplesSent(qs, new Map());
    expect(pick(out)).toEqual([["First 3 chapters", 1], ["No sample recorded", 3]]);
    expect(out[out.length - 1].icon).toBeNull();
    expect(out.reduce((s, r) => s + r.n, 0)).toBe(qs.length);
  });
  it("has no \"No sample recorded\" line when every query records one", () => {
    expect(pick(samplesSent([Q("a", ch3), Q("b", p50)], new Map())).map((r) => r[0])).not.toContain("No sample recorded");
  });
  it("counts a partial sent after a request by what was asked, and the full manuscript", () => {
    const qs = [
      Q("a", ch3, { status: QueryStatus.PARTIAL_SENT, materialsRequestedType: "pages", materialsRequestedQuantity: "100" } as Partial<Query>),
      Q("b", ch3, { status: QueryStatus.FULL_SENT }),
    ];
    const rows = new Map([
      ["a", R("a", { [QueryStatus.PARTIAL_SENT]: 5 })],
      ["b", R("b", { [QueryStatus.FULL_SENT]: 9 }, 9)],
    ]);
    expect(pick(samplesSent(qs, rows))).toEqual([["First 3 chapters", 2], ["First 100 pages", 1], ["Full manuscript", 1]]);
  });
  it("gives each row the material icon it takes", () => {
    const qs = [Q("a", ch3), Q("b", p50, { status: QueryStatus.FULL_SENT })];
    const rows = new Map([["b", R("b", {}, 9)]]);
    expect(samplesSent(qs, rows).map((r) => r.icon)).toEqual(["chapters", "pages", "full"]);
  });
  it("reads nothing as None yet", () => {
    expect(samplesSent([], new Map())).toEqual([]);
  });
});
