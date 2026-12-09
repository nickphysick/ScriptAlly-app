/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68.1 (8 Dec) — the New package drawer's words and its two pure rules (lib/packagesV681).
 */
import { describe, it, expect } from "vitest";
import * as W from "./packagesV681";
import type { PackageExtra } from "../types";

const EXTRAS = [{ id: "e1", name: "Author bio" }, { id: "e2", name: "Full manuscript" }] as PackageExtra[];
const base: W.NewDraft = { name: "Standard UK", versionId: "bv1", letterId: "l1", synopsisId: null, extraIds: [], use: false };

describe("packagesV681 — the words, word for word", () => {
  it("the drawer", () => {
    expect([W.NEW_TITLE, W.NEW_LINE]).toEqual(["New package", "Say what goes out together. Pick it when you log a query."]);
    expect([W.NAME_Q, W.NAME_PLACEHOLDER]).toEqual(["What do you call it?", "e.g. Standard UK"]);
    expect([W.VERSION_Q, W.LETTER_Q, W.ASKS_Q]).toEqual(["Which version is the sample from?", "Which query letter?", "What do you send only if an agent asks?"]);
    expect([W.USE_SWITCH, W.USE_SWITCH_LINE]).toEqual(["Use this package for new queries", "New queries you log will be counted against it."]);
    expect([W.CANCEL, W.SAVE]).toEqual(["Cancel", "Save package"]);
  });
  it("the stops, the failure, the toast", () => {
    expect(W.STOP_WORDS).toEqual({ name: "Give the package a name first.", version: "Pick the version the sample comes from.", letter: "It needs a query letter before it can go out." });
    expect(W.FAILED).toBe("That didn't save. Try again.");
    expect(W.savedToast("Standard UK")).toBe("Standard UK saved.");
  });
  it("no word says tap", () => {
    for (const v of Object.values(W)) if (typeof v === "string") expect(v, v).not.toMatch(/\btap/i);
  });
});

describe("packagesV681 — stopOf: the first stop that applies, in the brief's order", () => {
  it("name, then version, then (switch on) letter; otherwise none", () => {
    expect(W.stopOf({ ...base, name: "  " })).toBe("name");
    expect(W.stopOf({ ...base, name: "", versionId: null, use: true, letterId: null })).toBe("name");
    expect(W.stopOf({ ...base, versionId: null })).toBe("version");
    expect(W.stopOf({ ...base, versionId: null, use: true, letterId: null })).toBe("version");
    expect(W.stopOf({ ...base, use: true, letterId: null })).toBe("letter");
    expect(W.stopOf({ ...base, use: false, letterId: null })).toBeNull();
    expect(W.stopOf({ ...base, use: true })).toBeNull();
  });
});

describe("packagesV681 — newFields: the one write", () => {
  it("every slot present (\"\" when unfilled), the trimmed name, note absent, the icon given", () => {
    const f = W.newFields("m1", { ...base, name: "  Standard UK ", letterId: null }, EXTRAS, "box");
    expect(f).toEqual({
      manuscriptId: "m1", packageName: "Standard UK", queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "",
      bookVersionId: "bv1", extraIds: [], otherMaterials: "", icon: "box",
    });
    expect(f).not.toHaveProperty("note");
  });
  it("the asks: the synopsis in its slot; the extras by id in the manuscript's order, their names in otherMaterials", () => {
    const f = W.newFields("m1", { ...base, synopsisId: "s1", extraIds: ["e2", "e1", "gone"] }, EXTRAS, "box");
    expect([f.synopsisVersionId, f.extraIds, f.otherMaterials]).toEqual(["s1", ["e1", "e2"], "Author bio, Full manuscript"]);
  });
  it("⚠️ bookVersionId is absent, never \"\", when no version is chosen (firestore.rules: size >= 1 when present)", () => {
    expect(W.newFields("m1", { ...base, versionId: null }, EXTRAS, "box")).not.toHaveProperty("bookVersionId");
  });
});

describe("packagesV681 — with no live version the version question is not required", () => {
  it("stopOf(…, false) skips the version stop, never the name or the letter", () => {
    expect(W.stopOf({ ...base, versionId: null }, false)).toBeNull();
    expect(W.stopOf({ ...base, versionId: null, name: "" }, false)).toBe("name");
    expect(W.stopOf({ ...base, versionId: null, use: true, letterId: null }, false)).toBe("letter");
  });
});

describe("packagesV681 — versionOrder: the Versions page's number order", () => {
  it("Original (0) first, then by number, whatever order they arrive in", () => {
    const rows = [{ id: "v3", num: 3 }, { id: "orig", num: 0 }, { id: "v1", num: 1 }];
    expect(W.versionOrder(rows).map((r) => r.id)).toEqual(["orig", "v1", "v3"]);
    expect(rows.map((r) => r.id), "not sorted in place").toEqual(["v3", "orig", "v1"]);
  });
});

describe("packagesV681 — makesActive: the existing in-use rules, unchanged", () => {
  const p = { id: "new", status: "Active", firstSentAt: undefined, queryLetterVersionId: "l1", bookVersionId: "bv1" } as const;
  it("switch on: useForNew's guard — finished and not already in use, whatever is in use now", () => {
    expect(W.makesActive(true, p, null)).toBe(true);
    expect(W.makesActive(true, p, "other")).toBe(true);
    expect(W.makesActive(true, p, "new")).toBe(false);
    expect(W.makesActive(true, { ...p, queryLetterVersionId: "" }, null)).toBe(false);
  });
  it("switch off: put's rule — only when nothing is in use, and only when finished", () => {
    expect(W.makesActive(false, p, null)).toBe(true);
    expect(W.makesActive(false, p, undefined)).toBe(true);
    expect(W.makesActive(false, p, "other")).toBe(false);
    expect(W.makesActive(false, { ...p, bookVersionId: undefined }, null)).toBe(false);
  });
});
