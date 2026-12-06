/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7 — the plain header's line (four wordings) and the no-letter notice (singular and plural).
 */
import { describe, it, expect } from "vitest";
import { lettersHeaderLine, noLetterNotice } from "./queryLetters";

describe("v7 header line", () => {
  it("two or more letters, some out", () => {
    expect(lettersHeaderLine(4, 2, "The Salt Road")).toBe("Managing 4 different letters for The Salt Road, 2 of them out with queries");
  });
  it("two or more letters, none out", () => {
    expect(lettersHeaderLine(3, 0, "The Salt Road")).toBe("Managing 3 different letters for The Salt Road, none of them out with queries yet");
  });
  it("one letter, out", () => {
    expect(lettersHeaderLine(1, 1, "The Salt Road")).toBe("Managing 1 letter for The Salt Road, out with queries");
  });
  it("one letter, not out", () => {
    expect(lettersHeaderLine(1, 0, "The Salt Road")).toBe("Managing 1 letter for The Salt Road, not out with queries yet");
  });
});

describe("v7 no-letter notice", () => {
  it("one", () => {
    const n = noLetterNotice(1);
    expect(n.line).toBe("1 query has no letter recorded. Say which letter it went with, so it counts.");
    expect(n.button).toBe("Pick it");
    expect(n.lead).toBe("1 query has no letter recorded.");
  });
  it("many", () => {
    const n = noLetterNotice(5);
    expect(n.line).toBe("5 queries have no letter recorded. Say which letter each one went with, so it counts.");
    expect(n.button).toBe("Pick them");
  });
});
