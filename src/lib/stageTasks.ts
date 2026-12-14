/**
 * Thread truth lock v1 — THE TASKS A QUERY'S STAGE RAISES, as one function the engine and the lock both call.
 *
 * The To-do engine (`src/lib/db.tsx`, "Compute Tasks") raised these four from inline conditions on the stored status;
 * the thread-truth lock (lib/threadTruth) must ask the engine's own question, never a copy of it, so the conditions
 * live here and the engine reads them. Each one is caused by a stage step: the request, the R&R or the offer.
 */
import { Activity, QueryStatus } from "../types";
import { hasOfferDecision } from "./offerDecision";

export type StageTaskType = "offer_received" | "partial_requested" | "full_requested" | "revise_resubmit";

/** which stage tasks the engine raises for this query, in the engine's order */
export function stageTasksFor(q: { id: string; status: QueryStatus | string }, activities: Pick<Activity, "queryId" | "activityType">[]): StageTaskType[] {
  const out: StageTaskType[] = [];
  if (q.status === QueryStatus.OFFER && !hasOfferDecision(q.id, activities)) out.push("offer_received");
  if (q.status === QueryStatus.PARTIAL_REQUESTED) out.push("partial_requested");
  if (q.status === QueryStatus.FULL_REQUESTED) out.push("full_requested");
  if (q.status === QueryStatus.REVISE_RESUBMIT) out.push("revise_resubmit");
  return out;
}

/** the stage step that causes each stage task */
export const CAUSE_STATUS: Record<StageTaskType, QueryStatus> = {
  offer_received: QueryStatus.OFFER,
  partial_requested: QueryStatus.PARTIAL_REQUESTED,
  full_requested: QueryStatus.FULL_REQUESTED,
  revise_resubmit: QueryStatus.REVISE_RESUBMIT,
};
