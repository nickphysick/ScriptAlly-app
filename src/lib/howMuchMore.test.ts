/**
 * Asked again v1.2 · Part 3 — THE RULES BEHIND "HOW MUCH MORE" (lib/howMuchMore), and Nick's ruling on the Step 0 stop.
 *
 *   A  the table: rules 1 to 8, the totals ruling ("about" in pages, exact in words, none in chapters, none with no word
 *      count), and a unit switch a conversion would make look plausible
 *   B  the generated threads: after a "more" request made through the control, one open request raises exactly one send task
 *   C  readback: a request saved through the control reads back as the same range
 */
import { describe, expect, it, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {} }));
import { howMuchMore, moreSampleLabel, requestInAll, sentSoFar, switchMode, NOTHING_SENT, type HmmInput, type SentSoFar } from "./howMuchMore";
import { planRecord } from "./qc152Write";
import { askedMaterials, type RespAnswers } from "./queryActions/respondStages";
import { requestPicture } from "./requestPicture";
import { requestMatsChips } from "./requestVoice";
import { threadTruth } from "./threadTruth";
import { assemble, genThread, GEN_NOW } from "./threadTruthGen";
import { stageTasksFor } from "./stageTasks";
import { type RawActivityDoc } from "./recomputeFields";
import { QueryStatus, type Agent, type Manuscript, type Query } from "../types";

const S = QueryStatus;
const sent = (pieces: SentSoFar["pieces"], extra: Partial<SentSoFar> = {}): SentSoFar => ({ ...NOTHING_SENT, pieces, ...extra });
const P10 = sent([{ unit: "pages", from: 1, to: 10 }]);
const W = 86000; /* 344 pages at 250 words a page */
const ask = (o: Partial<HmmInput>): HmmInput => ({ first: "Greg", sent: P10, wordCount: W, mode: "next", unit: "pages", n: 50, bio: false, syn: false, other: false, otherText: "", ...o });

