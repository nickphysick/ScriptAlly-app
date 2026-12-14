/**
 * Asked again v1 — THE REQUEST PICTURE OF EVERY OPEN QUERY, for the surfaces that hold only the query.
 *
 * `DbProvider` listens to each open query's own thread (its `activity` subcollection) and keeps the picture here
 * (`useRequestPictureFeed`). When a picture changes it re-issues the queries array, so every memoised surface that reads
 * a query recomputes and reads the new picture through `openRequestOf` / `requestAskedMs`.
 *
 * Nothing is stored on the query document: the picture is read, never written. A query not yet heard from (no thread
 * read yet) has no picture, and its readers fall back to the stored fields, which the derivation keeps on the same rule.
 */
import { QueryStatus, type Query } from "../types";
import { isRequestStatus, requestPicture, type PictureRequest, type RequestKind, type RequestPicture } from "./requestPicture";

const store = new Map<string, RequestPicture>();
let version = 0;

/** the open queries whose threads are listened to: everything not closed */
const CLOSED = new Set<string>([QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE, QueryStatus.SIGNED]);
export const listensTo = (q: Pick<Query, "status">): boolean => !CLOSED.has(String(q.status));

/** a thread arrived (or changed): its picture replaces the last; true when anything a surface reads changed */
export function putThread(queryId: string, thread: readonly Record<string, unknown>[]): boolean {
  const next = requestPicture(thread);
  const before = store.get(queryId);
  store.set(queryId, next);
  const changed = !before || sig(before) !== sig(next);
  if (changed) version++;
  return changed;
}
export function dropThread(queryId: string): void { if (store.delete(queryId)) version++; }
export function clearPictures(): void { store.clear(); version++; }
export const picturesVersion = (): number => version;
const sig = (p: RequestPicture) => JSON.stringify(p.requests.map((r) => [r.kind, r.role, r.ids, r.askedMs, r.changedMs, r.mats, r.note, r.twice, r.open]));

/** the query's whole picture, once its thread has been read */
export const pictureOfQuery = (queryId: string): RequestPicture | null => store.get(queryId) ?? null;
/** the query's open request, once its thread has been read */
export const openRequestOf = (q: Pick<Query, "id">): PictureRequest | null => store.get(q.id)?.open ?? null;

/** the stored request-date field for each kind (the derivation's, read only where no picture is in hand) */
const STORED: Record<RequestKind, keyof Query | null> = { partial: "partialRequestedDate", full: "fullRequestedDate", rr: null };
const ms = (v: unknown): number | null => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
/**
 * The day a request was asked (rule 2: a changed request keeps its first date), for every reader of a request's date:
 * the picture's open request of that kind, else the stored field (which catches up on the query's next save).
 */
export function requestAskedMs(q: Query, kind: RequestKind): number | null {
  const open = openRequestOf(q);
  if (open && open.kind === kind) return open.askedMs;
  const f = STORED[kind];
  return f ? ms(q[f]) : null;
}

/**
 * A feed row's request (the top-level `activities` row, whose `logEntryId` names its step): the picture of its query's
 * thread where that has been read, else the picture over that query's own feed rows. `folded`: the row is a change to
 * an open request, or the same request recorded twice — it makes no feed line of its own.
 */
export interface FeedRow { id: string; queryId?: string | null; logEntryId?: string | null; resultingStatus?: unknown; date?: unknown; materials?: unknown }
export function feedRequestOf(a: FeedRow, rows: readonly FeedRow[], cache: Map<string, RequestPicture> = new Map()): { req: PictureRequest | null; folded: boolean } {
  const qid = a.queryId ?? "";
  if (!qid || !isRequestStatus(a.resultingStatus)) return { req: null, folded: false };
  const own = store.get(qid);
  const pic = own ?? cache.get(qid) ?? (() => {
    const p = requestPicture(rows.filter((x) => x.queryId === qid && x.resultingStatus)
      .map((x) => ({ id: x.logEntryId || x.id, type: x.resultingStatus, resultingStatus: x.resultingStatus, createdAt: x.date, materials: x.materials })));
    cache.set(qid, p);
    return p;
  })();
  const id = (own ? a.logEntryId : a.logEntryId || a.id) || a.id;
  return { req: pic.byStep.get(id) ?? null, folded: pic.folded.has(id) };
}
