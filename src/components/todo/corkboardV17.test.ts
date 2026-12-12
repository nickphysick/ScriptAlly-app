/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Corkboard v17 (design-refs/corkboard-v17) — THE CORKBOARD'S HEADER IS THE TO-DO LIST'S. Source locks for what a string
 * can hold; the geometry (both pages measured equal at 1280, 1512 and 1920) is tests/e2e/corkboardV17.measure.ts.
 *
 *   1. Both pages render TasksPlainHeader, the one component; neither renders the Materials header or a navy one itself.
 *   2. No CSS rule aims at the plain header (`.mph`, `.tph` or their parts) from one page's own scope: the Corkboard's
 *      (`.cb15`, `.cb2`, `.nb-*`, `[data-cb…]`) or the To-do list's (`.tws`). The header's look is tasksPlainHeader.css
 *      alone. (The To-do list's fold transform, todoJourneys.css, moves the header out of the way under a task; it does
 *      not restyle it, and is named here as the one exception.)
 *   3. The To-do list's header rules moved, unchanged in value: the shared sheet carries every one of them.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(p, "utf8");
const cssFiles = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? cssFiles(p) : p.endsWith(".css") ? [p] : [];
});

describe("Corkboard v17 — one plain header for the Tasks pages", () => {
  it("both pages render TasksPlainHeader, and nothing else draws their header", () => {
    const todo = read("src/components/todo/ws/TodoWorkspace.tsx");
    const cork = read("src/components/todo/corkboard/CbHeader.tsx");
    expect(todo).toContain('<TasksPlainHeader title="To-do list"');
    expect(todo).not.toContain("<MaterialsPageHeader");
    expect(cork).toContain('<TasksPlainHeader title="Corkboard"');
    expect(cork).not.toContain("WorkspaceNavyHeader");
    expect(read("src/components/todo/TodoNoteboardPage.tsx")).toContain("<CbPlainHeader ");
    expect(read("src/components/todo/TodoNoteboardPage.tsx")).not.toContain("CbNavyHeader");
  });

  it("no rule restyles the plain header from one page's scope", () => {
    const offenders: string[] = [];
    for (const f of cssFiles("src")) {
      if (f.endsWith("tasksPlainHeader.css") || f.endsWith("materialsPageHeader.css")) continue;
      const css = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
      for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const sel = m[1].trim();
        if (!/\.(mph|tph)\b|\.tph-|\.mph-/.test(sel)) continue;
        if (!/(\.cb15|\.cb2|\.cb17|\.nb-|\[data-cb|\.tws\b|\.tws56|\.tws-)/.test(sel)) continue;
        /* the To-do list's fold moves the header out of the way under a task; its own markup in the line (the book) */
        if (/^\s*(transform|visibility|transition)\s*:/.test(m[2].trim()) || /data-tj-(fold|still)/.test(sel) || /tws-phd-bk/.test(sel)) continue;
        if (/:is\(\.qc151\.tws56-hdw, \.mph\.tws-phd\)/.test(sel)) continue;
        offenders.push(`${f}: ${sel.slice(0, 120)}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("the shared sheet carries the To-do list's header values", () => {
    const css = read("src/components/todo/tasksPlainHeader.css");
    for (const v of [
      "align-items: center; gap: 24px; margin: 0 0 24px; padding: 58px 0 0; border-bottom: 0;",
      ".mph.tph .mph-t > .mph-h { font: 400 30px/34.5px var(--sp-type) !important; }",
      "margin: 6px 0 0; font: 400 15px/21px var(--sp-serif); color: #4a3f38;",
      ".mph.tph .mph-b { height: 38px; padding: 0 16px; border-radius: 8px; font: 600 14.5px/1 var(--sp-serif); }",
      ".mph.tph.tph { margin: 22px 0 18px; padding: 4px 2px 14px; }",
      ".mph.tph .mph-b { height: 40px; }",
    ]) expect(css, v).toContain(v);
    expect(read("src/components/todo/ws/todoWsOnly.css")).not.toContain(".tws .mph.tws-phd .mph-b {");
    expect(read("src/components/todo/ws/todoOneScreen.css")).not.toContain("> .mph.tws-phd.tws-phd");
  });
});
