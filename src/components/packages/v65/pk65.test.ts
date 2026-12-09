/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec; design-refs/submission-packages-v65) — THE SOURCE LOCKS.
 * Each lock is a check over source text. The first suite runs every check on the real files (green); the second runs
 * each against a planted break, made in memory from the same text, and requires it to fail (red). So every lock is
 * proved able to fail, in the same run, without touching a file. What these cannot see (layout, stickiness in the
 * browser, focus and scroll on How it works) is measured in tests/e2e/pk65.measure.ts.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const SRC = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(SRC, p), "utf8");
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
/** one CSS rule's body, by its exact selector */
const rule = (css: string, sel: string): string => {
  const at = css.indexOf(`${sel} {`);
  expect(at, `no rule ${sel}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};

const FILES = {
  page: "components/SubmissionPackages.tsx",
  margins: "components/packages/v65/pk65Margins.css",
  css: "components/packages/v65/pk65.css",
  landing: "components/packages/v65/Pk65Landing.tsx",
  pictures: "components/packages/v65/Pk65Pictures.tsx",
} as const;
type Key = keyof typeof FILES;

interface Lock { name: string; file: Key; check: (s: string) => void; plant: (s: string) => string }

const LOCKS: Lock[] = [
  {
    name: "M1: the side margins are clamp(24px, 12.5vw, 160px) from 768 up, on a doubled class",
    file: "margins",
    check: (s) => {
      const c = noComments(s);
      expect(c).toMatch(/@media \(min-width: 768px\)\s*\{\s*\.pk65-margins\.pk65-margins \{ padding-left: clamp\(24px, 12\.5vw, 160px\); padding-right: clamp\(24px, 12\.5vw, 160px\); \}/);
    },
    plant: (s) => s.replace("padding-right: clamp(24px, 12.5vw, 160px)", "padding-right: clamp(24px, 12.5vw, 96px)"),
  },
  {
    name: "M1: the page root wears PK65_MARGINS, not MATERIALS_MARGINS",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("${PK65_MARGINS}");
      expect(c).not.toContain("MATERIALS_MARGINS");
    },
    plant: (s) => s.replace("${PK65_MARGINS}", "${MATERIALS_MARGINS}"),
  },
  /* v67 retired two locks here: "the card is the header" and "M2: heading and line hold one line each" — the header card
     is gone. Their successors (the title row, no ExplainerCard, no stored dismissal read, no page header) are
     packages/v67/pk67.test.ts. */
  {
    name: "the page reads no stored dismissal and draws no MaterialsPageHeader or v64 toolbar",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      for (const gone of ["<MaterialsPageHeader", "lib/explainerCard", "useExplainerCard", "Pk64Toolbar"]) expect(c).not.toContain(gone);
    },
    plant: (s) => s.replace('import { WorkspacePageGrid }', 'import { useExplainerCard } from "../lib/explainerCard";\nimport { WorkspacePageGrid }'),
  },
  /* v68 (8 Dec) retired seven locks here, with the parts they read (Pk65List, Pk65Open, pk65.css's list and open rules,
     all deleted): M3 sticky, the selected tile, M4 the In use pill, ghosts (the brief: no ghost slots), M5 one view, the
     pickers' Escape and M6 STAGE_COLOURS. Their successors are packages/v68/pk68.test.ts. */
  {
    name: "M7: every landing picture is inert and aria-hidden",
    file: "pictures",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('<div className="pk65-lp-v" inert aria-hidden="true" data-pk65="picture" data-picture={k}>');
      expect(c.match(/<Picture k="/g) ?? []).toHaveLength(4);
      expect(c).not.toMatch(/<img\b/);
    },
    plant: (s) => s.replace('className="pk65-lp-v" inert aria-hidden="true"', 'className="pk65-lp-v" aria-hidden="true"'),
  },
  {
    name: "How it works scrolls to Bundle it., with no smooth scroll under reduced motion; the fade stops too",
    file: "landing",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('matchMedia?.("(prefers-reduced-motion: reduce)").matches');
      expect(c).toContain('behavior: still ? "auto" : "smooth"');
      expect(c).toContain('[data-pk65-section="bundle"]');
    },
    plant: (s) => s.replace('behavior: still ? "auto" : "smooth"', 'behavior: "smooth"'),
  },
  {
    name: "M8: How it works is a page mode at ?how=1 — only with packages, left last by Escape, focus and scroll restored",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("const howAsked = howOn(location.search);");
      expect(c).toMatch(/const how = howAsked && !dayOne && [^;]*msPkgs\.length > 0;/);
      expect(c).toContain("useEscapeLayer(routeActive && how, leaveHow, ESC_LEVEL.pageMode);");
      expect(c).toContain("if (howFrom.current?.pushed) navigate(-1);");
      expect(c).toContain("backRef.current?.focus({ preventScroll: true });");
      expect(c).toContain("if (sc) sc.scrollTop = y;");
      expect(c).toContain('querySelector<HTMLElement>(\'[data-pk65="how"]');
      expect(c).toContain('<div className="pk65-ws" data-pk65="workspace" hidden={how}>');
    },
    plant: (s) => s.replace("if (sc) sc.scrollTop = y;", "if (sc) sc.scrollTop = 0;"),
  },
  {
    name: "the deep links still land: ?pkg=, ?tab=builder, ?new=1(&version=), ?tab=tracking, ?tab=let|syn|ver",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('if (t === "builder" || q.get("new") === "1") { setDrawer({ m: "new" }); setWithVersion(q.get("version")); }');
      expect(c).toContain('if (t === "tracking") setPending({ track: true });');
      expect(c).toContain("const step = libTabFromParam(t);");
      expect(c).toContain('const pkg = q.get("pkg");');
    },
    plant: (s) => s.replace('if (t === "tracking") setPending({ track: true });', ""),
  },
  {
    name: "none of the brief's banned styles: no uppercase labels, no hatching, no italic notes",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(c).not.toMatch(/text-transform:\s*uppercase/);
      expect(c).not.toMatch(/repeating-linear-gradient/);
      expect(c).not.toMatch(/font-style:\s*italic/);
    },
    plant: (s) => s + "\n.pk65 .pk65-x { text-transform: uppercase; }\n",
  },
];

describe("Submission packages v65 — the source locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(read(FILES[l.file])));
});

describe("Submission packages v65 — every lock fails on its planted break (red)", () => {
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

describe("Submission packages v65 — what it replaced is deleted", () => {
  it("the storyboard, day-one card, v63's list and open package, v64's toolbar and the corner tab are gone", () => {
    for (const f of [
      "components/packages/v62/Pk62Story.tsx", "components/packages/v63/Pk63List.tsx", "components/packages/v63/Pk63Open.tsx",
      "components/packages/v64/Pk64Toolbar.tsx", "components/packages/v64/pk64.css", "components/materials/InUseTab.tsx", "components/materials/inUseTab.css",
      /* v68 (8 Dec): v65's list and open package */
      "components/packages/v65/Pk65List.tsx", "components/packages/v65/Pk65Open.tsx",
    ]) expect(existsSync(resolve(SRC, f)), f).toBe(false);
  });
});
