/**
 * THREAD TRUTH LOCK v1 — what the card draws, what the header says and what the task asks must always agree.
 * A display may summarise, but it must never hide the step the app is acting on (lib/threadTruth, I1–I7).
 *
 * ⚠️ Any change to a thread, header, task or desk rule must keep this green. Do not edit the lock to pass: an
 *    invariant that fails names a surface that has stopped telling the truth.
 *
 * The generated run sends GENERATED threads (lib/threadTruthGen, seeds 1–GEN_N) through every invariant and fails on
 * any disagreement, printing the smallest failing thread it can find. Two findings this lock surfaced are NOT the
 * thread rule and are listed for Nick rather than fixed (Thread truth lock v1 report); `KNOWN` names them, explains a
 * failure only when removing that cause's steps makes the thread pass, and the "known findings" cases below fail the
 * day one is fixed, so the entry comes out with the fix:
 *   F1  the migration's reconstructed starting step, dated after a real step: drawn last, while the status
 *       derivation ignores it (I1 header, I3 cause)
 *   F2  an import's provisional rung: the desks read the feed, which keeps a superseded provisional rung the thread
 *       and the derivation drop (offer desk's day, send desk's "asked"), and a request whose only rung is provisional
 *       counts from the send date while the card draws the import's ordering day (I3, I4)
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {}, app: {}, handleFirestoreError: () => {}, OperationType: {} }));
import { threadTruth, drawnThread, type Disagreement, type TruthIn } from "./threadTruth";
import { buildJourneyCtx } from "../components/queries/centre/cardJourneySave";
import { SEND_SPEC, wentMats } from "../components/queries/centre/cjSend";
import { threadAskOf } from "./threadAsk";
import { genThread, assemble, GEN_NOW, type GenThread } from "./threadTruthGen";
import { ledgerSentence } from "./ledgerSentence";
import { msgTitle } from "./qcThread152";
import { QueryStatus, type Activity, type Agent, type Query } from "../types";
import type { RawActivityDoc } from "./recomputeFields";

const GEN_N = 3000;
const day = (ms: number | undefined | null) => (ms == null ? null : new Date(ms).toISOString().slice(0, 10));
const drawnOf = (t: Pick<TruthIn, "log" | "stored" | "agent">) => drawnThread(t).rows.filter((r) => !r.kind).map((r) => [r.status, day(r.timeMs), !!r.again]);
const show = (g: GenThread, d: Disagreement[]) =>
  `seed ${g.seed}: ${d.map((x) => `${x.inv} ${x.what} — ${x.a} ≠ ${x.b}`).join("; ")}\n` + g.log.map((l) => `  ${l.id} ${JSON.stringify(l.data)}`).join("\n");

/* ── the smallest failing thread: drop one step at a time while the same invariant still fails ── */
function shrink(g: GenThread, inv: string): GenThread {
  let cur = g;
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < cur.log.length; i++) {
      const next = assemble(cur.seed, cur.stored.id, cur.log.filter((_, j) => j !== i), String(cur.stored.dateSent));
      if (threadTruth(next).some((x) => x.inv === inv)) { cur = next; changed = true; break; }
    }
  }
  return cur;
}

/* ── the two findings that are not the thread rule (see the header) ── */
const without = (g: GenThread, drop: (d: RawActivityDoc) => boolean) => assemble(g.seed, g.stored.id, g.log.filter((d) => !drop(d)), String(g.stored.dateSent));
const KNOWN: { id: string; invs: string[]; drop: (d: RawActivityDoc) => boolean }[] = [
  /* I8 joins I4 here: a desk that reads the wrong request also starts on the wrong ticks; the thread must still pass
     whole once the step is removed */
  { id: "F1 reconstructed step dated after a real one", invs: ["I1", "I3", "I4", "I8", "I9", "I10"], drop: (d) => d.data.reconstructed === true },
  { id: "F2 provisional import rungs read from the feed", invs: ["I1", "I3", "I4", "I8", "I9", "I10"], drop: (d) => d.data.reconstructed === true || d.data.dateProvisional === true },
];
function explained(g: GenThread, d: Disagreement[]): string | null {
  for (const k of KNOWN) if (d.every((x) => k.invs.includes(x.inv)) && g.log.some(k.drop) && threadTruth(without(g, k.drop)).length === 0) return k.id;
  return null;
}

