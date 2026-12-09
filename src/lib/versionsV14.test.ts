/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v14 — the page's words, the verdict chip, Version performance's order and Batch tracking's columns.
 */
import { describe, it, expect } from "vitest";
import {
  V14, batchColumns, batchTrackingLine, changesFromLine, metaLine, ofAsked, panelHead, panelLine, perfLine, perfOrder,
  perfVersionLine, repliedLine, rowBatchesLine, seeResultsLine, unrecordedLine, verdictOf14,
} from "./versionsV14";

describe("Versions v14 words", () => {
  it("are the brief's, singular and plural", () => {
    expect(V14.sub).toBe("Keep every version of your manuscript, see which went where and how each one did");
    expect(unrecordedLine(1)).toBe("1 query has no version recorded");
    expect(unrecordedLine(4)).toBe("4 queries have no version recorded");
    expect(changesFromLine(1, "Original")).toBe("1 change from Original");
    expect(changesFromLine(3, "Original")).toBe("3 changes from Original");
    expect(ofAsked(2, 5)).toBe("2 of 5 asked for more");
    expect(repliedLine(3, 2)).toBe("3 replied, 2 still to reply");
    expect(perfVersionLine(1, 0, null)).toBe("Version 1 · where you started");
    expect(perfVersionLine(3, 2, "Original")).toBe("Version 3 · 2 changes from Original");
    expect(perfLine(12, 4)).toBe("12 queries sent with a version, 4 asked for more");
    expect(batchTrackingLine(5, 2)).toBe("5 batches sent, 2 still have replies to come");
    expect(batchTrackingLine(5, 1)).toBe("5 batches sent, 1 still has replies to come");
    expect(batchTrackingLine(5, 0)).toBe("5 batches sent, all replied to");
    expect(rowBatchesLine(6, 2)).toBe("6 queries in 2 batches");
    expect(panelHead(3, "3–9 Oct", "Dual timeline")).toBe("3 queries sent 3–9 Oct with Dual timeline");
    expect(panelLine(2, 1, 1)).toBe("2 replied · 1 asked for more · 1 still to reply");
    expect(seeResultsLine("Dual timeline")).toBe("See all of Dual timeline’s results");
    expect(metaLine(2, "82,000", "3 Mar")).toContain("Version 2 · 82,000 words · saved 3 Mar");
  });
});

describe("the verdict chip", () => {
  it("none when nothing is sent; too early under four replies; working at a half; some interest; not landing", () => {
    expect(verdictOf14({ sent: 0, replied: 0, more: 0 })).toBeNull();
    expect(verdictOf14({ sent: 9, replied: 3, more: 3 })?.label).toBe("Too early to say");
    expect(verdictOf14({ sent: 9, replied: 4, more: 2 })?.label).toBe("This is working");
    expect(verdictOf14({ sent: 9, replied: 5, more: 2 })?.label).toBe("Some interest");
    expect(verdictOf14({ sent: 9, replied: 5, more: 0 })?.label).toBe("Not landing yet");
  });
});

describe("Version performance's order", () => {
  const rows = [
    { n: 1, sent: 4, replied: 2, more: 1 },
    { n: 2, sent: 4, replied: 3, more: 2 },
    { n: 3, sent: 0, replied: 0, more: 0 },
    { n: 4, sent: 6, replied: 1, more: 1 },
  ];
  const ns = (k: "sent" | "replied" | "more") => perfOrder(rows, k, (x) => x).map((x) => x.n);
  it("largest first, ties by more sent then the lower number; asked for more by share with unsent last", () => {
    expect(ns("sent")).toEqual([4, 1, 2, 3]);
    expect(ns("replied")).toEqual([2, 1, 4, 3]);
    expect(ns("more")).toEqual([2, 1, 4, 3]);
  });
});

describe("Batch tracking's columns", () => {
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((label, i) => ({ key: 100 + i, label }));
  it("quiet months are narrow and a run of them merges; this month is never quiet", () => {
    const cols = batchColumns(months, new Set([100, 104]), 106);
    expect(cols.map((c) => [c.label, c.quiet, c.now])).toEqual([
      ["Jun", false, false], ["Jul–Sep", true, false], ["Oct", false, false], ["Nov", true, false], ["Dec", false, true],
    ]);
    expect(cols[1].to).toBe(103);
  });
});
