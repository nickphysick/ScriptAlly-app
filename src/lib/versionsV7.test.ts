/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the pure helpers (lib/versionsV7). Each block was run red against a stub before the code went in.
 */
import { describe, expect, it } from "vitest";
import {
  CARD_MAX, CARD_MIN, TREE_GAP, askedLine, cardWidth, changesWord, connectorPath, axisFrom, keepInUse, markLanes, monthTicks,
  pathToRoot, timelinePct, treeLayout, treeMove, versionsTitle, type TreeNodeIn,
} from "./versionsV7";

/* the brief's fixture: Original → Prologue cut → Fast-paced opening → Dual timeline; Original → World-building first;
   Present tense (archived) from Original, with Its own child to prove the nearest-live rule */
const N = (id: string, num: number, parentId: string | null, archived = false): TreeNodeIn => ({ id, num, parentId, archived });
const FIVE: TreeNodeIn[] = [
  N("o", 0, null), N("pc", 1, "o"), N("fp", 2, "pc"), N("wb", 3, "o"), N("dt", 4, "fp"), N("pt", 5, "o", true),
];

describe("treeLayout", () => {
  it("puts Original top-left and continues a version's first child on its row", () => {
    const t = treeLayout(FIVE);
    expect(t.pos.get("o")).toEqual({ col: 0, row: 0 });
    expect(t.pos.get("pc")).toEqual({ col: 1, row: 0 });
    expect(t.pos.get("fp")).toEqual({ col: 2, row: 0 });
    expect(t.pos.get("dt")).toEqual({ col: 3, row: 0 });
  });
  it("starts each later child on a new row below", () => {
    const t = treeLayout(FIVE);
    expect(t.pos.get("wb")).toEqual({ col: 1, row: 1 });
    expect(t.rows).toBe(2);
    expect(t.cols).toBe(4);
  });
  it("leaves archived versions out and connects a live child to its nearest live ancestor", () => {
    const t = treeLayout([...FIVE, N("x", 6, "pt")]);
    expect(t.pos.has("pt")).toBe(false);
    expect(t.parent.get("x")).toBe("o");
    /* Original's children by number: pc (1), wb (3), x (6) */
    expect(t.kids.get("o")).toEqual(["pc", "wb", "x"]);
    expect(t.pos.get("x")).toEqual({ col: 1, row: 2 });
  });
  it("orders children by number, not by save order", () => {
    const t = treeLayout([N("o", 0, null), N("b", 2, "o"), N("a", 1, "o")]);
    expect(t.pos.get("a")).toEqual({ col: 1, row: 0 });
    expect(t.pos.get("b")).toEqual({ col: 1, row: 1 });
  });
  it("puts a parent on its first child's row when that child's subtree is deep", () => {
    const t = treeLayout([N("o", 0, null), N("a", 1, "o"), N("a1", 2, "a"), N("a2", 3, "a"), N("b", 4, "o")]);
    expect(t.pos.get("a2")).toEqual({ col: 2, row: 1 });
    expect(t.pos.get("b")).toEqual({ col: 1, row: 2 });
    expect(t.pos.get("o")?.row).toBe(0);
  });
  it("survives a parent cycle without looping", () => {
    const t = treeLayout([N("a", 1, "b"), N("b", 2, "a")]);
    expect(t.pos.size).toBe(2);
  });
  it("is empty with no versions", () => {
    const t = treeLayout([]);
    expect(t.pos.size).toBe(0);
    expect(t.cols).toBe(0);
    expect(t.rows).toBe(0);
  });
});

describe("pathToRoot", () => {
  it("runs from the open version back to Original through live versions only", () => {
    const t = treeLayout([...FIVE, N("x", 6, "pt")]);
    expect([...pathToRoot(t, "dt")]).toEqual(["dt", "fp", "pc", "o"]);
    expect([...pathToRoot(t, "x")]).toEqual(["x", "o"]);
    expect(pathToRoot(t, "nope").size).toBe(0);
  });
});

