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
import { MS_VIEW_PATH } from "./MsSwitch";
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
const segment = (html: string, v: string) => {
  const m = html.match(new RegExp(`<button[^>]*data-ms30="seg"[^>]*data-v="${v}"[^>]*>[\\s\\S]*?</button>`));
  expect(m, `the ${v} segment`).toBeTruthy();
  return m![0];
};
/** the navy header and the switch, up to the end of the switch */
const top = (html: string) => html.slice(html.indexOf('data-ms30="top"'), html.indexOf("</div>", html.indexOf('data-ms30="switch"')));

describe("MS30-P1 one page, two views", () => {
  it("P1a The book: the switch under the header, The book pressed, Versions with the live count (2 of 3: one is archived)", () => {
    const h = render("book");
    expect(h.indexOf('data-wsnh="header"')).toBeLessThan(h.indexOf('data-ms30="switch"'));
    expect(segment(h, "book")).toContain('aria-pressed="true"');
    expect(segment(h, "versions")).toContain('aria-pressed="false"');
    expect(text(segment(h, "versions"))).toBe("Versions 2");
    expect(text(segment(h, "book"))).toBe("The book");
    expect(h).toContain('data-ms30="page"');
    expect(h).not.toContain('data-vv2="page"');
  });
  it("P1b Versions: the same header and switch, Versions pressed, then the Versions view — never inside the book's cascade", () => {
    const h = render("versions");
    expect(segment(h, "versions")).toContain('aria-pressed="true"');
    expect(h).toContain('data-vv2="page"');
    expect(h).not.toContain('data-ms29="desk"');
    /* the column carries none of the book's resets on this view; the top part carries them itself */
    const col = h.match(/<div class="([^"]*)"[^>]*data-ms30="page"/)![1];
    expect(col.split(" ")).toEqual(["ms30-col"]);
    /* the embedded view has no Materials margins and no grid of its own */
    const root = h.match(/<div[^>]*class="([^"]*)"[^>]*data-vv2="page"/)![1];
    expect(root).not.toMatch(/mat-margins/);
    expect(h.match(/class="wpg-scroll/g), "one scroller: the Manuscript page's").toHaveLength(1);
  });
  it("P1c the header and switch are the same markup on both views but for which segment is pressed (nothing above moves)", () => {
    const b = top(render("book")), v = top(render("versions"));
    const norm = (s: string) => s.replace(/aria-pressed="(true|false)"/g, "aria-pressed");
    expect(b.length).toBeGreaterThan(200);
    expect(norm(v)).toBe(norm(b));
  });
  it("P1d Edit details is the header's on both views, and the page's one drawer serves both (no second drawer for Versions)", () => {
    for (const view of ["book", "versions"] as const) {
      const h = render(view);
      expect(h, view).toMatch(/data-ms29="edit-details"[^>]*>[\s\S]*?Edit details/);
    }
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
    expect(render("book")).not.toContain('data-ms30="pro"');
    useFreeWriterDb();
    const b = render("book");
    expect(segment(b, "versions")).toContain('data-ms30="pro"');
    expect(segment(b, "versions")).toContain('data-locked="true"');
    expect(segment(b, "book")).not.toContain('data-ms30="pro"');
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
  it("P2a no drawing slot on either view (nor the empty state); the no-drawing class is on the header; the vitals stay right", () => {
    for (const view of ["book", "versions"] as const) {
      const h = render(view);
      const hd = h.slice(h.indexOf("<header"), h.indexOf("</header>"));
      expect(hd, view).not.toContain("qc1531-art");
      expect(hd, view).not.toContain('data-art=');
      expect(hd, view).toMatch(/class="qc1531-hd wsnh-hd wsnh-hd--wrap wsnh-hd--noart"/);
      expect(hd.indexOf('data-ms29="vitals"'), view).toBeGreaterThan(hd.indexOf('data-ms29="edit-details"'));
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
