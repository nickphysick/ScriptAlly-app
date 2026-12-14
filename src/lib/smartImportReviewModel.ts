/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smart Import review — the pure working model behind the two-screen review UI. No React, no
 * Firebase: parsing a `SmartImportResult` into the editable `agents[]` + `queries[]` model, the
 * status/reason derivations the cards read, and converting the final model back into a
 * `SmartImportResult` for commitSmartImport. Kept standalone so it's unit-testable.
 *
 * Query shape (the redesign): a query carries its SENT date (the spine), an optional `timeline` of
 * later events lifted from notes, and a list of TYPED reasons. Each reason's wording + input is
 * derived from its code (queryReasonText / statusDirectionChoices) so copy stays consistent
 * run-to-run and the function payload stays tiny.
 */
import { firstStepOf } from "./stepOf";
import { MONTHS_SHORT } from "./dates";
import { QueryStatus } from "../types";
import { ParsedAgent, ParsedQuery, SmartImportResult, ReviewReasonCode, REVIEW_REASON_CODES, PageSource } from "../types/smartImport";
import { normaliseGenres } from "./manuscripts";
import { impliedRungs, assignTimes } from "./impliedRungs";
import { deriveStatus } from "./queryDerivation";

// ── Working model ───────────────────────────────────────────────────────────────────────────────
export interface ReviewAgent {
  id: string;            // = ParsedAgent.ref (stable)
  name: string;
  agency: string;
  agencyOnly: boolean;   // the "?" toggle — name unknown, referenced by agency
  genres: string[];
  website: string;
  /** null until the writer sets it in review: no file states whether an agent is open */
  submissionsOpen: boolean | null;
  /** 1–26; null when the file gave none and the writer has not set one */
  weeks: number | null;
  rating: number;        // 0–5 (0 = unrated)
  /** Per-reason items, each with its own friendly note + a resolved flag. Resolving a reason marks
   *  it done (struck-through sage note kept for confirmation) rather than dropping it; the card's
   *  status derives from whether any reason is still OPEN. The single `duplicate` reason lives on the
   *  group LEADER only — the whole duplicate cluster shares one notice. */
  reasons: ReasonItem[];
  mergeWith: string[];   // ids of likely-duplicate siblings (same agency); kept intact across resolve
  mergeResolved: boolean;
  deleted: boolean;
  /** Client-only. When this record was merged away on the duplicates stage, the id of the keeper its
   *  queries moved onto — the data behind the "✓ merged into …" resolve bar. NEVER reaches Firestore:
   *  merged-away records are `deleted` (excluded by modelToResult, which also picks fields explicitly). */
  mergedIntoId?: string;
  /** Which stage set this agent aside (when deleted) — lets the duplicates-stage reset restore only
   *  its own set-asides, and keeps duplicates-stage merges out of the generic agents/queries tray
   *  (they're recovered on the duplicates stage). Undefined until the agent is set aside. */
  setAsideStage?: "duplicates" | "agents" | "unidentified";
  /** Context shown in the set-aside tray for an auto-set-aside (unidentified) agent — the writer's own
   *  note ("submitted via QueryManager"), so the shelf explains itself rather than just listing it. */
  setAsideContext?: string;
  /** The writer chose "use the agent's name as primary reference" — import with NO agency yet (the
   *  empty agency is honest; resolvable later from the agent's profile). Lifts the blocking
   *  needs-agency gate without inventing a placeholder. Only meaningful when a name is present. */
  agencyWaived?: boolean;
  /** Photos only (smart-import-photos-v1): the model's readings of a name or agency the handwriting
   *  left unclear, best first. Read-only, for the "Name to check" question; never written. */
  readings?: string[];
}

/** Why a card asks something. `duplicate` resolves via the remove-one / keep-both controls; `mapping`
 *  is the low-confidence / flagged-by-the-mapper reason, resolved by "Mark as checked". */
export type CheckReason = "duplicate" | "mapping" | "reading" | "illegible";
/** `undoable` notes show an Undo beside "✓ Checked"; a destructively-merged duplicate is not. */
export interface ReasonItem { kind: CheckReason; note: string; resolved: boolean; undoable: boolean; }

/** Default note for the mapping reason when the mapper didn't supply a sentence of its own. */
export const MAPPING_NOTE = "We weren't fully sure we read this agent's details correctly — worth a quick look.";
// Agency-aware: an agency-less cluster (the Priya path) drops the dangling "at " rather than reading
// "…the same agent at , imported…".
export const dupNoteOpen = (agency: string) =>
  agency.trim()
    ? `Looks like the same agent at ${agency}, imported more than once — remove the duplicate, or keep both.`
    : `Looks like the same agent, imported more than once — remove the duplicate, or keep both.`;
// Count-aware: "both" only reads right for a 2-record cluster; 3+ says "all". Agency-aware like above.
export const dupNoteKept = (agency: string, count = 2) =>
  `${count > 2 ? "Kept all" : "Kept both"} — separate agents${agency.trim() ? ` at ${agency}` : ""}.`;
export const dupNoteMerged = "Merged the duplicate in — its queries moved across, nothing lost.";
/** The "they're not duplicates" control's label — never says "both" for a 3+ cluster. Pure + tested. */
export const keepBothLabel = (count: number) =>
  count > 2 ? "They're all different — keep them all" : "They're different — keep both";
/** The settled-cluster verdict label for a kept-apart cluster. */
export const keptClusterLabel = (count: number) => (count > 2 ? "Kept all" : "Kept both");

/** Status precedence: a missing agency surfaces as `needs-agency` (a question: add it, or carry on
 *  without one); any open reason — or an unresolved duplicate — is `needs-check`; otherwise
 *  `captured`. Since onboarding v9 the step's primary waits until none is left (lib/reviewGate). */
export type AgentStatus = "needs-agency" | "needs-check" | "captured";
export const hasOpenReasons = (a: ReviewAgent) => a.reasons.some((r) => !r.resolved);
export const agentStatus = (a: ReviewAgent, dupOpen = false): AgentStatus =>
  !a.agency.trim() && !a.agencyWaived ? "needs-agency" : hasOpenReasons(a) || dupOpen ? "needs-check" : "captured";
export const resolveReason = (a: ReviewAgent, kind: CheckReason): ReasonItem[] =>
  a.reasons.map((r) => (r.kind === kind ? { ...r, resolved: true } : r));

// ── Query working model ─────────────────────────────────────────────────────────────────────────
/** A later pipeline event on a query (editable): the event, its parsed date, and the verbatim note
 *  date it came from. */
export interface ReviewTimelineEvent { type: QueryStatus; date: string | null; raw: string | null; note?: string; }

/** A typed query reason. Copy + the right input are derived from `code` (queryReasonText /
 *  statusDirectionChoices). Resolving sets `resolved` — the row goes Ready when none remain open. */
export interface QueryReason { code: ReviewReasonCode; resolved: boolean; }

