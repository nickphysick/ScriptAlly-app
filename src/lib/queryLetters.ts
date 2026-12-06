/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v1 (6 Nov) — the derivations behind the Query letters page. A letter is a `ManuscriptVersion`
 * with componentType "Query Letter"; nothing here writes.
 *
 * ⚠️ ONE READER FOR "IN USE" — `inUseLetter`. The page's header card, its flags and table pill, and the log journey's
 * individual-send default all read it, so they cannot name different letters. The order is the Versions page's
 * (`versionsV2.inUseId`): the stored `inUseLetterId` while it names a live letter, else the active package's letter,
 * else the newest live letter.
 *
 * ⚠️ EARLIER QUERIES ARE CREDITED BY DERIVATION, NEVER REWRITTEN (Part D, Versions' Original rule). A query that
 * records no letter at all — no `sentVersions`, and no package that names one — and was sent on or before the FIRST
 * letter's save day counts towards that first letter. It is credited in the figures only: it does not lock the letter
 * (`direct` is what locks), because the text it went with was never recorded here.
 */
import { ComponentType, QueryStatus } from "../types";
import { courtOf } from "./qcSummary";
import type { Manuscript, ManuscriptVersion, Query, SubmissionPackage } from "../types";
import type { AnalyticsRow } from "./analytics";
import { traceLetter } from "./compUsage";
import { dayOfStored, isMore, isReply } from "./versionsV2";

/** Letters need about 15 queries before a rate means much (Nick, 6 Nov). Versions keeps its own 5. */
export const LETTER_MIN_SENT = 15;

const isLetter = (v: Pick<ManuscriptVersion, "componentType">) => v.componentType === ComponentType.QUERY_LETTER;
export const isLiveLetter = (v: Pick<ManuscriptVersion, "status">) => (v.status ?? "Active") !== "Retired";
const isLivePkg = (p: { status?: string; retiredAt?: unknown }) => (p.status ?? "Active") !== "Retired" && !(p as { retiredAt?: unknown }).retiredAt;
const newestFirst = (a: ManuscriptVersion, b: ManuscriptVersion) => String(b.createdDate ?? "").localeCompare(String(a.createdDate ?? ""));

/** The manuscript's letters, newest first; retired ones included (a retired letter still went out). */
export function lettersFor(msId: string, versions: readonly ManuscriptVersion[]): ManuscriptVersion[] {
  return versions.filter((v) => v.manuscriptId === msId && isLetter(v)).sort(newestFirst);
}

/** The active package, while it is live and belongs to the manuscript. */
export function activePackageOf(ms: Pick<Manuscript, "id" | "activePackageId"> | null, packages: readonly SubmissionPackage[]): SubmissionPackage | null {
  if (!ms?.activePackageId) return null;
  const p = packages.find((x) => x.id === ms.activePackageId);
  return p && p.manuscriptId === ms.id && isLivePkg(p) ? p : null;
}

/** THE in-use letter (see the header note). Null only when the manuscript has no live letter. */
export function inUseLetter(
  ms: Pick<Manuscript, "id" | "activePackageId" | "inUseLetterId"> | null,
  versions: readonly ManuscriptVersion[],
  packages: readonly SubmissionPackage[],
): ManuscriptVersion | null {
  if (!ms) return null;
  const live = lettersFor(ms.id, versions).filter(isLiveLetter);
  if (!live.length) return null;
  const stored = ms.inUseLetterId ? live.find((v) => v.id === ms.inUseLetterId) : undefined;
  if (stored) return stored;
  const pkgLetter = activePackageOf(ms, packages)?.queryLetterVersionId;
  const fromPkg = pkgLetter ? live.find((v) => v.id === pkgLetter) : undefined;
  return fromPkg ?? live[0];
}

/** A query that records nothing about a letter: no `sentVersions`, and no package naming one. */
const unrecorded = (q: Query, versions: readonly ManuscriptVersion[], packages: readonly SubmissionPackage[]): boolean =>
  !(Array.isArray(q.sentVersions) && q.sentVersions.length > 0) && traceLetter(q, versions, packages).kind === "none";

/** The first letter's save day, the Original-rule cut-off. */
export function firstLetter(msId: string, versions: readonly ManuscriptVersion[]): ManuscriptVersion | null {
  const all = lettersFor(msId, versions);
  return all.length ? all[all.length - 1] : null;
}

/** Each of the manuscript's queries → { letter, credited }. `credited` is the Original-rule credit (see the header). */
export function resolveLetters(
  msId: string,
  queries: readonly Query[],
  versions: readonly ManuscriptVersion[],
  packages: readonly SubmissionPackage[],
): Map<string, { letterId: string; credited: boolean } | null> {
  const first = firstLetter(msId, versions);
  const firstDay = first ? dayOfStored(first.createdDate) : null;
  const out = new Map<string, { letterId: string; credited: boolean } | null>();
  for (const q of queries) {
    if (q.manuscriptId !== msId) continue;
    const t = traceLetter(q, versions, packages);
    if (t.kind === "letter") { out.set(q.id, { letterId: t.letterId, credited: false }); continue; }
    const day = dayOfStored(q.dateSent);
    if (first && firstDay && unrecorded(q, versions, packages) && (!day || day <= firstDay)) {
      out.set(q.id, { letterId: first.id, credited: true });
      continue;
    }
    out.set(q.id, null);
  }
  return out;
}

/**
 * Query letters v5 — the manuscript's queries that have NO LETTER PICKED and that NO LETTER COUNTS: not withdrawn,
 * `traceLetter` "none", no `sentVersions` recorded (the `unrecorded` test above), and not resolved to a letter by
 * `resolveLetters`. Ruling 2 (Nick, 2 Dec): a query sent before the first letter existed is credited to it by the
 * Original rule, is on that letter's figure, and so is NOT in the band or in Pick them.
 */
export function unpickedQueries(msId: string, queries: readonly Query[], versions: readonly ManuscriptVersion[], packages: readonly SubmissionPackage[]): Query[] {
  const resolved = resolveLetters(msId, queries, versions, packages);
  return queries.filter((q) => q.manuscriptId === msId && q.status !== QueryStatus.WITHDRAWN && unrecorded(q, versions, packages) && !resolved.get(q.id));
}

/** How many queries the FIRST letter's save would credit (Part D's note). Withdrawn queries are not counted. */
export function earlierUnrecorded(msId: string, queries: readonly Query[], versions: readonly ManuscriptVersion[], packages: readonly SubmissionPackage[]): number {
  return queries.filter((q) => q.manuscriptId === msId && q.status !== QueryStatus.WITHDRAWN && unrecorded(q, versions, packages)).length;
}

export interface LetterFacts {
  letter: ManuscriptVersion;
  /** counted queries, newest first */
  qs: Query[];
  sent: number;
  replies: number;
  more: number;
  /** went out with at least one query that RECORDS this letter (locks the text) */
  direct: boolean;
  repliesPct: number;
  morePct: number;
  early: boolean;
}

const sentMs = (q: Query) => { const d = dayOfStored(q.dateSent); return d ? Date.parse(`${d}T12:00:00Z`) : 0; };

export function letterFacts(
  letter: ManuscriptVersion,
  queries: readonly Query[],
  resolved: Map<string, { letterId: string; credited: boolean } | null>,
  rows: Map<string, AnalyticsRow>,
): LetterFacts {
  const mine = queries.filter((q) => resolved.get(q.id)?.letterId === letter.id);
  const qs = mine.filter((q) => q.status !== QueryStatus.WITHDRAWN).sort((a, b) => sentMs(b) - sentMs(a));
  const replies = qs.filter((q) => isReply(q, rows)).length;
  const more = qs.filter((q) => isMore(q, rows)).length;
  const sent = qs.length;
  const pct = (a: number) => (sent ? Math.round((100 * a) / sent) : 0);
  return {
    letter, qs, sent, replies, more,
    direct: mine.some((q) => resolved.get(q.id)?.credited === false),
    repliesPct: pct(replies), morePct: pct(more),
    early: sent < LETTER_MIN_SENT,
  };
}

/** Page order: in use first, then newest. Retired letters go to the retired shelf. */
export function pageOrder(letters: readonly ManuscriptVersion[], inUseId: string | null): ManuscriptVersion[] {
  return [...letters].sort((a, b) => (a.id === inUseId ? -1 : b.id === inUseId ? 1 : newestFirst(a, b)));
}

/** "{n} query letters" / "1 query letter". */
export const lettersTitle = (n: number): string => `${n} query letter${n === 1 ? "" : "s"}`;

/** Part D's note, said when the first letter is saved with queries already out. */
export const firstLetterNote = (n: number): string =>
  `You already have ${n} ${n === 1 ? "query" : "queries"} out. We'll count ${n === 1 ? "it" : "them"} towards this letter. If that's not right, it's easy to change on each query.`;

/* ── Query letters v5 (2 Dec): letters you track, not write. Pure readers of `letterFacts`; nothing above changed. ── */

/** A letter with 1 to 9 sent shows the early-days line (the v5 ref; `LETTER_MIN_SENT` stays the old table's 15). */
export const EARLY_DAYS_BELOW = 10;

/** "Early days: only {n} sent so far" for 1 ≤ sent < EARLY_DAYS_BELOW, else nothing. */
export const earlyDaysLine = (sent: number): string => (sent >= 1 && sent < EARLY_DAYS_BELOW ? `Early days: only ${sent} sent so far` : "");

export type MarkKind = "more" | "passed" | "wait";
/**
 * One mark per counted query (`facts.qs`, withdrawn already out): asked for more, then passed, then no reply yet. "More"
 * is `isMore` and "passed" is any other reply (`isReply`), so the marks add up to the card's own figures.
 */
export function letterMarks(f: Pick<LetterFacts, "qs">, rows: Map<string, AnalyticsRow>): { q: Query; kind: MarkKind }[] {
  const kindOf = (q: Query): MarkKind => (isMore(q, rows) ? "more" : isReply(q, rows) ? "passed" : "wait");
  const order: MarkKind[] = ["more", "passed", "wait"];
  return f.qs.map((q) => ({ q, kind: kindOf(q) })).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}


/* ── Query letters v6 (5 Dec): the list and the desk. Pure readers and write shapes; nothing above changed. ── */

/** At most this many items in a letter's `includes` (firestore.rules caps the list at 24). */
export const MAX_INCLUDES = 24;
/** Each item's length, the client's (the rules cannot iterate a list). The old `notes` cap, so a fallback item fits. */
export const INCLUDE_MAX_LEN = 2000;
/** A letter file's name, as `Query.sentLetterFile` (firestore.rules: at most 256). */
export const LETTER_FILE_MAX = 256;

/**
 * What the letter includes, as the page shows it: the stored `includes` list; else, for a letter written before v6, its old
 * "How it's structured" text (`notes`) as the single first item; else nothing. `notes` is never written or deleted here.
 */
export function letterIncludes(v: Pick<ManuscriptVersion, "includes" | "notes">): string[] {
  if (Array.isArray(v.includes)) return v.includes.filter((s): s is string => typeof s === "string" && s.trim().length > 0);
  const old = typeof v.notes === "string" ? v.notes.trim() : "";
  return old ? [old] : [];
}

/** Clean a list for writing: trimmed, no empties, each item capped, at most MAX_INCLUDES. */
export function cleanIncludes(items: readonly string[]): string[] {
  return items.map((s) => s.trim()).filter(Boolean).map((s) => s.slice(0, INCLUDE_MAX_LEN)).slice(0, MAX_INCLUDES);
}

/**
 * The one write for a changed list: `{ includes }` and nothing else. The first edit of a letter that only had `notes`
 * writes the list (the fallback item included, as shown) and leaves `notes` where it was.
 */
export function includesWrite(next: readonly string[]): { includes: string[] } {
  return { includes: cleanIncludes(next) };
}

/** The write for attaching (or replacing) the letter's own copy: its NAME only, and the day it was attached. */
export function letterFileWrite(name: string, at: Date): { letterFile: string; letterFileAt: string } {
  return { letterFile: name.trim().slice(0, LETTER_FILE_MAX), letterFileAt: at.toISOString() };
}

/* ── the results block's four groups: by how far each query GOT, never by its current status (Nick, 6 Dec) ── */
export type ResultGroup = "full" | "partial" | "waiting" | "closed";
export const RESULT_GROUPS: readonly ResultGroup[] = ["full", "partial", "waiting", "closed"];
export const RESULT_LABEL: Record<ResultGroup, string> = {
  full: "Asked for the full",
  partial: "Asked for a partial",
  waiting: "Waiting to hear",
  closed: "Closed with no request",
};

/**
 * One group per counted query (`facts.qs`), by the furthest rung it reached (`AnalyticsRow`, which reads the history):
 *  - full    — reached a full request or an offer (`reachedFull`, which includes `reachedOffer`);
 *  - partial — reached a request (`reachedRequest`) and no further;
 *  - waiting — no request yet and still open: the agent's court or the writer's (`courtOf` is not "closed"), so gone quiet
 *              and nudge due are here;
 *  - closed  — no request ever, and closed (rejected, no response, withdrawn).
 * So full + partial is EXACTLY `isMore` (`reachedRequest`), the "asked for more" figure, for every query.
 */
export function resultGroupOf(q: Pick<Query, "id" | "status">, rows: Map<string, AnalyticsRow>): ResultGroup {
  const r = rows.get(q.id);
  if (r?.reachedFull || r?.reachedOffer) return "full";
  if (r?.reachedRequest) return "partial";
  return courtOf(q.status as QueryStatus) === "closed" ? "closed" : "waiting";
}

export function resultGroups(f: Pick<LetterFacts, "qs">, rows: Map<string, AnalyticsRow>): Record<ResultGroup, number> {
  const out: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
  for (const q of f.qs) out[resultGroupOf(q, rows)] += 1;
  return out;
}

/** The bar's label: the four names and their counts. */
export function resultBarLabel(g: Record<ResultGroup, number>): string {
  return RESULT_GROUPS.map((k) => `${RESULT_LABEL[k]}: ${g[k]}`).join(", ");
}

/** A share of all sent, whole per cent. */
export const pctOf = (n: number, sent: number): number => (sent ? Math.round((100 * n) / sent) : 0);

/* ── the queries table's order ── */
export type SortKey = "agent" | "status" | "sent";
/** Furthest along first: offer and signed, then the full rungs, the partial rungs, queried, then closed. */
const STATUS_RANK: Record<QueryStatus, number> = {
  [QueryStatus.SIGNED]: 0,
  [QueryStatus.OFFER]: 1,
  [QueryStatus.RESUBMITTED]: 2,
  [QueryStatus.REVISE_RESUBMIT]: 3,
  [QueryStatus.FULL_SENT]: 4,
  [QueryStatus.FULL_REQUESTED]: 5,
  [QueryStatus.PARTIAL_SENT]: 6,
  [QueryStatus.PARTIAL_REQUESTED]: 7,
  [QueryStatus.QUERIED]: 8,
  [QueryStatus.NO_RESPONSE]: 9,
  [QueryStatus.REJECTED]: 10,
  [QueryStatus.WITHDRAWN]: 11,
};
export const statusRank = (s: string): number => STATUS_RANK[s as QueryStatus] ?? 12;

/**
 * The table's rows in order. `dir` 1 is the column's natural order (Status: furthest along first; Agent: A to Z; Sent:
 * newest first); -1 reverses it. Ties go newest sent first, then by id, so the order is total.
 */
export function sortQueries<Q extends Pick<Query, "id" | "status" | "dateSent">>(qs: readonly Q[], key: SortKey, dir: 1 | -1, nameOf: (q: Q) => string): Q[] {
  const day = (q: Q) => dayOfStored(q.dateSent) ?? "";
  const newest = (a: Q, b: Q) => day(b).localeCompare(day(a)) || a.id.localeCompare(b.id);
  const cmp = (a: Q, b: Q): number => {
    if (key === "agent") return nameOf(a).localeCompare(nameOf(b), "en-GB", { sensitivity: "base" });
    if (key === "sent") return day(b).localeCompare(day(a));
    return statusRank(a.status) - statusRank(b.status);
  };
  return [...qs].sort((a, b) => (cmp(a, b) * dir) || newest(a, b));
}

/** The queries heading's line (the ref's): how many of the letter's queries have the sent file attached. */
export const attachedOfLine = (attached: number, sent: number): string => `${attached} of ${sent} have the letter you sent attached`;

/* ── v7: the plain Materials header's line and the no-letter notice ── */
/**
 * The line under "Query letters" (v7). `n` counts the letters on the list (not retired ones); `m` counts those out with
 * queries — at least one sent query credited to them, as the page counts "sent" (`letterFacts().sent`). The title is the
 * manuscript's, as plain text.
 */
export function lettersHeaderLine(n: number, m: number, title: string): string {
  if (n === 1) return `Managing 1 letter for ${title}, ${m > 0 ? "out with queries" : "not out with queries yet"}`;
  return `Managing ${n} different letters for ${title}, ${m > 0 ? `${m} of them out with queries` : "none of them out with queries yet"}`;
}

/** The blush notice for sent queries with no letter recorded (shown only above zero); `lead` is set in bold. */
export function noLetterNotice(count: number): { lead: string; rest: string; line: string; button: string } {
  const lead = count === 1 ? "1 query has no letter recorded." : `${count} queries have no letter recorded.`;
  const rest = count === 1 ? "Say which letter it went with, so it counts." : "Say which letter each one went with, so it counts.";
  return { lead, rest, line: `${lead} ${rest}`, button: count === 1 ? "Pick it" : "Pick them" };
}