describe("A · the table (rules 1 to 8, and the totals ruling)", () => {
  it("rule 1 — the next 50 pages after the first 10: pages 11 to 60, of about 344, the line drawn", () => {
    const r = howMuchMore(ask({}));
    expect(r).toMatchObject({ state: "ok", big: "Greg will have 60 of about 344 pages", ask: "Pages 11 to 60", blocked: false, asFull: false, button: "Log it",
      line: { total: 344, sent: 10, end: 60 }, key: { sent: "pages 1 to 10", ask: "pages 11 to 60" }, inAll: "60 of about 344 pages in all" });
    expect(r.mats).toEqual([{ kind: "sample", unit: "pages", n: 50, from: 11, fromUnit: "page" }]);
  });
  it("rule 2 — up to page 60 is saved as the range it means; up to page 8 is blocked", () => {
    expect(howMuchMore(ask({ mode: "upto", n: 60 }))).toMatchObject({ ask: "Pages 11 to 60", mats: [{ kind: "sample", unit: "pages", n: 50, from: 11 }] });
    expect(howMuchMore(ask({ mode: "upto", n: 8 }))).toMatchObject({ state: "less", big: "Greg already has up to page 10. Pick a later page.", blocked: true, mats: [] });
    expect(howMuchMore(ask({ mode: "upto", n: 10 })).blocked).toBe(true);
  });
  it("rule 3 (words) — reaching the end is a full manuscript request", () => {
    const r = howMuchMore(ask({ sent: sent([{ unit: "words", from: 1, to: 5000 }]), unit: "words", n: 90000 }));
    expect(r).toMatchObject({ state: "full", big: "Greg will have the whole manuscript", sub: "So this is logged as a full manuscript request.", asFull: true, mats: [{ kind: "full" }] });
    expect(howMuchMore(ask({ sent: sent([{ unit: "words", from: 1, to: 5000 }]), unit: "words", n: 10000 }))).toMatchObject({ state: "ok", big: "Greg will have 15,000 of 86,000 words", asFull: false });
  });
  it("rule 3 (pages, the ruling) — at or past the estimate nothing converts: \"about the whole manuscript\", Log it still works", () => {
    for (const r of [howMuchMore(ask({ n: 334 })), howMuchMore(ask({ n: 400 })), howMuchMore(ask({ mode: "upto", n: 344 }))]) {
      expect(r).toMatchObject({ state: "aboutWhole", big: "That’s about the whole manuscript.", sub: "If Greg asked for all of it, choose the full manuscript option.", asFull: false, blocked: false, button: "Log it" });
      expect(r.mats[0]).toMatchObject({ kind: "sample", unit: "pages" });
    }
  });
  it("rule 4 — a different unit is never converted: no line, two totals said apart", () => {
    /* 10 pages is about 2,500 words and about 1 chapter — a conversion would make "up to 2,500 words" look already sent */
    const next = howMuchMore(ask({ unit: "chapters", n: 3 }));
    expect(next).toMatchObject({ big: "Greg will have the first 10 pages, then 3 chapters", sub: "Pages and chapters can’t be added up. “Up to” gives a single total.",
      line: null, ask: "The next 3 chapters", mats: [{ kind: "sample", unit: "chapters", n: 3 }] });
    expect(next.mats[0]).not.toHaveProperty("from");
    expect(howMuchMore(ask({ mode: "upto", unit: "chapters", n: 3 }))).toMatchObject({ big: "Greg will have up to chapter 3", sub: "Already sent: the first 10 pages.", line: null,
      ask: "Up to chapter 3", mats: [{ kind: "sample", unit: "chapters", n: 3, from: 1 }] });
    const w = howMuchMore(ask({ mode: "upto", unit: "words", n: 2500 }));
    expect(w).toMatchObject({ state: "ok", blocked: false, line: null, big: "Greg will have 2,500 of 86,000 words" });
    const wn = howMuchMore(ask({ unit: "words", n: 1000 }));
    expect(wn.big).toBe("Greg will have the first 10 pages, then 1,000 words");
    expect(wn.ask).not.toMatch(/Pages|Words \d/);
  });
  it("rule 4 — a section from further in is not from the opening: no range is guessed after it", () => {
    const sec = sent([{ unit: "pages", from: 40, to: 49 }]);
    const r = howMuchMore(ask({ sent: sec }));
    expect(r).toMatchObject({ big: "Greg will have pages 40 to 49, then 50 pages", line: null, mats: [{ kind: "sample", unit: "pages", n: 50 }] });
  });
  it("totals ruling — chapters have no total and no line; no word count means no total and no line in any unit", () => {
    const c = sent([{ unit: "chapters", from: 1, to: 3 }]);
    expect(howMuchMore(ask({ sent: c, unit: "chapters", n: 3 }))).toMatchObject({ big: "Greg will have up to chapter 6", line: null, inAll: null, ask: "Chapters 4 to 6" });
    expect(howMuchMore(ask({ wordCount: null }))).toMatchObject({ big: "Greg will have 60 pages", line: null, key: null, inAll: null, ask: "Pages 11 to 60" });
    expect(howMuchMore(ask({ wordCount: 0, mode: "upto", n: 400 })).state).toBe("ok"); /* no total: nothing to reach */
  });
  it("rule 6 — only things already sent and no amount: no new step, \"I sent it again\" on the send that carried it", () => {
    const s = sent(P10.pieces, { synStepId: "a2" });
    const r = howMuchMore(ask({ sent: s, n: 0, syn: true }));
    expect(r).toMatchObject({ state: "resend", big: "Greg already has your synopsis", sub: "Record it as sent again instead. No new request.", button: "I sent it again", resendStepId: "a2", mats: [] });
    expect(howMuchMore(ask({ sent: s, n: 0, syn: true, bio: true })).state).toBe("keeps"); /* the bio is new */
  });
  it("rule 7 — nothing picked: logged as \"{A} didn't say what\"", () => {
    expect(howMuchMore(ask({ n: 0 }))).toMatchObject({ state: "none", sub: "Logged as “Greg didn’t say what”.", mats: [], blocked: false });
  });
  it("rule 8 — the full went: no amount, only the picks", () => {
    const r = howMuchMore(ask({ sent: sent([], { full: true }), bio: true }));
    expect(r).toMatchObject({ state: "hasFull", big: "Greg has the whole manuscript", mats: [{ kind: "other", name: "Author bio" }] });
  });
  it("the picks: a material that went carries \"again\"; typed words are text (a note), the bio a picked material", () => {
    const r = howMuchMore(ask({ sent: sent(P10.pieces, { synStepId: "a2" }), syn: true, bio: true, other: true, otherText: "Series outline" }));
    expect(r.plus).toEqual(["Author bio", "synopsis again", "Series outline"]);
    expect(r.mats.slice(1)).toEqual([{ kind: "other", name: "Author bio", text: "Author bio" }, { kind: "synopsis" }, { kind: "other", text: "Series outline" }]);
  });
  it("switching The next / Up to keeps the same ask in the unit that went (50 becomes 60); otherwise the mode's default", () => {
    expect(switchMode({ mode: "next", unit: "pages", n: 50 }, "upto", P10)).toBe(60);
    expect(switchMode({ mode: "upto", unit: "pages", n: 60 }, "next", P10)).toBe(50);
    expect(switchMode({ mode: "next", unit: "chapters", n: 3 }, "upto", P10)).toBe(3);
  });
});

