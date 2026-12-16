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
 *   7 STAGE      no new stored stage and no label of its own: the stored stage names it (v1.2 removed the More-requested label)
 *   8 COUNTING   any rate or tally of requests counts a query once per kind (`requestKindsOf`)
 *
 * Old histories are READ by these rules, never rewritten by the app on its own: the one-time heal (lib/requestHeal)
 * recomputes stored fields only, and a step is deleted only when the writer chooses "Keep one". A pair the writer has
 * said were "two different requests" (Housekeeping) is read by rule 2 instead of rule 6 (`distinct`, keyed on the later
 * step).
 */
import { isPickedOther } from "./stepMaterials";
import { QueryStatus } from "../types";
import { byEventOrder, dropSupersededProvisional, getActivityTime, normalizeResultingStatus } from "./queryDerivation";
import type { StepMaterial } from "./stepMaterials";
import { MONTHS_SHORT } from "./dates";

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
  /** Card replies v1 (BAKED 5) — a partial a full replaced while it was open (rule 3): the full's step. Set on that case
   *  only; the row reads "Replaced by a later request" (lib/requestVoice `replacedFlag`). */
  replacedById?: string | null;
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
      if (REAL_KINDS.has(String(x.kind)) || isPickedOther(x)) {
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

/** the Housekeeping task for a request recorded twice, and the flag the writer's "They were two different requests"
 *  leaves: a task flag of this type keyed on the LATER step's id (lib/requestPictures distinctOf) */
export const TWICE_TASK = "request_twice";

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
        /* "They were two different requests" (Part 5 rule 2): the writer's answer, keyed on the later step, reads the pair
           by rule 2 as a change */
        const sameDay = prevWasOpen && dayOf(firstMs) === dayOf(s.time) && !o.distinct?.has(s.id);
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
      if (open) { open.open = false; if (open.kind === "partial" && kind === "full") open.replacedById = s.id || null; }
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
  /* rule 2, written: a request changed while open is changed IN PLACE (Part 3 rule 4, `planRequestWrite`), and today's
     rules give a step no field for the change date, so it rides at the head of the step's `note` (Step 0.4) */
  const byId = new Map(steps.map((x) => [x.id, x.e]));
  for (const r of requests) {
    for (const id of r.ids) {
      const ms = changedMsOf(byId.get(id)?.note);
      if (ms != null && (r.changedMs == null || ms > r.changedMs)) { r.changedMs = ms; if (r.role === "first") r.role = "changed"; }
    }
  }
  return { requests, open, byStep, folded };
}

/* ── the change date, in the step's note ("Changed 18 Nov 2026. …") ── */
const CHANGED_HEAD = /^Changed (\d{1,2}) ([A-Z][a-z]{2}) (\d{4})\.\s*/;
/** the change date a request step's note carries, or null */
export function changedMsOf(note: unknown): number | null {
  const m = typeof note === "string" ? CHANGED_HEAD.exec(note) : null;
  if (!m) return null;
  const mon = (MONTHS_SHORT as readonly string[]).indexOf(m[2]);
  return mon < 0 ? null : new Date(Number(m[3]), mon, Number(m[1]), 12).getTime();
}
/** a request step's note with its change date at the head (any earlier change date replaced) */
export function withChangedNote(note: unknown, ms: number): string {
  const d = new Date(ms);
  const rest = (typeof note === "string" ? note : "").replace(CHANGED_HEAD, "");
  return `Changed ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}.${rest ? ` ${rest}` : ""}`;
}

/**
 * Part 3 rules 3–5 — what a write path saves for a request step. Every write path asks this before it saves one:
 *   "new"     a new step (a first request, a request for more, or a different kind replacing the open one, rule 3)
 *   "change"  a request of this kind is open: its own step is changed in place (rule 2) and no second step is saved
 * Either way, text that names no material is kept as a note (`note`), never as the thing asked for (rule 5).
 */
export type RequestWrite =
  | { mode: "new"; mats: StepMaterial[]; note: string | null }
  | { mode: "change"; open: PictureRequest; stepId: string; mats: StepMaterial[]; note: string | null };
export function planRequestWrite(
  thread: readonly Record<string, unknown>[],
  step: { status: QueryStatus; materials?: readonly unknown[] | null; askedFor?: unknown; note?: string | null },
): RequestWrite | null {
  const kind = KIND_OF[step.status];
  if (!kind) return null;
  const mats: StepMaterial[] = [];
  const texts: string[] = [];
  if (typeof step.note === "string" && step.note.trim()) texts.push(step.note.trim());
  for (const m of step.materials ?? []) {
    if (!m || typeof m !== "object") continue;
    const x = m as StepMaterial;
    if (REAL_KINDS.has(String(x.kind)) || isPickedOther(x)) mats.push({ ...x });
    else if (typeof x.text === "string" && x.text.trim()) texts.push(x.text.trim());
  }
  if (typeof step.askedFor === "string" && step.askedFor.trim()) texts.push(step.askedFor.trim());
  const note = texts.length ? [...new Set(texts)].join(" · ").slice(0, 500) : null;
  const pic = requestPicture(thread);
  if (pic.open && pic.open.kind === kind) {
    /* the latest step folded into it: the one whose materials the picture reads last (an old history may hold two) */
    const stepId = pic.open.ids[pic.open.ids.length - 1];
    return { mode: "change", open: pic.open, stepId, mats, note };
  }
  return { mode: "new", mats, note };
}

/**
 * The open request's own step, changed (rule 2): its first date, kind and stage kept; the new materials replace the old
 * (an empty list is "didn't say"); the older ways of saying what was asked for go; the new note, if any, replaces the
 * old; and the change date rides at the head of `note`.
 */
export function changedStepData(prev: Record<string, unknown>, next: { mats: readonly StepMaterial[]; note: string | null }, changeMs: number): Record<string, unknown> {
  const { materialsType: _t, materialsQuantity: _q, askedFor: _a, materials: _m, ...kept } = prev;
  void _t; void _q; void _a; void _m;
  return {
    ...kept,
    materials: next.mats.map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined))),
    ...(next.note ? { replyNote: next.note } : {}),
    note: withChangedNote(prev.note, changeMs),
  };
}

/** Rule 8 — the request kinds a query has had, each once however many times it was asked */
export function requestKindsOf(thread: readonly Record<string, unknown>[]): Set<RequestKind> {
  return new Set(requestPicture(thread).requests.map((r) => r.kind));
}