/* ── Greg's query on the dev account, exactly as stored (read 14 Dec, scratch dump) ── */
const ts = (seconds: number) => ({ seconds, nanoseconds: 0, toMillis: () => seconds * 1000 });
const GREG_LOG: RawActivityDoc[] = [
  { id: "act-status-partial-requested-q-rkybxx911", data: { resultingStatus: "Partial Requested", note: "Partial manuscript requested", agentName: "Greg Panetta", queryId: "q-rkybxx911", createdAt: ts(1782667021), type: "Partial Requested" } },
  { id: "act-vivf0xi1s", data: { askedFor: "test", materialsQuantity: "test", resultingStatus: "Partial Requested", eventKey: "partial_requested", materialsType: "other", type: "Partial Requested", createdAt: ts(1795003200), agentName: "Greg Panetta", queryId: "q-rkybxx911", note: "Partial manuscript requested — test other", replyNote: "testing" } },
  { id: "act-xnedt9cfm", data: { resultingStatus: "Partial Sent", queryId: "q-rkybxx911", materials: [{ kind: "letter", name: "Voice-led" }, { versionId: "bv-lo7yo9xamvl0k8kb", n: 15, unit: "pages", kind: "sample" }], eventKey: "partial_sent", note: "Partial manuscript sent to Greg Panetta at agency", agentName: "Greg Panetta", type: "Partial Sent", createdAt: ts(1791975600) } },
  { id: "imp-f9qrf5uel", data: { createdAt: ts(1782420586), dateProvisional: true, type: "Queried", resultingStatus: "Queried", note: "Queried (imported — date needed)", agentName: "Greg Panetta", queryId: "q-rkybxx911" } },
  { id: "kdFz4prVgJpHksg6HYVO", data: { materialsType: "pages", createdAt: ts(1782604800), type: "Partial Requested", queryId: "q-rkybxx911", note: "Partial manuscript requested — 0 pages", agentName: "Greg Panetta", materialsQuantity: "0", resultingStatus: "Partial Requested", materials: [{ kind: "sample", n: 10, unit: "pages" }, { kind: "synopsis" }] } },
];
const GREG_Q = {
  id: "q-rkybxx911", packageId: "", partialSentDate: "2026-10-14T11:00:00.000Z", userId: "u", nudgeDate: "2026-12-16T12:00:00.000Z", agentId: "agent-jdor01vhm",
  lastStatusChange: "2026-11-18T12:00:00.000Z", hasAgentResponded: true, partialRequestedDate: "2026-11-18T12:00:00.000Z", revisionRound: 1,
  writerExpectedDate: "2026-12-09T12:00:00.000Z", status: "Partial Requested", materialsRequestedType: "other", responseReceivedAt: "2026-06-28T00:00:00.000Z",
  personalisationNotes: "", materialsRequestedQuantity: "test", writerExpectedSetAt: "2026-10-16T08:19:09.750Z", sendMethod: "Email", manuscriptId: "ms-qpfv84kr9", lastSentLabel: "Synopsis and first 25 pages",
} as unknown as Query;
const GREG_AGENT = { id: "agent-jdor01vhm", name: "Greg Panetta", agency: "", responseTimeWeeks: 6 } as unknown as Agent;
const GREG_FEED = [
  { id: "M8L0x8ulkTI0HaF6H0h3", userId: "u", resultingStatus: "Partial Requested", description: "", date: "2026-06-28T17:17:01.251Z", activityType: "Status Changed", queryId: "q-rkybxx911", details: "", manuscriptId: "ms-qpfv84kr9" },
  { id: "act-9guxtucfv", activityType: "Materials Sent", date: "2026-08-15T09:26:09.394Z", description: "", details: "", queryId: "q-rkybxx911", userId: "u", resultingStatus: "Partial Sent", manuscriptId: "ms-qpfv84kr9" },
  { id: "act-vivf0xi1s", logEntryId: "act-vivf0xi1s", date: "2026-11-18T12:00:00.000Z", userId: "u", resultingStatus: "Partial Requested", activityType: "Status Changed", queryId: "q-rkybxx911", details: "", description: "", askedFor: "test", eventKey: "partial_requested", manuscriptId: "ms-qpfv84kr9" },
  { id: "act-xnedt9cfm", manuscriptId: "ms-qpfv84kr9", materials: [{ name: "Voice-led", kind: "letter" }, { unit: "pages", n: 15, versionId: "bv-lo7yo9xamvl0k8kb", kind: "sample" }], queryId: "q-rkybxx911", details: "", description: "", date: "2026-10-14T11:00:00.000Z", resultingStatus: "Partial Sent", userId: "u", eventKey: "partial_sent", activityType: "Materials Sent" },
] as unknown as Activity[];
const GREG: TruthIn = { log: GREG_LOG, stored: GREG_Q, agent: GREG_AGENT, feed: GREG_FEED, nowMs: Date.parse("2026-12-12T12:00:00Z") };

