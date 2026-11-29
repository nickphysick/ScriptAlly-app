/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard hover v1 (ref design-refs/dashboard-hover-v1.html) — the motion rule, read from the source: every movement
 * plays once (never `infinite`), lasts 150–700ms, and has a prefers-reduced-motion guard; With you and Expected back lift
 * through ONE rule. The rendered behaviour is measured in tests/e2e/dashHover.measure.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const lift = read("./v59/dash59.css"), next = read("./v2/nextUp.css"), back = read("./cu1/comingUp.css");
/** the hover section of a stylesheet: from its "Dashboard hover v1" comment to the end of its reduced-motion block */
const section = (css: string) => css.slice(css.indexOf("Dashboard hover v1"));

describe("Dashboard hover v1 — the motion rule", () => {
  it("ONE lift rule: With you and Expected back join v59's, at the ref's values; no other rule moves either card on hover", () => {
    expect(lift).toContain('.d58.d2 :is([data-d2-card="next"], [data-d2-card="coming-up"]):hover {');
    expect(lift).toMatch(/:hover \{\s*z-index: 4;\s*transform: translateY\(-3px\);\s*box-shadow: 0 0 0 1px rgba\(31, 38, 51, 0\.06\), 0 14px 30px rgba\(31, 38, 51, 0\.13\);/);
    expect(lift).toContain("transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)");
    for (const css of [next, back, read("./v2/dash2Frame.css"), read("./v2/dash2.css")]) {
      expect(css).not.toMatch(/data-d2-card="(next|coming-up)"\][^{]*:hover[^{]*\{[^}]*translateY/);
    }
  });
  it("every new animation plays once and lasts 150–700ms (the march is 900ms in the ref and not built)", () => {
    for (const css of [section(next), section(back)]) {
      expect(css).not.toMatch(/infinite/);
      for (const m of css.matchAll(/animation:\s*([^;]+);/g)) {
        for (const part of m[1].split(",")) {
          const ms = part.match(/(\d+)ms/);
          if (part.trim() === "none" || !ms) continue;
          expect(Number(ms[1]), part).toBeGreaterThanOrEqual(150);
          expect(Number(ms[1]), part).toBeLessThanOrEqual(700);
        }
      }
    }
  });
  it("nothing plays on load: the journey's fill has no animation of its own, only under [data-play]", () => {
    const rest = next.match(/\.d58\.d2 \.nu-fill \{[^}]*\}/)![0];
    expect(rest).not.toContain("animation");
    expect(next).toContain('[data-d2-card="next"][data-play] .nu-fill { animation: nu-draw 450ms cubic-bezier(0.3, 0.7, 0.2, 1) both; }');
  });
  it("each moving part is still under prefers-reduced-motion", () => {
    expect(lift).toMatch(/prefers-reduced-motion: reduce\)[\s\S]*:hover \.d2-ar \{ transform: none; \}/);
    expect(section(next)).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.d58\.d2 \[data-d2-card="next"\]\[data-play\] :is\(\.nu-fill, \.nu-stp, \.d2-open\) \{ animation: none; \}/);
    expect(next).toContain(".d58.d2 .nu-row:hover .nu-two { transform: none; }");
    expect(back).toContain("@media (prefers-reduced-motion: reduce) { .d58.d2 .cu1 .cu-sheen { display: none; } }");
    expect(read("./v2/Dash2Next.tsx")).toMatch(/prefers-reduced-motion: reduce\)"\)\.matches\) return;/);
  });
  it("the sheen is drawn only on a date ahead, from the today line to the reply date", () => {
    const src = read("./cu1/ComingUp.tsx");
    expect(src).toContain('{it.d > 0 ? <i className="cu-sheen" data-cu="sheen"');
    expect(src).toContain("left: px(s.tx), width: px(s.X(it.d) - s.tx)");
  });
});
