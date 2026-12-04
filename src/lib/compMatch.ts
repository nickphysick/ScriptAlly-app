/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 (design-refs/comps-v46/comparable-titles-v46.html, `match()`): what a comp shares with the
 * manuscript, and whether it passes the key checks that make it recommended. Pure: every figure on the page, in the
 * drawer and in the add/edit drawer's live line comes from `matchComp`, and nothing is stored.
 *
 * WHAT IS COMPARED ("Shares x of y"):
 *   · against the manuscript: genre, age category (books only), length (books only), period, setting;
 *   · the writer's own calls: readership, premise, voice, tone, themes.
 *   So a book is "of 10", a film or TV "of 8" (`media: "other"` reads as a film, as `kindOf` draws it).
 * ⚠️ A FIELD NOT FILLED IN ON EITHER SIDE IS NOT SHARED.
 *   · genre: the comp's equals the manuscript's main genre or one of its "also fits" genres (stored ids normalised);
 *   · length: the comp's word count within 25% of the manuscript's, either side;
 *   · setting: the country matches (ignoring case) OR the kind of place matches.
 *
 * THE KEY CHECKS (every one must pass to be recommended): same genre; same age category (books only); came out in the
 * last five years (`now - year <= 5`); `fame` is "mid"; shares at least half.
 * ⚠️ THREE OUTCOMES: "miss" when a filled-in check fails (it wins); else "needs" when genre, age category (books) or
 *    fame is not filled in; else "rec". While any key detail is missing, "shares at least half" is never a failure.
 * ⚠️ A COMP WITH NO YEAR NEEDS ITS YEAR: "last five years" cannot be checked, so the year joins genre, age and fame as a
 *    detail not filled in ("Needs its year"). The reference never meets it (its comps always have a year); the app's
 *    year is optional. An addition to the brief, listed for Nick in reports/comps-v46/REPORT.md.
 */
import type { CompFame, CompShares, CompTitle, Manuscript, SettingKind, StoryPeriod } from "../types";
import { kindOf } from "./compsLibrary";
import { genreDisplay, normaliseStoredGenre } from "./genres";
import { normaliseAgeCategory } from "./ageCategories";

/** The manuscript side of the match: the fields the Edit details drawer holds. */
export type MatchBook = Pick<Manuscript, "title" | "genre" | "ageCategory" | "wordCount"> &
  Partial<Pick<Manuscript, "subGenres" | "period" | "settingCountry" | "settingKind">>;

/** The comp side: a stored comp, or the add/edit drawer's draft. */
export type MatchComp = Pick<CompTitle, "media" | "year" | "genre" | "ageCategory" | "wordCount" | "period" | "settingCountry" | "settingKind" | "fame" | "shares">;

export type MatchKey = "genre" | "age" | "length" | "period" | "setting" | keyof CompShares;
/** The five writer's calls with their headings, in the drawer's order. */
export const JUDGED: readonly { k: keyof CompShares; label: string }[] = [
  { k: "readership", label: "Readership" },
  { k: "premise", label: "Premise" },
  { k: "voice", label: "Voice" },
  { k: "tone", label: "Tone" },
  { k: "themes", label: "Themes" },
];

export interface MatchItem {
  k: MatchKey;
  /** the heading ("Genre", "Length", "Voice") — also the pill's words */
  label: string;
  ok: boolean;
  /** the drawer's second line ("Both literary fiction"); "" for the writer's calls */
  text: string;
  /** checked against the manuscript (true) or the writer's own call (false) */
  auto: boolean;
  /** the comp's side is not filled in */
  empty: boolean;
}

export type KeyCheckKey = "genre" | "age" | "recent" | "fame" | "half";
export interface KeyCheck {
  k: KeyCheckKey;
  /** the drawer's line ("Same genre as your book") */
  label: string;
  ok: boolean;
  /** a key detail not filled in (genre, age category, fame) */
  un: boolean;
  /** the drawer's second line */
  text: string;
  /** the card's reason when this is the one failure ("A different genre") */
  why: string;
}

/** A pill in the key row: solid navy with a tick when it passes, outlined with a dash when it fails. */
export interface KeyPill { k: Exclude<KeyCheckKey, "half">; ok: boolean; label: string }

export type MatchStatus = "rec" | "needs" | "miss";
export interface CompMatch {
  book: boolean;
  items: MatchItem[];
  n: number;
  of: number;
  keys: KeyCheck[];
  /** key details not filled in, in check order */
  un: KeyCheck[];
  /** filled-in key checks that fail */
  miss: KeyCheck[];
  /** the key row's pills (a detail not filled in shows none) */
  keyPills: KeyPill[];
  /** the other things it shares, as pills, in the card's order */
  sharePills: MatchItem[];
  status: MatchStatus;
}

