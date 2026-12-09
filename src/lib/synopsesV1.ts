/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 (9 Dec; brief "a new Materials page for synopses", ref design-refs/packages-synopses-v69/, the Synopses
 * tab: `renderSyn`, `yList`, `yDetail`, `yPerf`, `openSyn`) — the page's words, word for word, and its model.
 *
 * ⚠️ NOTHING NEW IS COUNTED HERE. A synopsis's queries are `queriesWithPiece(queries, "syn", id, ctx)` (lib/packagesV40:
 *    the synopsis a query recorded in `sentVersions`, else the one in the slot of the package it was credited to) —
 *    every query it went with, whatever the package (Y2). Counts, verdict and the leader are the functions Package
 *    performance uses (`countsOf`, `verdictOf`, `mostAskedForMore`). Queries that recorded no synopsis id (imports, a
 *    synopsis ticked with none saved, the partial/full rungs that record by name) count for no synopsis.
 * ⚠️ THE LOCK IS THE STORE'S (Y1): `isVersionSent` (lib/versionLock), which `db.updateVersion` already uses to refuse a
 *    text change once a synopsis has gone out with a query. The page only says so.
 * ⚠️ NO "FROM VERSION": `ManuscriptVersion.bookVersionId` is sample pages only by the data contract (types.ts), and no
 *    synopsis form offers it. No "Edited {date}": nothing stores when a synopsis was last edited.
 */
import type { ManuscriptVersion, Query, SubmissionPackage } from "../types";
import { countsOf, verdictOf, NO_COUNTS, type Counts, type Verdict } from "./packagesV62";
import { queriesWithPiece, type PieceContext } from "./packagesV40";
import { isVersionSent } from "./versionLock";
import { mostAskedForMore } from "./versionsV11";
import { countWords } from "./materialDraft";

/* ── the frame ── */
export const PAGE_TITLE = "Synopses";
export const PAGE_SUB = "Write and keep your synopses, add them to packages and see which gets replies";
export const NEW_BUTTON = "+ New synopsis";
export const MINE_HEADING = "My synopses";
export const TABS_LABEL = "Which synopses";
export const LIST_LABEL = { live: "Live synopses", ret: "Retired synopses" } as const;

/* ── the list ── */
export const wordsLine = (words: number | null): string => (words && words > 0 ? `${words.toLocaleString("en-GB")} words` : "No text yet");
export const packagesLine = (n: number): string => (n ? `In ${n} ${n === 1 ? "package" : "packages"}` : "Not in a package");
export const cardLine = (words: number | null, pkgs: number): string => `${wordsLine(words)} · ${packagesLine(pkgs)}`;
export const NOT_SENT = "Not sent yet";
export const NOT_WRITTEN = "Not written yet";
export type CardState = "sent" | "unsent" | "unwritten";
/** the card's status: a bar and "{asked} of {sent} asked for more" once it has gone out; else unwritten, else not sent */
export const cardState = (written: boolean, sent: number): CardState => (sent > 0 ? "sent" : !written ? "unwritten" : "unsent");

/* ── the open synopsis ── */
export const TEXT_HEADING = "The synopsis";
export const EMPTY_TEXT = "Nothing’s written here yet. Write it in, or paste it from wherever you keep it.";
export const WRITE_BUTTON = "Write the synopsis";
export const LOCK_LINE = "It’s gone out, so the text stays as it was sent.";
export const LOCK_COPY = "Make a copy to change it";
export const PKGS_HEADING = "Packages that send it";
export const pkgsCount = (n: number): string => (n ? `${n} ${n === 1 ? "package" : "packages"}` : "");
export const NO_PKGS = "It isn’t in a package yet. Choose it when you make or change one.";
export const NOT_GONE = "It hasn’t gone out with a query yet. Tick it when you log one and the replies will show here.";
export const WRITE_FIRST = "Write it first. Once it’s gone out with a query, the replies will show here.";

/* ── Synopsis performance ── */
export const PERF_HEADING = "Synopsis performance";
export const perfLine = (sent: number, asked: number): string => `${sent} queries sent with a synopsis, ${asked} asked for more`;
export const PERF_FIRST_COLUMN = "Synopsis";
/** shown when two or more synopses have gone out (the reference's `gone.length < 2` returns nothing) */
export const PERF_MIN = 2;

