/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v69 (9 Dec; design-refs/packages-synopses-v69) — THE SOURCE LOCKS, as pk68.test: every check runs
 * on the real files (green), then on a planted break made in memory from the same text, which it must fail (red). The
 * rendered page is measured in tests/e2e/pk69.measure.ts (C1–C5). pk68.test keeps the header, hawk and sticky numbers.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as W from "../../../lib/packagesV69";

const SRC = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(SRC, p), "utf8");
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const rule = (css: string, sel: string): string => {
  const at = css.indexOf(`${sel} {`);
  expect(at, `no rule ${sel}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf("}", at));
};
const inOrder = (c: string, order: string[]) => {
  const at = order.map((t) => c.indexOf(t));
  expect(at.every((n) => n >= 0), order.filter((_, k) => at[k] < 0).join()).toBe(true);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
};

const FILES = {
  page: "components/SubmissionPackages.tsx",
  open: "components/packages/v68/Pk68Open.tsx",
  css: "components/packages/v68/pk68.css",
  slim: "components/packages/v69/Pk69Slim.tsx",
  perf: "components/packages/v67/Pk67Perf.tsx",
  perfCss: "components/packages/v67/pk67.css",
} as const;
type Key = keyof typeof FILES;
interface Lock { name: string; file: Key; check: (s: string) => void; plant: (s: string) => string }

const LOCKS: Lock[] = [
  {
    name: "B: Core materials — Query letter, Sample taken from, then Synopsis (only with one); then Supplementary materials, then Copied from",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      inOrder(c, ["{CORE_GROUP}", 'k="let"', 'k="ver"', '{i.synopsis ? (', 'k="syn"', "{SYNOPSIS_LINE}", "{SUPP_GROUP}", 'k="asks"', "label={SUPP_LABEL}", "{NOTHING_YET}", 'k="from"']);
      /* Synopses v1: the row carries an "Open" to the Synopses page */
      expect(c).toMatch(/<Kv k="syn" icon=\{I6\.file\} label=\{SYNOPSIS_LABEL\}\s+link=\{props\.onOpenSyn/);
      expect(c).toMatch(/<Kv k="asks" icon=\{I6\.file\} opt label=\{SUPP_LABEL\}/);
    },
    plant: (s) => s.replace('<Kv k="syn" icon={I6.file} label={SYNOPSIS_LABEL}', '<Kv k="syn" icon={I6.file} opt label={SYNOPSIS_LABEL}'),
  },
  {
    name: "B: the synopsis is no longer among the extras",
    file: "open",
    check: (s) => {
      const c = noComments(s);
      const ex = c.slice(c.indexOf("const extras:"), c.indexOf("const cmp ="));
      expect(ex).not.toMatch(/synopsis/);
    },
    plant: (s) => s.replace("const extras: { key: string; name: string; onRm?: () => void }[] = ro ?", 'const extras: { key: string; name: string; onRm?: () => void }[] = i.synopsis ? [{ key: "syn", name: i.synopsis.name }] : ro ?'),
  },
  {
    name: "E: the slim bar is inert and aria-hidden while hidden; it watches the page heading; its button opens New package",
    file: "slim",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("aria-hidden={!on} inert={!on}");
      expect(c).toContain('[data-pk68="top"]');
      expect(c).toContain("setOn(top.getBoundingClientRect().bottom < edge + 4);");
      /* Synopses v1: the words are props now, and this page's are the defaults */
      expect(c).toContain('<button type="button" className="pk68-btn is-p" data-pk69="slim-new" onClick={onNew}>{newLabel}</button>');
      expect(c).toContain("<b>{title}</b>");
      expect(c).toContain("title = PAGE_TITLE, newLabel = NEW_BUTTON");
      expect(c).not.toMatch(/<h[1-6]\b/);
    },
    plant: (s) => s.replace("aria-hidden={!on} inert={!on}", "aria-hidden={!on}"),
  },
  {
    name: "E: the slim bar — sticky at the top, no room taken, the page ground and a hairline, 160ms fade, none under reduced motion",
    file: "css",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk69-slim")).toContain("position: sticky; top: 0; z-index: 30; height: 0; pointer-events: none");
      const bar = rule(c, ".pk65 .pk69-slim > div");
      for (const d of ["height: 52px", "background: var(--ws-ground-cool); border-bottom: 1px solid #e7e0d5", "opacity: 0", "transition: opacity .16s, transform .16s"]) expect(bar, d).toContain(d);
      expect(rule(c, ".pk65 .pk69-slim.is-on > div")).toContain("opacity: 1; transform: none; pointer-events: auto");
      expect(rule(c, ".pk65 .pk69-slim .pk68-btn")).toContain("height: 32px");
      expect(c).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.pk65 \.pk69-slim > div \{ transition: none; transform: none; \} \}/);
    },
    plant: (s) => s.replace(".pk65 .pk69-slim.is-on > div { opacity: 1; transform: none; pointer-events: auto; }", ".pk65 .pk69-slim.is-on > div { opacity: 1; transform: none; }"),
  },
  {
    name: "E/C: the page draws the slim bar first in the workspace; Package performance opens with toMine (My packages to the top)",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      inOrder(c, ['<div className="pk65-ws" data-pk65="workspace" hidden={how}>', '<Pk69Slim onNew={() => setDrawer({ m: "new" })} />', "<Pk68Head "]);
      expect(c).toContain("onOpen={(p) => { open(p); toMine(p.id); }} />");
      expect(c).toContain(`querySelector<HTMLElement>('[data-pk68="mine"]')?.scrollIntoView({ block: "start", behavior: "auto" })`);
    },
    plant: (s) => s.replace("onOpen={(p) => { open(p); toMine(p.id); }} />", "onOpen={(p) => { open(p); toDesk(); }} />"),
  },
  {
    name: "C: in Package performance every name is the same button",
    file: "perf",
    check: (s) => {
      const c = noComments(s);
      expect(c.match(/data-pk67="name"/g) ?? []).toHaveLength(1);
      expect(c).toContain('<button type="button" data-pk67="name" onClick={() => onOpen(p)}>{p.packageName}</button>');
    },
    plant: (s) => s.replace('<button type="button" data-pk67="name" onClick={() => onOpen(p)}>{p.packageName}</button>', '{i.retired ? <b data-pk67="name">{p.packageName}</b> : <button type="button" data-pk67="name" onClick={() => onOpen(p)}>{p.packageName}</button>}'),
  },
  {
    name: "C/D: the card never clips; a hovered row lifts and underlines its name; the hover box is centred above its segment",
    file: "perfCss",
    check: (s) => {
      const c = noComments(s);
      expect(rule(c, ".pk65 .pk67-pf-c")).toContain("overflow: visible");
      expect(c).not.toMatch(/\.pk67-pf-c[^{]*\{[^}]*overflow:\s*(hidden|clip)/);
      expect(rule(c, ".pk65 .pk67-pft tbody tr")).toContain("position: relative");
      expect(c).toContain(".pk65 .pk67-pft tbody tr:hover, .pk65 .pk67-pft tbody tr:focus-within { z-index: 5; }");
      expect(c).toContain(".pk65 .pk67-pft tbody tr:hover .pk67-pf-n > button {");
      expect(rule(c, ".pk65 .pk67-bar .pk65-sg[data-tip]::after")).toContain("top: auto; right: auto; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); z-index: 60");
    },
    plant: (s) => s.replace("background: #fff; overflow: visible; }", "background: #fff; overflow: hidden; }"),
  },
];

describe("Submission packages v69 — the words", () => {
  it("the groups and their rows, word for word", () => {
    expect([W.CORE_GROUP, W.SUPP_GROUP]).toEqual(["Core materials", "Supplementary materials"]);
    expect([W.SYNOPSIS_LABEL, W.SYNOPSIS_LINE]).toEqual(["Synopsis", "Sent when the agent asks for one"]);
    expect([W.SUPP_LABEL, W.NOTHING_YET]).toEqual(["Sent if an agent asks", "Nothing yet"]);
  });
  it("no word says tap", () => {
    for (const v of Object.values(W)) if (typeof v === "string") expect(v, v).not.toMatch(/\btap/i);
  });
});

describe("Submission packages v69 — the source locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(read(FILES[l.file])));
});

describe("Submission packages v69 — every lock fails on its planted break (red)", () => {
  for (const l of LOCKS) {
    it(`red: ${l.name}`, () => {
      const real = read(FILES[l.file]);
      const broken = l.plant(real);
      expect(broken, "the planted break changed nothing — the lock's anchor has moved").not.toBe(real);
      expect(() => l.check(broken)).toThrow();
    });
  }
});
