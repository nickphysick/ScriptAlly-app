/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * oneScreen — the one-screen dashboard's derivation layer (ref design-refs/dashboard-one-screen.html
 * + design-refs/dashboard-one-screen-spec.md; every rule cited below by § is that spec's).
 *
 * ⚠️ EVERYTHING HERE IS DERIVED, NOTHING IS STORED. The ledger is pure functions over the collections.
 *
 * ⚠️ WHAT IS LEFT IS WHAT LIVE CODE READS (Dashboard clean-up v1.1, Phase 3): `closedAt`, `sentAt`, `sentBy`, the
 * daily ledger and its roll-up. The rest — the range window and default grain, the axis (`niceStep`/`axisTop`/
 * `axisTicks`), `monotonePath`, the chart events, `tenureLine`, the achievement pill, the tour flags and `runStage` —
 * served the retired one-screen chart and is deleted; DCU11-3 fails on an export no live code imports.
 *
 * ⚠️ THE GOAL IS NO LONGER ONE OF THEM. §6 moved out whole to `lib/queryingGoals.ts`; the two
 * stored fields this file used to name (`goalTarget`/`goalPeriod`) are read by nothing now.
 */
import { MONTHS_SHORT } from "./dates";
import { Query, QueryStatus } from "../types";
import { isoWeekStart } from "./dashboardStats";

const DAY_MS = 86400000;
const MONTHS = MONTHS_SHORT;

const parseWhen = (v: unknown): number | null => {
  if (typeof v !== "string" || !v) return null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : null;
};

/* ⚠️ AN OFFER IS ACTIVE (Nick, 17 Sep) — as it already was on the agent list and the manuscripts
   page. This set used to include it, so the chart and the header counted an offer as closed while
   the rest of the app called it live. `dashboardStats`' own terminal set changed in the same pass,
   because its comment promises the two lines can never disagree. */
const TERMINAL: ReadonlySet<QueryStatus> = new Set([
  QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE, QueryStatus.SIGNED,
]);

/** When a terminal query stopped being active — derived-field precedence, matching
 *  `activeWeeklySeries`' closedAtOf so the two lines can never disagree. */
/** ⚠️ EXPORTED so anything asking "is this query still on the board?" asks this ledger's question
 *  rather than a second reading of "closed" — which is how two figures come to disagree about which
 *  queries are in flight. (Its first other reader, `chartBands`, is retired with the bands.) */
export const closedAt = (q: Query): number | null => {
  if (!TERMINAL.has(q.status)) return null;
  return parseWhen(q.lastStatusChange) ?? parseWhen(q.responseReceivedAt) ?? parseWhen(q.dateSent);
};

/* ══════════════════════════ §3 · THE LEDGER ══════════════════════════ */

type Freq = "daily" | "weekly" | "monthly";

export interface LedgerPoint {
  /** First instant the period covers. */
  start: Date;
  /** Last instant it covers — where the closing position is read, and what a pin falls inside. */
  end: Date;
  /** "7 Aug" (daily / weekly Monday) · "Aug 26" (monthly). */
  label: string;
  /** ⚠️ A STOCK: active at the period's CLOSE. Never summed across periods. */
  active: number;
  /** ⚠️ FLOWS: summed across the period. */
  sent: number;
  closed: number;
}

/**
 * ⚠️ THE ONE DEFINITION OF "SENT", and every count of sends goes through it. A query is sent when
 * it carries a usable `dateSent` — a draft with no send date is not on the board. The daily ledger
 * and the chart's bands both read THIS, so the line and the stack beneath it cannot disagree about
 * which queries are on the board. (The "Queries sent" header counter that also read it is retired
 * with the stat cards, stage 1; the dashboard header's "queries out" reads the ledger itself.)
 */
export const sentAt = (q: Query): number | null => parseWhen(q.dateSent);
/* ⚠️ AND SINCE STAGES 2–3 (17 Sep) `dashBreakdown.isLive` reads it too, so the dashboard's live count —
   the header, the chart's headline, the breakdown — puts on the board exactly the queries this ledger
   does. */

