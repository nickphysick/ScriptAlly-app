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
const render = (at = "/manuscripts/versions") => renderToStaticMarkup(<MemoryRouter initialEntries={[at]}><VersionsV2Page onNavigate={() => {}} /></MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
afterEach(() => { vi.restoreAllMocks(); });

describe("/manuscripts/versions renders (Versions v8)", () => {
  it("populated (Versions v12): no page header, the explainer card leads, the notice, Your versions, the list and the open version, the batches", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1, V2], { inUseBookVersionId: "bv-2" })],
      queries: [Q("q1", QueryStatus.QUERIED, { bookVersionId: "bv-1" }), Q("q2", QueryStatus.PARTIAL_REQUESTED, { bookVersionId: "bv-2" }), Q("q3", QueryStatus.QUERIED)] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-state="filled"');
    expect(h).not.toContain('data-wsnh-page="versions"');
    /* no page header: no visible title, no count line, no header buttons; one visually hidden h1 */
    expect(h).not.toContain('data-mph="header"');
    expect(h).not.toContain('data-mph="title"');
    expect(h).not.toContain('data-mph="line"');
    expect((h.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    expect(h).toMatch(/<h1 class="v12-sr" data-vv12="h1">Versions<\/h1>/);
    /* the card: v12's words, How it works then + New version, no close */
    expect(t).toContain("Save each change to your manuscript as a version");
    expect(t).toContain("Then pick it when you log a query and see which ones agents ask to read more of");
    expect(h).toMatch(/data-vv12="how"[^>]*>How it works<\/button><button[^>]*data-mph="new" data-vv12="new"[^>]*>\+ New version</);
    expect(h).not.toContain('data-mex="close"');
    expect(h.indexOf('data-mex="card"')).toBeLessThan(h.indexOf('data-vv8="notice"'));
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
    expect(t).toContain("Your versions");
    expect(h).toMatch(/data-vv11="count">3 live</);
    expect(h).not.toContain('data-vv12="archived-link"');
    expect(h).not.toContain('data-vv11="list-head"');
    expect(h.indexOf('data-vv8="notice"')).toBeLessThan(h.indexOf('data-vv12="yours"'));
    expect(h.indexOf('data-vv12="yours"')).toBeLessThan(h.indexOf('data-vv11="workspace"'));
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
    /* Versions v12: "{m} archived" beside "{n} live" */
    expect(h).toMatch(/data-vv12="archived-link"[^>]*>1 archived</);
    /* the archived version leaves the list and the batches */
    expect(h).not.toMatch(/data-vv11="tile" data-id="bv-1"/);
    expect(h).not.toMatch(/data-vv11="batch-row"[^>]*data-id="bv-1"/);
    expect(h.indexOf('data-vv11="batches-sec"')).toBeLessThan(h.indexOf('data-vv11="archived-sec"'));
  });
  it("day one (Versions v12), with queries out: no card or notice; the landing page, its three sections and the close", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([])], queries: [Q("q1", QueryStatus.QUERIED), Q("q2", QueryStatus.REJECTED)] };
    const h = render();
    expect(h).toContain('data-state="pre"');
    const t = text(h);
    expect(h).not.toContain('data-mph="header"');
    expect(h).not.toContain('data-vv12="how"');
    expect(h).not.toContain('data-vv8="notice"');
    expect(h).toMatch(/data-vv12="landing" data-mode="day-one" data-example="The Glass Orchard"/);
    /* the retired day ones are gone: v11's, v9's first card and example, v7's step cards */
    expect(h).not.toContain('data-vv11="day-one"');
    expect(h).not.toContain('data-vv9="first-card"');
    expect(h).not.toContain('data-vv7="day-one"');
    /* one h1 (the hidden one); the landing's headline is an h2 */
    expect(h.match(/<h1[\s>]/g)?.length).toBe(1);
    expect(h).toMatch(/<h2[^>]*data-vv12="lp-head"[^>]*>Find which<br\/>version lands\.<\/h2>/);
    expect(t).toContain("Prologue? Flashback? Straight into the action? Versions are a way of chopping and changing your opening to find what resonates with agents.");
    expect((h.match(/>\+ Create your first version</g) ?? []).length).toBe(2);
    expect(h).toMatch(/data-vv12="lp-how"[^>]*>How it works</);
    expect(h).not.toContain('data-vv12="back"');
    const heads = ["Tweak it.", "Save it.", "See what lands.", "Got a tweak in mind? Save it as a version."];
    heads.forEach((x) => expect(t).toContain(x));
    for (let i = 1; i < heads.length; i++) expect(t.indexOf(heads[i])).toBeGreaterThan(t.indexOf(heads[i - 1]));
    /* the pictures: four, each inert and hidden, drawn from the page's fixed example, never the writer's data */
    const pics = h.match(/<div class="v12-lp-v" inert="" aria-hidden="true" data-vv12="picture"/g) ?? [];
    expect(pics.length).toBe(4);
    const day = h.slice(h.indexOf('data-vv12="landing"'));
    ["The prologue", "The harbour", "The wedding", "Most asked for more", "Cut the prologue", "Moved the wedding to chapter one",
      "Slower start", "Also started from Wedding first", "13 May – 2 Jun", "3–9 Oct"].forEach((x) => expect(day).toContain(x));
    expect(day).not.toContain("Harbour of Glass");
    /* no real parts inside: no tiles, no open version, no batches grid, nothing focusable */
    expect(day).not.toContain('data-vv11="tile"');
    expect(day).not.toContain('data-vv11="open"');
    const pictures = [...h.matchAll(/data-vv12="picture"[\s\S]*?(?=<div class="v12-lp-t"|<section|$)/g)].map((m) => m[0]);
    pictures.forEach((x) => expect(x).not.toMatch(/<(button|input|a|textarea|select)[\s>]/));
    expect(t).not.toContain("When they went and where they're at");
  });
  it("day one, nothing sent: the same day one", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([])], queries: [] };
    const h = render();
    expect(h).toContain('data-state="fresh"');
    expect(h).toMatch(/data-vv12="landing" data-mode="day-one"/);
    expect(text(h)).toContain("See what lands.");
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
    /* Versions v12.1: the lock card's "How it works" opens the landing page; the old pop-up is gone */
    expect(h).toMatch(/data-vv12="lock-how"[^>]*>How it works</);
    expect(h).not.toContain('data-vv2="layer"');
    expect(h).not.toContain('data-vv12="landing"');
  });
  it("locked, How it works (Versions v12.1): the landing page in place of the lock card, no create button, no closing band", () => {
    vi.spyOn(ent, "versionsUnlocked").mockReturnValue(false);
    state.data = { ...base(UserPlan.FREE), manuscripts: [MS([O, V1])], queries: [Q("q1", QueryStatus.QUERIED)] };
    const h = render("/manuscripts/versions?how=1");
    const t = text(h);
    expect(h).toMatch(/data-vv12="landing" data-mode="how"/);
    expect(h).toMatch(/data-vv12="back"/);
    ["Tweak it.", "Save it.", "See what lands."].forEach((x) => expect(t).toContain(x));
    expect(h).not.toContain('data-vv12="lp-new"');
    expect(h).not.toContain('data-vv12="lp-end-new"');
    expect(h).not.toContain("v12-lp-end");
    expect(t).not.toContain("Got a tweak in mind? Save it as a version.");
    expect(t).not.toContain("+ New version");
    expect(t).not.toContain("+ Create your first version");
    /* the lock card and its inert workspace are not rendered while the landing shows */
    expect(h).not.toContain("v7-lockwrap");
    expect(h).not.toContain('data-vv2="lock"');
  });
  it("locked day one, How it works (Versions v12.1): no create button or closing band anywhere in the page", () => {
    vi.spyOn(ent, "versionsUnlocked").mockReturnValue(false);
    state.data = { ...base(UserPlan.FREE), manuscripts: [MS([])], queries: [Q("q1", QueryStatus.QUERIED)] };
    const h = render("/manuscripts/versions?how=1");
    expect(h).toMatch(/data-vv12="landing" data-mode="how"/);
    expect(h).not.toContain('data-mode="day-one"');
    expect(h).not.toContain('data-vv12="lp-new"');
    expect(h).not.toContain('data-vv12="lp-end-new"');
    expect(h).not.toContain("v12-lp-end");
  });
});
