/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Manuscript v30 — the unit locks for the one Manuscript page with two views (design-refs/materials-four-tabs-v1,
 * BRIEF-1). Markup and source only (node, no DOM): clicking, the drawer opening from the Versions view and the header's
 * pixel position on both views are tests/e2e/manuscriptV30.measure.ts.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderPageSeededWith, noNavigate, setActiveManuscript, useFreeWriterDb, restoreSmokeUser } from "../../../test/pageSmoke";

vi.mock("../../../lib/db", async () => (await import("../../../test/pageSmoke")).dbMock());
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { ManuscriptPage } from "../v12/ManuscriptPage";
import { MS_VIEW_PATH } from "../v31/MsTabs";
import { ManuscriptStatus } from "../../../types";
import type { Manuscript } from "../../../types";

afterEach(() => { setActiveManuscript(null); restoreSmokeUser(); });
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const src = (p: string) => readFileSync(join(__dirname, p), "utf8");

const V = (id: string, num: number, archived = false) => ({ id, name: `V${num}`, kind: "revision", createdDate: "2026-02-01", num, ...(archived ? { archived: true, archivedDate: "2026-03-01" } : {}) });
const MS = (): Manuscript => ({
  id: "m1", userId: "smoke-user", title: "Murphy’s Day Out", genre: "Literary mystery", subGenres: [], ageCategory: "Adult",
  wordCount: 84000, status: ManuscriptStatus.QUERYING, statusChangedDate: "2026-03-10T00:00:00.000Z", createdDate: "2026-01-01T00:00:00.000Z",
  logline: "A line.", bookVersions: [V("v1", 1), V("v2", 2), V("v3", 3, true)],
} as unknown as Manuscript);
const render = (view: "book" | "versions", ms: Manuscript = MS()) => {
  setActiveManuscript("m1");
  return renderPageSeededWith(<ManuscriptPage onNavigate={noNavigate} view={view} />, MS_VIEW_PATH[view], { manuscripts: [ms] });
};
/* v31: the segments are tabs now (v31/MsTabs) */
const segment = (html: string, v: string) => {
  const m = html.match(new RegExp(`<button[^>]*data-ms31="tab"[^>]*data-v="${v}"[^>]*>[\\s\\S]*?</button>`));
  expect(m, `the ${v} tab`).toBeTruthy();
  return m![0];
};
/** the navy header and the switch, up to the end of the switch */

describe("MS30-P1 one page, two views", () => {
  it("P1a (v31) The book: the tab bar under the header, The book selected, Versions with the live count (2 of 3: one is archived)", () => {
    const h = render("book");
    expect(h.indexOf('data-ms31="header"')).toBeLessThan(h.indexOf('data-ms31="tabs"'));
    expect(h).toMatch(/class="ms31-tabs" role="tablist" aria-label="Part of the page" data-ms31="tabs"/);
    expect(segment(h, "book")).toContain('aria-selected="true"');
    expect(segment(h, "book")).toContain('tabindex="0"');
    expect(segment(h, "versions")).toContain('aria-selected="false"');
    expect(segment(h, "versions")).toContain('tabindex="-1"');
    expect(h).toMatch(/role="tabpanel" id="ms31-panel" aria-labelledby="ms31-tab-book"/);
    expect(text(segment(h, "versions"))).toBe("Versions 2");
    expect(text(segment(h, "book"))).toBe("The book");
    expect(h).toContain('data-ms30="page"');
    expect(h).not.toContain('data-vv2="page"');
  });
  it("P1b (v31) Versions: the same header and tab bar, Versions selected, then the Versions view — never inside the book's cascade", () => {
    const h = render("versions");
    expect(segment(h, "versions")).toContain('aria-selected="true"');
    expect(h).toMatch(/role="tabpanel" id="ms31-panel" aria-labelledby="ms31-tab-versions"/);
    expect(h).toContain('data-vv2="page"');
    expect(h).not.toContain('data-ms29="desk"');
    /* the column carries none of the book's resets on this view (only Packages' margins, Materials margins v1); the top
       part carries them itself */
    const col = h.match(/<div class="([^"]*)"[^>]*data-ms30="page"/)![1];
    expect(col.split(" ")).toEqual(["ms30-col", "pk65-margins"]);
    /* the embedded view has no Materials margins and no grid of its own */
    const root = h.match(/<div[^>]*class="([^"]*)"[^>]*data-vv2="page"/)![1];
    expect(root).not.toMatch(/mat-margins/);
    expect(h.match(/class="wpg-scroll/g), "one scroller: the Manuscript page's").toHaveLength(1);
  });
  it("P1c (v31) the plain header is the same markup on both views but for its one button, which follows the view", () => {
    const hd = (h: string) => h.slice(h.indexOf('data-ms31="header"'), h.indexOf("</header>", h.indexOf('data-ms31="header"')));
    const b = hd(render("book")), v = hd(render("versions"));
    expect(b.length).toBeGreaterThan(100);
    const norm = (s: string) => s.replace(/<button[\s\S]*?<\/button>/, "<button/>");
    expect(norm(v)).toBe(norm(b));
    expect(text(b)).toContain("Manuscript");
  });
  it("P1d (v31) Edit details is the header's button on The book, + New version on Versions; the page's one drawer serves both", () => {
    expect(render("book")).toMatch(/data-ms31="header-button" data-ms29="edit-details"[^>]*>Edit details</);
    expect(render("versions")).toMatch(/data-ms31="header-button" data-mph="new"[^>]*>\+ New version</);
    const page = src("../v12/ManuscriptPage.tsx");
    expect(page.match(/<MsEditDrawer /g)).toHaveLength(1);
    /* the drawer is rendered after the view, outside the `book ? … : …` choice */
    const choice = page.indexOf("{book ? (");
    const drawer = page.indexOf("<MsEditDrawer ");
    expect(choice).toBeGreaterThan(-1);
    expect(drawer).toBeGreaterThan(page.indexOf("<VersionsV2Page embedded"));
  });
});

