/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v67 (8 Dec; design-refs/submission-packages-v67) — THE NEW WORDS, pure.
 * The title is v65's YOURS_HEADING; "How it works" and "+ New package" are v65's HOW_BUTTON and NEW_BUTTON. Every count,
 * verdict and sort is still lib/packagesV62 / V63's; this file only names what the title row and the tabs say.
 *
 * ⚠️ COPY SAYS ONLY WHAT THE CODE DOES. No percentages. Nothing here says "tap".
 */
import type { ListView } from "./packagesV64";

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
