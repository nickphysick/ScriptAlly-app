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
  list: "components/packages/v65/Pk65List.tsx",
  open: "components/packages/v65/Pk65Open.tsx",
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
  {
    name: "the card is the header: ExplainerCard with its two buttons, never closed, no page header, no stored dismissal read",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      const card = c.slice(c.indexOf("<ExplainerCard "), c.indexOf("/>", c.indexOf("</>} ")) + 2);
      expect(card).toContain('className="pk65-exh"');
      expect(card).toContain("aside={<>");
      expect(card).not.toContain("onClose");
      expect(card.indexOf('data-pk65="how"')).toBeLessThan(card.indexOf('data-pk65="new"'));
      for (const gone of ["<MaterialsPageHeader", "lib/explainerCard", "useExplainerCard", "Pk64Toolbar", "role=\"tablist\""]) expect(c).not.toContain(gone);
    },
    plant: (s) => s.replace('<ExplainerCard className="pk65-exh"', '<ExplainerCard onClose={() => {}} className="pk65-exh"'),
  },
  {
    name: "M2: heading and line hold one line each above 1100, and may wrap only at 1100 and below",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .mex.pk65-exh .mex-t > .mex-h")).toContain("white-space: nowrap");
      expect(rule(c, ".pk65 .mex.pk65-exh .mex-t > .mex-p")).toContain("white-space: nowrap");
      expect(rule(c, ".pk65 .mex.pk65-exh .mex-in")).toContain("flex-wrap: wrap");
      expect(c).not.toMatch(/\.mex-[hp][^{]*\{[^}]*text-overflow: ellipsis/);
    },
    /* v66: the line is 15.5px with a 4px top margin (re-pointed; the check itself is unchanged) */
    plant: (s) => s.replace(".pk65 .mex.pk65-exh .mex-t > .mex-p { margin-top: 4px; font-size: 15.5px; white-space: nowrap; }", ".pk65 .mex.pk65-exh .mex-t > .mex-p { margin-top: 4px; font-size: 15.5px; }"),
  },
  {
    name: "M3: only the list is sticky (and the back button on How it works); it scrolls itself inside the port",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      const tray = rule(c, ".pk65 .pk65-tray");
      expect(tray).toContain("position: sticky");
      expect(tray).toContain("max-height: calc(var(--wpg-port-h, 100vh) - 32px)");
      expect(tray).toContain("overflow-y: auto");
      const sticky = [...c.matchAll(/([^{}]+)\{[^}]*position: sticky/g)].map((m) => m[1].trim().split("\n").pop()!.trim());
      expect(sticky).toEqual([".pk65 .pk65-lp-back", ".pk65 .pk65-tray"]);
    },
    plant: (s) => s.replace(".pk65 .pk65-dh {", ".pk65 .pk65-dh { position: sticky; top: 0;"),
  },
  {
    name: "the selected tile is light with a navy outline — never a navy tile",
    file: "css",
    check: (s) => {
      const on = rule(noComments(s), '.pk65 .pk65-vr[aria-pressed="true"]');
      expect(on).toContain("background: #f8f4ec");
      expect(on).toContain("inset 0 0 0 2px var(--sp-anthracite)");
      expect(on).not.toMatch(/background: (var\(--sp-anthracite\)|#2a3a52)/);
    },
    plant: (s) => s.replace('.pk65 .pk65-vr[aria-pressed="true"] { background: #f8f4ec;', '.pk65 .pk65-vr[aria-pressed="true"] { background: var(--sp-anthracite);'),
  },
  {
    name: "M4: the list draws the In use pill once, beside the line, only on the package in use; no corner tab",
    file: "list",
    check: (s) => {
      const c = noComments(s);
      expect(c.match(/<InUseMark\b/g) ?? []).toHaveLength(1);
      expect(c).toContain("{i.inUse ? <InUseMark stamp={stamp} /> : null}");
      const row = c.slice(c.indexOf('data-pk65="tile-row"'), c.indexOf("</span>", c.indexOf("{i.inUse ? <InUseMark")));
      expect(row).toContain('data-pk63="tile-line"');
      for (const gone of ["InUseTab", "mut-tab", "UsePill"]) expect(c).not.toContain(gone);
    },
    plant: (s) => s.replace("{i.inUse ? <InUseMark stamp={stamp} /> : null}", "<InUseMark stamp={stamp} />"),
  },
  {
    name: "ghosts: the first is a working New package button; the rest are inert and hidden from assistive tech",
    file: "list",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('view === "live" ? ghostCount(pkgs.length)');
      expect(c).toMatch(/<button type="button" className="pk65-gh"[^>]*data-pk65="ghost-new"/);
      expect(c).toContain('<div key={n} className="pk65-gh is-inert" aria-hidden="true" data-pk65="ghost">');
    },
    plant: (s) => s.replace('className="pk65-gh is-inert" aria-hidden="true"', 'className="pk65-gh is-inert"'),
  },
  {
    name: "M5: one view, no tabs — goes, then, asks, copied, lock; then What came back and the table",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      expect(c).not.toMatch(/role="tab(list)?"|aria-selected/);
      const view = c.slice(c.indexOf('<div className="pk65-ob" data-pk65="view">'));
      const order = ["{goes}", 'data-pk65="then"', "{asks}", "{copied}", "{lock}", "{CAME_HEADING}", "{came}", "{table}"];
      const at = order.map((t) => view.indexOf(t));
      expect(at.every((n) => n >= 0), order.filter((_, k) => at[k] < 0).join()).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
    },
    plant: (s) => s.replace("          {copied}\n          {lock}\n", "          {lock}\n          {copied}\n"),
  },
  {
    name: "the pickers' Escape sits above How it works's, so Escape closes them first",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      expect(c).toMatch(/useEscapeLayer\(step != null && onScreen, \(\) => \{[\s\S]*?\}, ESC_LEVEL\.page\);/);
    },
    plant: (s) => s.replace("}, ESC_LEVEL.page);", "}, ESC_LEVEL.pageMode - 1);"),
  },
  {
    name: "M6: What came back paints each stage from STAGE_COLOURS, never a copied hex",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("STAGE_COLOURS[");
      expect(c).toMatch(/"--sg-bg": st\.band/);
      expect(c).not.toMatch(/#b9c9da|#e8c0af|#efe6d6|#eceae6/i);
    },
    plant: (s) => s.replace(/"--sg-bg": st\.band/, '"--sg-bg": "#e8c0af"'),
  },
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
    ]) expect(existsSync(resolve(SRC, f)), f).toBe(false);
  });
});
