/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * QUERY REAL DATES v1 — a query logged as sent on an earlier day carries that day in its own history,
 * and the feed counts calendar days (docs/briefs/query-history-real-dates.md, on feed-live-v1).
 *
 * The four locks, each against the real code path, never a restatement of it:
 *   4a  a query logged on Fri 4 Dec as sent on Fri 27 Nov: its Queried history entry sits on 27 Nov and
 *       derives `lastStatusChange` 27 Nov.
 *   4b  a partial request then recorded for Tue 1 Dec (both clamps: the composer's `stepTime` and the
 *       response path's `latest + 1` rule): it derives `partialRequestedDate` 1 Dec and sits on 1 Dec
 *       on the Tracking card.
 *   4c  moving the sent step to Wed 25 Nov on the Tracking card (`planFix`) writes `dateSent` 25 Nov.
 *   4d  a nudge on 2 Dec for a query sent 30 Jun 2024 (date-only `dateSent`) reads "885 days after you
 *       queried" in the feed, the same number the journeys give.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { computeRecomputedFields, type RawActivityDoc } from "./recomputeFields";
import { seedSentAtMs } from "./addQueryShape";
import { stepTime, planRecord, planFix } from "./qc152Write";
import { sentEntryMove } from "./saveQueryEdits";
import { buildTimelineRows } from "../components/reading-pane/QueryTimeline";
import { getActivityTime } from "./queryDerivation";
import { feedEntries, sayText, elapsedClause, calendarDays } from "./dashFeed";
import { daysSince } from "./queryActions/respondStages";
import { sliceBetween } from "../test/sliceBetween";
import { ActivityType, QueryStatus, type Activity, type Agent, type Manuscript, type Query } from "../types";

const at = (y: number, mo: number, d: number, h = 12, m = 0) => new Date(y, mo, d, h, m, 0, 0).getTime();
const NOW = at(2026, 11, 4, 9, 10);                   // Fri 4 Dec 2026, 09:10 — the moment of logging
const dayOf = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const dayOfIso = (iso: string | null | undefined) => (iso ? dayOf(Date.parse(iso)) : null);

/** the seed addQuery writes into the log for a hand-logged query sent on `dateSent` */
const seedLog = (dateSent: string): RawActivityDoc => ({
  id: "act-seed", data: { type: QueryStatus.QUERIED, resultingStatus: QueryStatus.QUERIED, createdAt: new Date(seedSentAtMs(dateSent, NOW)).toISOString() },
});

const agent = { id: "ag1", userId: "u", name: "Test Agent", agency: "Test Agency" } as unknown as Agent;
const ms = { id: "ms1", userId: "u", title: "Tidewrack" } as unknown as Manuscript;
const query = (dateSent: string): Query => ({
  id: "q1", userId: "u", agentId: "ag1", manuscriptId: "ms1", status: QueryStatus.QUERIED, dateSent,
} as unknown as Query);
const ctx = (q: Query, existing: RawActivityDoc[], feed: RawActivityDoc[] = []) => ({ uid: "u", q, agent, ms, existing, nowMs: NOW, quietWeeks: 6, feed });

describe("4a · the seed carries the picked send day", () => {
  it("addQuery's Queried entry takes its time from the picked day, through seedSentAtMs", () => {
    const code = readFileSync(join(__dirname, "db.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    const seed = sliceBetween(code, "const seedActivities = (): Activity[] => {", "return out;", "addQuery's seed");
    const sent = sliceBetween(seed, "activityType: ActivityType.QUERY_SENT,", "resultingStatus: QueryStatus.QUERIED,", "the Queried seed");
    expect(sent, "the Queried seed is dated at the moment of logging, not the picked day").toMatch(/date:\s*new Date\(sentAtMs\)\.toISOString\(\)/);
    expect(seed).toMatch(/const sentAtMs = seedSentAtMs\(newQ\.dateSent, nowMs\)/);
  });

  it("a query logged on 4 Dec as sent on 27 Nov: the entry sits on 27 Nov, at local noon, and derives lastStatusChange 27 Nov", () => {
    const log = [seedLog("2026-11-27")];
    expect(log.length).toBeGreaterThan(0);
    expect(getActivityTime(log[0].data.createdAt)).toBe(at(2026, 10, 27, 12));
    const f = computeRecomputedFields(log);
    expect(f.status).toBe(QueryStatus.QUERIED);
    expect(dayOfIso(f.lastStatusChange)).toBe("2026-11-27");
  });

  it("today's send keeps the logging moment; a picked day is never later than now", () => {
    expect(seedSentAtMs("2026-12-04", NOW)).toBe(NOW);
    expect(seedSentAtMs(new Date(at(2026, 11, 4, 8)).toISOString(), NOW)).toBe(NOW);
    expect(seedSentAtMs("2026-12-09", NOW)).toBe(NOW);
    expect(seedSentAtMs(undefined, NOW)).toBe(NOW);
    expect(seedSentAtMs("not a date", NOW)).toBe(NOW);
    /* an ISO send day (the Query Centre's create mode) is the same day as its date-only twin */
    expect(seedSentAtMs(new Date(at(2026, 10, 27, 0)).toISOString(), NOW)).toBe(at(2026, 10, 27, 12));
  });
});

describe("4b · a later reply stands on its own day", () => {
  const partialOn1Dec = (log: RawActivityDoc[]) => planRecord(ctx(query("2026-11-27"), log), "partial_req", at(2026, 11, 1, 0), []);

  it("the composer's stepTime puts a 1 Dec reply on 1 Dec, not after the logging moment", () => {
    const log = [seedLog("2026-11-27")];
    expect(dayOf(stepTime(at(2026, 11, 1, 0), log))).toBe("2026-12-1");
  });

  it("the response path's clamp (latest + 1) lets it stand at 1 Dec too", () => {
    const log = [seedLog("2026-11-27")];
    const latest = Math.max(0, ...log.map((x) => getActivityTime(x.data.createdAt)));
    expect(dayOf(Math.max(at(2026, 11, 1, 12), latest + 1))).toBe("2026-12-1");
  });

  it("recorded through the composer: partialRequestedDate 1 Dec, and the Tracking card's step on 1 Dec", () => {
    const log = [seedLog("2026-11-27")];
    const plan = partialOn1Dec(log);
    const written = plan.set.filter((s) => s.path.startsWith("queries/q1/activity/")).map((s) => ({ id: s.path.split("/").pop()!, data: s.data }));
    expect(written.length).toBe(1);
    expect(dayOfIso(plan.query.partialRequestedDate as string)).toBe("2026-12-1");
    const rows = buildTimelineRows([...log, ...written].map((x) => ({ id: x.id, ...x.data })), query("2026-11-27"), agent);
    const partial = rows.find((r) => r.status === QueryStatus.PARTIAL_REQUESTED);
    const sent = rows.find((r) => r.status === QueryStatus.QUERIED);
    expect(partial && dayOf(partial.timeMs!)).toBe("2026-12-1");
    expect(sent && dayOf(sent.timeMs!)).toBe("2026-11-27");
  });
});
describe("4c · moving the sent step on the Tracking card moves dateSent with it", () => {
  it("planFix writes dateSent 25 Nov when the Queried step moves to 25 Nov", () => {
    const log = [seedLog("2026-11-27")];
    const plan = planFix(ctx(query("2026-11-27"), log), [{ id: "act-seed", kind: "queried", dayMs: at(2026, 10, 25, 0), materials: [] }], [], null);
    expect(plan.set.length).toBeGreaterThan(0);
    expect(dayOfIso(plan.query.dateSent as string), "planFix moved the entry and left dateSent behind").toBe("2026-11-25");
  });

  it("a fix that leaves the Queried step's day alone writes no dateSent", () => {
    const log = [seedLog("2026-11-27")];
    const plan = planFix(ctx(query("2026-11-27"), log), [{ id: "act-seed", kind: "queried", dayMs: at(2026, 10, 27, 0), materials: [] }], [], null);
    expect("dateSent" in plan.query).toBe(false);
  });
});

describe("S5 · the Edit Query drawer's send date moves the Queried entry too", () => {
  const log = (): RawActivityDoc[] => [
    seedLog("2026-11-27"),
    { id: "act-p", data: { type: QueryStatus.PARTIAL_REQUESTED, resultingStatus: QueryStatus.PARTIAL_REQUESTED, createdAt: new Date(at(2026, 11, 1, 12)).toISOString() } },
  ];
  const none = { edits: [], deletes: [] };

  it("a new send day moves the earliest Queried entry to local noon of it", () => {
    expect(sentEntryMove(log(), { ...none, dateSentMs: at(2026, 10, 25, 0) }, NOW)).toEqual({ id: "act-seed", timeMs: at(2026, 10, 25, 12) });
  });
  it("never at or after the query's next entry, and never later than now", () => {
    expect(sentEntryMove(log(), { ...none, dateSentMs: at(2026, 11, 1, 0) }, NOW)).toEqual({ id: "act-seed", timeMs: at(2026, 11, 1, 12) - 1 });
    expect(sentEntryMove([seedLog("2026-11-27")], { ...none, dateSentMs: at(2026, 11, 4, 0) }, NOW)).toEqual({ id: "act-seed", timeMs: NOW });
  });
  it("moves nothing when the day is unchanged, there is no send date, no Queried entry, or the save already edits it", () => {
    expect(sentEntryMove(log(), { ...none, dateSentMs: at(2026, 10, 27, 0) }, NOW)).toBeNull();
    expect(sentEntryMove(log(), none, NOW)).toBeNull();
    expect(sentEntryMove(log().slice(1), { ...none, dateSentMs: at(2026, 10, 25, 0) }, NOW)).toBeNull();
    expect(sentEntryMove(log(), { edits: [{ id: "act-seed", timeMs: at(2026, 10, 26, 12) }], deletes: [], dateSentMs: at(2026, 10, 25, 0) }, NOW)).toBeNull();
  });
  it("commitQueryEdits writes the move in its batch, and the feed twin follows", () => {
    const code = readFileSync(join(__dirname, "saveQueryEdits.ts"), "utf8");
    const at0 = code.indexOf("queryPatch.dateSent = new Date(ops.dateSentMs).toISOString();");
    const block = code.slice(at0, code.indexOf("if (ops.queryFields)", at0));
    expect(block).toContain("sentEntryMove(log, ops, Date.now())");
    expect(block).toContain("batch.update(doc(actCol, mv.id), { createdAt: Timestamp.fromMillis(mv.timeMs) })");
    expect(block).toContain("twinEdits.push({ id: mv.id");
  });
});
describe("4d · the feed counts calendar days, the same as the journeys", () => {
  const sentIso = "2024-06-30";
  const nudgeAt = at(2026, 11, 2, 12);       // the composer's noon on Wed 2 Dec
  const nudge: Activity = {
    id: "n1", userId: "u", queryId: "q1", manuscriptId: "ms1", activityType: ActivityType.NUDGE_SENT,
    description: "Nudge sent", date: new Date(nudgeAt).toISOString(), recordedAt: new Date(nudgeAt).toISOString(),
  } as unknown as Activity;

  it("a nudge on 2 Dec for a query sent 30 Jun 2024 reads 885 days after you queried", () => {
    const rows = feedEntries({ activities: [nudge], queries: [query(sentIso)], agents: [agent], manuscripts: [ms], now: new Date(NOW), seenAt: null, from: at(2026, 10, 1) });
    expect(rows.length).toBe(1);
    expect(sayText(rows[0].say)).toContain("885 days after you queried");
  });

  it("the feed and the journeys give the same number for the same query and day", () => {
    const journeys = daysSince(Date.parse(sentIso), nudgeAt);
    const rows = feedEntries({ activities: [nudge], queries: [query(sentIso)], agents: [agent], manuscripts: [ms], now: new Date(NOW), seenAt: null, from: at(2026, 10, 1) });
    expect(journeys).toBe(885);
    expect(sayText(rows[0].say)).toContain(`${journeys} days after you queried`);
  });
});

describe("the day branch alone changed: minutes and hours under a day are as they were", () => {
  it("under a day the anchor changes nothing; from a day up it counts midnights", () => {
    const from = at(2026, 11, 3, 23, 0);
    expect(elapsedClause(71 * 60_000, from)).toBe("71 minutes");
    expect(elapsedClause(5 * 3_600_000, from)).toBe("5 hours");
    /* 25 hours from 23:00 on 3 Dec is 00:00 on 5 Dec: two calendar days, where the raw gap said one */
    expect(elapsedClause(25 * 3_600_000, from)).toBe("2 days");
    expect(elapsedClause(25 * 3_600_000)).toBe("1 day");
    expect(calendarDays(Date.parse("2024-06-30"), at(2026, 11, 4, 12))).toBe(887);
  });
});
