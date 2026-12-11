/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; Nick's correction 2 to brief 2): EVERYTHING IN MATERIALS IS USABLE FOR NOW.
 *
 * One constant. While it is true, on a computer: the Materials overview, the Materials page (all four shelves and every
 * add and edit journey they open), Submission packages, and the Overview's add buttons work for every account, and the
 * nav draws no Pro mark on the Overview, Materials or Submission packages. Set it to false and exactly today's
 * behaviour comes back (materialsOpen.test.ts proves both).
 *
 * ⚠️ IT DOES NOT TOUCH WHAT AN ACCOUNT HAS. lib/entitlements, the plan rules, the Firestore rules and the Pricing page
 *    are unchanged; this only decides whether the Materials lock is APPLIED. The Scout keeps its gate, and Versions keeps
 *    its own (the Manuscript page's "Versions" segment), exactly as Manuscript v30 left it.
 * ⚠️ THE PHONE IS UNCHANGED: its Materials tab applies MaterialsLock without `desktop`, so the lock holds there.
 */

export const MATERIALS_ALL_OPEN = true;

/** The Materials pages the constant opens. Not the Scout. */
export type OpenableMaterialsPage = "letters" | "synopses" | "comps" | "packages" | "overview" | "library";

/**
 * Whether a Materials page is locked once the constant is applied: `today` is the page's own rule (read-only on Free),
 * and only a computer's page opens.
 */
export const materialsLocked = (today: boolean, page: OpenableMaterialsPage | "scout", desktop: boolean, open: boolean = MATERIALS_ALL_OPEN): boolean =>
  today && !(open && desktop && page !== "scout");

/** A nav row's Pro mark for a Materials page: none while the constant is on. */
export const materialsProMark = <T extends string>(pro: T, open: boolean = MATERIALS_ALL_OPEN): T | undefined => (open ? undefined : pro);

/** Whether a new package may be saved: today's rule (`packagesUnlocked`), or anyone while the constant is on. */
export const packageWriteOpen = (unlocked: boolean, open: boolean = MATERIALS_ALL_OPEN): boolean => open || unlocked;
