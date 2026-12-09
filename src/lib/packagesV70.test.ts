/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v70 (9 Dec) — the New package journey's words and pure rules (lib/packagesV70), and the source
 * locks on its two actions in usePk62Actions (`createPackage`, `addNamed`).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as W from "./packagesV70";
import type { PackageExtra } from "../types";

const EXTRAS = [{ id: "e1", name: "Author bio" }, { id: "e2", name: "Full manuscript" }] as PackageExtra[];
const base: W.NewDraft = { name: "Standard UK", versionId: "bv1", letterId: "l1", synopsisId: null, extraIds: [], use: false };
const ACTIONS = readFileSync("src/components/packages/v62/usePk62Actions.ts", "utf8");
const body = (name: string) => {
  const i = ACTIONS.indexOf(`const ${name} = async`);
  expect(i, name).toBeGreaterThan(-1);
  return ACTIONS.slice(i, ACTIONS.indexOf("\n  };\n", i));
};

describe("packagesV70 — the words, word for word", () => {
  it("the frame and the six steps", () => {
    expect([W.J_TITLE, W.J_TITLE_2]).toEqual(["A new package.", "Let’s put it together."]);
    expect(W.STEPS.map(([, l]) => l)).toEqual(["Name", "Letter", "Sample", "Synopsis", "Supplementary", "Save"]);
  });
  it("each step's question and lines", () => {
    expect([W.NAME_Q, W.NAME_PLACEHOLDER, W.NAME_HINT]).toEqual(["What do you call it?", "e.g. Standard UK", "A name you’ll recognise when you log a query."]);
    expect([W.LETTER_Q, W.SKIP]).toEqual(["Which query letter goes with it?", "Skip for now"]);
    expect([W.VERSION_Q, W.versionLine(2, "84,000 words"), W.versionLine(0, null)]).toEqual(["Which version is the sample taken from?", "Version 2 · 84,000 words", "Version 0"]);
    expect([W.SYN_Q, W.SYN_HINT, W.SYN_NONE, W.SYN_NONE_LINE]).toEqual(["Which synopsis goes with this package?", "It’s sent to agents who ask for a synopsis with the query. You say whether it went each time you log one.", "None yet", "You can add one to the package later"]);
    expect(W.EXT_Q).toBe("Which supplementary materials will you send should they be requested?");
    expect(W.EXT_NOTE.join("")).toBe("Your query letter, sample and synopsis are the core. They go out with the query, and they’re what this package’s results measure. Supplementary materials only go out later, if an agent asks for more.");
    expect([W.SAVE_Q, W.RENAME, W.CHANGE, W.CORE, W.SUPP]).toEqual(["Does this look right?", "Rename", "Change", "Core materials", "Supplementary materials"]);
    expect([W.SUM_LETTER, W.SUM_SAMPLE, W.SUM_SYN, W.SUM_SUPP]).toEqual(["Query letter", "Sample taken from", "Synopsis", "Sent if an agent asks"]);
    expect([W.USE_SWITCH, W.USE_SWITCH_LINE, W.UNWRITTEN]).toEqual(["Use this package for new queries", "New queries you log will be counted against it.", "Write the letter first, then it can go out."]);
    expect([W.CANCEL, W.BACK, W.CONTINUE, W.SAVE]).toEqual(["Cancel", "Back", "Continue", "Save package"]);
  });
  it("Add new", () => {
    expect(W.ADD_LINK).toEqual({ let: "Add a new query letter", ver: "Add a new version", syn: "Add a new synopsis", ext: "Add something else" });
    expect(W.ADD_NOTE).toEqual({
      let: "It’s added to Query letters, ready for you to write.", ver: "It’s added to Versions, ready for you to fill in.",
      syn: "It’s added to your synopses, ready for you to write.", ext: "It’s kept with your materials.",
    });
    expect(W.ADDS_IN_PLACE).toEqual({ let: true, syn: true, ext: true, ver: false });
  });
  it("the stops, the failure, the toast", () => {
    expect(W.STOP_WORDS).toEqual({ name: "Give the package a name first.", version: "Pick the version the sample comes from.", letter: "It needs a query letter before it can go out." });
    expect(W.FAILED).toBe("That didn't save. Try again.");
    expect(W.savedToast("Standard UK")).toBe("Standard UK saved.");
  });
  it("ruling 2: no kind words — no \"You have {n}\" line anywhere", () => {
    const src = readFileSync("src/lib/packagesV70.ts", "utf8");
    expect(src).not.toMatch(/You have \$\{|Choose the one this package sends/);
  });
  it("no word says tap", () => {
    const all = Object.values(W).flatMap((v) => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).filter((x): x is string => typeof x === "string") : []));
    for (const v of all) expect(v, v).not.toMatch(/\btap/i);
  });
});

describe("packagesV70 — the three stops", () => {
  it("leaving a step: Name needs a name, Sample a version; nothing else stops", () => {
    expect(W.stepStop("name", { name: "  ", versionId: null })).toBe("name");
    expect(W.stepStop("name", { name: "A", versionId: null })).toBeNull();
    expect(W.stepStop("ver", { name: "A", versionId: null })).toBe("version");
    expect(W.stepStop("ver", { name: "A", versionId: "v" })).toBeNull();
    for (const k of ["let", "syn", "ext", "save"] as const) expect(W.stepStop(k, { name: "", versionId: null }), k).toBeNull();
  });
  it("saving: name, then version, then (switch on) the letter; otherwise none", () => {
    expect(W.saveStop({ ...base, name: "" , versionId: null, use: true, letterId: null })).toBe("name");
    expect(W.saveStop({ ...base, versionId: null, use: true, letterId: null })).toBe("version");
    expect(W.saveStop({ ...base, use: true, letterId: null })).toBe("letter");
    expect(W.saveStop({ ...base, use: false, letterId: null })).toBeNull();
    expect(W.saveStop({ ...base, use: true })).toBeNull();
  });
  it("the step track: never past the furthest step reached, never off Name without a name", () => {
    expect(W.canGo(3, 1, 3, "A")).toBe(true);
    expect(W.canGo(4, 1, 3, "A")).toBe(false);
    expect(W.canGo(2, 0, 3, "")).toBe(false);
    expect(W.canGo(0, 0, 3, "")).toBe(true);
  });
});

