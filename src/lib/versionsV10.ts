/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v10 (design-refs/versions-v10.html) — the wide manuscript card's words. Pure: the page hands in what it
 * already derives (the in-use version's words, the first query's day, each column's listed count) and gets back the
 * chips and the lines on the right.
 *
 * ⚠️ A CHIP WHOSE VALUE IS NOT SET IS LEFT OUT, never printed as a blank or a placeholder.
 * ⚠️ THE TOTAL IS THE SUM OF THE COLUMNS' OWN "{n} queries" (Withdrawn left out, as each column's list is), over the
 *    live versions only, so the card and the columns can never disagree.
 */
import type { Manuscript } from "../types";
import { genreDisplay, type PersonalGenre } from "./genres";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Age category, genre and "{words} words", in that order; each left out when it isn't set. */
export function msChips(ms: Pick<Manuscript, "ageCategory" | "genre">, words: number | null, personal: PersonalGenre[] = []): string[] {
  const age = (ms.ageCategory ?? "").trim();
  const genre = (ms.genre ?? "").trim();
  return [age, genre ? genreDisplay(genre, personal) : "", words && words > 0 ? `${words.toLocaleString("en-GB")} words` : ""].filter(Boolean);
}

/** The right-hand lines: "Querying since {day}" (left out while nothing has gone) and "{n} queries across {n} versions". */
export function msSide(since: string | null, queries: number, versions: number): string[] {
  return [since ? `Querying since ${since}` : "", `${plural(queries, "query", "queries")} across ${plural(versions, "version", "versions")}`].filter(Boolean);
}
