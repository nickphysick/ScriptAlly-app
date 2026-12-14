/**
 * Asked again v1 (design-refs/asked-again-v1, 14 Dec 2026) — THE REQUEST PICTURE: the one place a query's requests are
 * decided. Given a query's thread it returns the open request, whether each request is a first request, a request for
 * more or a changed request, the send it follows, its materials, the day it was asked and the day it was changed, and
 * any request recorded twice. Every surface that words or acts on a request reads it (lib/requestVoice words it);
 * nothing else decides these things.
 *
 * The rules (docs/decisions/query-centre.md, "Asked again v1"):
 *   1 OPEN       a request is open until a send answers it, the agent passes or offers, or the writer withdraws
 *   2 CHANGED    a request of the same kind while one is open changes the open one: it keeps its first date, the later
 *                materials replace the earlier, and the change date is kept
 *   3 REPLACED   a request of a different kind while one is open replaces it (one request is open: the later one)
 *   4 MORE       a request after a send of the same kind is a request for MORE
 *   5 MATERIALS  what was asked for is a list of real materials, or "didn't say"; text that matches no material is a
 *                note, never the thing asked for
 *   6 TWICE      two same-kind requests on the same day with nothing between are one request, flagged as recorded twice
 *   7 STAGE      no new stored stage: "More requested" is a label in place of the stage name (lib/requestVoice)
 *   8 COUNTING   any rate or tally of requests counts a query once per kind (`requestKindsOf`)
 *
 * Old histories are READ by these rules, never rewritten (no migration). A pair the writer has said were "two different
 * requests" (Housekeeping) is read by rule 2 instead of rule 6 (`distinct`).
 */
import { QueryStatus } from "../types";
import { byEventOrder, dropSupersededProvisional, getActivityTime, normalizeResultingStatus } from "./queryDerivation";
import type { StepMaterial } from "./stepMaterials";

export type RequestKind = "partial" | "full" | "rr";
export type RequestRole = "first" | "more" | "changed";

export interface PictureRequest {
  kind: RequestKind;
  status: QueryStatus;
  /** first / more / changed (a request for more that was later changed stays "more"; `changedMs` says so) */
  role: RequestRole;
  more: boolean;
  /** every step folded into this request, oldest first: [0] is the step it was first asked on */
  ids: string[];
  /** the step the thread draws for it (the latest folded step: the cause the task and the desk act on) */
  drawnId: string | null;
  /** the day it was first asked (ms) */
  askedMs: number;
  /** the day it was last changed (rule 2), or null */
  changedMs: number | null;
  /** the send it follows (rule 4), or null */
  followsId: string | null;
  followsMs: number | null;
  /** what was asked for: real materials only (rule 5); empty = "didn't say" */
  mats: StepMaterial[];
  /** a typed note: the reply's note, else any text that matched no material */
  note: string | null;
  /** rule 6: the pair recorded twice ([kept, duplicate]), or null */
  twice: { keepId: string; dupId: string; ms: number } | null;
  /** still open (rule 1) */
  open: boolean;
  /** the send that answered it, or null */
  answeredById: string | null;
}

export interface RequestPicture {
  requests: PictureRequest[];
  /** the open request, if any (at most one) */
  open: PictureRequest | null;
  /** step id → the request it belongs to */
  byStep: Map<string, PictureRequest>;
  /** steps folded into another (never a step of their own: no row, no task) */
  folded: Set<string>;
}

const KIND_OF: Partial<Record<QueryStatus, RequestKind>> = {
  [QueryStatus.PARTIAL_REQUESTED]: "partial",
  [QueryStatus.FULL_REQUESTED]: "full",
  [QueryStatus.REVISE_RESUBMIT]: "rr",
};
/** the send that answers a request of each kind (rule 4 reads "a send of the same kind") */
const SEND_KIND: Partial<Record<QueryStatus, RequestKind>> = {
  [QueryStatus.PARTIAL_SENT]: "partial",
  [QueryStatus.FULL_SENT]: "full",
  [QueryStatus.RESUBMITTED]: "rr",
};
/* a pass, an offer, a withdrawal, the query closing — or the query being sent again (a re-query puts it back at Queried,
   and the stage is no longer a request) — ends an open request */
const CLOSERS = new Set<QueryStatus>([QueryStatus.REJECTED, QueryStatus.OFFER, QueryStatus.WITHDRAWN, QueryStatus.SIGNED, QueryStatus.NO_RESPONSE, QueryStatus.QUERIED]);

