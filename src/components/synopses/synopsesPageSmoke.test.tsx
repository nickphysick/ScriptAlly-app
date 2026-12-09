/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smoke — `/materials/synopses` (Synopses v1). The populated page (one synopsis sent in the package in use, one not
 * written, one retired) and day one (none). Words and structure only; appearance is the measure's (syn1.measure.ts).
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

import { SynopsesPage } from "./SynopsesPage";
import { WORKSPACE_PATHS } from "../../marketing/routeTiers";
import { WORKSPACE_SHELL_PATHS } from "../../lib/shellForRoute";

/* the Query letters smoke's fixtures, copied (importing a test file runs its tests here) */
const MS = (extra: Record<string, unknown> = {}) => ({
  id: "m1", userId: "u1", title: "Harbour of Glass", genre: "Thriller", ageCategory: "Adult", wordCount: 80000, logline: "",
  status: "Querying", statusChangedDate: "2026-01-05", ...extra,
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
const S = (id: string, name: string, created: string, extra: Record<string, unknown> = {}) => ({
  id, manuscriptId: "m1", userId: "u1", componentType: ComponentType.SYNOPSIS, versionName: name, fileAttached: false,
  createdDate: created, contentType: "text", contentDraft: "", ...extra,
});
const L1 = { id: "l1", manuscriptId: "m1", userId: "u1", componentType: ComponentType.QUERY_LETTER, versionName: "Hook-first", fileAttached: false, createdDate: "2026-03-01", contentType: "text", contentDraft: "Dear agent" };
const P1 = { id: "p1", userId: "u1", manuscriptId: "m1", packageName: "Standard UK", status: "Active", createdDate: "2026-03-02", queryLetterVersionId: "l1", synopsisVersionId: "s1", samplePagesVersionId: "" };
const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/materials/synopses"]}><SynopsesPage /></MemoryRouter>);
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

describe("/materials/synopses renders", () => {
  it("populated: the frame, the cards, the open synopsis with its package, results and lock", () => {
    state.data = {
      ...base(), manuscripts: [MS({ activePackageId: "p1" })], packages: [P1],
      versions: [
        L1,
        S("s1", "One-page synopsis", "2026-04-01T10:00:00.000Z", { contentDraft: "Murphy walks out.\n\nThe harbour burns.", wordCount: 6 }),
        S("s2", "Two-page synopsis", "2026-03-01T10:00:00.000Z"),
        S("s0", "Old synopsis", "2026-01-01T10:00:00.000Z", { status: "Retired", contentDraft: "Gone." }),
      ],
      queries: [Q("q1", QueryStatus.FULL_REQUESTED, { sentHow: "individual", sentVersions: ["l1", "s1"] })],
    };
    const h = render(), t = text(h);
    expect(h.match(/<h1\b/g)).toHaveLength(1);
    expect(t).toContain("Synopses");
    expect(t).toContain("Write and keep your synopses, add them to packages and see which gets replies");
    expect(t).toContain("My synopses");
    expect(t).toContain("6 words · In 1 package");
    expect(t).toContain("No text yet · Not in a package");
    expect(t).toContain("1 of 1 asked for more");
    expect(t).toContain("Not written yet");
    expect(t).toContain("The synopsis");
    expect(t).toContain("Murphy walks out.");
    expect(t).toContain("It’s gone out, so the text stays as it was sent.");
    expect(t).toContain("Packages that send it");
    expect(t).toContain("Standard UK");
    expect(t).toContain("What came back");
    expect(t).toContain("Queries it’s gone with");
    expect(h).not.toContain('data-syn1="retire"');
    expect(h).toContain('data-syn1="list-new"');
  });
  it("day one: the frame and the dashed New card, no open synopsis, no performance", () => {
    state.data = { ...base(), manuscripts: [MS()], packages: [], versions: [], queries: [] };
    const h = render(), t = text(h);
    expect(t).toContain("My synopses");
    expect(h).toContain('data-syn1="list-new"');
    expect(h).not.toContain('data-syn1="open"');
    expect(h).not.toContain('data-syn1="perf"');
  });
  it("is a routed workspace page", () => {
    expect([...WORKSPACE_PATHS]).toContain("/materials/synopses");
    expect([...WORKSPACE_SHELL_PATHS]).toContain("/materials/synopses");
  });
});