describe("the thread is the source of what went", () => {
  const st = (id: string, status: QueryStatus, d: number, extra: Record<string, unknown> = {}): RawActivityDoc => ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(Date.UTC(2026, 6, d, 12)).toISOString(), ...extra } });
  it("sends are read in order; a send with no `from` is from the opening; the synopsis step is remembered", () => {
    const s = sentSoFar([st("a0", S.QUERIED, 1), st("a1", S.PARTIAL_SENT, 2, { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] }),
      st("a2", S.PARTIAL_REQUESTED, 3), st("a3", S.PARTIAL_SENT, 4, { materials: [{ kind: "sample", unit: "pages", n: 50, from: 11, fromUnit: "page" }] })]);
    expect(s).toMatchObject({ full: false, synStepId: "a1", pieces: [{ unit: "pages", from: 1, to: 10 }, { unit: "pages", from: 11, to: 60 }] });
    expect(howMuchMore(ask({ sent: s }))).toMatchObject({ ask: "Pages 61 to 110" });
  });
});

/* ── B · the generated threads ── */
const agent = { id: "ag", userId: "u", name: "Greg Panetta", agency: "" } as unknown as Agent;
const book = { id: "ms", userId: "u", title: "Tidewrack", wordCount: W } as unknown as Manuscript;
function throughControl(log: RawActivityDoc[], q: Query, input: Partial<HmmInput>, mutate?: (plan: ReturnType<typeof planRecord>) => void, feedOut?: Record<string, unknown>[]): RawActivityDoc[] | null {
  const r = howMuchMore(ask({ sent: sentSoFar(log), ...input }));
  if (r.blocked || r.state === "resend") return null;
  const a = { kind: r.asFull ? "fr" : "pr", when: GEN_NOW, ask: { sample: false, full: r.asFull, syn: false, other: false }, extras: [], otherTx: "",
    samp: { unit: "pages", amt: 50, from: 1, sect: false, fu: null }, words: "", more: { mats: r.mats, list: [] } } as unknown as RespAnswers;
  const plan = planRecord({ uid: "u", q, agent, ms: book, existing: log, nowMs: GEN_NOW, quietWeeks: 6 }, r.asFull ? "full_req" : "partial_req", GEN_NOW, askedMaterials(a), { replyNote: "" });
  mutate?.(plan);
  const pre = `queries/${plan.queryId}/activity/`;
  const m = new Map(log.map((x) => [x.id, x]));
  for (const s of plan.set) if (s.path.startsWith(pre)) m.set(s.path.slice(pre.length), { id: s.path.slice(pre.length), data: s.data });
  /* the save's own feed twins (their `date` is the day as the feed stores it) */
  for (const s of plan.set) if (s.path.startsWith("activities/")) feedOut?.push(JSON.parse(JSON.stringify(s.data)));
  return JSON.parse(JSON.stringify([...m.values()])) as RawActivityDoc[];
}
const SEND = new Set(["partial_requested", "full_requested", "revise_resubmit"]);
/** each generated thread whose stage is a send, asked for more through the control: the send tasks it raises */
export function moreRun(mutate?: Parameters<typeof throughControl>[3]): { n: number; bad: string[]; explainedN: number } {
  const bad: string[] = [];
  let n = 0, explainedN = 0;
  for (let seed = 0; seed < 3000; seed++) {
    const g = genThread(seed);
    if (g.stored.status !== S.PARTIAL_SENT) continue;
    const pick = seed % 3 === 0 ? { unit: "chapters" as const, n: 3, syn: true } : seed % 3 === 1 ? { mode: "upto" as const, n: 400 } : { n: 50, bio: true };
    const twins: Record<string, unknown>[] = [];
    const log = throughControl(g.log, g.stored, pick, mutate, twins);
    if (!log) continue;
    n++;
    /* the stored query from the whole log (the single writer); the feed: the thread's own twins, then the save's */
    const a = assemble(seed, g.stored.id, log, g.stored.dateSent ?? "");
    const h = { ...a, feed: [...g.feed, ...(twins as unknown as typeof g.feed)] };
    const tasks = stageTasksFor(h.stored, h.feed).filter((t) => SEND.has(t));
    /* I9 and I13 as the thread-truth lock judges them, less what the thread already held before the request: a feed line
       the generator's provisional rungs split or merge is one of I9's explained disagreements (threadTruth.test.ts) */
    const judge = (x: typeof h) => threadTruth({ log: x.log, stored: x.stored, agent: x.agent, feed: x.feed, nowMs: GEN_NOW }).filter((d) => d.inv === "I9" || d.inv === "I13");
    const before = new Set(judge(g).map((d) => `${d.inv} ${d.what}`));
    let fresh = judge(h).filter((d) => !before.has(`${d.inv} ${d.what}`));
    /* F1/F2, as threadTruth.test.ts explains them: the generated feed keeps a provisional or reconstructed rung the thread
       drops (in the app those rungs get no feed row). Explained only if dropping them from the feed clears it. */
    if (fresh.length && fresh.every((d) => d.inv === "I9")) {
      const rung = new Set(h.log.filter((d) => d.data.dateProvisional === true || d.data.reconstructed === true).map((d) => d.id));
      const clean = { ...h, feed: h.feed.filter((f) => !rung.has(String(f.logEntryId || f.id))) };
      if (rung.size && !judge(clean).length) { fresh = []; explainedN++; }
    }
    if (tasks.length !== 1 || fresh.length) bad.push(`seed ${seed}: ${tasks.length} send tasks ${fresh.map((d) => `${d.inv} ${d.what}`).join("; ")}`);
  }
  return { n, bad, explainedN };
}

