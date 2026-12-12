/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials overview v5 (12 Dec) — the ranked sidebar's order: Most sent and Response rate (`rankItems`, `ratePct`).
 * The counts themselves are selectRunning's tally (materialsOverviewV4.test.ts).
 */
import { describe, it, expect } from "vitest";
import { rankItems, ratePct, RANK_SHOWN, RATE_FLOOR, type RankItem } from "./materialsOverview";

const I = (name: string, n: number, more = 0, kind: RankItem["kind"] = "letter"): RankItem => ({ kind, id: `${kind}-${name}`, name, n, more });
const names = (xs: RankItem[]) => xs.map((x) => x.name);

describe("Most sent", () => {
  it("orders by how many queries each went out with, most first, across the six kinds", () => {
    const xs = [I("Hook-first", 14), I("Harold Fry", 20, 4, "comp"), I("Standard UK", 9, 0, "package"), I("Draft 2", 16, 1, "version")];
    expect(names(rankItems(xs, "sent"))).toEqual(["Harold Fry", "Draft 2", "Hook-first", "Standard UK"]);
  });
  it("ties: the name A to Z (the same count means the same queries)", () => {
    expect(names(rankItems([I("Zed", 5), I("alpha", 5), I("Mid", 5)], "sent"))).toEqual(["alpha", "Mid", "Zed"]);
  });
  it("an item sent with no queries is not ranked; nothing sent is no rows", () => {
    expect(names(rankItems([I("Sent", 1), I("Never", 0)], "sent"))).toEqual(["Sent"]);
    expect(rankItems([I("A", 0), I("B", 0)], "sent")).toEqual([]);
    expect(rankItems([], "sent")).toEqual([]);
  });
  it("at most six rows", () => {
    expect(RANK_SHOWN).toBe(6);
    expect(rankItems(Array.from({ length: 9 }, (_, i) => I(`L${i}`, 10 + i)), "sent")).toHaveLength(6);
  });
});

describe("Response rate", () => {
  it("the share asked for more, highest first; fewer than five queries are left out", () => {
    expect(RATE_FLOOR).toBe(5);
    const xs = [I("Four", 4, 4), I("Five", 5, 1), I("Half", 10, 5), I("Third", 6, 2)];
    expect(names(rankItems(xs, "rate"))).toEqual(["Half", "Third", "Five"]);
    expect(rankItems(xs, "rate").every((x) => x.n >= 5)).toBe(true);
  });
  it("compares the exact share, not the rounded one", () => {
    /* 3 of 14 is 21.4%, 1 of 5 is 20%: both round near each other; the exact order holds */
    expect(names(rankItems([I("OneOfFive", 5, 1), I("ThreeOf14", 14, 3)], "rate"))).toEqual(["ThreeOf14", "OneOfFive"]);
  });
  it("ties: more queries first, then the name A to Z", () => {
    const xs = [I("Small", 5, 1), I("Big", 20, 4), I("beta", 10, 2), I("alpha", 10, 2)];
    expect(names(rankItems(xs, "rate"))).toEqual(["Big", "alpha", "beta", "Small"]);
  });
  it("an item with queries but none asked for more is listed at 0%", () => {
    const r = rankItems([I("Quiet", 7, 0)], "rate");
    expect(names(r)).toEqual(["Quiet"]);
    expect(ratePct(r[0])).toBe(0);
  });
  it("nothing sent with five yet: no rows", () => {
    expect(rankItems([I("A", 4, 4), I("B", 0)], "rate")).toEqual([]);
  });
  it("the percentage is whole: 3 of 14 is 21%, 2 of 3 is 67%", () => {
    expect(ratePct({ n: 14, more: 3 })).toBe(21);
    expect(ratePct({ n: 3, more: 2 })).toBe(67);
    expect(ratePct({ n: 0, more: 0 })).toBe(0);
  });
});
