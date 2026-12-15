/**
 * Asked again v1 · Part 4 — THE SEND DESK READS ONLY THE REQUEST, AND SENDING AGAIN IS A CORRECTION.
 *   1  the desk's day and materials are the request it answers (lib/threadAsk over the request picture), never an earlier
 *      request's or the query's older fields
 *   2  "the next 50 pages" starts after the pages already sent
 *   3  "didn't say": a request for more naming nothing starts with nothing ticked; a first partial naming nothing starts
 *      on the sample with its size unset (Nick, 14 Dec)
 *   4  "I sent it again": the send moves, keeps its materials, carries "Sent again. First sent {date}." ahead of its note,
 *      and the reply date moves with it; no new step, no feed line
 */
import { sampleName } from "./queryActions/sample";
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { threadAskOf } from "./threadAsk";
import { planStepEdit } from "./qc1522Write";
import { sentAgainFirstMs } from "./requestVoice";
import { SEND_SPEC, startWent } from "../components/queries/centre/cjSend";
import { buildJourneyCtx } from "../components/queries/centre/cardJourneySave";
import { getActivityTime } from "./queryDerivation";
import { type RawActivityDoc } from "./recomputeFields";
import { QueryStatus, type Agent, type Query } from "../types";

const S = QueryStatus;
const at = (y: number, mo: number, d: number) => new Date(y, mo, d, 12).getTime();
const NOW = at(2026, 11, 14);
const step = (id: string, status: QueryStatus, ms: number, extra: Record<string, unknown> = {}): RawActivityDoc =>
  ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(ms).toISOString(), note: `${status}`, ...extra } });
const q = (status: QueryStatus, over: Record<string, unknown> = {}): Query =>
  ({ id: "q1", userId: "u", agentId: "ag1", manuscriptId: "ms1", status, dateSent: "2026-06-25", ...over } as unknown as Query);
const agent = { id: "ag1", userId: "u", name: "Greg Panetta", agency: "" } as unknown as Agent;
const ctxOf = (qq: Query, log: RawActivityDoc[]) => ({ ...buildJourneyCtx(qq.id, { queries: [qq], agents: [agent], manuscripts: [], activities: [] }, NOW)!, ask: threadAskOf(log, qq, agent) });

describe("1 · the desk reads only the request it answers", () => {
  it("Greg's 18 Nov request (only text, after a send): nothing asked, no June '10 pages', nothing ticked; counted from 18 Nov", () => {
    const log = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] }),
      step("a2", S.PARTIAL_SENT, at(2026, 9, 14), { materials: [{ kind: "sample", unit: "pages", n: 15 }] }),
      step("a3", S.PARTIAL_REQUESTED, at(2026, 10, 18), { askedFor: "test", materialsType: "other", materialsQuantity: "test", replyNote: "testing" })];
    const qq = q(S.PARTIAL_REQUESTED, { materialsRequestedType: "other", materialsRequestedQuantity: "test" });
    const c = ctxOf(qq, log);
    expect(c.ask?.req?.more).toBe(true);
    const s = SEND_SPEC.init(c);
    expect(s.asked).toEqual([]);
    expect(s.askMs).toBe(at(2026, 10, 18));
    expect([s.went.main, s.went.syn, s.went.x.length]).toEqual([false, false, 0]);
  });

  it("a request changed while open: the desk counts from its first day, and names its latest materials", () => {
    const log = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: [{ kind: "sample", unit: "pages", n: 10 }] }),
      step("a2", S.PARTIAL_REQUESTED, at(2026, 6, 4), { materials: [{ kind: "sample", unit: "chapters", n: 3 }, { kind: "synopsis" }] })];
    const s = SEND_SPEC.init(ctxOf(q(S.PARTIAL_REQUESTED), log));
    expect(s.askMs).toBe(at(2026, 5, 28));
    expect(s.asked.map((m) => m.kind)).toEqual(["sample", "synopsis"]);
    expect([s.wsamp.unit, s.wsamp.amt]).toEqual(["chapters", 3]);
  });
});

describe("2 · the next pages start after the pages already sent", () => {
  it("first 10 pages sent, then 'the next 50 pages' asked: pages 11 to 60", () => {
    const log = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: [{ kind: "sample", unit: "pages", n: 10 }] }),
      step("a2", S.PARTIAL_SENT, at(2026, 6, 2), { materials: [{ kind: "sample", unit: "pages", n: 10 }] }),
      step("a3", S.PARTIAL_REQUESTED, at(2026, 7, 2), { materials: [{ kind: "sample", unit: "pages", n: 50 }] })];
    const c = ctxOf(q(S.PARTIAL_REQUESTED), log);
    expect(c.ask?.pagesSent).toBe(10);
    const s = SEND_SPEC.init(c);
    expect([s.wsamp.unit, s.wsamp.from, s.wsamp.amt, s.wsamp.sect]).toEqual(["pages", 11, 50, true]);
    /* 16 Dec ruling: a page range says "to", never a dash */
    expect(sampleName(s.wsamp as never)).toBe("pages 11 to 60");
  });
});

