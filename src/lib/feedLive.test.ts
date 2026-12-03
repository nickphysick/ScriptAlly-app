/**
 * FEED LIVE v1 — the activity feed shows what the writer did, in the order they did it, the moment they do it.
 *
 * Step 0's red-before cases (6a–6d), against `feedEntries` itself. Each first proves its population is non-zero
 * (the same row, moved where the old code would show it, IS in the feed), so a red is about time, never an empty input.
 */
import { describe, it, expect } from "vitest";
import { feedEntries, sayText, type FeedEntry } from "./dashFeed";
import { ActivityType, QueryStatus, type Activity, type Agent, type Manuscript, type Query } from "../types";

/* Thursday 3 December 2026, local time */
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m, 0, 0);
const noon = (d: number) => at(d, 12);

const agent = { id: "ag1", userId: "u", name: "Anna Lindqvist", agency: "Lindqvist Literary" } as unknown as Agent;
const ms = { id: "ms1", userId: "u", title: "Tidewrack" } as unknown as Manuscript;
const query = (sent: Date) => ({
  id: "q1", userId: "u", agentId: "ag1", manuscriptId: "ms1", status: QueryStatus.QUERIED, dateSent: sent.toISOString(),
}) as unknown as Query;

const act = (over: Partial<Activity> & { recordedAt?: string }): Activity => ({
  id: "a1", userId: "u", queryId: "", manuscriptId: "", activityType: ActivityType.STATUS_CHANGED,
  description: "", date: "", details: "", ...over,
}) as Activity;

const run = (activities: Activity[], now: Date, queries: Query[] = []): FeedEntry[] =>
  feedEntries({ activities, queries, agents: [agent], manuscripts: [ms], now, seenAt: null });

const agentAdded = (date: Date, extra: Partial<Activity> & { recordedAt?: string } = {}) => act({
  id: "act-added-agent-ag1", activityType: ActivityType.AGENT_ADDED, description: "Added Anna Lindqvist at Lindqvist Literary",
  subjectName: "Anna Lindqvist", subjectAgency: "Lindqvist Literary", subjectId: "ag1", date: date.toISOString(), ...extra,
});

const querySent = (date: Date, extra: Partial<Activity> & { recordedAt?: string } = {}) => act({
  id: "a-sent", queryId: "q1", manuscriptId: "ms1", activityType: ActivityType.STATUS_CHANGED,
  resultingStatus: QueryStatus.QUERIED, eventKey: "query_sent", date: date.toISOString(), ...extra,
});

const nudge = (date: Date, extra: Partial<Activity> & { recordedAt?: string } = {}) => act({
  id: "a-nudge", queryId: "q1", manuscriptId: "ms1", activityType: ActivityType.NUDGE_SENT, eventKey: "nudge_sent",
  date: date.toISOString(), ...extra,
});

describe("Feed live v1 · 6a — an event written after the page mounted is in the feed", () => {
  it("an Agent Added row dated one minute after `now` shows", () => {
    const now = at(3, 15, 0);
    /* population: the same row a minute BEFORE now is in the feed */
    expect(run([agentAdded(new Date(now.getTime() - 60_000))], now)).toHaveLength(1);
    const rows = run([agentAdded(new Date(now.getTime() + 60_000), { recordedAt: new Date(now.getTime() + 60_000).toISOString() })], now);
    expect(rows.map((r) => r.id)).toEqual(["act-added-agent-ag1"]);
  });
});

describe("Feed live v1 · 6b — a query logged for today before noon shows at once", () => {
  it("a query-sent row dated today 12:00, with `now` at 09:00, shows under Today", () => {
    const now = at(3, 9, 0);
    const q = query(noon(3));
    /* population: the same row dated an hour before now is in the feed */
    expect(run([querySent(at(3, 8))], now, [q])).toHaveLength(1);
    const rows = run([querySent(noon(3), { recordedAt: at(3, 8, 59).toISOString() })], now, [q]);
    expect(rows.map((r) => r.dayLabel)).toEqual(["Today"]);
  });
});

