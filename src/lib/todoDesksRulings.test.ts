/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do desks v1 · Phase 3 — Nick's rulings on nudge-or-close v1's questions (2 Dec) that change code:
 *   3. no Dismiss icon on a nudge or gone-quiet row in the list, to match their desks;
 *   4. a nudge with no check-back date says when it comes back ("Comes back on 16 Dec");
 *   6. with nudge reminders switched off, those queries are left out of Analytics' "past nudge date".
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { QueryStatus, type Agent, type Query } from "../types";
import { buildNudgeWrites } from "./logNudge";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("rulings 3, 4 and 6", () => {
  it("3 · the list's row draws Dismiss only where the desk has it", () => {
    expect(src("../components/todo/ws/TodoWorkspace.tsx")).toContain('{noDismiss(t) ? null : <span role="button" tabIndex={0} aria-label={t.kind === "own" ? "Delete" : "Dismiss"}');
  });
  it("4 · no check-back date: the note says when it comes back, never 'you asked not to be reminded'", () => {
    const q = { id: "q1", manuscriptId: "m", status: QueryStatus.QUERIED } as Query;
    const w = buildNudgeWrites(q, { id: "a", name: "Ana", responseTimeWeeks: 2 } as Agent, { eventDate: "2026-12-02T12:00:00.000Z" }, new Date("2026-12-02T12:00:00.000Z"));
    expect(w.nested.note).toBe("Comes back on 16 Dec");
    expect(w.activity.details).toBe("Comes back on 16 Dec");
  });
  it("6 · Analytics leaves out nudges when nudge reminders are switched off", () => {
    expect(src("../components/QueryAnalytics.tsx")).toContain('.filter((t) => !(nudgeOff && t.taskType === "nudge_overdue"));');
  });
});
