/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 Phase 3 — the column chart's source locks (the rendered chart is measured in
 * tests/e2e/pk63.measure.ts, PK63-C).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GROUP_STAGE, PLOT_H, SEG_MIN } from "./Pk63Chart";

const src = readFileSync(new URL("./Pk63Chart.tsx", import.meta.url), "utf8");
/** the code without its comments (the header says "NO LEGEND") */
const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
const css = readFileSync(new URL("./pk63.css", import.meta.url), "utf8");
const page = readFileSync(new URL("../../SubmissionPackages.tsx", import.meta.url), "utf8");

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
  it("the ref's plot and segment sizes", () => {
    expect(PLOT_H).toBe(240);
    expect(SEG_MIN).toBe(24);
    expect(css).toContain("grid-template-columns: 28px repeat(var(--n), minmax(150px, 1fr))");
    expect(css).toContain(".pk63 .pk63-vscroll { overflow-x: auto;");
  });
  it("it replaces v62's table, and keeps the table's anchor for ?tab=tracking", () => {
    expect(page).not.toContain("Pk62Table");
    expect(page).toContain("<Pk63Chart ");
    expect(src).toContain('data-pk62="table"');
    expect(page).toContain('const chart = part("table");');
    expect(page).toContain("chart.scrollIntoView({ block: \"start\" });");
  });
  it("the chart: every live package, then every retired one that went out", () => {
    expect(page).toContain("[...live, ...retired.filter((p) => d.info(p).counts.sent > 0)]");
  });
});