const dayStart = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayEnd = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
/**
 * Log a query v2.1 · Phase 5 — THE LAST INSTANT A SEND COUNTS AS "SENT BY NOW": the end of today. A sent date is stored
 * at noon of its day, so comparing it with the current instant left a query logged this morning uncounted until
 * midday. A query dated tomorrow or later still does not count.
 */
export const sentBy = (now: Date | number): number => dayEnd(new Date(now)).getTime();

/**
 * ⚠️ THE DAILY ROW IS THE SOURCE OF TRUTH (§3) and every other frequency is aggregated FROM it —
 * weekly and monthly are never derived from the queries a second time. One pass over the data,
 * three views of it, so the three can never disagree about a day they all contain.
 *
 * ⚠️ IT RECONCILES BY CONSTRUCTION: active is cumulative sent minus cumulative closed read at the
 * period's close, so `active[i] − active[i−1] === sent[i] − closed[i]` is an identity at EVERY
 * frequency (the periods tile the timeline with no gaps, which is what makes the identity hold
 * through aggregation). Locked at all three.
 */
export const dailyLedger = (queries: Query[], now: Date): LedgerPoint[] => {
  const sends: number[] = [];
  const closes: number[] = [];
  for (const q of queries) {
    const s = sentAt(q); // the shared predicate — never a second reading of dateSent
    if (s === null) continue; // an unsent query is not on the board
    sends.push(s);
    const c = closedAt(q);
    if (c !== null) closes.push(Math.max(c, s)); // a close can never precede its own send
  }
  if (sends.length === 0) return [];

  const first = dayStart(new Date(Math.min(...sends)));
  const last = dayStart(now);
  const days = Math.round((last.getTime() - first.getTime()) / DAY_MS) + 1;

  const out: LedgerPoint[] = [];
  let cumSent = 0, cumClosed = 0;
  for (let i = 0; i < days; i++) {
    const start = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
    const end = dayEnd(start);
    const from = start.getTime(), to = end.getTime();
    const sent = sends.filter((t) => t >= from && t <= to).length;
    const closed = closes.filter((t) => t >= from && t <= to).length;
    cumSent += sent; cumClosed += closed;
    out.push({ start, end, label: `${start.getDate()} ${MONTHS[start.getMonth()]}`, active: cumSent - cumClosed, sent, closed });
  }
  return out;
};

/**
 * Roll the daily rows up. ⚠️ THE TWO KINDS OF NUMBER ROLL UP DIFFERENTLY: sent and closed are
 * flows and SUM; active is a stock and takes the period's CLOSING value. Summing active would
 * report a 3-query month as 90.
 */
export const aggregateLedger = (daily: LedgerPoint[], freq: Freq): LedgerPoint[] => {
  if (freq === "daily" || daily.length === 0) return daily;
  const keyOf = (d: Date) => freq === "weekly"
    ? isoWeekStart(d).getTime()
    : new Date(d.getFullYear(), d.getMonth(), 1).getTime();

  const out: LedgerPoint[] = [];
  for (const row of daily) {
    const k = keyOf(row.start);
    const open = out[out.length - 1];
    if (open && keyOf(open.start).valueOf() === k) {
      open.sent += row.sent;
      open.closed += row.closed;
      open.active = row.active; // the closing position, rewritten as the period advances
      open.end = row.end;
      continue;
    }
    const bucketStart = new Date(k);
    out.push({
      start: bucketStart,
      end: row.end,
      label: freq === "weekly"
        ? `${bucketStart.getDate()} ${MONTHS[bucketStart.getMonth()]}`
        : `${MONTHS[bucketStart.getMonth()]} ${String(bucketStart.getFullYear()).slice(2)}`,
      active: row.active, sent: row.sent, closed: row.closed,
    });
  }
  return out;
};
