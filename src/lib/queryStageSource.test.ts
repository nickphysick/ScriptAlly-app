/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query stage source v1 — ONE SOURCE FOR A QUERY'S STAGE AND ITS DATES.
 *
 * L1 — a step written into a query's own `activity` log moves the query's stored stage. Through the plan commit (the
 *      Query Centre's, the card journeys' and the To-do desks' one write path) on an in-memory Firestore, with a plan that
 *      carries NO recomputed fields of its own; and, for every other writer of a status-bearing step, a census that the
 *      writer recomputes. Mutations: drop `recomputeAtCommit` from `commitPlan` / `commitMany`; drop `recompute(queryId)`
 *      from `recordMaterialsSent`.
 * L3 — a request in both stores on different days shows the LOG's day everywhere: the desk and the list chip
 *      (`sendAskMs` / `deskCount`), the tray (`requestAskedMs`), the Query Centre's send journey (`SEND_SPEC.init`) and the
 *      card's "With you since" (`sinceLine` over the log's steps). Mutation: prefer the top-level row in `sendAskMs`.
 */
import { openRequestOf } from "./requestPictures";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fakeStore } from "../test/fakeFirestore";
import { fakeFirestoreFull } from "../test/fakeFirestoreFull";
vi.mock("firebase/firestore", () => fakeFirestoreFull);
vi.mock("./firebase", () => ({ db: {}, handleFirestoreError: () => {}, OperationType: {} }));
import { commitMany, commitPlan, type WritePlan } from "./qc152Write";
import { computeRecomputedFields, recomputedPatch } from "./recomputeFields";
import { requestAskedMs } from "./todoTray";
import { sinceLine } from "./qcard169";
import { sendAskMs, deskCount } from "../components/todo/ws/wsStartDays";
import { SEND_SPEC } from "../components/queries/centre/cjSend";
import { QueryStatus, type Activity, type Query } from "../types";

const UID = "u1";
const at = (iso: string) => ({ seconds: Date.parse(iso) / 1000, nanoseconds: 0, toMillis: () => Date.parse(iso) });

/* ── L1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
describe("L1 — a step written through the plan commit moves the stored stage", () => {
  const Q = (id: string) => `users/${UID}/queries/${id}`;
  beforeEach(() => {
    fakeStore.reset();
    for (const id of ["q1", "q2"]) {
      fakeStore.docs.set(Q(id), { id, status: "Full Requested", fullRequestedDate: "2026-06-20T12:00:00.000Z", agentId: "a1" });
      fakeStore.docs.set(`${Q(id)}/activity/req`, { type: "Full Requested", resultingStatus: "Full Requested", createdAt: at("2026-06-20T12:00:00.000Z") });
    }
  });
  /* a plan that writes a "Full Sent" step and its feed twin, and says nothing about the query's derived fields */
  const sentPlan = (qid: string): WritePlan => ({
    queryId: qid,
    set: [
      { path: `queries/${qid}/activity/sent`, data: { type: "Full Sent", resultingStatus: "Full Sent", createdAt: "2026-08-21T15:19:44.000Z" } },
      { path: `activities/sent-${qid}`, data: { queryId: qid, resultingStatus: "Full Sent", date: "2026-08-21T15:19:44.000Z" } },
    ],
    del: [], query: {},
  });

  it("commitPlan: the stored status becomes Full Sent, with its date", async () => {
    await commitPlan(UID, sentPlan("q1"));
    const q = fakeStore.docs.get(Q("q1"))!;
    expect(q.status).toBe(QueryStatus.FULL_SENT);
    expect(q.fullSentDate).toBe("2026-08-21T15:19:44.000Z");
    expect(q.fullRequestedDate).toBe("2026-06-20T12:00:00.000Z");
  });
  it("commitMany: each query's stored status becomes Full Sent", async () => {
    await commitMany(UID, [sentPlan("q1"), sentPlan("q2")]);
    expect(fakeStore.docs.get(Q("q1"))!.status).toBe(QueryStatus.FULL_SENT);
    expect(fakeStore.docs.get(Q("q2"))!.status).toBe(QueryStatus.FULL_SENT);
  });
  it("a plan's own stale derived fields lose to the log the commit read", async () => {
    await commitPlan(UID, { ...sentPlan("q1"), query: { status: QueryStatus.FULL_REQUESTED } });
    expect(fakeStore.docs.get(Q("q1"))!.status).toBe(QueryStatus.FULL_SENT);
  });
  it("a plan that touches no step leaves the stage alone", async () => {
    await commitPlan(UID, { queryId: "q1", set: [], del: [], query: { personalisationNotes: "x" } });
    expect(fakeStore.docs.get(Q("q1"))!.status).toBe(QueryStatus.FULL_REQUESTED);
  });
});

