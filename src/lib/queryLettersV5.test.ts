/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5, Phase A — what the page reads that it did not before: the queries with no letter picked (the striped
 * band and Pick them), the early-days threshold (1–9 sent), the order of a card's marks and the open letter's
 * attached-letter line. Every figure still comes from `letterFacts` / `resolveLetters`; these only read them.
 */
import { describe, it, expect } from "vitest";
import { ComponentType, QueryStatus } from "../types";
import type { ManuscriptVersion, Query, SubmissionPackage } from "../types";
import type { AnalyticsRow } from "./analytics";
import {
  EARLY_DAYS_BELOW, attachedLine, earlierUnrecorded, earlyDaysLine, letterFacts, letterMarks, resolveLetters, unpickedQueries,
} from "./queryLetters";

const L = (id: string, created: string, x: Partial<ManuscriptVersion> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", componentType: ComponentType.QUERY_LETTER, versionName: id, fileAttached: false, createdDate: created, ...x }) as ManuscriptVersion;
const SYN = { id: "s1", manuscriptId: "m1", userId: "u", componentType: ComponentType.SYNOPSIS, versionName: "Synopsis", fileAttached: false, createdDate: "2026-01-01" } as ManuscriptVersion;
const P = (id: string, ql: string) => ({ id, manuscriptId: "m1", userId: "u", packageName: id, queryLetterVersionId: ql, synopsisVersionId: "", samplePagesVersionId: "", createdDate: "2026-01-01" }) as SubmissionPackage;
const Q = (id: string, sent: string, x: Partial<Query> = {}) => ({ id, manuscriptId: "m1", userId: "u", agentId: "a", status: QueryStatus.QUERIED, dateSent: sent, ...x }) as Query;

describe("unpickedQueries — no letter traced, no sent versions, not withdrawn", () => {
  const vs = [L("a", "2026-03-01"), SYN];
  const pk = [P("p", "a"), P("pnone", "")];
  const qs = [
    Q("free", "2026-04-01"),
    Q("early", "2026-02-01"),
    Q("gone", "2026-04-01", { status: QueryStatus.WITHDRAWN }),
    Q("other", "2026-04-01", { manuscriptId: "m2" }),
    Q("picked", "2026-04-01", { sentVersions: ["a"] }),
    Q("synonly", "2026-04-01", { sentVersions: ["s1"] }),
    Q("viapkg", "2026-04-01", { sentHow: "package", packageId: "p", sentPackageId: "p" }),
    Q("pkgnone", "2026-04-01", { sentHow: "package", packageId: "pnone", sentPackageId: "pnone" }),
  ];
  const ids = unpickedQueries("m1", qs, vs, pk).map((q) => q.id).sort();
  it("lists the unrecorded queries the letters do not count", () => expect(ids).toEqual(["free", "pkgnone"]));
  it("a query sent before the first letter is on that letter's figure and NOT in the band (ruling 2, 2 Dec)", () => {
    const f = letterFacts(vs[0], qs, resolveLetters("m1", qs, vs, pk), new Map());
    expect(f.qs.map((q) => q.id)).toContain("early");
    expect(ids).not.toContain("early");
  });
  it("nothing the letters count is in the band", () => {
    const counted = new Set(letterFacts(vs[0], qs, resolveLetters("m1", qs, vs, pk), new Map()).qs.map((q) => q.id));
    for (const id of ids) expect(counted.has(id), id).toBe(false);
  });
  it("leaves out withdrawn, another manuscript's, picked, recorded-without-a-letter and package-traced queries", () => {
    for (const id of ["gone", "other", "picked", "synonly", "viapkg"]) expect(ids).not.toContain(id);
  });
  it("earlierUnrecorded still counts every unrecorded query, the credited one included (the first letter's note)", () => expect(earlierUnrecorded("m1", qs, vs, pk)).toBe(3));
  it("with no letter yet, the two readings agree", () => expect(unpickedQueries("m1", qs, [SYN], pk).length).toBe(earlierUnrecorded("m1", qs, [SYN], pk)));
  it("a pick (sentVersions written) takes the query out", () => {
    const after = qs.map((q) => (q.id === "free" ? { ...q, sentVersions: ["a"] } : q));
    expect(unpickedQueries("m1", after, vs, pk).map((q) => q.id)).not.toContain("free");
  });
});

describe("the early-days line — 1 to 9 sent", () => {
  it("the threshold is 10", () => expect(EARLY_DAYS_BELOW).toBe(10));
  it("no line at 0 (not sent yet) or at 10 and over", () => {
    expect(earlyDaysLine(0)).toBe("");
    expect(earlyDaysLine(10)).toBe("");
    expect(earlyDaysLine(24)).toBe("");
  });
  it("the ref's words from 1 to 9", () => {
    expect(earlyDaysLine(1)).toBe("Early days: only 1 sent so far");
    expect(earlyDaysLine(9)).toBe("Early days: only 9 sent so far");
  });
});

describe("letterMarks — one per counted query: asked for more, then passed, then no reply yet", () => {
  const row = (id: string, x: Partial<AnalyticsRow>) => [id, { id, hasResponded: false, reachedRequest: false, ...x } as AnalyticsRow] as const;
  const vs = [L("a", "2026-01-01")];
  const qs = [
    Q("w", "2026-02-04", { sentVersions: ["a"] }),
    Q("p", "2026-02-02", { sentVersions: ["a"], status: QueryStatus.REJECTED }),
    Q("m", "2026-02-01", { sentVersions: ["a"], status: QueryStatus.PARTIAL_REQUESTED }),
    Q("x", "2026-02-05", { sentVersions: ["a"], status: QueryStatus.WITHDRAWN }),
  ];
  const rows = new Map([row("w", {}), row("p", { hasResponded: true }), row("m", { hasResponded: true, reachedRequest: true }), row("x", {})]);
  const f = letterFacts(vs[0], qs, resolveLetters("m1", qs, vs, []), rows);
  const marks = letterMarks(f, rows);
  /* the newest-first order of facts.qs is the reverse (w, p, m), so a missing sort shows */
  it("in that order, withdrawn left out", () => expect(marks.map((k) => `${k.q.id}:${k.kind}`)).toEqual(["m:more", "p:passed", "w:wait"]));
  it("as many as the letter's sent figure", () => expect(marks.length).toBe(f.sent));
});

describe("attachedLine — the ref's grammar", () => {
  it("some of the shown rows", () => {
    expect(attachedLine(2, 5, 5)).toBe("2 of 5 have the letter you sent attached");
    expect(attachedLine(1, 4, 4)).toBe("1 of 4 has the letter you sent attached");
    expect(attachedLine(2, 6, 24)).toBe("2 of these 6 have the letter you sent attached");
  });
  it("all of them", () => {
    expect(attachedLine(3, 3, 3)).toBe("All 3 have the letter you sent attached");
    expect(attachedLine(6, 6, 9)).toBe("All these 6 have the letter you sent attached");
    expect(attachedLine(1, 1, 1)).toBe("It has the letter you sent attached");
  });
  it("none shown, nothing to say", () => expect(attachedLine(0, 0, 0)).toBe(""));
});
