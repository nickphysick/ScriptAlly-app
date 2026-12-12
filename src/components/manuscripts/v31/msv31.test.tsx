/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v31 (12 Dec; design-refs/materials-four-tabs-v5) — The book's locks: the jacket band (B4), the two columns
 * (B5) and the narrow layout (B6). Rendered through the real page with the smoke harness; the layout itself is measured
 * in tests/e2e/materialsFixesV2.measure.ts.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderPageSeededWith, noNavigate, setActiveManuscript, restoreSmokeUser } from "../../../test/pageSmoke";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { ManuscriptPage } from "../v12/ManuscriptPage";
import { ManuscriptStatus } from "../../../types";
import type { Manuscript } from "../../../types";

afterEach(() => { restoreSmokeUser(); });
const MS = (over: Partial<Manuscript> = {}): Manuscript => ({
  id: "m1", userId: "smoke-user", title: "Murphy’s Day Out", genre: "Literary mystery", subGenres: ["Book club", "Crime"], ageCategory: "Adult",
  wordCount: 84000, status: ManuscriptStatus.QUERYING, statusChangedDate: "2026-03-10T00:00:00.000Z", createdDate: "2026-01-01T00:00:00.000Z",
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea.", elevatorPitch: "It’s a road trip with an urn.",
  series: "", bookVersions: [],
  ...over,
} as unknown as Manuscript);
const render = (ms: Manuscript = MS()) => {
  setActiveManuscript("m1");
  return renderPageSeededWith(<ManuscriptPage onNavigate={noNavigate} view="book" />, "/manuscripts", { manuscripts: [ms] });
};
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const part = (h: string, probe: string) => {
  const i = h.indexOf(`data-ms31="${probe}"`);
  expect(i, probe).toBeGreaterThan(-1);
  return h.slice(h.lastIndexOf("<", i), h.indexOf("</section>", i) + 10);
};
const src = (rel: string) => readFileSync(join(__dirname, rel), "utf8");

// ── B4 ── the jacket band
describe("Manuscript v31 — the jacket band (B4)", () => {
  it("first in The book: the navy cover (title, rule, author), the title, by the author, the main genre filled and the others outlined", () => {
    const h = render();
    const book = h.slice(h.indexOf('data-ms30="book"'));
    expect(book.indexOf('data-ms31="jacket"')).toBeLessThan(book.indexOf('data-ms31="logline"'));
    const jb = part(h, "jacket");
    expect(jb).toMatch(/data-ms31="cover"><span class="ms31-bcv-t">Murphy’s Day Out<\/span><span class="ms31-bcv-r"><\/span><span class="ms31-bcv-a">Nick Physick<\/span>/);
    expect(jb).toContain('data-ms31="jacket-title">Murphy’s Day Out<');
    expect(jb).toContain('data-ms31="jacket-by">by Nick Physick<');
    expect([...jb.matchAll(/class="ms31-ch( is-m)?" data-ms31="genre-(main|also)">([^<]+)</g)].map((m) => `${m[2]}:${m[3]}`))
      .toEqual(["main:Literary mystery", "also:Book club", "also:Crime"]);
  });
  it("holds nothing else: no word count, age, series, dates or counts", () => {
    const t = text(part(render(MS({ series: "The Ferry Books" })), "jacket"));
    expect(t).toBe("Murphy’s Day Out Nick Physick Murphy’s Day Out by Nick Physick Literary mystery Book club Crime");
    for (const w of ["84,000", "Adult", "Ferry", "2026", "Querying", "since"]) expect(t, w).not.toContain(w);
  });
  it("no genre at all: no chips", () => {
    expect(part(render(MS({ genre: "", subGenres: [] })), "jacket")).not.toContain('data-ms31="genres"');
  });
});

