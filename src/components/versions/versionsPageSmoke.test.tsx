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

import { VersionsV2Page, SHOW_BATCH_TRACKING, SHOW_VERSION_PERFORMANCE } from "./VersionsV2Page";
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

describe("/manuscripts/versions renders (Versions v14)", () => {
  it("populated (Versions v14, Manuscript v30): the heading row, its tabs, the notice bar, the workspace card; Version performance and Batch tracking hidden", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1, V2], { inUseBookVersionId: "bv-2" })],
      queries: [Q("q1", QueryStatus.QUERIED, { bookVersionId: "bv-1" }), Q("q2", QueryStatus.PARTIAL_REQUESTED, { bookVersionId: "bv-2" }), Q("q3", QueryStatus.QUERIED)] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-state="filled"');
    expect(h).not.toContain('data-wsnh-page="versions"');
    /* Manuscript v31 (B3): no heading row — the Manuscript page's header carries "+ New version" and its tab the count;
       the Live / Archived row is the first thing; no h1, no subheading, no "My versions" */
    expect(h).not.toMatch(/<h1[\s>]/);
    expect(h).not.toContain('data-vv14="head"');
    expect(h).not.toContain('data-vv14="new"');
    expect(h).not.toContain('class="v30-vhd"');
    expect(h).toContain('data-vv14="tabs-row"');
    expect(h).not.toContain('class="v12-sr"');
    expect(t).not.toContain("Keep every version of your manuscript");
    /* the retired: the explainer card, Your versions and its count line, the band, the Archived section */
    expect(h).not.toContain('data-mex="card"');
    expect(t).not.toContain("Save each change to your manuscript as a version");
    expect(t).not.toContain("Your versions");
    expect(h).not.toContain('data-vv11="count"');
    expect(h).not.toContain('data-vv8="band"');
    expect(h).not.toContain('data-vv11="archived-sec"');
    expect(t).not.toContain("Versions is a QueryHawk Pro feature.");
    /* no "My versions"; the tablist (Live only: nothing archived), the toggle, then How it works */
    expect(h).not.toContain('data-vv14="mine"');
    expect(t).not.toMatch(/My versions/);
    expect(h).toMatch(/role="tablist"/);
    expect((h.match(/data-vv14="tab" /g) ?? []).length).toBe(1);
    expect(h).toMatch(/aria-selected="true"[^>]*data-t="live">Live<span data-vv14="tab-n">3</);
    expect(h).toMatch(/data-vv11="connect" aria-pressed="false">Show how they connect</);
    expect(h.indexOf('data-vv11="connect"')).toBeLessThan(h.indexOf('data-vv12="how"'));
    /* Manuscript v30: the no-version line is a full-width bar between the tabs row and the card (Query letters' blush
       notice, its outline Pick them); then the card: three cards, the new card, and no hawk */
    expect(h).toMatch(/<div class="ql7-nq v30-nq" data-vv8="notice" data-n="1"><p><b>1 query has no version recorded<\/b><\/p><button type="button" class="ql7-b2" data-vv8="pick">Pick them<\/button><\/div>/);
    expect(h.indexOf('data-vv14="tabs-row"')).toBeLessThan(h.indexOf('data-vv8="notice"'));
    expect(h.indexOf('data-vv8="notice"')).toBeLessThan(h.indexOf('data-vv11="workspace"'));
    const card = h.slice(h.indexOf('data-vv11="workspace"'));
    expect(card).not.toContain('data-vv8="notice"');
    const tiles = h.match(/data-vv11="tile"[^>]*data-id="[^"]+"/g)?.map((x) => x.replace(/.*data-id=/, "")) ?? [];
    expect(tiles).toEqual(['"bv-0"', '"bv-1"', '"bv-2"']);
    expect(h).toContain('data-vv11="new"');
    expect(h).not.toContain('data-vv14="hawk"');
    expect(h).not.toContain("v14-hk");
    expect(h).not.toContain('data-vv8="ghost"');
    /* the open version: the in-use one, its four sections in order, no tabs */
    expect(h).toMatch(/data-vv11="open"[^>]*data-id="bv-2"/);
    expect(h).toMatch(/data-vv11="name">Dual timeline</);
    expect(h).not.toMatch(/>The changes</);
    const boxes = [...h.matchAll(/data-vv11="box" data-box="([a-z]+)"/g)].map((m) => m[1]);
    expect(boxes).toEqual(["changes", "seen", "replies", "queries"]);
    ["What changed", "What agents have seen", "What came back", "Queries it’s gone with", "1 change from Original", "+ Add a change", "Started from"].forEach((x) => expect(t).toContain(x));
    expect(t).toContain("New version from this");
    expect(t).not.toContain("Use for new queries");
    /* Manuscript v30: Version performance and Batch tracking are hidden by their flags (both would show here: two
       versions have gone out, three are live); their components stay */
    expect(SHOW_VERSION_PERFORMANCE).toBe(false);
    expect(SHOW_BATCH_TRACKING).toBe(false);
    expect(h).not.toContain('data-vv14="perf"');
    expect(t).not.toContain("Version performance");
    expect(h).not.toContain('data-vv14="batches"');
    expect(h).not.toContain('data-vv15="timeline"');
    expect(t).not.toContain("Batch tracking");
    /* the slim header waits, hidden, at the top */
    expect(h).toContain('data-vv15="slim" data-on="false"');
    expect(h.indexOf('data-vv15="slim"')).toBeLessThan(h.indexOf('data-vv14="tabs-row"'));
    expect(t).not.toContain("When they went and where they're at");
    expect(h).not.toContain("data-vv6");
  });
  it("Versions v15.1: with versions, `?how=1` opens the slide-in (an effect, so measured in VV15-e), never the landing page; the workspace renders; the page footer in all three states", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1])], queries: [Q("q1", QueryStatus.QUERIED, { bookVersionId: "bv-1" })] };
    const h = render("/manuscripts/versions?how=1");
    expect(h).not.toContain('data-vv12="landing"');
    expect(h).toContain('data-vv11="workspace"');
    expect(h).toMatch(/data-vv12="how"[^>]*>.*How it works</);
    const foot = (x: string) => /data-vv15="foot"/.test(x) && /© \d{4} QueryHawk/.test(text(x)) && ["Help centre", "Privacy", "Terms"].every((w) => text(x).includes(w));
    expect(foot(h), "with versions").toBe(true);
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([])], queries: [] };
    expect(foot(render()), "day one").toBe(true);
  });
  it("Versions v15.2: What agents have seen is always the sentence, the bar and the rows; the total is the version's word count, else the manuscript's, else an empty track and Add a word count", () => {
    const sample = { materialsWanted: [{ material: "Sample Pages", type: "words", quantity: 10000 }] };
    const at = (v1: Record<string, unknown>, msWords: number) => {
      state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, { ...V1, ...v1 }], { inUseBookVersionId: "bv-1", wordCount: msWords })],
        queries: [Q("q1", QueryStatus.QUERIED, { bookVersionId: "bv-1", ...sample })] };
      const h = render();
      const i = h.indexOf('data-vv15="seen"');
      return h.slice(i, h.indexOf("</ul>", i));
    };
    const order = (x: string) => x.indexOf('data-vv15="seen-line"') < x.indexOf('data-vv15="seen-bar"') && x.indexOf('data-vv15="seen-bar"') < x.indexOf('data-vv15="seen-row"');
    /* the version's own count */
    const own = at({ wordCount: 89100 }, 80000);
    expect(order(own)).toBe(true);
    expect(text(own)).toContain("The first 10,000 words of 89,100 have been seen by at least one agent");
    expect(own).toMatch(/data-vv15="seen-bar" data-total="89100"/);
    expect(text(own)).toContain("Page 1");
    expect(text(own)).toContain("The end · 89,100 words");
    expect(own).not.toContain('data-vv15="add-words"');
    /* none on the version: the manuscript's */
    const ms = at({}, 80000);
    expect(order(ms)).toBe(true);
    expect(text(ms)).toContain("The first 10,000 words of 80,000 have been seen by at least one agent");
    expect(text(ms)).toContain("The end · 80,000 words");
    /* neither: no "of", an empty track, and the link */
    const none = at({}, 0);
    expect(order(none)).toBe(true);
    expect(text(none)).toContain("The first 10,000 words have been seen by at least one agent");
    expect(text(none)).not.toMatch(/ of [0-9]/);
    expect(none).toMatch(/data-vv15="seen-bar" data-total="">\s*<div class="v15-sn-t" aria-hidden="true"><\/div>/);
    expect(none).toMatch(/data-vv15="add-words-link"[^>]*>Add a word count<\/button> to see how much of the manuscript that is\./);
    expect(none).not.toContain("The end ·");
  });
  it("two versions: a card each, Archive on the one not in use, no Archive on Original; no performance, no Batch tracking (hidden)", () => {
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, V1], { inUseBookVersionId: "bv-1" })], queries: [] };
    const h = render();
    expect(h).toContain('data-state="filled"');
    expect((h.match(/data-vv11="tile"/g) ?? []).length).toBe(2);
    expect(h).toMatch(/data-vv11="open"[^>]*data-id="bv-1"/);
    expect(h).not.toContain('data-vv8="ghost"');
    expect(h).not.toContain('data-vv14="perf"');
    expect(h).not.toContain('data-vv14="batches"');
  });
  it("Archived (Versions v14): a tab with its count; the page opens on Live; the archived version leaves the list, the batches and the foot", () => {
    const A = { ...V1, archived: true, archivedDate: "2026-10-01" };
    state.data = { ...base(UserPlan.PRO), manuscripts: [MS([O, A, V2], { inUseBookVersionId: "bv-2" })],
      queries: [Q("q1", QueryStatus.PARTIAL_REQUESTED, { bookVersionId: "bv-1" })] };
    const h = render();
    expect((h.match(/data-vv14="tab" /g) ?? []).length).toBe(2);
    expect(h).toMatch(/aria-selected="true"[^>]*data-t="live">Live<span data-vv14="tab-n">2</);
    expect(h).toMatch(/aria-selected="false"[^>]*data-t="archived">Archived<span data-vv14="tab-n">1</);
    expect(h).not.toContain('data-vv11="archived-sec"');
    expect(h).not.toContain('data-vv12="archived-link"');
    expect(h).not.toMatch(/data-vv11="tile"[^>]*data-id="bv-1"/);
    expect(h).not.toMatch(/data-vv11="batch-row"[^>]*data-id="bv-1"/);
    /* only one version has gone out (the archived one): no Version performance */
    expect(h).not.toContain('data-vv14="perf"');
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
    /* Versions v14: the page heading does not show while the landing page is up; the landing's headline is an h2 */
    expect(h).not.toMatch(/<h1[\s>]/);
    expect(h).not.toContain('data-vv14="head"');
    expect(h).not.toContain('data-vv14="tabs-row"');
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

/* Manuscript v31 (B3): the two readers of the retired heading row point at the Manuscript page's plain header */
import { readFileSync as readSrc } from "node:fs";
import { fileURLToPath as toPath } from "node:url";
describe("Manuscript v31 — the heading row's readers (B3)", () => {
  const src = (rel: string) => readSrc(toPath(new URL(rel, import.meta.url)), "utf8");
  it("the pinned bar shows once the Manuscript header has gone under it; the guide's add step points at its + New version", () => {
    expect(src("./v15/V15Slim.tsx")).toContain(`row.closest('[data-ms30="page"]')?.querySelector<HTMLElement>('[data-ms31="header"]')`);
    expect(src("./v15/V15Slim.tsx")).not.toContain(`[data-vv14="head"]')`);
    expect(src("./VersionsV2Page.tsx")).toContain(`querySelector<HTMLElement>('[data-ms31="header"] [data-mph="new"]')`);
    expect(src("../manuscripts/v12/ManuscriptPage.tsx")).toMatch(/"data-mph": "new"/);
  });
});