export interface ReviewQuery {
  id: string;
  agentRef: string;
  status: QueryStatus;
  /** The query's sent date — the spine. The row shows this date alongside the status. */
  sentDate: string | null;
  /** The verbatim Date-sent cell, kept so reason copy can quote what they wrote. */
  sentDateRaw: string | null;
  /** The verbatim Status cell, when the file's status could not be read (template path). */
  statusRaw?: string | null;
  /** Later events lifted from notes (editable). Seeds activity rungs on commit. */
  timeline: ReviewTimelineEvent[];
  /** Typed, resolvable reasons. A query can carry more than one. */
  reasons: QueryReason[];
  notes: string;
  /** Photos only, read-only, never written: where the entry sits on the writer's photo, its whole
   *  line verbatim, and an unexplained mark beside it. */
  src?: PageSource;
  lineRaw?: string;
  markRaw?: string;
  /** v1.2: the page's own key for that mark ("pass"); the review's alone, never committed. */
  markMeaning?: string;
  removed: boolean;
  removedReason?: "Agent removed" | "Removed by you";
  /** The timeline strip's "I don't have it": the sent date is unknown and the writer has said so.
   *  Client-only; modelToResult picks its fields explicitly and never carries it. */
  sentWaived?: boolean;
}

const friendly = (issues?: string[]): string | null =>
  issues && issues.length ? issues.join(" ") : null;

// ── Duplicate matching ────────────────────────────────────────────────────────────────────────────
// Normalise an agency for comparison: lowercase, drop "& co" and common trade words/suffixes so
// near-identical agencies match ("Pryce Lit" ≈ "Pryce Literary", "Okonkwo Lit" ≈ "Okonkwo Literary").
const AGENCY_NOISE = /\b(literary|lit|agency|agencies|associates|assoc|management|mgmt|books|media|group|company|ltd|llc|inc|the)\b/g;
export const agencyKey = (agency = ""): string =>
  agency.toLowerCase().replace(/&\s*co\b/g, " ").replace(AGENCY_NOISE, " ").replace(/[^a-z0-9]+/g, " ").trim();
const surnameOf = (name = "") => { const p = name.trim().toLowerCase().split(/\s+/).filter(Boolean); return p[p.length - 1] || ""; };
const firstOf = (name = "") => { const p = name.trim().toLowerCase().split(/\s+/).filter(Boolean); return p[0] || ""; };
// First names are compatible when equal, or one is an initial/abbreviation of the other ("j"/"jon"
// ≈ "jonathan", "m." ≈ "maria"). Trailing dots are ignored.
const firstNameCompatible = (a: string, b: string): boolean => {
  const x = a.replace(/\.$/, ""), y = b.replace(/\.$/, "");
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length === 1 || y.length === 1) return x[0] === y[0];
  return x.startsWith(y) || y.startsWith(x);
};
// Two NAMED agents are likely the same person when their surname matches and first names are
// compatible. (Agency-only agents have no name and never match this — agency-only stays its own.)
export const nameCompatible = (n1 = "", n2 = ""): boolean => {
  const s1 = surnameOf(n1), s2 = surnameOf(n2);
  if (!s1 || !s2 || s1 !== s2) return false;
  return firstNameCompatible(firstOf(n1), firstOf(n2));
};

/* ── Likely duplicates at the same agency (smart-import-photos v1.2) ─────────────────────────────
   A list written by hand shortens names: "Jonah P." on one line, "Jonah Petrakis" on the next, at
   "Heron" and "Heron Lit". Inside ONE agency the surname may also be an initial or a prefix of the
   other's, so long as one half of the name is whole on both sides: the same first name with a
   shortened surname, or the same surname with a shortened first name. Two shortened halves ("J. P."
   and "Jonah Petrakis") are not enough. Never applied without a matching agency, and never merged:
   the writer decides on the Duplicates step. */
const surnameShortOf = (a: string, b: string): boolean => {
  const x = a.replace(/\.$/, ""), y = b.replace(/\.$/, "");
  if (!x || !y || x === y) return false;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return long.startsWith(short);
};
export const nameCompatibleAtAgency = (n1 = "", n2 = ""): boolean => {
  if (nameCompatible(n1, n2)) return true;
  const p1 = n1.trim().split(/\s+/).filter(Boolean), p2 = n2.trim().split(/\s+/).filter(Boolean);
  if (p1.length < 2 || p2.length < 2) return false;           // a first name alone has no surname to shorten
  const f1 = firstOf(n1).replace(/\.$/, ""), f2 = firstOf(n2).replace(/\.$/, "");
  return f1 === f2 && surnameShortOf(surnameOf(n1), surnameOf(n2));
};
/** Two agency keys name one agency when equal, or when one is the other's first word(s): "heron" /
 *  "heron books" after the suffixes are gone ("Heron" / "Heron Lit" are already equal). */
export const agencyKeysMatch = (k1: string, k2: string): boolean => {
  if (!k1 || !k2) return false;
  if (k1 === k2) return true;
  const [short, long] = k1.length <= k2.length ? [k1, k2] : [k2, k1];
  return long.startsWith(short + " ");
};

/* ── The fuller name, when a duplicate set becomes one agent (v1.2.1) ────────────────────────────
   "Jonah P." at "Heron" and "Jonah Petrakis" at "Heron Lit" become "Jonah Petrakis" at "Heron Lit",
   whichever row is kept. A form is fuller when the other abbreviates it word by word: each word equal
   or a prefix ("P." of "Petrakis", "J." of "Jonah"), and any missing words at the end ("Jonah" of
   "Jonah Petrakis", "Heron" of "Heron Lit"). The fullest is the one form every other form in the set
   equals or abbreviates; with two different full forms there is none, and the kept row keeps its own. */
const wordsOf = (s: string): string[] => s.toLowerCase().split(/\s+/).map((w) => w.replace(/\.+$/, "")).filter(Boolean);
/** True when `short` is `long` written shorter (never when they are the same form). */
export const abbreviates = (short: string, long: string): boolean => {
  const s = wordsOf(short), l = wordsOf(long);
  if (l.length === 0 || s.length > l.length) return false;
  if (!s.every((w, i) => l[i].startsWith(w))) return false;
  return s.length < l.length || s.some((w, i) => w !== l[i]);
};
const sameForm = (a: string, b: string): boolean => wordsOf(a).join(" ") === wordsOf(b).join(" ");
const fullestOf = (kept: string, forms: string[]): string => {
  const all = forms.filter((f) => f.trim());
  const top = all.find((c) => all.every((o) => sameForm(o, c) || abbreviates(o, c)));
  return top && !sameForm(top, kept) ? top : kept;
};
/** The name and agency the one agent takes. `edited`: the writer has changed a name or agency in the
 *  set, so the kept row's own values stand (their word always wins). */
export function fullerIdentity(set: { name: string; agency: string }[], kept: { name: string; agency: string }, edited = false): { name: string; agency: string } {
  if (edited) return { name: kept.name, agency: kept.agency };
  const keptKey = agencyKey(kept.agency);
  const agencies = set.map((m) => m.agency).filter((a) => !keptKey || agencyKeysMatch(agencyKey(a), keptKey));
  return { name: fullestOf(kept.name, set.map((m) => m.name)), agency: fullestOf(kept.agency, agencies) };
}

// ── Query dates, status options & reason copy ────────────────────────────────────────────────────
const MONTHS = MONTHS_SHORT;
/** Format an ISO date for display; null → "date needed" (never a fabricated date). */
/** The day part of a stored date. The template parser gives a full timestamp (`…T00:00:00.000Z`)
 *  where Smart Import gives `YYYY-MM-DD`; a date field and `fmtDate` both need the day alone. */
