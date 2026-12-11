/**
 * Materials overview v4 (brief 3 of materials-four-tabs-v1, 11 Dec) — the Overview's two states and what the up-and-
 * running page shows. Every function here is pure and lives in lib/materialsOverview.ts; each was seen to fail first.
 */
import { describe, it, expect } from "vitest";
import { QueryStatus } from "../types";
import type { Manuscript, Query } from "../types";
import { overviewMode, overviewLine, OVERVIEW_LINE_NONE } from "./materialsOverview";

const ms = (x: Partial<Manuscript> = {}) => ({ id: "m1", title: "Murphy's Day Out", ...x }) as Manuscript;
const Q = (id: string, x: Partial<Query> = {}) =>
  ({ id, manuscriptId: "m1", userId: "u", agentId: "a1", status: QueryStatus.QUERIED, dateSent: "2026-05-01", ...x }) as Query;

describe("which state shows — day one until the first logged query", () => {
  it("no manuscript: day one", () => {
    expect(overviewMode(null, [Q("q1")])).toBe("day-one");
  });
  it("a manuscript with no query logged against it: day one (another book's queries do not count)", () => {
    expect(overviewMode(ms(), [])).toBe("day-one");
    expect(overviewMode(ms(), [Q("q1", { manuscriptId: "m2" })])).toBe("day-one");
  });
  it("from the first logged query: up and running — a withdrawn query was logged too", () => {
    expect(overviewMode(ms(), [Q("q1")])).toBe("running");
    expect(overviewMode(ms(), [Q("q1", { status: QueryStatus.WITHDRAWN })])).toBe("running");
  });
});

describe("the header's line", () => {
  it("names the book, or says where things will live", () => {
    expect(overviewLine("Murphy's Day Out")).toBe("Everything saved for Murphy's Day Out");
    expect(overviewLine(null)).toBe(OVERVIEW_LINE_NONE);
    expect(OVERVIEW_LINE_NONE).toBe("Everything you send to agents will live here");
  });
});

/* Nick's correction 6: every tile counts what its shelf counts */
import { materialsTallies, selectMaterialsOverview } from "./materialsOverview";
import { extrasOf } from "./packagesV26";
describe("Supplementary counts what the shelf counts (extrasOf)", () => {
  it("an extra with no name yet is on the shelf, so it is in the count", () => {
    const book = ms({ extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "  " }] } as Partial<Manuscript>);
    const o = selectMaterialsOverview({ ms: book, queries: [], materials: [], packages: [], agents: [], rows: new Map() });
    expect(o.extras.count).toBe(extrasOf(book).length);
    expect(materialsTallies([book], book, [], []).library).toBe(extrasOf(book).length);
  });
});
