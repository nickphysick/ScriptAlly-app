/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 — the page's words, the shelves' order, folding per writer, and the desktop redirects.
 */
import { describe, it, expect } from "vitest";
import {
  ADD_MENU, LIBRARY_PATH, compByLine, compCardExtra, letterCardExtra, letterCardSub, synCardExtra, SHELF_ADD, SHELF_NAME, SHELF_WHAT, SHELVES, HEADER_LINE, libraryRedirectFor, shelfOfHash, shelfPath, shelfTabStep, shelfTabId, shelfPanelId, DEFAULT_SHELF,
} from "./materialsLibrary";
import { byLine57 } from "../components/manuscripts/comps57/CompCard57";

describe("the Materials page", () => {
  it("has four shelves in the reference's order, with its words", () => {
    expect(SHELVES).toEqual(["letters", "comps", "synopses", "supplementary"]);
    expect(SHELVES.map((k) => SHELF_NAME[k])).toEqual(["Query letters", "Comparable titles", "Synopses", "Supplementary materials"]);
    expect(SHELVES.map((k) => SHELF_ADD[k])).toEqual(["New letter", "Add a comparable title", "New synopsis", "Add supplementary material"]);
    expect(SHELF_WHAT.supplementary).toBe("Anything else an agent asks for, like an author bio or a chapter outline.");
    expect(SHELVES.map((k) => ADD_MENU[k])).toHaveLength(4);
    expect(HEADER_LINE).toBe("Your query letters, comparable titles, synopses and supplementary materials, kept by type");
  });
  it("tabs: Query letters by default; Left and Right wrap, Home and End go to the ends; a tab names its panel", () => {
    expect(DEFAULT_SHELF).toBe("letters");
    expect(shelfTabStep("letters", "ArrowRight")).toBe("comps");
    expect(shelfTabStep("supplementary", "ArrowRight")).toBe("letters");
    expect(shelfTabStep("letters", "ArrowLeft")).toBe("supplementary");
    expect(shelfTabStep("synopses", "Home")).toBe("letters");
    expect(shelfTabStep("comps", "End")).toBe("supplementary");
    expect(shelfTabStep("comps", "ArrowDown")).toBeNull();
    expect([shelfTabId("comps"), shelfPanelId("comps")]).toEqual(["msh-tab-comps", "shelf-comps"]);
  });
  it("reads a shelf from the hash", () => {
    expect(shelfOfHash("#letters")).toBe("letters");
    expect(shelfOfHash("#supplementary")).toBe("supplementary");
    expect(shelfOfHash("#versions")).toBeNull();
    expect(shelfOfHash("")).toBeNull();
  });
  it("sends the three old addresses to their shelves, keeping every deep link", () => {
    expect(libraryRedirectFor("/materials/letters", "")).toBe(`${LIBRARY_PATH}#letters`);
    expect(libraryRedirectFor("/materials/synopses", "")).toBe(`${LIBRARY_PATH}#synopses`);
    expect(libraryRedirectFor("/manuscripts/comps", "")).toBe(`${LIBRARY_PATH}#comps`);
    expect(libraryRedirectFor("/materials/synopses", "?syn=s1")).toBe(`${LIBRARY_PATH}?syn=s1#synopses`);
    expect(libraryRedirectFor("/materials/synopses", "?new=1")).toBe(`${LIBRARY_PATH}?new=synopses#synopses`);
    expect(libraryRedirectFor("/materials/letters/", "")).toBe(`${LIBRARY_PATH}#letters`);
    expect(libraryRedirectFor("/materials", "")).toBeNull();
    expect(libraryRedirectFor("/manuscripts", "")).toBeNull();
    expect(libraryRedirectFor(LIBRARY_PATH, "")).toBeNull();
    expect(shelfPath("comps")).toBe("/materials/library#comps");
  });
});

describe("the cards' words", () => {
  it("say what each item has done, from the numbers its page already derives", () => {
    expect(letterCardSub(14, 3)).toBe("14 queries · 3 asked for more");
    expect(letterCardSub(1, 0)).toBe("1 query · 0 asked for more");
    expect(letterCardSub(0, 0)).toBe("Not sent yet");
    expect(letterCardExtra(["The Salt Path", "Normal People"])).toBe("Mentions The Salt Path, Normal People");
    expect(letterCardExtra([])).toBe("No comparable titles in this one");
    expect(compCardExtra(5, 10, 2)).toBe("Shares 5 of 10 with your manuscript · in 2 letters");
    expect(compCardExtra(3, 8, 1)).toBe("Shares 3 of 8 with your manuscript · in 1 letter");
    expect(compCardExtra(0, 10, 0)).toBe("Shares 0 of 10 with your manuscript · not in a letter yet");
    expect(synCardExtra(2, 1)).toBe("Goes out in 2 packages · sent with 1 query");
    expect(synCardExtra(0, 0)).toBe("Goes out in 0 packages · sent with 0 queries");
    expect(compByLine("Raynor Winn", 2018)).toBe("Raynor Winn · 2018");
    expect(compByLine(" ", undefined)).toBe("");
    for (const [a, y] of [["Raynor Winn", 2018], ["", 2001], [" Ann ", undefined], [undefined, undefined]] as const) expect(compByLine(a, y)).toBe(byLine57(a, y));
  });
});
