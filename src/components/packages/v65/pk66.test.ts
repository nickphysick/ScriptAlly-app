/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v66 (7 Dec; design-refs/submission-packages-v66) — THE SOURCE LOCKS for A (the hawk), B (the
 * typewriter face used sparingly) and C (the sizes). As pk65.test: every check runs on the real files (green), then on a
 * planted break made in memory from the same text, which it must fail (red), in the same run. The rendered page is
 * measured in tests/e2e/pk66.measure.ts (N1–N7); these hold the declarations the measure cannot reach on the harness
 * (no package is in use there, so the In use pills are held here) and N8 (no other page changes).
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";

const SRC = resolve(__dirname, "../../..");
const ROOT = resolve(SRC, "..");
const read = (p: string) => readFileSync(resolve(SRC, p), "utf8");
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
/** one CSS rule's body, by its exact selector (the first at the top level of the text given) */
const rule = (css: string, sel: string): string => {
  const at = css.indexOf(`${sel} {`);
  expect(at, `no rule ${sel}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

const FILES = {
  page: "components/SubmissionPackages.tsx",
  css: "components/packages/v65/pk65.css",
  v43: "lib/packagesV43.ts",
  card: "components/materials/ExplainerCard.tsx",
} as const;
type Key = keyof typeof FILES;
interface Lock { name: string; file: Key; check: (s: string) => void; plant: (s: string) => string }

/** every selector in pk65.css whose rule sets the typewriter face */
const typeSelectors = (css: string) => [...noComments(css).matchAll(/([^{}]+)\{[^}]*var\(--sp-type\)[^}]*\}/g)].map((m) => m[1].trim());

const LOCKS: Lock[] = [
  /* ── A · the hawk ── */
  {
    name: "A: the card draws HAWK_STANDING_FULL, flipped by `mirrored` (scaleX on the image, never a flipped file)",
    file: "page",
    check: (s) => {
      expect(s).toContain('<ExplainerCard className="pk65-exh"');
      expect(s).toMatch(/art=\{\{ src: HAWK_STANDING_FULL, mirrored: true \}\}/);
      expect(s).not.toMatch(/\bHAWK_STANDING\b(?!_FULL)/);
    },
    plant: (s) => s.replace("art={{ src: HAWK_STANDING_FULL, mirrored: true }}", "art={{ src: HAWK_STANDING_FULL }}"),
  },
  {
    name: "A: HAWK_STANDING keeps its file; HAWK_STANDING_FULL names the pack's full drawing",
    file: "v43",
    check: (s) => {
      expect(s).toContain('export const HAWK_STANDING = "/images/packages/packages-hawk-standing.png";');
      expect(s).toContain('export const HAWK_STANDING_FULL = "/images/packages/packages-hawk-standing-full.png";');
    },
    plant: (s) => s.replace('HAWK_STANDING = "/images/packages/packages-hawk-standing.png"', 'HAWK_STANDING = "/images/packages/packages-hawk-standing-full.png"'),
  },
  {
    name: "A: the hawk breaks out — absolute, 26px in, bottom 3px, 174px tall, the card unclipped, min 104px, words from 182px",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      const card = rule(c, ".pk65 .mex.pk65-exh");
      for (const d of ["position: relative", "overflow: visible", "min-height: 104px", "margin: 94px 0 0", "padding: 20px 28px 20px 182px"]) expect(card, d).toContain(d);
      const img = rule(c, ".pk65 .mex.pk65-exh .mex-img");
      for (const d of ["position: absolute", "left: 26px", "bottom: 3px", "width: auto", "height: 174px", "pointer-events: none"]) expect(img, d).toContain(d);
      expect(img).not.toMatch(/filter|drop-shadow|transform/);
      expect(c).not.toMatch(/\.pk65-exh[^{]*\{[^}]*overflow: (hidden|clip)/);
    },
    plant: (s) => s.replace("position: absolute; left: 26px; bottom: 3px;", "position: absolute; left: 26px; bottom: -6px;"),
  },
  {
    name: "A: 58px above the card (not 94) only where the buttons are made to drop (the card 1000px wide or less)",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk65-ws")).toContain("container: pk66ws / inline-size");
      const q = c.slice(c.indexOf("@container pk66ws (max-width: 1000px) {"));
      expect(q.length, "the container query").toBeGreaterThan(40);
      const body = q.slice(0, q.indexOf("\n}"));
      expect(body).toContain(".pk65 .mex.pk65-exh { margin-top: 58px; }");
      expect(body).toContain(".pk65 .mex.pk65-exh .mex-b { flex-basis: 100%; }");
      /* after the base `.mex-b { flex: none }` (a container query adds no specificity) */
      expect(c.indexOf("@container pk66ws")).toBeGreaterThan(c.indexOf(".pk65 .mex.pk65-exh .mex-b { flex: none;"));
    },
    plant: (s) => s.replace("  .pk65 .mex.pk65-exh .mex-b { flex-basis: 100%; }\n", ""),
  },
  {
    name: "N8: ExplainerCard is untouched by v66 — it still draws `art` as one decorative image, mirrored by class",
    file: "card",
    check: (s) => {
      expect(s).toContain('<img className={`mex-img${art.mirrored ? " is-mirrored" : ""}`} data-mex="art" src={art.src} alt="" width={150} height={150} draggable={false} />');
      expect(s).not.toMatch(/HAWK|pk66|pk65/);
    },
    plant: (s) => s.replace('data-mex="art" src={art.src} alt=""', 'data-mex="art" src={art.src} alt="A hawk"'),
  },
  /* ── B · the typewriter face ── */
  {
    name: "B: in pk65.css the typewriter face is set only on the landing page's h1 and h2",
    file: "css",
    check: (s) => expect(typeSelectors(s)).toEqual([".pk65 .pk65-lp h1", ".pk65 .pk65-lp h2"]),
    plant: (s) => s.replace(".pk65 .pk65-vr-n { min-width: 0; font: 600 16.5px/1.25 var(--sp-serif);", ".pk65 .pk65-vr-n { min-width: 0; font: 400 16.5px/1.25 var(--sp-type);"),
  },
  {
    name: "B: the chart's and the table's typewriter rules are given Source Serif 4 at 600 under the page's class",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk63-vname")).toContain("font: 600 16.5px/1.3 var(--sp-serif)");
      expect(rule(c, ".pk65 .pk63-vax, .pk65 .pk63-cres b, .pk65 .pk63-sg b")).toContain("font-family: var(--sp-serif); font-weight: 600");
      expect(rule(c, ".pk65 .pk63-vtop .pk63-vd")).toContain("font: 600 12.5px/1.2 var(--sp-serif)");
      expect(rule(c, ".pk65 .pk65-qt .ql6-qn b")).toContain("font: 600 15.5px/1.3 var(--sp-serif)");
    },
    plant: (s) => s.replace(".pk65 .pk65-qt .ql6-qn b { font: 600 15.5px/1.3 var(--sp-serif); }", ".pk65 .pk65-qt .ql6-qn b { font-size: 15.5px; }"),
  },
  {
    name: "B: names, headings and figures at 600; the If-the-agent-asks items at 400",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      for (const sel of [".pk65 .pk65-yp h2", ".pk65 .pk65-vr-n", ".pk65 .pk65-gh-t b", ".pk65 .pk65-dh .pk65-name", ".pk65 .pk65-ob h3", ".pk65 .pk65-dt > b", ".pk65 .pk65-rh-f b", ".pk65 .pk65-sg b", ".pk65 .pk63-sbs-h"])
        expect(rule(c, sel), sel).toMatch(/font: 600 [0-9.]+px\/[0-9.]+ var\(--sp-serif\)/);
      expect(rule(c, ".pk65 .pk65-xi")).toContain("font: 400 15.5px/1.3 var(--sp-serif)");
    },
    plant: (s) => s.replace(".pk65 .pk65-dt > b { font: 600 17px/1.25 var(--sp-serif);", ".pk65 .pk65-dt > b { font: 400 17px/1.25 var(--sp-serif);"),
  },
  /* ── C · the sizes ── */
  {
    name: "C: header card — heading 22px, line 15.5px, buttons 40px / 15px / 10px",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .mex.pk65-exh .mex-t > .mex-h")).toContain("font-size: 22px !important");
      expect(rule(c, ".pk65 .mex.pk65-exh .mex-t > .mex-p")).toContain("font-size: 15.5px");
      const b = rule(c, ".pk65 .pk65-mb");
      for (const d of ["height: 40px", "border-radius: 10px", "font: 600 15px/1 var(--sp-serif)"]) expect(b, d).toContain(d);
    },
    plant: (s) => s.replace("height: 40px; padding: 0 18px; border: 0; border-radius: 10px;\n  font: 600 15px/1", "height: 45px; padding: 0 18px; border: 0; border-radius: 10px;\n  font: 600 15px/1"),
  },
  {
    name: "C: the list — column minmax(300px, 348px), tiles 68px / 12px 14px / 12px, discs 40px, name 16.5, line 14, pill 20px / 12px",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk65-dk")).toContain("grid-template-columns: minmax(300px, 348px) minmax(0, 1fr)");
      expect(c).not.toMatch(/\.pk65-dk \{ grid-template-columns: 260px/);
      expect(rule(c, ".pk65 .pk65-tray")).toContain("gap: 8px");
      const vr = rule(c, ".pk65 .pk65-vr");
      for (const d of ["grid-template-columns: 40px minmax(0, 1fr)", "min-height: 68px", "padding: 12px 14px", "border-radius: 12px"]) expect(vr, d).toContain(d);
      expect(rule(c, ".pk65 .pk65-vr .ql6-li")).toContain("width: 40px; height: 40px");
      expect(rule(c, ".pk65 .pk65-vr .ql6-li svg")).toContain("width: 17px; height: 17px");
      expect(rule(c, ".pk65 .pk65-vr-n")).toContain("16.5px/1.25");
      expect(rule(c, ".pk65 .pk65-vr-s")).toContain("font-size: 14px");
      const upl = rule(c, ".pk65 .pk65-upl");
      for (const d of ["height: 20px", "font: 600 12px/1 var(--sp-serif)"]) expect(upl, d).toContain(d);
      const gh = rule(c, ".pk65 .pk65-gh");
      for (const d of ["min-height: 68px", "padding: 12px 14px", "border-radius: 12px"]) expect(gh, d).toContain(d);
      expect(rule(c, ".pk65 .pk65-gh-t b")).toContain("15.5px");
      expect(rule(c, ".pk65 .pk65-gh-t em")).toContain("font-size: 13.5px");
    },
    plant: (s) => s.replace("height: 20px; padding: 0 8px; border-radius: 10px;", "height: 22px; padding: 0 8px; border-radius: 10px;"),
  },
  {
    name: "C: the open package — header 64px, name 22, disc 40, pill 26 / 13, buttons 36 / 14; body 22 24 20; tiles white",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk65-dh")).toContain("min-height: 64px; padding: 12px 20px");
      expect(rule(c, ".pk65 .pk65-dh .pk65-name")).toContain("font: 600 22px/1.2");
      expect(rule(c, ".pk65 .pk65-dh .ql6-li")).toContain("width: 40px; height: 40px");
      expect(rule(c, ".pk65 .pk65-dh .ql6-use")).toContain("height: 26px; font-size: 13px");
      expect(rule(c, ".pk65 .pk65-b1")).toContain("height: 36px");
      expect(rule(c, ".pk65 .pk65-b1")).toContain("font: 600 14px/1 var(--sp-serif)");
      expect(rule(c, ".pk65 .pk65-ob")).toContain("padding: 22px 24px 20px");
      expect(rule(c, ".pk65 .pk65-ob h3")).toContain("17px/1.2");
      const dt = rule(c, ".pk65 .pk65-dt");
      for (const d of ["padding: 12px 14px 14px", "border-radius: 12px", "background: #fff", "box-shadow: inset 0 0 0 1px #e3dbcf"]) expect(dt, d).toContain(d);
      expect(rule(c, ".pk65 .pk65-dt .ql6-lf-i")).toContain("width: 32px; height: 32px");
      expect(rule(c, ".pk65 .pk65-dt > b")).toContain("17px/1.25");
      expect(rule(c, ".pk65 .pk65-dt.is-opt")).toContain("1.5px dashed");
      /* the copied-from line (no fixture package was copied, so held here, not measured) and the lock line */
      expect(rule(c, ".pk65 .pk65-cfrom")).toContain("font-size: 14.5px");
      expect(rule(c, ".pk65 .pk65-lk")).toContain("font-size: 14.5px");
    },
    plant: (s) => s.replace("gap: 4px; min-width: 0; padding: 12px 14px 14px; border: 0; border-radius: 12px;\n  background: #fff;", "gap: 4px; min-width: 0; padding: 12px 14px 14px; border: 0; border-radius: 12px;\n  background: #fbf9f5;"),
  },
  {
    name: "C: What came back and the chart — 38 / 17, bar 28 / 14.5, verdict 24 / 13; chart 24, sort 14 / 32, figures 22, names 16.5, the pill wraps",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk65-rh")).toContain("padding: 16px 20px; border-radius: 12px");
      expect(rule(c, ".pk65 .pk65-rh-f b")).toContain("38px/1");
      expect(rule(c, ".pk65 .pk65-rh-f p")).toContain("font-size: 17px");
      expect(rule(c, ".pk65 .pk65-rh-bar")).toContain("height: 28px");
      expect(rule(c, ".pk65 .pk65-sg b")).toContain("14.5px/1");
      expect(rule(c, ".pk65 .pk65-vd")).toContain("height: 24px");
      expect(rule(c, ".pk65 .pk65-vd")).toContain("13px/1");
      expect(rule(c, ".pk65 .pk63-sbs-h")).toContain("24px/1.15");
      expect(rule(c, ".pk65 .pk63-chh .pk63-sgc button")).toContain("height: 32px; font-size: 14px");
      expect(rule(c, ".pk65 .pk63-cres b")).toContain("font-size: 22px");
      const vd = rule(c, ".pk65 .pk63-vtop .pk63-vd");
      for (const d of ["max-width: 100%", "height: auto", "white-space: normal"]) expect(vd, d).toContain(d);
    },
    plant: (s) => s.replace("max-width: 100%; height: auto; min-height: 22px; padding: 3px 9px; font: 600 12.5px/1.2 var(--sp-serif); white-space: normal;", "max-width: 100%; height: auto; min-height: 22px; padding: 3px 9px; font: 600 12.5px/1.2 var(--sp-serif); white-space: nowrap;"),
  },
];

describe("Submission packages v66 — the source locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(read(FILES[l.file])));
});

describe("Submission packages v66 — every lock fails on its planted break (red)", () => {
  for (const l of LOCKS) {
    it(`red: ${l.name}`, () => {
      const real = read(FILES[l.file]);
      const broken = l.plant(real);
      expect(broken, "the planted break changed nothing — the lock's anchor has moved").not.toBe(real);
      expect(() => l.check(broken)).toThrow();
    });
  }
  it(`all ${LOCKS.length} planted breaks are caught`, () => {
    const caught = LOCKS.filter((l) => { try { l.check(l.plant(read(FILES[l.file]))); return false; } catch { return true; } });
    expect(caught.length).toBe(LOCKS.length);
  });
});

describe("Submission packages v66 — N8: nothing else changes", () => {
  it("the art in public/ is the pack's file byte for byte, and HAWK_STANDING's file is still the original", () => {
    const sha = (p: string) => createHash("sha256").update(readFileSync(resolve(ROOT, p))).digest("hex");
    expect(sha("public/images/packages/packages-hawk-standing-full.png")).toBe("12bd48dedbd09ae325105ea678663d0f11827a6bd16a04862d500251a2c8d372");
    /* the file as committed in v41 (914630ce3), untouched since */
    expect(sha("public/images/packages/packages-hawk-standing.png")).toBe("9ce8604315b268f4781d3c1bbeb694641775765a2a25503c86396492b4901505");
  });
  it("nothing but Submission packages reads HAWK_STANDING or HAWK_STANDING_FULL", () => {
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f);
        if (statSync(p).isDirectory()) { walk(p); continue; }
        if (!/\.(tsx?|css)$/.test(f) || /\.test\./.test(f)) continue;
        if (/\bHAWK_STANDING(_FULL)?\b|packages-hawk-standing/.test(readFileSync(p, "utf8"))) hits.push(p.slice(SRC.length + 1));
      }
    };
    walk(SRC);
    expect(hits.sort()).toEqual(["components/SubmissionPackages.tsx", "lib/packagesV43.ts"]);
  });
});
