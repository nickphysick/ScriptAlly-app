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
import { QueryStatus, type Agent, type Query } from "../types";
import { buildTimelineRows } from "../components/reading-pane/QueryTimeline";
import { latestStepOf } from "./stepOf";
import { undatedIds } from "./qcCardStory";
import type { StepMaterial } from "./qc152Write";
import { requestPicture, type PictureRequest } from "./requestPicture";

export interface ThreadAsk {
  /** the day the request was first asked (ms): the request picture's, rule 2 (a changed request keeps its first date) */
  ms: number;
  /** what the request asks for: real materials only (rule 5); empty when it names none */
  mats: StepMaterial[];
  activityId: string | null;
  /** Asked again v1 — the open request, as the request picture reads it (more / changed / its note); absent only in a
   *  hand-built context */
  req?: PictureRequest;
}

const REQUESTS: readonly QueryStatus[] = [QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT];

export function threadAskOf(log: readonly { id: string; data: Record<string, unknown> }[], q: Query, agent: Agent | null = null): ThreadAsk | null {
  const events = log.map((d) => ({ id: d.id, ...d.data }));
  const last = latestStepOf(buildTimelineRows(events, q, agent), (r) => !r.kind);
  if (!last || !REQUESTS.includes(last.status as QueryStatus)) return null;
  if (last.activityId && undatedIds(events).has(last.activityId)) return null;
  /* Asked again v1 — the request the thread stands on, as the picture reads it: the desk reads ONLY this request (its first
     date, its own materials), never an earlier one's */
  const open = requestPicture(events).open;
  if (!open || (last.activityId && !open.ids.includes(last.activityId))) return null;
  const ms = last.timeMs;
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return null;
  const raw = log.find((d) => d.id === last.activityId)?.data.materials;
  const mats = Array.isArray(raw) ? raw.filter((x): x is StepMaterial => !!x && typeof x === "object" && "kind" in x).map((m) => ({ ...m })) : [];
  return { ms, mats, activityId: last.activityId ?? null, req: open };
}
