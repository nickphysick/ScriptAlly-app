/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3.1 · Phase 2 — ONE DAY COUNT. Every "{n} days" Where to start shows is the one the task's own desk
 * draws on its timeline, read the way that desk reads it:
 *   · a send or a revision: days since the agent asked (`sendAskMs`, which the desk's timeline is given too);
 *   · a nudge: days past the expected date (the desk's hatched stretch); else days since what it chases was sent (v3.2);
 *   · an offer: days since it came in; Gone quiet: days since your nudge, else since it went (the desk's "Nothing since");
 *   · an own task: days past its date (0 on the day; one still ahead has none).
 * A desk with no timeline (a telling task) keeps the figure its own bar shows. v3.2: the list and the desk bar read it too.
 */
import { dayDiff } from "../../../lib/queryActions/dates";
import { nudgeFacts } from "../../../lib/todoNudgeDesk";
import { lineDays, tuckFigure } from "../../../lib/todoArrival";
import { type Activity, type Query } from "../../../types";
import { requestAskedAt } from "../../../lib/stageDates";
import { trayFigure, type QuietFacts, type TrayFigure, type WsTask } from "../../../lib/todoWs";
import { offerMs } from "../../queries/centre/cjOffer";
import type { CJCtx } from "../../queries/centre/QcCardJourney";

const dayOf = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const anyMs = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const t = typeof v === "object" && v && "toMillis" in (v as object) ? (v as { toMillis: () => number }).toMillis() : new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
};

/**
 * The day the agent asked. Query stage source v1 — THE QUERY'S RECOMPUTED REQUEST DATE (lib/stageDates
 * `requestAskedAt`: `partialRequestedDate` / `fullRequestedDate`, an R&R's `lastStatusChange`), derived from the query's
 * own log, then when its status last moved, then the day the query went. ⚠️ Never the top-level `activities` feed: its
 * request row can carry another date than the log's (18 Nov on the feed against 28 Jun in the log), and the desk then
 * disagreed with the card's "With you since".
 */
export function sendAskMs(q: Query, nowMs: number, threadAskMs?: number | null): number {
  /* Thread truth lock v1 — the thread's request day (lib/threadAsk) first, where it has been read: an imported request
     gives the query no date, and the card draws the import's day (Nick, 14 Dec: count from it) */
  return threadAskMs ?? requestAskedAt(q) ?? anyMs(q.lastStatusChange) ?? anyMs(q.dateSent) ?? nowMs;
}

/**
 * v3.2 — THE DAY AN OFFER CAME IN, for the offer desk and its count: the feed's offer step or the stored offer date (the
 * card journey's `offerMs`), else when the status last moved (as the list read it). ⚠️ `offerMs` alone falls back to
 * today, so an offer with neither drew "offered · today" and counted 0 days.
 */
export function offerCameMs(c: Pick<CJCtx, "q" | "log" | "nowMs">): number {
  const at = offerMs({ ...c, nowMs: NaN } as unknown as CJCtx);
  return Number.isFinite(at) ? at : anyMs(c.q.lastStatusChange) ?? c.nowMs;
}

export interface DeskDayFacts {
  today: Date;
  nowMs: number;
  /** a query's feed, oldest first (as `buildJourneyCtx` orders it) */
  logOf: (queryId: string) => readonly Activity[];
  /** the thread's request day for a query whose thread has been read (useThreadAsks), else undefined */
  askOf?: (queryId: string) => number | null | undefined;
  quietFacts: (t: WsTask) => QuietFacts;
}

/** a task's one count: its days, and what they count ("waiting", "past expected", "since you sent it"…) */
export interface DeskCount { days: number; words: string }

/**
 * v3.2 (Nick, 2 Dec) — ONE COUNT EVERYWHERE ON TO-DO: the list's chip, the desk bar's figure, Where to start, its line and
 * the list's order all read this. A nudge past its expected date counts the days past it (the desk's hatched stretch);
 * one with no expected date, or one not yet passed, counts the days since what it chases was sent ("since you sent it",
 * the desk's solid run to today). null only where the task has no count at all (Housekeeping, an own task still ahead).
 */
export function deskCount(t: WsTask, f: DeskDayFacts): DeskCount | null {
  const since = (ms: number | null) => (ms == null ? null : Math.max(0, dayDiff(f.today, dayOf(ms))));
  const as = (days: number | null, words: string): DeskCount | null => (days == null ? null : { days, words });
  const listed = (): DeskCount | null => {
    const fig = trayFigure(t, f.nowMs), d = lineDays(t, f.nowMs);
    return d == null || !fig ? null : { days: d, words: tuckFigure(fig).rest };
  };
  switch (t.kind) {
    case "send": case "rr": return t.query ? as(since(sendAskMs(t.query, f.nowMs, f.askOf?.(t.query.id))), "waiting") : listed();
    case "nudge": {
      if (!t.query) return listed();
      const n = nudgeFacts(t.query, t.agent ?? null, t.first);
      /* the desk's own test for its overdue stretch (todoNudgeDesk `nudgeTimeline`) */
      const past = n.expected && n.weeks != null && dayDiff(n.expected, n.sent ?? f.today) > 0 ? dayDiff(f.today, n.expected) : 0;
      if (past > 0) return { days: past, words: "past expected" };
      return n.sent ? { days: since(n.sent.getTime()) as number, words: "since you sent it" } : listed();
    }
    case "offer": return t.query ? as(since(offerCameMs({ q: t.query, log: f.logOf(t.query.id), nowMs: f.nowMs })), "since it came in") : listed();
    case "quiet": {
      const q = f.quietFacts(t);
      return as(since(q.nudgedOn ? q.nudgedOn.getTime() : anyMs(t.query?.dateSent)), "quiet");
    }
    case "own": return t.dueDays == null || t.dueDays > 0 ? null : { days: -t.dueDays, words: "past its date" };
    case "other": return listed();
    case "fix": case "batch": return null;
    default: { const unhandled: never = t.kind; return unhandled; }
  }
}
/** the desk timeline's own count for a task, in days; null where it has none */
export const deskDays = (t: WsTask, f: DeskDayFacts): number | null => deskCount(t, f)?.days ?? null;

/** the figure a row, a "Then" row and the desk bar show, on that count. A task with none keeps a figure that counts forward ("3 days left"), else shows none */
export function startFigure(t: WsTask, c: DeskCount | null, nowMs: number): TrayFigure | null {
  const was = trayFigure(t, nowMs);
  if (c == null) return was && /\bleft$/.test(was.words) ? was : null;
  if (c.days === 0) return { n: "Today", words: "", late: was?.late ?? false };
  const one = c.days === 1 ? "day" : "days";
  return { n: String(c.days), words: c.words ? `${one} ${c.words}` : one, late: was?.late ?? false };
}