describe("3 · didn't say", () => {
  it("a request for more naming nothing starts with nothing ticked; a first one naming nothing on its kind's own box", () => {
    expect(startWent("partial", [], true)).toEqual({ main: false, syn: false, x: [] });
    expect(startWent("partial", [], false)).toEqual({ main: true, syn: false, x: [] });
    expect(startWent("full", [], false)).toEqual({ main: true, syn: false, x: [] });
    /* typed text names nothing, and is never ticked */
    expect(startWent("partial", [{ kind: "other", text: "a CV" }], true)).toEqual({ main: false, syn: false, x: [] });
  });

  it("a first partial naming nothing: the sample is ticked, its size unset until chosen", () => {
    const log = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28))];
    const s = SEND_SPEC.init(ctxOf(q(S.PARTIAL_REQUESTED, { materialsRequestedType: "pages", materialsRequestedQuantity: 10 }), log));
    expect([s.went.main, s.sizeSet, s.asked]).toEqual([true, false, []]);
  });
});

describe("4 · I sent it again", () => {
  const log = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28)),
    step("a2", S.PARTIAL_SENT, at(2026, 9, 14), { materials: [{ kind: "sample", unit: "pages", n: 15 }], note: "Partial manuscript sent to Greg Panetta" })];
  const qq = q(S.PARTIAL_SENT, { writerExpectedDate: "2026-11-25", nudgeDate: new Date(at(2026, 10, 25)).toISOString() });
  const pc = { uid: "u", q: qq, agent, ms: null, existing: log, feed: [], nowMs: NOW, quietWeeks: 6 };

  it("moves the send, keeps its materials, says so ahead of the note, moves the reply date; no new step", () => {
    const plan = planStepEdit(pc, { id: "a2", kind: "partial_sent" as never, dayMs: new Date(2026, 11, 10).setHours(0, 0, 0, 0), materials: [{ kind: "sample", unit: "pages", n: 15 }] }, null, true);
    const sub = plan.set.filter((x) => x.path.startsWith("queries/q1/activity/"));
    expect(sub.map((x) => x.path)).toEqual(["queries/q1/activity/a2"]);
    expect(plan.set.some((x) => x.path.startsWith("activities/") && !x.path.endsWith("/a2"))).toBe(false);
    const d = sub[0].data;
    expect(new Date(getActivityTime(d.createdAt)).getDate()).toBe(10);
    expect(d.materials).toEqual([{ kind: "sample", unit: "pages", n: 15 }]);
    expect(d.note).toBe("Sent again. First sent 14 Oct 2026. Partial manuscript sent to Greg Panetta");
    expect(String(plan.query.writerExpectedDate).slice(0, 10)).toBe("2027-01-21");
    expect(String(plan.query.nudgeDate).slice(0, 10)).toBe(new Date(at(2027, 0, 21)).toISOString().slice(0, 10));
  });

  it("sent again twice: the first send's day stays", () => {
    const once = [...log.slice(0, 2), step("a2", S.PARTIAL_SENT, at(2026, 11, 10), { note: "Sent again. First sent 14 Oct 2026. Partial manuscript sent" })];
    const plan = planStepEdit({ ...pc, existing: once }, { id: "a2", kind: "partial_sent" as never, dayMs: new Date(2026, 11, 13).setHours(0, 0, 0, 0), materials: [] }, null, true);
    const d = plan.set.find((x) => x.path === "queries/q1/activity/a2")!.data;
    expect(sentAgainFirstMs(d.note)).toBe(at(2026, 9, 14));
    expect(String(d.note).match(/Sent again/g)).toHaveLength(1);
  });

  it("the note is not drawn, so the card (and the To-do preview and the phone, which build from it) draws its head as the send's flag", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../components/queries/centre/qcCardView.ts", import.meta.url), "utf8");
    expect(src).toMatch(/const againMs = !x\.kind && x\.activityId \? sentAgainFirstMs\(evData\(x\.activityId\)\?\.note\) : null;/);
    expect(src).toMatch(/\.\.\.\(again \? \{ flag: again \} : \{\}\)/);
    /* the phone's bubble shows the materials in place of the line under it, so it draws the flag on its own */
    expect(src).toMatch(/flag: undefined, flagged: x\.flag \}/);
    const phone = readFileSync(new URL("../components/phone/qsheet/QuerySheet.tsx", import.meta.url), "utf8");
    expect(phone).toMatch(/\{t\.chips\.length && t\.flag \? <span className="mt" data-pqs="flag">\{t\.flag\}<\/span> : null\}/);
  });

  it("the correction screen offers it on a send step only, with Today and Another day", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../components/queries/centre/QcStepEdit1522.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/\{p\.sendStep \? <>/);
    expect(src).toMatch(/SENT_AGAIN\.today/);
    expect(src).toMatch(/SENT_AGAIN\.other/);
    for (const f of ["../components/Queries.tsx", "../components/phone/qsheet/StepEditSheet.tsx"]) {
      const s = readFileSync(new URL(f, import.meta.url), "utf8");
      expect(s, f).toMatch(/side152\(ed\) === "them" \? v\.words : null, !!v\.again\);/);
      expect(s, f).toMatch(/sendStep=\{!ed\.kind && \(ed\.status === QueryStatus\.PARTIAL_SENT/);
    }
  });

  it("Record a response names an open request for more as \"More requested\" (rule A), on its row and on a step's delete line", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../components/Queries.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/step: `\$\{closed \? "closed" : stageName\(r\.status, \{ id: r\.id \}\)\.toLowerCase\(\)\}/);
    expect(src).toMatch(/card stays at \$\{stageName\(q\.status, \{ id: q\.id \}\)\}\./);
  });

  it("the phone's sheet header names the stage as the desktop card's does (\"More requested\" for a request for more)", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../components/phone/qsheet/QuerySheet.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/data-pqs="stage">\{stageName\(status \?\? vq\.status, \{ id \}\)\}/);
  });
});
