/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v9, Phase 2 — "How your letters compare": the column order, the four sentences, the threshold, retired
 * letters left out, and the card hidden with one letter.
 */
import { describe, expect, it } from "vitest";
import { EARLY_DAYS_BELOW } from "./queryLetters";
import { compareCount, compareLead, compareOrder, leadText, perView, showCompare, stepTo, type CompareItem } from "./queryLettersV9";
import { isLiveLetter } from "./queryLetters";

const it_ = (id: string, sent: number, more: number, at: number): CompareItem => ({ id, name: id, sent, more, at });

describe("Query letters v9 — the comparison card's arithmetic", () => {
  it("orders judged by share (ties: more sent, then list order), then started by sent, then unsent in list order", () => {
    const set = [
      it_("unsentA", 0, 0, 0),
      it_("early3", 3, 1, 1),
      it_("s12", 12, 4, 2), /* 1/3 */
      it_("s15", 15, 5, 3), /* 1/3, more sent → before s12 */
      it_("early9", 9, 0, 4),
      it_("s10", 10, 5, 5), /* 1/2 → first */
      it_("unsentB", 0, 0, 6),
      it_("early3b", 3, 2, 7), /* ties early3 on sent → list order */
      it_("s12b", 12, 4, 8), /* ties s12 exactly → list order */
    ];
    expect(compareOrder(set).map((c) => c.id)).toEqual(["s10", "s15", "s12", "s12b", "early9", "early3", "early3b", "unsentA", "unsentB"]);
  });

  it("the threshold is the app's Early days constant (10)", () => {
    expect(EARLY_DAYS_BELOW).toBe(10);
    /* 9 sent with every one asked for more still ranks after a judged letter with none */
    expect(compareOrder([it_("nine", 9, 9, 0), it_("ten", 10, 0, 1)]).map((c) => c.id)).toEqual(["ten", "nine"]);
  });

  it("no letter sent", () => {
    expect(leadText(compareLead([it_("A", 0, 0, 0), it_("B", 0, 0, 1)])))
      .toBe("None of your letters has gone out yet. Once they have, this is where you’ll see them side by side.");
  });
  it("some sent, none with 10 or more", () => {
    const l = compareLead([it_("A", 9, 3, 0), it_("B", 0, 0, 1)]);
    expect(l.name).toBeNull();
    expect(leadText(l)).toBe("It’s too soon to compare. A letter needs 10 queries sent before its numbers mean much.");
  });
  it("exactly one letter at the threshold", () => {
    const l = compareLead([it_("Short and sharp", 10, 3, 0), it_("B", 9, 9, 1), it_("C", 0, 0, 2)]);
    expect(l.name).toBe("Short and sharp");
    expect(leadText(l)).toBe("Short and sharp is the only letter with enough sent to judge: 3 of 10 asked for more. The others need 10 queries sent each.");
  });
  it("exactly two letters at the threshold: the first in the column order is named", () => {
    const l = compareLead([it_("Low", 10, 1, 0), it_("High", 10, 4, 1), it_("C", 2, 2, 2)]);
    expect(l.name).toBe("High");
    expect(leadText(l)).toBe("High is getting the most requests so far.");
    /* a tie on share goes to the one with more sent, as the columns do */
    expect(compareLead([it_("Twelve", 12, 4, 0), it_("Fifteen", 15, 5, 1)]).name).toBe("Fifteen");
  });

  it("retired letters are left out and the card needs two live letters", () => {
    const versions = [{ status: "Active" }, { status: "Retired" }] as Parameters<typeof isLiveLetter>[0][];
    const live = versions.filter(isLiveLetter);
    expect(live).toHaveLength(1);
    expect(showCompare(live)).toBe(false);
    expect(showCompare(([{ status: "Active" }, {}] as Parameters<typeof isLiveLetter>[0][]).filter(isLiveLetter))).toBe(true);
    expect(showCompare([])).toBe(false);
  });

  it("columns showing at once by the card's width, the count, and where a press lands", () => {
    expect([1200, 880, 879, 640, 639, 420, 419, 300].map(perView)).toEqual([4, 4, 3, 3, 2, 2, 1, 1]);
    expect(compareCount(1, 4, 9)).toBe("1–4 of 9");
    expect(compareCount(9, 9, 9)).toBe("9 of 9");
    /* nine columns of 250, four at once: 0 → 1000 → 1250 (the end) → back to 250 → 0 */
    expect(stepTo(0, 250, 4, 9, 1)).toBe(1000);
    expect(stepTo(1000, 250, 4, 9, 1)).toBe(1250);
    expect(stepTo(1250, 250, 4, 9, 1)).toBe(1250);
    expect(stepTo(1250, 250, 4, 9, -1)).toBe(250);
    expect(stepTo(250, 250, 4, 9, -1)).toBe(0);
  });
});
