/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6, Phase 1 — what a letter includes (`includes`) and its own copy (`letterFile`, `letterFileAt`).
 * Locks: the fallback from the old "How it's structured" text, the shape of the first edit's write, the file write, and
 * the rules' and the type's text (the emulator cases are tests/rules/queryLettersV6.rules.test.ts).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { cleanIncludes, includesWrite, letterFileWrite, letterIncludes, MAX_INCLUDES } from "./queryLetters";

describe("letterIncludes: the stored list, else the old text as one item", () => {
  it("a letter with old text and no list shows that text as its single first item", () => {
    expect(letterIncludes({ notes: "  Opens on the moment the story turns. Comps in the second paragraph.  " }))
      .toEqual(["Opens on the moment the story turns. Comps in the second paragraph."]);
  });
  it("a stored list wins over the old text", () => {
    expect(letterIncludes({ notes: "old", includes: ["Opens with the hook", "Short bio"] })).toEqual(["Opens with the hook", "Short bio"]);
  });
  it("an empty stored list is empty, even with old text (the first edit removed it)", () => {
    expect(letterIncludes({ notes: "old", includes: [] })).toEqual([]);
  });
  it("neither: nothing noted", () => {
    expect(letterIncludes({})).toEqual([]);
    expect(letterIncludes({ notes: "   " })).toEqual([]);
  });
});

describe("the first edit writes the list and leaves the old field alone", () => {
  it("adding to a fallback letter writes the fallback item and the new one, under `includes` only", () => {
    const shown = letterIncludes({ notes: "Opens on the hook." });
    const w = includesWrite([...shown, "Short bio"]);
    expect(Object.keys(w)).toEqual(["includes"]);
    expect(w.includes).toEqual(["Opens on the hook.", "Short bio"]);
  });
  it("removing the fallback item writes an empty list, not a notes delete", () => {
    const w = includesWrite([]);
    expect(w).toEqual({ includes: [] });
    expect("notes" in w).toBe(false);
  });
  it("cleans: trimmed, no empties, at most 24", () => {
    expect(cleanIncludes(["  a ", "", "  ", "b"])).toEqual(["a", "b"]);
    expect(cleanIncludes(Array.from({ length: 30 }, (_, i) => `p${i}`))).toHaveLength(MAX_INCLUDES);
  });
});

describe("the letter file: by name only, with the day", () => {
  it("writes the name (capped at 256) and an ISO day", () => {
    const at = new Date("2026-12-05T10:00:00.000Z");
    expect(letterFileWrite(" Hook-first.docx ", at)).toEqual({ letterFile: "Hook-first.docx", letterFileAt: "2026-12-05T10:00:00.000Z" });
    expect(letterFileWrite("x".repeat(300), at).letterFile).toHaveLength(256);
  });
});

describe("the data contract and the rules' text", () => {
  const types = readFileSync("src/types.ts", "utf8");
  const rules = readFileSync("firestore.rules", "utf8");
  it("the type carries the three additive fields", () => {
    expect(types).toMatch(/\n  includes\?: string\[\];/);
    expect(types).toMatch(/\n  letterFile\?: string;/);
    expect(types).toMatch(/\n  letterFileAt\?: string;/);
  });
  it("isValidVersion checks each", () => {
    expect(rules).toContain("&& (!data.keys().hasAny(['includes']) || (data.includes is list && data.includes.size() <= 24))");
    expect(rules).toContain("&& (!data.keys().hasAny(['letterFile']) || (data.letterFile is string && data.letterFile.size() <= 256))");
    expect(rules).toContain("&& (!data.keys().hasAny(['letterFileAt']) || (data.letterFileAt is string && data.letterFileAt.size() <= 64));");
  });
  it("the versions update allowlist carries all three (hasOnly denies an unlisted key silently)", () => {
    const block = rules.slice(rules.indexOf("match /versions/{versionId}"), rules.indexOf("ROUTE: SubmissionPackages"));
    expect(block).toContain("'compIds', 'changes', 'includes', 'letterFile', 'letterFileAt'])");
  });
  it("updateVersion's field list names them", () => {
    const db = readFileSync("src/lib/db.tsx", "utf8");
    expect(db).toContain('"compIds" | "changes" | "includes" | "letterFile" | "letterFileAt", unknown>>');
  });
});

/* ══ Phase 3: the results block's four groups and the table's order ══════════════════════════════════════════════ */
import { QueryStatus, type ManuscriptVersion, type Query } from "../types";
import type { AnalyticsRow } from "./analytics";
import { buildRows } from "./analytics";
import {
  RESULT_GROUPS, RESULT_LABEL, attachedOfLine, letterFacts, lettersFor, resolveLetters, resultBarLabel, resultGroupOf, resultGroups,
  sortQueries, statusRank,
} from "./queryLetters";

const row = (x: Partial<AnalyticsRow>) => ({ reachedRequest: false, reachedFull: false, reachedOffer: false, ...x }) as AnalyticsRow;
const q = (id: string, status: QueryStatus, dateSent = "2026-10-01T00:00:00.000Z") => ({ id, status, dateSent }) as Query;

