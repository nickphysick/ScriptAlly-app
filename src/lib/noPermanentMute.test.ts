/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 · Phase 4 — NO MORE PERMANENT MUTES. Nothing writes `MUTED_UNTIL` (the year-3000 "don't ask
 * again"); a nudge logged with no check-back date is a dated hold (the agent's reply time from the nudge, or six weeks);
 * a flag that still carries an old mute is set aside, dated today, and shows in the set-aside list with its date.
 */
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { QueryStatus, type Agent, type Query, type TaskFlag } from "../types";
import { buildNudgeWrites, nudgeHoldISO, NUDGE_HOLD_WEEKS } from "./logNudge";
import { MUTED_UNTIL, buildTaskFlagFromDismissed, oldMuteKeys } from "./taskFlags";
import { setAsideItems } from "./taskSettings";

const SRC = new URL("..", import.meta.url).pathname;
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
});
/** a write of the mute: a field set to it, a ternary choosing it, or a dismissal asked to be permanent */
const WRITES = [/[?:]\s*MUTED_UNTIL\b/, /dismissTask\([^)]*"permanent"/, /dismissType:\s*"permanent",/];

describe("nothing writes MUTED_UNTIL", () => {
  it("no source file writes the permanent mute (types.ts keeps the legacy dismissedTasks type it reads)", () => {
    const hits = files(SRC).flatMap((f) => {
      const src = readFileSync(f, "utf8");
      return WRITES.filter((re) => re.test(src)).map((re) => `${f.replace(SRC, "")} ${re}`);
    });
    expect(hits).toEqual([]);
  });
  it("the scan reaches the files that used to write it (it is not looking at nothing)", () => {
    const names = files(SRC).map((f) => f.replace(SRC, ""));
    for (const n of ["lib/db.tsx", "lib/logNudge.ts", "lib/taskFlags.ts", "components/Queries.tsx", "components/TasksPopover.tsx", "components/todo/ToDoPage.tsx", "components/Dashboard.tsx"]) expect(names).toContain(n);
    expect(names.length).toBeGreaterThan(500);
  });
});

describe("a nudge with no check-back date is a dated hold", () => {
  const q = { id: "q1", manuscriptId: "m", status: QueryStatus.QUERIED } as Query;
  const EVENT = "2026-12-02T12:00:00.000Z";
  it("the agent's reply time, counted from the nudge", () => {
    const w = buildNudgeWrites(q, { id: "a", name: "Ana", responseTimeWeeks: 8 } as Agent, { eventDate: EVENT }, new Date(EVENT));
    expect(w.dismissal).toMatchObject({ dismissType: "custom date", resurfaceDate: new Date(Date.parse(EVENT) + 8 * 7 * 86_400_000).toISOString() });
    expect(w.queryUpdates.nudgeDate).toBeUndefined();
  });
  it("six weeks where no reply time is saved", () => {
    expect(NUDGE_HOLD_WEEKS).toBe(6);
    const w = buildNudgeWrites(q, { id: "a", name: "Ana" } as Agent, { eventDate: EVENT }, new Date(EVENT));
    expect(w.dismissal.resurfaceDate).toBe(new Date(Date.parse(EVENT) + 42 * 86_400_000).toISOString());
    expect(nudgeHoldISO(null, EVENT)).toBe(w.dismissal.resurfaceDate);
  });
  it("a check-back date is still the day it comes back", () => {
    const w = buildNudgeWrites(q, null, { eventDate: EVENT, checkBackDate: "2026-12-20" }, new Date(EVENT));
    expect(w.dismissal.resurfaceDate).toBe(new Date("2026-12-20").toISOString());
  });
});

describe("an old mute is set aside, dated today, and listed", () => {
  const NOW = Date.parse("2026-12-02T12:00:00.000Z");
  const muted = { id: "nudge_overdue__q_q1", userId: "u", taskType: "nudge_overdue", queryId: "q1", snoozeCount: 1, snoozedUntil: MUTED_UNTIL } as TaskFlag;
  const agentMute = { id: "data_quality_poor__a_a1", userId: "u", taskType: "data_quality_poor", agentId: "a1", snoozeCount: 1, snoozedUntil: MUTED_UNTIL } as TaskFlag;
  it("the old mutes are found, by their keys; a resolved one and an ordinary snooze are not", () => {
    const snooze = { ...muted, id: "x", queryId: "q2", snoozedUntil: "2026-12-20T00:00:00.000Z" } as TaskFlag;
    const done = { ...muted, id: "y", queryId: "q3", resolvedAt: "2026-11-01T00:00:00.000Z" } as TaskFlag;
    expect(oldMuteKeys([muted, agentMute, snooze, done])).toEqual([{ taskType: "nudge_overdue", queryId: "q1" }, { taskType: "data_quality_poor", agentId: "a1" }]);
  });
  it("once set aside it is in the set-aside list with today's date and Bring back clears that one field", () => {
    const at = new Date(NOW).toISOString();
    const aside = { ...muted, snoozedUntil: undefined, skippedAt: at } as TaskFlag;
    const items = setAsideItems(null, [aside], [{ id: "a", name: "Ana Duarte" } as Agent], [{ id: "q1", agentId: "a" } as Query], NOW, []);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "dismiss", at, restore: { patch: { skippedAt: null } } });
    expect(items[0].legacy).toBeUndefined();
  });
  it("a legacy dismissedTasks 'permanent' migrates as set aside, never the mute", () => {
    const f = buildTaskFlagFromDismissed({ taskType: "nudge_overdue", relatedRecordId: "q1", dismissType: "permanent", dismissedDate: "2026-01-01" } as never, "u", "2026-12-02T12:00:00.000Z");
    expect(f.snoozedUntil).toBeUndefined();
    expect(f.skippedAt).toBe("2026-12-02T12:00:00.000Z");
  });
  it("the provider sets them aside on load, through oldMuteKeys (read from source)", () => {
    const db = readFileSync(new URL("./db.tsx", import.meta.url), "utf8");
    expect(db).toContain("for (const key of oldMuteKeys(taskFlags)) void upsertTaskFlag(key, { snoozedUntil: null, skippedAt: at });");
  });
});