export const dayOf = (iso: string | null | undefined): string => (iso ?? "").slice(0, 10);
export const fmtDate = (iso: string | null): string => {
  if (!iso) return "date needed";
  // Read the day part only: a full timestamp used to fall through and print raw.
  const [y, m, d] = dayOf(iso).split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : iso;
};
export const QUERY_STATUS_OPTIONS: QueryStatus[] = [
  QueryStatus.QUERIED, QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT,
  QueryStatus.FULL_REQUESTED, QueryStatus.FULL_SENT, QueryStatus.REVISE_RESUBMIT,
  QueryStatus.OFFER, QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE,
];
export const hasOpenQueryReasons = (q: ReviewQuery) => q.reasons.some((r) => !r.resolved);
export const queryStatusOf = (q: ReviewQuery): "needs-check" | "captured" =>
  hasOpenQueryReasons(q) ? "needs-check" : "captured";

/** The date shown on a query row: its sent date (the spine), regardless of status. */
export const currentDate = (q: ReviewQuery): string | null => q.sentDate;

// ── Two-tier review classification (overview + pills + guided overlay all read this) ──────────────
// Every tier but READY is gated (onboarding v9): a step's primary waits until it is empty. FIX is an
// unresolved duplicate, decided on its own duplicates stage BEFORE the per-record review. `sharpen`
// keeps its v5 name and now means NEEDS AN ANSWER: a missing agency, a row with no agent and no
// agency, an agent's "mapping" flag, or a query's typed reasons. Some can be answered "I don't have
// it" (an agency, a missing date); none can be walked past. Everything else is READY.
export type ReviewTier = "ready" | "fix" | "sharpen";

/** Agents in an unresolved duplicate cluster — the leaders carrying an open `duplicate` reason and
 *  every sibling they merge with. */
export function unresolvedDuplicateAgentIds(agents: ReviewAgent[]): Set<string> {
  const ids = new Set<string>();
  for (const a of agents) {
    if (a.deleted) continue;
    if (a.mergeWith.length && a.reasons.some((r) => r.kind === "duplicate" && !r.resolved)) {
      ids.add(a.id);
      for (const m of a.mergeWith) ids.add(m);
    }
  }
  return ids;
}

export const agentTier = (a: ReviewAgent, inUnresolvedDup: boolean): ReviewTier =>
  inUnresolvedDup ? "fix"                                                    // the only hard fix (duplicates stage)
    : (!a.agency.trim() && !a.agencyWaived) || a.reasons.some((r) => r.kind !== "duplicate" && !r.resolved) ? "sharpen"
    : "ready";

export const queryTier = (q: ReviewQuery): ReviewTier =>
  q.reasons.some((r) => !r.resolved) ? "sharpen" : "ready";

/** A single population's counts. Its tiers always reconcile to `total` — every live record in that
 *  population sits in exactly one tier. `fix` is a duplicate to decide; `sharpen` is a record that
 *  needs an answer. A record with multiple reasons counts ONCE (by tier, not reason). */
export interface PopulationTally { total: number; ready: number; fix: number; sharpen: number; }
export interface ReviewTallies { agents: PopulationTally; queries: PopulationTally; }

/** Per-population tier counts — NEVER pooled across agents and queries (that was the "37 ready" bug:
 *  19 ready agents + 18 ready queries summed into one meaningless number). Each population reconciles
 *  to its own total. (Agents carry `fix` only for an unresolved duplicate — decided on the duplicates
 *  stage, which waits for it, so it is 0 by the time the per-record agents review runs.) A record
 *  with multiple reasons counts ONCE (by tier). */
export function reviewTallies(agents: ReviewAgent[], queries: ReviewQuery[]): ReviewTallies {
  const liveAgents = agents.filter((a) => !a.deleted);
  const liveQueries = queries.filter((q) => !q.removed);
  const dupIds = unresolvedDuplicateAgentIds(agents);
  const ag: PopulationTally = { total: liveAgents.length, ready: 0, fix: 0, sharpen: 0 };
  for (const a of liveAgents) {
    if (dupIds.has(a.id)) ag.fix++;
    else if ((!a.agency.trim() && !a.agencyWaived) || a.reasons.some((r) => r.kind !== "duplicate" && !r.resolved)) ag.sharpen++;
    else ag.ready++;
  }
  const qy: PopulationTally = { total: liveQueries.length, ready: 0, fix: 0, sharpen: 0 };
  for (const q of liveQueries) {
    if (q.reasons.some((r) => !r.resolved)) qy.sharpen++; else qy.ready++; // multi-reason → counted once
  }
  return { agents: ag, queries: qy };
}

const isReviewReasonCode = (c: unknown): c is ReviewReasonCode =>
  typeof c === "string" && (REVIEW_REASON_CODES as readonly string[]).includes(c);
/** Reason codes that describe the AGENT's identity (name/agency), not the query. Handled on the
 *  Agents stage; stripped from query reasons so they never render as query noise. */
export const AGENT_IDENTITY_CODES = new Set<ReviewReasonCode>(["check-name", "needs-identifying"]);
/** Photos only: the two codes about the agent's NAME or AGENCY. The model sets them on a query (its
 *  shape has reasons on queries only); parseModel moves them onto that query's agent, where the
 *  Agents step asks them. */
export const AGENT_PHOTO_CODES: Record<string, CheckReason> = { "check-reading": "reading", "illegible-agency": "illegible" };
/** The reasons that are about the SENT date. A query carrying one is already being asked for it. */
export const SENT_DATE_CODES = new Set<ReviewReasonCode>(["no-date", "unreadable-date", "ambiguous-date", "missing-day", "serial-outlier", "two-dates"]);
const coerceStatus = (s: unknown): QueryStatus | null =>
  typeof s === "string" && (Object.values(QueryStatus) as string[]).includes(s) ? (s as QueryStatus) : null;

/** Whether a status is a "full" or "partial" material stage (drives the status-direction choices). */
const isPartialStage = (s: QueryStatus) => s === QueryStatus.PARTIAL_REQUESTED || s === QueryStatus.PARTIAL_SENT;

/** The two real choices a `status-direction` flag offers — sent-by-me vs requested-by-agent, for the
 *  material (full/partial) implied by the best-guess status. */
export function statusDirectionChoices(status: QueryStatus): { label: string; status: QueryStatus }[] {
  return isPartialStage(status)
    ? [{ label: "I sent the partial", status: QueryStatus.PARTIAL_SENT },
       { label: "The agent requested it", status: QueryStatus.PARTIAL_REQUESTED }]
    : [{ label: "I sent the full", status: QueryStatus.FULL_SENT },
       { label: "The agent requested it", status: QueryStatus.FULL_REQUESTED }];
}

/** Lowercase a status for prose ("Full Requested" → "full requested"). */
const lc = (s: string) => s.toLowerCase();

/**
 * The plain-English message for a typed query reason, in the Form-11 voice — specific about what we
 * saw, never apologetic, fix offered in place. Assembled from the code (+ the query's own values),
 * so wording stays consistent run-to-run and the function payload stays tiny.
 */
