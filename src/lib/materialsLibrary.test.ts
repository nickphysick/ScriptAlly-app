/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 — the page's words, the shelves' order, folding per writer, and the desktop redirects.
 */
import { describe, it, expect } from "vitest";
import {
  ADD_MENU, LIBRARY_PATH, SHELF_ADD, SHELF_NAME, SHELF_WHAT, SHELVES, headerLine, libraryRedirectFor, shelfOfHash, shelfPath, shutShelvesOf, shutWrite,
} from "./materialsLibrary";

describe("the Materials page", () => {
  it("has four shelves in the reference's order, with its words", () => {
    expect(SHELVES).toEqual(["letters", "comps", "synopses", "supplementary"]);
    expect(SHELVES.map((k) => SHELF_NAME[k])).toEqual(["Query letters", "Comparable titles", "Synopses", "Supplementary materials"]);
    expect(SHELVES.map((k) => SHELF_ADD[k])).toEqual(["New letter", "Add a comparable title", "New synopsis", "Add supplementary material"]);
    expect(SHELF_WHAT.supplementary).toBe("Anything else an agent asks for, like an author bio or a chapter outline.");
    expect(SHELVES.map((k) => ADD_MENU[k])).toHaveLength(4);
    expect(headerLine("Harbour of Glass")).toBe("Everything you send alongside Harbour of Glass, by type");
  });
  it("remembers the shelves folded shut per writer, as one leaf of todoPrefs (total reader)", () => {
    expect([...shutShelvesOf(null)]).toEqual([]);
    expect([...shutShelvesOf({ todoPrefs: { materials: { shut: ["comps", "nonsense", 4] } } } as never)]).toEqual(["comps"]);
    expect(shutWrite(new Set(["supplementary", "letters"]))).toEqual({ "todoPrefs.materials.shut": ["letters", "supplementary"] });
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