/* Daniel O'Rourke's partial (q-4ihrd5ysh) exactly as stored on 14 Dec: an imported request ("date needed"), no feed copy of
   it, and no date anywhere on the query — the To-do desk counted 0 days from today and named the query's old "pages" */
const tsn = (seconds: number, ms: number) => ({ seconds, nanoseconds: ms * 1e6, toMillis: () => seconds * 1000 + ms, toDate: () => new Date(seconds * 1000 + ms) });
const DANIEL_LOG: RawActivityDoc[] = [
  { id: "imp-5c94mawj6", data: { createdAt: tsn(1782420586, 930), dateProvisional: true, manuscriptTitle: "Murphy's Day Out", resultingStatus: "Partial Requested", type: "Partial Requested", agentName: "Daniel O'Rourke", queryId: "q-4ihrd5ysh", note: "Partial Requested (imported — date needed)", materials: [{ kind: "letter", name: "Covering letter 4" }, { kind: "synopsis", name: "One-page" }] } },
  { id: "imp-cqo933r9u", data: { agentName: "Daniel O'Rourke", dateProvisional: true, type: "Queried", resultingStatus: "Queried", note: "Queried (imported — date needed)", createdAt: tsn(1782420586, 929), queryId: "q-4ihrd5ysh" } },
];
const DANIEL_Q = { id: "q-4ihrd5ysh", revisionRound: 1, status: "Partial Requested", userId: "u", agentId: "agent-1lx200jg5", hasAgentResponded: true, packageId: "", manuscriptId: "ms-qpfv84kr9", sendMethod: "Email", personalisationNotes: "" } as unknown as Query;
const DANIEL_FEED = [
  { id: "act-4nnzd3duj", manuscriptId: "ms-qpfv84kr9", resultingStatus: "Partial Sent", description: "Partial manuscript sent to Daniel O'Rourke at Inkwell & Stone", date: "2026-07-18T11:39:46.890Z", activityType: "Materials Sent", queryId: "q-4ihrd5ysh", userId: "u" },
] as unknown as Activity[];
const DANIEL: TruthIn = { log: DANIEL_LOG, stored: DANIEL_Q, agent: { id: "agent-1lx200jg5", name: "Daniel O'Rourke", agency: "Inkwell & Stone" } as unknown as Agent, feed: DANIEL_FEED, nowMs: Date.parse("2026-12-14T12:00:00Z") };

/* ── a thread built by hand: steps at days, stored fields from the single writer ── */
const hand = (steps: [QueryStatus, string][], extra: Partial<Query> = {}): TruthIn => {
  const g = assemble(0, "qh", steps.map(([s, d], i) => ({ id: `h${i}`, data: { type: s, resultingStatus: s, createdAt: `${d}T12:00:00.000Z` } })), `${steps[0][1]}T12:00:00.000Z`);
  return { ...g, stored: { ...g.stored, ...extra } as Query };
};
const S = QueryStatus;

