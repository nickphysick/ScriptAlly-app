/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3.1 · Phase 2 — ONE DAY COUNT. Every "{n} days" Where to start shows is the one the task's own desk
 * draws on its timeline, read the way that desk reads it:
 *   · a send or a revision: days since the agent asked (`sendAskMs`, which the desk's timeline is given too);
 *   · a nudge: days past the expected date (the desk's hatched stretch); none where the desk draws none;
 *   · an offer: days since it came in; Gone quiet: days since your nudge, else since it went (the desk's "Nothing since");
 *   · an own task: days past its date (0 on the day; one still ahead has none).
 * A desk with no timeline (a telling task) keeps the figure its own bar shows. Never days on the list.
 */
import { dayDiff } from "../../../lib/queryActions/dates";
import { nudgeFacts } from "../../../lib/todoNudgeDesk";
import { lineDays, tuckFigure } from "../../../lib/todoArrival";
import { QueryStatus, type Activity, type Query } from "../../../types";
import { trayFigure, type QuietFacts, type TrayFigure, type WsTask } from "../../../lib/todoWs";
import { offerMs } from "../../queries/centre/cjOffer";
import type { CJCtx } from "../../queries/centre/QcCardJourney";

const dayOf = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const anyMs = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const t = typeof v === "object" && v && "toMillis" in (v as object) ? (v as { toMillis: () => number }).toMillis() : new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
};
const REQ: readonly string[] = [QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT];

/**
 * The day the agent asked: the request's step on the feed, as the send's journey reads it; where the feed has none, the
 * query's own request date, then when its status last moved. ⚠️ The journey alone would fall back to the day the QUERY
 * went out, and the desk would say the agent asked then.
 */
export function sendAskMs(q: Query, log: readonly Activity[], nowMs: number): number {
  const row = [...log].reverse().find((x) => REQ.includes(String((x as { resultingStatus?: string }).resultingStatus ?? "")));
  const stored = q.status === QueryStatus.PARTIAL_REQUESTED ? q.partialRequestedDate : q.status === QueryStatus.FULL_REQUESTED ? q.fullRequestedDate : null;
  return anyMs(row?.date) ?? anyMs(stored) ?? anyMs(q.lastStatusChange) ?? anyMs(q.dateSent) ?? nowMs;
}

export interface DeskDayFacts {
  today: Date;
  nowMs: number;
  /** a query's feed, oldest first (as `buildJourneyCtx` orders it) */
  logOf: (queryId: string) => readonly Activity[];
  quietFacts: (t: WsTask) => QuietFacts;
}

/** the desk timeline's own count for a task, in days; null where its desk draws none */
export function deskDays(t: WsTask, f: DeskDayFacts): number | null {
  const since = (ms: number | null) => (ms == null ? null : Math.max(0, dayDiff(f.today, dayOf(ms))));
  switch (t.kind) {
    case "send": case "rr": return t.query ? since(sendAskMs(t.query, f.logOf(t.query.id), f.nowMs)) : lineDays(t, f.nowMs);
    case "nudge": {
      if (!t.query) return lineDays(t, f.nowMs);
      const n = nudgeFacts(t.query, t.agent ?? null, t.first);
      /* the desk's own test for its overdue stretch (todoNudgeDesk `nudgeTimeline`) */
      if (!n.expected || n.weeks == null || dayDiff(n.expected, n.sent ?? f.today) <= 0) return null;
      const d = dayDiff(f.today, n.expected);
      return d > 0 ? d : null;
    }
    case "offer": return t.query ? since(offerMs({ q: t.query, log: f.logOf(t.query.id), nowMs: f.nowMs } as unknown as CJCtx)) : lineDays(t, f.nowMs);
    case "quiet": {
      const q = f.quietFacts(t);
      return since(q.nudgedOn ? q.nudgedOn.getTime() : anyMs(t.query?.dateSent));
    }
    case "own": return t.dueDays == null || t.dueDays > 0 ? null : -t.dueDays;
    case "other": return lineDays(t, f.nowMs);
    case "fix": case "batch": return null;
    default: { const unhandled: never = t.kind; return unhandled; }
  }
}

const WORDS: Record<WsTask["kind"], string> = { send: "waiting", rr: "waiting", nudge: "past expected", quiet: "quiet", offer: "since it came in", own: "past its date", other: "", fix: "", batch: "" };
/** the list's chip for a "Then" row, on that count. A task with none keeps a figure that counts forward ("3 days left"), else shows none */
export function startFigure(t: WsTask, days: number | null, nowMs: number): TrayFigure | null {
  const was = trayFigure(t, nowMs);
  if (days == null) return was && /\bleft$/.test(was.words) ? was : null;
  if (days === 0) return { n: "Today", words: "", late: was?.late ?? false };
  return { n: String(days), words: `${days === 1 ? "day" : "days"} ${WORDS[t.kind] || (was ? tuckFigure(was).rest : "")}`.trim(), late: was?.late ?? false };
}
