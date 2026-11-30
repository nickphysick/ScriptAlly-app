/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, expect, it } from "vitest";
import { QueryStatus } from "../types";
import { row154 } from "../components/queries/centre/qc154.fixture";
import { CALM_HEAD, calmLine } from "./queryListCalm";

const NOW = new Date(2026, 10, 8, 12).getTime(), DAY = 86_400_000;
const w = (name: string, n: number) => row154(QueryStatus.QUERIED, "agent", { agentName: name, expectedMs: NOW + n * DAY, query: {} });
describe("query list default v1 · the calm line", () => {
  it("names the agent whose date is earliest", () => {
    expect(CALM_HEAD).toBe("Nothing needs you right now.");
    expect(calmLine([w("Tom Ellery", 20), w("Harriet Vance", 11)], NOW)).toBe(" The first reply due is Harriet's, by 19 Nov.");
  });
  it("no open query with a date: the bold sentence alone", () => expect(calmLine([row154(QueryStatus.REJECTED, "closed")], NOW)).toBe(""));
});