describe("thread truth — named cases", () => {
  it("Greg's thread exactly as stored: every invariant holds, and the thread ends on the 18 Nov request it acts on", () => {
    expect(threadTruth(GREG)).toEqual([]);
    expect(drawnOf(GREG)).toEqual([
      [S.QUERIED, "2026-06-25", false],
      [S.PARTIAL_REQUESTED, "2026-06-28", false],
      [S.PARTIAL_SENT, "2026-10-14", false],
      [S.PARTIAL_REQUESTED, "2026-11-18", true],
    ]);
  });

  it("the repeat reads \"again\" on the card, the phone, and the query panel; the first time does not", () => {
    const rows = drawnThread(GREG).rows.filter((r) => !r.kind);
    const req = rows.filter((r) => r.status === S.PARTIAL_REQUESTED);
    expect(msgTitle({ status: req[1].status, kind: null, again: req[1].again }, "Greg")).toBe("Greg asked for a partial again");
    expect(msgTitle({ status: req[0].status, kind: null, again: req[0].again }, "Greg")).toBe("Greg asked for a partial");
    expect(ledgerSentence(req[1]).text).toBe("They asked for a partial again");
    expect(req[1].title).toBe("Partial requested again");
  });

  it("two full sends either side of an R&R: both drawn, only the later carries (v2), and it is the revision, not \"again\"", () => {
    const t = hand([[S.QUERIED, "2026-01-01"], [S.FULL_REQUESTED, "2026-02-01"], [S.FULL_SENT, "2026-02-03"], [S.REVISE_RESUBMIT, "2026-03-01"], [S.FULL_SENT, "2026-05-01"]], { revisionRound: 2 } as Partial<Query>);
    expect(threadTruth(t)).toEqual([]);
    const full = drawnThread(t).rows.filter((r) => r.status === S.FULL_SENT && !r.kind);
    expect(full.map((r) => [day(r.timeMs), r.title, !!r.again])).toEqual([["2026-02-03", "Full sent", false], ["2026-05-01", "Full sent (v2)", false]]);
    expect(full.map((r) => ledgerSentence(r, { revisionRound: 2 }).manner ?? null)).toEqual([null, "version 2"]);
  });

  it("three requests, each after a send: all three drawn, the second and third read \"again\", and the desk counts from the third", () => {
    const t = hand([[S.QUERIED, "2026-01-01"], [S.PARTIAL_REQUESTED, "2026-02-01"], [S.PARTIAL_SENT, "2026-02-10"], [S.PARTIAL_REQUESTED, "2026-04-01"], [S.PARTIAL_SENT, "2026-04-05"], [S.PARTIAL_REQUESTED, "2026-07-01"]]);
    expect(threadTruth(t)).toEqual([]);
    expect(drawnOf(t).filter(([s]) => s === S.PARTIAL_REQUESTED)).toEqual([
      [S.PARTIAL_REQUESTED, "2026-02-01", false], [S.PARTIAL_REQUESTED, "2026-04-01", true], [S.PARTIAL_REQUESTED, "2026-07-01", true],
    ]);
  });

  it("Daniel's imported request with no feed copy and no dates on the query: the desk counts from the day the card draws (the import day) and names the step's own materials", () => {
    expect(threadTruth(DANIEL).map((x) => `${x.inv} ${x.what} · ${x.a} ≠ ${x.b}`)).toEqual([]);
    expect(drawnOf(DANIEL).at(-1)).toEqual([S.PARTIAL_REQUESTED, "2026-06-25", false]);
  });

  it("I8 on Daniel's thread: the send desk starts on the letter and the synopsis he asked for, and saves each under its kind and name", () => {
    expect(threadTruth(DANIEL).filter((x) => x.inv === "I8").map((x) => `${x.what} · ${x.a} ≠ ${x.b}`)).toEqual([]);
    const ctx = { ...buildJourneyCtx(DANIEL_Q.id, { queries: [DANIEL_Q], agents: [], manuscripts: [], activities: DANIEL_FEED }, DANIEL.nowMs), ask: threadAskOf(DANIEL_LOG, DANIEL_Q) };
    const s = SEND_SPEC.init(ctx);
    expect(wentMats(s, null).map((m) => `${m.kind}:${m.name ?? m.text ?? ""}`).sort()).toEqual(["letter:Covering letter 4", "synopsis:One-page"]);
    expect(s.went.main).toBe(false);
    /* unticked, it is not saved; ticked again, it keeps its kind */
    const letter = s.went.x[0];
    const off = { ...s, went: { ...s.went, x: [] } };
    expect(wentMats(off, null).map((m) => m.kind)).toEqual(["synopsis"]);
    const on = { ...off, went: { ...off.went, x: [letter] } };
    expect(wentMats(on, null).map((m) => m.kind).sort()).toEqual(["letter", "synopsis"]);
  });

  /* UPDATED ON PURPOSE (Asked again v1, Nick's rulings of 14 Dec: "A default is never shown as something the agent asked
     for … the desk starts with Sample ticked but its size unset ('Choose pages'). A request for more with no materials
     starts with nothing ticked."). Before: the query's older fields gave "10 pages" and free text was ticked as "other". */
  it("I8: a request naming nothing starts on its kind's own box, its size unset; a request for more naming nothing starts with nothing ticked; text is never ticked", () => {
    const q = { ...DANIEL_Q, status: S.PARTIAL_REQUESTED, materialsRequestedType: "pages", materialsRequestedQuantity: 10 } as unknown as Query;
    const bare = { ...buildJourneyCtx(q.id, { queries: [q], agents: [], manuscripts: [], activities: [] }, DANIEL.nowMs), ask: null };
    const s0 = SEND_SPEC.init(bare);
    expect(s0.went.main).toBe(true);
    expect(s0.asked).toEqual([]);
    expect(s0.sizeSet).toBe(false);
    /* nothing is logged until the size is chosen: "What did you send" cannot carry on with the sample unsized */
    const carry = SEND_SPEC.carry!("went", { s: s0, c: bare, answer: () => undefined } as never);
    expect(carry?.ok).toBe(false);
    expect(SEND_SPEC.carry!("went", { s: { ...s0, sizeSet: true }, c: bare, answer: () => undefined } as never)?.ok).toBe(true);
    const textOnly = { ...bare, ask: { ms: 1, activityId: "x", mats: [{ kind: "other" as const, text: "Author bio" }] } };
    const s1 = SEND_SPEC.init(textOnly);
    expect(s1.went.main).toBe(true);
    expect(wentMats(s1, null).map((m) => `${m.kind}:${m.text ?? ""}`).sort()).toEqual(["sample:"]);
    const more = { ...bare, ask: { ms: 1, activityId: "x", mats: [], req: { more: true } as never } };
    const s2 = SEND_SPEC.init(more);
    expect([s2.went.main, s2.went.syn, s2.went.x.length]).toEqual([false, false, 0]);
  });

  /* UPDATED ON PURPOSE (Asked again v1, Call 2, approved 14 Dec): a second same-kind request with nothing between is a
     change to the first, which keeps its first date (rule 2). Before: drawn at the latest of the run, 15 Mar. */
  it("a thread whose only repeat is consecutive: one row, on the first day of the run (the day the stage and the desk read)", () => {
    const t = hand([[S.QUERIED, "2026-01-01"], [S.PARTIAL_REQUESTED, "2026-02-01"], [S.PARTIAL_REQUESTED, "2026-03-15"]]);
    expect(threadTruth(t)).toEqual([]);
    expect(drawnOf(t)).toEqual([[S.QUERIED, "2026-01-01", false], [S.PARTIAL_REQUESTED, "2026-02-01", false]]);
  });
});