export function queryReasonText(code: ReviewReasonCode, q: ReviewQuery): string {
  switch (code) {
    case "two-dates": {
      const ev = q.timeline[0];
      const evLabel = ev ? lc(ev.type) : "a later step";
      const sent = q.sentDate ? fmtDate(q.sentDate) : (q.sentDateRaw || "the first date");
      const evDate = ev?.date ? fmtDate(ev.date) : (ev?.raw || "the second date");
      return `We found two dates here. We've read ${sent} as the day you sent the query, and ${evDate} — from your note — as the day the ${evLabel} happened. Right way round?`;
    }
    case "missing-day":
      return `You've got ${q.sentDateRaw || "a month and year"} here, but no specific day. Pin it to a date, or keep it as just the month?`;
    case "serial-outlier":
      return `We read this as ${fmtDate(q.sentDate)} — but that's well outside your other dates (it came through as a stray spreadsheet number). Is that right, or shall we set it?`;
    case "no-date":
      return `We don't have a date for this one. When did you send the query?`;
    /* The template parser's own two sentences (templateImport.ts), quoting the cell back. The
       unreadable one ends on the review's existing date question, because here the fix is a date
       picker and "Try YYYY-MM-DD" would describe a cell the writer can no longer edit. */
    case "unreadable-date":
      return `We couldn't read "${q.sentDateRaw ?? ""}" as a date. When did you send the query?`;
    case "ambiguous-date":
      return `"${q.sentDateRaw ?? ""}" could be two different dates. Which did you mean?`;
    case "unreadable-response-date":
      return `We couldn't read "${q.timeline[0]?.raw ?? ""}" as a date. When was the last response?`;
    case "ambiguous-response-date":
      return `"${q.timeline[0]?.raw ?? ""}" could be two different dates. Which did you mean?`;
    case "status-direction":
      return isPartialStage(q.status)
        ? `Did you send the partial manuscript, or did the agent request it from you?`
        : `Did you send the full manuscript, or did the agent request it from you?`;
    case "status-wording":
      return `We've read this as '${lc(q.status)}' — does that look right, or is it further along?`;
    case "check-name":
      return `This looked more like a note than a name, so we've filed the real part and kept the rest in your notes${q.notes ? ` ("${q.notes}")` : ""}. Does that look right?`;
    case "needs-identifying":
      return q.notes
        ? `We couldn't tell who this one was for — it just said "${q.notes}". Who was it? You can name the agent or agency on the Agents step.`
        : `We couldn't tell who this one was for. You can name the agent or agency on the Agents step.`;
    /* Photos only. The first two are asked on the Agents step (parseModel moves them onto the
       agent), so these lines are only a fallback; the deck's own words are DECK_WORDS'. */
    case "check-reading":
      return "Handwriting can read more than one way. Check the name on the Agents step.";
    case "illegible-agency":
      return "We couldn't make out the agency. You can add it on the Agents step.";
    case "crossed-out":
      return "This line is crossed out. What does that mean for this query?";
    case "mark-unclear":
      if (q.markRaw && q.markMeaning) return `There's a "${q.markRaw}" after this line, and your key says ${q.markRaw} means "${q.markMeaning}". Is that right?`;
      return `There's a "${q.markRaw ?? "mark"}" beside this line. Where does this one stand?`;
    /* Two-door import v1: the deck draws both itself (DeckQuestions); these lines are the fallback. */
    case "dates-out-of-order":
      return "A step is dated before the step it follows. Which date needs changing?";
    case "outcome-missing":
      return "Something happened after this was sent, and your sheet doesn't say what. What was it?";
  }
}

/** The label a row wears while it asks something: the reason's own name. The two agent keys cover
 *  the agents step; the ReviewReasonCode arm covers the queries step. Pure + tested so the wording
 *  stays consistent run-to-run. (It also carried a `headline` for the guided walk's card; the walk
 *  is retired and nothing read it.) The detailed question + inputs come from queryReasonText and the
 *  row's own panel. */
export type FocusReasonKey = "agent-needs-agency" | "agent-mapping" | ReviewReasonCode;
export function focusReasonMeta(key: FocusReasonKey): { pill: string } {
  switch (key) {
    case "agent-needs-agency": return { pill: "No agency name" };
    case "agent-mapping":      return { pill: "Detail to check" };
    case "two-dates":          return { pill: "Two dates found" };
    case "missing-day":        return { pill: "Day to confirm" };
    case "serial-outlier":     return { pill: "Date to confirm" };
    case "no-date":            return { pill: "Date needed" };
    case "unreadable-date":    return { pill: "Date needed" };
    case "ambiguous-date":     return { pill: "Date to confirm" };
    case "unreadable-response-date": return { pill: "Date needed" };
    case "ambiguous-response-date":  return { pill: "Date to confirm" };
    case "status-direction":   return { pill: "Status to clarify" };
    case "status-wording":     return { pill: "Status to clarify" };
    case "check-name":         return { pill: "Name to check" };
    case "needs-identifying":  return { pill: "Who's this for?" };
    case "check-reading":      return { pill: "Name to check" };
    case "illegible-agency":   return { pill: "Agency to check" };
    case "crossed-out":        return { pill: "Crossed out" };
    case "mark-unclear":       return { pill: "Mark to explain" };
    case "dates-out-of-order": return { pill: "Dates out of order" };
    case "outcome-missing":    return { pill: "Outcome missing" };
  }
}

/** Parse the AI result into the editable working model. Duplicate detection: named agents at a
 *  near-identical agency (agencyKey) with compatible names are clustered as likely the same person. */
