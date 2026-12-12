/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials backgrounds v1 (12 Dec) — the Materials group's one ground. Source locks; the rendered ground (colour,
 * tile, join, corners, header offset, short page) is measured in tests/e2e/materialsBackgrounds.measure.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const src = (rel: string) => readFileSync(resolve(__dirname, rel), "utf8");
const css = src("materialsGround.css");

describe("the Materials ground", () => {
  it("one rule, desktop only: the Materials page's ground, flow-root, at least the scroller's height", () => {
    expect(css).toMatch(/@media \(min-width: 768px\) \{\s*\.mgr\.mgr \{/);
    expect(css).toContain("background-color: var(--ws-ground-cool);");
    expect(css).toContain('background-image: linear-gradient(rgba(245, 245, 243, .45), rgba(245, 245, 243, .45)), url("/images/qc/doodle-tile.svg");');
    expect(css).toContain("background-size: auto, 340px 360px;");
    expect(css).toContain("display: flow-root;");
    expect(css).toContain("min-height: max(100%, var(--mgr-port-h, 0px));");
    /* one ground per page: a nested `.ql5p` paints none */
    expect(css).toContain(".mgr.mgr .ql5p { background: none; }");
    expect(src("materialsGround.ts")).toMatch(/export const MATERIALS_GROUND = "mgr";/);
  });
  it("the four roots carry it and bind the port: Materials, the Overview, Manuscript (both tabs), Submission packages", () => {
    const roots: [string, RegExp][] = [
      ["../materials/library/MaterialsLibraryPage.tsx", /className=\{`msh [^`]*\$\{MATERIALS_GROUND\}`\} data-msh="page"/],
      ["../materials/overview/MaterialsOverviewPage.tsx", /className=\{`mov \$\{PK65_MARGINS\} \$\{MATERIALS_GROUND\}/],
      ["../manuscripts/v12/ManuscriptPage.tsx", /<div ref=\{groundRef\} className=\{`ms30-col \$\{PK65_MARGINS\} \$\{MATERIALS_GROUND\}/],
      ["../SubmissionPackages.tsx", /ql7p \$\{PK65_MARGINS\} \$\{MATERIALS_GROUND\}/],
    ];
    for (const [file, re] of roots) {
      const s = src(file);
      expect(s, file).toMatch(re);
      expect(s, file).toMatch(/useGroundPort\(\w+\);/);
    }
  });
  it("no page-local copy: the Overview's ground is gone; the current tab reads the group's ground", () => {
    expect(src("../materials/overview/materialsOverview.css")).not.toContain('url("/images/qc/doodle-tile.svg")');
    expect(src("inkShell.css")).toMatch(/\.ws-app:has\(:is\([^)]*\.mgr\):not\(\[data-stage-off\] \*\)\) \.ws-main \{ --ink-tab: var\(--ws-ground-cool\); \}/);
  });
});
