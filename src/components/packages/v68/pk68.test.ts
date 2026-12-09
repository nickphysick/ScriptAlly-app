/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68 (8 Dec; design-refs/submission-packages-v68) — THE SOURCE LOCKS. As pk65.test: every check runs
 * on the real files (green), then on a planted break made in memory from the same text, which it must fail (red), in the
 * same run. The rendered page is measured in tests/e2e/pk69.measure.ts (C1–C5). These succeed the v65 list/open locks
 * and the v67 title-row locks retired with Pk65List, Pk65Open and Pk67Head.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as W from "../../../lib/packagesV68";

const SRC = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(SRC, p), "utf8");
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
/** the top-level rules of a sheet (media blocks left out) */
const topLevel = (css: string) => noComments(css).replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, "");
const rule = (css: string, sel: string): string => {
  const at = css.indexOf(`${sel} {`);
  expect(at, `no rule ${sel}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};
const selectorsWith = (css: string, re: RegExp) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => re.test(m[2])).map((m) => m[1].trim().split("\n").pop()!.trim());

const FILES = {
  page: "components/SubmissionPackages.tsx",
  head: "components/packages/v68/Pk68Head.tsx",
  list: "components/packages/v68/Pk68List.tsx",
  open: "components/packages/v68/Pk68Open.tsx",
  css: "components/packages/v68/pk68.css",
} as const;
type Key = keyof typeof FILES;
interface Lock { name: string; file: Key; check: (s: string) => void; plant: (s: string) => string }

const LOCKS: Lock[] = [
  {
    name: "A/C: the page draws Pk68Head, then one card — the hawk its first child, the list, then the open package",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('<Pk68Head view={view} live={live.length} retired={retired.length} onView={onView} onHow={openHow} onNew={() => setDrawer({ m: "new" })} />');
      const card = c.slice(c.indexOf('<div className="pk68-card"'));
      const order = ['<img className="pk68-hk" src={HAWK_STANDING_FULL} alt="" data-pk68="hawk" />', "<Pk68List ", '<div className="pk68-work" data-pk62="work">', "<Pk68Open "];
      const at = order.map((t) => card.indexOf(t));
      expect(at.every((n) => n >= 0), order.filter((_, k) => at[k] < 0).join()).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      for (const gone of ["<Pk67Head", "<Pk65List", "<Pk65Open", "<ExplainerCard", "<MaterialsPageHeader", "MATERIALS_MARGINS"]) expect(c, gone).not.toContain(gone);
    },
    plant: (s) => s.replace('<img className="pk68-hk" src={HAWK_STANDING_FULL} alt="" data-pk68="hawk" />', '<img className="pk68-hk" src={HAWK_STANDING_FULL} alt="The Archivist" data-pk68="hawk" />'),
  },
  {
    name: "A/B: one h1 (the page title), the line under it, + New package with its hooks; How it works outside the tablist",
    file: "head",
    check: (s) => {
      const c = noComments(s);
      expect(c.match(/<h1\b/g) ?? []).toHaveLength(1);
      expect(c).toContain('<h1 className="pk68-h1" data-pk68="h1">{PAGE_TITLE}</h1>');
      expect(c).toContain('<p className="pk68-sub" data-pk68="sub">{PAGE_SUB}</p>');
      expect(c).toMatch(/data-pk65="new" data-mph="new"[^>]*>\{NEW_BUTTON\}<\/button>/);
      expect(c).toContain('<h2 className="pk68-h2" data-pk68="mine">{MINE_HEADING}</h2>');
      const tablist = c.slice(c.indexOf('role="tablist"'), c.indexOf("</div>", c.indexOf('role="tablist"')));
      expect(tablist).not.toContain('data-pk65="how"');
      expect(c).toContain('<button type="button" className="pk68-how" data-pk65="how" data-pk68="how" onClick={onHow}>{HELP}{HOW_BUTTON}</button>');
    },
    plant: (s) => s.replace('<p className="pk68-sub" data-pk68="sub">{PAGE_SUB}</p>', '<h1 className="pk68-sub" data-pk68="sub">{PAGE_SUB}</h1>'),
  },
  {
    name: "I (v69): in pk68.css the typewriter face is set only on the h1 (30px), the open package's name (26px) and the slim bar's title (19px)",
    file: "css",
    check: (s) => {
      expect(selectorsWith(noComments(s), /var\(--sp-type\)/)).toEqual([".pk65 .pk68-top .pk68-h1", ".pk65 .pk68-dh .pk68-name", ".pk65 .pk69-slim b"]);
      expect(rule(noComments(s), ".pk65 .pk68-top .pk68-h1")).toContain("font: 400 30px/1.15 var(--sp-type) !important");
      expect(rule(noComments(s), ".pk65 .pk68-dh .pk68-name")).toContain("font: 400 26px/1.15 var(--sp-type) !important");
      expect(rule(noComments(s), ".pk65 .pk68-dh .pk68-name")).toContain("white-space: nowrap; overflow: hidden; text-overflow: ellipsis");
      expect(rule(noComments(s), ".pk65 .pk69-slim b")).toContain("font: 400 19px/1 var(--sp-type) !important");
    },
    plant: (s) => s.replace(".pk65 .pk68-h2.pk68-h2 { margin: 34px 0 0; font: 600 18px/1.3 var(--sp-serif) !important;", ".pk65 .pk68-h2.pk68-h2 { margin: 34px 0 0; font: 400 18px/1.3 var(--sp-type) !important;"),
  },
  {
    name: "A–C: the gaps — heading 58px down, My packages 34px, tabs 4px, the card 45px (v69 42; materials-heading-v1: 46 from the hairline); the line under the heading on one line",
    file: "css",
    check: (s) => {
      const c = topLevel(s);
      expect(rule(c, ".pk65 .pk68-top")).toContain("row-gap: 6px; align-items: center; margin: 58px 0 0");
      expect(rule(c, ".pk65 .pk68-sub")).toContain("font: 400 15px/1.4 var(--sp-serif); color: #4a3f38; white-space: nowrap");
      /* the class twice: .ql5p's reset (0,2,1) would eat a single-class margin (C2 measured it) */
      expect(rule(c, ".pk65 .pk68-h2.pk68-h2")).toContain("margin: 34px 0 0; font: 600 18px/1.3");
      expect(rule(c, ".pk65 .pk68-card")).toContain("grid-template-columns: 316px minmax(0, 1fr); margin-top: 45px");
    },
    plant: (s) => s.replace("grid-template-columns: 316px minmax(0, 1fr); margin-top: 45px;", "grid-template-columns: 316px minmax(0, 1fr); margin-top: 42px;"),
  },
  {
    name: "E/C1 (v69): the hawk — the card's child, 22px in, 26px above, 138px, never flipped, never in the way",
    file: "css",
    check: (s) => {
      const c = topLevel(s);
      const hk = rule(c, ".pk65 .pk68-hk");
      for (const d of ["position: absolute", "right: 22px; top: -26px", "height: 138px", "pointer-events: none"]) expect(hk, d).toContain(d);
      expect(noComments(s)).not.toMatch(/\.pk68-hk[^{]*\{[^}]*(transform|scale)/);
    },
    plant: (s) => s.replace("right: 22px; top: -26px; width: auto; height: 138px;", "right: 22px; top: -26px; width: auto; height: 138px; transform: scaleX(-1);"),
  },
  {
    name: "E/C1 (v69): the open package's header — exactly 112px (16px top and bottom, 12px between rows), room for the hawk (130px), sand, not sticky",
    file: "css",
    check: (s) => {
      const dh = rule(topLevel(s), ".pk65 .pk68-dh");
      for (const d of ["gap: 12px; height: 112px; box-sizing: border-box", "padding: 16px 130px 16px 24px", "background: #f4e6d6", "border-bottom: 1px solid #e9d8c3"]) expect(dh, d).toContain(d);
      expect(dh).not.toMatch(/sticky/);
    },
    plant: (s) => s.replace("padding: 16px 130px 16px 24px;", "padding: 16px 24px;"),
  },
  {
    name: "H (v69): only the list (60px down) and the slim heading bar stick; nothing else in pk68.css does",
    file: "css",
    check: (s) => {
      expect(selectorsWith(topLevel(s), /position:\s*(sticky|fixed)/)).toEqual([".pk65 .pk68-li", ".pk65 .pk69-slim"]);
      expect(rule(topLevel(s), ".pk65 .pk68-li")).toContain("position: sticky; top: 60px; max-height: calc(var(--wpg-port-h, 100vh) - 76px); overflow-y: auto");
    },
    plant: (s) => s.replace(".pk65 .pk68-top {\n  display: grid;", ".pk65 .pk68-top {\n  position: sticky; top: 0; display: grid;"),
  },
  {
    name: "D: the selected card is white with a navy outline, no pointer; never a navy card",
    file: "css",
    check: (s) => {
      const on = rule(topLevel(s), '.pk65 .pk68-row[aria-pressed="true"]');
      expect(on).toContain("border-color: var(--sp-anthracite)");
      expect(on).toContain("cursor: default");
      expect(on).not.toMatch(/background/);
    },
    plant: (s) => s.replace('.pk65 .pk68-row[aria-pressed="true"] { border-color: var(--sp-anthracite);', '.pk65 .pk68-row[aria-pressed="true"] { background: var(--sp-anthracite); border-color: var(--sp-anthracite);'),
  },
  {
    name: "D: no ghost slots; the dashed + New package card only on Live, with the list-new hook; In use drawn once, only on the package in use",
    file: "list",
    check: (s) => {
      const c = noComments(s);
      expect(c).not.toMatch(/ghost|aria-hidden="true" data-pk65/);
      expect(c).toContain('{view === "live" ? (\n        <button type="button" className="pk68-new" data-pk62="list-new" data-pk68="list-new" onClick={onNew}>');
      expect(c.match(/\{IN_USE\}/g) ?? []).toHaveLength(1);
      expect(c).toContain("{i.inUse ? <em className=");
    },
    plant: (s) => s.replace('{view === "live" ? (\n        <button type="button" className="pk68-new"', '{true ? (\n        <button type="button" className="pk68-new"'),
  },
  {
    name: "E: the header's buttons in order — Edit, Make a copy, Retire, then Use for new queries (or Bring back) last",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      const row = c.slice(c.indexOf('data-pk68="buttons"'));
      const order = ["label={EDIT}", "label={COPY}", "label={RETIRE}", "label={BRING_BACK} primary", "label={USE_FOR_NEW} primary"];
      const at = order.map((t) => row.indexOf(t));
      expect(at.every((n) => n >= 0), order.filter((_, k) => at[k] < 0).join()).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      expect(c).toContain("{i.sent && !i.inUse && !i.retired ? <HeadBtn");
      expect(c).toContain(": !i.inUse && i.finished ? <HeadBtn");
    },
    plant: (s) => s.replace("{i.sent && !i.inUse && !i.retired ? <HeadBtn", "{!i.retired ? <HeadBtn"),
  },
  {
    name: "F: the open package has no tabs; the pickers' Escape sits at the page level; every colour from STAGE_COLOURS",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      expect(c).not.toMatch(/role="tab(list)?"|aria-selected/);
      expect(c).toMatch(/useEscapeLayer\(step != null && onScreen, \(\) => \{[\s\S]*?\}, ESC_LEVEL\.page\);/);
      expect(c).toContain("stroke={STAGE_COLOURS[GROUP_STAGE[g]].band}");
      expect(c).not.toMatch(/#[0-9a-f]{6}\b/i);
      for (const k of ["{header}", "{inIt}", "{came}", "{table}"]) expect(c).toContain(k);
    },
    plant: (s) => s.replace("stroke={STAGE_COLOURS[GROUP_STAGE[g]].band}", 'stroke="#b9c9da"'),
  },
  {
    name: "F: every Change carries data-pk62-step; the missing-letter and lock-line words are today's",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('data-pk63="choose-let"');
      expect(c).toContain("{NO_LETTER}");
      expect(c).toContain("{NO_LETTER_LINE}");
      expect(c).toContain('data-pk62="lock-line"');
      expect(c).toMatch(/data-pk62-step=\{/);
    },
    plant: (s) => s.replace(/data-pk62-step=\{/g, "data-step={"),
  },
  {
    name: "none of the brief's banned styles in pk68.css: no uppercase labels, no hatching, no italic notes",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(c).not.toMatch(/text-transform:\s*uppercase/);
      expect(c).not.toMatch(/repeating-linear-gradient/);
      expect(c).not.toMatch(/font-style:\s*italic/);
    },
    plant: (s) => s + "\n.pk65 .pk68-x { font-style: italic; }\n",
  },
];

describe("Submission packages v68 — the words", () => {
  it("the line under the heading, My packages, the header's buttons, the pills", () => {
    expect(W.PAGE_SUB).toBe("Organise your materials into packages, attach them to queries and track their performance");
    expect(W.MINE_HEADING).toBe("My packages");
    expect([W.EDIT, W.COPY, W.RETIRE, W.USE_FOR_NEW, W.BRING_BACK]).toEqual(["Edit", "Make a copy", "Retire", "Use for new queries", "Bring back"]);
    expect([W.IN_USE, W.RETIRED]).toEqual(["In use", "Retired"]);
  });
  it("a card's state: needs (not finished), unsent, sent", () => {
    expect([W.cardState(false, 3), W.cardState(true, 0), W.cardState(true, 2)]).toEqual(["needs", "unsent", "sent"]);
  });
  it("no word says tap", () => {
    for (const v of Object.values(W)) if (typeof v === "string") expect(v, v).not.toMatch(/\btap/i);
  });
});

describe("Submission packages v68 — the source locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(read(FILES[l.file])));
});

describe("Submission packages v68 — every lock fails on its planted break (red)", () => {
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

describe("Submission packages v68 — what it replaced is deleted", () => {
  it("v65's list and open package and v67's title row are gone, and nothing imports them", () => {
    for (const f of ["components/packages/v65/Pk65List.tsx", "components/packages/v65/Pk65Open.tsx", "components/packages/v67/Pk67Head.tsx"]) expect(existsSync(resolve(SRC, f)), f).toBe(false);
    const c65 = noComments(read("components/packages/v65/pk65.css"));
    for (const gone of ["pk65-tray", "pk65-vr", "pk65-gh", "pk65-dh", "pk65-dk"]) expect(c65, gone).not.toContain(gone);
    const c67 = noComments(read("components/packages/v67/pk67.css"));
    for (const gone of ["pk67-ph", "pk67-hk", "pk67-pt"]) expect(c67, gone).not.toContain(gone);
  });
});
