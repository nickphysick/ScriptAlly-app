/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 Phase 3 — the column chart's source locks. v67 (8 Dec) deleted the chart: Package performance
 * is a table (packages/v67/Pk67Perf, locked in pk67.test.ts). What survives here is GROUP_STAGE, which the open package,
 * the table and Query letters still read.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as M from "./Pk63Chart";

const src = readFileSync(new URL("./Pk63Chart.tsx", import.meta.url), "utf8");
const page = readFileSync(new URL("../../SubmissionPackages.tsx", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("v63 chart (v67: GROUP_STAGE only)", () => {
  it("each group takes the brief's stage: full → full, partial → partial, waiting → queried, closed → closed", () => {
    expect(M.GROUP_STAGE).toEqual({ full: "full", partial: "partial", waiting: "queried", closed: "closed" });
  });
  it("v67: the chart component and its plot rules are gone; the page draws Package performance instead", () => {
    expect(Object.keys(M)).toEqual(["GROUP_STAGE"]);
    expect(src).not.toMatch(/React|Pk63Chart|plotHeight|SEG_MIN/);
    expect(page).not.toContain("Pk63Chart");
    expect(page).toContain("<Pk67Perf ");
  });
});
