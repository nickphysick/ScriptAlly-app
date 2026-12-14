/**
 * Asked again v1 · Part 5 — A SECOND REQUEST WITH NOTHING BETWEEN, AND ONE RECORDED TWICE.
 *   1  a same-kind request with nothing between is a change to the open request (lib/requestPicture rule 2)
 *   2  the same request recorded twice: the "Recorded twice" mark, the Housekeeping "Tidy {Agent}'s history" / "One request
 *      is recorded twice", the desk's line; "Keep one" deletes the later entry and its feed twin (the built delete, with
 *      the card's Undo); "They were two different requests" answers it for good, and the pair is read by rule 2
 *   4  a folded step makes no feed line and no task of its own
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { requestPicture, TWICE_TASK } from "./requestPicture";
import { distinctOf, feedRequestOf, twicePairs, type FeedRow } from "./requestPictures";
import { tidyDeskLine, tidyTitle, TIDY_SUB, TIDY_KEEP, TIDY_DISTINCT } from "./requestVoice";
import { planFix } from "./qc152Write";
import { completionVia, isTaskType } from "./todoActions";
import { taskCategory } from "./todoCategory";
import { cardBucket } from "./todoBuckets";
import { type RawActivityDoc } from "./recomputeFields";
import { QueryStatus, type Agent, type Query } from "../types";

const S = QueryStatus;
const at = (mo: number, d: number, h = 12) => new Date(2026, mo, d, h).toISOString();
const row = (id: string, st: QueryStatus, date: string, extra: Partial<FeedRow> = {}): FeedRow => ({ id, queryId: "q1", logEntryId: id, resultingStatus: st, date, ...extra });
const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

describe("1 · nothing between: a change", () => {
  it("a second partial asked on a later day with nothing between changes the open request; the feed draws one line", () => {
    const rows = [row("a0", S.QUERIED, at(5, 1)), row("a1", S.PARTIAL_REQUESTED, at(5, 10)), row("a2", S.PARTIAL_REQUESTED, at(5, 20))];
    const pic = requestPicture(rows.map((r) => ({ id: r.id, resultingStatus: r.resultingStatus, createdAt: r.date })));
    expect(pic.requests).toHaveLength(1);
    expect([pic.open?.role, pic.open?.twice]).toEqual(["changed", null]);
    expect(feedRequestOf(rows[2], rows).folded).toBe(true);
    expect(twicePairs(rows).size).toBe(0);
  });
});

describe("2 · recorded twice", () => {
  const rows = [row("a0", S.QUERIED, at(5, 1)), row("a1", S.PARTIAL_REQUESTED, at(5, 10, 9)), row("a2", S.PARTIAL_REQUESTED, at(5, 10, 15))];

  it("the feed's picture finds the pair (no further read); the later entry is the duplicate", () => {
    const p = twicePairs(rows).get("q1");
    expect(p).toMatchObject({ keepId: "a1", dupId: "a2", kind: "partial" });
    expect(feedRequestOf(rows[2], rows).folded).toBe(true);
  });

  it("the words: the task, its line on the desk, the two answers", () => {
    expect(tidyTitle("Greg")).toBe("Tidy Greg’s history");
    expect(TIDY_SUB).toBe("One request is recorded twice");
    expect(tidyDeskLine("Greg", Date.parse(at(5, 10)))).toBe("Greg’s request on 10 Jun is recorded twice.");
    expect([TIDY_KEEP, TIDY_DISTINCT]).toEqual(["Keep one", "They were two different requests"]);
  });

  it("'They were two different requests' answers it for good: a resolved flag on the later step; read by rule 2 as a change", () => {
    const flags = [{ taskType: TWICE_TASK, queryId: "a2", resolvedAt: at(11, 14) }, { taskType: TWICE_TASK, queryId: "zz" }];
    const d = distinctOf(flags);
    expect([...d]).toEqual(["a2"]);
    expect(twicePairs(rows, d).size).toBe(0);
    const pic = requestPicture(rows.map((r) => ({ id: r.id, resultingStatus: r.resultingStatus, createdAt: r.date })), { distinct: d });
    expect([pic.open?.role, pic.open?.twice]).toEqual(["changed", null]);
    /* a later step on the query cannot revive it: the flag is keyed on the step, not the query (taskFlags subjectChange) */
    expect(twicePairs([...rows, row("a3", S.PARTIAL_SENT, at(6, 1))], d).size).toBe(0);
  });

  it("'Keep one' is the built delete: the later entry and its feed twin go, nothing else", () => {
    const existing: RawActivityDoc[] = rows.map((r) => ({ id: r.id, data: { type: r.resultingStatus, resultingStatus: r.resultingStatus, createdAt: r.date } }));
    const feed: RawActivityDoc[] = rows.map((r) => ({ id: `f-${r.id}`, data: { logEntryId: r.id, resultingStatus: r.resultingStatus, date: r.date } }));
    const q = { id: "q1", userId: "u", agentId: "ag", manuscriptId: "m", status: S.PARTIAL_REQUESTED } as unknown as Query;
    const plan = planFix({ uid: "u", q, agent: { id: "ag", name: "Greg Panetta" } as Agent, ms: null, existing, feed, nowMs: Date.parse(at(11, 14)), quietWeeks: 6 }, [], ["a2"], null);
    expect(plan.del.sort()).toEqual(["activities/f-a2", "queries/q1/activity/a2"]);
  });

  it("the task is Housekeeping, raised from the feed already held, finished on its desk and never by a tick", () => {
    expect(isTaskType(TWICE_TASK)).toBe(true);
    const card = { taskType: TWICE_TASK, relatedRecordId: "q1" } as never;
    expect(completionVia(card)).toBe("none");
    expect(cardBucket(card)).toBe("fix");
    expect(taskCategory(card)).toBe("house");
    const db = src("./db.tsx");
    expect(db).toMatch(/for \(const \[qid, pair\] of twicePairs\(activities as unknown as FeedRow\[\], distinctOf\(taskFlags\)\)\)/);
    expect(db).toMatch(/taskType: TWICE_TASK,/);
    expect(db).toMatch(/useMemo\(\(\) => indexDistinct\(taskFlags\), \[taskFlags\]\);/);
    const flows = src("../components/todo/ws/wsFlows.tsx");
    expect(flows).toMatch(/ctx\.t\.item\.card\.taskType === TWICE_TASK\) return tidyFlow\(ctx\);/);
    expect(flows).toMatch(/planFix\([^;]*\[\], \[pair\.dupId\], null\);/);
    expect(flows).toMatch(/undo: async \(\) => \{ await restoreSnapshot\(snap\); \}/);
    expect(flows).toMatch(/upsertTaskFlag\(key, \{ resolvedAt: new Date\(\)\.toISOString\(\) \}\)/);
    expect(flows).toMatch(/undo: async \(\) => \{ await ctx\.db\.restoreTaskFlag\(taskFlagId\(key\), null\); \}/);
  });

  it("the card and the send desk honour the answer (the indexed set)", () => {
    expect(src("../components/queries/centre/qcCardView.ts")).toMatch(/requestPicture\(trackingEvents as Record<string, unknown>\[\], \{ distinct: distinctNow\(\) \}\)/);
    expect(src("./threadAsk.ts")).toMatch(/requestPicture\(events, \{ distinct: distinctNow\(\) \}\)/);
  });
});