describe("Feed live v1 · 6c — the row's clock is when the writer logged it", () => {
  it("a nudge logged at 21:03 for today reads 9:03pm, not 12:00pm", () => {
    const now = at(3, 21, 5);
    const q = query(at(1, 12));
    const rows = run([nudge(noon(3), { recordedAt: at(3, 21, 3).toISOString() })], now, [q]);
    /* population: the row is there */
    expect(rows).toHaveLength(1);
    expect(rows[0].time).toBe("9:03pm");
  });
});

describe("Feed live v1 · 6d — a query logged today for five days ago sits under Today", () => {
  it("logged today at 21:03 for Sat 28 Nov: in Today's group, its time 9:03pm", () => {
    const now = at(3, 21, 5);
    const q = query(new Date(2026, 10, 28, 12));
    const rows = run([querySent(new Date(2026, 10, 28, 12), { recordedAt: at(3, 21, 3).toISOString() })], now, [q]);
    /* population: the row is there */
    expect(rows).toHaveLength(1);
    expect(rows[0].dayLabel).toBe("Today");
    expect(rows[0].time).toBe("9:03pm");
  });
});

/* ── Phase 2: the feed runs on the logged time, and the clock moves ──────────────────────────────────────────────── */
import { dayHeading } from "./dashF1Feed";
import { foldAgentBursts } from "./feedHouse";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("Feed live v1 · Phase 2 — placement is feedAt", () => {
  it("with the clock moved past midnight, yesterday's Today group reads Yesterday", () => {
    const a = nudge(noon(3), { recordedAt: at(3, 21, 3).toISOString() });
    const q = query(at(1, 12));
    const before = run([a], at(3, 23, 59), [q]);
    expect(before[0].dayLabel).toBe("Today");
    expect(dayHeading(new Date(2026, 11, 3).getTime(), at(3, 23, 59)).first).toBe("Today");
    const after = run([a], at(4, 0, 1), [q]);
    expect(after[0].dayLabel).toBe("Yesterday");
    expect(dayHeading(new Date(2026, 11, 3).getTime(), at(4, 0, 1)).first).toBe("Yesterday");
  });

  it("newest LOGGED first: a query logged after a nudge sits above it, whatever their real days", () => {
    const q = query(new Date(2026, 10, 28, 12));
    const rows = run([
      nudge(noon(3), { recordedAt: at(3, 10).toISOString() }),
      querySent(new Date(2026, 10, 28, 12), { recordedAt: at(3, 11).toISOString() }),
    ], at(3, 12), [q]);
    expect(rows.map((r) => r.id)).toEqual(["a-sent", "a-nudge"]);
  });

  it("a row with no recordedAt is placed by its date, as before (imports, older rows)", () => {
    const rows = run([agentAdded(at(2, 9, 30))], at(3, 12));
    expect(rows[0].dayLabel).toBe("Yesterday");
    expect(rows[0].time).toBe("9:30am");
  });

  it("an old row with no recordedAt dated exactly noon shows no clock; one a millisecond off keeps its clock", () => {
    const q = query(at(1, 12));
    expect(run([nudge(noon(2))], at(3, 12), [q])[0].time).toBe("");
    expect(run([nudge(new Date(noon(2).getTime() + 1))], at(3, 12), [q])[0].time).toBe("12:00pm");
    /* a logged row at noon exactly is a real time */
    expect(run([nudge(noon(2), { recordedAt: noon(3).toISOString() })], at(3, 13), [q])[0].time).toBe("12:00pm");
  });

  it("the window's upper bound is the end of today: tomorrow is not shown", () => {
    expect(run([agentAdded(at(4, 0, 0, ), { recordedAt: at(4, 0, 0).toISOString() })], at(3, 23, 0))).toHaveLength(0);
    expect(run([agentAdded(at(3, 23, 59), { recordedAt: at(3, 23, 59).toISOString() })], at(3, 9, 0))).toHaveLength(1);
  });

  it("the window's lower bound reads feedAt: a row logged today for a day before the window still shows", () => {
    const q = query(new Date(2026, 6, 1, 12));
    const rows = feedEntries({ activities: [querySent(new Date(2026, 6, 1, 12), { recordedAt: at(3, 9).toISOString() })], queries: [q], agents: [agent], manuscripts: [ms], now: at(3, 10), seenAt: null, from: new Date(2026, 10, 27).getTime() });
    expect(rows).toHaveLength(1);
  });

  it("isNew reads feedAt", () => {
    const q = query(at(1, 12));
    const rows = feedEntries({ activities: [nudge(noon(1), { recordedAt: at(3, 9).toISOString() })], queries: [q], agents: [agent], manuscripts: [ms], now: at(3, 10), seenAt: at(2, 12).getTime() });
    expect(rows[0].isNew).toBe(true);
  });

  it("the agent burst reads feedAt: two saves logged five minutes apart fold, whatever their dates", () => {
    const upd = (id: string, date: Date, rec: Date, changed: string[]) => act({
      id, activityType: ActivityType.AGENT_UPDATED, subjectName: "Anna Lindqvist", subjectAgency: "Lindqvist Literary",
      changed, date: date.toISOString(), recordedAt: rec.toISOString(),
    });
    const folded = foldAgentBursts([upd("u1", at(1, 8), at(3, 10, 0), ["fit"]), upd("u2", at(2, 8), at(3, 10, 5), ["wishlist"])]);
    expect(folded.map((a) => a.id)).toEqual(["u2"]);
  });

  it("the elapsed clause measures real dates, not the logged time", () => {
    const q = query(new Date(2026, 9, 6, 12));
    const n = nudge(new Date(2026, 11, 1, 12), { recordedAt: at(3, 21, 3).toISOString() });
    const rows = run([n], at(3, 21, 5), [q]);
    expect(sayText(rows[0].say)).toMatch(/, 8 weeks after you queried|, 56 days after you queried/);
  });
});

