/**
 * Asked again v1 — the 16 Dec ruling: a step's stage in a history (spans, a trail, a list of responses) is named by
 * `stepStageName`, which reads the steps before it — never by `stageName(status, { id })`, which reads the query's OPEN
 * request and would name every earlier request of the same stage as the open one.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { isMoreAt, MORE_REQUESTED, stepStageName, STAGE_WORDS, STAGE_REQ } from "./stageWords";

const S = QueryStatus;
describe("Asked again v1 — a step's stage in a history", () => {
  it("Greg's history: the first partial request keeps its name; the one after the partial went is a request for more", () => {
    const h = [S.QUERIED, S.PARTIAL_REQUESTED, S.PARTIAL_SENT, S.PARTIAL_REQUESTED];
    expect(h.map((_, i) => stepStageName(h, i))).toEqual(["Queried", "Partial requested", "Partial sent", MORE_REQUESTED]);
  });
  it("a full request after a partial went is a first full request; after the full went, or a resubmission, it is more", () => {
    expect(isMoreAt([S.QUERIED, S.PARTIAL_SENT, S.FULL_REQUESTED], 2)).toBe(false);
    expect(isMoreAt([S.QUERIED, S.FULL_SENT, S.FULL_REQUESTED], 2)).toBe(true);
    expect(isMoreAt([S.QUERIED, S.RESUBMITTED, S.FULL_REQUESTED], 2)).toBe(true);
  });
  it("only request stages can be more; a send after a send is its own stage's name", () => {
    expect(stepStageName([S.PARTIAL_SENT, S.PARTIAL_SENT], 1)).toBe(STAGE_WORDS[S.PARTIAL_SENT]);
    expect(stepStageName([S.FULL_SENT, S.REVISE_RESUBMIT], 1)).toBe(STAGE_WORDS[S.REVISE_RESUBMIT]);
  });
  it("in a surface's own register, the request for more is still \"More requested\"; the first keeps the register's word", () => {
    const words = { ...STAGE_WORDS, ...STAGE_REQ };
    const h = [S.PARTIAL_REQUESTED, S.PARTIAL_SENT, S.PARTIAL_REQUESTED];
    expect([stepStageName(h, 0, words), stepStageName(h, 2, words)]).toEqual(["Partial req", MORE_REQUESTED]);
  });
});
