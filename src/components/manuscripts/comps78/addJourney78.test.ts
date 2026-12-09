/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 3 — Add a comp is a new presentation over the SAME form (CompForm `useCompForm`), so a full
 * run gives the same stored comp the old drawer did. This repo's tests run in node (no jsdom), so the comparison is made
 * where the draft is built: `saveDraftOf`, the one builder the hook's `save` calls for the drawer and the journey alike.
 *   1  a full run's fields (every step filled, as the journey's chips and inputs fill them) give the draft field for field
 *   2  that comp, opened in the edit drawer (`fieldsOf`) and saved unchanged, is the same draft: nothing is lost or
 *      re-read differently between the journey's add and the drawer's edit
 *   3  a title-only run (Skip, Skip) stores the title and the source, and the type unless it is a book
 *   4  the journey writes no field the drawer cannot (source), builds no draft of its own, and hands the page only the
 *      hook's draft; the drawer has no add path left
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalizeComp } from "../../../lib/comps";
import { fieldsOf, saveDraftOf, type Fields } from "../CompForm";

const BLANK: Fields = fieldsOf(undefined);
/** every step of the journey filled, the way its chips and inputs set the hook's fields */
const FULL: Fields = {
  ...BLANK, media: "book", title: "  The Tidewater Line ", who: "R. Okafor", pub: "Harvill", year: "2021",
  age: "Adult", genre: "literary-fiction", period: "Contemporary", kind: "Coastal", country: "Ireland", words: "88,000",
  fame: "mid", tags: ["Premise", "Voice"],
};

describe("Add a comp (v78) · the draft is the drawer's", () => {
  it("1 · a full run: every field, as the drawer would save it", () => {
    expect(saveDraftOf(FULL)).toEqual({
      title: "The Tidewater Line", author: "R. Okafor", publisher: "Harvill", year: 2021, media: "book",
      matchAxis: "Premise · Voice", note: undefined,
      genre: "literary-fiction", ageCategory: "Adult", wordCount: 88000, period: "Contemporary", settingCountry: "Ireland",
      settingKind: "Coastal", fame: "mid", shares: undefined, coverUrl: undefined,
    });
  });
  it("2 · added by the journey, then opened in the edit drawer and saved unchanged: the same comp", () => {
    const added = normalizeComp({ ...saveDraftOf(FULL), source: "user" });
    const edited = normalizeComp({ ...saveDraftOf(fieldsOf(added), { initial: added }), source: "user" });
    expect(edited).toEqual(added);
  });
  it("2 · the same for a film (no age category or length, whatever was typed before the type changed)", () => {
    const film: Fields = { ...FULL, media: "film", title: "Last Crossing", who: "dir. Tom Arden", pub: "Film4", year: "2023" };
    const d = saveDraftOf(film);
    expect([d.ageCategory, d.wordCount]).toEqual([undefined, undefined]);
    const added = normalizeComp({ ...d, source: "user" });
    expect(normalizeComp({ ...saveDraftOf(fieldsOf(added), { initial: added }), source: "user" })).toEqual(added);
  });
  it("3 · a title only (Skip, Skip): the title and the source; the type only when it is not a book (book is the default)", () => {
    const book = normalizeComp({ ...saveDraftOf({ ...BLANK, title: "Night Owls" }), source: "user" });
    expect(Object.keys(book).sort()).toEqual(["source", "title"]);
    const film = normalizeComp({ ...saveDraftOf({ ...BLANK, media: "film", title: "Night Owls" }), source: "user" });
    expect(film).toEqual({ title: "Night Owls", media: "film", source: "user" });
  });
});

describe("Add a comp (v78) · one form, two presentations (source)", () => {
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const journey = strip(readFileSync(new URL("./CompAddJourney78.tsx", import.meta.url), "utf8"));
  const form = strip(readFileSync(new URL("../CompForm.tsx", import.meta.url), "utf8"));
  const drawer = strip(readFileSync(new URL("../comps25/CompDrawer.tsx", import.meta.url), "utf8"));
  const keysSet = (src: string) => new Set([...src.matchAll(/set\(\{\s*(\w+):/g)].map((m) => m[1]));
  it("4 · every field the journey sets is one the drawer's form sets", () => {
    const j = keysSet(journey), d = keysSet(form);
    expect(j.size).toBeGreaterThanOrEqual(10);
    expect([...j].filter((k) => !d.has(k))).toEqual([]);
  });
  it("4 · the journey builds no draft of its own: it saves through the hook and passes the hook's draft on", () => {
    expect(journey).toContain("useCompForm(");
    expect(journey).toMatch(/onSave: \(draft, o\) => \{[\s\S]*?p\.onAdd\(draft, \{ cover: o\.cover \}\)/);
    expect(journey).toContain("form.save({ force: forced })");
    for (const no of ["normalizeComp", "withCompAdded", "saveDraftOf", "updateManuscript"]) expect(journey).not.toContain(no);
  });
  it("4 · the drawer only edits: no add mode, no Add and add another, no explainer", () => {
    expect(drawer).not.toMatch(/mode: "add"|onAdd|again/);
    expect(drawer).toContain('mode: "edit"');
    expect(form).not.toMatch(/Add and add another|CompExplainer|startsOpen|onCleared/);
  });
});
