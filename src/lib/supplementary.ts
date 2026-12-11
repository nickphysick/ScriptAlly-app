/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, brief 2 Phase 5) — SUPPLEMENTARY MATERIALS: the
 * manuscript's named extras (`Manuscript.extras`, `PackageExtra`), which packages send by id (`extraIds`) if an agent
 * asks for more. v1 adds three optional fields — `kind`, `text`, `updatedAt` — and nothing is back-filled: an extra with
 * only a name shows its name as its kind. The rules check `extras` only as a list of at most 60, so no rules change.
 *
 * Here: the kinds, the card lines, and the panel's words and save rules (the reference's `openSup`, `drawSup`, save).
 */
import type { PackageExtra, SubmissionPackage } from "../types";

export const SUP_KINDS = ["Author bio", "Pitch sheet", "Chapter outline", "Series overview"] as const;
export const SOMETHING_ELSE = "Something else";
export const SUP_KIND_MAX = 60;
export const SUP_TEXT_MAX = 20_000;

/** an extra's kind: its own, else (an extra with only a name) its name */
export const supKindOf = (x: Pick<PackageExtra, "kind" | "name">): string => (x.kind?.trim() ? x.kind.trim() : x.name);
/** the words in a supplementary material's text (the reference's `wc`) */
export const supWords = (text: string | null | undefined): number => { const t = (text ?? "").trim(); return t ? t.split(/\s+/).length : 0; };
export const wordsWord = (n: number): string => `${n.toLocaleString("en-GB")} ${n === 1 ? "word" : "words"}`;
const hasFile = (x: Pick<PackageExtra, "files">): boolean => Array.isArray(x.files) && x.files.length > 0;

/** the packages that send it: every package of the book whose `extraIds` holds it (live, then retired, as Synopses lists them) */
export const supPackages = (id: string, pkgs: readonly SubmissionPackage[]): SubmissionPackage[] =>
  [...pkgs.filter((p) => p.status !== "Retired"), ...pkgs.filter((p) => p.status === "Retired")].filter((p) => (p.extraIds ?? []).includes(id));

/** card line 1: "{kind} · {words} words" or "{kind} · file attached" */
export const supCardSub = (x: Pick<PackageExtra, "kind" | "name" | "text" | "files">): string =>
  `${supKindOf(x)} · ${hasFile(x) ? "file attached" : wordsWord(supWords(x.text))}`;
/** card line 2: "Goes out in {n} packages", or "Not in a package yet · not sent yet" */
export const supCardExtra = (packages: number): string =>
  packages ? `Goes out in ${packages} ${packages === 1 ? "package" : "packages"}` : "Not in a package yet · not sent yet";

/* ── the panel ── */
export const SUP_NEW_T1 = "Something extra.";
export const SUP_NEW_T2 = "For when an agent asks.";
export const supEditT1 = (name: string): string => `${name.trim()}.`;
export const SUP_EDIT_T2 = "Your supplementary material.";
export const SUP_WHAT = "What is it?";
export const SUP_OTHER_PLACEHOLDER = "e.g. Marketing plan";
export const SUP_NAME = "Name it";
export const SUP_NAME_PLACEHOLDER = "e.g. Short author bio";
export const SUP_NAME_HINT = "The name is just for you, so you can tell two of the same kind apart.";
export const SUP_CONTENT = "Content";
export const SUP_WRITE = "Write or paste it";
export const SUP_ATTACH = "Attach a file";
export const SUP_TEXT_PLACEHOLDER = "Write it here, or paste it in.";
export const SUP_PKGS = "Add it to a package";
export const SUP_OPTIONAL = "Optional";
export const SUP_PKG_LINE = "Sent only if an agent asks for it";
export const SUP_CURRENT = "Current package";
export const SUP_SENT_LINE = "Already sent, so its contents are fixed. Make a copy to add this.";
export const supCurrentNote = (pkg: string): [string, string] => [pkg, " is your current package, so new queries will count this as part of what you send."];
export const supSaved = (name: string): string => `${name} saved.`;
export const SUP_ERR_TYPE = "Choose what it is first.";
export const SUP_ERR_OTHER = "Say what it is.";
export const SUP_ERR_NAME = "Give it a name.";

export interface SupDraft { type: string; other: string; name: string; text: string }
/** the save's first refusal, in the reference's order; null when it may save */
export function supError(d: SupDraft): string | null {
  if (!d.type) return SUP_ERR_TYPE;
  if (d.type === SOMETHING_ELSE && !d.other.trim()) return SUP_ERR_OTHER;
  if (!d.name.trim()) return SUP_ERR_NAME;
  return null;
}
/** the kind the draft saves: a listed kind, or the writer's own words (at most 60 characters) */
export const supKindFrom = (d: Pick<SupDraft, "type" | "other">): string =>
  (d.type === SOMETHING_ELSE ? d.other.trim() : d.type).slice(0, SUP_KIND_MAX);
/** how an existing extra fills the panel: a listed kind is a pill; anything else is "Something else" with its words */
export function supDraftOf(x: Pick<PackageExtra, "kind" | "name" | "text"> | null): SupDraft {
  if (!x) return { type: "", other: "", name: "", text: "" };
  const k = supKindOf(x);
  const known = (SUP_KINDS as readonly string[]).includes(k);
  return { type: known ? k : SOMETHING_ELSE, other: known ? "" : k, name: x.name, text: x.text ?? "" };
}
/**
 * The saved extra: the id kept (or minted), name, kind, text (at most 20,000 characters, omitted when blank, so the
 * entry stays omit-empty), `updatedAt`. Any `files` already on it are kept as they are.
 */
export function supExtraFrom(d: SupDraft, id: string, nowIso: string, prev?: PackageExtra | null): PackageExtra {
  const text = d.text.slice(0, SUP_TEXT_MAX);
  const x: PackageExtra = { id, name: d.name.trim(), kind: supKindFrom(d), updatedAt: nowIso };
  if (text.trim()) x.text = text;
  if (prev?.files?.length) x.files = prev.files;
  return x;
}

/* ── the open material (the reference's `desk` for `sup`) ── */
export const SUP_TEXT_HEADING = "The text";
export const SUP_PKGS_HEADING = "Packages that send it";
export const SUP_PKG_SENDS = "Sent if the agent asks for it";
export const SUP_NO_PKGS = "It isn’t in a package yet. Add it to one and it goes out whenever an agent asks for it.";
export const SUP_DOING = "How it’s doing";
export const SUP_NOT_GONE = "It hasn’t gone out with a query yet.";
export const SUP_FILE_KEPT = "Kept as a file";
export const EDIT = "Edit";
/** "{n} queries went out with it, {m} asked for more" — the figure's words after its number */
export const supWentOut = (sent: number, asked: number): string => `${sent === 1 ? "query" : "queries"} went out with it, ${asked} asked for more`;
/**
 * The queries that went out in a package sending it — Submission packages' own rule (packages/v26/usePk26Model `wentTo`,
 * "ext"): the query's sent package (else its package) ticks this extra.
 */
export function supQueries<Q extends { sentPackageId?: string; packageId?: string }>(id: string, pkgs: readonly SubmissionPackage[], queries: readonly Q[]): Q[] {
  return queries.filter((q) => { const p = pkgs.find((x) => x.id === (q.sentPackageId || q.packageId)); return !!p && (p.extraIds ?? []).includes(id); });
}
