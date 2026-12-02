/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3 · Phase 2 — PreviewTilt's fit: a card is fitted whole into the room left, never below the floor.
 */
import { describe, expect, it } from "vitest";
import { fitScale, PVT_FLOOR, PVT_TURN } from "./PreviewTilt";

describe("fitScale", () => {
  it("room at or above the card's height: its true size", () => {
    expect(fitScale(400, 400)).toBe(1);
    expect(fitScale(400, 900)).toBe(1);
  });
  it("room between the floor and the true size: room / h", () => {
    expect(fitScale(400, 340)).toBeCloseTo(0.85, 6);
    expect(fitScale(500, 400)).toBeCloseTo(0.8, 6);
  });
  it("room below the floor: the floor, 0.78", () => {
    expect(PVT_FLOOR).toBe(0.78);
    expect(fitScale(400, 200)).toBe(0.78);
    expect(fitScale(400, 0)).toBe(0.78);
  });
  it("an unmeasured card is drawn at its true size", () => {
    expect(fitScale(0, 300)).toBe(1);
  });
  it("the turn is a degree and a half, clockwise", () => {
    expect(PVT_TURN).toBe(1.5);
  });
});
