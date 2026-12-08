/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 — the page's new words (lib/packagesV63).
 */
import { describe, expect, it } from "vitest";
import * as V63 from "./packagesV63";
import { askedOfSent, packagesHeaderLine, tileLine, chartBandLine, chartOrder, segmentTip } from "./packagesV63";

describe("v63 header line", () => {
  it("says how many live packages there are and how many are out with queries", () => {
    expect(packagesHeaderLine(0, 0, "The Salt Road")).toBe("No packages yet for The Salt Road");
    expect(packagesHeaderLine(1, 0, "The Salt Road")).toBe("1 package for The Salt Road, not out with queries yet");
    expect(packagesHeaderLine(1, 1, "The Salt Road")).toBe("1 package for The Salt Road, out with queries");
    expect(packagesHeaderLine(4, 0, "The Salt Road")).toBe("4 packages for The Salt Road, none of them out with queries yet");
    expect(packagesHeaderLine(4, 2, "The Salt Road")).toBe("4 packages for The Salt Road, 2 of them out with queries");
  });
});

describe("v63 tile line", () => {
  const done = { queryLetterVersionId: "l", bookVersionId: "v" };
  it("not finished says what it needs (v62's words); finished and unsent says ready; sent is asked of sent", () => {
    expect(tileLine({ queryLetterVersionId: "", bookVersionId: "v" }, 0, 0)).toBe("Needs a query letter");
    expect(tileLine({ queryLetterVersionId: "l", bookVersionId: "" }, 0, 0)).toBe("Needs a manuscript version");
    expect(tileLine(done, 0, 0)).toBe("Ready, not sent yet");
    expect(tileLine(done, 5, 2)).toBe("2 of 5 asked for more");
    expect(askedOfSent(0, 3)).toBe("0 of 3 asked for more");
  });
  it("counts retired packages in words", () => {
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
    for (const k of ["sent", "replied", "best"] as const) expect(order(k).slice(-2)).toBe("DE");
  });
  /* v67: the three sorts are Package performance's three headings (Sent, Replied, Asked for more: lib/packagesV67
     PERF_COLUMNS); the "Most sent / Most replied / Most successful" labels went with the chart's Sort by */
});

describe("v63 chart — words", () => {
  it("the band", () => {
    expect(chartBandLine(0, 0)).toBe("No queries have gone out with a package yet");
    expect(chartBandLine(1, 0)).toBe("1 query sent with a package, 0 asked for more");
    expect(chartBandLine(14, 4)).toBe("14 queries sent with a package, 4 asked for more");
  });
  it("the tip", () => {
    expect(segmentTip("Asked for a partial", 2, 6)).toBe("Asked for a partial: 2 of 6");
  });
  it("no percentages anywhere in the band's or the tip's words", () => {
    expect([chartBandLine(3, 1), segmentTip("x", 1, 3)].join(" ")).not.toContain("%");
  });
  it("v67: the chart-only words and the axis step are gone with the chart", () => {
    for (const gone of ["CHART_HEADING", "CHART_SORTS", "axisStep", "chartContents", "ifAskedLine"]) expect(V63, gone).not.toHaveProperty(gone);
  });
});
