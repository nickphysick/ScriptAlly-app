/**
 * Comparable titles v46 — L1 and L2 (unit): `matchComp` (lib/compMatch.ts).
 *
 * L1: the "x of y" and the outcome for each comp the page harness seeds (tests/e2e/seedComps46.mjs uses the same
 *     details), and for a book with every matching field empty.
 * L2: "also fits" counts as the genre; length at 24% and 26% either side; setting on the country only and on the kind
 *     only; a year exactly five years back passes and six fails.
 */
import { describe, expect, it } from "vitest";
import type { CompTitle } from "../types";
import { lengthShared, matchComp, verdictWords, type MatchBook } from "./compMatch";
import { MS46, NOW, SEEDED, comp } from "./compMatch.fixture";

describe("L1 · the x of y and the outcome for each seeded comp", () => {
  const cases: [keyof typeof SEEDED, number, number, string, string][] = [
    ["tidewater", 9, 10, "rec", "Recommended"],
    ["crossing", 6, 8, "rec", "Recommended, alongside a book"],
    ["bright", 5, 10, "needs", "Needs its genre"],
    ["kestrel", 5, 10, "miss", "Came out in 2019"],
    ["salt", 7, 10, "miss", "A household name"],
    ["blank", 0, 10, "needs", "Needs a few details"],
  ];
  for (const [k, n, of, status, words] of cases) {
    it(`${SEEDED[k].title}: shares ${n} of ${of}, ${status} — “${words}”`, () => {
      const m = matchComp(SEEDED[k], MS46, NOW);
      expect([m.n, m.of, m.status, verdictWords(m)]).toEqual([n, of, status, words]);
    });
  }
  it("the population is non-zero and covers all three outcomes", () => {
    const st = new Set(Object.values(SEEDED).map((c) => matchComp(c, MS46, NOW).status));
    expect([...st].sort()).toEqual(["miss", "needs", "rec"]);
  });
  it("a book with every matching field empty: nothing shared, three details missing, no key pill, no share pill", () => {
    const m = matchComp({ title: "Empty" } as CompTitle, MS46, NOW);
    expect(m.n).toBe(0);
    /* no year either: the year joins the details not filled in (compMatch's header) */
    expect(m.un.map((k) => k.k)).toEqual(["genre", "age", "recent", "fame"]);
    expect(m.miss).toEqual([]);
    expect(m.status).toBe("needs");
    expect(verdictWords(m)).toBe("Needs a few details");
    expect(m.keyPills).toEqual([]);
    expect(m.sharePills).toEqual([]);
  });
  it("while a key detail is missing, shares-at-least-half is not a failure; a filled-in failure wins over a missing detail", () => {
    /* every filled-in check passes, fame is missing, and it shares little: "needs", not "Shares too little" */
    const m = matchComp(comp({ year: 2024, genre: "crime", ageCategory: "Adult" }), MS46, NOW);
    expect(m.n * 2 < m.of).toBe(true);
    expect([m.status, verdictWords(m)]).toEqual(["needs", "Needs how well known it is"]);
    /* a filled-in failure beside a missing detail: "miss", and half is still not counted */
    const m1 = matchComp(comp({ year: 2010, genre: "fantasy", ageCategory: "Adult" }), MS46, NOW);
    expect(m1.miss.map((k) => k.k)).toEqual(["genre", "recent"]);
    expect([m1.status, verdictWords(m1)]).toEqual(["miss", "Misses 2 key checks"]);
    const m2 = matchComp(comp({ year: 2010, genre: "fantasy", ageCategory: "Adult", fame: "low" }), MS46, NOW);
    expect(verdictWords(m2)).toBe("Misses 4 key checks");
    expect(verdictWords(matchComp(comp({ title: "No year", genre: "crime", ageCategory: "Adult", fame: "mid", year: undefined }), MS46, NOW))).toBe("Needs its year");
  });
  it("pills: the key row in check order with failing ones outlined, then the shares in the card's order", () => {
    const m = matchComp(SEEDED.kestrel, MS46, NOW);
    expect(m.keyPills.map((p) => [p.label, p.ok])).toEqual([["Genre", true], ["Age category", true], ["Over five years old", false], ["Did well", true]]);
    expect(m.sharePills.map((p) => p.label)).toEqual(["Voice", "Period", "Length"]);
    expect(matchComp(SEEDED.salt, MS46, NOW).keyPills.map((p) => p.label)).toContain("Household name");
  });
});

describe("L2 · the edges", () => {
  it("genre: an “also fits” genre counts, a third genre does not", () => {
    expect(matchComp(comp({ genre: "crime" }), MS46, NOW).items.find((i) => i.k === "genre")!.ok).toBe(true);
    expect(matchComp(comp({ genre: "Crime" }), MS46, NOW).items.find((i) => i.k === "genre")!.ok).toBe(true);
    expect(matchComp(comp({ genre: "fantasy" }), MS46, NOW).items.find((i) => i.k === "genre")!.ok).toBe(false);
  });
  it("length: 24% either side is shared, 26% is not", () => {
    const w = MS46.wordCount;
    expect(lengthShared(Math.round(w * 1.24), w)).toBe(true);
    expect(lengthShared(Math.round(w * 0.76), w)).toBe(true);
    expect(lengthShared(Math.round(w * 1.26), w)).toBe(false);
    expect(lengthShared(Math.round(w * 0.74), w)).toBe(false);
    expect(matchComp(comp({ wordCount: Math.round(w * 1.26) }), MS46, NOW).items.find((i) => i.k === "length")!.ok).toBe(false);
  });
  it("setting: the country alone, or the kind of place alone, is shared", () => {
    const s = (c: Partial<CompTitle>) => matchComp(comp(c), MS46, NOW).items.find((i) => i.k === "setting")!;
    expect(s({ settingCountry: "ireland" }).ok).toBe(true);
    expect(s({ settingCountry: "Ireland", settingKind: "City" }).ok).toBe(true);
    expect(s({ settingKind: "Coastal" }).ok).toBe(true);
    expect(s({ settingCountry: "Norway", settingKind: "Coastal" }).ok).toBe(true);
    expect(s({ settingCountry: "Norway", settingKind: "City" }).ok).toBe(false);
    expect(s({}).text).toBe("Not filled in");
  });
  it("a year exactly five years back passes; six fails", () => {
    const r = (year: number) => matchComp(comp({ year }), MS46, NOW).keys.find((k) => k.k === "recent")!.ok;
    expect(r(NOW - 5)).toBe(true);
    expect(r(NOW - 6)).toBe(false);
  });
  it("films and TV skip age and length: of 8", () => {
    expect(matchComp(comp({ media: "tv" }), MS46, NOW).of).toBe(8);
    expect(matchComp(comp({ media: "other" }), MS46, NOW).of).toBe(8);
    expect(matchComp(comp({}), MS46, NOW).of).toBe(10);
  });
  it("a field the manuscript has not filled in is not shared", () => {
    const bare: MatchBook = { title: "B", genre: "", ageCategory: "Adult", wordCount: 0 };
    const m = matchComp(SEEDED.tidewater, bare, NOW);
    expect(m.items.filter((i) => i.auto && i.ok).map((i) => i.k)).toEqual(["age"]);
  });
});
