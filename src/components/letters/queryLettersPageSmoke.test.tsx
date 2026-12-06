/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smoke — `/materials/letters` (Query letters v7: the plain Materials header, the explainer card, the notice, the list
 * and the open letter built from the Dashboard's parts; v5's letters you track, not write). Every
 * state renders with its own chrome: three in play (with the notice and the retired letters), only ever one
 * letter, day one, and loading. Its own fixture (pageSmoke's seed has no letters). Kept to claims about words and structure:
 * a smoke that pins appearance becomes the next false red.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ComponentType, QueryStatus, UserPlan } from "../../types";

const state: { data: Record<string, unknown> } = { data: {} };
vi.mock("../../lib/db", () => ({
  useScriptAllyDb: () => new Proxy(state.data, { get: (t, k) => (typeof k === "symbol" ? undefined : k in t ? t[k as string] : async () => undefined) }),
  DbProvider: ({ children }: { children?: React.ReactNode }) => children,
}));
vi.mock("../../lib/firebase", async () => (await import("../../test/pageSmoke")).firebaseMock());
vi.mock("../toast/ToastProvider", async () => (await import("../../test/pageSmoke")).toastMock());

import { QueryLettersPage, QUERY_LETTERS_TITLE } from "./QueryLettersPage";
import { WORKSPACE_PATHS } from "../../marketing/routeTiers";
import { WORKSPACE_SHELL_PATHS } from "../../lib/shellForRoute";

export const MS = (extra: Record<string, unknown> = {}) => ({
  id: "m1", userId: "u1", title: "Harbour of Glass", genre: "Thriller", ageCategory: "Adult", wordCount: 80000, logline: "",
  status: "Querying", statusChangedDate: "2026-01-05", ...extra,
});
export const L = (id: string, name: string, created: string, extra: Record<string, unknown> = {}) => ({
  id, manuscriptId: "m1", userId: "u1", componentType: ComponentType.QUERY_LETTER, versionName: name, fileAttached: false,
  createdDate: created, contentType: "text", contentDraft: `Dear [Agent],\n\n${name} opens here.\n\nThank you.`, ...extra,
});
export const Q = (id: string, status: QueryStatus, extra: Record<string, unknown> = {}) => ({
  id, userId: "u1", manuscriptId: "m1", agentId: "a1", packageId: "", status, dateSent: "2026-09-10T00:00:00.000Z",
  personalisationNotes: "", sendMethod: "Email", materialsWanted: [], ...extra,
});
export const base = (plan: UserPlan = UserPlan.PRO) => ({
  currentUser: { id: "u1", name: "Isla Morven", email: "x@example.com", plan, onboardingComplete: true },
  authReady: true, collectionsReady: true, communityAgents: [], journalEntries: [], notes: [], dismissedTasks: [], taskFlags: [],
  tasks: [], userTasks: [], packages: [], activities: [],
  agents: [{ id: "a1", userId: "u1", name: "Ada Reader", agency: "Reader & Co", genres: [] }],
});
const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/materials/letters"]}><QueryLettersPage /></MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

const rowsOf = (h: string) => (h.match(/data-ql6="row" data-id="([^"]+)"/g) ?? []).map((c) => c.match(/data-id="([^"]+)"/)![1]);

