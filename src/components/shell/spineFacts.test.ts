/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The manuscript menu's facts line. (Manuscript spine v1's `spineFacts` and its four cases are retired with the spine
 * by sidebar layout v1, 28 Nov: the rail tile's panel shows the book's status line instead. The menu's line stays.)
 */
import { describe, it, expect } from "vitest";
import { switcherFacts, tileInitials } from "./BarSwitcher";

const q = (dateSent?: string) => ({ dateSent }) as { dateSent?: string };

describe("switcherFacts", () => {
  it("leaves the menu's line as it was", () => {
    expect(switcherFacts([q("2025-12-05"), q("2026-01-02")])).toBe("Querying since 5 Dec · 2 queries");
  });
});

describe("tileInitials (sidebar layout v1)", () => {
  it("two words' initials, articles skipped; one letter when there are none", () => {
    expect(tileInitials("Murphy's Day Out")).toBe("MD");
    expect(tileInitials("The Glass Orchard")).toBe("GO");
    expect(tileInitials("1984")).toBe("1");
    expect(tileInitials(null)).toBe("");
  });
});
