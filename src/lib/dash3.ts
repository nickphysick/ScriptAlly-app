/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD v3 (ref design-refs/dashboard-v3.html) — the page's readings (Expected back's went with its card, 28 Nov:
 * Dashboard "Coming up" v1, lib/comingUp), each composed from an existing
 * derivation and nowhere re-derived:
 *
 *   - `stageMarks`    the header's marks: current-stage counts (`stageOf` over the derived `status`, as the Query Centre)
 *   - `howItsGoing`   the chart's third view: queries sent, asked for more, offers (`analytics.buildRows`' history rungs)
 *   - `withoutContradictions`  Next up never offers a nudge (or a close) to an agent who has asked for materials
 *
 * ⚠️ FACTS ONLY. Nothing here grades a figure, compares it with anyone else's or calls a date late.
 */
import type { Activity, Agent, Query } from "../types";
import { QueryStatus } from "../types";
import { stageOf, type Stage } from "./stageColours";
import { buildRows as analyticsRows } from "./analytics";
import type { ListPlan } from "./dashList";

/* ── the header's stage marks ─────────────────────────────────────────────────────────────── */

export const MARK_ORDER: readonly Stage[] = ["queried", "partial", "full", "offer", "closed"];
export const MARK_WORD: Record<Stage, string> = { queried: "queried", partial: "partial", full: "full", offer: "offer", closed: "closed" };
/** the status the real StatusDot draws for each stage's mark: the request (dashed ring) for partial and full */
export const MARK_STATUS: Record<Stage, QueryStatus> = {
  queried: QueryStatus.QUERIED,
  partial: QueryStatus.PARTIAL_REQUESTED,
  full: QueryStatus.FULL_REQUESTED,
  offer: QueryStatus.OFFER,
  closed: QueryStatus.REJECTED,
};
export interface StageMark { stage: Stage; n: number }

/** Each stage with at least one query, in the fixed order; closed last. No queries → no marks. */
export function stageMarks(scopedQueries: readonly Pick<Query, "status">[]): StageMark[] {
  const n: Record<Stage, number> = { queried: 0, partial: 0, full: 0, offer: 0, closed: 0 };
  for (const q of scopedQueries) n[stageOf(q.status)] += 1;
  return MARK_ORDER.filter((s) => n[s] > 0).map((s) => ({ stage: s, n: n[s] }));
}

/* ── How it's going ───────────────────────────────────────────────────────────────────────── */

export interface HowItsGoing {
  /** every query for the manuscript */
  sent: number;
  /** ever reached a partial or full request (including ones since closed) */
  asked: number;
  /** of those, how many reached the full */
  full: number;
  /** ever reached an offer */
  offers: number;
  /** closed without ever reaching a request */
  closedNoRequest: number;
}

export function howItsGoing(scopedQueries: readonly Query[], activities: readonly Activity[], agents: readonly Agent[], nowMs: number): HowItsGoing {
  const rows = analyticsRows([...scopedQueries], [...activities], [...agents], nowMs);
  const status = new Map(scopedQueries.map((q) => [q.id, q.status]));
  return {
    sent: rows.length,
    asked: rows.filter((r) => r.reachedRequest).length,
    full: rows.filter((r) => r.reachedRequest && r.reachedFull).length,
    offers: rows.filter((r) => r.reachedOffer).length,
    closedNoRequest: rows.filter((r) => !r.reachedRequest && stageOf(status.get(r.id) ?? "") === "closed").length,
  };
}

const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const wordOf = (n: number) => (n <= 9 ? NUM[n] : undefined) ?? n.toLocaleString("en-GB");
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** "2 of 23 agents asked to read more." */
export const goingHeading = (g: HowItsGoing): string => `${g.asked.toLocaleString("en-GB")} of ${g.sent.toLocaleString("en-GB")} ${plural(g.sent, "agent", "agents")} asked to read more.`;

/** "One full and one partial. 3 queries closed without a request." — counts, nothing else */
export function goingSub(g: HowItsGoing): string {
  const partial = g.asked - g.full;
  /* words for one to nine, unless any count in the line passes nine — then digits throughout, never "15 and seven" */
  const word = Math.max(g.full, partial) > 9 ? (n: number) => n.toLocaleString("en-GB") : wordOf;
  const parts: string[] = [];
  if (g.full > 0) parts.push(`${word(g.full).toLowerCase()} ${plural(g.full, "full", "fulls")}`);
  if (partial > 0) parts.push(`${word(partial).toLowerCase()} ${plural(partial, "partial", "partials")}`);
  const first = parts.length ? parts.join(" and ") : "no requests yet";
  const lead = `${first.charAt(0).toUpperCase()}${first.slice(1)}.`;
  const closed = g.closedNoRequest > 0
    ? ` ${g.closedNoRequest.toLocaleString("en-GB")} ${plural(g.closedNoRequest, "query", "queries")} closed without a request.`
    : " Nothing closed yet.";
  return lead + closed;
}

/* ── Next up: no two tasks that contradict each other for one agent ───────────────────────── */

/**
 * An agent who has asked for materials ("Agents are waiting") is never also offered as a nudge or a close. The plan's
 * own order and groups are kept; only the contradicting items go.
 */
export function withoutContradictions(plan: ListPlan, queries: readonly Pick<Query, "id" | "agentId">[]): ListPlan {
  const agentOf = new Map(queries.map((q) => [q.id, q.agentId]));
  const qidOf = (a: ListPlan["items"][number]["action"]) => (a.kind === "drawer" ? a.request.queryId ?? null : null);
  const asked = new Set<string>();
  for (const it of plan.items) {
    const qid = qidOf(it.action);
    const ag = qid ? agentOf.get(qid) : undefined;
    if (it.group === "req" && ag) asked.add(ag);
  }
  if (asked.size === 0) return plan;
  const keep = (it: ListPlan["items"][number]) => {
    if (it.group !== "nudge" && it.group !== "quiet") return true;
    const qid = qidOf(it.action);
    const ag = qid ? agentOf.get(qid) : undefined;
    return !(ag && asked.has(ag));
  };
  const items = plan.items.filter(keep);
  if (items.length === plan.items.length) return plan;
  const groups = plan.groups.map((g) => ({ ...g, items: g.items.filter(keep) })).filter((g) => g.items.length > 0);
  return { ...plan, items, groups };
}
