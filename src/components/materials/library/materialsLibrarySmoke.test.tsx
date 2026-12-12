/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smoke — `/materials/library` (Materials shelves v1; tabs since Materials tabs v1). The populated page (letters, comps,
 * synopses and supplementary materials on one book) and day one (nothing yet), on each tab. Words and structure only;
 * the tabs' counts arrive by effect, so they are the measure's (tests/e2e/materialsTabs.measure.ts), as is appearance.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ComponentType, QueryStatus, UserPlan } from "../../../types";

const state: { data: Record<string, unknown> } = { data: {} };
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => new Proxy(state.data, { get: (t, k) => (typeof k === "symbol" ? undefined : k in t ? t[k as string] : async () => undefined) }),
  DbProvider: ({ children }: { children?: React.ReactNode }) => children,
}));
vi.mock("../../../lib/firebase", async () => (await import("../../../test/pageSmoke")).firebaseMock());
vi.mock("../../toast/ToastProvider", async () => (await import("../../../test/pageSmoke")).toastMock());

import { MaterialsLibraryPage } from "./MaterialsLibraryPage";
import { WORKSPACE_PATHS } from "../../../marketing/routeTiers";
import { WORKSPACE_SHELL_PATHS } from "../../../lib/shellForRoute";

const MS = (extra: Record<string, unknown> = {}) => ({
  id: "m1", userId: "u1", title: "Harbour of Glass", genre: "Thriller", ageCategory: "Adult", wordCount: 80000, logline: "",
  status: "Querying", statusChangedDate: "2026-01-05", ...extra,
});
const V = (id: string, type: ComponentType, name: string, created: string, extra: Record<string, unknown> = {}) => ({
  id, manuscriptId: "m1", userId: "u1", componentType: type, versionName: name, fileAttached: false,
  createdDate: created, contentType: "text", contentDraft: "", ...extra,
});
const Q = (id: string, status: QueryStatus, extra: Record<string, unknown> = {}) => ({
  id, userId: "u1", manuscriptId: "m1", agentId: "a1", packageId: "", status, dateSent: "2026-09-10T00:00:00.000Z",
  personalisationNotes: "", sendMethod: "Email", materialsWanted: [], ...extra,
});
const base = () => ({
  currentUser: { id: "u1", name: "Isla Morven", email: "x@example.com", plan: UserPlan.PRO, onboardingComplete: true },
  authReady: true, collectionsReady: true, communityAgents: [], journalEntries: [], notes: [], dismissedTasks: [], taskFlags: [],
  tasks: [], userTasks: [], packages: [], activities: [],
  agents: [{ id: "a1", userId: "u1", name: "Ada Reader", agency: "Reader & Co", genres: [] }],
});
const populated = () => ({
  ...base(),
  manuscripts: [MS({
    comps: [{ id: "c1", title: "The Salt Path", author: "Raynor Winn", year: 2018, media: "book" }, { id: "c2", title: "Normal People", author: "Sally Rooney", year: 2018, media: "book" }],
    extras: [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Short bio", kind: "Author bio", text: "Isla lives by the sea." }],
  })],
  versions: [
    V("l1", ComponentType.QUERY_LETTER, "Hook-first", "2026-03-01", { compIds: ["c1"] }),
    V("l2", ComponentType.QUERY_LETTER, "Character-led", "2026-03-02"),
    V("l0", ComponentType.QUERY_LETTER, "Old letter", "2026-01-02", { status: "Retired" }),
    V("s1", ComponentType.SYNOPSIS, "One-page synopsis", "2026-04-01T10:00:00.000Z", { contentDraft: "Murphy walks out.", wordCount: 3 }),
    V("s0", ComponentType.SYNOPSIS, "Old synopsis", "2026-01-01T10:00:00.000Z", { status: "Retired", contentDraft: "Gone." }),
  ],
  queries: [Q("q1", QueryStatus.FULL_REQUESTED, { sentHow: "individual", sentVersions: ["l1", "s1"] })],
});
const render = (at = "/materials/library") => renderToStaticMarkup(<MemoryRouter initialEntries={[at]}><MaterialsLibraryPage active /></MemoryRouter>);
const KEYS = ["letters", "comps", "synopses", "supplementary"] as const;
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const tabs = (h: string) => [...h.matchAll(/role="tab" id="msh-tab-([a-z]+)" aria-controls="shelf-\1" aria-selected="(true|false)" tabindex="(-?\d)"/g)].map((m) => [m[1], m[2], m[3]]);
const panels = (h: string) => [...h.matchAll(/<section class="msh-shelf" id="shelf-([a-z]+)" role="tabpanel" aria-labelledby="msh-tab-\1"( hidden="")? data-msh="shelf" data-k="\1" data-sel="([01])">/g)].map((m) => [m[1], !!m[2], m[3]]);
const cardsOf = (h: string) => [...h.matchAll(/data-msh="card" data-k="([a-z]+)" data-id="([^"]+)"/g)].map((m) => `${m[1]}:${m[2]}`);
const ghosts = (h: string) => [...h.matchAll(/class="msh-ghost" data-msh="add" data-k="([a-z]+)"/g)].map((m) => m[1]);

describe("/materials/library renders", () => {
  it("populated: the plain header, then a tablist of the four types in order, Query letters selected with no hash", () => {
    state.data = populated();
    const h = render(), t = text(h);
    expect(h.match(/<h1\b/g)).toHaveLength(1);
    expect(t).toContain("Materials");
    expect(t).toContain("Your query letters, comparable titles, synopses and supplementary materials, kept by type");
    expect(h).toContain('data-msh="add-material"');
    expect(t).toContain("+ Add material");
    expect(h).toMatch(/class="msh-tabs" role="tablist" aria-label="Material type" data-msh="tabs"/);
    /* the tab bar sits after the header and before the first panel */
    expect(h.indexOf('data-msh="header"')).toBeLessThan(h.indexOf('data-msh="tabs"'));
    expect(h.indexOf('data-msh="tabs"')).toBeLessThan(h.indexOf('data-msh="shelf"'));
    expect(tabs(h)).toEqual([["letters", "true", "0"], ["comps", "false", "-1"], ["synopses", "false", "-1"], ["supplementary", "false", "-1"]]);
    expect([...h.matchAll(/class="msh-tab-n">([^<]+)</g)].map((m) => m[1])).toEqual(["Query letters", "Comparable titles", "Synopses", "Supplementary materials"]);
    /* each tab carries its type's icon */
    expect([...h.matchAll(/data-msh="tab" data-k="[a-z]+"><svg/g)]).toHaveLength(4);
    expect(panels(h)).toEqual([["letters", false, "1"], ["comps", true, "0"], ["synopses", true, "0"], ["supplementary", true, "0"]]);
  });
  it("no shelf heading, count circle or fold is left", () => {
    state.data = populated();
    const h = render();
    for (const gone of ['data-msh="fold"', 'data-msh="shelf-head"', 'data-msh="count"', "msh-chev", "msh-cnt", "aria-expanded=\"true\" aria-controls=\"msh-body"]) expect(h).not.toContain(gone);
    expect(h).not.toMatch(/<h2\b[^>]*msh-h2/);
  });
  it("only the selected type is on the page: its purpose line, its cards, its ghost card last — for each hash", () => {
    state.data = populated();
    const want: Record<(typeof KEYS)[number], string[]> = {
      letters: ["letters:l2", "letters:l1"], comps: ["comps:c1", "comps:c2"], synopses: ["synopses:s1"], supplementary: ["supplementary:x1", "supplementary:x2"],
    };
    for (const k of KEYS) {
      const h = render(`/materials/library#${k}`);
      expect(tabs(h).filter((x) => x[1] === "true").map((x) => x[0]), k).toEqual([k]);
      expect(panels(h).filter((x) => !x[1]).map((x) => x[0]), k).toEqual([k]);
      expect(cardsOf(h), k).toEqual(want[k]);
      expect(ghosts(h), k).toEqual([k]);
      expect(h.match(/data-msh="what"/g), k).toHaveLength(1);
      /* the ghost card is the last thing in its grid: nothing but closing tags after it */
      const i = h.indexOf(`class="msh-ghost" data-msh="add" data-k="${k}"`);
      expect(h.slice(i, h.indexOf("</div>", h.indexOf("</button>", i)) + 6).match(/data-msh="card"/g), k).toBeNull();
    }
    expect(text(render())).toContain("Every letter you’ve sent out, with the comparable titles each one mentions.");
    expect(text(render("/materials/library#comps"))).toContain("How it works");
  });
  it("populated: the cards keep their own pages' figures; nothing open until a card is chosen", () => {
    state.data = populated();
    const t = KEYS.map((k) => text(render(`/materials/library#${k}`))).join(" ");
    expect(t).toContain("1 query · 1 asked for more");
    expect(t).toContain("Mentions The Salt Path");
    expect(t).toContain("No comparable titles in this one");
    expect(t).toContain("Not sent yet");
    expect(t).toContain("Raynor Winn · 2018");
    expect(t).toMatch(/Shares \d+ of \d+ with your manuscript · in 1 letter/);
    expect(t).toContain("not in a letter yet");
    expect(t).toContain("3 words");
    expect(t).toContain("Goes out in 0 packages · sent with 1 query");
    expect(t).toContain("Author bio · 0 words");
    expect(t).toContain("Author bio · 5 words");
    expect(t).toContain("Not in a package yet · not sent yet");
    for (const k of KEYS) {
      const h = render(`/materials/library#${k}`);
      expect(h).not.toContain('aria-pressed="true"');
      expect(h).not.toContain('data-msh="open"');
    }
  });
  it("day one: each type shows its purpose line and the ghost card alone", () => {
    state.data = { ...base(), manuscripts: [MS()], versions: [], queries: [] };
    for (const k of KEYS) {
      const h = render(`/materials/library#${k}`);
      expect(ghosts(h), k).toEqual([k]);
      expect(h, k).not.toContain('data-msh="card"');
      expect(h, k).toContain('data-msh="what"');
    }
  });
  it("is a routed workspace page", () => {
    expect([...WORKSPACE_PATHS]).toContain("/materials/library");
    expect([...WORKSPACE_SHELL_PATHS]).toContain("/materials/library");
  });
});

// ── Materials margins v1: the slim footer at the page's foot (AppFooter until then); Packages' margins on the root
describe("materials margins v1 — the footer and the margins", () => {
  it("the slim footer is the last thing in the page, once; no AppFooter", () => {
    state.data = populated();
    const h = render();
    expect(h.match(/data-probe="slim-footer"/g) ?? []).toHaveLength(1);
    expect(h).not.toContain('data-probe="app-footer"');
    expect(text(h).trim().endsWith("© 2026 QueryHawk Help centre Privacy Terms")).toBe(true);
  });
  it("the root carries Submission packages' margin class, not the Materials one", () => {
    state.data = populated();
    const cls = render().match(/<div class="([^"]*)" data-msh="page"/)![1].split(" ");
    expect(cls).toContain("pk65-margins");
    expect(cls).not.toContain("mat-margins");
  });
});
