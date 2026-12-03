/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FEED LIVE v1 — when the writer logged an event, as distinct from the day it happened.
 *
 * `Activity.date` is the real day (a picked day is stamped at local noon), and every derivation reads it. The feed
 * needs a second time: the moment the writer did it in the app, so a row lands at the top of Today the instant it is
 * logged, carries the clock it was logged at, and keeps the order it was done in.
 *
 * ⚠️ ONE STAMP, AT CREATE, ON LIVE WRITES ONLY. Every LIVE write site spreads `recordedNow()`; `writeActivity` strips
 * any value a caller passes and stamps its own, so no UI caller can choose it. An edit, a move or an undo's restore
 * carries the stored value unchanged. HISTORIC writes (imports, backfills) never stamp: they are placed by `date`.
 */
import type { Activity } from "../types";

/** The stamp a LIVE write spreads into its new activity: now, as a full ISO datetime. */
export const recordedNow = (): Required<Pick<Activity, "recordedAt">> => ({ recordedAt: new Date().toISOString() });

/** A caller's activity with any `recordedAt` it carried removed — the stamp is the writer's, never the caller's. */
export function withoutRecordedAt<T extends object>(act: T): Omit<T, "recordedAt"> {
  const { recordedAt: _drop, ...rest } = act as T & { recordedAt?: unknown };
  void _drop;
  return rest as Omit<T, "recordedAt">;
}
