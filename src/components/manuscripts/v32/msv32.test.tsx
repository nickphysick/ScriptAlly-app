/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v32 (12 Dec; design-refs/materials-four-tabs-v10) — The book as tiles. Rendered through the real page with
 * the smoke harness; the layout itself (spans, levels, heights, overflow) is measured in tests/e2e/manuscriptV32.measure.ts.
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
import type { Manuscript, Query } from "../../../types";

afterEach(() => { restoreSmokeUser(); });
const MS = (over: Partial<Manuscript> = {}): Manuscript => ({
  id: "m1", userId: "smoke-user", title: "Murphy’s Day Out", genre: "Literary mystery", subGenres: ["Book club", "Crime"], ageCategory: "Adult",
  wordCount: 84000, status: ManuscriptStatus.QUERYING, statusChangedDate: "2026-03-10T00:00:00.000Z", createdDate: "2026-01-01T00:00:00.000Z",
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea.", elevatorPitch: "It’s a road trip with an urn.",
  series: "", bookVersions: [],
  ...over,
} as unknown as Manuscript);
const Q = (i: number): Query => ({ id: `q${i}`, userId: "smoke-user", manuscriptId: "m1", agentId: `a${i}`, status: "Queried", dateSent: `2026-03-${String(10 + i).padStart(2, "0")}T00:00:00.000Z` } as unknown as Query);
const render = (ms: Manuscript = MS(), queries: Query[] = []) => {
  setActiveManuscript("m1");
  return renderPageSeededWith(<ManuscriptPage onNavigate={noNavigate} view="book" />, "/manuscripts", { manuscripts: [ms], queries });
};
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const tile = (h: string, probe: string) => {
  const i = h.indexOf(`data-ms32="${probe}"`);
  expect(i, probe).toBeGreaterThan(-1);
  return h.slice(h.lastIndexOf("<", i), h.indexOf("</section>", i) + 10);
};
const src = (rel: string) => readFileSync(join(__dirname, rel), "utf8");

