/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The first save (Versions v2.2 C4; re-pointed by Versions v8 at the Making changes card, and by Versions v9 at the New
 * version panel, design-refs/versions-v9). With queries already out the panel says they are counted under Original; with none it says nothing about earlier queries,
 * and nothing anywhere says "your 0 queries". The toast is v2's `firstSaveMessage`.
 */
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Manuscript, Query } from "../../types";
import { QueryStatus } from "../../types";
import { firstSaveMessage, versionsModel } from "../../lib/versionsV2";

vi.mock("../../lib/firebase", async () => (await import("../../test/pageSmoke")).firebaseMock());
import { EMPTY_DRAFT, V9NewVersion } from "./v9/V9NewVersion";

const ms = { id: "m1", userId: "u1", title: "Dead Reckoning", genre: "Thriller", ageCategory: "Adult", wordCount: 70000, logline: "", status: "Querying", statusChangedDate: "2026-09-01" } as unknown as Manuscript;
const q = (i: number) => ({ id: `q${i}`, userId: "u1", manuscriptId: "m1", agentId: "a1", packageId: "", status: QueryStatus.QUERIED, dateSent: "2026-09-10T00:00:00.000Z" }) as unknown as Query;
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const panel = (earlier: number) => {
  const qs = Array.from({ length: earlier }, (_, i) => q(i));
  const m = versionsModel(ms, qs, [], [], new Map());
  return text(renderToStaticMarkup(<V9NewVersion ms={ms} m={m} earlier={m.sentTotal} draft={EMPTY_DRAFT} setDraft={() => {}} err={null} setErr={() => {}}
    busy={false} onSave={() => {}} onClose={() => {}} nameRef={{ current: null }} chRef={{ current: null }} />));
};

describe("C4 — the first save", () => {
  it("with no earlier queries the panel says nothing about them", () => {
    const t = panel(0);
    /* day one's heading (5 Dec copy change, supersedes the ref's "Making changes?"); Versions v15: one heading line, the
       blush line under it gone */
    expect(t).toContain("Create your first version");
    expect(t).not.toContain("Create a new version of your manuscript");
    expect(t).not.toContain("Making changes?");
    expect(t).not.toContain("Save a new version of your manuscript here.");
    expect(t).not.toMatch(/0 quer/);
    expect(t).not.toContain("You already have");
    /* the first save has no "started from" and no in-use toggle: the first version is in use */
    expect(t).not.toContain("Started from");
    expect(t).not.toContain("Use it for new queries");
    /* no version to keep a count from */
    expect(t).toContain("Leave it blank if you don't know it yet.");
  });
  it("with queries out the panel keeps the earlier-queries note and the count", () => {
    const t = panel(4);
    expect(t).toContain("You already have 4 queries out.");
  });
  it("the toast: Original with it, or the earlier queries counting towards it", () => {
    expect(firstSaveMessage("Ferry at dawn", 0)).toBe("Saved Ferry at dawn, and Original with it.");
    expect(firstSaveMessage("Shorter opening", 4)).toBe("Saved Shorter opening. Your 4 earlier queries count towards Original.");
    expect(firstSaveMessage("Shorter opening", 1)).toBe("Saved Shorter opening. Your 1 earlier query counts towards Original.");
  });
});
