/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3 · Phase 5 — Log a query's selected colour is navy on the Queried sand (Nick, 2 Dec). The tint
 * is the Queried band in lib/stageColours: this keeps the two in step.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { STAGE_COLOURS } from "../../../lib/stageColours";

const css = readFileSync(new URL("./qcLogStages.css", import.meta.url), "utf8");
const code = css.replace(/\/\*[\s\S]*?\*\//g, "");

describe("the selected colour in Log a query", () => {
  it("--laq-sel is navy, its tint the Queried band", () => {
    expect(code).toMatch(/--laq-sel: #2a3a52; --laq-sel-ink: #2a3a52; --laq-sel-tint: #efe6d6;/);
    expect(STAGE_COLOURS.queried.band).toBe("#efe6d6");
  });
  it("a ticked row's ground is the tint, not a hard-coded cream", () => {
    expect(code).toMatch(/\.laq \.laq-gt\.is-on \{ box-shadow: inset 0 0 0 1\.5px var\(--laq-sel\); background: var\(--laq-sel-tint\); \}/);
  });
  it("the brown and its token names are gone from the sheet's rules", () => {
    expect(code).not.toMatch(/#9a7233|#7a5a22|#f6efe2|#fbf7ef|--laq-ochre/i);
  });
});
