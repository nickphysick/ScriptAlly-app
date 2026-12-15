/**
 * Asked again v1 — A QUERY'S OPEN REQUEST, FOR THE SURFACES THAT HOLD ONLY THE QUERY: read off its stored fields.
 *
 * Ruling (14 Dec): no per-query listener on sign-in and no rules change. Stage A listened to every open query's
 * history (70 listeners on the harness, 320 at 300 open queries); this reads what `recomputeQuery` — the single writer
 * of a query's derived fields — already stores from that same history:
 *
 *  - the open request's KIND is the stage (`status` is the history's latest step: queryDerivation deriveStatus);
 *  - it is a request for MORE when a send of that kind is on record on or before it (`partialSentDate` / `fullSentDate`,
 *    which counts a resubmission as a full going back out). Locked against the request picture over the generated
 *    threads (requestPictures.test.ts), with ONE named exception: a send whose date is unknown (an imported step, "date
 *    needed") is not on the stored record, so the lists read the request after it as a first request while the
 *    history's own surfaces say "asked for more";
 *  - the day it was ASKED is the stored request date, which the derivation keeps on a changed request's FIRST date
 *    (rule 2), and which the one-time heal (lib/requestHeal) brings up to date on old queries.
 *
 * A request's MATERIALS are not stored and no list surface needs them: a request for more is "Send {A} more" everywhere
 * (ruling 14 Dec). What was asked for shows only where the history is loaded — the thread's chips, the desk's line under
 * the hawk, the starting ticks — and those read the full picture (lib/requestPicture) from it.
 */
import { QueryStatus, type Query } from "../types";
import { isRequestStatus, requestPicture, TWICE_TASK, type PictureRequest, type RequestKind, type RequestPicture } from "./requestPicture";

/** what the stored fields say about a query's open request */
export interface StoredRequest { kind: RequestKind; status: QueryStatus; more: boolean; askedMs: number | null }
type StoredFields = Pick<Query, "status"> & Partial<Pick<Query, "partialSentDate" | "fullSentDate" | "partialRequestedDate" | "fullRequestedDate">>;

const ms = (v: unknown): number | null => {
  const t = typeof v === "string" ? Date.parse(v) : v && typeof v === "object" && "toMillis" in v ? (v as { toMillis(): number }).toMillis() : NaN;
  return Number.isFinite(t) ? t : null;
};
const has = (v: unknown) => v != null && v !== "";

/* a send of the kind on record ON OR BEFORE the request: the stage being the request puts every real send before it, but
   a reconstructed send (history nobody recorded) can be dated after it, and does not answer it */
const sentBefore = (sent: unknown, asked: number | null) => has(sent) && (asked == null || (ms(sent) ?? -Infinity) <= asked);
export function storedRequestOf(q: StoredFields): StoredRequest | null {
  switch (String(q.status)) {
    case QueryStatus.PARTIAL_REQUESTED: { const a = ms(q.partialRequestedDate); return { kind: "partial", status: QueryStatus.PARTIAL_REQUESTED, more: sentBefore(q.partialSentDate, a), askedMs: a }; }
    case QueryStatus.FULL_REQUESTED: { const a = ms(q.fullRequestedDate); return { kind: "full", status: QueryStatus.FULL_REQUESTED, more: sentBefore(q.fullSentDate, a), askedMs: a }; }
    case QueryStatus.REVISE_RESUBMIT: return { kind: "rr", status: QueryStatus.REVISE_RESUBMIT, more: false, askedMs: null };
    default: return null;
  }
}

/* the queries by id, for the surfaces that hold only an id (the Query Centre row, Responses, search): set by DbProvider
   each time its queries array changes — a map rebuild, no read and no listener */
let byId = new Map<string, StoredFields>();
export function indexQueries(qs: readonly (StoredFields & { id: string })[]): void { byId = new Map(qs.map((q) => [q.id, q])); }

/** the query's open request, from its stored fields (or, given only an id, the indexed query's) */
export function openRequestOf(q: { id: string } & Partial<StoredFields>): StoredRequest | null {
  const f = q.status !== undefined ? (q as StoredFields) : byId.get(q.id);
  return f ? storedRequestOf(f) : null;
}

/** the stored request date for each kind */
const STORED: Record<RequestKind, keyof Query | null> = { partial: "partialRequestedDate", full: "fullRequestedDate", rr: null };
/** the day a request of `kind` was asked (rule 2: a changed request keeps its first date — the derivation stores it so) */
export function requestAskedMs(q: Query, kind: RequestKind): number | null {
  const f = STORED[kind];
  return f ? ms(q[f]) : null;
}

