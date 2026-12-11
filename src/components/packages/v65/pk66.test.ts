/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v66 (7 Dec; design-refs/submission-packages-v66) — THE SOURCE LOCKS for A (the hawk), B (the
 * typewriter face used sparingly) and C (the sizes). As pk65.test: every check runs on the real files (green), then on a
 * planted break made in memory from the same text, which it must fail (red), in the same run. The rendered page is
 * measured in tests/e2e/pk66.measure.ts (N1–N7; retired with v68's rebuild, succeeded by pk68.measure.ts); these hold the declarations the measure cannot reach on the harness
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
  /* v67 retired "A: the card draws HAWK_STANDING_FULL, flipped by `mirrored`": the card is gone; the hawk is the title
     row's own image, flipped in CSS (packages/v67/pk67.test.ts). */
  {
    name: "A: HAWK_STANDING keeps its file; HAWK_STANDING_FULL names the pack's full drawing",
    file: "v43",
    check: (s) => {
      expect(s).toContain('export const HAWK_STANDING = "/images/packages/packages-hawk-standing.png";');
      expect(s).toContain('export const HAWK_STANDING_FULL = "/images/packages/packages-hawk-standing-full.png";');
    },
    plant: (s) => s.replace('HAWK_STANDING = "/images/packages/packages-hawk-standing.png"', 'HAWK_STANDING = "/images/packages/packages-hawk-standing-full.png"'),
  },
  /* v67 retired "A: the hawk breaks out" and "A: 58px above the card": the card, its 94 / 58px and the `pk66ws` container
     are gone (pk67.test locks the title row's hawk; pk67.measure T2 measures it). */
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
    /* v68: re-anchored on a landing rule (the list rules it planted on are gone with Pk65List) */
    plant: (s) => s.replace(".pk65 .pk65-fd b { font: 600 19px/1.25 var(--sp-serif);", ".pk65 .pk65-fd b { font: 400 19px/1.25 var(--sp-type);"),
  },
  /* v68 (8 Dec) retired "B: the open package's queries table's typewriter rule…" and "B: names, headings and figures at
     600…": the rules they read left pk65.css with Pk65Open and Pk65List; pk68.css scopes Source Serif 4 over its own parts
     and sets the typewriter face only on the h1 (packages/v68/pk68.test.ts). */
  /* ── C · the sizes ── */
  /* v68 (8 Dec) retired the four C locks (+ New package 40px, the list, the open package, What came back): the rules they
     read left pk65.css with Pk65List and Pk65Open; v68's sizes are the reference's, locked in packages/v68/pk68.test.ts
     and measured in tests/e2e/pk68.measure.ts. */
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
    /* v67: the hawk moved from the page's card into the page's title row (packages/v67/Pk67Head) — still only this page.
       v68: the page itself draws it, on the workspace card.
       v70: and the page's own New package journey and Edit frame (brief A: "navy header with the page's hawk")
       Synopses v1: and the synopsis slide-in, which is that journey's frame (the reference's `openSyn` draws HAWK)
       Materials shelves v1: and the supplementary material slide-in, the same frame (pk70 + syn1-dr) */
    expect(hits.sort()).toEqual(["components/SubmissionPackages.tsx", "components/materials/library/SupDrawer.tsx", "components/packages/v62/Pk62Drawer.tsx", "components/packages/v70/Pk70Journey.tsx", "components/synopses/Syn1Drawer.tsx", "lib/packagesV43.ts"]);
  });
});