export function parseModel(result: SmartImportResult): { agents: ReviewAgent[]; queries: ReviewQuery[] } {
  const agents: ReviewAgent[] = (result.agents || []).map((a) => ({
    id: a.ref,
    name: (a.name || "").trim(),
    agency: (a.agency || "").trim(),
    agencyOnly: !((a.name || "").trim()) && !!(a.agency || "").trim(),
    genres: normaliseGenres(a.genres), // validate raw import genres against the allow-list; drop unknowns

    website: a.website ?? "",
    submissionsOpen: null,
    weeks: a.responseTimeWeeks && a.responseTimeWeeks > 0 ? Math.min(26, a.responseTimeWeeks) : null,
    rating: 0,
    // A named agent flags only for a GENUINE detail issue from the mapper — never for an abbreviated
    // or missing name. An agency-only agent (no name) is valid and carries no reason → Captured.
    reasons: ((a.name || "").trim() && a.issues && a.issues.length
      ? [{ kind: "mapping", note: friendly(a.issues) || MAPPING_NOTE, resolved: false, undoable: true } as ReasonItem]
      : []),
    ...(a.readings && a.readings.length ? { readings: a.readings.slice(0, 3) } : {}),
    mergeWith: [],
    mergeResolved: false,
    deleted: false,
  }));

  // Duplicate clusters: named agents likely the same person — surname match + initial/abbrev-compatible
  // first name (nameCompatible) — are clustered for the writer to confirm. Agency is a POSITIVE signal:
  // named agents at a near-identical agency (agencyKey: suffix/noise stripped) bucket together
  // ("j pryce"/"Jonathan Pryce" at "Pryce Lit"/"Pryce Literary"). Both agencies present and
  // different ⇒ separate buckets, never compared (a real differentiator). Agency-only (no name)
  // agents never cluster. The LEADER carries the dedupe control + `duplicate` reason.
  //
  // Agency-LESS named agents match EITHER SIDE (Tier 3 · Phase 6 — the one-absent extension):
  //  · a name compatible with EXACTLY ONE present-agency cluster JOINS it — surfaced as a
  //    probable duplicate for review, never auto-merged (the review gate decides, as ever);
  //  · a name matching clusters at TWO different agencies is genuinely ambiguous — guessing a
  //    merge target would misdirect the writer, so it stays in the pool, unflagged;
  //  · the leftover pool clusters among itself on name alone (the both-absent path — the
  //    original fix for the two agency-less "Priya Raman" rows).
  const byAgency = new Map<string, ReviewAgent[]>();
  let agencyLess: ReviewAgent[] = [];
  for (const a of agents) {
    if (!a.name.trim()) continue;                  // need a name to cluster on (agency-only never clusters)
    const key = agencyKey(a.agency);
    if (key) (byAgency.get(key) ?? byAgency.set(key, []).get(key)!).push(a);
    else agencyLess.push(a);                        // agency missing → the name-only pool
  }
  /* v1.2: agency keys where one is the other's first word(s) ("heron" / "heron books") are one
     bucket. Keys are joined to the shortest key they match, so two longer names never meet through
     a shorter one unless each matches it. */
  const keys = [...byAgency.keys()].sort((a, b) => a.length - b.length || a.localeCompare(b));
  for (const k of keys) {
    const into = keys.find((s) => s !== k && s.length < k.length && byAgency.has(s) && agencyKeysMatch(s, k));
    if (into) { byAgency.get(into)!.push(...byAgency.get(k)!); byAgency.delete(k); }
  }
  // Sub-cluster a group transitively (j ↔ jon ↔ jonathan all merge) — shared by both passes. Inside
  // an agency the looser name rule applies; the agency-less pool keeps the strict one.
  const subCluster = (group: ReviewAgent[], same: (a: string, b: string) => boolean = nameCompatible): ReviewAgent[][] => {
    const clusters: ReviewAgent[][] = [];
    for (const a of group) {
      const hit = clusters.find((c) => c.some((m) => same(m.name, a.name)));
      if (hit) hit.push(a); else clusters.push([a]);
    }
    return clusters;
  };
  const agencyClusters = [...byAgency.values()].flatMap((g) => subCluster(g, nameCompatibleAtAgency));
  agencyLess = agencyLess.filter((a) => {
    const hits = agencyClusters.filter((c) => c.some((m) => nameCompatible(m.name, a.name)));
    if (hits.length !== 1) return true; // 0 = nothing to join; 2+ = ambiguous — stays in the pool
    hits[0].push(a); // joins AFTER the present-agency members, so the leader keeps its agency
    return false;
  });
  for (const cluster of [...agencyClusters, ...subCluster(agencyLess, nameCompatible)]) {
    if (cluster.length < 2) continue;
    const [leader, ...rest] = cluster;
    leader.mergeWith = rest.map((r) => r.id);
    if (!leader.reasons.some((r) => r.kind === "duplicate")) {
      leader.reasons.unshift({ kind: "duplicate", note: dupNoteOpen(leader.agency), resolved: false, undoable: true });
    }
  }

  const queries: ReviewQuery[] = (result.queries || []).map((q, i) => {
    const status = coerceStatus(q.status) ?? QueryStatus.QUERIED;
    const timeline: ReviewTimelineEvent[] = (q.timeline || []).map((t) => ({
      type: coerceStatus(t.type) ?? status,
      date: t.date ?? null,
      raw: t.raw ?? null,
      ...(t.note ? { note: t.note } : {}),
    }));
    // Agent-identity codes (check-name / needs-identifying) are about the AGENT's name/agency, not the
    // query — they're handled on the Agents stage (agency-only agents are captured/editable there; the
    // truly-unidentifiable are auto-set-aside). Strip them here so they never echo as query noise.
    const reasons: QueryReason[] = (q.reasons || [])
      .filter((c): c is ReviewReasonCode => isReviewReasonCode(c) && !AGENT_IDENTITY_CODES.has(c) && !(c in AGENT_PHOTO_CODES))
      .map((code) => ({ code, resolved: false }));
    /* Photos: a name or agency to check is asked on the AGENT (once, however many of its queries
       carry it). */
    const agent = agents.find((a) => a.id === q.agentRef);
    for (const c of q.reasons || []) {
      const kind = AGENT_PHOTO_CODES[c as string];
      if (agent && kind && !agent.reasons.some((r) => r.kind === kind)) agent.reasons.push({ kind, note: "", resolved: false, undoable: true });
    }
    /* v1.1: ONE DATE IS NEVER SHOWN AS TWO EVENTS. When the sent date is also one of the query's
       event dates, the read gave one written date twice: it stays on the event, the sent date is
       unknown, and the no-date question below asks for it. (The assembler does the same for a fresh
       read; this catches any result that reaches the review without it.) */
    let sentDate = q.sentDate ?? null, sentDateRaw = q.sentDateRaw ?? null;
    if (sentDate && timeline.some((t) => t.date === sentDate)) {
      sentDate = null; sentDateRaw = null;
      for (let k = reasons.length - 1; k >= 0; k--) if (SENT_DATE_CODES.has(reasons[k].code)) reasons.splice(k, 1);
    }
    /* v9: A MISSING SENT DATE IS ASKED ABOUT, ON BOTH PATHS. Smart Import already flags its own
       ("no-date"); the template path passed a blank cell in silence, so the row arrived as ready
       and undated. The query still lands undated if the writer says they do not have the date. */
    if (!sentDate && !reasons.some((r) => SENT_DATE_CODES.has(r.code))) reasons.push({ code: "no-date", resolved: false });
    return {
      id: `q${i}`,
      agentRef: q.agentRef,
      status,
      sentDate,
      sentDateRaw,
      ...(q.statusRaw ? { statusRaw: q.statusRaw } : {}),
      timeline,
      reasons,
      notes: q.notes ?? "",
      ...(q.src ? { src: q.src } : {}),
      ...(q.lineRaw ? { lineRaw: q.lineRaw } : {}),
      ...(q.markRaw ? { markRaw: q.markRaw } : {}),
      ...(q.markRaw && q.markMeaning ? { markMeaning: q.markMeaning } : {}),
      removed: false,
    };
  });

  return { agents, queries };
}

// ── Photos (smart-import-photos-v1): answering the new questions ─────────────────────────────────
/** The other crossed-out queries still waiting for an answer. */
export const openCrossedOthers = (queries: readonly ReviewQuery[], exceptId: string): ReviewQuery[] =>
  queries.filter((x) => !x.removed && x.id !== exceptId && x.reasons.some((r) => r.code === "crossed-out" && !r.resolved));

/**
 * A crossed-out line's answer, for these queries. Passed → Rejected, No response → No Response, and
 * "I never sent it" leaves the query out of the import (its agent is kept). Each answers the question.
 */