export const requestKindOf = (s: unknown): RequestKind | null => KIND_OF[normalizeResultingStatus(s) as QueryStatus] ?? null;
export const isRequestStatus = (s: unknown): boolean => requestKindOf(s) !== null;

const REAL_KINDS = new Set(["letter", "synopsis", "sample", "full"]);
const LEGACY_UNITS: Record<string, StepMaterial["unit"]> = { pages: "pages", chapters: "chapters", words: "words" };

/**
 * Rule 5 — a step's materials, as real materials, and its words. `materials` entries of a real kind are kept whole; an
 * "other" entry's text is a note. A step with no `materials` array is read from the older fields: a positive number of
 * pages / chapters / words is a sample, "full" is the full manuscript; anything else (`askedFor`, a word in the quantity)
 * is text, so a note.
 */
export function requestMaterials(evt: Record<string, unknown>): { mats: StepMaterial[]; note: string | null } {
  const texts: string[] = [];
  let mats: StepMaterial[] = [];
  if (Array.isArray(evt.materials)) {
    for (const m of evt.materials) {
      if (!m || typeof m !== "object") continue;
      const x = m as StepMaterial;
      if (REAL_KINDS.has(String(x.kind))) {
        /* a sample of no size names no amount: it is still a sample (the sample control's own default is the desk's) */
        mats.push({ ...x });
      } else if (typeof x.text === "string" && x.text.trim()) texts.push(x.text.trim());
    }
  } else {
    const type = String(evt.materialsType ?? "").toLowerCase();
    const n = Number(String(evt.materialsQuantity ?? "").trim());
    if (LEGACY_UNITS[type] && Number.isInteger(n) && n > 0) mats = [{ kind: "sample", unit: LEGACY_UNITS[type], n }];
    else if (type === "full") mats = [{ kind: "full" }];
  }
  if (!mats.length && typeof evt.askedFor === "string" && evt.askedFor.trim()) texts.push(evt.askedFor.trim());
  const reply = typeof evt.replyNote === "string" && evt.replyNote.trim() ? evt.replyNote.trim() : null;
  const note = reply ?? (texts.length ? [...new Set(texts)].join(" · ") : null);
  return { mats, note };
}

const dayOf = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

/** a pair the writer has said were two different requests (Housekeeping), keyed `${keepId}|${dupId}` */
export const distinctKey = (keepId: string, dupId: string) => `${keepId}|${dupId}`;

/**
 * The picture, from a query's thread: loose events (`{ id, ...data }`, as `buildTimelineRows` takes them) or
 * subcollection docs (`{ id, data }`). The steps are read in `byEventOrder` after the superseded provisional rungs go
 * (`dropSupersededProvisional`), exactly as the thread draws them.
 */
