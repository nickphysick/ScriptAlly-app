/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * /manuscripts/versions — render smokes (Versions v7; re-pointed from v6's): the populated page, the page before any version (with queries
 * already out, and with none) and the locked page each render and carry their own distinctive chrome. Its own fixture
 * rather than pageSmoke's seed: the shared seed's manuscript has no book versions, so it would test the empty path
 * twice. Kept minimal on purpose: a smoke that pins appearance becomes the next false red.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryStatus, UserPlan } from "../../types";

const state: { data: Record<string, unknown> } = { data: {} };
vi.mock("../../lib/db", () => ({
  useScriptAllyDb: () => new Proxy(state.data, { get: (t, k) => (typeof k === "symbol" ? undefined : k in t ? t[k as string] : async () => undefined) }),
  DbProvider: ({ children }: { children?: React.ReactNode }) => children,
}));
vi.mock("../../lib/firebase", async () => (await import("../../test/pageSmoke")).firebaseMock());
vi.mock("../toast/ToastProvider", async () => (await import("../../test/pageSmoke")).toastMock());

import { VersionsV2Page } from "./VersionsV2Page";
import * as ent from "../../lib/entitlements";

const MS = (bv: unknown[], extra: Record<string, unknown> = {}) => ({
  id: "m1", userId: "u1", title: "Harbour of Glass", genre: "Thriller", ageCategory: "Adult", wordCount: 80000, logline: "",
  status: "Querying", statusChangedDate: "2026-01-05", bookVersions: bv, ...extra,
});
const O = { id: "bv-0", name: "Original", kind: "initial", createdDate: "2026-03-03", num: 0, original: true };
const V1 = { id: "bv-1", name: "Fast-paced opening", kind: "revision", createdDate: "2026-03-03", num: 1, parentId: "bv-0", changes: ["Cut the prologue"] };
const V2 = { id: "bv-2", name: "Dual timeline", kind: "revision", createdDate: "2026-09-02", num: 2, parentId: "bv-0", changes: ["Alternates 1994 and today"] };
const Q = (id: string, status: QueryStatus, extra: Record<string, unknown> = {}) => ({ id, userId: "u1", manuscriptId: "m1", agentId: "a1", packageId: "", status, dateSent: "2026-09-10T00:00:00.000Z", personalisationNotes: "", sendMethod: "Email", materialsWanted: [], ...extra });
const base = (plan: UserPlan) => ({
  currentUser: { id: "u1", name: "Isla Morven", email: "x@example.com", plan, onboardingComplete: true },
  /* plan rules v1: a founding writer (every dev account); the locked case spies on versionsUnlocked */
  entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
  authReady: true, collectionsReady: true, versions: [], communityAgents: [], journalEntries: [], notes: [], dismissedTasks: [], taskFlags: [], tasks: [], userTasks: [], packages: [],
  agents: [{ id: "a1", userId: "u1", name: "Ada Reader", agency: "Reader & Co", genres: [] }], activities: [],
});
const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/manuscripts/versions"]}><VersionsV2Page onNavigate={() => {}} /></MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
afterEach(() => { vi.restoreAllMocks(); });