export const RECENT_YEARS = 5;
export const LENGTH_SPREAD = 0.25;
export const NOT_FILLED = "Not filled in";
export const NOT_FILLED_YOURS = "Not filled in for your book";
export const FAME_WORDS: Record<CompFame, string> = {
  low: "Few people have heard of it",
  mid: "It did well",
  big: "It’s a household name",
};
/** What a missing key detail is called on the card ("Needs its genre") and in the drawer. */
export const NEEDS_WORDS: Record<"genre" | "age" | "recent" | "fame", string> = {
  genre: "its genre",
  age: "its age category",
  recent: "its year",
  fame: "how well known it is",
};
type NeedKey = keyof typeof NEEDS_WORDS;
/** The other pills, by heading, in this order (genre and age live in the key row). */
const PILL_ORDER: readonly MatchKey[] = ["readership", "premise", "voice", "tone", "themes", "setting", "period", "length"];

const low = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
const words = (n: number): string => n.toLocaleString("en-GB");
const same = (a?: string | null, b?: string | null): boolean => !!a?.trim() && !!b?.trim() && a.trim().toLowerCase() === b.trim().toLowerCase();
/** "the UK" reads better than "UK" mid-sentence */
const place = (p: string): string => (/^(UK|US|USA)$/i.test(p.trim()) ? `the ${p.trim()}` : p.trim());

/** The manuscript's genres as stored ids: the main one first, then the "also fits" ones. */
export function bookGenres(ms: MatchBook): string[] {
  return [ms.genre, ...(ms.subGenres ?? [])].map((g) => (g ?? "").trim()).filter(Boolean).map((g) => normaliseStoredGenre(g));
}

/** Within 25% of the manuscript's word count, either side; false when either is missing. */
export function lengthShared(comp?: number, mine?: number): boolean {
  if (!comp || !mine || comp <= 0 || mine <= 0) return false;
  return Math.abs(comp - mine) / mine <= LENGTH_SPREAD;
}

export function matchComp(c: MatchComp, ms: MatchBook, now: number): CompMatch {
  const book = kindOf(c) === "book";
  const items: MatchItem[] = [];
  const add = (k: MatchKey, label: string, ok: boolean, text: string, auto: boolean, empty: boolean) => items.push({ k, label, ok, text, auto, empty });

  /* genre */
  const genres = bookGenres(ms);
  const mainG = genres[0] ?? null;
  const cg = c.genre?.trim() ? normaliseStoredGenre(c.genre.trim()) : null;
  const gOK = !!cg && genres.includes(cg);
  const gWord = (id: string) => genreDisplay(id);
  add("genre", "Genre", gOK,
    !cg ? NOT_FILLED : !mainG ? NOT_FILLED_YOURS
      : cg === mainG ? `Both ${low(gWord(mainG))}`
        : gOK ? `${gWord(cg)}, one of your book’s genres` : `${gWord(cg)}. Yours is ${low(gWord(mainG))}`,
    true, !cg);

  /* age category (books only) */
  const myAge = normaliseAgeCategory(ms.ageCategory) ?? (ms.ageCategory?.trim() || null);
  const cAge = c.ageCategory?.trim() ? (normaliseAgeCategory(c.ageCategory) ?? c.ageCategory.trim()) : null;
  const ageOK = book && !!cAge && !!myAge && cAge === myAge;
  if (book) {
    add("age", "Age category", ageOK,
      !cAge ? NOT_FILLED : !myAge ? NOT_FILLED_YOURS : ageOK ? `Both ${low(cAge)}` : `${cAge}. Yours is ${low(myAge)}`,
      true, !cAge);
  }

  /* length (books only) */
  if (book) {
    const near = lengthShared(c.wordCount, ms.wordCount);
    add("length", "Length", near,
      !c.wordCount ? NOT_FILLED : !(ms.wordCount > 0) ? `About ${words(c.wordCount)} words. ${NOT_FILLED_YOURS}`
        : `About ${words(c.wordCount)} words. ${near ? "Yours is close, at " : "Yours is "}${words(ms.wordCount)}`,
      true, !c.wordCount);
  }

  /* period */
  const pOK = !!c.period && !!ms.period && c.period === ms.period;
  add("period", "Period", pOK,
    !c.period ? NOT_FILLED : !ms.period ? NOT_FILLED_YOURS : pOK ? `Both ${low(c.period)}` : `${c.period}. Yours is ${low(ms.period)}`,
    true, !c.period);

  /* setting: the country OR the kind of place */
  const sp = same(c.settingCountry, ms.settingCountry);
  const sk = !!c.settingKind && !!ms.settingKind && c.settingKind === ms.settingKind;
  const cHas = !!c.settingCountry?.trim() || !!c.settingKind;
  const myHas = !!ms.settingCountry?.trim() || !!ms.settingKind;
  add("setting", "Setting", sp || sk, settingText(c, ms, sp, sk, cHas, myHas), true, !cHas);

  /* the writer's own calls */
  for (const j of JUDGED) add(j.k, j.label, c.shares?.[j.k] === true, "", false, false);

  const n = items.filter((x) => x.ok).length;
  const of = items.length;

  /* the key checks */
  const keys: KeyCheck[] = [];
  keys.push({ k: "genre", label: "Same genre as your book", ok: gOK, un: !cg, text: cg ? gWord(cg) : NOT_FILLED, why: "A different genre" });
  if (book) keys.push({ k: "age", label: "Same age category", ok: ageOK, un: !cAge, text: cAge ?? NOT_FILLED, why: "A different age category" });
  const hasYear = typeof c.year === "number" && Number.isFinite(c.year);
  keys.push({
    k: "recent", label: "Came out in the last five years", ok: hasYear && now - (c.year as number) <= RECENT_YEARS, un: !hasYear,
    text: hasYear ? String(c.year) : NOT_FILLED, why: `Came out in ${c.year}`,
  });
  keys.push({
    k: "fame", label: "Did well, without being a household name", ok: c.fame === "mid", un: !c.fame,
    text: c.fame === "big" ? "You said it’s a household name" : c.fame === "low" ? "You said few people have heard of it" : c.fame ? "You said it did well" : NOT_FILLED,
    why: c.fame === "big" ? "A household name" : "Not well known enough",
  });
  keys.push({ k: "half", label: "Shares at least half", ok: n * 2 >= of, un: false, text: `${n} of ${of}`, why: "Shares too little" });

  const un = keys.filter((k) => k.un);
  const miss = keys.filter((k) => !k.ok && !k.un && !(un.length && k.k === "half"));

  const keyPills: KeyPill[] = [];
  if (cg) keyPills.push({ k: "genre", ok: gOK, label: "Genre" });
  if (book && cAge) keyPills.push({ k: "age", ok: ageOK, label: "Age category" });
  if (hasYear) {
    const recent = keys.find((k) => k.k === "recent")!.ok;
    keyPills.push({ k: "recent", ok: recent, label: recent ? "Last five years" : "Over five years old" });
  }
  if (c.fame) keyPills.push({ k: "fame", ok: c.fame === "mid", label: c.fame === "big" ? "Household name" : c.fame === "low" ? "Little known" : "Did well" });

  const sharePills = PILL_ORDER.map((k) => items.find((x) => x.k === k)).filter((x): x is MatchItem => !!x && x.ok);

  return { book, items, n, of, keys, un, miss, keyPills, sharePills, status: miss.length ? "miss" : un.length ? "needs" : "rec" };
}

