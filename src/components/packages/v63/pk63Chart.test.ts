/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 Phase 3 — the column chart's source locks. v65 (Phase 5) draws it as the v65 reference:
 * the plot's height follows the data and the columns are 150–240px wide (the rendered chart: tests/e2e/pk65.measure.ts).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GROUP_STAGE, SEG_MIN } from "./Pk63Chart";
import { plotHeight } from "../../../lib/packagesV65";

const src = readFileSync(new URL("./Pk63Chart.tsx", import.meta.url), "utf8");
/** the code without its comments (the header says "NO LEGEND") */
const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
const css = readFileSync(new URL("./pk63.css", import.meta.url), "utf8");
const page = readFileSync(new URL("../../SubmissionPackages.tsx", import.meta.url), "utf8");
const css65 = readFileSync(new URL("../v65/pk65.css", import.meta.url), "utf8");

describe("v63 chart", () => {
  it("each group takes the brief's stage: full → full, partial → partial, waiting → queried, closed → closed", () => {
    expect(GROUP_STAGE).toEqual({ full: "full", partial: "partial", waiting: "queried", closed: "closed" });
  });
  it("⚠️ the fills come from lib/stageColours (band, edge, STAGE_INK), never a restated hex", () => {
    expect(src).toContain('"--sg-bg": st.band, "--sg-edge": st.edge, "--sg-ink": STAGE_INK');
    expect(css).toContain("background: var(--sg-bg); box-shadow: inset 0 0 0 1px var(--sg-edge); color: var(--sg-ink);");
  });
  it("no legend", () => {
    expect(code).not.toMatch(/lgd|legend/i);
  });
  it("v65: the plot's height follows the data — 40px a query, 120 to 220 (the v65 reference's --ph)", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 40].map(plotHeight)).toEqual([120, 120, 120, 160, 200, 220, 220, 220]);
    expect(src).toContain("const plotH = plotHeight(max);");
    expect(SEG_MIN).toBe(24);
  });
  it("v65: columns 150–240px from the left; the card as wide as its columns, never under min(760px, 100%)", () => {
    expect(css65).toContain("grid-template-columns: 28px repeat(var(--n), minmax(150px, 240px)); justify-content: start;");
    expect(css65).toContain(".pk65 .pk63-sbt { width: fit-content; max-width: 100%; min-width: min(760px, 100%);");
    expect(css).toContain(".pk63 .pk63-vscroll { overflow-x: auto;");
  });
  it("it replaces v62's table, and keeps the table's anchor for ?tab=tracking", () => {
    expect(page).not.toContain("Pk62Table");
    expect(page).toContain("<Pk63Chart ");
    expect(src).toContain('data-pk62="table"');
    expect(page).toContain('const chart = part("table");');
    /* v65: the scroll waits for every collection (the open package's queries table above the chart fills in after the packages) */
    expect(page).toContain("if (!chart || !collectionsReady) return;");
    expect(page).toContain('requestAnimationFrame(() => chart.scrollIntoView({ block: "start" }));');
  });
  it("the chart: every live package, then every retired one that went out", () => {
    expect(page).toContain("[...live, ...retired.filter((p) => d.info(p).counts.sent > 0)]");
  });
});