/* ── New and Edit ── */
export const NEW_T1 = "A new synopsis.";
export const NEW_T2 = "Let’s get it down.";
export const editT1 = (name: string): string => `${name.trim()}.`;
export const EDIT_T2 = "Your synopsis.";
export const NAME_LABEL = "Name this synopsis";
export const NAME_PLACEHOLDER = "e.g. One-page synopsis";
export const CONTENT_LABEL = "Content";
export const CONTENT_HINT = "Write it here, or paste it in.";
export const sendsLine = (names: readonly string[]): string =>
  names.length === 1 ? `${names[0]} sends this synopsis.` : `${names.length} packages send this synopsis: ${names.join(", ")}.`;

/* ══ the model ══ */
export interface SynRow {
  id: string;
  name: string;
  /** the stored word count, else counted from the text; null with no text */
  words: number | null;
  text: string;
  /** a synopsis kept as a file (content type "ref") shows its file name in place of the text */
  fileName: string | null;
  written: boolean;
  retired: boolean;
  createdDate: string;
  /** every package (live, then retired) whose synopsis slot holds it */
  pkgs: SubmissionPackage[];
  queries: Query[];
  counts: Counts;
  verdict: Verdict | null;
  /** the store's lock: gone out with a query, so only its name may change */
  locked: boolean;
  /** Retire is offered unless a package in use sends it */
  canRetire: boolean;
}

export interface SynInput {
  synopses: readonly ManuscriptVersion[];
  packages: readonly SubmissionPackage[];
  queries: Query[];
  ctx: PieceContext;
  activePackageId: string | null | undefined;
  rowOf: Parameters<typeof countsOf>[1];
}

const isRetired = (v: Pick<ManuscriptVersion, "status">) => v.status === "Retired";

export function wordsOf(v: Pick<ManuscriptVersion, "wordCount" | "contentDraft">): number | null {
  if (typeof v.wordCount === "number" && v.wordCount > 0) return v.wordCount;
  const n = v.contentDraft ? countWords(v.contentDraft) : 0;
  return n > 0 ? n : null;
}

/** One row per synopsis: live newest first, then retired newest first. */
export function synRows(i: SynInput): SynRow[] {
  const order = [...i.synopses].sort((a, b) => Number(isRetired(a)) - Number(isRetired(b)) || (b.createdDate ?? "").localeCompare(a.createdDate ?? ""));
  return order.map((v) => {
    const text = v.contentType === "ref" ? "" : (v.contentDraft ?? "");
    const fileName = v.contentType === "ref" && v.fileName ? v.fileName : null;
    const pkgs = i.packages.filter((p) => p.synopsisVersionId === v.id)
      .sort((a, b) => Number(a.status === "Retired") - Number(b.status === "Retired"));
    const queries = queriesWithPiece(i.queries, "syn", v.id, i.ctx);
    const counts = queries.length ? countsOf(queries, i.rowOf) : NO_COUNTS;
    const retired = isRetired(v);
    const inUse = !!i.activePackageId && pkgs.some((p) => p.id === i.activePackageId && p.status !== "Retired");
    return {
      id: v.id, name: v.versionName, words: wordsOf(v), text, fileName, written: text.trim().length > 0 || !!fileName,
      retired, createdDate: v.createdDate, pkgs, queries, counts, verdict: verdictOf(counts, retired),
      locked: isVersionSent(v.id, i.queries, i.packages as SubmissionPackage[]), canRetire: !retired && !inUse,
    };
  });
}

/** The performance table: shown only when PERF_MIN or more synopses have gone out. */
export const perfShown = (rows: readonly SynRow[]): boolean => rows.filter((r) => r.counts.sent > 0).length >= PERF_MIN;
/** "Most asked for more": Package performance's own rule. */
export const leaderOf = (rows: readonly SynRow[]): string | null => mostAskedForMore(rows.map((r) => ({ id: r.id, more: r.counts.asked, sent: r.counts.sent })));
export const perfTotals = (rows: readonly SynRow[]): { sent: number; asked: number } =>
  rows.reduce((t, r) => ({ sent: t.sent + r.counts.sent, asked: t.asked + r.counts.asked }), { sent: 0, asked: 0 });
