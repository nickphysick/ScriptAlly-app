/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.1 — the pure parts: the waited words (Phase 1) and the disc spread (Phase 5). The rendered page's
 * locks are tests/e2e/todoJourneys11.measure.ts.
 */
import { describe, expect, it, vi } from "vitest";
import { spreadDiscs } from "../../../lib/todoArrival";

vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: {}, handleFirestoreError: () => {} }));

describe("the waited words", () => {
  it("Waited {n} days from the ask to the day it went; one day; the same day", async () => {
    const { waitedWords } = await import("./WsJourneyDesks");
    expect(waitedWords(10, "Greg")).toBe("Waited 10 days");
    expect(waitedWords(1, "Greg")).toBe("Waited 1 day");
    expect(waitedWords(0, "Greg")).toBe("Sent the day Greg asked");
  });
});

describe("the disc spread", () => {
  const xs = (l: { x: number }[]) => l.map((p) => p.x);
  it("discs already apart do not move", () => {
    expect(xs(spreadDiscs([{ x: 20 }, { x: 100 }, { x: 300 }], 22, 14, 400))).toEqual([20, 100, 300]);
  });
  it("discs closer than 22px are spread to 22px, keeping their order", () => {
    const out = spreadDiscs([{ x: 200, k: "a" }, { x: 210, k: "b" }, { x: 212, k: "c" }], 22, 14, 400);
    expect(xs(out)).toEqual([200, 222, 244]);
    expect(out.map((p) => p.k)).toEqual(["a", "b", "c"]);
  });
  it("at the old end they spread back inside the line", () => {
    expect(xs(spreadDiscs([{ x: 380 }, { x: 386 }], 22, 14, 386))).toEqual([364, 386]);
  });
  it("a line too short for every disc at 22px: the widest even gap that fits, none on another", () => {
    const out = spreadDiscs(Array.from({ length: 11 }, (_, i) => ({ x: 100 + i })), 22, 0, 100);
    const gaps = out.slice(1).map((p, i) => Math.round((p.x - out[i].x) * 10) / 10);
    expect(new Set(gaps)).toEqual(new Set([10]));
  });
  it("the case v1 reported: two discs at 31 and 37 days", () => {
    const out = spreadDiscs([{ x: 300 }, { x: 312 }], 22, 14, 600);
    expect(out[1].x - out[0].x).toBeGreaterThanOrEqual(22);
  });
});