// ── B5 ── the two columns
describe("Manuscript v31 — the two columns (B5)", () => {
  it("left: the Logline then the Elevator pitch; right: the Book details panel; then the synopses strip full width", () => {
    const h = render();
    const cols = h.slice(h.indexOf('data-ms31="cols"'), h.indexOf('data-ms30="synopses"'));
    expect(cols.indexOf('data-ms31="left"')).toBeLessThan(cols.indexOf('data-ms31="logline"'));
    expect(cols.indexOf('data-ms31="logline"')).toBeLessThan(cols.indexOf('data-ms31="pitch"'));
    expect(cols.indexOf('data-ms31="pitch"')).toBeLessThan(cols.indexOf('data-ms31="right"'));
    expect(cols.indexOf('data-ms31="right"')).toBeLessThan(cols.indexOf('data-ms31="details"'));
    expect(h.indexOf('data-ms30="synopses"')).toBeGreaterThan(h.indexOf('data-ms31="details"'));
  });
  it("v30's logline row and its Elevator pitch and Details cards are gone from the code", () => {
    const book = src("../v30/MsBook.tsx");
    for (const gone of ["export const LoglineRow", "export const PitchCard", "export const DetailsCard", "ms30-logp", "ms30-dg2", "ms30-bh"]) expect(book, gone).not.toContain(gone);
    expect(src("../v30/msv30.css")).not.toMatch(/ms30-(logp|pd|card|bh|ep-t|dg2)\b/);
  });
});

// ── B6 ── the narrow layout
describe("Manuscript v31 — below 1280px (B6; Materials margins v1 moved it from 1100)", () => {
  it("the columns become one (the panel under the pitch, full width); the band's grid has no narrow rule", () => {
    const css = src("msv31.css");
    expect(css).toMatch(/@media \(min-width: 768px\) and \(max-width: 1279\.98px\) \{\s*\.ms30-book \.ms31-cols \{ grid-template-columns: minmax\(0, 1fr\); gap: 0; \}\s*\}/);
    expect(css).toMatch(/\.ms31-cols \{ display: grid; grid-template-columns: minmax\(0, 7fr\) minmax\(300px, 4fr\);/);
    expect(css).not.toContain("max-width: 1100px");
    const narrow = css.slice(css.indexOf("max-width: 1279.98px"));
    expect(narrow).not.toContain(".ms31-jb");
  });
});

// ── the sheets are imported by the parts that use them ──
describe("Manuscript v31 — the sheets load", () => {
  it("MsBook imports msv30.css (The book's Copy, links and strip) and MsTabs imports msv31.css; ManuscriptPage imports both parts", () => {
    expect(src("../v30/MsBook.tsx")).toMatch(/^import "\.\/msv30\.css";$/m);
    expect(src("MsTabs.tsx")).toMatch(/^import "\.\/msv31\.css";$/m);
    const page = src("../v12/ManuscriptPage.tsx");
    expect(page).toMatch(/from "\.\.\/v30\/MsBook"/);
    expect(page).toMatch(/from "\.\.\/v31\/MsTabs"/);
  });
});

// ── Materials margins v1 ── Packages' margins on the column; one slim footer on each tab
describe("Materials margins v1 — The book's footer and margins", () => {
  it("The book ends with the slim footer, once, and no AppFooter; the column carries Packages' margin class", () => {
    const h = render();
    expect(h.match(/data-probe="slim-footer"/g) ?? []).toHaveLength(1);
    expect(h).not.toContain('data-probe="app-footer"');
    expect(h.indexOf('data-probe="slim-footer"')).toBeGreaterThan(h.indexOf('data-ms30="synopses"'));
    expect(h.match(/<div class="([^"]*)"[^>]*data-ms30="page"/)![1].split(" ")).toContain("pk65-margins");
  });
  it("Versions draws its own (VersionsV2Page) and The book's sits in the book branch only, so each tab shows one", () => {
    const page = src("../v12/ManuscriptPage.tsx");
    expect(page.match(/<SlimFooter /g) ?? []).toHaveLength(1);
    expect(page.indexOf("<SlimFooter ")).toBeLessThan(page.indexOf("<VersionsV2Page embedded"));
    expect(page.indexOf("<SlimFooter ")).toBeGreaterThan(page.indexOf("<SynopsesStrip "));
  });
});
