/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 — the page's new words (lib/packagesV63).
 */
import { describe, expect, it } from "vitest";
import { askedOfSent, packagesHeaderLine, retiredLink, tileLine } from "./packagesV63";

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