describe("Feed live v1 · Phase 2 — the moving clock, from the source", () => {
  const code = (p: string) => readFileSync(resolve(__dirname, "../..", p), "utf8");
  it("Dash58 has no mount-time clock; it uses useMinuteClock, and the `now` prop still wins", () => {
    const d = code("src/components/dashboard/v58/Dash58.tsx");
    expect(d).not.toMatch(/mountedAt/);
    expect(d).toMatch(/const ticking = useMinuteClock\(activities\);\s*\n\s*const now = nowProp \?\? ticking;/);
  });
  it("the hook re-reads on the signal, each minute, and on return to the tab, and holds the minute", () => {
    const h = code("src/lib/useMinuteClock.ts");
    expect(h).toMatch(/\}, \[signal\]\);/);
    expect(h).toMatch(/setTimeout\(/);
    expect(h).toMatch(/visibilitychange/);
    expect(h).toMatch(/useMemo\(\(\) => new Date\(minute\), \[minute\]\)/);
  });
  it("no surface keeps a copy: every feed reads feedEntries, and \"Show earlier\" reads feedAt", () => {
    for (const p of ["src/components/dashboard/f1/F1Feed.tsx", "src/components/dashboard/v58/Dash58Feed.tsx"]) {
      expect(code(p), p).toMatch(/const t = feedAt\(a\)/);
      expect(code(p), p).not.toMatch(/honestDates/);
    }
    expect(code("src/components/phone/v5/TodayV5.tsx")).toMatch(/useMinuteClock\(activities\)/);
  });
});

describe("Feed live v1 · Phase 2 — an open card with no clock", () => {
  it("an old Full requested row dated exactly noon, with no recordedAt, opens with no time", async () => {
    const { drawerEvents } = await import("./dashFeedDrawer");
    const { f1Days } = await import("./dashF1Feed");
    const q = { ...query(at(1, 12)), status: QueryStatus.FULL_REQUESTED } as unknown as Query;
    const a = act({ id: "a-full", queryId: "q1", manuscriptId: "ms1", resultingStatus: QueryStatus.FULL_REQUESTED, date: noon(2).toISOString() });
    const entries = run([a], at(3, 12), [q]);
    expect(entries).toHaveLength(1);
    expect(entries[0].noClock).toBe(true);
    const day = f1Days(drawerEvents(entries, []), "all", { queries: [q], agents: [agent], manuscripts: [ms], qcRows: [], userName: "Bea", now: at(3, 12) });
    const item = day[0].items[0] as { type: string; time: string };
    expect(item.type).toBe("big");
    expect(item.time).toBe("");
  });
});
