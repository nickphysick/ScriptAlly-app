/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard "Coming up" v1 — the e2e fixture dry-run through the real derivation (buildQcRows → comingUp), so the
 * measurement's seeded states are proven before anything is written (docs/decisions/testing-measurement.md).
 */
import { describe, it, expect } from "vitest";
import type { Agent, Query } from "../types";
import { buildQcRows } from "./qcSummary";
import { expectedBack } from "./comingUp";
import { rowSegs } from "./birdsWorld";
import { CU1_EMPTY, CU1_EXPECT, CU1_MS, cu1Fixture } from "../../tests/e2e/comingUpFixture.mjs";

const NOW = new Date(2026, 10, 28, 15).getTime();
type Doc = [string, Record<string, unknown>];
const fx = cu1Fixture("u1", NOW) as unknown as { agents: Doc[]; queries: Doc[] };
const agents = fx.agents.map(([, a]) => a as unknown as Agent);
const qs = (ms: string) => fx.queries.map(([, q]) => q as unknown as Query).filter((q) => q.manuscriptId === ms);

describe("Coming up v1 — the e2e fixture, dry-run", () => {
  it("cu1-ms gives the replies the measurement asserts, soonest first (v1.1: the week-past date first); send-bys and no-date stay out", () => {
    const got = expectedBack(buildQcRows(qs(CU1_MS), agents, [], NOW), NOW, new Set()).items;
    expect(got.map((x) => ({ id: x.r.id, d: x.d, verb: x.verb, when: x.when, fade: x.r.ev[0].d < -14 }))).toEqual(CU1_EXPECT);
    /* the branches: a stage change inside the window, a page mark inside it; v1.1: the past date hatched, with the "!" */
    const segs = got.map((x) => rowSegs(x.r, 42));
    expect(segs[0].some((g) => g.k === "past" && g.mark)).toBe(true);
    expect(segs.slice(1).some((s) => s.some((g) => g.k === "past"))).toBe(false);
    expect(got.some((x) => x.r.ev.some((e, i) => i > 0 && e.d > -14))).toBe(true);
  });
  it("cu1-empty has a query and nothing with a date: the empty state", () => {
    expect(qs(CU1_EMPTY).length).toBe(1);
    expect(expectedBack(buildQcRows(qs(CU1_EMPTY), agents, [], NOW), NOW, new Set()).items).toEqual([]);
  });
});
