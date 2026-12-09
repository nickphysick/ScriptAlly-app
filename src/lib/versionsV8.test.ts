/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the pure helpers (lib/versionsV8). Run red against a stub before the code went in (P1).
 */
import { describe, expect, it } from "vitest";
import {
  CHANGES_HINT, addChanges, changesHint, columnOrder, pastedChanges, viewPos,
} from "./versionsV8";

describe("pastedChanges", () => {
  it("splits on line breaks and strips leading bullets and numbers", () => {
    expect(pastedChanges("- Cut the prologue\n• Opened on chapter one\n3. Trimmed chapter two\n* Moved a scene\n2) Named the town"))
      .toEqual(["Cut the prologue", "Opened on chapter one", "Trimmed chapter two", "Moved a scene", "Named the town"]);
  });
  it("drops blank lines and trims, and handles Windows line ends", () => {
    expect(pastedChanges("\r\n  One  \r\n\r\n\tTwo\r\n")).toEqual(["One", "Two"]);
  });
  it("keeps a change that merely contains a number", () => {
    expect(pastedChanges("Moved the harbour scene to page 1\nStated the premise on page 3")).toEqual(["Moved the harbour scene to page 1", "Stated the premise on page 3"]);
  });
  it("cuts each change to 80 characters", () => {
    expect(pastedChanges("x".repeat(95))[0]).toHaveLength(80);
  });
});

describe("addChanges", () => {
  it("appends up to eight and no more", () => {
    const seven = ["1a", "2b", "3c", "4d", "5e", "6f", "7g"].map((s) => `Change ${s}`);
    expect(addChanges(seven, ["eighth", "ninth"])).toEqual([...seven, "eighth"]);
    expect(addChanges([...seven, "eighth"], ["ninth"])).toHaveLength(8);
  });
  it("ignores empty entries and trims", () => {
    expect(addChanges(["One"], ["  ", " Two "])).toEqual(["One", "Two"]);
  });
  it("never mutates its input", () => {
    const a = ["One"];
    addChanges(a, ["Two"]);
    expect(a).toEqual(["One"]);
  });
});

describe("changesHint", () => {
  it("reads the ref's two lines", () => {
    expect(changesHint(0)).toBe(CHANGES_HINT);
    expect(CHANGES_HINT).toBe("Press Enter after each change. You can paste a list too.");
    expect(changesHint(1)).toBe("1 change so far. Keep typing to add another.");
    expect(changesHint(3)).toBe("3 changes so far. Keep typing to add another.");
  });
});

describe("columnOrder", () => {
  it("orders live versions by number, Original first", () => {
    const vs = [{ id: "c", num: 4 }, { id: "a", num: 0 }, { id: "b", num: 2 }];
    expect(columnOrder(vs).map((v) => v.id)).toEqual(["a", "b", "c"]);
  });
});

describe("viewPos", () => {
  it("names the columns in view", () => {
    expect(viewPos([1, 2, 3], 5)).toBe("1–3 of 5");
    expect(viewPos([4], 5)).toBe("4 of 5");
    expect(viewPos([], 5)).toBe("");
  });
});

