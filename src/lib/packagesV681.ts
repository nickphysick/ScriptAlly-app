/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68.1 (8 Dec; brief "New package asks for everything in one drawer") — the New package drawer's
 * words, word for word, and its two pure rules: which stop shows (the first that applies, in the brief's order), and the
 * one `db.addPackage` payload it writes. Every field is one the store already writes for "Make a copy" (copyFields):
 * no new stored field, no rules change.
 */
import type { PackageExtra, PackageIcon, SubmissionPackage } from "../types";
import { extrasLine } from "./packagesV26";
import { canMakeActive } from "./packagesV40";
import { isFinished } from "./packagesV62";

export const NEW_TITLE = "New package";
export const NEW_LINE = "Say what goes out together. Pick it when you log a query.";
export const NAME_Q = "What do you call it?";
export const NAME_PLACEHOLDER = "e.g. Standard UK";
export const VERSION_Q = "Which version is the sample from?";
export const LETTER_Q = "Which query letter?";
export const ASKS_Q = "What do you send only if an agent asks?";
export const USE_SWITCH = "Use this package for new queries";
export const USE_SWITCH_LINE = "New queries you log will be counted against it.";
export const CANCEL = "Cancel";
export const SAVE = "Save package";
export const STOP_NAME = "Give the package a name first.";
export const STOP_VERSION = "Pick the version the sample comes from.";
export const STOP_LETTER = "It needs a query letter before it can go out.";
export const FAILED = "That didn't save. Try again.";
export const savedToast = (name: string) => `${name} saved.`;

export interface NewDraft { name: string; versionId: string | null; letterId: string | null; synopsisId: string | null; extraIds: readonly string[]; use: boolean }
export type Stop = "name" | "version" | "letter";
export const STOP_WORDS: Record<Stop, string> = { name: STOP_NAME, version: STOP_VERSION, letter: STOP_LETTER };

/** The first stop that applies, in the brief's order — or null when it can be saved. With no live version at all the
    version question is not required (the brief's D: "if no version can exist"). */
export function stopOf(d: Pick<NewDraft, "name" | "versionId" | "letterId" | "use">, versionsExist = true): Stop | null {
  if (!d.name.trim()) return "name";
  if (!d.versionId && versionsExist) return "version";
  if (d.use && !d.letterId) return "letter";
  return null;
}

/** The one write: the brief's D (note empty, icon the default). Slots use "" for unfilled (UNFILLED_SLOT). */
export function newFields(msId: string, d: NewDraft, extras: readonly PackageExtra[], icon: PackageIcon): Omit<SubmissionPackage, "id" | "userId" | "status" | "createdDate"> {
  const ids = extras.filter((e) => d.extraIds.includes(e.id)).map((e) => e.id);
  return {
    manuscriptId: msId, packageName: d.name.trim(),
    queryLetterVersionId: d.letterId ?? "", synopsisVersionId: d.synopsisId ?? "", samplePagesVersionId: "",
    /* ⚠️ bookVersionId is ABSENT when unset, never "" — firestore.rules requires size >= 1 when the key is present */
    ...(d.versionId ? { bookVersionId: d.versionId } : {}), extraIds: ids, otherMaterials: extrasLine(ids, extras), icon,
  };
}

/** The pills' version order: the Versions page's live list, number order (lib/versionsV11 `[...live].sort(a.num - b.num)`). */
export const versionOrder = <T extends { num: number }>(rows: readonly T[]): T[] => [...rows].sort((a, b) => a.num - b.num);

/**
 * Whether the saved package becomes the one in use — the existing rules, unchanged:
 *   switch on  → useForNew's guard: `canMakeActive(p, activeId) && isFinished(p)`;
 *   switch off → put's rule: nothing in use yet, and this one is finished.
 */
export function makesActive(use: boolean, p: Pick<SubmissionPackage, "id" | "status" | "firstSentAt" | "queryLetterVersionId" | "bookVersionId">, activeId: string | null | undefined): boolean {
  if (!isFinished(p)) return false;
  return use ? canMakeActive(p, activeId) : !activeId;
}
