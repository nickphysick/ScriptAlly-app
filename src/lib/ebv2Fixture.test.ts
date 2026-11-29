/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2 — the e2e fixture (tests/e2e/ebv2Fixture.mjs), dry-run through the real derivation before it is
 * written: Expected back's rows, captions and policies through buildQcRows → expectedBack; the reply tasks through the
 * task engine's rule as db.tsx calls it (the cards' reply-by date); the Query Centre's close rule through stampRows.
 */
import { describe, it, expect } from "vitest";
import type { Agent, Query } from "../types";
import { buildQcRows } from "./qcSummary";
import { expectedBack } from "./comingUp";
import { replyTaskFor } from "./taskPrecedence";
import { stampRows } from "./queryState";
import { agentGaps } from "./contactHousekeeping";
import { EB2_EXPECT, EB2_MS, EB2_PAST, eb2Fixture } from "../../tests/e2e/ebv2Fixture.mjs";

const NOW = new Date(2026, 10, 29, 15).getTime();
type Doc = [string, Record<string, unknown>];
const fx = eb2Fixture("u1", NOW) as unknown as { agents: Doc[]; queries: Doc[] };
const agents = fx.agents.map(([, a]) => a as unknown as Agent);
const all = fx.queries.map(([, q]) => q as unknown as Query);

describe("Expected back v2 — the e2e fixture, dry-run", () => {
  for (const m of ["A", "B"] as const) {
    it(`manuscript ${m}: Expected back's rows, captions and policies`, () => {
      const queries = all.filter((q) => q.manuscriptId === (EB2_MS as Record<string, string>)[m]);
      const rows = buildQcRows(queries, agents, [], NOW);
      const exp = (id: string) => rows.find((r) => r.id === id)!.expectedMs;
      const you = queries.filter((q) => replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW, undefined, { expectedMs: exp(q.id) }) !== "none").map((q) => q.id);
      const back = expectedBack(rows, NOW, new Set(you), agents);
      expect(back.items.map((x) => [x.r.id, x.d, ...x.cap, x.pol])).toEqual((EB2_EXPECT as Record<string, unknown[]>)[m]);
      expect(back.total).toBe(back.items.length);
    });
  }
  it("the two queries 14 days past: close for no reply means no, the nudge for replies to everyone — task and Query Centre", () => {
    const queries = all.filter((q) => q.manuscriptId === EB2_MS.B);
    const rows = buildQcRows(queries, agents, [], NOW);
    const task = (id: string) => { const q = queries.find((x) => x.id === id)!; return replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW, undefined, { expectedMs: rows.find((r) => r.id === id)!.expectedMs }); };
    expect(task(EB2_PAST.close)).toBe("close");
    expect(task(EB2_PAST.nudge)).toBe("nudge");
    const st = stampRows(rows, agents, { quietWeeks: 4, nowMs: NOW });
    const s = (id: string) => st.find((r) => r.id === id)!;
    expect([s(EB2_PAST.close).qs, s(EB2_PAST.close).closeLeads]).toEqual(["quiet", true]);
    expect([s(EB2_PAST.nudge).qs, s(EB2_PAST.nudge).closeLeads]).toEqual(["nudge", false]);
    /* every other query has no task: With you holds exactly these two on B, nothing on A */
    for (const q of all) if (q.id !== EB2_PAST.close && q.id !== EB2_PAST.nudge) {
      const r = buildQcRows([q], agents, [], NOW)[0];
      expect(replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW, undefined, { expectedMs: r.expectedMs }), q.id).toBe("none");
    }
  });
  it("nothing for housekeeping to raise", () => {
    for (const a of agents) expect(agentGaps(a, { hasReopenTask: false }, []), a.id).toEqual([]);
  });
});
