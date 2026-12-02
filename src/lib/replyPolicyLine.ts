/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 · Phase 2 (design-refs/todo-nudge-close-v1/) — THE AGENT'S POLICY, IN WORDS, ON THE TIMELINE AT
 * THE REPLY DATE (and nowhere else on the desk). It reads the policy as SAVED (lib/taskPrecedence `nrmnSaved`: the query's
 * own answer first, then the agent's), so "not saved" is distinct from "replies":
 *   · true  → "No reply means no" (rust)
 *   · false → at a stage where the agent asked for pages (partial, full, revision sent): "They reply on pages they asked
 *             for"; at query stage: "They reply to every query"
 *   · null  → no line at all.
 */
import { QueryStatus } from "../types";

export interface PolicyLine { text: string; no: boolean }

/** the stages where the agent is reading pages they asked for */
const PAGES: ReadonlySet<string> = new Set([QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.RESUBMITTED]);

export function policyLine(saved: boolean | null, status: QueryStatus | string | null | undefined): PolicyLine | null {
  if (saved == null) return null;
  if (saved) return { text: "No reply means no", no: true };
  return { text: PAGES.has(String(status)) ? "They reply on pages they asked for" : "They reply to every query", no: false };
}
