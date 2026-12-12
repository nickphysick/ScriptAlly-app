/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v31 (12 Dec; design-refs/materials-four-tabs-v5) — what of The book's v31 locks still stands: the sheets
 * load, and (Materials margins v1) the footer and margins. Its band, columns and narrow rule (B4–B6) were replaced by
 * Manuscript v32's tiles, locked in v32/msv32.test.tsx.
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

// B4–B6 (the jacket band, the two columns, the narrow rule) were replaced by Manuscript v32's tiles: v32/msv32.test.tsx.

// ── the sheets are imported by the parts that use them ──
describe("Manuscript v31 — the sheets load", () => {
  it("MsBook imports msv30.css (The book's Copy, links and strip) and MsTabs imports msv31.css; ManuscriptPage imports both parts", () => {
    expect(src("../v30/MsBook.tsx")).toMatch(/^import "\.\/msv30\.css";$/m);
    expect(src("../v30/MsBook.tsx")).toMatch(/^import "\.\.\/v32\/msv32\.css";$/m);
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
