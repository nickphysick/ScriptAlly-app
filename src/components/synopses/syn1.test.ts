/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 — the page's source locks. Each runs green on the real file and red on its planted break.
 * (The model's own locks — attribution, the store's lock, Retire's rule, the shared counts — are lib/synopsesV1.test.ts.)
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const FILES = {
  page: "src/components/synopses/SynopsesPage.tsx",
  drawer: "src/components/synopses/Syn1Drawer.tsx",
  perf: "src/components/synopses/Syn1Perf.tsx",
  open: "src/components/packages/v68/Pk68Open.tsx",
  pkgs: "src/components/SubmissionPackages.tsx",
} as const;
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const LOCKS: { name: string; file: keyof typeof FILES; check: (s: string) => void; plant: (s: string) => string }[] = [
  {
    name: "the page's rows are synRows over every synopsis of the manuscript, with usePk62's row lookup",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("Y.synRows({ synopses: synDocs, packages: msPkgs, queries: msQueries, ctx: model.pieceCtx, activePackageId: activeMs?.activePackageId, rowOf })");
      expect(c).toContain("v.componentType === ComponentType.SYNOPSIS");
    },
    plant: (s) => s.replace("queries: msQueries, ctx", "queries: model.base?.queries ?? msQueries, ctx"),
  },
  {
    name: "Retire is drawn only when the row allows it; a retired synopsis offers Bring back instead",
    file: "page",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain('{r.canRetire ? <button type="button" className="pk68-btn" data-syn1="retire"');
      expect(c).toContain('{r.retired ? <button type="button" className="pk68-btn is-p" data-syn1="bring-back"');
      expect(c).toContain("if (m && r.canRetire) await model.putAwayMat(m);");
    },
    plant: (s) => s.replace("{r.canRetire ? <button", "{!r.retired ? <button"),
  },
  {
    name: "once sent, the open synopsis says so and offers only a copy; the slide-in changes only its name",
    file: "drawer",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("const locked = !!row?.locked;");
      expect(c).toMatch(/\{locked \? \(\s*<p className="pk70-hint" data-syn1="drawer-lock">\{Y\.LOCK_LINE\}<\/p>/);
      expect(c).toContain("text: locked ? mat.text : text");
    },
    plant: (s) => s.replace("const locked = !!row?.locked;", "const locked = false;"),
  },
  {
    name: "performance: shown from two gone out, the leader is leaderOf's, the order is chartOrder's",
    file: "perf",
    check: (s) => {
      const c = noComments(s);
      expect(c).toContain("if (!Y.perfShown(rows)) return null;");
      expect(c).toContain("const lead = Y.leaderOf(rows.filter((r) => r.counts.sent > 0));");
      expect(c).toContain("const order = chartOrder(lines, sort, (l) => l.f);");
    },
    plant: (s) => s.replace("if (!Y.perfShown(rows)) return null;", "if (!rows.length) return null;"),
  },
  {
    name: "the package's Synopsis row opens that synopsis on this page",
    file: "pkgs",
    check: (s) => expect(noComments(s)).toContain('onOpenSyn={(id) => navigate({ pathname: "/materials/synopses", search: `?syn=${encodeURIComponent(id)}` })}'),
    plant: (s) => s.replace('pathname: "/materials/synopses"', 'pathname: "/materials/letters"'),
  },
];

describe("Synopses v1 — the page's source locks (green on the real files)", () => {
  for (const l of LOCKS) it(l.name, () => l.check(readFileSync(FILES[l.file], "utf8")));
});
describe("Synopses v1 — every lock fails on its planted break (red)", () => {
  for (const l of LOCKS) {
    it(`red: ${l.name}`, () => {
      const real = readFileSync(FILES[l.file], "utf8");
      const broken = l.plant(real);
      expect(broken, "the planted break changed nothing — the lock's anchor has moved").not.toBe(real);
      expect(() => l.check(broken)).toThrow();
    });
  }
});