/**
 * A feed row's request (the top-level `activities` row): the picture over that query's own feed rows, which the feed
 * already holds — the feed's own record, read with no further read. `folded`: the row is a change to an open request,
 * or the same request recorded twice — it makes no feed line of its own.
 */
export interface FeedRow { id: string; queryId?: string | null; logEntryId?: string | null; resultingStatus?: unknown; date?: unknown; materials?: unknown }
export function feedRequestOf(a: FeedRow, rows: readonly FeedRow[], cache: Map<string, RequestPicture> = new Map()): { req: PictureRequest | null; folded: boolean } {
  const qid = a.queryId ?? "";
  if (!qid || !isRequestStatus(a.resultingStatus)) return { req: null, folded: false };
  const pic = cache.get(qid) ?? (() => {
    const p = requestPicture(rows.filter((x) => x.queryId === qid && x.resultingStatus)
      .map((x) => ({ id: x.logEntryId || x.id, type: x.resultingStatus, resultingStatus: x.resultingStatus, createdAt: x.date, materials: x.materials })));
    cache.set(qid, p);
    return p;
  })();
  const id = a.logEntryId || a.id;
  return { req: pic.byStep.get(id) ?? null, folded: pic.folded.has(id) };
}

/**
 * Asked again v1.2 — A QUERY'S OPEN REQUEST, FROM THE FEED THE APP ALREADY HOLDS (no further read): what the To-do row's
 * second line names ("{Agent name} · Pages 11 to 60, synopsis"). Null when nothing is open.
 */
export function openRequestFromFeed(qid: string, rows: readonly FeedRow[]): PictureRequest | null {
  if (!qid) return null;
  const l = rows.filter((x) => x.queryId === qid && x.resultingStatus);
  if (!l.some((x) => isRequestStatus(x.resultingStatus))) return null;
  return requestPicture(l.map((x) => ({ id: x.logEntryId || x.id, type: x.resultingStatus, resultingStatus: x.resultingStatus, createdAt: x.date, materials: x.materials })),
    { distinct: distinctIds }).open;
}

/**
 * Asked again v1 · Part 5 rule 2 — A REQUEST RECORDED TWICE, FROM THE FEED THE APP ALREADY HOLDS (no further read).
 * "They were two different requests" is the writer's answer for good: a task flag of type TWICE_TASK keyed on the later
 * step's id (`queryId` holds that step id), resolved. A later step on the query never brings the question back, and the
 * pair is then read by rule 2, as a change.
 */
export function distinctOf(flags: readonly { taskType: string; queryId?: string; resolvedAt?: string }[]): Set<string> {
  return new Set(flags.filter((f) => f.taskType === TWICE_TASK && f.resolvedAt && f.queryId).map((f) => f.queryId!));
}

/** each query whose request is recorded twice, with the pair: from the queries' own feed rows */
export function twicePairs(rows: readonly FeedRow[], distinct: ReadonlySet<string> = new Set()): Map<string, NonNullable<PictureRequest["twice"]> & { kind: RequestKind }> {
  const byQ = new Map<string, FeedRow[]>();
  for (const r of rows) {
    if (!r.queryId || !r.resultingStatus) continue;
    const l = byQ.get(r.queryId); if (l) l.push(r); else byQ.set(r.queryId, [r]);
  }
  const out = new Map<string, NonNullable<PictureRequest["twice"]> & { kind: RequestKind }>();
  for (const [qid, l] of byQ) {
    if (l.filter((x) => isRequestStatus(x.resultingStatus)).length < 2) continue;
    const pic = requestPicture(l.map((x) => ({ id: x.logEntryId || x.id, type: x.resultingStatus, resultingStatus: x.resultingStatus, createdAt: x.date, materials: x.materials })), { distinct });
    const r = pic.requests.find((x) => x.twice);
    if (r?.twice) out.set(qid, { ...r.twice, kind: r.kind });
  }
  return out;
}

/* the writer's "two different requests" answers, indexed by DbProvider each time its task flags change (as `indexQueries`
   is: a set rebuild, no read, no listener), so every surface that reads a thread's picture honours them */
let distinctIds: ReadonlySet<string> = new Set();
export function indexDistinct(flags: Parameters<typeof distinctOf>[0]): void { distinctIds = distinctOf(flags); }
export const distinctNow = (): ReadonlySet<string> => distinctIds;
