/**
 * Asked again v1 · Part 3 — THE WRITE PATHS. Every path that saves a request step goes through one check
 * (lib/requestPicture planRequestWrite): a request of a kind already open changes the open request in place (rule 2) and
 * never saves a second one; text that names no material is kept as a note, never as the thing asked for (rule 5).
 *
 * Locked against the real code: the composer's writer (`planRecord`, `planReply`) planned over a log; the legacy writer
 * (`recordQueryResponse`) and the focus form read as source (they write straight to Firestore).
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { planRecord } from "./qc152Write";
import { planReply } from "./qc1522Write";
import { requestPicture } from "./requestPicture";
import { askedMaterials, askedList, type RespAnswers } from "./queryActions/respondStages";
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
const ctx = (status: QueryStatus, existing: RawActivityDoc[]) => ({ uid: "u", q: q(status), agent, ms, existing, nowMs: NOW, quietWeeks: 6 });
const QUERIED = step("a0", S.QUERIED, at(2026, 5, 25));
const P10 = [{ kind: "sample", unit: "pages", n: 10 }];
const logAfter = (existing: RawActivityDoc[], plan: ReturnType<typeof planRecord>): RawActivityDoc[] => {
  const pre = `queries/${plan.queryId}/activity/`;
  const m = new Map(existing.map((x) => [x.id, x]));
  for (const s of plan.set) if (s.path.startsWith(pre)) m.set(s.path.slice(pre.length), { id: s.path.slice(pre.length), data: s.data });
  return [...m.values()];
};
const openCount = (log: RawActivityDoc[]) => requestPicture(log.map((x) => ({ id: x.id, data: x.data }))).requests.filter((r) => r.open).length;

describe("the composer's writer: a same-kind request while one is open changes it", () => {
  const open = [QUERIED, step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: P10 })];

  it("saves no second step and no feed line: it changes the open request's own step", () => {
    const plan = planRecord(ctx(S.PARTIAL_REQUESTED, open), "partial_req", at(2026, 6, 2), [{ kind: "sample", unit: "pages", n: 30 }]);
    expect(plan.set.map((s) => s.path)).toEqual(["queries/q1/activity/a1"]);
    expect(plan.del).toEqual([]);
    const d = plan.set[0].data;
    expect(d.createdAt).toBe(open[1].data.createdAt);
    expect(d.materials).toEqual([{ kind: "sample", unit: "pages", n: 30 }]);
    expect(String(d.note)).toMatch(/^Changed 2 Jul 2026\./);
    const log = logAfter(open, plan);
    expect(openCount(log)).toBe(1);
    const r = requestPicture(log.map((x) => ({ id: x.id, data: x.data }))).open!;
    expect([r.role, r.askedMs, r.changedMs]).toEqual(["changed", Date.parse(open[1].data.createdAt as string), at(2026, 6, 2)]);
    /* the stored request date stays the first (the derivation reads the step's own date) */
    expect(String(plan.query.partialRequestedDate)).toContain("2026-06-28");
  });

  it("a request after the send is a new step: a request for more", () => {
    const sent = [...open, step("a2", S.PARTIAL_SENT, at(2026, 9, 14))];
    const plan = planReply(ctx(S.PARTIAL_SENT, sent), { dayMs: at(2026, 10, 18), rt: "more", queryOnly: false, deadlineMs: null, formNo: false, openToMore: false, wall: false,
      resubmitByMs: null, answerByMs: null, mats: [], words: "" });
    expect(plan.set.filter((s) => s.path.includes("/activity/")).length).toBe(1);
    expect(plan.set.some((s) => s.path.startsWith("activities/"))).toBe(true);
    const r = requestPicture(logAfter(sent, plan).map((x) => ({ id: x.id, data: x.data }))).open!;
    expect([r.role, r.more, r.mats]).toEqual(["more", true, []]);
  });

  it("a request of a different kind replaces the open one (rule 3): a new step, one open request", () => {
    const plan = planRecord(ctx(S.PARTIAL_REQUESTED, open), "full_req", at(2026, 6, 2), [{ kind: "full" }]);
    const log = logAfter(open, plan);
    expect(log.length).toBe(3);
    expect(openCount(log)).toBe(1);
  });
});

