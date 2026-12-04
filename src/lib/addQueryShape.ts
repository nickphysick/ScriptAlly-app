/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * What `addQuery` writes for a query that arrives by import — the two decisions that used to
 * invent a date, stated as pure functions so they can be tested without the provider.
 *
 * A query logged by hand is sent now: its sent date defaults to now and `addQuery` writes its
 * first history steps, stamped now. An IMPORTED query happened in the past, on a date the file
 * either gave or did not. For it:
 *   · the sent date is the file's, or absent — never now;
 *   · `addQuery` writes NO history. The import writes the whole history itself, with the file's
 *     dates. A step stamped "now" beside it reads as a real, dated event, outranks the import's
 *     undated one, and dated every imported stage to the moment of import ("Asked today").
 */
export interface ImportedOpt { imported?: boolean }

/** The sent date to store: the one given; else now for a hand-logged query; else none. */
export function importedSentDate(given: string | undefined, opts: ImportedOpt | undefined, now: () => string): string | undefined {
  if (given) return given;
  return opts?.imported ? undefined : now();
}

/** Whether `addQuery` writes the query's first history steps itself. */
export function seedsOwnHistory(opts: ImportedOpt | undefined): boolean {
  return !opts?.imported;
}

/**
 * QUERY REAL DATES v1 — when a hand-logged query's Queried history entry is dated.
 *
 * The send day the writer picked, not the moment they logged it: the log is what the Tracking card, the
 * derived dates and every clamp read, so a query logged on Fri 4 Dec as sent on Fri 27 Nov must sit on
 * 27 Nov there. (`recordedAt` still says when it was logged, and that is what places the feed row.)
 *   · sent today (or no usable day): the moment of logging, as before;
 *   · an earlier day: local noon of that day — the composer's `stepTime` convention;
 *   · never later than now.
 * A date-only string ("2026-11-27") is read as that LOCAL day, never as UTC midnight.
 */
export function seedSentAtMs(dateSent: string | undefined, nowMs: number): number {
  if (!dateSent) return nowMs;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateSent);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(dateSent);
  if (!Number.isFinite(d.getTime())) return nowMs;
  const today = new Date(nowMs);
  const sameDay = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
  if (sameDay) return nowMs;
  d.setHours(12, 0, 0, 0);
  return Math.min(d.getTime(), nowMs);
}