export function applyCrossedAnswer(queries: ReviewQuery[], ids: readonly string[], answer: "rejected" | "no-response" | "never"): ReviewQuery[] {
  const set = new Set(ids);
  return queries.map((x) => {
    if (!set.has(x.id)) return x;
    const reasons = x.reasons.map((r) => (r.code === "crossed-out" ? { ...r, resolved: true } : r));
    if (answer === "never") return { ...x, reasons, removed: true, removedReason: "Removed by you" as const };
    return { ...x, reasons, status: answer === "rejected" ? QueryStatus.REJECTED : QueryStatus.NO_RESPONSE };
  });
}

/** Settle an agent's photo question (a name to check, an agency that couldn't be read) with the
 *  writer's answer: the patch applied, the reason resolved. */
export function settleAgentReason(agents: ReviewAgent[], id: string, kind: CheckReason, patch: Partial<ReviewAgent>): ReviewAgent[] {
  return agents.map((x) => (x.id === id ? { ...x, ...patch, reasons: x.reasons.map((r) => (r.kind === kind ? { ...r, resolved: true } : r)) } : x));
}

/** Pure cascade for the agents-screen bin: marks the agent deleted and all its not-yet-removed queries
 *  removed. Extracted from the UI's remove() handler so it can be unit-tested without React. */
export function applyAgentRemoval(
  agents: ReviewAgent[],
  queries: ReviewQuery[],
  id: string
): { agents: ReviewAgent[]; queries: ReviewQuery[] } {
  return {
    agents: agents.map((a) => (a.id === id ? { ...a, deleted: true } : a)),
    queries: queries.map((q) =>
      q.agentRef === id && !q.removed ? { ...q, removed: true, removedReason: "Agent removed" as const } : q
    ),
  };
}

/** On entering review, an agent with NEITHER a name NOR an agency can't be identified or imported —
 *  and unlike a named agent it has nothing to key on, so the blocking needs-agency gate would be a
 *  dead end. Instead, auto-set it aside (recoverable via the tray, with a "Name it instead" escape):
 *  mark it deleted with stage "unidentified" + the writer's own note as context, and cascade its
 *  queries to removed. A "has a name, no agency" agent (Priya/Owen) is NOT touched — that's prompt A's
 *  needs-agency card. Returns new arrays (pure); applied once at review init. */
export function seedUnidentifiedSetAside(
  agents: ReviewAgent[],
  queries: ReviewQuery[],
  /** v9: the review no longer sets these rows aside by itself. It asks, and "Remove this row"
   *  sets aside that ONE row through here, so the skipped-rows notice lists it exactly as before. */
  only?: string,
): { agents: ReviewAgent[]; queries: ReviewQuery[] } {
  const unidentified = new Set(agents.filter((a) => !a.deleted && !a.name.trim() && !a.agency.trim() && (only === undefined || a.id === only)).map((a) => a.id));
  if (unidentified.size === 0) return { agents, queries };
  const noteFor = (id: string) => queries.find((q) => q.agentRef === id && (q.notes || "").trim())?.notes?.trim();
  return {
    agents: agents.map((a) => (unidentified.has(a.id)
      ? { ...a, deleted: true, setAsideStage: "unidentified" as const, setAsideContext: noteFor(a.id) }
      : a)),
    queries: queries.map((q) =>
      unidentified.has(q.agentRef) && !q.removed ? { ...q, removed: true, removedReason: "Agent removed" as const } : q
    ),
  };
}

/**
 * The rows the review set aside BY ITSELF (no agent name, no agency) that are still set aside — what
 * the import leaves out without the writer having chosen to. One entry per query of such a row, or
 * one for the row itself when it carried no query. A row the writer named ("Name it instead") is no
 * longer set aside and is not here; a row the writer removed on purpose never was.
 */
export function autoSetAsideRows(agents: ReviewAgent[], queries: ReviewQuery[]): { status: string; sentDate: string | null }[] {
  const out: { status: string; sentDate: string | null }[] = [];
  for (const a of agents) {
    if (!a.deleted || a.setAsideStage !== "unidentified") continue;
    const mine = queries.filter((q) => q.agentRef === a.id);
    if (mine.length === 0) out.push({ status: "", sentDate: null });
    for (const q of mine) out.push({ status: q.status, sentDate: q.sentDate });
  }
  return out;
}

/** A duplicate cluster as the duplicates stage renders it: the open (unresolved) members, plus a
 *  resolution verdict once it's settled. `type` is "open" while 2+ members are still live; "merge"
 *  only once it's down to a single keeper; "keepboth" when the writer chose to keep them apart. */
export interface DupCluster {
  leaderId: string;
  members: ReviewAgent[];
  openMembers: ReviewAgent[];
  resolved: boolean;
  type: "open" | "merge" | "keepboth";
  survivor?: ReviewAgent;
}

/** Build the duplicate clusters from the working agents (incl. resolved/removed ones, so the
 *  duplicates stage can show settled clusters on revisit). Anchored on each cluster's leader (the
 *  only member that carries `mergeWith`). Extracted from the UI so the classification is unit-tested.
 *
 *  A cluster is "merge" ONLY once a single live member remains — a partially-resolved 3-way (one set
 *  aside, two still open) stays "open", so removing one member never collapses the rest. */
export function buildClusters(agents: ReviewAgent[]): DupCluster[] {
  const out: DupCluster[] = [];
  const seen = new Set<string>();
  for (const a of agents) {
    if (seen.has(a.id) || a.mergeWith.length === 0) continue;
    const members = [a, ...a.mergeWith.map((id) => agents.find((x) => x.id === id)).filter((x): x is ReviewAgent => !!x)];
    members.forEach((m) => seen.add(m.id));
    const openMembers = members.filter((m) => !m.deleted);
    const anyDeleted = members.some((m) => m.deleted);
    const anyResolvedFlag = members.some((m) => m.mergeResolved);
    // "merge" only when down to one keeper; 2+ live members ⇒ still an open cluster (no premature collapse).
    const type: DupCluster["type"] = anyDeleted && openMembers.length <= 1 ? "merge" : (anyResolvedFlag && !anyDeleted) ? "keepboth" : "open";
    const resolved = type !== "open";
    const survivor = type === "merge" ? openMembers[0] : a;
    out.push({ leaderId: a.id, members, openMembers, resolved, type, survivor });
  }
  return out;
}

/** Follow a merged-away record's `mergedIntoId` to the FINAL live keeper — handling a keeper that was
 *  itself later merged away (m1→L, then L→m2 ⇒ m1 resolves to m2). Stops at the first live record (or
 *  a broken/cyclic chain). Pure: read-only over the working agents. */
export function resolveMergeKeeper(agents: ReviewAgent[], startId: string): string {
  let id = startId;
  for (let i = 0; i < 12; i++) {
    const a = agents.find((x) => x.id === id);
    if (!a || !a.deleted || !a.mergedIntoId || a.mergedIntoId === id) break;
    id = a.mergedIntoId;
  }
  return id;
}

/** Records merged away on the duplicates stage (deleted, with a recorded keeper), grouped by their
 *  FINAL live keeper — the data behind the per-keeper "✓ merged into …" resolve bars. This is the ONLY
 *  way merged-away records resurface for rendering: buildClusters deliberately drops them (clearing the
 *  removed record's mergeWith is the remove-one-removes-two regression fix), so the bars read from here,
 *  never from clustering. Pure + unit-tested. */
