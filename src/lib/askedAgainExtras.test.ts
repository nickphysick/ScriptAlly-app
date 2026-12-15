/**
 * Asked again v1 — 16 Dec ruling: MATERIALS ARE MATERIALS. The Record a response journey's extra chips ("Author bio",
 * "Series outline", "Comp titles", "Chapter outline", respondStages `EXTRAS`) were saved as `{ kind: "other", text }`, the
 * same shape as the words the writer types, so the write check (rule 5) kept them only as the reply's note: after a
 * reload the thread showed no chip and the send desk had nothing to tick. A picked chip now carries its words as `name`
 * (lib/stepMaterials `isPickedOther`) and is a material all the way through; typed words are still a note.
 *
 * The journey's own answers → its materials → the composer's writer → the stored step → (a reload: the stored data, as
 * Firestore hands it back) → the thread's chips and the send desk's starting ticks.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { planRecord } from "./qc152Write";
import { askedMaterials, type RespAnswers } from "./queryActions/respondStages";
import { storedLabels } from "./stepMaterials";
import { threadAskOf } from "./threadAsk";
import { SEND_SPEC, wentWords } from "../components/queries/centre/cjSend";
import { buildJourneyCtx } from "../components/queries/centre/cardJourneySave";
import { type RawActivityDoc } from "./recomputeFields";
import { QueryStatus, type Agent, type Manuscript, type Query } from "../types";

const S = QueryStatus;
const at = (y: number, mo: number, d: number) => new Date(y, mo, d, 12).getTime();
const NOW = at(2026, 11, 14);
const agent = { id: "ag1", userId: "u", name: "Mara Quill", agency: "" } as unknown as Agent;
const ms = { id: "ms1", userId: "u", title: "Tidewrack" } as unknown as Manuscript;
const q = (status: QueryStatus): Query => ({ id: "q1", userId: "u", agentId: "ag1", manuscriptId: "ms1", status, dateSent: "2026-06-25" } as unknown as Query);
const step = (id: string, status: QueryStatus, ms_: number, extra: Record<string, unknown> = {}): RawActivityDoc =>
  ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(ms_).toISOString(), note: `${status}`, ...extra } });
const P10 = [{ kind: "sample", unit: "pages", n: 10 }];
const SENT = [step("a0", S.QUERIED, at(2026, 5, 25)), step("a1", S.PARTIAL_REQUESTED, at(2026, 5, 28), { materials: P10 }),
  step("a2", S.PARTIAL_SENT, at(2026, 6, 2), { materials: P10 })];

/** "the next 50 pages and an author bio", and the writer typed a line too */
const answers = (extras: string[], otherTx: string) => ({
  kind: "pr", when: at(2026, 7, 2), ask: { sample: true, full: false, syn: false, other: true, none: false }, extras, otherTx,
  samp: { unit: "pages", amt: 50, from: 11, sect: true, fu: "page" }, words: "",
} as unknown as RespAnswers);

/** save through the composer's writer, then read back what Firestore would: plain data, no class instances */
function saveAndReload(a: RespAnswers): RawActivityDoc[] {
  const ctx = { uid: "u", q: q(S.PARTIAL_SENT), agent, ms, existing: SENT, nowMs: NOW, quietWeeks: 6 };
  const plan = planRecord(ctx, "partial_req", a.when, askedMaterials(a), { replyNote: a.words });
  const pre = `queries/${plan.queryId}/activity/`;
  const m = new Map(SENT.map((x) => [x.id, x]));
  for (const s of plan.set) if (s.path.startsWith(pre)) m.set(s.path.slice(pre.length), { id: s.path.slice(pre.length), data: s.data });
  return JSON.parse(JSON.stringify([...m.values()])) as RawActivityDoc[];
}
const newStep = (log: RawActivityDoc[]) => log.find((x) => !SENT.some((y) => y.id === x.id))!;
const deskOf = (log: RawActivityDoc[]) => {
  const qq = q(S.PARTIAL_REQUESTED);
  const c = { ...buildJourneyCtx(qq.id, { queries: [qq], agents: [agent], manuscripts: [], activities: [] }, NOW)!, ask: threadAskOf(log, qq, agent) };
  return SEND_SPEC.init(c);
};

describe("16 Dec — a picked extra is a material, saved, reloaded and ticked", () => {
  it("the saved step names the next 50 pages and the author bio as materials; the typed line is its note", () => {
    const log = saveAndReload(answers(["Author bio"], "call when it suits"));
    const st = newStep(log);
    expect(storedLabels(st.data.materials, { free: false })).toEqual(["Pages 11 to 60", "Author bio"] /* v1.2: the step keeps where the range starts */);
    expect(JSON.stringify(st.data.materials)).not.toContain("call when it suits");
    expect(String(st.data.replyNote ?? "")).toContain("call when it suits");
  });
  it("after the reload the send desk starts on both, counted after the 10 pages sent: Pages 11 to 60 and Author bio", () => {
    const s = deskOf(saveAndReload(answers(["Author bio"], "")));
    expect(s.went.main).toBe(true);
    expect(wentWords(s, null)).toEqual(["Pages 11 to 60", "Author bio"]);
    /* I11: no typed text is named as asked */
    expect(s.asked.filter((m) => m.kind === "other" && !m.name)).toEqual([]);
  });
  it("every chip survives: all four extras are materials on the step and ticks on the desk", () => {
    const four = ["Author bio", "Series outline", "Comp titles", "Chapter outline"];
    const log = saveAndReload(answers(four, ""));
    expect(storedLabels(newStep(log).data.materials, { free: false })).toEqual(["Pages 11 to 60", ...four]);
    expect(wentWords(deskOf(log), null)).toEqual(["Pages 11 to 60", ...four]);
  });
  it("typed words alone stay a note: the desk names nothing typed", () => {
    const a = { ...answers([], "anything else you have"), ask: { sample: false, full: false, syn: false, other: true, none: false } } as RespAnswers;
    const st = newStep(saveAndReload(a));
    expect(storedLabels(st.data.materials, { free: false })).toEqual([]);
    expect(String(st.data.replyNote ?? "")).toContain("anything else you have");
  });
});