describe("Manuscript v32 — the tiles", () => {
  it("five tiles in order, each a white tile; then the synopses strip; none of v31's band, columns or panel", () => {
    const h = render(MS(), [Q(1), Q(2), Q(3)]);
    const order = [...h.matchAll(/class="ms32-tl ms32-(\w+)[^"]*"[^>]*data-ms32="(\w+)"/g)].map((m) => `${m[1]}:${m[2]}`);
    expect(order).toEqual(["id:identity", "st:status", "log:logline", "p:pitch", "d:details"]);
    expect(h.indexOf('data-ms30="synopses"')).toBeGreaterThan(h.indexOf('data-ms32="details"'));
    for (const gone of ["jacket", "cols", "left", "right"]) expect(h, gone).not.toContain(`data-ms31="${gone}"`);
    const book = src("../v30/MsBook.tsx");
    for (const gone of ["JacketBand", "LoglineSection", "PitchSection", "export const BookDetails", "ms31-"]) expect(book, gone).not.toContain(gone);
    expect(src("../v31/msv31.css")).not.toMatch(/\.ms31-(jb|bcv|cols|bsec|bdl|jbl|ch)\b/);
  });
  it("Identity: the cover (title, rule, author), the title, by the author, the main genre filled and the others outlined", () => {
    const t = tile(render(), "identity");
    expect(t).toMatch(/data-ms32="cover"/);
    expect(text(t)).toMatch(/^Murphy’s Day Out (.+) Murphy’s Day Out by \1 Literary mystery Book club Crime$/);
    expect(t).toMatch(/class="ms32-ch is-m" data-ms32="genre-main">Literary mystery</);
    expect([...t.matchAll(/data-ms32="genre-also">([^<]+)</g)].map((m) => m[1])).toEqual(["Book club", "Crime"]);
  });
  it("Status: the status, the count, queries sent since the first, See them", () => {
    const t = tile(render(MS(), [Q(1), Q(2), Q(3)]), "status");
    expect(text(t)).toBe("Querying 3 queries sent since 11 March 2026 See them");
    expect(t).toContain('data-state="sent"');
  });
  it("Status with no queries: No queries sent yet and Log a query, no count", () => {
    const t = tile(render(MS({ status: ManuscriptStatus.DRAFTING } as Partial<Manuscript>), []), "status");
    expect(text(t)).toBe("Drafting No queries sent yet Log a query");
    expect(t).not.toContain('data-ms32="queries-n"');
  });
  it("Copy and Edit are the tiles' quiet buttons with an icon, on the logline and the pitch; Book details has Edit", () => {
    const h = render();
    for (const p of ["logline", "pitch"]) {
      const t = tile(h, p);
      expect(t, p).toMatch(/<button type="button" class="ms32-b" data-ms30="copy"[^>]*><svg[\s\S]*?<span>Copy<\/span><\/button>/);
      expect(t, p).toMatch(/<button type="button" class="ms32-b" data-ms30="edit"[^>]*><svg[\s\S]*?<span>Edit<\/span><\/button>/);
    }
    expect(tile(h, "details")).toMatch(/class="ms32-b" data-ms30="edit" data-k="basics" aria-label="Edit the book details"/);
  });
  it("the empty states show their links: Add your logline, Add your elevator pitch, Log a query", () => {
    const h = render(MS({ logline: "", elevatorPitch: "" } as Partial<Manuscript>), []);
    expect(tile(h, "logline")).toMatch(/data-ms30="add" data-k="logline"[^>]*>Add your logline</);
    expect(tile(h, "pitch")).toMatch(/data-ms30="add" data-k="elevatorPitch"[^>]*>Add your elevator pitch</);
    expect(tile(h, "status")).toMatch(/data-ms32="queries-link"[^>]*>Log a query</);
    expect(h).not.toContain('data-ms30="copy"');
  });
});

describe("Manuscript v32 — the sheet", () => {
  const css = src("msv32.css");
  it("a 12-column grid with 20px gaps; every tile white, radius 20, 26/28, the ring and the soft shadow", () => {
    expect(css).toMatch(/\.ms32-bn \{ display: grid; grid-template-columns: repeat\(12, minmax\(0, 1fr\)\); gap: 20px;/);
    expect(css).toMatch(/\.ms32-tl \{[^}]*padding: 26px 28px; border-radius: 20px; background: #fff;[^}]*box-shadow: 0 0 0 1px rgba\(28, 19, 15, \.07\), 0 10px 24px -18px rgba\(28, 19, 15, \.35\);/);
  });
  it("spans 8, 4, 12, 8, 4; Identity sand without shadow; details top-aligned; below 1280 every tile full width", () => {
    expect(css).toMatch(/\.ms32-id \{ grid-column: span 8;[^}]*background: #efe6d8; box-shadow: none; \}/);
    expect(css).toMatch(/\.ms32-st \{ grid-column: span 4;/);
    expect(css).toMatch(/\.ms32-log \{ grid-column: 1 \/ -1;/);
    expect(css).toMatch(/\.ms32-p \{ grid-column: span 8; \}/);
    expect(css).toMatch(/\.ms32-d \{ grid-column: span 4; align-self: start; \}/);
    expect(css).toMatch(/@media \(min-width: 768px\) and \(max-width: 1279\.98px\) \{\s*\.ms30-book \.ms32-id, \.ms30-book \.ms32-st, \.ms30-book \.ms32-p, \.ms30-book \.ms32-d \{ grid-column: 1 \/ -1; \}\s*\}/);
  });
  it("the faces: title 40 typewriter, by 19 italic, count 56 typewriter, the quiet buttons 32 high, 0 10, radius 8, serif 600 14 #5b4f47, 6% on hover", () => {
    expect(css).toMatch(/\.ms32-t\.ms32-t \{[^}]*font: 400 40px\/1\.1 var\(--sp-type\) !important/);
    expect(css).toMatch(/\.ms32-by\.ms32-by \{[^}]*font: italic 400 19px/);
    expect(css).toMatch(/\.ms32-st b \{[^}]*font: 400 56px\/1 var\(--sp-type\) !important/);
    expect(css).toMatch(/\.ms32-b\.ms32-b \{[^}]*height: 32px; margin: 0; padding: 0 10px; border: 0; border-radius: 8px; background: none;[^}]*color: #5b4f47; font: 600 14px\/1 var\(--sp-serif\) !important/);
    expect(css).toMatch(/\.ms32-b:hover \{ background: rgba\(28, 19, 15, \.06\); color: var\(--sp-ink\); \}/);
    expect(css).toMatch(/\.ms32-b:focus-visible \{ outline: 2px solid/);
  });
});
