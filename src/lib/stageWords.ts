/**
 * Asked again v1 · Part 2 — THE ONE STAGE-NAME TABLE, AND THE ONE STAGE LABEL.
 *
 * `STAGE_WORDS` is every stage's name as the app shows it (the header, the list, the filters); `qcSummary`'s
 * `STAGE_NAME` is this table. `stageName(status)` is the label wherever a QUERY's stage (or one step's) is named.
 * Asked again v1.2: a query's stage is always named by its STORED stage — a request for more after a send reads
 * "Partial requested" ("Full requested" when a full went). There is no More-requested label; what was asked for is
 * the thread's own words (lib/requestVoice, "{Agent} asked for more").
 */
import { QueryStatus } from "../types";

export const STAGE_WORDS: Record<QueryStatus, string> = {
  [QueryStatus.QUERIED]: "Queried",
  [QueryStatus.PARTIAL_REQUESTED]: "Partial requested",
  [QueryStatus.PARTIAL_SENT]: "Partial sent",
  [QueryStatus.FULL_REQUESTED]: "Full requested",
  [QueryStatus.FULL_SENT]: "Full sent",
  [QueryStatus.REVISE_RESUBMIT]: "Revise & resubmit",
  [QueryStatus.OFFER]: "Offer",
  [QueryStatus.REJECTED]: "Passed",
  [QueryStatus.WITHDRAWN]: "Withdrawn",
  [QueryStatus.NO_RESPONSE]: "Closed with no reply",
  [QueryStatus.RESUBMITTED]: "Resubmitted",
  [QueryStatus.SIGNED]: "Signed",
};

/* Stage B — THE OTHER REGISTERS of the two request stages, moved here from the surfaces that used them, so every name
   of a request stage is in this file, and every surface that names ONE query's stage (or one step's, in a history)
   goes through `stageName`. A surface passes its own table with one of these spread into it. A stage named IN GENERAL
   (a filter, a group heading, a chart or tally category, a legend, the picker that sets a stage) looks the stored name
   up directly: `STAGE_WORDS` / `STAGE_NAME` by status. requestVoiceCensus.test.ts fails on any such lookup outside its allowlist (16 Dec ruling). */
export const STAGE_ASKED = { [QueryStatus.PARTIAL_REQUESTED]: "Partial asked", [QueryStatus.FULL_REQUESTED]: "Full asked" } as const;
export const STAGE_ASKED_FOR = { [QueryStatus.PARTIAL_REQUESTED]: "Partial asked for", [QueryStatus.FULL_REQUESTED]: "Full asked for" } as const;
export const STAGE_REQ_DOT = { [QueryStatus.PARTIAL_REQUESTED]: "Partial req.", [QueryStatus.FULL_REQUESTED]: "Full req." } as const;
export const STAGE_REQ = { [QueryStatus.PARTIAL_REQUESTED]: "Partial req", [QueryStatus.FULL_REQUESTED]: "Full req" } as const;
/** a request stage's name with no query in hand: a filter, a legend, a group, a picker (the stored stage) */
export const PARTIAL_REQUESTED_WORD = STAGE_WORDS[QueryStatus.PARTIAL_REQUESTED];
export const FULL_REQUESTED_WORD = STAGE_WORDS[QueryStatus.FULL_REQUESTED];

/** a query's stage, or a step's, named: the stored stage in the surface's own register (`words`), else `STAGE_WORDS` */
export function stageName(status: QueryStatus | string | null | undefined, words: Partial<Record<string, string>> = STAGE_WORDS): string {
  const s = String(status ?? "");
  return words[s] ?? STAGE_WORDS[s as QueryStatus] ?? s;
}
