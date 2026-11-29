/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "With you" + "Expected back" v1.1 — ONE NUDGE-DUE RULE (lib/taskPrecedence `pastGrace`): a query waiting on
 * the agent is Expected back's until 14 days past its reply-by date (the Query Centre's `expectedFor`), then With you's
 * as a nudge. Every reader that decides "is a nudge due?" must say the same at both edges, so nothing is in both cards or
 * in neither.
 *
 * ⚠️ WRITTEN AGAINST APIs THAT ALREADY EXISTED, so the same file runs red on the build before v1.1 (an extra argument
 *    or field is ignored there): the red-before is real, not a compile error.
 */
import { describe, it, expect } from "vitest";
import { QueryStatus, type Agent, type Query } from "../types";
import { replyTaskFor, replyTask } from "./taskPrecedence";
import { nudgePhase } from "./nudgeWindow";
import { queryState } from "./queryState";
import { cuEligible } from "./comingUp";
import { bwRow, type BwRow } from "./birdsWorld";
import { buildQcRows, type QcRow } from "./qcSummary";
import type { EyeRow } from "./qcBirdsEye";

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 29, 15).getTime();
const NONE = new Set<string>();
const iso = (ms: number) => new Date(ms).toISOString();

/** a Queried query on a 6-week agent, its reply-by date `past` days ago (to the millisecond) */
function world(past: number, o: { writerDays?: number; weeks?: number } = {}) {
  const weeks = o.weeks ?? 6;
  const sent = o.writerDays != null ? NOW - 24 * DAY : NOW - past * DAY - weeks * 7 * DAY;
  const agent = { id: "a", name: "Mira Castell", agency: "Castell House", responseTimeWeeks: weeks, noResponseMeansNo: false } as unknown as Agent;
  const q = {
    id: "q", agentId: "a", manuscriptId: "m", status: QueryStatus.QUERIED, dateSent: iso(sent), lastStatusChange: iso(sent),
    ...(o.writerDays != null ? { writerExpectedDate: iso(NOW + o.writerDays * DAY), writerExpectedSetAt: iso(sent + DAY) } : {}),
  } as unknown as Query;
  const row = buildQcRows([q], [agent], [], NOW)[0] as QcRow;
  return { q, agent, row };
}
const task = (w: ReturnType<typeof world>) => replyTaskFor(w.q, w.agent, NOW, undefined, { expectedMs: w.row.expectedMs } as never);
const phase = (w: ReturnType<typeof world>) => nudgePhase({ expectedMs: w.row.expectedMs, stageStartMs: w.row.stageStartMs }, NOW);
const state = (w: ReturnType<typeof world>) => queryState({ status: w.q.status, expectedMs: w.row.expectedMs, stageStartMs: w.row.stageStartMs, sentMs: w.row.sentMs, query: w.q as never, nrmn: false }, { quietWeeks: 4, nowMs: NOW });
const back = (w: ReturnType<typeof world>) => cuEligible(bwRow({ id: "q", row: w.row, court: "agent" } as unknown as EyeRow, NOW) as BwRow, NONE, NOW as never);

describe("v1.1 · one nudge-due rule — every reader agrees at the edges", () => {
  const cases: [string, ReturnType<typeof world>, "back" | "you"][] = [
    ["reply date tomorrow", world(-1), "back"],
    ["reply date today", world(0), "back"],
    ["1 day past", world(1), "back"],
    ["13 days past", world(13), "back"],
    ["14 days past less a minute", world(14 - 1 / 1440), "back"],
    ["14 days past to the minute", world(14), "you"],
    ["20 days past", world(20), "you"],
    ["a writer-set date 20 days past, the agent's own window still ahead", world(0, { writerDays: -20, weeks: 12 }), "you"],
    ["a writer-set date 5 days past, the agent's own window still ahead", world(0, { writerDays: -5, weeks: 12 }), "back"],
  ];
  for (const [name, w, card] of cases) {
    it(`${name}: ${card === "back" ? "Expected back, no nudge anywhere" : "With you as a nudge, everywhere"}`, () => {
      expect(back(w), "Expected back").toBe(card === "back");
      expect(task(w), "To-do's task (With you)").toBe(card === "you" ? "nudge" : "none");
      expect(phase(w), "the Query Centre row's lead / the card's Next box").toBe(card === "you" ? "nudge" : "wait");
      expect(state(w), "the six states (the card's band, the phone)").toBe(card === "you" ? "nudge" : "agent");
    });
  }
  it("a writer-set date needs no agency window: 14 days past it, the nudge is due", () => {
    const w = world(0, { writerDays: -20, weeks: 12 });
    const noWindow = { ...w.agent, responseTimeWeeks: undefined } as unknown as Agent;
    const row = buildQcRows([w.q], [noWindow], [], NOW)[0];
    expect(replyTaskFor(w.q, noWindow, NOW, undefined, { expectedMs: row.expectedMs } as never)).toBe("nudge");
  });
  it("⚠️ THE NAMED GAP THAT REMAINS: a query nudged and waiting again, past the 14 days, before its Consider-closing date, is in neither card", () => {
    const w = world(20);
    const q = { ...w.q, lastNudgeSentDate: iso(NOW - 3 * DAY), closePlan: iso(NOW + 25 * DAY) } as unknown as Query;
    const row = buildQcRows([q], [w.agent], [], NOW)[0];
    /* as the To-do generator (db.tsx) asks it: with the query's Consider-closing date (the `replyTaskFor` adapter does
       not pass `closePlan`, and says "nudge" — a second disagreement, named in the report) */
    expect(replyTask({ status: q.status, expectedMs: row.expectedMs, dateSent: q.dateSent, responseTimeWeeks: 6, noResponseMeansNo: false,
      lastNudgeSentDate: q.lastNudgeSentDate, closePlan: q.closePlan, now: NOW } as never)).toBe("none");
    expect(replyTaskFor(q, w.agent, NOW, undefined, { expectedMs: row.expectedMs } as never)).toBe("nudge");
    expect(cuEligible(bwRow({ id: "q", row, court: "agent" } as unknown as EyeRow, NOW) as BwRow, NONE, NOW as never)).toBe(false);
  });
  it("an agent's stated date takes the same 14 days when the cards' date is passed (no fork for agent-dated replies)", () => {
    const stated = NOW - 5 * DAY;
    expect(replyTask({ status: QueryStatus.QUERIED, replyDateMs: stated, expectedMs: stated, responseTimeWeeks: 6, noResponseMeansNo: false, now: NOW } as never)).toBe("none");
    expect(replyTask({ status: QueryStatus.QUERIED, replyDateMs: NOW - 14 * DAY, expectedMs: NOW - 14 * DAY, responseTimeWeeks: 6, noResponseMeansNo: false, now: NOW } as never)).toBe("nudge");
  });
});
