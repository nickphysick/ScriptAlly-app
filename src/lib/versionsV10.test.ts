/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { describe, expect, it } from "vitest";
import { msChips, msSide } from "./versionsV10";

describe("msChips", () => {
  it("age category, the genre's label and the words, in that order", () => {
    expect(msChips({ ageCategory: "Adult", genre: "upmarket-fiction" }, 91600)).toEqual(["Adult", "Upmarket fiction", "91,600 words"]);
  });
  it("leaves out any chip whose value is not set", () => {
    expect(msChips({ ageCategory: "", genre: "upmarket-fiction" }, null)).toEqual(["Upmarket fiction"]);
    expect(msChips({ ageCategory: "Adult", genre: "" }, 0)).toEqual(["Adult"]);
    expect(msChips({ ageCategory: " ", genre: "" }, null)).toEqual([]);
  });
});

describe("msSide", () => {
  it("the first query's day, then the total across the versions", () => {
    expect(msSide("10 Sep", 35, 5)).toEqual(["Querying since 10 Sep", "35 queries across 5 versions"]);
  });
  it("no since line while nothing has gone; singulars", () => {
    expect(msSide(null, 0, 1)).toEqual(["0 queries across 1 version"]);
    expect(msSide("2 Jan", 1, 2)).toEqual(["Querying since 2 Jan", "1 query across 2 versions"]);
  });
});
