/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smoke — `/materials/letters` (Query letters v5: letters you track, not write). Every "Start from" state of the
 * reference renders with its own chrome: three in play (with the band and the retired shelf), only ever one letter,
 * day one, and loading. Its own fixture (pageSmoke's seed has no letters). Kept to claims about words and structure:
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

import { QueryLettersPage, NO_LETTERS_TITLE } from "./QueryLettersPage";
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

const cards = (h: string) => (h.match(/data-ql5="card" data-id="([^"]+)"/g) ?? []).map((c) => c.match(/data-id="([^"]+)"/)![1]);

describe("/materials/letters renders the v5 page", () => {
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

  it("three in play: the header, the band, the section, the cards in page order and the open letter", () => {
    state.data = many();
    const h = render();
    const t = text(h);
    expect(h).toMatch(/<div class="qc151 qc153 qlp-hdw"><header class="qc1531-hd qlp-hd"/);
    expect(t).toContain("3 query letters");
    expect(t).toContain("for Harbour of Glass");
    expect(t).toContain("+ New letter");
    expect(t).not.toContain("Upload a file");
    expect(h).toContain('data-ql5-state="many"');
    expect(t).toContain("1 query doesn't have a letter picked. Say which letter each one went with, so it counts.");
    expect(t).toContain("Pick them");
    expect(t).toContain("Which letter is landing");
    expect(t).toContain("Every letter you send is tailored to its agent, so no two are identical. Each one here is a way of structuring them, and every query that used it counts towards it.");
    expect(cards(h)).toEqual(["l2", "l3", "l1"]);
    expect(h).toMatch(/data-ql5="card" data-id="l2" data-selected="true" data-in-use="true"/);
    expect(t).toContain("1 of 2 asked for more");
    expect(t).toContain("Early days: only 2 sent so far");
    expect(t).toContain("Not sent yet");
    expect(t).toContain("1 comp named");
    expect(t).toContain("In use for new queries");
    expect(t).toContain("Queries sent with this letter");
    expect(t).toContain("How it's structured");
    expect(t).toContain("Comps it names");
    expect(t).toContain("Elizabeth Is Missing");
  });

  it("the in-use letter is the open one: no Use or Retire on its bar", () => {
    state.data = many();
    const h = render();
    expect(h).toMatch(/data-ql5="open" data-id="l2"/);
    expect(h).not.toContain('data-ql5="use"');
    expect(h).not.toContain('data-ql5="retire"');
  });

  it("the retired shelf, only while there is a retired letter", () => {
    state.data = many();
    const t = text(render());
    expect(t).toContain("Retired Letters you've stopped sending. Their results stay.");
    expect(t).toContain("Old letter");
    expect(t).toContain("Bring back");
    state.data = { ...many(), versions: many().versions.filter((v) => v.id !== "l0") };
    expect(text(render())).not.toContain("Letters you've stopped sending");
  });

  it("no letter text is shown, and nothing offers to write one", () => {
    state.data = many();
    const t = text(render());
    expect(t).not.toContain("opens here");
    expect(t).not.toMatch(/Copy the text|Show what changed|Paste|New version|Edit the letter/);
  });

  it("only ever one letter: its own section, the dashed panel, no bar buttons, no In use pill on the open letter", () => {
    state.data = { ...many(), manuscripts: [MS()], versions: [L("s1", "Query letter", "2026-03-01T10:00:00.000Z")], queries: [Q("q1", QueryStatus.QUERIED, { sentVersions: ["s1"] })] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-ql5-state="one"');
    expect(t).toContain("1 query letter");
    expect(t).toContain("Your query letter");
    expect(t).toContain("Trying a different letter? Add one with a different structure, pick it on your next queries, and see which gets more requests.");
    expect(t).not.toContain("In use for new queries");
    expect(h).not.toContain('data-ql5="use"');
    expect(h).not.toContain('data-ql5="retire"');
    expect(t).not.toContain("have a letter picked");
  });

  it("day one: How it works, the three steps and the closing line, word for word", () => {
    state.data = { ...base(), manuscripts: [MS()], versions: [], queries: [] };
    const h = render();
    const t = text(h);
    expect(h).toContain('data-ql5-state="day-one"');
    expect(t).toContain(NO_LETTERS_TITLE);
    expect(t).toContain("+ New letter");
    expect(t).toContain("How it works");
    expect(t).toContain(`Name your letter. Call it by how it's structured, like "Hook-first", and say in a line what makes it that.`);
    expect(t).toContain("Pick it when you log a query. You'll tailor it for each agent, and that's fine: it still counts as the same letter. Attach the one you sent if you like.");
    expect(t).toContain("See which letter lands. Each one shows how many agents asked for more.");
    expect(t).toContain("You write your letters wherever you already write. QueryHawk keeps track of which one went where.");
  });

  it("day one with queries out: no band (there is no letter to pick yet)", () => {
    state.data = { ...base(), manuscripts: [MS()], versions: [], queries: [Q("q1", QueryStatus.QUERIED)] };
    expect(text(render())).not.toContain("have a letter picked");
  });

  it("loading: the skeleton, no spinner, no buttons", () => {
    state.data = { ...many(), collectionsReady: false };
    const h = render();
    expect(h).toContain('data-ql5="skeleton"');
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