describe("treeMove", () => {
  const t = treeLayout(FIVE);
  it("Left is the parent, Right the first child", () => {
    expect(treeMove(t, "fp", "ArrowLeft")).toBe("pc");
    expect(treeMove(t, "o", "ArrowLeft")).toBeNull();
    expect(treeMove(t, "o", "ArrowRight")).toBe("pc");
    expect(treeMove(t, "dt", "ArrowRight")).toBeNull();
  });
  it("Up and Down go to the nearest card in the row above or below", () => {
    expect(treeMove(t, "pc", "ArrowDown")).toBe("wb");
    expect(treeMove(t, "dt", "ArrowDown")).toBe("wb");
    expect(treeMove(t, "wb", "ArrowUp")).toBe("pc");
    expect(treeMove(t, "pc", "ArrowUp")).toBeNull();
    expect(treeMove(t, "wb", "ArrowDown")).toBeNull();
  });
});

describe("cardWidth", () => {
  it("is at most 276 and shares the width between columns", () => {
    expect(cardWidth(2000, 4)).toEqual({ width: CARD_MAX, scroll: false });
    expect(cardWidth(1100, 4)).toEqual({ width: Math.floor((1100 - 3 * TREE_GAP) / 4), scroll: false });
  });
  it("never goes under 216: the tree scrolls instead", () => {
    expect(cardWidth(900, 4)).toEqual({ width: CARD_MIN, scroll: true });
  });
  it("a single column takes the maximum", () => {
    expect(cardWidth(1200, 1).width).toBe(CARD_MAX);
  });
});

describe("connectorPath", () => {
  it("is a straight line on the same row", () => {
    expect(connectorPath(100, 50, 172, 50)).toBe("M100 50H172");
  });
  it("runs 22 across, turns a 14px corner, goes down, turns again and runs across", () => {
    expect(connectorPath(100, 50, 172, 350)).toBe("M100 50H108Q122 50 122 64V336Q122 350 136 350H172");
  });
  it("goes up the same way", () => {
    expect(connectorPath(100, 350, 172, 50)).toBe("M100 350H108Q122 350 122 336V64Q122 50 136 50H172");
  });
});

describe("words", () => {
  it("titles the page by live versions", () => {
    expect(versionsTitle(0)).toBe("No versions yet");
    expect(versionsTitle(1)).toBe("1 version");
    expect(versionsTitle(5)).toBe("5 versions");
  });
  it("counts changes", () => {
    expect(changesWord(0)).toBe("0 changes");
    expect(changesWord(1)).toBe("1 change");
    expect(changesWord(2)).toBe("2 changes");
  });
  it("says how many asked for more, or that it has not gone out", () => {
    expect(askedLine(3, 12)).toBe("3 of 12 asked for more");
    expect(askedLine(0, 0)).toBe("Not sent yet");
  });
});

describe("keepInUse", () => {
  it("puts the in-use version back when the new one is not to be used", () => {
    const f = { bookVersions: [], inUseBookVersionId: "new", bookVersionSeq: 3 };
    expect(keepInUse(f, false, "old")).toEqual({ ...f, inUseBookVersionId: "old" });
    expect(keepInUse(f, true, "old")).toBe(f);
    expect(keepInUse(f, false, null)).toBe(f);
  });
});

describe("the timeline", () => {
  it("places a day between the start and today", () => {
    expect(timelinePct("2026-05-01", "2026-05-01", "2026-06-01")).toBe(0);
    expect(timelinePct("2026-06-01", "2026-05-01", "2026-06-01")).toBe(100);
    expect(timelinePct("2026-01-01", "2026-05-01", "2026-06-01")).toBe(0);
  });
  it("starts the axis on the first of the month the first version was saved", () => {
    const m = monthTicks("2026-05-12", "2026-12-02");
    expect(m.start).toBe("2026-05-01");
    expect(m.ticks.map((x) => x.label)).toEqual(["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
    expect(m.ticks[0].pct).toBe(0);
  });
  it("starts the axis at whichever is earlier, the first query sent or the first version saved (ruling 10)", () => {
    expect(axisFrom("2026-05-12", ["2026-06-02", null, "2026-03-01", "2026-04-20"])).toBe("2026-03-01");
    expect(axisFrom("2026-05-12", ["2026-06-02", null])).toBe("2026-05-12");
    expect(axisFrom("2026-05-12", [])).toBe("2026-05-12");
    expect(monthTicks(axisFrom("2026-05-12", ["2026-03-01"]), "2026-12-02").ticks[0].label).toBe("Mar");
  });
  it("stacks marks that sit close into up to three lanes", () => {
    expect(markLanes([10, 10.5, 11, 11.2, 30])).toEqual([0, 1, 2, 0, 0]);
  });
});
