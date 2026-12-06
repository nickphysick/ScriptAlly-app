/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7.1 — source locks on the margin switch, "The letter" tab's natural height and the results line. The
 * rendered page: tests/e2e/queryLettersV71.measure.ts.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());

import { ResultsLineV7, SEE_RESULTS } from "./ResultsV7";
import { MATERIALS_MARGINS } from "../../materials/materialsMargins";

const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const css7 = readFileSync("src/components/letters/v7/qlv7.css", "utf8");
const cssM = readFileSync("src/components/materials/materialsMargins.css", "utf8");
const page = readFileSync("src/components/letters/QueryLettersPage.tsx", "utf8");

describe("the margin switch", () => {
  it("clamp(24px, 7.5vw, 96px) each side, at 768 and up only", () => {
    expect(MATERIALS_MARGINS).toBe("mat-margins");
    const i = cssM.indexOf("@media (min-width: 768px)");
    expect(i).toBeGreaterThan(-1);
    const block = cssM.slice(i, cssM.indexOf("\n}", i));
    expect(block).toContain(".mat-margins.mat-margins { padding-left: clamp(24px, 7.5vw, 96px); padding-right: clamp(24px, 7.5vw, 96px); }");
    /* nothing outside the media query */
    expect(cssM.replace(block, "")).not.toMatch(/\.mat-margins[^{]*\{/);
  });
  it("Query letters is the only page that turns it on", () => {
    expect(page).toContain("className={`ql5p ql5s ql6p ql7p ${MATERIALS_MARGINS}`}");
  });
});

describe("The letter tab is its natural height; Results keeps v7's size", () => {
  it("the size is asked for on Results only", () => {
    expect(page).toMatch(/useWorkspaceSize\(dkRef, qsRef, active && !loading && !!selLetter && tab === "results",/);
  });
  it("on The letter the card stretches to the list, and nothing there scrolls", () => {
    expect(page).toContain('selLetter && tab === "letter" ? " ql7-nat" : ""');
    expect(css7).toContain(".ql7p .ql6-dk.ql7-nat { align-items: stretch; }");
    expect(css7).not.toMatch(/\.ql7-nat[^{]*\{[^}]*(overflow|height:)/);
  });
  it("a tab switch holds the navy band in place", () => {
    expect(page).toContain("holdInPlace(dkRef.current?.querySelector('[data-ql7=\"band\"]') ?? null);");
    expect(page).toContain("onTab={switchTab}");
  });
});

describe("the results line", () => {
  const g = { full: 12, partial: 5, waiting: 10, closed: 6 };
  it("the hero's two numbers, the bar in the four groups, See results", () => {
    const h = renderToStaticMarkup(<ResultsLineV7 sent={33} more={17} groups={g} onSee={() => {}} />);
    expect(text(h)).toBe(`17 of 33 asked for more ${SEE_RESULTS}`);
    expect([...h.matchAll(/data-ql7="rln-part" data-k="(\w+)" data-n="(\d+)"/g)].map((m) => `${m[1]}:${m[2]}`)).toEqual(["full:12", "partial:5", "waiting:10", "closed:6"]);
    expect(SEE_RESULTS).toBe("See results →");
  });
  it("nothing sent: Not sent yet, no bar", () => {
    const h = renderToStaticMarkup(<ResultsLineV7 sent={0} more={0} groups={{ full: 0, partial: 0, waiting: 0, closed: 0 }} onSee={() => {}} />);
    expect(text(h)).toBe(`Not sent yet ${SEE_RESULTS}`);
    expect(h).not.toContain("rln-bar");
  });
  it("it spans the row under the three cards, in the hero card's colour, and switches to Results", () => {
    expect(css7).toMatch(/\.ql7p \.ql7-dab > \.ql7-rln \{\s*grid-column: 1 \/ -1;[^}]*background: var\(--ql7-hero\);/);
    expect(page).toContain('onSee={() => switchTab("results")}');
  });
});
