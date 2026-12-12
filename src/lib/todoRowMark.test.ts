/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do workspace v2 · A5 — the list row's corner mark (lib/todoRowMark). "!" wins over an arrow.
 */
import { describe, expect, it } from "vitest";
import { ROW_MARK_WORDS, rowMark } from "./todoRowMark";

describe("rowMark", () => {
  it("the agent asked: inbound", () => {
    expect(rowMark({ kind: "send", group: "wait", dueDays: null })).toBe("in");
    expect(rowMark({ kind: "offer", group: "wait", dueDays: 3 })).toBe("in");
  });
  it("past its date: a due nudge, gone quiet, an own task past its day — and it beats an arrow", () => {
    expect(rowMark({ kind: "nudge", group: "nudge", dueDays: 0 })).toBe("late");
    expect(rowMark({ kind: "nudge", group: "nudge", dueDays: -12 })).toBe("late");
    expect(rowMark({ kind: "nudge", group: "nudge", dueDays: null })).toBe("late");
    expect(rowMark({ kind: "quiet", group: "quiet", dueDays: null })).toBe("late");
    expect(rowMark({ kind: "own", group: "yours", dueDays: -1 })).toBe("late");
    expect(rowMark({ kind: "send", group: "wait", dueDays: -2 })).toBe("late");
  });
  it("you sent, not yet past its date: outbound", () => {
    expect(rowMark({ kind: "nudge", group: "nudge", dueDays: 4 })).toBe("out");
  });
  it("own tasks and housekeeping not past their date: no mark", () => {
    expect(rowMark({ kind: "own", group: "yours", dueDays: 0 })).toBeNull();
    expect(rowMark({ kind: "own", group: "yours", dueDays: 5 })).toBeNull();
    expect(rowMark({ kind: "fix", group: "house", dueDays: null })).toBeNull();
    expect(rowMark({ kind: "fix", group: "house", dueDays: -3 })).toBe("late");
  });
  it("each mark has its words", () => {
    expect(ROW_MARK_WORDS).toEqual({ in: "They asked", out: "You sent", late: "Past its date" });
  });
});
