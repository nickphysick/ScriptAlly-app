/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v70 (9 Dec; brief "the New package journey", with Nick's rulings of 9 Dec) — the journey's words,
 * word for word, and its pure rules: the six steps, each step's stop, the save's stops, which kinds "Add new" makes in
 * place, the extras a journey starts with, and the one `db.addPackage` payload. Every stored field is one the store
 * already writes (v68.1's `newFields`, moved here unchanged): no new stored field, no rules change.
 *
 * Rulings (9 Dec) applied over the brief:
 *   - the lock stays as it is today (no section F): nothing here touches what a sent package may change;
 *   - extras have no kind: every extra is its own row and arrives ticked; any can be unticked (no grouping, no
 *     "You have {n}…" line, no one-per-kind rule). The synopsis is never an extra, so it never appears in step 5;
 *   - no "queries sent with changes" (no section G).
 */
import type { PackageExtra, PackageIcon, SubmissionPackage } from "../types";
import { extrasLine } from "./packagesV26";
import { canMakeActive } from "./packagesV40";
import { isFinished } from "./packagesV62";

/* ── the frame ── */
export const J_TITLE = "A new package.";
export const J_TITLE_2 = "Let’s put it together.";
export const J_LABEL = "New package";

/* ── the six steps, in order ── */
export type StepKey = "name" | "let" | "ver" | "syn" | "ext" | "save";
export const STEPS: readonly (readonly [StepKey, string])[] = [
  ["name", "Name"], ["let", "Letter"], ["ver", "Sample"], ["syn", "Synopsis"], ["ext", "Supplementary"], ["save", "Save"],
] as const;
export const stepIndex = (k: StepKey): number => STEPS.findIndex(([x]) => x === k);

/* ── 1 · Name ── */
export const NAME_Q = "What do you call it?";
export const NAME_PLACEHOLDER = "e.g. Standard UK";
export const NAME_HINT = "A name you’ll recognise when you log a query.";
/* ── 2 · Letter ── */
export const LETTER_Q = "Which query letter goes with it?";
export const SKIP = "Skip for now";
/* ── 3 · Sample ── */
export const VERSION_Q = "Which version is the sample taken from?";
export const versionLine = (n: number, words: string | null): string => `Version ${n}${words ? ` · ${words}` : ""}`;
/* ── 4 · Synopsis ── */
export const SYN_Q = "Which synopsis goes with this package?";
export const SYN_HINT = "It’s sent to agents who ask for a synopsis with the query. You say whether it went each time you log one.";
export const SYN_NONE = "None yet";
export const SYN_NONE_LINE = "You can add one to the package later";
/** the "None yet" row's value: picked, it means the package goes without a synopsis */
export const SYN_NONE_ID = "none";
/* ── 5 · Supplementary ── */
export const EXT_Q = "Which supplementary materials will you send should they be requested?";
/** the quiet box, in three parts so the two words can be bold */
export const EXT_NOTE = ["Your query letter, sample and synopsis are the ", "core", ". They go out with the query, and they’re what this package’s results measure. ", "Supplementary", " materials only go out later, if an agent asks for more."] as const;
/* ── 6 · Save ── */
export const SAVE_Q = "Does this look right?";
export const RENAME = "Rename";
export const CHANGE = "Change";
export const CORE = "Core materials";
export const SUPP = "Supplementary materials";
export const SUM_LETTER = "Query letter";
export const SUM_SAMPLE = "Sample taken from";
export const SUM_SYN = "Synopsis";
export const SUM_SUPP = "Sent if an agent asks";
export const SUM_NO_LETTER = "None yet. It can’t go out without one.";
export const NONE_YET = "None yet";
export const NOTHING_YET = "Nothing yet";
export const USE_SWITCH = "Use this package for new queries";
export const USE_SWITCH_LINE = "New queries you log will be counted against it.";
export const UNWRITTEN = "Write the letter first, then it can go out.";
/* ── the footer ── */
export const CANCEL = "Cancel";
export const BACK = "Back";
export const CONTINUE = "Continue";
export const SAVE = "Save package";
export const FAILED = "That didn't save. Try again.";
export const savedToast = (name: string) => `${name} saved.`;

/* ── "Add new" on a step ── */
export type AddKind = "let" | "ver" | "syn" | "ext";
export const ADD_LINK: Record<AddKind, string> = { let: "Add a new query letter", ver: "Add a new version", syn: "Add a new synopsis", ext: "Add something else" };
export const ADD_PLACEHOLDER: Record<Exclude<AddKind, "ver">, string> = { let: "Name the new letter", syn: "Name the new synopsis", ext: "e.g. First three chapters" };
export const ADD_BUTTON: Record<Exclude<AddKind, "ver">, string> = { let: "Add letter", syn: "Add synopsis", ext: "Add" };
export const ADD_NOTE: Record<AddKind, string> = {
  let: "It’s added to Query letters, ready for you to write.",
  ver: "It’s added to Versions, ready for you to fill in.",
  syn: "It’s added to your synopses, ready for you to write.",
  ext: "It’s kept with your materials.",
};
export const NEW_TAG = "New";
/**
 * Which kinds "Add new" makes in place with only a name (Step 0, item 4):
 *   letters and synopses — a `versions` doc needs only a name (usePk26Model.addMaterial, an empty draft);
 *   extras — a `{ id, name }` on Manuscript.extras;
 *   versions — NO: saveNewVersion refuses an empty changes list, so the link opens the existing Versions form and the
 *   journey comes back with the new version picked (brief C, second bullet; ruling 4).
 */
export const ADDS_IN_PLACE: Record<AddKind, boolean> = { let: true, syn: true, ext: true, ver: false };

/* ── the stops ── */
export type Stop = "name" | "version" | "letter";
export const STOP_WORDS: Record<Stop, string> = {
  name: "Give the package a name first.",
  version: "Pick the version the sample comes from.",
  letter: "It needs a query letter before it can go out.",
};

export interface NewDraft { name: string; letterId: string | null; versionId: string | null; synopsisId: string | null; extraIds: readonly string[]; use: boolean }

/** Leaving a step: Name needs a name, Sample needs a version; every other step can be left as it is. */
export function stepStop(k: StepKey, d: Pick<NewDraft, "name" | "versionId">): Stop | null {
  if (k === "name" && !d.name.trim()) return "name";
  if (k === "ver" && !d.versionId) return "version";
  return null;
}

/** Saving: the first stop that applies, in the brief's order (name, version, then — switch on — the letter). */
export function saveStop(d: Pick<NewDraft, "name" | "versionId" | "letterId" | "use">): Stop | null {
  if (!d.name.trim()) return "name";
  if (!d.versionId) return "version";
  if (d.use && !d.letterId) return "letter";
  return null;
}

/** Going to a step from the step track or a Change link: never past the furthest step reached, and never off Name
    without a name (the reference's `go`). */
export function canGo(to: number, at: number, max: number, name: string): boolean {
  if (to < 0 || to > max) return false;
  if (at === 0 && to > 0 && !name.trim()) return false;
  return true;
}

/** Ruling 2: every extra is its own row, and arrives ticked. */
export const startingExtras = (extras: readonly PackageExtra[]): string[] => extras.map((e) => e.id);
/** Ruling 2: any can be unticked (and ticked again); nothing else changes. */
export const toggleId = (ids: readonly string[], id: string): string[] => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

/** "A package whose letter has no text cannot be set in use" — the switch stays off with UNWRITTEN under it. */
export const letterWritten = (text: string | null | undefined): boolean => !!text && text.trim().length > 0;

/** The one write: note absent, the icon given (today's default). Slots use "" for unfilled (UNFILLED_SLOT). */
export function newFields(msId: string, d: NewDraft, extras: readonly PackageExtra[], icon: PackageIcon): Omit<SubmissionPackage, "id" | "userId" | "status" | "createdDate"> {
  const ids = extras.filter((e) => d.extraIds.includes(e.id)).map((e) => e.id);
  return {
    manuscriptId: msId, packageName: d.name.trim(),
    queryLetterVersionId: d.letterId ?? "", synopsisVersionId: d.synopsisId && d.synopsisId !== SYN_NONE_ID ? d.synopsisId : "", samplePagesVersionId: "",
    /* ⚠️ bookVersionId is ABSENT when unset, never "" — firestore.rules requires size >= 1 when the key is present */
    ...(d.versionId ? { bookVersionId: d.versionId } : {}), extraIds: ids, otherMaterials: extrasLine(ids, extras), icon,
  };
}

/** The versions' order: the Versions page's live list, number order. */
export const versionOrder = <T extends { num: number }>(rows: readonly T[]): T[] => [...rows].sort((a, b) => a.num - b.num);

/**
 * Whether the saved package becomes the one in use — the existing rules, unchanged:
 *   switch on  → useForNew's guard: `canMakeActive(p, activeId) && isFinished(p)`;
 *   switch off → put's rule: nothing in use yet, and this one is finished.
 * v70 adds one condition the brief names: a package whose letter has no text is never set in use (`written` false).
 */
export function makesActive(use: boolean, p: Pick<SubmissionPackage, "id" | "status" | "firstSentAt" | "queryLetterVersionId" | "bookVersionId">, activeId: string | null | undefined, written = true): boolean {
  if (!isFinished(p) || !written) return false;
  return use ? canMakeActive(p, activeId) : !activeId;
}