export function mergedAwayByKeeper(agents: ReviewAgent[]): Map<string, ReviewAgent[]> {
  const out = new Map<string, ReviewAgent[]>();
  for (const a of agents) {
    if (!a.deleted || a.setAsideStage !== "duplicates" || !a.mergedIntoId) continue;
    const keeperId = resolveMergeKeeper(agents, a.mergedIntoId);
    (out.get(keeperId) ?? out.set(keeperId, []).get(keeperId)!).push(a);
  }
  return out;
}

/** Fill in the fuller name (v1.2.1) on a merge the writer did not make by picking a row. `originals`
 *  is each agent's name and agency as read from the file, so an edit by the writer can be seen. */
export interface FillIdentity { originals: ReadonlyMap<string, { name: string; agency: string }>; }
export const originalsOf = (agents: ReviewAgent[]): FillIdentity["originals"] =>
  new Map(agents.map((a): [string, { name: string; agency: string }] => [a.id, { name: a.name, agency: a.agency }]));

/** Pure core of "Remove this one" on the duplicates stage (Fix 4 + the leader-removal fix). Sets aside
 *  ONLY the clicked record (`deleted` + setAsideStage "duplicates"), repoints its queries to the
 *  surviving keeper, and re-seats the rest of the cluster on a LIVE leader so a 3-way takes two
 *  deliberate removals to reach one keeper. The set-aside record's `mergeWith` is CLEARED — otherwise a
 *  removed *leader* would still anchor a phantom cluster and `buildClusters` would read the open
 *  remainder as a completed merge (the "remove one removes two" regression). The cluster auto-resolves
 *  only when a single member remains. Pure: returns new arrays; the UI keeps the snapshot/undo/toast. */
export function removeDuplicateRecord(
  agents: ReviewAgent[],
  queries: ReviewQuery[],
  removedId: string,
  fill?: FillIdentity
): { agents: ReviewAgent[]; queries: ReviewQuery[]; survivorId: string | null } {
  const leader = agents.find((a) => !a.deleted && !a.mergeResolved && a.mergeWith.length > 0 && (a.id === removedId || a.mergeWith.includes(removedId)));
  if (!leader) return { agents, queries, survivorId: null };
  const groupIds = [leader.id, ...leader.mergeWith].filter((id) => !(agents.find((x) => x.id === id)?.deleted));
  const remaining = groupIds.filter((id) => id !== removedId);
  if (remaining.length === 0) return { agents, queries, survivorId: null }; // never set aside the last member
  const survivorId = remaining.includes(leader.id) ? leader.id : remaining[0]; // queries consolidate here
  const resolvingToOne = remaining.length === 1;
  const newLeaderId = survivorId;
  const newMergeWith = remaining.filter((id) => id !== newLeaderId);

  /* v1.2.1: when the set becomes one agent and the writer did not pick the row, the agent takes the
     set's fuller name and agency, from the rows still live in it. A row the writer has already
     removed ("Remove this one") was their choice, so its name never comes back. */
  const identity = resolvingToOne && fill ? (() => {
    const set = agents.filter((a) => groupIds.includes(a.id));
    const edited = set.some((a) => { const o = fill.originals.get(a.id); return !!o && (o.name !== a.name || o.agency !== a.agency); });
    const kept = agents.find((a) => a.id === survivorId)!;
    return fullerIdentity(set, kept, edited);
  })() : null;
  const nextQueries = queries.map((q) => (q.agentRef === removedId ? { ...q, agentRef: survivorId } : q));
  const nextAgents = agents.map((a) => {
    // Set aside the clicked record only — and clear its mergeWith so it can never anchor a cluster.
    // Record the keeper its queries moved onto (mergedIntoId) for the "merged into …" resolve bar; this
    // is read-only presentation data and never re-enters clustering (which still keys off mergeWith).
    if (a.id === removedId) return { ...a, deleted: true, setAsideStage: "duplicates" as const, mergeWith: [], mergedIntoId: survivorId };
    if (resolvingToOne) {
      // One left → cluster resolved; the keeper drops its duplicate flag with a "merged" note.
      if (a.id === survivorId) {
        const reasons = a.reasons.some((r) => r.kind === "duplicate")
          ? a.reasons.map((r) => (r.kind === "duplicate" ? { ...r, resolved: true, undoable: false, note: dupNoteMerged } : r))
          : a.reasons;
        return { ...a, ...(identity ?? {}), mergeResolved: true, mergeWith: [], reasons };
      }
      return a;
    }
    // 2+ remain → cluster stays open. Re-seat the leader (carrying an open duplicate reason) and its
    // mergeWith; the other remaining members are plain siblings (no duplicate reason of their own).
    if (a.id === newLeaderId) {
      const reasons = a.reasons.some((r) => r.kind === "duplicate" && !r.resolved)
        ? a.reasons
        : [{ kind: "duplicate" as CheckReason, note: dupNoteOpen(a.agency), resolved: false, undoable: true }, ...a.reasons.filter((r) => r.kind !== "duplicate")];
      return { ...a, mergeResolved: false, mergeWith: newMergeWith, reasons };
    }
    if (remaining.includes(a.id)) return { ...a, mergeResolved: false, mergeWith: [], reasons: a.reasons.filter((r) => r.kind !== "duplicate") };
    return a;
  });
  return { agents: nextAgents, queries: nextQueries, survivorId };
}

// ── Duplicate-query collapse (Priya part 2) ──────────────────────────────────────────────────────
/** Two import rows are IDENTICAL when they sit at the same status on the same date — a literal
 *  copy-paste with nothing to reconcile. The duplicates flow routes these to the slim resolve bar,
 *  not the reconcile card. Both-null dates count as identical. */
export const rowsIdentical = (a: ReviewQuery, b: ReviewQuery): boolean =>
  a.status === b.status && (a.sentDate ?? null) === (b.sentDate ?? null);

/** The furthest-along status by the engine's order (ladder then off-ladder) — used only to SEED
 *  impliedRungs so the full implied history is built. The collapsed query's real current status is
 *  read back from the timed rungs (deriveStatus), never from this. */
const ladderMax = (statuses: QueryStatus[]): QueryStatus =>
  statuses.reduce((a, b) => (QUERY_STATUS_OPTIONS.indexOf(b) > QUERY_STATUS_OPTIONS.indexOf(a) ? b : a), statuses[0] ?? QueryStatus.QUERIED);

/** The current status the engine derives over the UNION of a cluster's rows — built as the exact
 *  committed rung shape (impliedRungs + assignTimes) then read back with deriveStatus, so it equals
 *  what recomputeQuery writes post-commit. The reconcile card's DEFAULT kept status (no divergence).
 *  Notes are irrelevant to derivation, so the seed omits them. */
export function derivedCurrentStatus(rows: ReviewQuery[]): QueryStatus {
  const seed: ParsedQuery = {
    agentRef: rows[0]?.agentRef ?? "",
    status: ladderMax(rows.map((r) => r.status)),
    sentDate: firstStepOf(rows, (r) => r.status === QueryStatus.QUERIED)?.sentDate ?? null,
    timeline: rows.flatMap((r) => [{ type: r.status, date: r.sentDate, raw: r.sentDateRaw }, ...r.timeline]),
    notes: "",
  };
  return deriveStatus(assignTimes(impliedRungs(seed), 0).map((t) => ({ resultingStatus: t.status, date: t.ms })));
}

