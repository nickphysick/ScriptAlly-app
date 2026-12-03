/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CLEAN-UP v1 — the locks (the rendered half is tests/e2e/dashCleanup.measure.ts).
 *   DCU-1 lib/dashPins and lib/dashChart are retired: the files are gone and nothing in src/, tests/ or scripts/
 *         imports either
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
