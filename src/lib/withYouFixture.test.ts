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
import { WY1_EDGE_NEITHER_BEFORE, WY1_EXPECT, WY1_NEVER_BACK, WY1_STATES, wy1Fixture } from "../../tests/e2e/withYouFixture.mjs";

const NOW = new Date(2026, 10, 28, 15).getTime();
type Doc = [string, Record<string, unknown>];
const load = (state: string) => {
  const fx = wy1Fixture(state, "u1", NOW) as unknown as { agents: Doc[]; queries: Doc[] };
  return { agents: fx.agents.map(([, a]) => a as unknown as Agent), queries: fx.queries.map(([, q]) => q as unknown as Query) };
};
const SEND = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED]);

describe("With you + Expected back v1 — the e2e fixture, dry-run", () => {
  for (const state of WY1_STATES as string[]) {
    const want = (WY1_EXPECT as unknown as Record<string, { you: string[]; back: [string, number][]; total: number; neither: string[] }>)[state];
    it(`${state}: With you's tasks, Expected back's rows and its count`, () => {
      const { agents, queries } = load(state);
      const rows = buildQcRows(queries, agents, [], NOW);
      /* v1.1 — the task engine's rule with the cards' reply-by date, as db.tsx passes it */
      const exp = (id: string) => rows.find((r) => r.id === id)!.expectedMs;
      const task = (q: Query) => replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW, undefined, { expectedMs: exp(q.id) });
      const you = queries.filter((q) => SEND.has(q.status) || task(q) !== "none").map((q) => q.id).sort();
      expect(you).toEqual(want.you);
      for (const id of (want as { nudge?: string[] }).nudge ?? []) expect(task(queries.find((q) => q.id === id)!), id).toBe("nudge");
      const back = expectedBack(rows, NOW, new Set(you));
      expect(back.items.map((x) => [x.r.id, x.d])).toEqual(want.back);
      expect(back.total).toBe(want.total);
      /* in neither card: not a task, not a row (past five rows, the rest are counted in the head) */
      const ids = new Set([...you, ...back.items.map((x) => x.r.id)]);
      for (const id of want.neither) expect(ids.has(id), id).toBe(false);
      /* v1.1 — every open query waiting on the agent with a date inside the window is in exactly one card */
      const waiting = rows.filter((r) => r.court === "agent" && r.expectedMs != null && r.expectedMs <= NOW + 42 * 86_400_000).map((r) => r.id);
      for (const id of waiting) if (back.total <= back.items.length) expect([you.includes(id), back.items.some((x) => x.r.id === id)].filter(Boolean).length, id).toBe(1);
      /* nothing for housekeeping to raise, and every agent queried, so With you holds the tasks alone */
      for (const a of agents) expect(agentGaps(a, { hasReopenTask: false }, []), a.id).toEqual([]);
    });
  }
  it("the red-before, on paper: before v1.1 the task engine read no cards' date, so these edge queries raised nothing — past their date, they were in neither card", () => {
    const { agents, queries } = load("edge");
    const rows = buildQcRows(queries, agents, [], NOW);
    for (const id of WY1_EDGE_NEITHER_BEFORE as string[]) {
      expect(rows.find((r) => r.id === id)!.expectedMs! < NOW, id).toBe(true);
      expect(replyTaskFor(queries.find((q) => q.id === id)!, agents.find((a) => a.id === `${id}-ag`), NOW), id).toBe("none");
    }
    const backIds = Object.values(WY1_EXPECT as unknown as Record<string, { back: [string, number][] }>).flatMap((w) => w.back.map(([id]) => id));
    for (const id of WY1_NEVER_BACK as string[]) expect(backIds, id).not.toContain(id);
  });
});
