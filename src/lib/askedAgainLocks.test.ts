/**
 * Asked again v1 · Part 6 — THE NAMED CASES, judged by the whole thread-truth lock (I1–I13), and THE IMPORT CHECK.
 *   the 18 Nov thread · a request changed while open · one recorded twice · "I sent it again" · a full asked while a partial
 *   is owed
 * The generated run (threadTruth.test.ts, 3,000 threads, new and old shapes) covers the rest.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { threadTruth } from "./threadTruth";
import { assemble, GEN_NOW } from "./threadTruthGen";
import { requestPicture } from "./requestPicture";
import { planStepEdit } from "./qc1522Write";
import { impliedRungs } from "./impliedRungs";
import { rng } from "./threadTruthGen";
import { type RawActivityDoc } from "./recomputeFields";
import { QueryStatus, type Agent } from "../types";
import type { ParsedQuery } from "../types/smartImport";

const S = QueryStatus;
const at = (y: number, mo: number, d: number, h = 12) => new Date(Date.UTC(y, mo, d, h)).toISOString();
const st = (id: string, status: QueryStatus | string, createdAt: string, extra: Record<string, unknown> = {}): RawActivityDoc =>
  ({ id, data: { type: status, resultingStatus: status, createdAt, queryId: "qn", ...extra } });
const judge = (log: RawActivityDoc[], legacy: Record<string, unknown> = {}) => {
  const g = assemble(0, "qn", log, at(2026, 5, 25), legacy);
  return { g, out: threadTruth({ log: g.log, stored: g.stored, agent: g.agent, feed: g.feed, nowMs: GEN_NOW }) };
};

describe("the named cases agree on every surface", () => {
  it("the 18 Nov thread: a request after a send that named only text, with June's old fields still on the query", () => {
    const { out, g } = judge([st("a0", S.QUERIED, at(2026, 5, 25)),
      st("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] }),
      st("a2", S.PARTIAL_SENT, at(2026, 9, 14), { materials: [{ kind: "sample", unit: "pages", n: 15 }] }),
      st("a3", S.PARTIAL_REQUESTED, at(2026, 10, 18), { askedFor: "test", materialsType: "Other", materialsQuantity: "test", replyNote: "testing" })],
    { materialsRequestedType: "other", materialsRequestedQuantity: "test" });
    expect(out).toEqual([]);
    expect(requestPicture(g.log as never).open).toMatchObject({ kind: "partial", role: "more", mats: [] });
  });

  it("a request changed while open: one request, drawn on its first day, its latest materials", () => {
    const { out, g } = judge([st("a0", S.QUERIED, at(2026, 5, 25)),
      st("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: [{ kind: "sample", unit: "pages", n: 10 }] }),
      st("a2", S.PARTIAL_REQUESTED, at(2026, 6, 4), { materials: [{ kind: "sample", unit: "chapters", n: 3 }], note: "Changed 4 Jul 2026." })]);
    expect(out).toEqual([]);
    const o = requestPicture(g.log as never).open!;
    expect([o.role, o.ids.length, o.mats[0].unit]).toEqual(["changed", 2, "chapters"]);
  });

  it("one request recorded twice on the same day: one request, flagged", () => {
    const { out, g } = judge([st("a0", S.QUERIED, at(2026, 5, 25)), st("a1", S.FULL_REQUESTED, at(2026, 6, 2, 9)), st("a2", S.FULL_REQUESTED, at(2026, 6, 2, 15))]);
    expect(out).toEqual([]);
    expect(requestPicture(g.log as never).open?.twice).toMatchObject({ keepId: "a1", dupId: "a2" });
  });

  it("'I sent it again': the corrected thread still agrees everywhere, with no new step", () => {
    const log = [st("a0", S.QUERIED, at(2026, 5, 25)), st("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28)),
      st("a2", S.PARTIAL_SENT, at(2026, 9, 14), { materials: [{ kind: "sample", unit: "pages", n: 15 }], note: "Partial sent" })];
    const { g } = judge(log);
    const plan = planStepEdit({ uid: "u", q: g.stored, agent: g.agent as Agent, ms: null, existing: log, feed: [], nowMs: GEN_NOW, quietWeeks: 6 },
      { id: "a2", kind: "partial_sent" as never, dayMs: Date.UTC(2026, 11, 10), materials: [{ kind: "sample", unit: "pages", n: 15 }] }, null, true);
    const next = log.map((d) => { const s = plan.set.find((x) => x.path === `queries/qn/activity/${d.id}`); return s ? { id: d.id, data: s.data } : d; });
    expect(next).toHaveLength(log.length);
    expect(judge(next).out).toEqual([]);
  });

  it("a full asked while a partial is owed: the full replaces the open partial (one open request, the full)", () => {
    const { out, g } = judge([st("a0", S.QUERIED, at(2026, 5, 25)), st("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: [{ kind: "sample", unit: "pages", n: 50 }] }),
      st("a2", S.FULL_REQUESTED, at(2026, 6, 10))]);
    expect(out).toEqual([]);
    const p = requestPicture(g.log as never);
    expect(p.requests.filter((r) => r.open).map((r) => r.kind)).toEqual(["full"]);
  });
});

describe("the import check (Smart Import and the template share impliedRungs; the email import writes one rung per record)", () => {
  const STATUSES = Object.values(QueryStatus) as QueryStatus[];
  it("over 2,000 parsed queries: one rung per stage, typed text only ever a note, never a material or askedFor; one open request", () => {
    for (let seed = 1; seed <= 2000; seed++) {
      const r = rng(seed);
      const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
      const timeline = Array.from({ length: Math.floor(r() * 5) }, () => ({ type: pick(STATUSES), date: r() < 0.6 ? `2026-0${1 + Math.floor(r() * 9)}-1${Math.floor(r() * 9)}` : null, ...(r() < 0.4 ? { note: "asked for 50pp" } : {}) }));
      const q = { status: pick(STATUSES), sentDate: r() < 0.7 ? "2026-01-05" : null, timeline } as unknown as ParsedQuery;
      const rungs = impliedRungs(q);
      const seen = new Set<string>();
      for (const g of rungs) { expect(seen.has(g.status), `seed ${seed}: ${g.status} twice`).toBe(false); seen.add(g.status); }
      for (const g of rungs as unknown as Record<string, unknown>[]) for (const k of ["materials", "askedFor", "materialsType"]) expect(k in g, `seed ${seed}: ${k}`).toBe(false);
      const pic = requestPicture(rungs.map((g, i) => ({ id: `r${i}`, resultingStatus: g.status, createdAt: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(), ...(g.note ? { note: g.note } : {}) })));
      expect(pic.requests.filter((x) => x.open).length).toBeLessThanOrEqual(1);
      expect(pic.requests.every((x) => x.mats.length === 0), `seed ${seed}: an import note read as asked`).toBe(true);
    }
  });
});
