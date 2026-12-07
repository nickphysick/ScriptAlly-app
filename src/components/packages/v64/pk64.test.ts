/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 — source locks for the toolbar (the rendered page is measured in tests/e2e/pk64.measure.ts).
 */
import { readFileSync } from "node:fs";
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
