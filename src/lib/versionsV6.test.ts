/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v6 — the bands funnel's geometry (the ref's `fsvg`, style 2), which Versions v7's tree and open version
 * draw. The comparison's order and the list's sorts were deleted with v6's page (Versions v7, 2 Dec).
 */
import { describe, expect, it } from "vitest";
import { FUNNEL_MIN, FUNNEL_PAD, funnelGeometry, ofSent, stageHeight } from "./versionsV6";

describe("funnelGeometry — the ref's fsvg, style 2", () => {
  it("draws four stage heights in proportion to the counts across H − 6, sent full height", () => {
    const g = funnelGeometry({ sent: 9, replied: 4, more: 3, full: 1 }, 400, 120);
    const span = 120 - FUNNEL_PAD;
    expect(g.heights[0]).toBe(span);
    expect(g.heights[1]).toBeCloseTo((4 / 9) * span, 6);
    expect(g.heights[2]).toBeCloseTo((3 / 9) * span, 6);
    expect(g.heights[3]).toBeCloseTo((1 / 9) * span, 6);
  });
  it("three pieces across thirds, each starting where the last ended, centred on H/2, gaps at W/3 and 2W/3", () => {
    const g = funnelGeometry({ sent: 12, replied: 8, more: 3, full: 1 }, 300, 90);
    expect(g.pieces.map((p) => [p.x0, p.x1])).toEqual([[0, 100], [100, 200], [200, 300]]);
    expect(g.pieces[1].h0).toBe(g.pieces[0].h1);
    expect(g.pieces[2].h0).toBe(g.pieces[1].h1);
    expect(g.gaps).toEqual([100, 200]);
    expect(g.pieces[0].d.startsWith(`M0 ${45 - g.heights[0] / 2}`)).toBe(true);
    expect(g.pieces[0].d.endsWith("Z")).toBe(true);
  });
  it("each piece is no taller than the one before (monotone counts)", () => {
    const g = funnelGeometry({ sent: 14, replied: 9, more: 1, full: 0 }, 240, 88);
    for (let i = 1; i < 3; i++) expect(g.pieces[i].h0).toBeLessThanOrEqual(g.pieces[i - 1].h0);
  });
  it("a zero is still drawn, at the minimum, as the ref's thin line", () => {
    const g = funnelGeometry({ sent: 6, replied: 5, more: 0, full: 0 }, 240, 88);
    expect(g.heights[2]).toBe(FUNNEL_MIN);
    expect(g.heights[3]).toBe(FUNNEL_MIN);
  });
  it("Same scale: base is the largest sent, so a smaller version's first stage is shorter in proportion", () => {
    const a = funnelGeometry({ sent: 14, replied: 9, more: 1, full: 0 }, 240, 88, 14);
    const b = funnelGeometry({ sent: 7, replied: 4, more: 3, full: 1 }, 240, 88, 14);
    expect(b.heights[0] / a.heights[0]).toBeCloseTo(0.5, 6);
  });
  it("a base of zero draws only the minimum (never divides by zero)", () => {
    expect(stageHeight(0, 0, 88)).toBe(FUNNEL_MIN);
    expect(funnelGeometry({ sent: 0, replied: 0, more: 0, full: 0 }, 240, 88).heights).toEqual([4, 4, 4, 4]);
  });
  it("ofSent rounds to whole per cent and is null with nothing sent", () => {
    expect(ofSent(4, 9)).toBe(44);
    expect(ofSent(1, 9)).toBe(11);
    expect(ofSent(0, 0)).toBeNull();
  });
});
