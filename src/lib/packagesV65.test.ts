/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec) — the page's words and its small pure rules (lib/packagesV65).
 */
import { describe, it, expect } from "vitest";
import * as W from "./packagesV65";

describe("packagesV65 — the words", () => {
  it("the header card's words are the brief's", () => {
    expect([W.CARD_HEADING, W.CARD_LINE, W.HOW_BUTTON, W.NEW_BUTTON]).toEqual([
      "Bundle your materials into a package",
      "Then attach them to queries and see which combinations get results",
      "How it works",
      "+ New package",
    ]);
    expect(W.PAGE_H1).toBe("Submission packages");
  });
  it("the live and retired links count", () => {
    expect([W.liveLink(1), W.liveLink(4), W.retiredLink(0), W.retiredLink(2)]).toEqual(["1 live", "4 live", "0 retired", "2 retired"]);
  });
  it("the group headings and their tips", () => {
    expect([W.GOES_HEADING, W.ASKS_HEADING]).toEqual(["Goes with every query", "If the agent asks"]);
    expect(W.GOES_TIP).toBe("Every query you log with this package is recorded as going out with this sample and this letter.");
    expect(W.ASKS_TIP).toBe("These don’t go out with the query. They’re what you’ll send from this package if an agent asks to see them.");
  });
  it("replied and still to reply; the copied-from line", () => {
    expect(W.repliedLine(2, 1)).toBe("2 replied, 1 still to reply");
    expect(W.copiedLine("Standard UK", 1, 3, ["Added the synopsis", "Took out the sample"]))
      .toBe("Copied from Standard UK, where 1 of 3 asked for more. Changed: added the synopsis; took out the sample.");
    expect(W.copiedLine("Standard UK", 0, 0, [])).toBe("Copied from Standard UK. Nothing changed yet.");
  });
  it("the landing page: hero on two lines, three sections in order, one band per mode", () => {
    expect([W.HERO_LINE_1, W.HERO_LINE_2]).toEqual(["Find which", "package lands."]);
    expect(W.SECTIONS.map((s) => [s.heading, s.flip])).toEqual([["Bundle it.", false], ["Attach it.", true], ["See what gets results.", false]]);
    expect(W.endBand("day-one")).toEqual({ heading: "Sending something already? Save it as your first package.", button: "+ Create your first package" });
    expect(W.endBand("how")).toEqual({ heading: "Trying a different combination? Save it as a new package.", button: "+ New package" });
    expect(W.heroButtons("day-one")).toEqual({ primary: "+ Create your first package", how: true });
    expect(W.heroButtons("how")).toEqual({ primary: "+ New package", how: false });
    expect(W.BACK_BUTTON).toBe("Back to your packages");
  });
  it("no word says tap, and no figure is a percentage", () => {
    const all = Object.values(W).flatMap((v) => (typeof v === "string" ? [v] : typeof v === "object" ? [JSON.stringify(v)] : []));
    all.push(W.endBand("how").heading, W.endBand("day-one").heading);
    for (const s of all) {
      expect(s, s).not.toMatch(/\btap/i);
      expect(s, s).not.toMatch(/\d\s*%/);
    }
  });
});

describe("packagesV65 — the rules", () => {
  it("ghost tiles fill a live list to three slots; the New package ghost is always there", () => {
    expect([0, 1, 2, 3, 7].map(W.ghostCount)).toEqual([
      { button: true, inert: 2 }, { button: true, inert: 1 }, { button: true, inert: 0 }, { button: true, inert: 0 }, { button: true, inert: 0 },
    ]);
  });
  it("?how=1 is added and removed with every other parameter kept, in order", () => {
    expect(W.withHow("", true)).toBe("?how=1");
    expect(W.withHow("?pkg=a&tab=let", true)).toBe("?pkg=a&tab=let&how=1");
    expect(W.withHow("?pkg=a&how=1&tab=let", false)).toBe("?pkg=a&tab=let");
    expect(W.withHow("?how=1", false)).toBe("");
    expect([W.howOn("?how=1"), W.howOn("?pkg=a&how=1"), W.howOn("?how=0"), W.howOn("")]).toEqual([true, true, false, false]);
  });
  it("the chart's plot follows the data within 120–220, columns 150–240", () => {
    expect([0, 1, 3, 4, 5, 6, 99].map(W.plotHeight)).toEqual([120, 120, 120, 160, 200, 220, 220]);
    expect([W.COL_MIN, W.COL_MAX]).toEqual([150, 240]);
  });
});
