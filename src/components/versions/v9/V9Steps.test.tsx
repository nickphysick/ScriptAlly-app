/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v9 — the three steps: each bar is its own version's share (count ÷ its sent), one accessible name, the brief's
 * fills, and no funnel anywhere on the page.
 */
import { describe, it, expect } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { STEP_FILLS, V9Steps, stepShare } from "./V9Steps";

describe("Versions v9 — the three steps", () => {
  it("each bar is the count over this version's own sent", () => {
    expect(stepShare(3, 12)).toBe(25);
    expect(stepShare(0, 9)).toBe(0);
    expect(stepShare(9, 9)).toBe(100);
    expect(stepShare(1, 0)).toBe(0);
  });
  it("draws Replied, Asked for more, Asked for the full, with one accessible name", () => {
    const h = renderToStaticMarkup(<V9Steps c={{ sent: 12, replied: 8, more: 3, full: 1 }} probe="t" />);
    expect(h).toContain('aria-label="Replied 8, asked for more 3, asked for the full 1"');
    expect(h).toContain('role="img"');
    expect(h.indexOf("Replied")).toBeLessThan(h.indexOf("Asked for more"));
    expect(h.indexOf("Asked for more")).toBeLessThan(h.indexOf("Asked for the full"));
    expect(h).toMatch(/width:66\.6+\d*%/);
    expect(h).toContain("width:25%");
  });
  it("the fills: #d9ccb6, then the partial and full stage bands", () => {
    expect(STEP_FILLS).toEqual(["#d9ccb6", STAGE_COLOURS.partial.band, STAGE_COLOURS.full.band]);
    expect(STAGE_COLOURS.partial.band.toLowerCase()).toBe("#e8c0af");
    expect(STAGE_COLOURS.full.band.toLowerCase()).toBe("#b9c9da");
  });
  it("the funnel and its shared scale are gone", () => {
    for (const f of ["src/components/versions/v7/V7Parts.tsx", "src/components/versions/v7/V7Tree.tsx", "src/components/versions/v8/V8Columns.tsx", "src/components/versions/VersionsV2Page.tsx"]) {
      const s = readFileSync(f, "utf8");
      /* the code, not the comments (V7Parts' header records the deletion by name) */
      const code = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/\bVFunnel\b/);
      expect(code).not.toMatch(/\bFUNNEL_FILLS\b/);
      expect(code).not.toMatch(/\bscaleMax\b/);
    }
  });
});
