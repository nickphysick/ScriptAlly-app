/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 (7 Dec), as v65 leaves it — the list's one order and its Retired words.
 * v65 (P6, not yet ruled) dropped v64's order menu ("Newest first", "Most successful first") and its toolbar words: the
 * list is always "In use first". The live / retired switch is "{n} live" / "{n} retired" under "Your packages"
 * (lib/packagesV65).
 */
export type ListView = "live" | "ret";
export const NO_RETIRED = "No retired packages.";

export interface ListItem { id: string }

/** In use first: the package in use, then the rest in the order given (a list with none in use keeps its order) */
export function listOrder<T extends ListItem>(items: readonly T[], inUseId: string | null): T[] {
  const u = items.find((x) => x.id === inUseId);
  return u ? [u, ...items.filter((x) => x !== u)] : [...items];
}