/* every other writer of a status-bearing step into a query's log recomputes; a status-less step (a nudge, an agent's
   holding reply, an offer call) carries no stage, so it has nothing to recompute */
const SRC = join(__dirname, "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");
const body = (src: string, head: string) => {
  const i = src.indexOf(head);
  expect(i, head).toBeGreaterThan(-1);
  const next = src.slice(i + head.length).search(/\n  const [a-zA-Z]+ = (?:useCallback\()?async|\nexport (?:async )?function /);
  return src.slice(i, next < 0 ? undefined : i + head.length + next);
};
const RECOMPUTES = /\brecompute\(|recomputeQuery\(|recomputeQueryOnline\(|withRecompute\(|recomputeAtCommit\(/;

describe("L1 — every direct writer of a status-bearing step recomputes", () => {
  const db = read("lib/db.tsx");
  for (const fn of ["addQuery", "updateQueryStatus", "recordMaterialsSent", "deleteActivities", "moveActivity", "editActivity", "recordOfferDecision"]) {
    it(`db.tsx ${fn}`, () => expect(body(db, `  const ${fn} = async`)).toMatch(RECOMPUTES));
  }
  it("recordQueryResponse, saveOfferDecision, the imports, the edit save, the entry delete, the migration", () => {
    expect(body(read("lib/recordResponse.ts"), "export async function recordQueryResponse")).toMatch(RECOMPUTES);
    expect(body(read("lib/queryActions/stepSaves.ts"), "export async function saveOfferDecision")).toMatch(RECOMPUTES);
    for (const f of ["lib/smartImportCommit.ts", "lib/emailImportCommit.ts", "lib/saveQueryEdits.ts", "lib/entryDeleteWrite.ts", "lib/migrateDerivedStatus.ts"]) expect(read(f), f).toMatch(RECOMPUTES);
  });
  it("commitPlan and commitMany fold the derivation in at the commit", () => {
    const w = read("lib/qc152Write.ts");
    expect(body(w, "export async function commitPlan")).toContain("recomputeAtCommit(");
    expect(body(w, "export async function commitMany")).toContain("recomputeAtCommit(");
  });
  it("no file writes into a query's log unless it is one of the above or writes only status-less steps", () => {
    const KNOWN = new Set(["lib/db.tsx", "lib/recordResponse.ts", "lib/queryActions/stepSaves.ts", "lib/smartImportCommit.ts", "lib/emailImportCommit.ts",
      "lib/saveQueryEdits.ts", "lib/entryDeleteWrite.ts", "lib/migrateDerivedStatus.ts", "lib/qc152Write.ts", "lib/qc1522Write.ts", "lib/queryActions/respondStages.ts",
      /* status-less: a nudge, an offer call, a holding reply */
      "lib/nudgeWrite.ts", "components/queryActions/journeys/OfferJourney.tsx"]);
    const found: string[] = [];
    const walk = (d: string) => { for (const n of readdirSync(join(SRC, d))) { const p = join(d, n); if (statSync(join(SRC, p)).isDirectory()) walk(p); else if (/\.tsx?$/.test(n) && !/\.test\./.test(n)) {
      const s = read(p);
      if (/(?:setDoc|\.set)\(\s*doc\([^)]*"activity"/.test(s) || /path: `queries\/\$\{[^}]+\}\/activity\//.test(s)) found.push(p);
    } } };
    walk("lib"); walk("components");
    expect(found.length).toBeGreaterThan(5);
    expect(found.filter((f) => !KNOWN.has(f))).toEqual([]);
  }, 30_000);
  it("the two seeds that re-seed a query delete its old log with it", () => {
    for (const f of ["seedRowJourneys.mjs", "seedPackages.mjs"]) {
      const s = readFileSync(join(SRC, "..", "tests", "e2e", f), "utf8");
      expect(s, f).toMatch(/getDocs\(collection\(db, "users", uid, "queries", id, "activity"\)\)\)\.docs\) await deleteDoc/);
    }
  });
});

/* ── L3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
describe("L3 — a request in both stores on different days shows the log's day everywhere", () => {
  const NOW = new Date(2026, 11, 12, 12).getTime();
  const LOG_ASKED = "2026-06-28T12:00:00.000Z", FEED_ASKED = "2026-11-18T12:00:00.000Z";
  /* the query's own log: queried, then the partial asked for on 28 Jun; the stored fields are what the derivation makes of it */
  const log = [
    { id: "q", data: { type: "Queried", resultingStatus: "Queried", createdAt: "2026-05-02T12:00:00.000Z" } },
    { id: "r", data: { type: "Partial Requested", resultingStatus: "Partial Requested", createdAt: LOG_ASKED } },
  ];
  const derived = recomputedPatch(computeRecomputedFields(log));
  const q = { id: "g1", userId: UID, agentId: "a1", manuscriptId: "m1", dateSent: "2026-05-02T12:00:00.000Z", ...derived } as unknown as Query;
  /* the top-level feed carries the same request on another day */
  const feed = [{ id: "f", queryId: "g1", resultingStatus: QueryStatus.PARTIAL_REQUESTED, date: FEED_ASKED, activityType: "status_change" } as unknown as Activity];
  const day = (ms: number | null | undefined) => (ms == null ? null : new Date(ms).toISOString().slice(0, 10));

  it("the stored stage is the log's: Partial Requested, asked 28 Jun", () => {
    expect(q.status).toBe(QueryStatus.PARTIAL_REQUESTED);
    expect(day(Date.parse(String(q.partialRequestedDate)))).toBe("2026-06-28");
  });
  it("the desk's timeline and its day count (sendAskMs, deskCount): 28 Jun", () => {
    expect(day(sendAskMs(q, NOW))).toBe("2026-06-28");
    const c = deskCount({ kind: "send", query: q, first: "Greg", key: "k" } as never, { today: new Date(2026, 11, 12), nowMs: NOW, logOf: () => feed, quietFacts: () => ({}) as never });
    expect(c?.days).toBe(167);
  });
  it("the tray's request figure (requestAskedMs): 28 Jun", () => {
    expect(day(requestAskedMs({ taskType: "partial_requested" } as never, q))).toBe("2026-06-28");
  });
  it("the Query Centre's send journey (SEND_SPEC.init): 28 Jun", () => {
    const s = SEND_SPEC.init({ q, first: "Greg", nowMs: NOW, book: null as never, synopses: [], versions: [], weeks: null, othersN: 0, log: feed, book_queries: [q] });
    expect(day(s.askMs)).toBe("2026-06-28");
  });
  it("the card's \"With you since\" (sinceLine, given the query's stage time): 28 Jun", () => {
    const steps = log.map((x) => ({ key: x.id, status: x.data.resultingStatus as QueryStatus, kind: null, ms: Date.parse(x.data.createdAt), chips: [] }));
    expect(sinceLine(q.status, steps as never, null, NOW, Date.parse(String(q.lastStatusChange)))).toBe("With you since 28 Jun");
  });
  /* RE-POINTED (Asked again v1 · Call 2, ruling 14 Dec): a second partial request with nothing between is the SAME
     request changed (rule 2), and a changed request keeps its first date. Before: the desk and the card counted from
     the later request (3 Sep). After: both count from the day the agent asked (28 Jun); the change is drawn on the card
     as "Changed 3 Sep". */
  it("asked again with nothing between: the request keeps its first day, on the desk and on the card alike", () => {
    const again = [...log, { id: "r2", data: { type: "Partial Requested", resultingStatus: "Partial Requested", createdAt: "2026-09-03T12:00:00.000Z" } }];
    const q2 = { ...q, ...recomputedPatch(computeRecomputedFields(again)) } as unknown as Query;
    const firstOnly = [{ key: "r", status: QueryStatus.PARTIAL_REQUESTED, kind: null, ms: Date.parse(LOG_ASKED), chips: [] }];
    expect(day(sendAskMs(q2, NOW))).toBe("2026-06-28");
    /* the card passes the request's asked day as the stage time (QcCard152 → requestPictures openRequestOf) */
    expect(sinceLine(q2.status, firstOnly as never, null, NOW, openRequestOf(q2)?.askedMs ?? null)).toBe("With you since 28 Jun");
  });
});

