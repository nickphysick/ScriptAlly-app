/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 — supplementary materials: the new optional fields (kind, text, updatedAt), the card lines, and
 * the panel's save rules. Seen red before lib/supplementary existed.
 */
import { describe, it, expect } from "vitest";
import type { PackageExtra, SubmissionPackage } from "../types";
import {
  SOMETHING_ELSE, SUP_ERR_NAME, SUP_ERR_OTHER, SUP_ERR_TYPE, SUP_KINDS, SUP_KIND_MAX, SUP_TEXT_MAX,
  SUP_ERR_TAKEN, isSentPkg, supNameTaken, supCardExtra, supCardSub, supDraftOf, supError, supExtraFrom, supKindOf, supOffered, supPackagePlan, supPackages, supQueries, supWentOut, supWords,
} from "./supplementary";

const P = (id: string, extraIds: string[] | undefined, status: SubmissionPackage["status"] = "Active") => ({ id, extraIds, status }) as SubmissionPackage;

describe("a supplementary material's kind", () => {
  it("is its own kind, or — an extra with only a name — its name (nothing is back-filled)", () => {
    expect(supKindOf({ name: "Author bio" })).toBe("Author bio");
    expect(supKindOf({ name: "Short bio", kind: "Author bio" })).toBe("Author bio");
    expect(supKindOf({ name: "Marketing plan", kind: "  " })).toBe("Marketing plan");
    expect(SUP_KINDS).toEqual(["Author bio", "Pitch sheet", "Chapter outline", "Series overview"]);
  });
});

describe("the card", () => {
  it("says the kind and the words, or that a file is attached", () => {
    expect(supCardSub({ name: "Short bio", kind: "Author bio", text: "Isla lives by the sea." })).toBe("Author bio · 5 words");
    expect(supCardSub({ name: "Author bio" })).toBe("Author bio · 0 words");
    expect(supCardSub({ name: "One word", kind: "Pitch sheet", text: "Hello" })).toBe("Pitch sheet · 1 word");
    expect(supCardSub({ name: "Outline", kind: "Chapter outline", files: [{ name: "outline.docx" }] } as PackageExtra)).toBe("Chapter outline · file attached");
  });
  it("counts the packages whose extraIds hold it, live then retired", () => {
    const ps = [P("a", ["x1"]), P("b", undefined), P("c", ["x1", "x2"], "Retired"), P("d", ["x2"])];
    expect(supPackages("x1", ps).map((p) => p.id)).toEqual(["a", "c"]);
    expect(supCardExtra(2)).toBe("Goes out in 2 packages");
    expect(supCardExtra(1)).toBe("Goes out in 1 package");
    expect(supCardExtra(0)).toBe("Not in a package yet · not sent yet");
  });
  it("counts words as the reference does", () => {
    expect(supWords("  ")).toBe(0);
    expect(supWords(undefined)).toBe(0);
    expect(supWords("one  two\nthree")).toBe(3);
  });
});

describe("saving", () => {
  it("refuses in the reference's order: what it is, then its words for Something else, then a name", () => {
    expect(supError({ type: "", other: "", name: "", text: "" })).toBe(SUP_ERR_TYPE);
    expect(supError({ type: SOMETHING_ELSE, other: " ", name: "", text: "" })).toBe(SUP_ERR_OTHER);
    expect(supError({ type: SOMETHING_ELSE, other: "Marketing plan", name: "", text: "" })).toBe(SUP_ERR_NAME);
    expect(supError({ type: "Author bio", other: "", name: "  ", text: "" })).toBe(SUP_ERR_NAME);
    expect(supError({ type: "Author bio", other: "", name: "Short bio", text: "" })).toBeNull();
    expect([SUP_ERR_TYPE, SUP_ERR_OTHER, SUP_ERR_NAME]).toEqual(["Choose what it is first.", "Say what it is.", "Give it a name."]);
  });
  it("writes name, kind (the writer's own words cut to 60), text (cut to 20,000, omitted when blank) and updatedAt; keeps files", () => {
    const at = "2026-12-11T10:00:00.000Z";
    expect(supExtraFrom({ type: "Author bio", other: "", name: " Short bio ", text: "Hi there" }, "x1", at))
      .toEqual({ id: "x1", name: "Short bio", kind: "Author bio", text: "Hi there", updatedAt: at });
    const long = "k".repeat(80);
    const x = supExtraFrom({ type: SOMETHING_ELSE, other: long, name: "Plan", text: "   " }, "x2", at);
    expect(x.kind).toHaveLength(SUP_KIND_MAX);
    expect("text" in x).toBe(false);
    expect(supExtraFrom({ type: "Pitch sheet", other: "", name: "P", text: "w ".repeat(15_000) }, "x3", at).text).toHaveLength(SUP_TEXT_MAX);
    const files = [{ name: "bio.pdf" }] as PackageExtra["files"];
    expect(supExtraFrom({ type: "Author bio", other: "", name: "Bio", text: "" }, "x4", at, { id: "x4", name: "Bio", files }).files).toBe(files);
  });
  it("fills the panel from an existing extra: a listed kind is a pill; anything else is Something else with its words", () => {
    expect(supDraftOf(null)).toEqual({ type: "", other: "", name: "", text: "" });
    expect(supDraftOf({ name: "Author bio" })).toEqual({ type: "Author bio", other: "", name: "Author bio", text: "" });
    expect(supDraftOf({ name: "Plan", kind: "Marketing plan", text: "x" })).toEqual({ type: SOMETHING_ELSE, other: "Marketing plan", name: "Plan", text: "x" });
    expect(supDraftOf({ name: "Full manuscript" })).toEqual({ type: SOMETHING_ELSE, other: "Full manuscript", name: "Full manuscript", text: "" });
  });
});

