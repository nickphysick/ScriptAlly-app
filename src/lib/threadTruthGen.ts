/**
 * Thread truth lock v1 — RANDOM BUT VALID THREADS, from a fixed seed, for the generated run (threadTruth.test.ts).
 *
 * A thread here is what a writer, the composer, a journey, a correction or an import can leave in a query's `activity`
 * subcollection: every stage step, in any order the app lets a step be recorded or back-dated in, with repeats,
 * same-day duplicates, a step that returns after a different one, sends without a request, imported provisional
 * rungs (superseded or not), the migration's reconstructed starting step, deletions, an R&R with two full sends,
 * offers, withdrawals and closes, nudges and holding replies. Each thread comes with what the app stores beside it:
 * the query (its derived fields written by the single writer, `recomputedPatch(computeRecomputedFields(log))`) and the
 * feed twins (the top-level `activities` rows, same id, same date).
 */
import { Activity, ActivityType, Agent, Query, QueryStatus } from "../types";
import { computeRecomputedFields, recomputedPatch, type RawActivityDoc } from "./recomputeFields";
import { NUDGE_NESTED_TYPE } from "./logNudge";

export interface GenThread { seed: number; log: RawActivityDoc[]; stored: Query; agent: Agent; feed: Activity[]; nowMs: number }

/** mulberry32: a small seeded generator, so a failing thread can be named by its seed */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const S = QueryStatus;
const DAY = 86_400_000;
export const GEN_NOW = Date.parse("2026-12-14T12:00:00Z");
/** where a step can go next, as the composer offers it (any stage may also be recorded out of turn, below) */
const NEXT: Record<string, QueryStatus[]> = {
  [S.QUERIED]: [S.PARTIAL_REQUESTED, S.FULL_REQUESTED, S.REJECTED, S.PARTIAL_SENT, S.NO_RESPONSE, S.WITHDRAWN, S.OFFER],
  [S.PARTIAL_REQUESTED]: [S.PARTIAL_SENT, S.PARTIAL_SENT, S.PARTIAL_REQUESTED, S.REJECTED, S.WITHDRAWN],
  [S.PARTIAL_SENT]: [S.FULL_REQUESTED, S.PARTIAL_REQUESTED, S.REJECTED, S.NO_RESPONSE, S.OFFER, S.PARTIAL_SENT],
  [S.FULL_REQUESTED]: [S.FULL_SENT, S.FULL_SENT, S.FULL_REQUESTED, S.REJECTED, S.WITHDRAWN],
  [S.FULL_SENT]: [S.OFFER, S.REJECTED, S.REVISE_RESUBMIT, S.FULL_REQUESTED, S.NO_RESPONSE, S.FULL_SENT],
  [S.REVISE_RESUBMIT]: [S.FULL_SENT, S.RESUBMITTED, S.WITHDRAWN],
  [S.RESUBMITTED]: [S.OFFER, S.REJECTED, S.REVISE_RESUBMIT],
  [S.OFFER]: [S.SIGNED, S.WITHDRAWN, S.OFFER],
  [S.REJECTED]: [S.PARTIAL_REQUESTED, S.FULL_REQUESTED],
  [S.NO_RESPONSE]: [S.PARTIAL_REQUESTED, S.REJECTED],
  [S.WITHDRAWN]: [S.OFFER],
  [S.SIGNED]: [],
};
const ALL = Object.values(QueryStatus) as QueryStatus[];
const MATS = [
  [{ kind: "sample", unit: "pages", n: 50 }],
  [{ kind: "sample", unit: "chapters", n: 3 }, { kind: "synopsis" }],
  [{ kind: "full" }],
  [{ kind: "other", text: "A writing CV" }],
];
const ACT: Partial<Record<QueryStatus, ActivityType>> = {
  [S.PARTIAL_SENT]: ActivityType.MATERIALS_SENT, [S.FULL_SENT]: ActivityType.MATERIALS_SENT, [S.RESUBMITTED]: ActivityType.MATERIALS_SENT,
};

