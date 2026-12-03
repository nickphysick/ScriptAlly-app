/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FEED LIVE v1 — the ONE time the feed places a row by.
 *
 * `feedAt(a)` is when the writer logged the event in the app (`recordedAt`), else, on a row that has none (an import's,
 * or one written before this pack), its `date`. The day group, the order within the day, the window and "Show earlier",
 * the "new" mark, the today count and the agent burst all read it, so a row logged now lands at the top of Today the
 * moment it is written, whatever day it happened on.
 *
 * ⚠️ PLACEMENT ONLY. The real day stays `date`: the sentence carries it where it differs (lib/dashFeed), and every
 * derivation (`recomputeQuery`, the chart, Analytics, the query card's timeline) keeps reading `date`.
 */
import type { Activity } from "../types";

/** When the writer logged it (ms): `recordedAt`, else `date`. NaN only where both are unreadable. */
export const feedAt = (a: Pick<Activity, "date"> & { recordedAt?: string }): number => {
  const r = a.recordedAt ? Date.parse(a.recordedAt) : NaN;
  return Number.isFinite(r) ? r : new Date(a.date).getTime();
};

/** The last millisecond of `now`'s local day — the feed's upper bound, so nothing logged today waits for the clock. */
export const endOfToday = (now: Date): number =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - 1;

/** A picked day's stamp: local noon to the millisecond (the journeys', To-do's and phone's `T12:00:00`). */
export const isNoonStamp = (ms: number): boolean => {
  const d = new Date(ms);
  return d.getHours() === 12 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0;
};

/**
 * Whether a row has a clock to show. A row with no `recordedAt` whose `date` is exactly local noon was given a day,
 * never a time: printing "12:00pm" would state a time nobody chose. No migration: the old row simply shows none.
 */
export const hasClock = (a: Pick<Activity, "date"> & { recordedAt?: string }): boolean =>
  (!!a.recordedAt && Number.isFinite(Date.parse(a.recordedAt))) || !isNoonStamp(new Date(a.date).getTime());
