/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CLEAN-UP v1 — the locks (the rendered half is tests/e2e/dashCleanup.measure.ts).
 *   DCU-1 lib/dashPins and lib/dashChart are retired: the files are gone and nothing in src/, tests/ or scripts/
 *         imports either
 *   DCU-2 Between rounds' "Today" label is placed by measurement: only on Between rounds in Active, from the label's own
 *         box and the circle's size and box-shadow ring, re-read by a ResizeObserver and once fonts land; 8px clear.
 *         (A server render runs no layout effect, so the placement itself is measured: tests/e2e/dashCleanup K2.)
 */
import { describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "../../../..");

describe("DCU-1 · dashPins and dashChart are retired", () => {
  const files = execSync("git ls-files src tests scripts", { cwd: ROOT, encoding: "utf8" }).trim().split("\n")
    .filter((f) => /\.(tsx?|mjs|cjs|js)$/.test(f) && existsSync(resolve(ROOT, f)));
  it("the files are deleted", () => {
    for (const f of ["src/lib/dashPins.ts", "src/lib/dashChart.ts"]) expect(existsSync(resolve(ROOT, f)), f).toBe(false);
  });
  it("nothing imports either", () => {
    expect(files.length, "a population: the source files scanned").toBeGreaterThan(500);
    const importer = /(?:from\s*|import\s*\(\s*|require\(\s*)["'][^"']*\/(?:dashPins|dashChart)(?:\.tsx?)?["']/;
    expect(files.filter((f) => importer.test(readFileSync(resolve(ROOT, f), "utf8")))).toEqual([]);
  });
});

describe("DCU-2 · the Today label is placed by measuring, on Between rounds only", () => {
  const src = readFileSync(resolve(__dirname, "./Dash2Active.tsx"), "utf8");
  it("8px clear of the circle's visible box, read off the page", () => {
    expect(src).toContain("export const TODAY_CLEAR = 8;");
    expect(src).toMatch(/const ring = ringOf\(btn\);/);
    expect(src).toMatch(/getComputedStyle\(el\)\.boxShadow/);
    expect(src).toMatch(/right = Math\.min\(right, cx - halfW - TODAY_CLEAR\)/);
  });
  it("only on Between rounds in Active; re-read on resize and when fonts land", () => {
    expect(src).toContain('const clearToday = between && mode === "active" && !loading;');
    expect(src).toMatch(/if \(!clearToday\) \{ setTodayRight\(null\); setYieldPrev\(false\); return undefined; \}/);
    expect(src).toMatch(/new ResizeObserver\(read\)/);
    expect(src).toMatch(/document\.fonts\?\.ready\.then\(\(\) => \{ if \(live\) read\(\); \}\)/);
    /* right-aligned to the plot's right edge before anything moves it */
    expect(src).toMatch(/let right = w;/);
  });
  it("the label before Today gives way (hidden, still measured) rather than crowd the moved label", () => {
    expect(src).toMatch(/setYieldPrev\(pr\.right - pl\.left \+ TODAY_CLEAR > right - sp\.getBoundingClientRect\(\)\.width\)/);
    expect(src).toMatch(/clearToday && yieldPrev && k === labels\.length - 2 \? \{ visibility: "hidden" as const \}/);
  });
});
