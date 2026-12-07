/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 — the page's new words (lib/packagesV63).
 */
import { describe, expect, it } from "vitest";
import { askedOfSent, packagesHeaderLine, retiredLink, tileLine, CHART_SORTS, axisStep, chartBandLine, chartContents, chartOrder, ifAskedLine, segmentTip } from "./packagesV63";

describe("v63 header line", () => {
  it("says how many live packages there are and how many are out with queries", () => {
    expect(packagesHeaderLine(0, 0, "The Salt Road")).toBe("No packages yet for The Salt Road");
    expect(packagesHeaderLine(1, 0, "The Salt Road")).toBe("1 package for The Salt Road, not out with queries yet");
    expect(packagesHeaderLine(1, 1, "The Salt Road")).toBe("1 package for The Salt Road, out with queries");
    expect(packagesHeaderLine(4, 0, "The Salt Road")).toBe("4 packages for The Salt Road, none of them out with queries yet");
    expect(packagesHeaderLine(4, 2, "The Salt Road")).toBe("4 packages for The Salt Road, 2 of them out with queries");
  });
});

describe("v63 tile line and retired link", () => {
  const done = { queryLetterVersionId: "l", bookVersionId: "v" };
  it("not finished says what it needs (v62's words); finished and unsent says ready; sent is asked of sent", () => {
    expect(tileLine({ queryLetterVersionId: "", bookVersionId: "v" }, 0, 0)).toBe("Needs a query letter");
    expect(tileLine({ queryLetterVersionId: "l", bookVersionId: "" }, 0, 0)).toBe("Needs a manuscript version");
    expect(tileLine(done, 0, 0)).toBe("Ready, not sent yet");
    expect(tileLine(done, 5, 2)).toBe("2 of 5 asked for more");
    expect(askedOfSent(0, 3)).toBe("0 of 3 asked for more");
  });
  it("counts retired packages in words", () => {
    expect(retiredLink(1)).toBe("1 retired package");
    expect(retiredLink(3)).toBe("3 retired packages");
  });
});

describe("v63 chart — the three sorts (a fixture where they differ)", () => {
  /* A: most sent · B: most replied · C: most successful · D, E: never sent */
  const F: Record<string, { sent: number; replied: number; asked: number }> = {
    D: { sent: 0, replied: 0, asked: 0 },
    A: { sent: 10, replied: 3, asked: 2 },
    B: { sent: 6, replied: 6, asked: 2 },
    E: { sent: 0, replied: 0, asked: 0 },
    C: { sent: 4, replied: 3, asked: 3 },
    G: { sent: 4, replied: 2, asked: 2 },
  };
  const ids = Object.keys(F);
  const order = (k: "sent" | "replied" | "best") => chartOrder(ids, k, (id) => F[id]).join("");
  it("Most sent: by sent, ties in the original order, unsent last", () => expect(order("sent")).toBe("ABCGDE"));
  it("Most replied: by replied, ties to the one sent more", () => expect(order("replied")).toBe("BACGDE"));
  it("Most successful: asked ÷ sent (C 3/4, G 2/4, B 2/6, A 2/10)", () => expect(order("best")).toBe("CGBADE"));
  it("a tie on share goes to the one sent more", () => {
    const T = { P: { sent: 2, replied: 2, asked: 1 }, Q: { sent: 4, replied: 4, asked: 2 } } as Record<string, { sent: number; replied: number; asked: number }>;
    expect(chartOrder(["P", "Q"], "best", (id) => T[id])).toEqual(["Q", "P"]);
  });
  it("⚠️ unsent always last, in all three sorts", () => {
    for (const k of CHART_SORTS.map((s) => s.k)) expect(order(k).slice(-2)).toBe("DE");
  });
  it("the default sort is Most sent; the labels are the brief's", () => {
    expect(CHART_SORTS.map((s) => s.label)).toEqual(["Most sent", "Most replied", "Most successful"]);
    expect(CHART_SORTS[0].k).toBe("sent");
  });
});

describe("v63 chart — words", () => {
  it("the band", () => {
    expect(chartBandLine(0, 0)).toBe("No queries have gone out with a package yet");
    expect(chartBandLine(1, 0)).toBe("1 query sent with a package, 0 asked for more");
    expect(chartBandLine(14, 4)).toBe("14 queries sent with a package, 4 asked for more");
  });
  it("contents, if asked, the tip", () => {
    expect(chartContents("Letter A", "Draft 3")).toBe("Letter A · sample from Draft 3");
    expect(chartContents(null, "Draft 3")).toBe("No letter yet · sample from Draft 3");
    expect(ifAskedLine([])).toBeNull();
    expect(ifAskedLine(["Synopsis", "Bio"])).toBe("If asked: Synopsis, Bio");
    expect(segmentTip("Asked for a partial", 2, 6)).toBe("Asked for a partial: 2 of 6");
  });
  it("no percentages anywhere in the chart's words", () => {
    expect([chartBandLine(3, 1), chartContents("a", "b"), segmentTip("x", 1, 3)].join(" ")).not.toContain("%");
  });
  it("the axis step keeps labels 20px apart on a 240px plot", () => {
    expect(axisStep(1, 240)).toBe(1);
    expect(axisStep(10, 240)).toBe(1);
    expect(axisStep(12, 240)).toBe(1);
    expect(axisStep(13, 240)).toBe(2);
    expect(axisStep(40, 240)).toBe(5);
    expect(axisStep(200, 240)).toBe(20);
  });
});