describe("MS30-P1 the Versions gate is the segment's", () => {
  it("P1e a founding writer: no PRO tag; a Free writer: PRO on the Versions segment only, and the Versions view is its lock card", () => {
    expect(render("book")).not.toContain('data-ms31="pro"');
    useFreeWriterDb();
    const b = render("book");
    expect(segment(b, "versions")).toContain('data-ms31="pro"');
    expect(segment(b, "versions")).toContain('data-locked="true"');
    expect(segment(b, "book")).not.toContain('data-ms31="pro"');
    const v = render("versions");
    expect(v).toContain('data-vv2="lock"');
    expect(v).toContain('data-tier="free"');
  });
});

describe("MS30-P1 the route", () => {
  it("P1f App renders ONE ManuscriptRoute for both addresses (the view is a prop), and no Versions page of its own", () => {
    const app = src("../../../App.tsx");
    expect(app).not.toMatch(/<VersionsV2Page /);
    expect(app).not.toMatch(/import \{ VersionsV2Page \}/);
    expect(app.match(/<ManuscriptRoute\b/g)).toHaveLength(1);
    expect(app).toMatch(/view=\{manuscriptsVersions \? "versions" : "book"\}/);
  });
});

describe("MS30-P2 the header, with no drawing", () => {
  it("P2a (v31) no navy header on either view — the plain header — and the empty state keeps its navy one with no drawing", () => {
    for (const view of ["book", "versions"] as const) {
      const h = render(view);
      expect(h, view).not.toContain('data-wsnh="header"');
      expect(h, view).not.toContain("qc1531-art");
      expect(h, view).toContain('class="pph" data-pph="header" data-ms31="header"');
    }
    setActiveManuscript(null);
    const empty = renderPageSeededWith(<ManuscriptPage onNavigate={noNavigate} />, "/manuscripts", { manuscripts: [] });
    expect(empty).toContain("wsnh-hd--noart");
    expect(empty).not.toContain("qc1531-art");
  });
  it("P2b the shared header keeps its drawing for every page that names one; the no-drawing grid is 48 in, two columns", () => {
    const sheet = readFileSync(join(__dirname, "../../shell/wsnh.css"), "utf8");
    expect(sheet).toMatch(/\.qc151\.qc153\.wsnh > \.qc1531-hd\.wsnh-hd\.wsnh-hd--noart \{ grid-template-columns: minmax\(0, 1fr\) auto; padding-left: 48px; \}/);
    const open = readFileSync(join(__dirname, "../../shell/OpenHeader.tsx"), "utf8");
    expect(open).toMatch(/\{art === null \? null : <div className=\{`qc1531-art/);
    /* only the Manuscript page opts out: every other caller still passes a slot name */
    const callers = readFileSync(join(__dirname, "../v27/Msv27Parts.tsx"), "utf8").match(/art=\{null\}/g);
    expect(callers).toHaveLength(3);
  });
});

/* ══ Phase 3 · The book ══════════════════════════════════════════════════════════════════════════════════════════ */

const SYN_STORED = "The stored pitch synopsis, which this page no longer draws.";
const PITCH_TEXT = "It’s a road trip with an urn. Murphy steals his father’s ashes on the morning of the funeral to scatter them where the old man actually wanted, and has one day, one ferry and one very determined sister between him and Holyhead. It’s funny until it isn’t, and it’s really about who gets to decide how someone is remembered.";
const BOOKMS = (over: Partial<Manuscript> = {}): Manuscript => ({
  ...MS(), subGenres: ["Book club", "Crime"],
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea before his sister finds out he took them.",
  elevatorPitch: PITCH_TEXT, synopsis: SYN_STORED, ...over,
} as Manuscript);
const Qs = (n: number) => Array.from({ length: n }, (_, i) => ({
  id: `q${i}`, userId: "smoke-user", manuscriptId: "m1", agentId: "a1", packageId: "", status: "Queried",
  dateSent: i === 0 ? "2026-03-10T09:00:00.000Z" : "2026-04-01T00:00:00.000Z", personalisationNotes: "", materialsWanted: [],
}));
const SYNDOC = (id: string, manuscriptId: string, componentType = "Synopsis", status?: string) => ({ id, userId: "smoke-user", manuscriptId, componentType, versionName: id, contentType: "text", createdDate: "2026-02-01", ...(status ? { status } : {}) });
const renderBook = (ms: Manuscript, more: Record<string, unknown> = {}) => {
  setActiveManuscript("m1");
  return renderPageSeededWith(<ManuscriptPage onNavigate={noNavigate} view="book" />, "/manuscripts", { manuscripts: [ms], ...more });
};
const probe = (html: string, p: string) => {
  const i = html.indexOf(`data-ms30="${p}"`);
  expect(i, `${p} is on the page`).toBeGreaterThan(-1);
  return html.slice(html.lastIndexOf("<", i));
};

const probe31 = (html: string, p: string) => {
  const i = html.indexOf(`data-ms31="${p}"`);
  expect(i, `${p} is on the page`).toBeGreaterThan(-1);
  return html.slice(html.lastIndexOf("<", i));
};

describe("MS30-P3 The book", () => {
  const html = renderBook(BOOKMS(), { queries: Qs(14), versions: [SYNDOC("s1", "m1"), SYNDOC("s2", "m1"), SYNDOC("s3", "other"), SYNDOC("l1", "m1", "Query Letter"), SYNDOC("s4", "m1", "Synopsis", "Retired")] });
  it("P3a (v31) in order under the tab bar: the jacket band, the two columns (logline, pitch | details), the synopses strip", () => {
    const order = [...html.matchAll(/data-ms3[01]="(tabs|book|jacket|cols|logline|pitch|details|synopses)"/g)].map((m) => m[1]);
    expect(order).toEqual(["tabs", "book", "jacket", "cols", "logline", "pitch", "details", "synopses"]);
  });
  it("P3b (v31) the Logline section: its heading row (Logline, Copy, Edit), the drawing left of the line in one pair of curly quotes", () => {
    const l = probe31(html, "logline");
    const sec = l.slice(0, l.indexOf("</section>"));
    expect(text(sec.slice(0, sec.indexOf('<div class="ms31-jbl"')))).toBe("Logline Copy Edit");
    expect(sec).toContain('src="/images/letters/query-letters-header.webp"');
    expect(sec.indexOf('data-ms31="logline-art"')).toBeLessThan(sec.indexOf('data-ms31="logline-text"'));
    expect(sec).toMatch(/<p class="ms31-q" data-ms31="logline-text">“Murphy has [^<]*<span class="ms31-qend">them\.”<\/span><\/p>/);
    expect(sec).toContain('aria-label="Copy the logline"');
    expect(sec).toContain('aria-label="Edit the logline"');
  });
  it("P3c (v31) the Elevator pitch section: its heading row, the text, and its words-and-seconds line", () => {
    const c = probe31(html, "pitch");
    const sec = c.slice(0, c.indexOf("</section>"));
    expect(text(sec.slice(0, sec.indexOf('<p class="ms31-p"')))).toBe("Elevator pitch Copy Edit");
    expect(sec).toContain('aria-label="Copy the elevator pitch"');
    expect(text(probe31(sec, "pitch-foot").slice(0, 200))).toMatch(/^59 words · about 25 seconds read aloud/);
  });
  it("P3d (v31) Book details: its heading row with Edit, then six rows — label then value, Queries sent with See them", () => {
    const d = probe31(html, "details");
    const sec = d.slice(0, d.indexOf("</section>"));
    expect(text(sec.slice(0, sec.indexOf("<dl")))).toBe("Book details Edit");
    const rows = [...sec.matchAll(/data-ms31="row" data-k="(\w+)">([\s\S]*?)<\/dd><\/div>/g)].map((m) => [m[1], text(m[2]).replace(/&#x27;/g, "'")]);
    expect(rows).toEqual([
      ["status", "Where it stands Querying since 10 March 2026"],
      ["genre", "Genre Literary mystery also fits Book club, Crime"],
      ["age", "Age category Adult"],
      ["words", "Word count 84,000"],
      ["series", "Series Standalone"],
      ["queries", "Queries sent 14 See them"],
    ]);
    expect(sec).toContain('aria-label="Edit the book details"');
    /* v30's banded cards and logline row are gone */
    for (const p of ["cards", "band", "cell", "logline-art"]) expect(html, p).not.toContain(`data-ms30="${p}"`);
  });
  it("P3e the synopses strip counts this book's live synopses only (not a retired one, not another book's, not a letter)", () => {
    expect(text(probe(html, "synopses").slice(0, 1200))).toMatch(/^Your synopses are kept with your materials\. You have 2 saved\. Open synopses/);
  });
  it("P3f the stored pitch synopsis is not drawn; v29's Synopsis row and Your manuscripts are gone, and their frames deleted", () => {
    expect(html).not.toContain(SYN_STORED);
    for (const p of ["desk", "pitch", "details", "shelf", "pt", "active", "next"]) expect(html, p).not.toContain(`data-ms29="${p}"`);
    expect(text(html)).not.toMatch(/Your manuscripts|Add a manuscript|Coming soon/);
    const parts = src("../v29/Msv29Parts.tsx");
    for (const gone of ["PitchFrame", "DetailsFrame", "ShelfFrame"]) expect(parts, gone).not.toContain(gone);
    expect(src("../v29/msv29.css")).not.toMatch(/ms29-(desk|frame|pt|dt|bk|nx)\b/);
  });
});

describe("MS30-P3 The book, nothing written yet", () => {
  const html = renderBook(BOOKMS({ logline: "", elevatorPitch: "", wordCount: 0, status: ManuscriptStatus.DRAFTING } as Partial<Manuscript>), { queries: [] });
  it("P3g (v31) no logline: Add your logline in its place and no Copy; no pitch: Add your elevator pitch", () => {
    const l = probe31(html, "logline");
    expect(l.slice(0, l.indexOf("</section>"))).toMatch(/data-ms30="add" data-k="logline"[^>]*>Add your logline</);
    expect(html).not.toContain('data-ms30="copy"');
    expect(html).toMatch(/data-ms30="add" data-k="elevatorPitch"[^>]*>Add your elevator pitch</);
    expect(html).not.toContain('data-ms31="pitch-foot"');
  });
  it("P3h (v31) unset values read Not set; no queries: 0 and Log a query; no synopses: You have 0 saved.", () => {
    const d = probe31(html, "details");
    expect(text(d.slice(0, d.indexOf("</section>")))).toMatch(/Word count Not set .*Queries sent 0 Log a query/);
    expect(text(probe(html, "synopses").slice(0, 1200))).toMatch(/You have 0 saved\./);
  });
});

describe("MS30-P3 the sheet", () => {
  const css = src("../v31/msv31.css");
  it("P3i (v31) the ref's sizes: logline 28px italic serif, drawing 150, columns 7:4 with 48 between, pitch 19/1.65, label 120", () => {
    expect(css).toMatch(/p\.ms31-q \{[^}]*font: italic 400 28px\/1\.35 var\(--sp-serif\) !important/);
    expect(css).toMatch(/\.ms31-jbl-i \{ flex: none; width: 150px;/);
    expect(css).toMatch(/\.ms31-cols \{ display: grid; grid-template-columns: minmax\(0, 7fr\) minmax\(300px, 4fr\); gap: 48px; align-items: start;/);
    expect(css).toMatch(/p\.ms31-p \{[^}]*font: 400 19px\/1\.65/);
    expect(css).toMatch(/\.ms31-bdl > div \{ display: grid; grid-template-columns: 120px minmax\(0, 1fr\);/);
    expect(src("msv30.css")).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.ms30-book \.is-flash \{ animation: none !important; \}/);
  });
});
