/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Locks for the one-screen dashboard's derivation layer (dashboard-one-screen-spec.md; § refs).
 */
import { describe, it, expect } from "vitest";
import { QueryStatus } from "../types";
import { aggregateLedger, closedAt, dailyLedger } from "./oneScreen";
import { liveCount } from "./dashBreakdown";

// Thursday 6 August 2026 — the ref's own day (ISO week starts Mon 3 Aug).
const NOW = new Date(2026, 7, 6, 15, 0, 0);
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86400000).toISOString();

const q = (over: Record<string, unknown>) => ({
  id: String(Math.random()),
  status: QueryStatus.QUERIED,
  ...over,
}) as any;

/* ══ §3 · the weekly ledger ══ */

describe("dailyLedger — the source of truth", () => {
  it("one row per DAY from the first send to today, quiet days included", () => {
    const led = dailyLedger([q({ dateSent: daysAgo(21) }), q({ dateSent: daysAgo(0) })], NOW);
    expect(led).toHaveLength(22);           // inclusive of both ends
    expect(led[1].sent).toBe(0);            // a quiet day is a row, not a gap
    expect(led[0].label).toBe("16 Jul");
    expect(led[led.length - 1].label).toBe("6 Aug");
  });

  it("a close can never precede its own send", () => {
    const led = dailyLedger(
      [q({ dateSent: daysAgo(3), status: QueryStatus.REJECTED, lastStatusChange: daysAgo(10) })],
      NOW,
    );
    expect(led.reduce((a, d) => a + d.closed, 0)).toBe(1);
    expect(led[led.length - 1].active).toBe(0); // sent then closed — never negative
  });

  it("no sends → an empty ledger, not a single hallucinated day", () => {
    expect(dailyLedger([q({})], NOW)).toEqual([]);
  });
});

describe("aggregateLedger — flows sum, the stock closes", () => {
  const queries = [
    q({ dateSent: daysAgo(80) }),
    q({ dateSent: daysAgo(60), status: QueryStatus.REJECTED, lastStatusChange: daysAgo(30) }),
    q({ dateSent: daysAgo(40) }),
    q({ dateSent: daysAgo(21), status: QueryStatus.NO_RESPONSE, lastStatusChange: daysAgo(9) }),
    q({ dateSent: daysAgo(6) }),
    q({ dateSent: daysAgo(1) }),
  ];
  const daily = dailyLedger(queries, NOW);

  /* ⚠️ THE INVARIANT THAT MAKES THE THREE VIEWS ONE DATASET. If it ever fails at a frequency,
     that frequency is telling a different story about the same days. */
  it.each(["daily", "weekly", "monthly"] as const)(
    "⚠️ RECONCILES BY CONSTRUCTION at %s: Δactive === sent − closed",
    (freq) => {
      const rows = aggregateLedger(daily, freq);
      expect(rows.length).toBeGreaterThan(1);
      for (let i = 1; i < rows.length; i++) {
        expect(rows[i].active - rows[i - 1].active, `${freq} ${rows[i].label}`)
          .toBe(rows[i].sent - rows[i].closed);
      }
      expect(rows[0].active).toBe(rows[0].sent - rows[0].closed); // against an empty board
    },
  );

  it("⚠️ active is a STOCK — the period's CLOSING value, never a sum of its days", () => {
    const weekly = aggregateLedger(daily, "weekly");
    for (const w of weekly) {
      const days = daily.filter((d) => d.start >= w.start && d.end <= w.end);
      expect(w.active).toBe(days[days.length - 1].active);
      // and summing would be plainly wrong wherever the week holds more than one day
      if (days.length > 1 && w.active > 0) {
        expect(w.active).not.toBe(days.reduce((a, d) => a + d.active, 0));
      }
    }
  });

  it("sent and closed are FLOWS — every day's is counted exactly once, at every frequency", () => {
    const totals = (rows: ReturnType<typeof dailyLedger>) =>
      rows.reduce((a, r) => ({ sent: a.sent + r.sent, closed: a.closed + r.closed }), { sent: 0, closed: 0 });
    const base = totals(daily);
    expect(base.sent).toBe(6);
    expect(totals(aggregateLedger(daily, "weekly"))).toEqual(base);
    expect(totals(aggregateLedger(daily, "monthly"))).toEqual(base);
  });

  it("labels name their grain; weekly buckets start on the Monday", () => {
    expect(aggregateLedger(daily, "weekly").every((w) => w.start.getDay() === 1)).toBe(true);
    expect(aggregateLedger(daily, "monthly").every((m) => m.start.getDate() === 1)).toBe(true);
    expect(aggregateLedger(daily, "monthly").at(-1)!.label).toBe("Aug 26");
  });

  it("daily passes straight through — it IS the source, not a re-derivation", () => {
    expect(aggregateLedger(daily, "daily")).toBe(daily);
  });
});

/* ══ the ledger's closed set — an offer is live ══ */

describe("⚠️ an offer is ON THE LINE (dashboard stages 2–3, 17 Sep)", () => {
  /* Nick: "Offer is active, everywhere." The ledger counted an offer as closed while the agent list and
     the manuscripts page called it live; the header, the breakdown and this line now agree. */
  it("an offer is not closed, so it stays in the active stock", () => {
    const offer = q({ status: QueryStatus.OFFER, dateSent: daysAgo(10), lastStatusChange: daysAgo(2) });
    expect(closedAt(offer)).toBeNull();
    const led = dailyLedger([offer, q({ dateSent: daysAgo(8) })], NOW);
    expect(led[led.length - 1].active).toBe(2);
  });

  it("the three closed statuses still close — a pass, a withdrawal, silence", () => {
    for (const status of [QueryStatus.REJECTED, QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE]) {
      expect(closedAt(q({ status, dateSent: daysAgo(10), lastStatusChange: daysAgo(3) })), status).not.toBeNull();
    }
  });

  /* two derivations against each other, never against a literal: the line's closing figure IS the
     header's live count, for a mix that decides every status */
  it("the line's closing figure is the header's live count, whatever the mix", () => {
    const mix = [
      QueryStatus.QUERIED, QueryStatus.PARTIAL_REQUESTED, QueryStatus.PARTIAL_SENT, QueryStatus.FULL_REQUESTED,
      QueryStatus.FULL_SENT, QueryStatus.REVISE_RESUBMIT, QueryStatus.OFFER, QueryStatus.REJECTED,
      QueryStatus.WITHDRAWN, QueryStatus.NO_RESPONSE,
    ].map((status, i) => q({ status, dateSent: daysAgo(30 - i), lastStatusChange: daysAgo(5) }));
    const led = dailyLedger(mix, NOW);
    expect(led[led.length - 1].active).toBe(liveCount(mix));
    expect(liveCount(mix)).toBe(7);
  });
});

/* ⚠️ DASHBOARD CLEAN-UP v1.1, Phase 3: the range window, default grain, axis, monotonePath, chart events, tenureLine,
   achievement pill, tour flags and runStage are deleted from lib/oneScreen (no live code read them), and their cases
   with them. What stays here is what the live chart still reads: the ledger, its roll-up and its closed set. */
