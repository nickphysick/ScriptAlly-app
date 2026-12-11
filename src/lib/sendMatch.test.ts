/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card thread v1 (B8) — the match rule: a send matches the agent's most recent request before it when the kinds of
 * material are the same set and a sample's amount and unit are the same; nothing asked for, nothing sent, anything extra
 * or missing: no match. Red-before proof in reports/query-card-thread-v1/REPORT.md.
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import type { StepMaterial } from "./qc152Write";
import type { ThreadStepIn } from "./qcThread152";
import { matchingSends, materialsMatch } from "./sendMatch";

const P10: StepMaterial[] = [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }];
const step = (key: string, status: QueryStatus, ms: number, mats: StepMaterial[] | null = null, kind: ThreadStepIn["kind"] = null): ThreadStepIn =>
  ({ key, status, kind, ms, chips: [], mats });
const DAY = 86_400_000;

describe("Query card thread v1 · materialsMatch", () => {
  it("the same kinds and the same sample match", () => {
    expect(materialsMatch(P10, [{ kind: "synopsis" }, { kind: "sample", unit: "pages", n: 10 }])).toBe(true);
    expect(materialsMatch([{ kind: "full" }], [{ kind: "full" }])).toBe(true);
  });
  it("a sample of another amount or unit does not", () => {
    expect(materialsMatch(P10, [{ kind: "sample", unit: "pages", n: 30 }, { kind: "synopsis" }])).toBe(false);
    expect(materialsMatch(P10, [{ kind: "sample", unit: "chapters", n: 10 }, { kind: "synopsis" }])).toBe(false);
  });
  it("a manuscript sample is one kind whatever its unit: chapters asked, chapters sent", () => {
    expect(materialsMatch([{ kind: "sample", unit: "chapters", n: 3 }], [{ kind: "sample", unit: "chapters", n: 3 }])).toBe(true);
  });
  it("anything extra or missing does not", () => {
    expect(materialsMatch(P10, [{ kind: "sample", unit: "pages", n: 10 }])).toBe(false);
    expect(materialsMatch(P10, [...P10, { kind: "letter" }])).toBe(false);
    expect(materialsMatch([{ kind: "full" }, { kind: "synopsis" }], [{ kind: "full" }])).toBe(false);
  });
  it("nothing asked for, or nothing sent, is never a match", () => {
    expect(materialsMatch(null, P10)).toBe(false);
    expect(materialsMatch([], P10)).toBe(false);
    expect(materialsMatch(P10, null)).toBe(false);
    expect(materialsMatch(P10, [])).toBe(false);
  });
  it("free text counts by its wording", () => {
    expect(materialsMatch([{ kind: "other", text: "A bio" }], [{ kind: "other", text: "a bio " }])).toBe(true);
    expect(materialsMatch([{ kind: "other", text: "A bio" }], [{ kind: "other", text: "A call" }])).toBe(false);
  });
});

describe("Query card thread v1 · matchingSends", () => {
  it("a send is compared with the agent's most recent request before it", () => {
    const steps = [
      step("q", QueryStatus.QUERIED, 0, [{ kind: "letter" }]),
      step("pr", QueryStatus.PARTIAL_REQUESTED, 3 * DAY, P10),
      step("ps", QueryStatus.PARTIAL_SENT, 5 * DAY, P10),
      step("fr", QueryStatus.FULL_REQUESTED, 40 * DAY, [{ kind: "full" }, { kind: "synopsis" }]),
      step("fs", QueryStatus.FULL_SENT, 41 * DAY, [{ kind: "full" }]),
    ];
    expect([...matchingSends(steps)]).toEqual(["ps"]);
  });
  it("the most recent request wins over an earlier one", () => {
    const steps = [
      step("pr", QueryStatus.PARTIAL_REQUESTED, 3 * DAY, P10),
      step("fr", QueryStatus.FULL_REQUESTED, 40 * DAY, [{ kind: "full" }]),
      step("fs", QueryStatus.FULL_SENT, 41 * DAY, [{ kind: "full" }]),
    ];
    expect([...matchingSends(steps)]).toEqual(["fs"]);
  });
  it("in the thread's order, not the array's", () => {
    const steps = [step("ps", QueryStatus.PARTIAL_SENT, 5 * DAY, P10), step("pr", QueryStatus.PARTIAL_REQUESTED, 3 * DAY, P10)];
    expect([...matchingSends(steps)]).toEqual(["ps"]);
  });
  it("a send with no request before it, or a request with nothing recorded, gets nothing", () => {
    expect(matchingSends([step("ps", QueryStatus.PARTIAL_SENT, 5 * DAY, P10)]).size).toBe(0);
    expect(matchingSends([step("pr", QueryStatus.PARTIAL_REQUESTED, 3 * DAY, null), step("ps", QueryStatus.PARTIAL_SENT, 5 * DAY, P10)]).size).toBe(0);
  });
  it("a nudge or a holding reply between them changes nothing", () => {
    const steps = [step("pr", QueryStatus.PARTIAL_REQUESTED, 3 * DAY, P10), step("n", null as unknown as QueryStatus, 4 * DAY, null, "nudge"), step("ps", QueryStatus.PARTIAL_SENT, 5 * DAY, P10)];
    expect([...matchingSends(steps)]).toEqual(["ps"]);
  });
  it("a request and a send of a resubmission", () => {
    const steps = [step("rr", QueryStatus.REVISE_RESUBMIT, 3 * DAY, [{ kind: "full" }]), step("rs", QueryStatus.RESUBMITTED, 9 * DAY, [{ kind: "full" }])];
    expect([...matchingSends(steps)]).toEqual(["rs"]);
  });
});
