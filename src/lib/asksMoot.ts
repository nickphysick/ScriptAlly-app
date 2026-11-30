/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do housekeeping v1 · Phase 5 — when what an agent asks for stops being a task. Pure.
 */
import { QueryStatus, type Query } from "../types";

/** closed, for Phase 5: no reply, rejected, or withdrawn (a signed or an offered query is not) */
const SHUT: ReadonlySet<string> = new Set([QueryStatus.NO_RESPONSE, QueryStatus.REJECTED, QueryStatus.WITHDRAWN]);
/** every query to this agent is closed (false for an agent not yet queried): what they ask for is no longer a task */
export function asksMoot(agentId: string, queries: readonly Pick<Query, "agentId" | "status">[] | null | undefined): boolean {
  const mine = (queries ?? []).filter((q) => q.agentId === agentId);
  return mine.length > 0 && mine.every((q) => SHUT.has(q.status as string));
}