describe("/materials/letters renders the v6 page", () => {
  const many = () => ({
    ...base(), manuscripts: [MS({ inUseLetterId: "l2", comps: [{ id: "c1", title: "Elizabeth Is Missing", author: "Emma Healey", year: 2014, publisher: "Viking" }] })],
    versions: [
      L("l1", "Bio-first", "2026-03-01T10:00:00.000Z", { notes: "Opens with who I am." }),
      L("l2", "Hook-first", "2026-05-20T10:00:00.000Z", { notes: "Opens on Murphy walking out.", compIds: ["c1"] }),
      L("l3", "Voice-led", "2026-11-03T10:00:00.000Z"),
      L("l0", "Old letter", "2026-01-01T10:00:00.000Z", { status: "Retired" }),
    ],
    queries: [
      Q("q1", QueryStatus.QUERIED, { sentVersions: ["l2"] }),
      Q("q2", QueryStatus.PARTIAL_REQUESTED, { sentVersions: ["l2"] }),
      Q("q3", QueryStatus.QUERIED, { dateSent: "2026-10-01T00:00:00.000Z" }),
    ],
  });

  it("three in play: the plain header, the card, the notice, the list in page order, the open letter", () => {
    state.data = many();
    const h = render();
    const t = text(h);
    expect(h).toMatch(/<header class="mph" data-mph="header" data-ql="header"/);
    expect(h).not.toContain("qc1531-hd");
    expect(t).toContain("Query letters Managing 3 different letters for Harbour of Glass, 1 of them out with queries + New letter");
    expect(t).toContain("Tried more than one letter? Keep them all here.");
    expect(h).toContain('data-ql5-state="many"');
    expect(rowsOf(h)).toEqual(["l2", "l3", "l1"]);
    expect(h).toMatch(/data-ql6="row" data-id="l2" aria-pressed="true"/);
    expect(t).toContain("1 of 2 asked for more");
    expect(t).toContain("Not sent yet");
    expect(t).toContain("1 query has no letter recorded. Say which letter it went with, so it counts. Pick it");
    expect(h).toMatch(/data-ql6="tray"[\s\S]*data-ql6="new-row"/);
    expect(t).toContain("1 retired letter");
    expect(h).toMatch(/data-ql6="desk" data-ql7="desk" data-id="l2"/);
    expect(t).toContain("In use for new queries");
    expect(t).toContain("What it includes");
    expect(t).toContain("Opens on Murphy walking out.");
    expect(t).toContain("Comps it mentions");
    expect(t).toContain("Elizabeth Is Missing");
    expect(h).toMatch(/data-ql7="desk" data-id="l2" data-tab="letter"/);
    expect(t).toContain("The letter Results");
    expect(t).toContain("Attachments");
    expect(t).toContain("Attach a copy of this letter Word or PDF, so it\u2019s here when you need it");
  });

  it("v5's layout is gone: no cards, no open letter, no landing heading, no band, no shelf", () => {
    state.data = many();
    const h = render();
    const t = text(h);
    expect(h).not.toMatch(/data-ql5="(card|open|band|shelf|try-another)"/);
    expect(t).not.toContain("Which letter is landing");
    expect(t).not.toContain("have a letter picked");
    expect(t).not.toContain("Letters you've stopped sending");
  });

  it("the in-use letter is the open one: no Use or Retire in its header, Rename is there", () => {
    state.data = many();
    const h = render();
    expect(h).not.toContain('data-ql6="use"');
    expect(h).not.toContain('data-ql6="retire"');
    expect(h).toContain('data-ql6="rename-pen"');
  });

  it("the retired letters stay folded until asked for", () => {
    state.data = many();
    const h = render();
    expect(h).toMatch(/data-ql6="retired-toggle" aria-expanded="false"/);
    expect(text(h)).not.toContain("Old letter");
    state.data = { ...many(), versions: many().versions.filter((v) => v.id !== "l0") };
    expect(render()).not.toContain('data-ql6="retired"');
  });

  it("no letter text is shown, and nothing offers to write one", () => {
    state.data = many();
    const t = text(render());
    expect(t).not.toContain("opens here");
    expect(t).not.toMatch(/Copy the text|Show what changed|Paste|New version|Edit the letter/);
  });

  it("only ever one letter: the list and the desk, no notice", () => {
    state.data = { ...many(), manuscripts: [MS()], versions: [L("s1", "Query letter", "2026-03-01T10:00:00.000Z")], queries: [Q("q1", QueryStatus.QUERIED, { sentVersions: ["s1"] })] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-ql5-state="one"');
    expect(t).toContain("Managing 1 letter for Harbour of Glass, out with queries");
    expect(rowsOf(h)).toEqual(["s1"]);
    expect(h).toMatch(/data-ql6="desk" data-ql7="desk" data-id="s1"/);
    expect(t).not.toContain("no letter recorded");
  });

  it("day one: the plain title, the list's plus and How it works, word for word; no card, no line", () => {
    state.data = { ...base(), manuscripts: [MS()], versions: [], queries: [] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-ql5-state="day-one"');
    expect(t).toContain(QUERY_LETTERS_TITLE);
    expect(h).not.toContain('data-mph="line"');
    expect(h).not.toContain('data-mex="card"');
    expect(h).toContain('data-ql6="new-row"');
    expect(t).toContain("How it works");
    expect(t).toContain(`Name your letter. Call it by how it's structured, like "Hook-first", and say in a line what makes it that.`);
    expect(t).toContain("Pick it when you log a query. You'll tailor it for each agent, and that's fine: it still counts as the same letter. Attach the one you sent if you like.");
    expect(t).toContain("See which letter lands. Each one shows how many agents asked for more.");
    expect(t).toContain("You write your letters wherever you already write. QueryHawk keeps track of which one went where.");
  });

  it("day one with queries out: no note (there is no letter to pick yet)", () => {
    state.data = { ...base(), manuscripts: [MS()], versions: [], queries: [Q("q1", QueryStatus.QUERIED)] };
    expect(text(render())).not.toContain("no letter recorded");
  });

  it("loading: the skeleton, no spinner, no buttons", () => {
    state.data = { ...many(), collectionsReady: false };
    const h = render();
    expect(h).toContain('data-ql6="skeleton"');
    expect(h).not.toContain('data-ql="new"');
    expect(h).not.toMatch(/spinner|animate-spin/);
  });

  it("copy: no pronoun for an agent, no verdict words, no tap", () => {
    state.data = many();
    const t = text(render());
    expect(t).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
    expect(t).not.toMatch(/\b(overdue|late|failing|best|winner|tap)\b/i);
  });

  it("the route is registered with the router and the shell", () => {
    expect([...WORKSPACE_PATHS]).toContain("/materials/letters");
    expect([...WORKSPACE_SHELL_PATHS]).toContain("/materials/letters");
  });
});
