/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card journeys v1 — THE JOURNEY'S CONTEXT AND ITS SAVE, as one code path for every place that runs a card journey:
 * the journey's own host (CardJourneyHost) and, from To-do journeys v1, the To-do desk that asks the same questions
 * inline (WsSendDesk, WsOfferDesk). Moved here from CardJourneyHost unchanged.
 *
 * ⚠️ THE SAVE IS THE JOURNEY'S OWN: its spec's plans (the existing writers, lib/qc152Write `planRecord`, lib/qc1522Write
 *    `planSigned`), read against the query's log and feed as they stand, committed in ONE batch under ONE snapshot
 *    (`commitMany`). A sibling at the rules' field ceiling refuses its mark and with it the batch: each mark is probed
 *    on its own (`refusedMarks`) and the step saved with every accepted sibling; the refused ones are returned to name.
 */
import { ComponentType, type Activity, type Agent, type Manuscript, type Query } from "../../../types";
import { commitMany, readFeed, readLog, refusedMarks } from "../../../lib/qc152Write";
import { bookOf } from "../../../lib/queryActions/sample";
import { bookVersionsOf, latestVersion, readVersions } from "../../../lib/bookVersions";
import { isLive } from "../../queryActions/journeys/common";
import { othersFor } from "../../../lib/queryActions/respondStages";
import type { CJCtx, CJSpec } from "./QcCardJourney";

const isLiveVersion = (v: { status?: string; retiredAt?: unknown }) => (v.status ?? "Active") !== "Retired" && !v.retiredAt;
export const firstOfAgent = (a: Agent | null | undefined, fallback: string) => ((a?.name ?? "").trim().split(/\s+/)[0] || (a?.agency ?? "").trim() || fallback);

export interface JourneyStores {
  queries: readonly Query[];
  agents: readonly Agent[];
  manuscripts: readonly Manuscript[];
  activities: readonly Activity[];
  versions?: readonly { id: string; manuscriptId?: string; componentType?: string; versionName?: string; createdDate?: unknown; status?: string; retiredAt?: unknown }[] | null;
}

/** the context a journey reads, as the journey opens: the query, its book (sizes, named synopses, versions), its log */
export function buildJourneyCtx(queryId: string, st: JourneyStores, nowMs: number): CJCtx | null {
  const q = st.queries.find((x) => x.id === queryId) as Query | undefined;
  if (!q) return null;
  const ms = st.manuscripts.find((m) => m.id === q.manuscriptId) ?? null;
  const a = st.agents.find((x) => x.id === q.agentId) ?? null;
  const synopses = (st.versions ?? []).filter((v) => v.manuscriptId === q.manuscriptId && v.componentType === ComponentType.SYNOPSIS && isLiveVersion(v as never))
    .sort((x, y) => String(y.createdDate ?? "").localeCompare(String(x.createdDate ?? ""))).map((v) => ({ id: v.id, name: v.versionName || "Synopsis" }));
  const bvs = bookVersionsOf(ms);
  const cur = latestVersion(bvs)?.id ?? null;
  const nums = new Map(readVersions(ms).map((v) => [v.id, v.original ? "Original" : `V${v.num}`]));
  const vs = [...bvs].sort((x, y) => y.createdDate.localeCompare(x.createdDate)).map((b) => ({ id: b.id, name: b.name, current: b.id === cur, short: nums.get(b.id) }));
  const log = st.activities.filter((x) => x.queryId === q.id).sort((x, y) => String(x.date).localeCompare(String(y.date)));
  return {
    q, first: firstOfAgent(a, "the agent"), nowMs, book: bookOf(ms?.wordCount), wordCount: ms?.wordCount ?? null, synopses, versions: vs,
    weeks: a?.responseTimeWeeks && a.responseTimeWeeks > 0 ? a.responseTimeWeeks : null,
    othersN: othersFor(q, st.queries as Query[], isLive).length, otherIds: othersFor(q, st.queries as Query[], isLive).map((o) => o.id), log,
    book_queries: (st.queries as Query[]).filter((x) => x.manuscriptId === q.manuscriptId),
  };
}

export type JourneySnapshot = Awaited<ReturnType<typeof commitMany>>;

/** the journey's save; throws when nothing was saved */
export async function saveJourney<S>(o: { uid: string; spec: CJSpec<S>; s: S; ctx: CJCtx; agent: Agent | null; ms: Manuscript | null; quietWeeks: number }): Promise<{ snap: JourneySnapshot; refused: string[] }> {
  const { uid, spec, s, ctx } = o;
  const q = ctx.q;
  const [existing, feed] = await Promise.all([readLog(uid, q.id), readFeed(uid, q.id)]);
  const pcNow = { uid, q, agent: o.agent, ms: o.ms, existing, feed, nowMs: Date.now(), quietWeeks: o.quietWeeks };
  const plans = spec.write.plans(pcNow, s, ctx);
  const extra = spec.write.extraIds?.(s, ctx) ?? [];
  let snap: JourneySnapshot;
  let refused: string[] = [];
  try {
    snap = await commitMany(uid, plans, extra);
  } catch (e) {
    if (!extra.length || (e as { code?: string })?.code !== "permission-denied") throw e;
    refused = await refusedMarks(uid, plans[plans.length - 1]);
    if (!refused.length) throw e;
    const kept = { ...ctx, otherIds: (ctx.otherIds ?? []).filter((x) => !refused.includes(x)) };
    snap = await commitMany(uid, spec.write.plans(pcNow, s, kept), spec.write.extraIds?.(s, kept) ?? []);
  }
  return { snap, refused };
}
