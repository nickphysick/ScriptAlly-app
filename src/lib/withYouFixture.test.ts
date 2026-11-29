/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "With you" + "Expected back" v1 — the e2e fixture, dry-run through the real derivation before anything is
 * written (docs/decisions/testing-measurement.md): Expected back through buildQcRows → expectedBack; the reply tasks
 * through `replyTaskFor` (the adapter the task engine's rule is); the send-by tasks are the statuses' own (db.tsx raises
 * one for every Partial or Full Requested); housekeeping through `agentGaps`. The rendered page is measured in
 * tests/e2e/dashWithYou.measure.ts.
 */
import { describe, it, expect } from "vitest";
import { QueryStatus, type Agent, type Query } from "../types";
import { buildQcRows } from "./qcSummary";
import { expectedBack } from "./comingUp";
import { replyTaskFor } from "./taskPrecedence";
import { agentGaps } from "./contactHousekeeping";
import { WY1_EXPECT, WY1_NEVER_BACK, WY1_STATES, wy1Fixture } from "../../tests/e2e/withYouFixture.mjs";

const NOW = new Date(2026, 10, 28, 15).getTime();
type Doc = [string, Record<string, unknown>];
const load = (state: string) => {
  const fx = wy1Fixture(state, "u1", NOW) as unknown as { agents: Doc[]; queries: Doc[] };
  return { agents: fx.agents.map(([, a]) => a as unknown as Agent), queries: fx.queries.map(([, q]) => q as unknown as Query) };
};
const SEND = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED]);

describe("With you + Expected back v1 — the e2e fixture, dry-run", () => {
  for (const state of WY1_STATES as string[]) {
    const want = (WY1_EXPECT as unknown as Record<string, { you: string[]; back: [string, number][]; total: number; more: [number, number] | null; neither: string[] }>)[state];
    it(`${state}: With you's tasks, Expected back's rows, its count and its more line`, () => {
      const { agents, queries } = load(state);
      const you = queries.filter((q) => {
        if (SEND.has(q.status)) return true;
        return replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW) !== "none";
      }).map((q) => q.id).sort();
      expect(you).toEqual(want.you);
      const back = expectedBack(buildQcRows(queries, agents, [], NOW), NOW, new Set(you));
      expect(back.items.map((x) => [x.r.id, x.d])).toEqual(want.back);
      expect(back.total).toBe(want.total);
      expect(back.more ? [back.more.n, back.more.d] : null).toEqual(want.more);
      /* in neither card: not a task, not a row */
      const ids = new Set([...you, ...back.items.map((x) => x.r.id), ...(back.total > back.items.length ? ["(more)"] : [])]);
      for (const id of want.neither) expect(ids.has(id), id).toBe(false);
      /* nothing for housekeeping to raise, and every agent queried, so With you holds the tasks alone */
      for (const a of agents) expect(agentGaps(a, { hasReopenTask: false }, []), a.id).toEqual([]);
    });
  }
  it("the gap query is past its reply date on Birds-eye's clock and raises no task yet (NUDGE_GRACE_DAYS)", () => {
    const { agents, queries } = load("week");
    const gap = buildQcRows(queries, agents, [], NOW).find((r) => r.id === "wy1-q-gap")!;
    expect(gap.expectedMs! < NOW).toBe(true);
    expect(replyTaskFor(queries.find((q) => q.id === "wy1-q-gap")!, agents.find((a) => a.id === "wy1-q-gap-ag"), NOW)).toBe("none");
    expect(WY1_NEVER_BACK).toContain("wy1-q-gap");
  });
});