/** one thread, from one seed */
export function genThread(seed: number): GenThread {
  const r = rng(seed);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
  const chance = (p: number) => r() < p;
  const qid = `gq${seed}`;
  const log: RawActivityDoc[] = [];
  let n = 0;
  const id = () => `a${seed}-${String(n++).padStart(2, "0")}-${Math.floor(r() * 1e6).toString(36)}`;
  let t = GEN_NOW - (120 + Math.floor(r() * 400)) * DAY;
  const dateSent = new Date(t).toISOString();
  const start = t;
  const step = (status: QueryStatus, at: number, extra: Record<string, unknown> = {}) => {
    const data: Record<string, unknown> = { type: status, resultingStatus: status, createdAt: new Date(at).toISOString(), queryId: qid, ...extra };
    if ((status === S.PARTIAL_REQUESTED || status === S.FULL_REQUESTED || status === S.PARTIAL_SENT || status === S.FULL_SENT) && chance(0.5)) data.materials = pick(MATS);
    log.push({ id: id(), data });
  };

  /* the start: a query step (sometimes an import's provisional one), sometimes none at all */
  if (chance(0.85)) step(S.QUERIED, t, chance(0.2) ? { dateProvisional: true } : {});
  let cur: QueryStatus = S.QUERIED;
  const len = 1 + Math.floor(r() * 9);
  for (let k = 0; k < len; k++) {
    const nexts = NEXT[cur] ?? [];
    if (!nexts.length && !chance(0.2)) break;
    /* mostly a step the composer offers; sometimes any stage at all (a correction, an import, a back-dated record) */
    const s = nexts.length && !chance(0.1) ? pick(nexts) : pick(ALL);
    const gap = chance(0.15) ? 0 : chance(0.15) ? Math.floor(r() * 3) * 3_600_000 : (1 + Math.floor(r() * 40)) * DAY;
    t += gap;
    /* a step recorded later but dated earlier (back-dated) — never before the query went out: the app's validator
       (lib/qcLogic152 `validate`) holds Query sent as the earliest step */
    const at = chance(0.08) ? Math.max(start + DAY, t - (1 + Math.floor(r() * 30)) * DAY) : t;
    step(s, at, chance(0.06) ? { dateProvisional: true } : {});
    /* the same step recorded twice (the composer and a journey, or a double click) */
    if (chance(0.12)) step(s, at + (chance(0.5) ? 0 : 3_600_000));
    if (chance(0.15)) log.push({ id: id(), data: { type: NUDGE_NESTED_TYPE, createdAt: new Date(t + DAY).toISOString(), queryId: qid } });
    if (chance(0.08)) log.push({ id: id(), data: { type: "Agent reply", replyKind: "holding", createdAt: new Date(t + 2 * DAY).toISOString(), queryId: qid } });
    cur = s;
  }
  /* an import's provisional rung for a stage the writer later records for real */
  if (chance(0.12) && log.length) {
    const real = pick(log.filter((d) => d.data.resultingStatus));
    if (real) step(real.data.resultingStatus as QueryStatus, GEN_NOW - 600 * DAY, { dateProvisional: true });
  }
  /* the migration's reconstructed starting step */
  if (chance(0.05)) step(pick(ALL), Date.parse("2026-09-28T09:00:00Z"), { reconstructed: true });
  /* a deletion */
  if (chance(0.2) && log.length > 2) log.splice(Math.floor(r() * log.length), 1);

  /* Asked again v1 · Part 6 — OLD THREADS: what the app wrote before the request picture. A request said what was asked in
     free text (`askedFor`), in the old pair (`materialsType` / `materialsQuantity`, "Other" with its words), and the query
     kept the old "materials requested" fields. Drawn from a stream of its own, so every new thread above is unchanged. */
  const o = rng(seed * 7919 + 13);
  let legacy: Record<string, unknown> = {};
  if (o() < 0.35) {
    const TXT = ["test", "the first three chapters", "A writing CV", "more pages"];
    for (const d of log) {
      const st = d.data.resultingStatus;
      if (st !== S.PARTIAL_REQUESTED && st !== S.FULL_REQUESTED) continue;
      const k = o();
      if (k < 0.3) d.data.askedFor = TXT[Math.floor(o() * TXT.length)];
      else if (k < 0.55) Object.assign(d.data, { materialsType: "Pages", materialsQuantity: 10 });
      else if (k < 0.75) Object.assign(d.data, { materialsType: "Other", materialsQuantity: TXT[Math.floor(o() * TXT.length)] });
      if (o() < 0.3) d.data.replyNote = "Loved the opening";
    }
    legacy = o() < 0.5 ? { materialsRequestedType: "pages", materialsRequestedQuantity: 10 } : { materialsRequestedType: "other", materialsRequestedQuantity: "test" };
  }
  return assemble(seed, qid, log, dateSent, legacy);
}

/** what the app stores beside a thread: the query (its derived fields, from the single writer) and the feed twins */
export function assemble(seed: number, qid: string, log: RawActivityDoc[], dateSent: string, legacy: Record<string, unknown> = {}): GenThread {
  const derived = recomputedPatch(computeRecomputedFields(log));
  const stored = {
    id: qid, userId: "u", agentId: "ag", manuscriptId: "ms", dateSent, sendMethod: "Email", packageId: "",
    status: S.QUERIED, ...legacy, ...Object.fromEntries(Object.entries(derived).filter(([, v]) => v != null)),
  } as unknown as Query;
  const agent = { id: "ag", name: "Greg Panetta", agency: "", responseTimeWeeks: 6 } as unknown as Agent;
  const feed: Activity[] = log
    .filter((d) => d.data.resultingStatus)
    .map((d) => ({
      id: d.id, logEntryId: d.id, userId: "u", queryId: qid, manuscriptId: "ms", date: String(d.data.createdAt),
      activityType: ACT[d.data.resultingStatus as QueryStatus] ?? ActivityType.STATUS_CHANGED,
      resultingStatus: d.data.resultingStatus, description: "", details: "",
      ...(d.data.materials ? { materials: d.data.materials } : {}),
    }) as unknown as Activity);
  return { seed, log, stored, agent, feed, nowMs: GEN_NOW };
}
