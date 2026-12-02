/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do desks v1 · 1.5 — the preview card's Next foot: the current next step on opening, following the writer's answers.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { deskNext } from "./todoDeskNext";

describe("the Next foot's words, desk by desk (the brief's)", () => {
  it("nudge: Nudge {First} · overdue, then Wait for {First}'s reply · nudged today", () => {
    expect(deskNext({ k: "nudge", first: "Daniel", picked: null })).toMatchObject({ event: "Nudge Daniel", when: "overdue" });
    expect(deskNext({ k: "nudge", first: "Daniel", picked: "today" })).toMatchObject({ event: "Wait for Daniel’s reply", when: "nudged today" });
  });
  it("send: Send Greg your partial · 14 days, then Reply expected · by 27 Jan", () => {
    expect(deskNext({ k: "send", first: "Greg", noun: "partial", days: 14, ready: false, expectedBy: null })).toMatchObject({ event: "Send Greg your partial", when: "14 days" });
    expect(deskNext({ k: "send", first: "Greg", noun: "partial", days: 14, ready: true, expectedBy: "27 Jan" })).toMatchObject({ event: "Reply expected", when: "by 27 Jan" });
  });
  it("offer: Answer {First}'s offer · by {date}; Signed with {First}; Closed: you turned it down; still deciding keeps the answer", () => {
    const base = { k: "offer" as const, first: "Tom", by: "17 Dec", on: "today" };
    expect(deskNext({ ...base, ans: null })).toMatchObject({ event: "Answer Tom’s offer", when: "by 17 Dec", stage: "offer" });
    expect(deskNext({ ...base, ans: "yes" })).toMatchObject({ event: "Signed with Tom", when: "today" });
    expect(deskNext({ ...base, ans: "no" })).toMatchObject({ event: "Closed: you turned it down", when: "today" });
    expect(deskNext({ ...base, ans: "later" })).toMatchObject({ event: "Answer Tom’s offer", when: "by 17 Dec" });
  });
  it("gone quiet: Close it, or give it longer · {past}; each choice its own next", () => {
    const base = { k: "close" as const, first: "Aisha", past: "7 weeks past", backOn: null };
    expect(deskNext({ ...base, act: null })).toMatchObject({ event: "Close it, or give it longer", when: "7 weeks past" });
    expect(deskNext({ ...base, act: "close" }).event).toBe("Closed with no reply");
    expect(deskNext({ ...base, act: "wait", backOn: "16 Dec" })).toMatchObject({ event: "Back on your list", when: "16 Dec" });
    expect(deskNext({ ...base, act: "replied" }).event).toBe("Record the reply");
  });
  it("the desk feeds it from the answers, and the preview draws it in the card's frame", () => {
    const page = readFileSync(new URL("../components/todo/ws/TodoWorkspace.tsx", import.meta.url), "utf8");
    expect(page).toContain("next={nextFoot}>");
    expect(readFileSync(new URL("../components/todo/ws/WsPreview.tsx", import.meta.url), "utf8")).toContain('<div className="spanel-own">{children}{next ?? null}</div>');
  });
});