describe("thread truth — the generated run", () => {
  it(`${GEN_N} generated threads: no disagreement the two listed findings do not explain`, () => {
    const unexplained: string[] = [];
    const known: Record<string, number> = {};
    for (let seed = 1; seed <= GEN_N; seed++) {
      const g = genThread(seed);
      expect(g.nowMs).toBe(GEN_NOW);
      const d = threadTruth(g);
      if (!d.length) continue;
      const k = explained(g, d);
      if (k) { known[k] = (known[k] ?? 0) + 1; continue; }
      if (unexplained.length < 3) { const s = shrink(g, d[0].inv); unexplained.push(show(s, threadTruth(s))); }
      else unexplained.push(`seed ${seed}`);
    }
    expect(unexplained, `the smallest failing threads:\n${unexplained.join("\n\n")}`).toEqual([]);
  }, 120_000); /* 2,500 threads: ~2s alone, over 5s under a full-suite load */

  it("the generator covers every kind of step and every shape the lock is for", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= GEN_N; seed++) {
      const g = genThread(seed);
      const st = g.log.filter((d) => d.data.resultingStatus);
      for (const d of st) seen.add(String(d.data.resultingStatus));
      const ord = drawnThread(g).rows.filter((r) => !r.kind);
      if (ord.some((r) => r.again)) seen.add("returns after a different step");
      if (g.log.some((d) => d.data.dateProvisional)) seen.add("provisional");
      if (g.log.some((d) => d.data.reconstructed)) seen.add("reconstructed");
      if (g.log.some((d) => d.data.type === "Nudge sent")) seen.add("nudge");
      if (g.log.some((d) => d.data.type === "Agent reply")) seen.add("holding reply");
      const times = st.map((d) => String(d.data.createdAt));
      if (new Set(times).size < times.length) seen.add("same-time duplicate");
      if (!st.some((d) => d.data.resultingStatus === S.QUERIED)) seen.add("no query step");
      if (st.filter((d) => d.data.resultingStatus === S.FULL_SENT).length >= 2 && st.some((d) => d.data.resultingStatus === S.REVISE_RESUBMIT)) seen.add("R&R with two full sends");
    }
    for (const s of [...Object.values(QueryStatus), "returns after a different step", "provisional", "reconstructed", "nudge", "holding reply", "same-time duplicate", "no query step", "R&R with two full sends"]) {
      expect(seen.has(s), s).toBe(true);
    }
  }, 120_000);
});

