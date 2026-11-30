/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do housekeeping v1 — the pure half.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus, type Agent } from "../types";
import { asksMoot } from "./asksMoot";
import { asksOf } from "./todoBatch54";
import { asksDone, blankHouse, clipWords, fillDone, houseAny, houseAnswer, houseAsks, houseDiffs, houseToAgent, houseToQuery, sameWords } from "./todoHouse";
import { agentTaskNeeds, groupHousekeeping, taskSurvivesMute } from "./todoHousekeeping";

const ag = (materialsWanted: string[]): Agent => ({ id: "a", name: "Tom Ellery", materialsWanted } as unknown as Agent);

describe("the asks and what they pre-fill", () => {
  const a = houseAsks(ag(["Query letter", "Synopsis", "First 10 pages"]))!;
  it("reads the three, and the sample's amount", () => expect(a).toMatchObject({ ql: true, syn: true, asksSample: true, sample: { unit: "pages", amt: 10 }, other: [] }));
  it("pre-fills from them", () => expect(clipWords(houseAnswer(a))).toBe("query letter, synopsis and 10 pages"));
  it("same-as words", () => expect(sameWords(houseAnswer(a))).toBe("Query letter, synopsis, 10 pages"));
  it("only something else saved is still saved", () => {
    const o = houseAsks(ag(["Author bio", "A one-page pitch · Comps"]))!;
    expect(o.other).toEqual(["Author bio", "A one-page pitch", "Comps"]);
    expect(houseDiffs(o, houseAnswer(o))).toEqual([]);
  });
  it("nothing saved is null, and nothing is filled in", () => { expect(houseAsks(ag([]))).toBeNull(); expect(houseAny(houseAnswer(null))).toBe(false); });
});

describe("how it differs", () => {
  const a = houseAsks(ag(["Query letter", "First 10 pages"]))!;
  it("the ref's three ways of saying it", () => {
    const x = { ...houseAnswer(a), syn: true, s: { unit: "chapters" as const, amt: 3, from: 1, sect: false, fu: null } };
    expect(houseDiffs(a, x)).toEqual(["a synopsis they don’t ask for", "first 3 chapters, not first 10 pages"]);
    expect(houseDiffs(a, { ...houseAnswer(a), ql: false })).toEqual(["no query letter"]);
    expect(houseDiffs(a, { ...houseAnswer(a), samp: false })).toEqual(["no sample"]);
  });
  it("nothing differs, nothing said; no asks, nothing said", () => { expect(houseDiffs(a, houseAnswer(a))).toEqual([]); expect(houseDiffs(null, { ...blankHouse(), syn: true })).toEqual([]); });
});

describe("what is written", () => {
  const x = { ...blankHouse(), ql: true, samp: true, x: "Author bio" };
  it("a query's, in the log's own shape with the Other item", () => expect(houseToQuery(x)).toEqual(["Query Letter", { material: "Sample Pages", type: "chapters", quantity: 3 }, { material: "Other", type: "other", quantity: "Author bio" }]));
  it("an agent's, through the agent's encoder — and it reads back as it was set", () => {
    const stored = houseToAgent({ ...x, x: "A pitch" });
    expect(stored).toEqual(["Query letter", "First 3 chapters", "A pitch"]);
    expect(asksOf(ag(stored))).toMatchObject({ ql: true, syn: false, asksSample: true, sample: { unit: "chapters", amt: 3 } });
  });
  it("the success lines", () => {
    expect(fillDone(9).line).toBe("All 9 queries now say what you sent.");
    expect(asksDone(3)).toBe("Those three agents now say what materials they ask for.");
    expect(asksDone(1)).toBe("That agent now says what materials they ask for.");
  });
});

describe("Phase 5 · no asks task once every query is closed", () => {
  const q = (status: QueryStatus, agentId = "a") => ({ agentId, status });
  it("closed every way it can be: moot; one open, signed, or none at all: not", () => {
    expect(asksMoot("a", [q(QueryStatus.NO_RESPONSE), q(QueryStatus.REJECTED), q(QueryStatus.WITHDRAWN)])).toBe(true);
    for (const s of Object.values(QueryStatus).filter((x) => ![QueryStatus.NO_RESPONSE, QueryStatus.REJECTED, QueryStatus.WITHDRAWN].includes(x))) expect(asksMoot("a", [q(QueryStatus.REJECTED), q(s)]), s).toBe(false);
    expect(asksMoot("a", [])).toBe(false);
    expect(asksMoot("a", [q(QueryStatus.REJECTED, "b")])).toBe(false);
  });
  const agent = { id: "a", name: "Tom", mswlNotes: "", materialsWanted: [], responseTimeWeeks: 6 } as unknown as Agent;
  const card = { taskType: "data_quality_poor", relatedRecordId: "a", who: "Tom" } as never;
  it("the group loses that agent and keeps its other gaps", () => {
    expect(groupHousekeeping([card], [agent], [], [q(QueryStatus.REJECTED)] as never).map((g) => g.rule)).toEqual(["dq_mswl"]);
    expect(groupHousekeeping([card], [agent], [], [q(QueryStatus.QUERIED)] as never).map((g) => g.rule)).toEqual(["dq_materials", "dq_mswl"]);
  });
  it("and where it was the agent's only gap, there is no task at all", () => {
    const only = { ...agent, mswlNotes: "x" } as Agent;
    expect(agentTaskNeeds(only, [q(QueryStatus.REJECTED)])).toEqual([]);
    expect(taskSurvivesMute("data_quality_poor", only, [], [q(QueryStatus.REJECTED)])).toBe(false);
    expect(taskSurvivesMute("data_quality_poor", only, [], [q(QueryStatus.QUERIED)])).toBe(true);
  });
});
