/**
 * Asked again v1 — the list surfaces read a query's open request off its STORED fields (lib/requestPictures); the
 * history's surfaces read the request picture (lib/requestPicture). This locks that they never disagree: over 3,000
 * generated histories (lib/threadTruthGen) and the named shapes, what `recomputeQuery` would store gives the same
 * open request — its kind, whether it is a request for more, and the day it was asked — as the picture of the history.
 */
import { describe, it, expect, vi } from "vitest";
vi.mock("./firebase", () => ({ db: {}, auth: {}, app: {}, handleFirestoreError: () => {}, OperationType: {} }));
import { QueryStatus as S, type Query } from "../types";
import { genThread } from "./threadTruthGen";
import { computeRecomputedFields, recomputedPatch, type RawActivityDoc } from "./recomputeFields";
import { requestPicture } from "./requestPicture";
import { indexQueries, openRequestOf, storedRequestOf } from "./requestPictures";

const N = 3000;
const stored = (log: RawActivityDoc[]) => ({ id: "q", ...recomputedPatch(computeRecomputedFields(log)) }) as unknown as Query;
const pictured = (log: RawActivityDoc[]) => requestPicture(log.map((d) => ({ id: d.id, ...d.data })));
const step = (id: string, status: S, iso: string): RawActivityDoc => ({ id, data: { type: status, resultingStatus: status, createdAt: iso } });
const day = (ms: number | null | undefined) => (ms == null ? null : new Date(ms).toISOString().slice(0, 10));

/* the history holds a send of the open request's kind whose date is unknown */
function undatedSend(seed: number): boolean {
  const g = genThread(seed);
  const o = pictured(g.log).open;
  const kinds = o?.kind === "partial" ? [S.PARTIAL_SENT] : [S.FULL_SENT, S.RESUBMITTED];
  return g.log.some((d) => d.data.dateProvisional === true && kinds.includes((d.data.resultingStatus ?? d.data.type) as S));
}

function agree(log: RawActivityDoc[]): string | null {
  const s = storedRequestOf(stored(log));
  const o = pictured(log).open;
  /* the asked day is compared where the query stores one: an imported request whose date is only an ordering key is
     stored as "date needed" (recomputeFields stageDate), and no surface reads a day off it */
  const dated = !!s && s.kind !== "rr" && s.askedMs != null;
  const a = s ? [s.kind, s.more, dated ? day(s.askedMs) : null] : null;
  const b = o ? [o.kind, o.more, dated ? day(o.askedMs) : null] : null;
  return JSON.stringify(a) === JSON.stringify(b) ? null : `stored ${JSON.stringify(a)} ≠ picture ${JSON.stringify(b)}`;
}

describe("Asked again v1 — the stored fields and the picture agree on the open request", () => {
  it("the named shapes", () => {
    const Q = step("q", S.QUERIED, "2026-06-01T10:00:00Z");
    const cases: Record<string, RawActivityDoc[]> = {
      "a first partial request": [Q, step("r", S.PARTIAL_REQUESTED, "2026-06-28T10:00:00Z")],
      "more after a send (Greg's 18 Nov)": [Q, step("r", S.PARTIAL_REQUESTED, "2026-06-28T10:00:00Z"), step("s", S.PARTIAL_SENT, "2026-07-01T10:00:00Z"), step("m", S.PARTIAL_REQUESTED, "2026-11-18T10:00:00Z")],
      "changed while open keeps its first day": [Q, step("r", S.PARTIAL_REQUESTED, "2026-06-28T10:00:00Z"), step("c", S.PARTIAL_REQUESTED, "2026-07-02T10:00:00Z")],
      "recorded twice": [Q, step("r", S.PARTIAL_REQUESTED, "2026-06-28T00:00:00Z"), step("t", S.PARTIAL_REQUESTED, "2026-06-28T17:17:00Z")],
      "a full asked for while a partial is owed": [Q, step("r", S.PARTIAL_REQUESTED, "2026-06-28T10:00:00Z"), step("f", S.FULL_REQUESTED, "2026-07-02T10:00:00Z")],
      "a full asked for after a resubmission": [Q, step("f", S.FULL_REQUESTED, "2026-06-02T10:00:00Z"), step("fs", S.FULL_SENT, "2026-06-05T10:00:00Z"), step("rr", S.REVISE_RESUBMIT, "2026-07-01T10:00:00Z"), step("re", S.RESUBMITTED, "2026-08-01T10:00:00Z"), step("f2", S.FULL_REQUESTED, "2026-09-01T10:00:00Z")],
    };
    const off = Object.entries(cases).map(([k, log]) => [k, agree(log)]).filter(([, e]) => e);
    expect(off).toEqual([]);
    expect(storedRequestOf(stored(cases["more after a send (Greg's 18 Nov)"]))?.more).toBe(true);
    expect(day(storedRequestOf(stored(cases["changed while open keeps its first day"]))?.askedMs)).toBe("2026-06-28");
  });

  it(`${N} generated histories: no disagreement`, () => {
    const off: string[] = [];
    let open = 0, more = 0;
    for (let seed = 1; seed <= N; seed++) {
      const g = genThread(seed);
      const e = agree(g.log);
      if (e) off.push(`seed ${seed}: ${e}`);
      const o = pictured(g.log).open;
      if (o) { open++; if (o.more) more++; }
    }
    /* THE ONE NAMED EXCEPTION (lib/requestPictures): a send whose date is unknown (imported, "date needed") is stored as
       no date, so the stored fields read the request after it as a first request. Counted, and nothing else may differ. */
    const undated = off.filter((x) => /stored \["(partial|full)",false,/.test(x) && /picture \["(partial|full)",true,/.test(x));
    const unexplained = off.filter((x) => !undated.includes(x) || !undatedSend(Number(x.match(/seed (\d+)/)![1])));
    expect(unexplained.slice(0, 5)).toEqual([]);
    expect(undated.length).toBeLessThan(N / 50);
    /* the run reaches the shapes it is about */
    expect(open).toBeGreaterThan(200);
    expect(more).toBeGreaterThan(20);
  });

  it("given only an id, the indexed query answers", () => {
    indexQueries([{ id: "g", status: S.PARTIAL_REQUESTED, partialSentDate: "2026-07-01T10:00:00Z", partialRequestedDate: "2026-11-18T10:00:00Z" } as never]);
    expect(openRequestOf({ id: "g" })?.more).toBe(true);
    expect(openRequestOf({ id: "nobody" })).toBeNull();
  });
});
