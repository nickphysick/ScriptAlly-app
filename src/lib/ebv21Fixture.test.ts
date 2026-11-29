/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2.1 — the e2e fixture (tests/e2e/ebv21Fixture.mjs), dry-run through the real rule before it is written:
 * the task engine and the Query Centre's stamped row must both ask for what the fixture says, for all six queries.
 */
import { describe, expect, it } from "vitest";
import type { Agent, Query } from "../types";
import { buildQcRows } from "./qcSummary";
import { stampRows } from "./queryState";
import { replyTaskFor } from "./taskPrecedence";
import { agentGaps } from "./contactHousekeeping";
import { EB21_ROWS, eb21Fixture, eb21Ms } from "../../tests/e2e/ebv21Fixture.mjs";

const NOW = new Date(2026, 10, 29, 15).getTime();
type Doc = [string, Record<string, unknown>];
const fx = eb21Fixture("u1", NOW) as unknown as { agents: Doc[]; queries: Doc[] };
const agents = fx.agents.map(([, a]) => a as unknown as Agent), queries = fx.queries.map(([, q]) => q as unknown as Query);

describe("Expected back v2.1 — the e2e fixture, dry-run", () => {
  it("each query asks for its fixture's answer, on the task and in the Query Centre", () => {
    const live = queries.filter((q) => q.status !== "Rejected");
    const rows = stampRows(buildQcRows(live, agents, [], NOW), agents, { quietWeeks: 4, nowMs: NOW });
    const got = (EB21_ROWS as unknown as [string][]).map(([id]) => {
      const q = queries.find((x) => x.id === id)!, r = rows.find((x) => x.id === id)!;
      const task = replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW, undefined, { expectedMs: r.expectedMs });
      return [id, task, r.closeLeads ? "close" : r.qs === "nudge" ? "nudge" : r.qs];
    });
    expect(got).toEqual((EB21_ROWS as unknown as [string, unknown, unknown, unknown, unknown, unknown, string][]).map((x) => [x[0], x[6], x[6]]));
  });
  it("each query is its manuscript's only task: the other agents are closed there", () => {
    for (const [id] of EB21_ROWS as unknown as [string][]) {
      const onMs = queries.filter((q) => q.manuscriptId === eb21Ms(id));
      expect(onMs.length, id).toBe(EB21_ROWS.length);
      expect(onMs.filter((q) => q.status !== "Rejected").map((q) => q.id), id).toEqual([id]);
      expect(new Set(onMs.map((q) => q.agentId)).size, id).toBe(agents.length);
    }
  });
  it("nothing for housekeeping to raise", () => {
    for (const a of agents) expect(agentGaps(a, { hasReopenTask: false }, []), a.id).toEqual([]);
  });
});
