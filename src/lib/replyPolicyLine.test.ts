/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 · Phase 2 — the policy line under the reply date: the query's override first, else the agent's
 * raw field; not saved draws nothing (distinct from "they reply"); the words for "they reply" follow the stage.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { nrmnSaved } from "./taskPrecedence";
import { policyLine } from "./replyPolicyLine";

describe("the policy as saved", () => {
  it("the query's own answer first, then the agent's raw field, else null", () => {
    expect(nrmnSaved({ nrmnOverride: true }, { noResponseMeansNo: false })).toBe(true);
    expect(nrmnSaved({ nrmnOverride: false }, { noResponseMeansNo: true })).toBe(false);
    expect(nrmnSaved({}, { noResponseMeansNo: true })).toBe(true);
    expect(nrmnSaved({}, { noResponseMeansNo: false })).toBe(false);
    expect(nrmnSaved({}, {})).toBeNull();
    expect(nrmnSaved(null, null)).toBeNull();
  });
});

describe("the policy line's words", () => {
  it("no reply means no, at any stage, in rust", () => {
    for (const s of [QueryStatus.QUERIED, QueryStatus.FULL_SENT]) expect(policyLine(true, s)).toEqual({ text: "No reply means no", no: true });
  });
  it("they reply: every query at query stage; pages they asked for at a requested-pages stage", () => {
    expect(policyLine(false, QueryStatus.QUERIED)?.text).toBe("They reply to every query");
    for (const s of [QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.RESUBMITTED]) expect(policyLine(false, s)?.text).toBe("They reply on pages they asked for");
  });
  it("not saved: no line", () => {
    expect(policyLine(null, QueryStatus.QUERIED)).toBeNull();
    expect(policyLine(null, QueryStatus.FULL_SENT)).toBeNull();
  });
});
