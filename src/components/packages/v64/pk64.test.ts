/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 — source locks for the toolbar (the rendered page is measured in tests/e2e/pk64.measure.ts).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const tb = strip(read("./Pk64Toolbar.tsx"));
const page = strip(read("../../SubmissionPackages.tsx"));
const list = strip(read("../v63/Pk63List.tsx"));
const open = strip(read("../v63/Pk63Open.tsx"));
const css = read("./pk64.css");

describe("v64 toolbar", () => {
  it("the menu is Query letters' small menu, and Escape goes through the escape stack", () => {
    expect(tb).toContain('className="ql6-pop pk64-pop" role="menu"');
    expect(tb).toContain("useEscapeLayer(menu, () => close(true), ESC_LEVEL.page)");
    expect(tb).not.toMatch(/addEventListener\("keydown"/);
  });
  it("no search field", () => {
    expect(tb).not.toMatch(/<input|type="search"/);
  });
  it("the page draws it between the explainer card and the desk, never on day one", () => {
    const i = page.indexOf("<Pk64Toolbar ");
    expect(i).toBeGreaterThan(page.indexOf("<ExplainerCard "));
    expect(i).toBeLessThan(page.indexOf('data-pk62="desk"'));
    expect(page).toContain("{dayOne ? <Pk62DayOne /> : msPkgs.length ? (");
  });
  it("the retired link under the list is gone; the list draws what the toolbar chose", () => {
    expect(list).not.toMatch(/retiredLink|ql6-tret|retired-toggle|retired-row/);
    expect(page).toContain('listOrder(view === "ret" ? retired : live, order, going?.id ?? null');
  });
  it("switching to a list without the open package opens that list's first", () => {
    expect(page).toContain("listed.find((p) => p.id === curId) ?? listed[0] ?? null");
    expect(page).toContain("setView(v); setCurId(null);");
  });
  it("a retired package (a tile, the chart, ?pkg=) switches the toolbar to Retired", () => {
    expect(page).toContain('setView(p.status === "Retired" ? "ret" : "live");');
  });
  it("Bring back is the model's restorePkg, then Live with the package open; only on a retired package", () => {
    expect(page).toContain('await model.restorePkg(p); setView("live"); setCurId(p.id);');
    expect(open).toMatch(/i\.retired \? <>[\s\S]*?data-pk64="bring-back"/);
  });
  it("the gaps: 28px above, the workspace 16px under", () => {
    expect(css).toContain("min-height: 64px; margin-top: 28px;");
    expect(css).toContain(".pk63 .pk64-tb + .ql6-dk { margin-top: 16px; }");
  });
});

/* ══ Phase 2: In use as a tab on the tile's corner ══ */
describe("v64 Phase 2: the In use corner tab", () => {
  const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
  const tab = read("src/components/materials/InUseTab.tsx");
  const tabCss = read("src/components/materials/inUseTab.css");
  const list = read("src/components/packages/v63/Pk63List.tsx");
  const letters = read("src/components/letters/v6/LettersV6.tsx");
  it("the list tile draws the tab, not the pill", () => {
    expect(list).toContain("{i.inUse ? <InUseTab ");
    expect(list).not.toMatch(/UsePill/);
  });
  it("the tab: ✓ In use, 24px, 12px radius, 13px semibold serif, 10px sides, 11px above the tile, 14px in", () => {
    expect(tab).toContain("{I6.check}{IN_USE_TAB}");
    expect(tabCss).toContain(".ql6p .ql6-vr > .mut-tab { position: absolute; top: -11px; right: 14px;");
    expect(tabCss).toMatch(/\.mut-tab \{[^}]*height: 24px; padding: 0 10px; border-radius: 12px;[^}]*font: 600 13px\/1 var\(--sp-serif\)/);
  });
  it("navy with cream on a tile, cream with ink on the selected tile; ringed in the page's ground", () => {
    expect(tabCss).toMatch(/> \.mut-tab \{[^}]*background: var\(--ql6-navy\); color: var\(--ql6-cream\);/);
    expect(tabCss).toContain('.ql6p .ql6-vr[aria-pressed="true"] > .mut-tab { background: var(--ql6-cream); color: var(--ql6-ink); }');
    expect(tabCss).toContain("box-shadow: 0 0 0 2px var(--ws-ground-cool);");
  });
  it("Query letters' and Versions' tiles keep their in-use pill (nothing switched over)", () => {
    expect(letters).toContain("{inUse ? <UsePill /> : null}");
    expect(letters).not.toContain("InUseTab");
    const versions = read("src/components/versions/v11/V11List.tsx");
    expect(versions).toContain("{inUse ? <UsePill /> : null}");
    expect(versions).not.toContain("InUseTab");
  });
});

