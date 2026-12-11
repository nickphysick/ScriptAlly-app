/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 — The book's pure rules (design-refs/materials-four-tabs-v1, BRIEF-1 Phase 3).
 */
import { describe, it, expect } from "vitest";
import { readAloudSeconds, pitchFootLine, synopsesLine, BOOK } from "./manuscriptV30";

describe("MS30-R the book's rules", () => {
  it("R1 read aloud: words ÷ 2.5, to the nearest 5 seconds (never under 5 while there are words)", () => {
    expect(readAloudSeconds(59)).toBe(25); /* the reference's elevator pitch: 59 words → 23.6 → 25 */
    expect(readAloudSeconds(70)).toBe(30); /* 28 → 30 */
    expect(readAloudSeconds(66)).toBe(25); /* 26.4 → 25 */
    expect(readAloudSeconds(69)).toBe(30); /* 27.6 → 30 */
    expect(readAloudSeconds(150)).toBe(60);
    expect(readAloudSeconds(5)).toBe(5); /* 2 → 0 by the formula: a written pitch is never "about 0 seconds" */
    expect(readAloudSeconds(0)).toBe(0);
  });
  it("R2 the pitch card's footer and the synopses strip, word for word", () => {
    expect(pitchFootLine(59)).toBe("59 words · about 25 seconds read aloud");
    expect(pitchFootLine(1)).toBe("1 word · about 5 seconds read aloud");
    expect(synopsesLine(2)).toBe("Your synopses are kept with your materials. You have 2 saved.");
    expect(synopsesLine(0)).toBe("Your synopses are kept with your materials. You have 0 saved.");
    expect(BOOK.openSynopses).toBe("Open synopses");
    expect(BOOK.synopsesPath).toBe("/materials/library#synopses"); /* Materials shelves v1: the Synopses shelf */
    expect(BOOK.addLogline).toBe("Add your logline");
  });
});
