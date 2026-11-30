/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — the calm line, in Needs action's place when nothing needs the writer (it replaced v155's panel).
 */
import { shortDate } from "./qc151";
import type { QcRow } from "./qcSummary";
import { firstDue172, nextMs172 } from "./smart172";

export const CALM_HEAD = "Nothing needs you right now.";
/** the second sentence, or nothing when no open query has a date */
export function calmLine(rows: readonly QcRow[], nowMs: number): string {
  const r = firstDue172(rows, nowMs);
  return r ? ` The first reply due is ${r.agentName.trim().split(/\s+/)[0]}'s, by ${shortDate(nextMs172(r, nowMs) as number, nowMs)}.` : "";
}
