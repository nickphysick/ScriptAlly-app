/**
 * Thread edit v1 · check g — changing an open request's materials by the pencil (planRequestEdit) and by the journey's
 * "Changed what they want" (planRecord over the open request) stores the same shape: the same step, the same materials,
 * the same "Changed {date}." note, its first date kept, no second step and no feed line.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { planRecord } from "./qc152Write";
import { planRequestEdit } from "./qc1522Write";
import { type RawActivityDoc } from "./recomputeFields";
import { QueryStatus, type Agent, type Manuscript, type Query } from "../types";

const S = QueryStatus;
const at = (y: number, mo: number, d: number) => new Date(y, mo, d, 12).getTime();
const NOW = at(2026, 11, 14);
const agent = { id: "ag1", userId: "u", name: "Greg Hall", agency: "Hall & Co" } as unknown as Agent;
const ms = { id: "ms1", userId: "u", title: "Tidewrack" } as unknown as Manuscript;
const q = (status: QueryStatus): Query => ({ id: "q1", userId: "u", agentId: "ag1", manuscriptId: "ms1", status, dateSent: "2026-06-25" } as unknown as Query);
const step = (id: string, status: QueryStatus, ms_: number, extra: Record<string, unknown> = {}): RawActivityDoc =>
  ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(ms_).toISOString(), note: `${status}`, ...extra } });
const P30 = [{ kind: "sample", unit: "pages", n: 30 }, { kind: "synopsis" }];
const NEXT = [{ kind: "sample", unit: "chapters", n: 3 }, { kind: "other", name: "Author bio", text: "Author bio" }];
const log = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: P30, replyNote: "Loved it" })];
const ctx = { uid: "u", q: q(S.PARTIAL_REQUESTED), agent, ms, existing: log, feed: [] as RawActivityDoc[], nowMs: NOW, quietWeeks: 6 };

describe("thread edit v1 · g — the pencil and the journey store the same shape", () => {
  const journey = planRecord(ctx, "partial_req", NOW, NEXT as never);
  const pencil = planRequestEdit(ctx, { id: "a1", kind: "partial_req", dayMs: at(2026, 5, 28), materials: NEXT as never }, P30 as never, "Loved it");
  it("both write the open request's own step and nothing else", () => {
    expect(journey.set.map((s) => s.path)).toEqual(["queries/q1/activity/a1"]);
    expect(pencil.set.map((s) => s.path)).toEqual(["queries/q1/activity/a1"]);
  });
  it("the stored step is the same, key for key", () => {
    expect(pencil.set[0].data).toEqual(journey.set[0].data);
    expect(String(pencil.set[0].data.note)).toMatch(/^Changed 14 Dec 2026\./);
    expect(pencil.set[0].data.createdAt).toBe(log[1].data.createdAt);
  });
  it("a date moved in the same save rides with it", () => {
    const moved = planRequestEdit(ctx, { id: "a1", kind: "partial_req", dayMs: at(2026, 6, 1), materials: NEXT as never }, P30 as never, "Loved it");
    const d = moved.set.find((s) => s.path === "queries/q1/activity/a1")!.data;
    expect(new Date(String(d.createdAt)).getDate()).toBe(1);
    expect(d.materials).toEqual(NEXT);
    expect(String(d.note)).toMatch(/^Changed 14 Dec 2026\./);
  });
  it("unchanged materials: the step's own edit (no Changed note)", () => {
    const same = planRequestEdit(ctx, { id: "a1", kind: "partial_req", dayMs: at(2026, 6, 1), materials: P30 as never }, P30 as never, "Loved it");
    const d = same.set.find((s) => s.path === "queries/q1/activity/a1")!.data;
    expect(String(d.note ?? "")).not.toMatch(/^Changed/);
  });
});
