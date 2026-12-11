/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card thread v1 (B8) — DOES A SEND MATCH THE REQUEST IT ANSWERS? Pure; nothing here writes.
 *
 * A send (your Partial sent, Full sent or Resubmitted) is compared with the agent's most recent request before it (their
 * Partial requested, Full requested or Revise & Resubmit), in the thread's own order (`orderSteps`, which is
 * byEventOrder's). It matches when the kinds of material are the same set and, for a sample, the amount and unit are the
 * same. A manuscript sample counts as one kind whatever its unit (chapters, pages and words are all "sample"); free text
 * ("other") is its own kind per wording. The card shows "Matches what they asked for" on a match and NOTHING otherwise:
 *   · nothing recorded as asked for (no request before it, or a request with no materials) → no match
 *   · nothing recorded as sent → no match
 *   · anything extra or missing, or a sample of another length → no match
 * ⚠️ THE CARD NEVER SAYS THAT A SEND DOES NOT MATCH. There is no "differs" state to draw: false is silence.
 */
import { QueryStatus } from "../types";
import type { StepMaterial } from "./qc152Write";
import { orderSteps, sideOf, type ThreadStepIn } from "./qcThread152";

const REQUESTS = new Set<string>([QueryStatus.PARTIAL_REQUESTED, QueryStatus.FULL_REQUESTED, QueryStatus.REVISE_RESUBMIT]);
const SENDS = new Set<string>([QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.RESUBMITTED]);

type Mat = Pick<StepMaterial, "kind" | "unit" | "n" | "text">;
/** one material's kind, as the match counts kinds: every sample is "sample"; free text is its own wording */
const kindOf = (m: Mat): string => (m.kind === "other" ? `other:${(m.text ?? "").trim().toLowerCase()}` : m.kind);
const samples = (ms: readonly Mat[]): string[] => ms.filter((m) => m.kind === "sample").map((m) => `${m.unit ?? "?"}:${m.n ?? "?"}`).sort();
const sameSet = (a: readonly string[], b: readonly string[]): boolean => { const A = new Set(a), B = new Set(b); return A.size === B.size && [...A].every((x) => B.has(x)); };

/** do these materials (what went) match those (what was asked for)? Both must say something. */
export function materialsMatch(asked: readonly Mat[] | null | undefined, sent: readonly Mat[] | null | undefined): boolean {
  if (!asked?.length || !sent?.length) return false;
  if (!sameSet(asked.map(kindOf), sent.map(kindOf))) return false;
  const a = samples(asked), s = samples(sent);
  return a.length === s.length && a.every((x, i) => x === s[i]);
}

/** the keys of every send in the thread that matches the agent's most recent request before it */
export function matchingSends(steps: readonly ThreadStepIn[]): Set<string> {
  const out = new Set<string>();
  let lastAsk: ThreadStepIn | null = null;
  for (const s of orderSteps(steps)) {
    if (s.kind || !s.status) continue;
    const side = sideOf(s);
    if (side === "them" && REQUESTS.has(s.status)) lastAsk = s;
    else if (side === "me" && SENDS.has(s.status) && lastAsk && materialsMatch(lastAsk.mats, s.mats)) out.add(s.key);
  }
  return out;
}
