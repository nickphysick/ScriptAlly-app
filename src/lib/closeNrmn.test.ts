/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2, Phase 3 — "NO REPLY MEANS NO" CLOSES, IT IS NOT NUDGED. Fourteen days past the reply date (`pastGrace`)
 * a query whose agent treats silence as a pass is asked to be closed, everywhere the writer is told what to do with it:
 *   · With you and To-do read the task (db.tsx → `replyTask`, which already returned "close": locked here so it stays so)
 *   · the Query Centre's Next box, row button and card footer, and the phone's query sheet, read `closeLeads` (stamped on
 *     the row by `stampRows`) — which, before v2, let a never-nudged query under 8 weeks quiet lead with Nudge.
 * Other policies keep the nudge-or-close behaviour; the 14-day edge and the quiet window do not move.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { closeLeads, queryState, stampRows, type StateInput } from "./queryState";
import { replyTask, NUDGE_GRACE_DAYS } from "./taskPrecedence";
import { nextCell172 } from "./nextCell172";
import type { QcRow } from "./qcSummary";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 10, 29, 12);
const c4 = { quietWeeks: 4, nowMs: NOW };
const row = (pastDays: number, nrmn: boolean, status: QueryStatus = QueryStatus.QUERIED): StateInput => ({
  status, expectedMs: NOW - pastDays * DAY, stageStartMs: NOW - 60 * DAY, sentMs: NOW - 60 * DAY,
  query: { dateSent: new Date(NOW - 60 * DAY).toISOString() }, nrmn,
});

describe("v2 — no reply means no: Close it, not a nudge, 14 days past the date", () => {
  it("the Query Centre's rule: Consider closing, and Close it leads (not Nudge)", () => {
    expect(queryState(row(14, true), c4)).toBe("quiet");
    expect(closeLeads(row(14, true), c4)).toBe(true);
    expect(closeLeads(row(20, true), c4)).toBe(true);
  });
  it("replies to everyone, at the same point: still nudge due, the nudge leads", () => {
    expect(queryState(row(14, false), c4)).toBe("nudge");
    expect(closeLeads(row(14, false), c4)).toBe(false);
  });
  it("the timing does not move: 13 days past is still with the agent, whatever the policy", () => {
    expect(queryState(row(13, true), c4)).toBe("agent");
    expect(queryState(row(13, false), c4)).toBe("agent");
    expect(NUDGE_GRACE_DAYS).toBe(14);
  });
  it("To-do nudge or close v1 (Nick, 2 Dec — replaces v2.1's every-stage rule): the policy closes at query stage only", () => {
    expect(closeLeads(row(14, true, QueryStatus.QUERIED), c4)).toBe(true);
    expect(closeLeads(row(14, true, QueryStatus.PARTIAL_SENT), c4)).toBe(false);
    expect(closeLeads(row(14, true, QueryStatus.FULL_SENT), c4)).toBe(false);
    expect(closeLeads(row(14, false, QueryStatus.PARTIAL_SENT), c4)).toBe(false);
  });
  it("the stamped row, and the Next box say close", () => {
    const base = { id: "q1", status: QueryStatus.QUERIED, expectedMs: NOW - 14 * DAY, stageStartMs: NOW - 60 * DAY, sentMs: NOW - 60 * DAY,
      court: "agent", query: { id: "q1", agentId: "a1", dateSent: new Date(NOW - 60 * DAY).toISOString() } };
    const [no] = stampRows([base], [{ id: "a1", noResponseMeansNo: true }], c4);
    const [all] = stampRows([base], [{ id: "a1", noResponseMeansNo: false }], c4);
    expect([no.qs, no.closeLeads, all.qs, all.closeLeads]).toEqual(["quiet", true, "nudge", false]);
    expect(nextCell172(no as unknown as QcRow, NOW).value).toBe("Consider closing");
    expect(nextCell172(no as unknown as QcRow, NOW).line).toMatch(/close it$/);
    expect(nextCell172(all as unknown as QcRow, NOW).value).toBe("Nudge");
  });
  it("With you and To-do (the task): close for no reply means no, nudge for the rest", () => {
    const inp = (nrmn: boolean) => ({ status: QueryStatus.QUERIED, expectedMs: NOW - 14 * DAY, responseDeadline: new Date(NOW - 14 * DAY).toISOString(),
      dateSent: new Date(NOW - 60 * DAY).toISOString(), responseTimeWeeks: 6, noResponseMeansNo: nrmn, now: NOW });
    expect(replyTask(inp(true))).toBe("close");
    expect(replyTask(inp(false))).toBe("nudge");
    expect(replyTask({ ...inp(true), now: NOW - DAY })).toBe("none");
  });
});
