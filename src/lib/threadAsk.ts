/**
 * Thread truth lock v1 · the send desk reads the thread (Nick, 14 Dec 2026) — THE REQUEST A SEND ANSWERS, AS THE CARD DRAWS IT.
 *
 * The send desk and the To-do count used to find the request on the query's fields and the feed. An imported request
 * ("date needed") gives the query no date, and the feed may hold no copy of it at all (Daniel O'Rourke, q-4ihrd5ysh): the
 * desk counted 0 days from today and named the query's old "pages", while the card drew "asked for a partial, 25 Jun"
 * with a letter and a synopsis. Ruling: count from the day the card draws, the import day for an imported step (the agent
 * asked on or before it).
 *
 * `threadAskOf` is the thread's standing request: the LAST stage step the thread draws (`buildTimelineRows`, the rows every
 * thread draws), when that step is a request. Its day is the day the card draws; its materials are the step's own.
 * null when the thread stands on anything else, or the step has no readable date.
 */
import { sentSoFar, type SentSoFar } from "./howMuchMore";
import { distinctNow } from "./requestPictures";
import { QueryStatus, type Agent, type Query } from "../types";
import { buildTimelineRows } from "../components/reading-pane/QueryTimeline";
import { latestStepOf } from "./stepOf";
import { undatedIds } from "./qcCardStory";
import type { StepMaterial } from "./qc152Write";
import { requestPicture, type PictureRequest } from "./requestPicture";
import { getActivityTime } from "./queryDerivation";

export interface ThreadAsk {
  /** the day the request was first asked (ms): the request picture's, rule 2 (a changed request keeps its first date) */
  ms: number;
  /** what the request asks for: real materials only (rule 5); empty when it names none */
  mats: StepMaterial[];
  activityId: string | null;
  /** Asked again v1 — the open request, as the request picture reads it (more / changed / its note); absent only in a
   *  hand-built context */
  req?: PictureRequest;
  /** Part 4 rule 2 — for a request for more: the pages already sent (the page samples of every send before it, in turn),
   *  so "the next 50 pages" starts after them. 0 when none went as pages. */
  pagesSent?: number;
  /** Asked again v1.2 — for a request for more: what had gone before it was asked (lib/howMuchMore `sentSoFar`), for the
   *  desk's "Once sent, {A} will have …" panel */
  sent?: SentSoFar;
}

const REQUESTS: readonly QueryStatus[] = [QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT];

export function threadAskOf(log: readonly { id: string; data: Record<string, unknown> }[], q: Query, agent: Agent | null = null): ThreadAsk | null {
  const events = log.map((d) => ({ id: d.id, ...d.data }));
  const last = latestStepOf(buildTimelineRows(events, q, agent), (r) => !r.kind);
  if (!last || !REQUESTS.includes(last.status as QueryStatus)) return null;
  if (last.activityId && undatedIds(events).has(last.activityId)) return null;
  /* Asked again v1 — the request the thread stands on, as the picture reads it: the desk reads ONLY this request (its first
     date, its own materials), never an earlier one's */
  const open = requestPicture(events, { distinct: distinctNow() }).open;
  if (!open || (last.activityId && !open.ids.includes(last.activityId))) return null;
  if (typeof last.timeMs !== "number" || !Number.isFinite(last.timeMs) || last.timeMs <= 0) return null;
  /* Part 4 rule 1 — the request's FIRST day (a changed request keeps it, rule 2) and its materials as the picture reads
     them (the latest that name any, the older ways of saying it included) — never an earlier request's */
  const ms = Number.isFinite(open.askedMs) && open.askedMs > 0 ? open.askedMs : last.timeMs;
  const mats = open.mats.map((m) => ({ ...m }));
  let pagesSent = 0;
  if (open.more) {
    for (const { data: e } of log) {
      const st = String(e.resultingStatus ?? e.type ?? "");
      if (st !== QueryStatus.PARTIAL_SENT && st !== QueryStatus.FULL_SENT && st !== QueryStatus.RESUBMITTED) continue;
      if (!(getActivityTime(e.createdAt) < open.askedMs) || !Array.isArray(e.materials)) continue;
      for (const m of e.materials as StepMaterial[]) if (m?.kind === "sample" && m.unit === "pages" && typeof m.n === "number" && m.n > 0) pagesSent += m.n;
    }
  }
  return { ms, mats, activityId: last.activityId ?? null, req: open, pagesSent, ...(open.more ? { sent: sentSoFar(log, { before: open.ids[0] ?? null }) } : {}) };
}
