/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v67 (8 Dec; design-refs/submission-packages-v67) — THE NEW WORDS, pure.
 * The title is v65's YOURS_HEADING; "How it works" and "+ New package" are v65's HOW_BUTTON and NEW_BUTTON. Every count,
 * verdict and sort is still lib/packagesV62 / V63's; this file only names what the title row, the tabs and Package
 * performance say.
 *
 * ⚠️ COPY SAYS ONLY WHAT THE CODE DOES. No percentages. Nothing here says "tap".
 */
import type { ListView } from "./packagesV64";
import type { ChartSort } from "./packagesV63";

/* ══ the tabs under the title (the reference's `.pt`, "v91") ══ */
/** the tablist's accessible name (the reference's aria-label) */
export const TABS_LABEL = "Which packages";
export const TAB_LABEL: Record<ListView, string> = { live: "Live", ret: "Retired" };
/** the tabs drawn: Live always; Retired only while at least one package is retired */
export const tabsShown = (retired: number): ListView[] => (retired > 0 ? ["live", "ret"] : ["live"]);
/** the tab a Left / Right / Home / End press moves to (wrapping), or null for any other key */
export function tabKey(tabs: readonly ListView[], at: ListView, key: string): ListView | null {
  const i = Math.max(0, tabs.indexOf(at)), n = tabs.length;
  if (key === "ArrowRight") return tabs[(i + 1) % n];
  if (key === "ArrowLeft") return tabs[(i - 1 + n) % n];
  if (key === "Home") return tabs[0];
  if (key === "End") return tabs[n - 1];
  return null;
}

/* ══ Package performance (the reference's `perfTable()`, "v92") — replaces v63's "All your packages, side by side" ══
   The line under the heading is v63's `chartBandLine`; the sorts and their rule are v63's `chartOrder`; the verdict is
   v62's; the leader is versionsV11's `mostAskedForMore`. Only the headings, the column names and two unsent lines are new. */

export const PERF_HEADING = "Package performance";
/** the six columns, in order; the three that sort name v63's sorts by position (Most sent, Most replied, Most successful) */
export const PERF_COLUMNS: readonly { label: string; sort: ChartSort | null; num: boolean }[] = [
  { label: "Package", sort: null, num: false },
  { label: "Sent", sort: "sent", num: true },
  { label: "Replied", sort: "replied", num: true },
  { label: "Asked for more", sort: "best", num: true },
  { label: "What came back", sort: null, num: false },
  { label: "So far", sort: null, num: false },
];
/** the default sort (v63's: Most sent) */
export const PERF_DEFAULT_SORT: ChartSort = "sent";
export const NO_LETTER_YET = "No letter yet";
/** under a package's name: "{letter} · {version}" — "No letter yet" without a letter; the version half left out without one */
export const perfContents = (letter: string | null, version: string | null): string =>
  [letter ?? NO_LETTER_YET, version ?? ""].filter(Boolean).join(" · ");
/** an unsent row, across What came back and So far */
export const NEEDS_LETTER_OUT = "Needs a query letter before it can go out";
export const LEADER_PILL = "Most asked for more";
/** the bar's length: a package's sent against the most any package sent (0–1; the CSS floors it at 28px) */
export const barShare = (sent: number, max: number): number => (max > 0 ? Math.min(1, Math.max(0, sent / max)) : 0);