/** Collapse duplicate rows (the same submission recorded at different stages) into ONE query whose
 *  history is the UNION of the rows' rungs — each row becomes a timeline event carrying its own
 *  status, date and note. The kept status DEFAULTS to the engine derivation (derivedCurrentStatus),
 *  so the collapsed query equals what recomputeQuery writes — no divergence; `keptStatus` applies the
 *  writer's explicit override (selecting the other row on the card). The kept row (matching the kept
 *  status) lends id/agentRef; the others' facts ride its history. Pure: returns a new ReviewQuery.
 *  (Caller removes the absorbed rows + agent.) */
export function reconcileRows(rows: ReviewQuery[], keptStatus?: QueryStatus): ReviewQuery {
  // Every row becomes a timeline event at its own status/date, carrying its note (the harvest). A row
  // literally at QUERIED donates the spine date so the query's dateSent is set; otherwise unknown.
  const queriedRow = firstStepOf(rows, (r) => r.status === QueryStatus.QUERIED);
  const sentDate = queriedRow?.sentDate ?? null;
  const sentDateRaw = queriedRow?.sentDateRaw ?? null;
  const timeline: ReviewTimelineEvent[] = rows.flatMap((r) => [
    { type: r.status, date: r.sentDate, raw: r.sentDateRaw, ...(r.notes.trim() ? { note: r.notes.trim() } : {}) },
    ...r.timeline,
  ]);
  const status = keptStatus ?? derivedCurrentStatus(rows);
  const keeper = firstStepOf(rows, (r) => r.status === status) ?? rows[0];
  return { ...keeper, status, sentDate, sentDateRaw, timeline, notes: "", reasons: [], removed: false, removedReason: undefined };
}

/** Resolve a flagged cluster by COLLAPSING its query rows into one (the part-2 path) rather than the
 *  additive merge. Reuses removeDuplicateRecord for the agent side (set aside the duplicate, repoint
 *  its queries to the survivor, resolve the dup reason), then reconciles the survivor's now-merged
 *  query rows into a single derived-history query and drops the absorbed row(s). `keptStatus` carries
 *  the card's override. If fewer than 2 rows remain to collapse, the additive merge stands untouched.
 *  Pure: returns new arrays (the UI keeps the snapshot/undo). */
export function applyDuplicateCollapse(
  agents: ReviewAgent[],
  queries: ReviewQuery[],
  removedId: string,
  keptStatus?: QueryStatus,
  fill?: FillIdentity
): { agents: ReviewAgent[]; queries: ReviewQuery[]; survivorId: string | null } {
  const merged = removeDuplicateRecord(agents, queries, removedId, fill);
  if (!merged.survivorId) return merged;
  const survivorId = merged.survivorId;
  const rows = merged.queries.filter((q) => !q.removed && q.agentRef === survivorId);
  if (rows.length < 2) return merged; // nothing to collapse — the additive merge stands
  const collapsed = reconcileRows(rows, keptStatus);
  const absorbed = new Set(rows.filter((r) => r.id !== collapsed.id).map((r) => r.id));
  const nextQueries = merged.queries.map((q) =>
    q.id === collapsed.id ? collapsed
      : absorbed.has(q.id) ? { ...q, removed: true, removedReason: "Removed by you" as const }
      : q
  );
  return { agents: merged.agents, queries: nextQueries, survivorId };
}

/** Convert the final working model back into a SmartImportResult for commitSmartImport. Excludes
 *  deleted agents / removed queries, carries merge-repointed agentRefs, and writes each query's
 *  edited spine (sentDate) + timeline straight through. null stays null (never fabricated). */
export function modelToResult(result: SmartImportResult, agents: ReviewAgent[], queries: ReviewQuery[]): SmartImportResult {
  const origAgents = new Map((result.agents || []).map((a) => [a.ref, a]));
  const agentsOut: ParsedAgent[] = agents.filter((a) => !a.deleted).map((a) => {
    /* The photo read's readings are the review's alone: never carried towards a write. */
    const { readings: _readings, ...o } = origAgents.get(a.id) ?? ({ ref: a.id, name: a.name } as ParsedAgent);
    return { ...o, ref: a.id, name: a.name, agency: a.agency, genres: a.genres, website: a.website || o?.website,
      // what the file gave or the writer set in review; null where neither did
      responseTimeWeeks: a.weeks,
      starRating: a.rating >= 1 && a.rating <= 5 ? a.rating : null,
      submissionStatus: a.submissionsOpen == null ? null : a.submissionsOpen ? "Open" : "Closed",
    };
  });
  // Cross-reference guard: exclude queries whose agent was deleted even if the cascade missed them.
  const survivingAgentIds = new Set(agentsOut.map((a) => a.ref));
  const queriesOut: ParsedQuery[] = queries.filter((q) => !q.removed && survivingAgentIds.has(q.agentRef)).map((q) => {
    const o = (result.queries || [])[Number(q.id.slice(1))];
    return {
      agentRef: q.agentRef,
      status: q.status,
      sentDate: q.sentDate,
      sentDateRaw: q.sentDateRaw ?? o?.sentDateRaw ?? null,
      timeline: q.timeline.map((t) => ({ type: t.type, date: t.date, raw: t.raw, ...(t.note ? { note: t.note } : {}) })),
      notes: q.notes ?? o?.notes ?? "",
    };
  });
  return { agents: agentsOut, queries: queriesOut };
}

/** Presentation only: render any QueryStatus named in prose lowercase + single-quoted (e.g. "mapped
 *  to Queried" → "mapped to 'queried'"). The enum stays exact for logic — this is just for note text. */
const STATUS_PROSE_RE = new RegExp(
  "['‘’\"]?(" + QUERY_STATUS_OPTIONS.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|") + ")['‘’\"]?",
  "gi",
);
export const quoteStatuses = (text: string): string =>
  text.replace(STATUS_PROSE_RE, (_m, s: string) => `'${s.toLowerCase()}'`);

/**
 * ⚠️ ONE DEFINITION OF "ALL CLEAR", SHARED BY EVERY SCREEN IN THE REVIEW.
 *
 * The chassis used to signal this with an animated rim, and each stage handed it a different
 * computation — the agents screen its own `needCount`, the queries screen `qLookCount`, the
 * duplicates screen `clusters.length` — while the overview used a fourth (the tallies). Four
 * answers to one question, on screens a writer moves between in seconds. Whatever carries the
 * state, it has to be reading the same number, or "all clear" means something different depending
 * on where you are standing.
 *
 * `fix` and `sharpen` both count: a duplicate awaits a decision and a `sharpen` record awaits an
 * answer, and since onboarding v9 the step's primary waits for both.
 */
export function reviewNeedCount(agents: ReviewAgent[], queries: ReviewQuery[]): number {
  const t = reviewTallies(agents, queries);
  return t.agents.fix + t.agents.sharpen + t.queries.sharpen;
}

/** True when nothing anywhere in the import is waiting on the writer. */
export const reviewAllClear = (agents: ReviewAgent[], queries: ReviewQuery[]): boolean =>
  reviewNeedCount(agents, queries) === 0;