describe("the open material", () => {
  it("counts the queries sent in a package that sends it (Submission packages' own rule: the sent package, else the package)", () => {
    const ps = [P("a", ["x1"]), P("b", undefined), P("c", ["x2"])];
    const qs = [{ id: "q1", packageId: "a" }, { id: "q2", packageId: "b", sentPackageId: "a" }, { id: "q3", packageId: "a", sentPackageId: "b" }, { id: "q4", packageId: "zz" }];
    expect(supQueries("x1", ps, qs).map((q) => q.id)).toEqual(["q1", "q2"]);
    expect(supQueries("x2", ps, qs)).toEqual([]);
    expect(supWentOut(2, 1)).toBe("queries went out with it, 1 asked for more");
    expect(supWentOut(1, 0)).toBe("query went out with it, 0 asked for more");
  });
});

describe("ticking packages", () => {
  const L = [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Pitch sheet" }];
  const Q = (id: string, extraIds: string[] | undefined, more: Partial<SubmissionPackage> = {}) =>
    ({ id, extraIds, status: "Active", queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "", otherMaterials: undefined, ...more }) as unknown as SubmissionPackage;
  it("offers a package's live ones; a sent one is shown ticked as it went and cannot change; retired ones are not offered", () => {
    const ps = [Q("a", ["x1"]), Q("b", undefined, { firstSentAt: "2026-11-01" } as Partial<SubmissionPackage>), Q("c", ["x1"], { status: "Retired" } as Partial<SubmissionPackage>)];
    expect(supOffered(ps).map((p) => [p.id, isSentPkg(p)])).toEqual([["a", false], ["b", true]]);
  });
  it("writes only the unsent packages whose ticks changed, or that tick it when its name changed, with the names mirror", () => {
    const ps = [Q("a", ["x1"]), Q("b", ["x2"]), Q("c", ["x1", "x2"], { firstSentAt: "2026-11-01" } as Partial<SubmissionPackage>), Q("d", undefined)];
    const renamed = [{ id: "x1", name: "Short bio" }, L[1]];
    const plan = supPackagePlan("x1", new Set(["b", "c", "d"]), ps, renamed, true);
    expect(plan.map((u) => u.id)).toEqual(["a", "b", "d"]);
    expect(plan[0].next).toEqual({ extraIds: [], otherMaterials: "" });
    expect(plan[1].next).toEqual({ extraIds: ["x1", "x2"], otherMaterials: "Short bio, Pitch sheet" });
    expect(plan[2].next).toEqual({ extraIds: ["x1"], otherMaterials: "Short bio" });
    expect(plan[1].prev).toEqual({ extraIds: ["x2"], otherMaterials: "" });
    expect(supPackagePlan("x1", new Set(["a"]), ps, L, false)).toEqual([]);
  });
});

describe("one name, one material", () => {
  it("refuses a name another material already has (any case), as extraNamed keeps the list; its own name is fine", () => {
    const L = [{ id: "x1", name: "Author bio" }, { id: "x2", name: "Pitch sheet" }];
    expect(supNameTaken(" author BIO ", null, L)).toBe(true);
    expect(supNameTaken("Author bio", "x1", L)).toBe(false);
    expect(supNameTaken("Pitch sheet", "x1", L)).toBe(true);
    expect(supNameTaken("Synopsis notes", null, L)).toBe(false);
    expect(SUP_ERR_TAKEN).toBe("You already have one with that name.");
  });
});