export function requestPicture(
  thread: readonly Record<string, unknown>[],
  o: { distinct?: ReadonlySet<string> } = {},
): RequestPicture {
  const events = thread.map((e) => (e && typeof e === "object" && "data" in e && e.data && typeof e.data === "object" ? { id: e.id, ...(e.data as Record<string, unknown>) } : e));
  const kept = dropSupersededProvisional(events, (e) => ({ status: e.resultingStatus ?? e.type, provisional: e.dateProvisional === true }));
  /* the history as the derivation reads it (queryDerivation statusDeciders, recomputeFields subcollectionDocToDerivable):
     a step's stage is its `resultingStatus`, else its type; and A RECONSTRUCTED STEP NEVER OUTRANKS A REAL EVENT (Nick,
     28 Sep) — it counts only while the history holds no real stage step. So the picture and the query's stored fields
     (lib/requestPictures) read the same history, locked over the generated threads (requestPictures.test.ts). */
  const stageOf = (e: Record<string, unknown>) => normalizeResultingStatus(e.resultingStatus) ?? normalizeResultingStatus(e.type);
  const real = kept.some((e) => e.reconstructed !== true && stageOf(e) !== null);
  const steps = kept
    .filter((e) => !real || e.reconstructed !== true)
    .map((e, i) => ({ e, status: stageOf(e), time: getActivityTime(e.createdAt), id: typeof e.id === "string" ? e.id : "", i }))
    .filter((x): x is typeof x & { status: QueryStatus } => x.status !== null)
    .sort(byEventOrder);

  const requests: PictureRequest[] = [];
  const byStep = new Map<string, PictureRequest>();
  const folded = new Set<string>();
  const lastSend: Partial<Record<RequestKind, { id: string; ms: number }>> = {};
  let open: PictureRequest | null = null;
  /* "nothing between" (rule 6): the previous stage step was this same open request */
  let prevWasOpen = false;

  for (const s of steps) {
    const kind = KIND_OF[s.status];
    if (kind) {
      const { mats, note } = requestMaterials(s.e);
      if (open && open.kind === kind) {
        const firstMs = open.askedMs;
        const sameDay = prevWasOpen && dayOf(firstMs) === dayOf(s.time) && !(o.distinct?.has(distinctKey(open.ids[open.ids.length - 1], s.id)));
        folded.add(s.id);
        open.ids.push(s.id);
        open.drawnId = s.id || open.drawnId;
        byStep.set(s.id, open);
        if (sameDay) {
          /* rule 6: one request, recorded twice — its first date stays; as with any later entry (rule 2), materials it names
             replace the earlier's (the thread draws the later step, so the drawn row and the request agree) */
          if (!open.twice) open.twice = { keepId: open.ids[0], dupId: s.id, ms: s.time };
          if (mats.length) open.mats = mats;
          if (note) open.note = note;
        } else {
          /* rule 2: a change to the open request — first date kept, later materials replace, change date kept */
          open.changedMs = s.time;
          if (mats.length) open.mats = mats;
          if (note) open.note = note;
          if (open.role === "first") open.role = "changed";
        }
        prevWasOpen = true;
        continue;
      }
      /* rule 3 (a different kind replaces the open one) or a new request: rule 4 decides "more" */
      if (open) open.open = false;
      const sent = kind !== "rr" ? lastSend[kind] ?? null : null;
      const r: PictureRequest = {
        kind, status: s.status, role: sent ? "more" : "first", more: !!sent,
        ids: [s.id], drawnId: s.id || null, askedMs: s.time, changedMs: null,
        followsId: sent?.id ?? null, followsMs: sent?.ms ?? null,
        mats, note, twice: null, open: true, answeredById: null,
      };
      requests.push(r);
      byStep.set(s.id, r);
      open = r;
      prevWasOpen = true;
      continue;
    }
    prevWasOpen = false;
    const sendKind = SEND_KIND[s.status];
    if (sendKind) lastSend[sendKind] = { id: s.id, ms: s.time };
    /* a resubmission is a full going back out (the derivation's own rule, queryDerivation derivePipelineDates'
       fullSentDate), so a full asked for after it is asked for more — the same answer the query's stored fields give
       (lib/requestPictures storedRequestOf), locked over the generated threads */
    if (s.status === QueryStatus.RESUBMITTED) lastSend.full = { id: s.id, ms: s.time };
    /* rule 1: a send answers the open request; a pass, an offer, a withdrawal (or the query closing) ends it */
    if (open && (sendKind || CLOSERS.has(s.status))) { open.open = false; if (sendKind) open.answeredById = s.id || null; open = null; }
  }
  return { requests, open, byStep, folded };
}

/** Rule 8 — the request kinds a query has had, each once however many times it was asked */
export function requestKindsOf(thread: readonly Record<string, unknown>[]): Set<RequestKind> {
  return new Set(requestPicture(thread).requests.map((r) => r.kind));
}

/**
 * Part 3 rule 5 — the check every write path makes before it saves a request step. `null` when the step may be saved;
 * otherwise why not, and what to do instead:
 *   "open-same-kind"  a request of this kind is open: change it (rule 2), never add a second
 *   "free-text"       what was asked for is text, not materials: keep the text as a note
 */
export type RequestRefusal = { why: "open-same-kind"; open: PictureRequest } | { why: "free-text"; text: string };
export function checkRequestWrite(
  thread: readonly Record<string, unknown>[],
  step: { status: QueryStatus; materials?: readonly unknown[] | null; askedFor?: unknown },
): RequestRefusal | null {
  const kind = KIND_OF[step.status];
  if (!kind) return null;
  const pic = requestPicture(thread);
  if (pic.open && pic.open.kind === kind) return { why: "open-same-kind", open: pic.open };
  if (typeof step.askedFor === "string" && step.askedFor.trim()) return { why: "free-text", text: step.askedFor.trim() };
  const other = (step.materials ?? []).find((m) => !!m && typeof m === "object" && !REAL_KINDS.has(String((m as StepMaterial).kind)));
  if (other) return { why: "free-text", text: String((other as StepMaterial).text ?? "") };
  return null;
}
