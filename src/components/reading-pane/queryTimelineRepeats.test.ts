/**
 * Thread repeat steps v1 — a stage that comes round again is drawn again.
 *
 * The case is Greg's, from the dev account (12 Dec): queried 25 Jun (imported), asked for a partial 28 Jun (recorded
 * twice that day), the partial sent 14 Oct, asked for a partial AGAIN 18 Nov. The stage, the header and the To-do task
 * all stand on the 18 Nov request; the thread kept the earliest step of each status and so drew only 28 Jun and 14 Oct,
 * which read as "done" beside an open "Send Greg your partial".
 */
import { describe, it, expect } from "vitest";
import { buildTimelineRows } from "./QueryTimeline";
import { QueryStatus } from "../../types";
import { computeRecomputedFields } from "../../lib/recomputeFields";

const ts = (iso: string) => ({ type: "firestore/timestamp/1.0", seconds: Date.parse(iso) / 1000, nanoseconds: 0 });
const greg = [
  { id: "act-status-partial-requested-q", type: "Partial Requested", resultingStatus: "Partial Requested", createdAt: ts("2026-06-28T17:17:01Z") },
  { id: "act-vivf0xi1s", type: "Partial Requested", resultingStatus: "Partial Requested", createdAt: ts("2026-11-18T12:00:00Z") },
  { id: "act-xnedt9cfm", type: "Partial Sent", resultingStatus: "Partial Sent", createdAt: ts("2026-10-14T11:00:00Z") },
  { id: "imp-f9qrf5uel", type: "Queried", resultingStatus: "Queried", dateProvisional: true, createdAt: ts("2026-06-25T20:49:46Z") },
  { id: "kdFz4prVgJpHksg6HYVO", type: "Partial Requested", resultingStatus: "Partial Requested", createdAt: ts("2026-06-28T00:00:00Z") },
];
const q = { id: "q", status: QueryStatus.PARTIAL_REQUESTED, sendMethod: "Email" } as never;
const day = (ms: number | undefined) => (ms == null ? null : new Date(ms).toISOString().slice(0, 10));
const statusRows = (evs: Record<string, unknown>[], query = q) =>
  buildTimelineRows(evs, query, { name: "Greg Panetta" } as never).filter((r) => !r.kind).map((r) => [r.status, day(r.timeMs)]);

describe("the thread draws a stage that comes round again", () => {
  it("Greg: the 18 Nov request after the 14 Oct send is its own step, and the thread ends where the stage stands", () => {
    expect(statusRows(greg)).toEqual([
      [QueryStatus.QUERIED, "2026-06-25"],
      [QueryStatus.PARTIAL_REQUESTED, "2026-06-28"],
      [QueryStatus.PARTIAL_SENT, "2026-10-14"],
      [QueryStatus.PARTIAL_REQUESTED, "2026-11-18"],
    ]);
    /* the thread's last step is the stage the derivation sets */
    const derived = computeRecomputedFields(greg.map((g) => ({ id: g.id, data: g as Record<string, unknown> })));
    expect(derived.status).toBe(QueryStatus.PARTIAL_REQUESTED);
    expect(statusRows(greg).at(-1)![0]).toBe(derived.status);
  });

  it("a run of one status is one step (its latest, thread truth lock v1): the same request recorded twice on 28 Jun draws once", () => {
    expect(statusRows(greg).filter(([s, d]) => s === QueryStatus.PARTIAL_REQUESTED && d === "2026-06-28")).toHaveLength(1);
  });

  it("every row key is unique, so a repeat never collides with its first", () => {
    const keys = buildTimelineRows(greg, q, null).map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("two full sends either side of an R&R: both drawn, the revision label on the last only", () => {
    const evs = [
      { id: "a", type: "Queried", createdAt: ts("2026-01-01T12:00:00Z") },
      { id: "b", type: "Full Requested", createdAt: ts("2026-02-01T12:00:00Z") },
      { id: "c", type: "Full Sent", createdAt: ts("2026-02-03T12:00:00Z") },
      { id: "d", type: "Revise & Resubmit", createdAt: ts("2026-03-01T12:00:00Z") },
      { id: "e", type: "Full Sent", createdAt: ts("2026-05-01T12:00:00Z") },
    ];
    const rows = buildTimelineRows(evs, { ...(q as object), status: QueryStatus.FULL_SENT, revisionRound: 2 } as never, null).filter((r) => r.status === QueryStatus.FULL_SENT && !r.kind);
    expect(rows.map((r) => [day(r.timeMs), r.title.endsWith("(v2)")])).toEqual([["2026-02-03", false], ["2026-05-01", true]]);
  });
});
