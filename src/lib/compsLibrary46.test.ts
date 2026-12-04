/**
 * Comparable titles v46 — the library's show, group and sort (lib/compsLibrary46), and the add/edit form's matching
 * details as a draft (CompForm `detailsOf`).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { CompRow } from "./compsLibrary";
import { matchComp } from "./compMatch";
import { MS46, SEEDED } from "./compMatch.fixture";
import { filter46, groups46, showOptions, sort46, type Item46 } from "./compsLibrary46";
import { detailsOf } from "../components/manuscripts/CompForm";

const row = (key: string, index: number, comp = SEEDED[key], where: CompRow["where"] = "none"): CompRow =>
  ({ key, index, comp, kind: comp.media === "film" ? "film" : "book", ready: true, where, letters: [], packages: [], queries: [], askedForMore: 0, lastSent: null } as unknown as CompRow);
const items: Item46[] = Object.keys(SEEDED).map((k, i) => {
  const r = row(k, i);
  return { row: r, m: matchComp(r.comp, MS46, 2026), current: false };
});

describe("v46 library", () => {
  it("grouped by recommended: three headings in order, empty groups left out", () => {
    const g = groups46(sort46(items, "own"), "rec", "own");
    expect(g.map((x) => x.heading)).toEqual(["Recommended", "Need a few details before we can check them", "Not recommended"]);
    expect(g.map((x) => x.items.map((i) => i.row.key))).toEqual([["tidewater", "crossing"], ["bright", "blank"], ["kestrel", "salt"]]);
  });
  it("under Your order, Recommended runs largest share first; the others keep the writer's order", () => {
    const flipped = [...items].reverse().map((i, index) => ({ ...i, row: { ...i.row, index } }));
    const g = groups46(sort46(flipped, "own"), "rec", "own");
    /* tidewater 9/10 = .9 beats crossing 6/8 = .75 even though crossing comes first in the writer's order */
    expect(g[0].items.map((i) => i.row.key)).toEqual(["tidewater", "crossing"]);
    expect(g[2].items.map((i) => i.row.key)).toEqual(["salt", "kestrel"]);
  });
  it("not grouped: one group with no heading", () => {
    expect(groups46(items, "none", "own")).toEqual([{ key: "all", heading: null, items }]);
  });
  it("show and find narrow each other; the show menu counts", () => {
    expect(filter46(items, "rec", "").map((i) => i.row.key)).toEqual(["tidewater", "crossing"]);
    expect(filter46(items, "all", "salt").map((i) => i.row.key)).toEqual(["salt"]);
    expect(filter46(items, "rec", "salt")).toEqual([]);
    expect(showOptions(items).map((o) => [o.key, o.n])).toEqual([["all", 6], ["rec", 2], ["sent", 0], ["draft", 0], ["shelf", 6]]);
  });
  it("Shares the most: by share of what is compared, ties in the writer's order", () => {
    expect(sort46(items, "match").map((i) => i.row.key)).toEqual(["tidewater", "crossing", "salt", "bright", "kestrel", "blank"]);
  });
});

describe("v46 form: the matching details as a draft", () => {
  const base = { title: "T", who: "", pub: "", year: "", tags: [], tagText: "", note: "" };
  it("names every key, undefined when cleared, so an edit clears what was emptied", () => {
    const d = detailsOf({ ...base, media: "book", genre: "", age: "", words: "", period: "", country: " ", kind: "", fame: "" });
    expect(Object.keys(d).sort()).toEqual(["ageCategory", "coverUrl", "fame", "genre", "period", "settingCountry", "settingKind", "shares", "wordCount"]);
    expect(Object.values(d).every((v) => v === undefined)).toBe(true);
  });
  it("reads a rough word count and keeps the edited comp's shares and cover", () => {
    const d = detailsOf({ ...base, media: "book", genre: "crime", age: "Adult", words: "about 90,000", period: "Historical", country: "Wales", kind: "Rural", fame: "mid" },
      { title: "T", shares: { voice: true }, coverUrl: "https://x/y.jpg" });
    expect(d).toEqual({ genre: "crime", ageCategory: "Adult", wordCount: 90000, period: "Historical", settingCountry: "Wales", settingKind: "Rural", fame: "mid", shares: { voice: true }, coverUrl: "https://x/y.jpg" });
  });
  it("a film or TV comp saves no age category, length or cover", () => {
    const d = detailsOf({ ...base, media: "film", genre: "crime", age: "Adult", words: "90000", period: "", country: "", kind: "", fame: "" }, { title: "T", coverUrl: "https://x/y.jpg" });
    expect([d.ageCategory, d.wordCount, d.coverUrl]).toEqual([undefined, undefined, undefined]);
  });
});

describe("v46 covers (lib/compCover)", () => {
  it("a cover waiting on its Undo is deleted at once when the tab closes (pagehide), its timer cleared", () => {
    const src = readFileSync(resolve(__dirname, "../components/manuscripts/ComparableTitlesPage.tsx"), "utf8");
    expect(src).toMatch(/addEventListener\("pagehide", flush\)/);
    expect(src).toMatch(/for \(const \[url, t\] of waiting\) \{ window\.clearTimeout\(t\); void deleteCover\(url\); \}/);
    /* registered above the signed-out early return, so it is a hook every render reaches */
    expect(src.indexOf('addEventListener("pagehide"')).toBeLessThan(src.indexOf("if (!currentUser) return null;"));
  });
  it("the thumbnail is 240 wide, keeps the picture's shape, and lives under the writer's own folder", async () => {
    const { COVER_WIDTH, COVER_MAX_BYTES, coverHeight, coverPath, uploadCover, COVER_TOO_BIG } = await import("./compCover");
    expect([COVER_WIDTH, COVER_MAX_BYTES]).toEqual([240, 102400]);
    expect(coverHeight(1600, 2400)).toBe(360);
    expect(coverPath("u1", "cv_x")).toBe("users/u1/compCovers/cv_x.jpg");
    /* the rules' cap and the client's are the same number */
    for (const f of ["storage.rules", "storage.dev.rules"]) expect(readFileSync(resolve(__dirname, "../..", f), "utf8")).toContain("request.resource.size < 100 * 1024");
    /* exactly 100 KB is refused too: storage.rules allows under 100 KB (`size < 100 * 1024`); refused before anything is sent, so no Firebase is started */
    await expect(uploadCover("u1", new Blob([new Uint8Array(COVER_MAX_BYTES)]))).rejects.toThrow(COVER_TOO_BIG);
  });
});
