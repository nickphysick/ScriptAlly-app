/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CLEAN-UP v1.1 — the locks (the rendered half is tests/e2e/dashCleanup.measure.ts, K3 and K4).
 *   DCU11-1 a lone axis label is the LAST label: right-aligned at its week like every other last label, so Sent's lone
 *           "Today" (one query, sent this week) sits inside the plot instead of running past its right edge
 *   DCU11-2 Between rounds' plateau sits at least 8px under the headline block: the headline's bottom is measured off the
 *           page (after fonts, on resize), and the scale's top only ever rises from BETWEEN_HEADROOM, never falls
 *   DCU11-3 lib/oneScreen keeps no export that live code does not import (or the file is gone)
 * (A server render runs no layout effect, so the placements themselves are measured: tests/e2e/dashCleanup K3, K4.)
 */
import { describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(__dirname, "../../../..");
const src = readFileSync(resolve(__dirname, "./Dash2Active.tsx"), "utf8");

describe("DCU11-1 · a lone axis label is right-aligned, as the last label", () => {
  it("the last label's right-align is decided before the first label's left-align", () => {
    expect(src).toMatch(/transform: k === labels\.length - 1 \? "translateX\(-100%\)" : k === 0 \? "none" : "translateX\(-50%\)"/);
    expect(src).not.toMatch(/transform: k === 0 \? "none" : k === labels\.length - 1/);
  });
});

describe("DCU11-2 · Between rounds: the plateau clears the headline by 8px, measured", () => {
  it("8px, from the headline block's own measured bottom", () => {
    expect(src).toContain("export const HEAD_CLEAR = 8;");
    expect(src).toMatch(/ref=\{between \? headRef : undefined\}/);
    expect(src).toMatch(/new ResizeObserver\(readHead\)/);
    expect(src).toMatch(/document\.fonts\?\.ready\.then\(\(\) => \{ if \(live\) readHead\(\); \}\)/);
  });
  it("the headroom only ever grows from BETWEEN_HEADROOM — the plateau is pushed down, never up", () => {
    expect(src).toMatch(/Math\.max\(BETWEEN_HEADROOM, betweenFit\)/);
    expect(src).toMatch(/\(between \? Math\.max\(BETWEEN_HEADROOM, betweenFit\) : HEADROOM\)/);
  });
  it("Between only: the ordinary chart keeps HEADROOM and the first point draws no line", () => {
    expect(src).toMatch(/if \(!between \|\| mode !== "active" \|\| loading\) \{ setHeadB\(null\); return undefined; \}/);
  });
});

describe("DCU11-3 · lib/oneScreen keeps only what live code uses", () => {
  const FILE = "src/lib/oneScreen.ts";
  const files = execSync("git ls-files src tests scripts functions", { cwd: ROOT, encoding: "utf8" }).trim().split("\n")
    .filter((f) => /\.(tsx?|mjs|cjs|js)$/.test(f) && f !== FILE && existsSync(resolve(ROOT, f)));
  const live = files.filter((f) => !/\.(test|spec|measure)\.|^tests\/|\/test\//.test(f));
  it("every export has a live importer (or the file is gone)", () => {
    expect(live.length, "a population: the live source files scanned").toBeGreaterThan(400);
    if (!existsSync(resolve(ROOT, FILE))) return;
    const lib = readFileSync(resolve(ROOT, FILE), "utf8");
    const names = [...lib.matchAll(/^export (?:const|function|type|interface|enum|class) (\w+)/gm)].map((m) => m[1]);
    expect(names.length, "a population: the module's exports").toBeGreaterThan(0);
    const used = new Set<string>();
    const imp = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["']((?:[^"']*\/)?lib\/oneScreen|\.\/oneScreen)["']/g;
    for (const f of live) {
      const t = readFileSync(resolve(ROOT, f), "utf8");
      if (f.startsWith("src/lib/") ? false : /\.\/oneScreen["']/.test(t)) continue;
      for (const m of t.matchAll(imp)) {
        if (m[2] === "./oneScreen" && !f.startsWith("src/lib/")) continue;
        for (const raw of m[1].split(",")) used.add(raw.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]);
      }
    }
    expect(names.filter((n) => !used.has(n))).toEqual([]);
  });
});
