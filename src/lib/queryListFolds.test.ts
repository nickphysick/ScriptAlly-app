/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { row154 } from "../components/queries/centre/qc154.fixture";
import { FOLD_DISCS, FOLD_PAST, foldLine, foldStatus } from "./queryListFolds";

describe("query list default v1 · the folds", () => {
  it("past five; five discs; the lines read the setting", () => {
    expect([FOLD_PAST, FOLD_DISCS]).toEqual([5, 5]);
    expect([foldLine("close", 8, 6), foldLine("closed", 4, 6)]).toEqual(["8 have gone quiet for 6 weeks or more", "4 closed"]);
  });
  it("a closed query's disc is the stage it had reached", () => {
    expect(foldStatus(row154(QueryStatus.REJECTED, "closed"))).toBe(QueryStatus.QUERIED);
    expect(foldStatus(row154(QueryStatus.FULL_SENT, "agent"))).toBe(QueryStatus.FULL_SENT);
  });
});