describe("/manuscripts/versions renders (Versions v8)", () => {
  it("populated: the navy header ({n} versions, of the book), no card, the columns with the notice, the tree, the timeline", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1, V2], { inUseBookVersionId: "bv-2" })],
      queries: [Q("q1", QueryStatus.QUERIED, { bookVersionId: "bv-1" }), Q("q2", QueryStatus.PARTIAL_REQUESTED, { bookVersionId: "bv-2" }), Q("q3", QueryStatus.QUERIED)] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-state="filled"');
    /* Versions v11: Query letters' header, explainer card and warning band */
    expect(h).not.toContain('data-wsnh-page="versions"');
    expect(h).toMatch(/data-mph="title"[^>]*>Versions</);
    expect(h).toMatch(/data-mph="line">3 versions of Harbour of Glass</);
    expect(h).toMatch(/data-mph="new">\+ New version</);
    expect(t).toContain("Changed your manuscript? Save it as a version.");
    expect(h).not.toContain('data-mph="how"');
    expect(h.indexOf('class="mex"')).toBeLessThan(h.indexOf('data-vv8="notice"'));
    /* Versions v9: the always-on card is gone; a new version starts in the panel, which is closed on load */
    expect(h).not.toContain('data-vv8="composer"');
    expect(h).not.toContain('data-vv9="name"');
    expect(t).not.toContain("Making changes?");
    expect(t).not.toContain("Create your first version");
    expect(t).toContain("How it works");
    /* Versions v8: no founding band on this page, even for a founding writer; the notice */
    expect(t).not.toContain("Versions is a QueryHawk Pro feature.");
    expect(h).not.toContain('data-vv7="founding"');
    expect(t).toContain("1 query has no version recorded.");
    expect(t).toContain("Pick them");
    /* the tree: one card per live version, the in-use card open */
    const cards = h.match(/data-vv7="card" data-id="[^"]+"/g) ?? [];
    expect(cards.length).toBe(3);
    /* the columns: one per live version, the five rows in each, the in-use version's tile navy */
    const cols = h.match(/data-vv8="col" data-id="[^"]+"/g) ?? [];
    expect(cols.length).toBe(3);
    expect((h.match(/data-row="tile"/g) ?? []).length).toBe(3);
    expect((h.match(/data-row="who"/g) ?? []).length).toBe(3);
    /* Versions v9: no section heading. Versions v10: the rail is the wide manuscript card — chips for the age category
       and genre (the in-use version, Dual timeline, has no word count, so that chip is left out), the first query's day
       (10 Sep) and the columns' counts summed (q3 has no version recorded, so it is in no column) */
    expect(t).not.toContain("Your versions, side by side");
    expect(h).toMatch(/data-vv9="ms-title">Harbour of Glass</);
    expect(h.match(/data-vv10="ms-chip">[^<]*</g)).toEqual(['data-vv10="ms-chip">Adult<', 'data-vv10="ms-chip">Thriller<']);
    expect(h.match(/data-vv10="ms-line">[^<]*</g)).toEqual(['data-vv10="ms-line">Querying since 10 Sep<', 'data-vv10="ms-line">2 queries across 3 versions<']);
    expect(h).not.toContain('data-vv9="ms-line"');
    expect(h.indexOf('data-vv9="ms-card"')).toBeLessThan(h.indexOf('data-vv8="ws-nav"'));
    expect(h.indexOf('data-vv8="ws-nav"')).toBeLessThan(h.indexOf('data-vv8="cols"'));
    expect(t).toContain("What's different");
    expect(t).toContain("Samples sent");
    expect(t).toContain("Who it's gone to");
    expect(h).toMatch(/data-vv8="col-name">Dual timeline</);
    expect(h).toContain('data-vv8="notice"');
    expect(h).not.toContain('data-vv7="open"');
    expect(t).toContain("How your versions connect");
    expect(t).toContain("When each version went out");
    /* the retired surfaces are gone: v6's map, list and comparison */
    expect(h).not.toContain("data-vv6");
    expect(t).not.toContain("Compare your versions");
    expect(t).not.toContain("versions saved");
  });
  it("fewer than three versions: the placeholder column is headed Create another, like the panel", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1], { inUseBookVersionId: "bv-1" })], queries: [] };
    const h = render();
    expect(h).toContain('data-state="filled"');
    expect(h).toContain('data-vv8="ghost"');
    expect(h).toMatch(/data-vv8="ghost"[\s\S]*?<b>Create another<\/b>/);
    expect(h).not.toContain('data-vv8="composer"');
    expect(text(h)).not.toContain("Making changes?");
  });
  it("day one, with queries out: the header, the first card, the three step cards, the example; no notice, no tree", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([])], queries: [Q("q1", QueryStatus.QUERIED), Q("q2", QueryStatus.REJECTED)] };
    const h = render();
    expect(h).toContain('data-state="pre"');
    const t = text(h);
    expect(h).not.toContain('data-mph="header"');
    expect(h).toContain('data-vv7="day-one"');
    /* Versions v9: no composer card; the order is header → the first card → the three steps → the example */
    expect(h).not.toContain('data-vv8="composer"');
    expect(h.indexOf('data-vv7="day-one"')).toBeGreaterThan(h.indexOf('data-vv9="first-card"'));
    expect(h.indexOf('data-vv9="example"')).toBeGreaterThan(h.indexOf('data-vv7="day-one"'));
    expect(t).toContain("Create your first version");
    expect(t).toContain("Save a new version of your manuscript here.");
    expect(h).toMatch(/data-vv9="first-new"[^>]*>\+ New version</);
    expect(t).toContain("Tweak it. Send it. See what lands.");
    expect(t).not.toContain("Create another");
    expect(t).toContain("Pick it when you log a query.");
    expect(t).not.toContain("Watch how it works");
    expect(h).not.toContain('data-vv8="notice"');
    expect(h).not.toContain('data-vv7="tree"');
    expect(h).not.toContain('data-vv7="timeline"');
    /* the example: inert and hidden, the fixed manuscript, never the writer's; its columns are the only columns */
    const ex = h.slice(h.indexOf('data-vv9="example-in"'));
    expect(h).toMatch(/inert="" aria-hidden="true" data-vv9="example-in"/);
    expect(ex).toContain("The Glass Orchard");
    expect(ex).toContain("An example manuscript");
    expect(ex).not.toContain("Harbour of Glass");
    expect(ex).not.toContain('data-vv8="ws-nav"');
    expect((h.match(/data-vv8="col" data-id/g) ?? []).length).toBe(3);
    expect(h.indexOf('data-vv8="col"')).toBeGreaterThan(h.indexOf('data-vv9="example-in"'));
  });
  it("day one, nothing sent: the same step cards", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([])], queries: [] };
    const h = render();
    expect(h).toContain('data-state="fresh"');
    expect(text(h)).toContain("See which version lands.");
  });
  it("locked: the lock card over an inert page, and no founding band", () => {
    vi.spyOn(ent, "versionsUnlocked").mockReturnValue(false);
    state.data = { ...base(UserPlan.FREE), manuscripts: [MS([O, V1])], queries: [Q("q1", QueryStatus.QUERIED)] };
    const h = render();
    expect(h).toContain('data-state="locked"');
    expect(h).toContain('data-tier="free"');
    expect(text(h)).toContain("Find out which opening gets agents reading on.");
    expect(h).toMatch(/class="v7-under" inert=""/);
    expect(h).not.toContain('data-vv7="founding"');
  });
});
