/**
 * Comparable titles v46 — the manuscript and the comps the unit tests and the page harness share
 * (tests/e2e/seedComps46.mjs writes the same details, field for field).
 */
import type { CompTitle } from "../types";
import type { MatchBook } from "./compMatch";

export const NOW = 2026;
export const MS46: MatchBook = {
  title: "Murphy’s Day Out", genre: "literary-fiction", subGenres: ["crime"], ageCategory: "Adult", wordCount: 92000,
  period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal",
};
export const comp = (c: Partial<CompTitle>): CompTitle => ({ title: "T", year: 2024, ...c });

/** the harness's comps, field for field */
export const SEEDED: Record<string, CompTitle> = {
  tidewater: comp({ title: "The Tidewater Line", year: 2021, genre: "literary-fiction", ageCategory: "Adult", wordCount: 88000, period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal", fame: "mid", shares: { readership: true, premise: true, voice: true, themes: true } }),
  crossing: comp({ title: "Last Crossing", media: "film", year: 2023, genre: "crime", period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal", fame: "mid", shares: { premise: true, tone: true, themes: true } }),
  bright: comp({ title: "Bright Water", year: 2024, ageCategory: "Adult", period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal", fame: "mid", shares: { tone: true, themes: true } }),
  kestrel: comp({ title: "Kestrel Hour", year: 2019, genre: "literary-fiction", ageCategory: "Adult", wordCount: 101000, period: "Contemporary", settingCountry: "Sweden", settingKind: "Rural", fame: "mid", shares: { voice: true } }),
  salt: comp({ title: "Salt Road", year: 2023, genre: "crime", ageCategory: "Adult", wordCount: 95000, period: "Contemporary", settingCountry: "Ireland", settingKind: "Coastal", fame: "big", shares: { premise: true, tone: true } }),
  blank: comp({ title: "Blank", year: 2024 }),
};