describe("B · generated threads: one open request, one send task, after a \"more\" request through the control", () => {
  it("every thread that stands on a send, asked for more three ways", () => {
    const { n, bad, explainedN } = moreRun();
    expect(n).toBeGreaterThan(100);
    expect(bad).toEqual([]);
    expect(explainedN).toBeLessThan(n / 20); /* F1/F2 stay the exception */
  });
});

/* ── C · readback ── */
describe("C · a request saved through the control reads back as the same range", () => {
  const st = (id: string, status: QueryStatus, d: number, extra: Record<string, unknown> = {}): RawActivityDoc => ({ id, data: { type: status, resultingStatus: status, createdAt: new Date(Date.UTC(2026, 6, d, 12)).toISOString(), ...extra } });
  const LOG = [st("a0", S.QUERIED, 1), st("a1", S.PARTIAL_REQUESTED, 2, { materials: [{ kind: "sample", unit: "pages", n: 10 }] }), st("a2", S.PARTIAL_SENT, 3, { materials: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] })];
  const q = assemble(1, "qr", LOG, new Date(Date.UTC(2026, 6, 1, 12)).toISOString()).stored;
  const cases: [string, Partial<HmmInput>, string][] = [
    ["the next 50 pages", {}, "Pages 11 to 60"],
    ["up to page 60", { mode: "upto", n: 60 }, "Pages 11 to 60"],
    ["the next 3 chapters", { unit: "chapters", n: 3 }, "The next 3 chapters"],
    ["up to chapter 3", { mode: "upto", unit: "chapters", n: 3 }, "Up to chapter 3"],
    ["up to 20,000 words", { mode: "upto", unit: "words", n: 20000 }, "Up to 20,000 words"],
  ];
  for (const [name, input, chip] of cases) {
    it(`${name}: the control says "${chip}", and so does the thread after a reload`, () => {
      const r = howMuchMore(ask({ sent: sentSoFar(LOG), ...input }));
      expect(r.ask).toBe(chip);
      const log = throughControl(LOG, q, input)!;
      const open = requestPicture(log as never).open!;
      expect(open.more).toBe(true);
      expect(requestMatsChips(open, "Greg")[0]).toBe(chip);
      expect(moreSampleLabel(open.mats[0])).toBe(chip);
    });
  }
  it("the quiet total on the thread step reads what had gone before it", () => {
    const log = throughControl(LOG, q, {})!;
    const open = requestPicture(log as never).open!;
    expect(requestInAll(open.mats, sentSoFar(log, { before: open.ids[0] }), W)).toBe("60 of about 344 pages in all");
  });
});