describe("resultGroupOf: how far each query GOT, not where it stands", () => {
  it("a full request or an offer → Asked for the full, whatever the status now", () => {
    expect(resultGroupOf(q("a", QueryStatus.REJECTED), new Map([["a", row({ reachedRequest: true, reachedFull: true })]]))).toBe("full");
    expect(resultGroupOf(q("b", QueryStatus.SIGNED), new Map([["b", row({ reachedRequest: true, reachedFull: true, reachedOffer: true })]]))).toBe("full");
  });
  it("a partial and no further → Asked for a partial, even once rejected", () => {
    expect(resultGroupOf(q("a", QueryStatus.REJECTED), new Map([["a", row({ reachedRequest: true })]]))).toBe("partial");
  });
  it("no request yet: open → Waiting to hear; closed → Closed with no request", () => {
    const rows = new Map<string, AnalyticsRow>();
    expect(resultGroupOf(q("a", QueryStatus.QUERIED), rows)).toBe("waiting");
    for (const s of [QueryStatus.REJECTED, QueryStatus.NO_RESPONSE, QueryStatus.WITHDRAWN]) expect(resultGroupOf(q("a", s), rows), s).toBe("closed");
  });
  it("the four names, in order", () => {
    expect(RESULT_GROUPS.map((k) => RESULT_LABEL[k])).toEqual(["Asked for the full", "Asked for a partial", "Waiting to hear", "Closed with no request"]);
    expect(resultBarLabel({ full: 9, partial: 6, waiting: 10, closed: 8 }))
      .toBe("Asked for the full: 9, Asked for a partial: 6, Waiting to hear: 10, Closed with no request: 8");
  });
});

describe("the harness: every letter's groups add up, and full + partial is exactly 'asked for more'", () => {
  /* the committed snapshot of the dev account (tests/emulator-seed/harness.json), through the real buildRows and letterFacts */
  const h = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
  const col = (c: string) => Object.entries(h.docs).filter(([p]) => p.split("/").length === 4 && p.split("/")[2] === c).map(([p, d]) => ({ id: p.split("/")[3], ...d }));
  const ms = col("manuscripts"), qs = col("queries") as unknown as Query[], acts = col("activities"), ags = col("agents"), vs = col("versions") as unknown as ManuscriptVersion[], pk = col("packages");
  const all: { letter: string; sent: number; more: number; g: Record<string, number>; groupOf: Map<string, string>; qs: Query[] }[] = [];
  for (const m of ms) {
    const mq = qs.filter((x) => x.manuscriptId === m.id);
    const rows = new Map(buildRows(mq, acts as never, ags as never, Date.parse("2026-12-06T12:00:00Z")).map((r) => [r.id, r]));
    const res = resolveLetters(m.id, mq, vs, pk as never);
    for (const l of lettersFor(m.id, vs)) {
      const f = letterFacts(l, mq, res, rows);
      all.push({ letter: l.versionName, sent: f.sent, more: f.more, g: resultGroups(f, rows), groupOf: new Map(f.qs.map((x) => [x.id, resultGroupOf(x, rows)])), qs: f.qs });
    }
  }
  const sentLetters = all.filter((a) => a.sent > 0);
  it("the population is not empty, and holds the two queries rejected after a request", () => {
    expect(sentLetters.length).toBeGreaterThanOrEqual(5);
    const cf = all.find((a) => a.letter === "Comps-forward")!;
    expect(cf.sent).toBe(33);
    for (const id of ["seed-query-14", "cor-closed"]) {
      const x = cf.qs.find((y) => y.id === id)!;
      expect(x.status, id).toBe(QueryStatus.REJECTED);
      expect(["full", "partial"], id).toContain(cf.groupOf.get(id));
    }
  });
  it("the four groups add up to the number sent", () => {
    for (const a of sentLetters) expect(a.g.full + a.g.partial + a.g.waiting + a.g.closed, a.letter).toBe(a.sent);
  });
  it("full + partial is 'asked for more', letter by letter", () => {
    for (const a of sentLetters) expect(a.g.full + a.g.partial, a.letter).toBe(a.more);
  });
});

describe("the queries table's order", () => {
  const name = (x: Query) => ({ a: "Priya Okafor", b: "daniel Reyes", c: "Hannah Lindqvist", d: "Ben Whitlow" } as Record<string, string>)[x.id];
  const qs = [q("a", QueryStatus.QUERIED, "2026-08-03"), q("b", QueryStatus.FULL_REQUESTED, "2026-08-05"), q("c", QueryStatus.REJECTED, "2026-09-01"), q("d", QueryStatus.QUERIED, "2026-09-09")];
  it("default: status, furthest along first, then newest sent", () => {
    expect(sortQueries(qs, "status", 1, name).map((x) => x.id)).toEqual(["b", "d", "a", "c"]);
  });
  it("agent: A to Z, then Z to A", () => {
    expect(sortQueries(qs, "agent", 1, name).map((x) => x.id)).toEqual(["d", "b", "c", "a"]);
    expect(sortQueries(qs, "agent", -1, name).map((x) => x.id)).toEqual(["a", "c", "b", "d"]);
  });
  it("sent: newest first, then oldest first", () => {
    expect(sortQueries(qs, "sent", 1, name).map((x) => x.id)).toEqual(["d", "c", "b", "a"]);
    expect(sortQueries(qs, "sent", -1, name).map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
  });
  it("every status has a rank, offers and signed first, closed last", () => {
    for (const s of Object.values(QueryStatus)) expect(statusRank(s), s).toBeLessThan(12);
    expect(statusRank(QueryStatus.OFFER)).toBeLessThan(statusRank(QueryStatus.FULL_REQUESTED));
    expect(statusRank(QueryStatus.QUERIED)).toBeLessThan(statusRank(QueryStatus.REJECTED));
  });
  it("the attached line", () => expect(attachedOfLine(6, 24)).toBe("6 of 24 have the letter you sent attached"));
});