describe("thread truth — the two listed findings still reproduce (remove the entry when one is fixed)", () => {
  it("F1: a reconstructed starting step dated after the real offer is drawn last; the header says Offer", () => {
    const g = assemble(0, "qf1", [
      { id: "o", data: { type: S.OFFER, resultingStatus: S.OFFER, createdAt: "2026-07-27T12:00:00.000Z" } },
      { id: "r", data: { type: S.RESUBMITTED, resultingStatus: S.RESUBMITTED, createdAt: "2026-09-28T09:00:00.000Z", reconstructed: true } },
    ], "2026-07-01T12:00:00.000Z");
    expect(threadTruth(g).map((x) => x.inv).sort()).toEqual(["I1", "I3"]);
  });

  it("F2: the offer desk counts from a provisional offer rung the thread and the derivation drop", () => {
    const g = assemble(0, "qf2", [
      { id: "o1", data: { type: S.OFFER, resultingStatus: S.OFFER, createdAt: "2026-05-19T12:00:00.000Z" } },
      { id: "o2", data: { type: S.OFFER, resultingStatus: S.OFFER, createdAt: "2026-06-15T12:00:00.000Z", dateProvisional: true } },
    ], "2026-05-01T12:00:00.000Z");
    expect(threadTruth(g).map((x) => `${x.inv} ${x.a} ${x.b}`)).toEqual(["I3 2026-06-15 2026-05-19"]);
  });

  it("F2, fixed for requests (Nick, 14 Dec: count from the import day): a request whose only rung is provisional — the desk counts from the day the card draws", () => {
    const g = assemble(0, "qf2b", [
      { id: "p", data: { type: S.PARTIAL_REQUESTED, resultingStatus: S.PARTIAL_REQUESTED, createdAt: "2025-12-12T15:00:00.000Z", dateProvisional: true } },
    ], "2025-12-11T12:00:00.000Z");
    expect(threadTruth(g).map((x) => `${x.inv} ${x.a} ${x.b}`)).toEqual([]);
  });
});
