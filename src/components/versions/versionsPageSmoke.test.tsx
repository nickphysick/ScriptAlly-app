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
  it("populated: Query letters' header, the notice, the list and the open version, the batches", () => {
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
    /* Versions v11: the list and the open version replace the rail, the manuscript card and the columns */
    expect(h).not.toContain('data-vv8="col"');
    expect(h).not.toContain('data-vv9="ms-card"');
    expect(h).not.toContain('data-vv8="rail"');
    const tiles = h.match(/data-vv11="tile" data-id="[^"]+"/g) ?? [];
    expect(tiles).toEqual(['data-vv11="tile" data-id="bv-0"', 'data-vv11="tile" data-id="bv-1"', 'data-vv11="tile" data-id="bv-2"']);
    expect(h).toMatch(/data-vv11="count">3 versions</);
    expect(h).toMatch(/data-vv11="connect" aria-pressed="false">Show how they connect</);
    /* the version in use is selected and open, on "The changes" */
    expect(h).toMatch(/data-vv11="tile" data-id="bv-2" aria-pressed="true"/);
    expect(h).toMatch(/data-vv11="open" data-id="bv-2" data-tab="changes"/);
    expect(h).toMatch(/data-vv11="name">Dual timeline</);
    expect(h).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>The changes</);
    expect(t).toContain("1 change from Original");
    expect(t).toContain("Samples sent");
    expect(h).toContain('data-vv8="add-in"');
    expect(h).not.toContain('data-vv10="add-open"');
    expect(h).not.toContain('data-vv11="archive"');
    expect(h.indexOf('data-vv8="notice"')).toBeLessThan(h.indexOf('data-vv11="workspace"'));
    /* Versions v11: the batches by month replace the tree and the timeline; one row per live version */
    expect(t).not.toContain("How your versions connect");
    expect(t).not.toContain("When each version went out");
    expect(h).not.toContain('data-vv7="card"');
    expect(h).not.toContain('data-vv8="tree-sec"');
    expect(h).not.toContain('data-vv8="tl-sec"');
    expect(t).toContain("When they went and where they're at");
    expect(t).toContain("Each batch of queries you sent, and the version that went with it.");
    expect((h.match(/data-vv11="batch-row"/g) ?? []).length).toBe(3);
    expect(h.indexOf('data-vv11="workspace"')).toBeLessThan(h.indexOf('data-vv11="batches-sec"'));
    /* the retired surfaces are gone: v6's map, list and comparison */
    expect(h).not.toContain("data-vv6");
    expect(t).not.toContain("Compare your versions");
    expect(t).not.toContain("versions saved");
  });
  it("two versions: a tile each, Archive on the one not in use, no Archive on Original", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1], { inUseBookVersionId: "bv-1" })], queries: [] };
    const h = render();
    expect(h).toContain('data-state="filled"');
    expect((h.match(/data-vv11="tile" data-id/g) ?? []).length).toBe(2);
    expect(h).toMatch(/data-vv11="open" data-id="bv-1"/);
    expect(h).toMatch(/data-vv11="use"|data-ql6="in-use"/);
    expect(h).not.toContain('data-vv8="ghost"');
    expect(h).toContain('data-vv11="batches-sec"');
  });
  it("Archived: the heading, its line, a dashed strip per archived version with its figure and Bring back", () => {
    const A = { ...V1, archived: true, archivedDate: "2026-10-01" };
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, A, V2], { inUseBookVersionId: "bv-2" })],
      queries: [Q("q1", QueryStatus.PARTIAL_REQUESTED, { bookVersionId: "bv-1" })] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-vv11="archived-sec"');
    expect(h).not.toContain('data-vv7="shelf"');
    expect(t).toContain("Archived Versions you've stopped sending. Their results stay.");
    expect(h).toMatch(/data-vv11="archived" data-id="bv-1"/);
    expect(h).toMatch(/data-vv11="back"[^>]*>Bring back</);
    /* the archived version leaves the list and the batches */
    expect(h).not.toMatch(/data-vv11="tile" data-id="bv-1"/);
    expect(h).not.toMatch(/data-vv11="batch-row"[^>]*data-id="bv-1"/);
    expect(h.indexOf('data-vv11="batches-sec"')).toBeLessThan(h.indexOf('data-vv11="archived-sec"'));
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
