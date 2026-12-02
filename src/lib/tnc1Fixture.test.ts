/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 — the e2e fixture (tests/e2e/tnc1Fixture.mjs), dry-run through the real rule before it is
 * written: the task engine and the Query Centre's stamped row both ask for what the fixture says, for all six.
 */
import { describe, expect, it } from "vitest";
import type { Agent, Query } from "../types";
import { buildQcRows } from "./qcSummary";
import { stampRows } from "./queryState";
import { replyTaskFor } from "./taskPrecedence";
import { TNC_ROWS, tncFixture } from "../../tests/e2e/tnc1Fixture.mjs";

const NOW = new Date(2026, 11, 2, 15).getTime();
type Doc = [string, Record<string, unknown>];
const fx = tncFixture("u1", NOW) as unknown as { agents: Doc[]; queries: Doc[] };
const agents = fx.agents.map(([, a]) => a as unknown as Agent), queries = fx.queries.map(([, q]) => q as unknown as Query);

describe("To-do nudge or close v1 — the e2e fixture, dry-run", () => {
  it("each query asks for its fixture's answer, on the task and in the Query Centre", () => {
    const rows = stampRows(buildQcRows(queries, agents, [], NOW), agents, { quietWeeks: 4, nowMs: NOW });
    const got = (TNC_ROWS as unknown as [string][]).map(([id]) => {
      const q = queries.find((x) => x.id === id)!, r = rows.find((x) => x.id === id)!;
      return [id, replyTaskFor(q, agents.find((a) => a.id === q.agentId), NOW, undefined, { expectedMs: r.expectedMs })];
    });
    expect(got).toEqual((TNC_ROWS as unknown as [string, unknown, string][]).map((x) => [x[0], x[2]]));
  });
});
