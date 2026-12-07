/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Whether a writer closed a page's explainer card (Query letters v7). Remembered for that writer on that device, the way
 * the app remembers the Dashboard's import notice (lib/importNotice: localStorage keyed by uid). Storage failing (private
 * mode, quota) reads as "not closed", and a close still holds for the session in the page's own state.
 */
export const explainerKey = (card: string, uid: string): string => `sa.explainer.${card}.${uid}`;

export function explainerClosed(card: string, uid: string | null | undefined): boolean {
  try {
    if (!uid || typeof localStorage === "undefined") return false;
    return localStorage.getItem(explainerKey(card, uid)) === "1";
  } catch {
    return false;
  }
}

export function closeExplainer(card: string, uid: string | null | undefined): void {
  try {
    if (!uid || typeof localStorage === "undefined") return;
    localStorage.setItem(explainerKey(card, uid), "1");
  } catch {
    /* the page's own state still hides it for this visit */
  }
}

/** Comparable titles v61: the slim row's "What comparable titles are for" opens the card again, and that holds too. */
export function openExplainer(card: string, uid: string | null | undefined): void {
  try {
    if (!uid || typeof localStorage === "undefined") return;
    localStorage.removeItem(explainerKey(card, uid));
  } catch {
    /* the page's own state still shows it for this visit */
  }
}