function settingText(c: MatchComp, ms: MatchBook, sp: boolean, sk: boolean, cHas: boolean, myHas: boolean): string {
  if (!cHas) return NOT_FILLED;
  if (!myHas) return NOT_FILLED_YOURS;
  const cKind = c.settingKind ? low(c.settingKind) : null;
  const myKind = ms.settingKind ? low(ms.settingKind) : null;
  const cCountry = c.settingCountry?.trim() || null;
  const myCountry = ms.settingCountry?.trim() || null;
  if (sp && sk) return `Both ${myKind}, both set in ${place(myCountry!)}`;
  if (sp) return `Both set in ${place(myCountry!)}`;
  if (sk) return cCountry ? `Both ${myKind}. This one is set in ${place(cCountry)}` : `Both ${myKind}`;
  const theirs = [c.settingKind ?? null, cCountry ? `set in ${place(cCountry)}` : null].filter(Boolean).join(", ");
  const yours = [myKind, myCountry ? `set in ${place(myCountry)}` : null].filter(Boolean).join(", ");
  return `${theirs.charAt(0).toUpperCase()}${theirs.slice(1)}. Yours is ${yours}`;
}

/** The verdict line's words (the card, the drawer, the podium and the live line). */
export function verdictWords(m: CompMatch): string {
  if (m.status === "rec") return m.book ? "Recommended" : "Recommended, alongside a book";
  if (m.status === "needs") return m.un.length === 1 ? `Needs ${NEEDS_WORDS[m.un[0].k as NeedKey]}` : "Needs a few details";
  return m.miss.length === 1 ? m.miss[0].why : `Misses ${m.miss.length} key checks`;
}

/** The drawer's closing line under the key checks. */
export function verdictEnd(m: CompMatch): string {
  if (m.status === "rec") {
    return `It passes ${m.keys.length === 5 ? "all five" : "all four"} key checks, so it’s one we’d recommend using${m.book ? "." : ", as long as a book sits beside it in the letter. Agents like to see at least one."}`;
  }
  if (m.status === "needs") {
    const names = m.un.map((k) => NEEDS_WORDS[k.k as NeedKey]);
    const list = names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
    return `Tell us ${list} and we can check it properly.`;
  }
  return `A comp has to pass every key check to be recommended. This one misses ${m.miss.length === 1 ? "one" : m.miss.length}.`;
}

/** The share of what is compared, for "Shares the most" and the Recommended group's order. */
export const shareRatio = (m: Pick<CompMatch, "n" | "of">): number => (m.of ? m.n / m.of : 0);

export type { CompFame, SettingKind, StoryPeriod };