describe("packagesV70 — ruling 2: every extra its own row, arriving ticked", () => {
  it("all of the manuscript's extras start ticked; any can be unticked and ticked again", () => {
    const ids = W.startingExtras(EXTRAS);
    expect(ids).toEqual(["e1", "e2"]);
    const off = W.toggleId(ids, "e1");
    expect(off).toEqual(["e2"]);
    expect(W.toggleId(off, "e1").sort()).toEqual(["e1", "e2"]);
    expect(W.toggleId(W.toggleId(off, "e2"), "e1"), "unticking one never touches another").toEqual(["e1"]);
  });
});

describe("packagesV70 — newFields: the one write", () => {
  it("every slot present (\"\" when unfilled), the trimmed name, note absent, the icon given", () => {
    const f = W.newFields("m1", { ...base, name: "  Standard UK ", letterId: null }, EXTRAS, "box");
    expect(f).toEqual({
      manuscriptId: "m1", packageName: "Standard UK", queryLetterVersionId: "", synopsisVersionId: "", samplePagesVersionId: "",
      bookVersionId: "bv1", extraIds: [], otherMaterials: "", icon: "box",
    });
    expect(f).not.toHaveProperty("note");
  });
  it("the synopsis in its slot (\"None yet\" leaves it empty); the extras by id, their names in otherMaterials", () => {
    const f = W.newFields("m1", { ...base, synopsisId: "s1", extraIds: ["e2", "e1", "gone"] }, EXTRAS, "box");
    expect([f.synopsisVersionId, f.extraIds, f.otherMaterials]).toEqual(["s1", ["e1", "e2"], "Author bio, Full manuscript"]);
    expect(W.newFields("m1", { ...base, synopsisId: W.SYN_NONE_ID }, EXTRAS, "box").synopsisVersionId).toBe("");
  });
  it("⚠️ bookVersionId is absent, never \"\", when no version is chosen (firestore.rules: size >= 1 when present)", () => {
    expect(W.newFields("m1", { ...base, versionId: null }, EXTRAS, "box")).not.toHaveProperty("bookVersionId");
  });
  it("the synopsis never travels as an extra", () => {
    const f = W.newFields("m1", { ...base, synopsisId: "s1", extraIds: ["s1", "e1"] }, EXTRAS, "box");
    expect(f.extraIds).toEqual(["e1"]);
  });
});

describe("packagesV70 — versionOrder and makesActive (the existing rules)", () => {
  it("versionOrder: number order, not in place", () => {
    const rows = [{ id: "v3", num: 3 }, { id: "orig", num: 0 }, { id: "v1", num: 1 }];
    expect(W.versionOrder(rows).map((r) => r.id)).toEqual(["orig", "v1", "v3"]);
    expect(rows.map((r) => r.id)).toEqual(["v3", "orig", "v1"]);
  });
  const p = { id: "new", status: "Active", firstSentAt: undefined, queryLetterVersionId: "l1", bookVersionId: "bv1" } as const;
  it("switch on: useForNew's guard; switch off: only when nothing is in use", () => {
    expect(W.makesActive(true, p, "other")).toBe(true);
    expect(W.makesActive(true, p, "new")).toBe(false);
    expect(W.makesActive(false, p, null)).toBe(true);
    expect(W.makesActive(false, p, "other")).toBe(false);
    expect(W.makesActive(true, { ...p, queryLetterVersionId: "" }, null)).toBe(false);
  });
  it("a package whose letter has no text is never set in use, switch or no switch", () => {
    expect(W.makesActive(true, p, null, false)).toBe(false);
    expect(W.makesActive(false, p, null, false)).toBe(false);
    expect(W.letterWritten("")).toBe(false);
    expect(W.letterWritten("  \n")).toBe(false);
    expect(W.letterWritten("Dear agent")).toBe(true);
  });
});

describe("usePk62Actions — v70's two actions, beside the old ones", () => {
  it("createPackage: exactly one db.addPackage, of newFields' payload and nothing added to it", () => {
    const b = body("createPackage");
    expect(b.match(/db\.addPackage\(/g)?.length).toBe(1);
    expect(b).toContain("const f = newFields(msId, d, model.extras, \"box\");");
    expect(b).toContain("await db.addPackage(f);");
    expect(b).not.toMatch(/useForNew\(/);
    expect(b).toContain("makesActive(d.use, { ...f, id, status: \"Active\" }, active?.id, written)");
    expect(b).toContain("message: savedToast(f.packageName)");
  });
  it("addNamed: letters and synopses through addMaterial with a name only; extras through extraNamed; never a version", () => {
    const b = body("addNamed");
    expect(b).toContain('model.addMaterial(kind, { name: n, summary: "", text: "" })');
    expect(b).toContain("extraNamed(n, model.extras)");
    expect(b).toContain("db.updateManuscriptQuiet(msId, { extras: [...model.extras, extra] })");
    expect(b).not.toMatch(/saveVersion|writeVersionChange/);
  });
  it("create, copy, save, remove, put and useForNew are still there", () => {
    for (const n of ["create", "copy", "save", "remove", "put", "useForNew"]) body(n);
  });
});
