/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec; design-refs/submission-packages-v65) — THE PAGE'S WORDS, pure.
 * The rules, counts and verdicts stay lib/packagesV62's; the v63 words the open package keeps (the lock line, "Choose a
 * query letter", "Mentions …", "Version {n} · {words}") stay lib/packagesV63's. Everything here is new in v65.
 *
 * ⚠️ COPY SAYS ONLY WHAT THE CODE DOES. No percentages anywhere. Nothing here says "tap".
 */
import { askedOfSent } from "./packagesV63";

/* ══ the page ══ */
/** P2: the page keeps a visually hidden h1 (the card's heading is an h2) */
export const PAGE_H1 = "Submission packages";

/* ══ the header card (the explainer card, never closed on this page) ══ */
export const CARD_LABEL = "Submission packages";
export const CARD_HEADING = "Bundle your materials into a package";
export const CARD_LINE = "Then attach them to queries and see which combinations get results";
export const HOW_BUTTON = "How it works";
export const NEW_BUTTON = "+ New package";
export const FIRST_BUTTON = "+ Create your first package";

/* ══ "Your packages" ══ */
export const YOURS_HEADING = "Your packages";
export const liveLink = (n: number): string => `${n} live`;
export const retiredLink = (n: number): string => `${n} retired`;
/** the first ghost tile: a working button */
export const GHOST_NEW = "New package";
export const GHOST_NEW_LINE = "Try a different letter, version or synopsis";
/** the list fills to this many slots with ghost tiles (the first a button, the rest inert outlines) */
export const LIST_SLOTS = 3;
/** how many ghosts a live list of `n` packages draws: always the New package button, then inert outlines to three slots */
export const ghostCount = (n: number): { button: boolean; inert: number } => ({ button: true, inert: Math.max(0, LIST_SLOTS - Math.max(0, n) - 1) });

/* ══ the open package ══ */
export const GOES_HEADING = "Goes with every query";
export const ASKS_HEADING = "If the agent asks";
export const GOES_TIP = "Every query you log with this package is recorded as going out with this sample and this letter.";
export const ASKS_TIP = "These don’t go out with the query. They’re what you’ll send from this package if an agent asks to see them.";
export const TIP_LABEL = "What this means";
export const THEN = "then";
export const NOTHING_EXTRA = "Nothing extra";
export const CAME_HEADING = "What came back";
export const QUERIES_HEADING = "Queries it’s gone with";
/** before anything has gone out (the reference's plain sentence; a package with no letter keeps v63's NOT_READY_HINT) */
export const NOTHING_BACK = "Nothing’s gone out with it yet. Pick it when you log a query and the replies will show here.";
export const repliedLine = (replied: number, waiting: number): string => `${replied} replied, ${waiting} still to reply`;
export const agentsLine = (n: number): string => `${n} ${n === 1 ? "agent" : "agents"}`;

const lowerFirst = (s: string): string => (s ? s[0].toLowerCase() + s.slice(1) : s);
/** "Copied from {name}, where {a} of {s} asked for more. Changed: added the …; took out the …." — one line */
export function copiedLine(name: string, asked: number, sent: number, changes: readonly string[]): string {
  const where = sent ? `, where ${askedOfSent(asked, sent)}` : "";
  const tail = changes.length ? `Changed: ${changes.map(lowerFirst).join("; ")}.` : "Nothing changed yet.";
  return `Copied from ${name}${where}. ${tail}`;
}

/* ══ the landing page: day one, and How it works once there are packages ══ */
export type LandingMode = "day-one" | "how";
export const BACK_BUTTON = "Back to your packages";
export const HERO_LINE_1 = "Find which";
export const HERO_LINE_2 = "package lands.";
export const HERO_TEXT = "Bundle your materials into a package: a version of your sample, a query letter, and anything you’d add if an agent asks. Then attach it to your queries and see which combinations get results.";
export interface LandingSection { id: string; heading: string; text: string; picture: "bundle" | "attach" | "results"; flip: boolean }
export const SECTIONS: readonly LandingSection[] = [
  { id: "bundle", heading: "Bundle it.", text: "Pick the version your sample comes from and the letter that goes with it. Add a synopsis or anything else you’d send if asked. Give it a name you’ll recognise.", picture: "bundle", flip: false },
  { id: "attach", heading: "Attach it.", text: "Choose the package when you log a query. The one marked In use is picked for you, so most of the time there’s nothing to do.", picture: "attach", flip: true },
  { id: "results", heading: "See what gets results.", text: "Each package keeps count of who replied and who asked to read more. Change one thing, send again, and compare them side by side.", picture: "results", flip: false },
];
export function endBand(mode: LandingMode): { heading: string; button: string } {
  return mode === "how"
    ? { heading: "Trying a different combination? Save it as a new package.", button: NEW_BUTTON }
    : { heading: "Sending something already? Save it as your first package.", button: FIRST_BUTTON };
}
/** the hero's buttons: day one has two; How it works has one */
export function heroButtons(mode: LandingMode): { primary: string; how: boolean } {
  return mode === "how" ? { primary: NEW_BUTTON, how: false } : { primary: FIRST_BUTTON, how: true };
}

/* ══ How it works's address (P4) ══ */
export const HOW_PARAM = "how";
/** the search string with `how=1` added or removed, every other parameter kept in order */
export function withHow(search: string, on: boolean): string {
  const q = new URLSearchParams(search);
  if (on) q.set(HOW_PARAM, "1"); else q.delete(HOW_PARAM);
  const s = q.toString();
  return s ? `?${s}` : "";
}
export const howOn = (search: string): boolean => new URLSearchParams(search).get(HOW_PARAM) === "1";

/* ══ the chart (v63's rules; drawn as the reference) ══ */
/** the plot's height follows the data: 40px a query, never under 120 or over 220 (the reference's `--ph`) */
export const plotHeight = (maxSent: number): number => Math.max(120, Math.min(220, Math.max(1, maxSent) * 40));
/** a column's width: at least 150, at most 240 (the reference's `minmax(150px, 240px)`) */
export const COL_MIN = 150;
export const COL_MAX = 240;
