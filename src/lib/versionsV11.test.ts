/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v11 — the pure parts: the tree order, "Most asked for more", batches by month and their words.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus, type Query } from "../types";
import type { AnalyticsRow } from "./analytics";
import type { V2Version } from "./bookVersions";
import {
  batchRange, batchesLine, batchesOf, changesFrom, displayNumbers, firstMonthDay, liveParent, monthColumns, mostAskedForMore,
  plainOrder, treeOrder, versionsLine,
} from "./versionsV11";

const ver = (id: string, num: number, parentId: string | null, archived = false): V2Version => ({
  id, num, name: id, parentId, changes: [], original: num === 0, archived, archivedDate: null, createdDate: "2026-05-12", wordCount: null,
  raw: {} as V2Version["raw"],
});

describe("the list's orders", () => {
  const o = ver("o", 0, null), a = ver("a", 1, "o"), b = ver("b", 2, "a"), c = ver("c", 3, "o"), d = ver("d", 4, "b");
  it("plain is number order, flat", () => {
    expect(plainOrder([c, a, o]).map((r) => r.v.id)).toEqual(["o", "a", "c"]);
  });
  it("the tree puts every version under its parent's subtree, one level deeper", () => {
    const rows = treeOrder([o, a, b, c, d], [o, a, b, c, d]);
    expect(rows.map((r) => `${r.v.id}${r.depth}`)).toEqual(["o0", "a1", "b2", "d3", "c1"]);
    expect(rows.map((r) => r.gut.join(","))).toEqual(["", "t", ",l", ",s,l", "l"]);
  });
  it("an archived parent hands its children to the nearest live ancestor", () => {
    const aa = ver("a", 1, "o", true);
    expect(liveParent(b, [o, aa, b])?.id).toBe("o");
    expect(treeOrder([o, b], [o, aa, b]).map((r) => `${r.v.id}${r.depth}`)).toEqual(["o0", "b1"]);
  });
  it("the indent stops at four levels", () => {
    const chain = [ver("v0", 0, null), ...[1, 2, 3, 4, 5, 6].map((n) => ver(`v${n}`, n, `v${n - 1}`))];
    const rows = treeOrder(chain, chain);
    expect(rows.map((r) => r.depth)).toEqual([0, 1, 2, 3, 4, 4, 4]);
    expect(Math.max(...rows.map((r) => r.gut.length))).toBe(4);
  });
  it("numbers: Original 1, the rest in number order", () => {
    expect([...displayNumbers([c, o, a]).entries()]).toEqual([["o", 1], ["a", 2], ["c", 3]]);
  });
});

describe("Most asked for more", () => {
  it("the highest count wins", () => {
    expect(mostAskedForMore([{ id: "a", more: 3, sent: 12 }, { id: "b", more: 1, sent: 2 }])).toBe("a");
  });
  it("a tie on count goes to the higher share", () => {
    expect(mostAskedForMore([{ id: "a", more: 3, sent: 12 }, { id: "b", more: 3, sent: 9 }])).toBe("b");
  });
  it("level on count and share, or nobody asked: nobody", () => {
    expect(mostAskedForMore([{ id: "a", more: 3, sent: 9 }, { id: "b", more: 3, sent: 9 }])).toBeNull();
    expect(mostAskedForMore([{ id: "a", more: 0, sent: 9 }, { id: "b", more: 0, sent: 3 }])).toBeNull();
  });
});

describe("batches by month", () => {
  const q = (id: string, day: string): Query => ({ id, dateSent: `${day}T10:00:00.000Z`, status: QueryStatus.QUERIED } as unknown as Query);
  const rows = new Map<string, AnalyticsRow>([["q3", { reachedRequest: true } as AnalyticsRow]]);
  it("days 1, 3, 8 and 20 make two batches of 3 and 1 (a gap of 6 days or less joins)", () => {
    const b = batchesOf([q("q1", "2026-07-01"), q("q2", "2026-07-03"), q("q3", "2026-07-08"), q("q4", "2026-07-20")], rows);
    expect(b.map((x) => [x.first, x.last, x.n, x.more])).toEqual([["2026-07-01", "2026-07-08", 3, 1], ["2026-07-20", "2026-07-20", 1, 0]]);
  });
  it("a 7-day gap starts a new batch", () => {
    expect(batchesOf([q("q1", "2026-07-01"), q("q2", "2026-07-08")], rows).map((x) => x.n)).toEqual([1, 1]);
  });
  it("words and ranges", () => {
    expect(batchRange("2026-05-13", "2026-05-13")).toBe("13 May");
    expect(batchRange("2026-07-06", "2026-07-10")).toBe("6–10 Jul");
    expect(batchRange("2026-05-28", "2026-06-02")).toBe("28 May – 2 Jun");
    expect(batchesLine(1, 1)).toBe("1 query in 1 batch");
    expect(batchesLine(14, 3)).toBe("14 queries in 3 batches");
    expect(batchesLine(0, 0)).toBe("Not sent yet");
    expect(versionsLine(1, "The Salt Road")).toBe("1 version of The Salt Road");
    expect(changesFrom(1, "Original")).toBe("1 change from Original");
  });
  it("months run from the first to the last, short names", () => {
    expect(monthColumns("2026-05-12", "2026-12-06").map((m) => m.label)).toEqual(["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
    expect(monthColumns("2025-12-01", "2026-01-31").map((m) => m.label)).toEqual(["Dec", "Jan"]);
    expect(firstMonthDay(["2026-07-03", "2026-05-12"], ["2026-06-01"], "2026-12-06")).toBe("2026-05-12");
  });
});