describe("no free text as the thing asked for (rule 5)", () => {
  it("the composer's typed words and an 'other' material become the reply's note", () => {
    const plan = planRecord(ctx(S.QUERIED, [QUERIED]), "partial_req", at(2026, 5, 28), [{ kind: "other", text: "test" }, ...P10] as never,
      { step: { askedFor: "the first 10 pages" }, replyNote: "Loved the premise", resp: { materialsType: "Other", materialsOtherText: "test" } as never });
    const sub = plan.set.find((s) => s.path.startsWith("queries/q1/activity/"))!.data;
    expect(sub.askedFor).toBeUndefined();
    expect(sub.materials).toEqual(P10);
    expect(sub.replyNote).toBe("Loved the premise · test · the first 10 pages");
    expect(sub.materialsType).not.toBe("other");
    expect(plan.query.materialsRequestedType).not.toBe("other");
    const feed = plan.set.find((s) => s.path.startsWith("activities/"))!.data;
    expect(feed.askedFor).toBeUndefined();
  });

  it("the response stages: 'didn't say' is exclusive and saves no material; the typed words are a note, not listed as asked", () => {
    const base = { kind: "pr", ask: { sample: false, full: false, syn: false, other: false, none: true }, extras: [], otherTx: "a call", samp: { unit: "pages", amt: 50, from: 1, sect: false, fu: null } } as unknown as RespAnswers;
    expect(askedMaterials(base)).toEqual([{ kind: "other", text: "a call" }]);
    expect(askedList(base)).toEqual(["Didn’t say"]);
    const typed = { ...base, ask: { sample: true, full: false, syn: false, other: true, none: false } } as RespAnswers;
    expect(askedList(typed)).not.toContain("a call");
  });

  it("the legacy writer runs the same check, and stores no 'Other' text as what was asked for", () => {
    const src = readFileSync(join(__dirname, "recordResponse.ts"), "utf8");
    expect(src).toMatch(/const status = newStatus;\s*const w = planRequestWrite\(log, \{ status, materials: mats/);
    expect(src).toMatch(/if \(other\) \{\s*delete activityPayload\.materialsType;\s*delete activityPayload\.materialsQuantity;/);
    expect(src).toMatch(/if \(w\?\.mode === "change" && prev\) \{[\s\S]*?await setDoc\(stepRef, changed\);[\s\S]*?return \{/);
  });

  it("the composer offers no typed 'what they asked for' and no 'send again' choice; after a send it offers 'Asked for more'", () => {
    const src = readFileSync(join(__dirname, "../components/queries/centre/QcComposer1522.tsx"), "utf8");
    expect(src).not.toMatch(/data-qc1522="what"/);
    expect(src).not.toMatch(/send (it )?again/i);
    expect(src).toMatch(/label: \(q\) => \(q \? "Something else" : "Asked for more"\)/);
    const stages = readFileSync(join(__dirname, "../components/queries/centre/QcRespondStages.tsx"), "utf8");
    expect(stages).not.toMatch(/Or type what they asked for/);
    expect(stages).toMatch(/tile\("none", !!a\.none, didntSay\(first\)/);
  });
});

describe("the focus form deletes nothing on 'Update response'", () => {
  it("no same-type step is deleted; only 'backward' removes the later steps", () => {
    const src = readFileSync(join(__dirname, "../components/RecordResponseFocusForm.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    expect(src).not.toMatch(/transitionMode === "same"\) \{[\s\S]{0,200}deleteDoc/);
    expect(src).not.toMatch(/a\.type === selectedStatus/);
    expect((src.match(/deleteDoc\(/g) ?? []).length).toBe(1);
    expect(src).not.toMatch(/placeholder="e\.g\. synopsis \+ 3 chapters"/);
  });
});
