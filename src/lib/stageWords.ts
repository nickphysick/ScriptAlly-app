/**
 * Asked again v1 · Part 2 — THE ONE STAGE-NAME TABLE, AND THE ONE STAGE LABEL.
 *
 * `STAGE_WORDS` is every stage's name as the app shows it (the header, the list, the filters); `qcSummary`'s
 * `STAGE_NAME` is this table. `stageName(status, q)` is the label wherever a QUERY's stage is named: "More requested"
 * while the request picture (lib/requestPicture, via lib/requestPictures) says that query's open request is a request
 * for more (rule 7: a label only; colours, glyphs, grouping, filters and counts keep the stored stage).
 */
import { QueryStatus, type Query } from "../types";
import { openRequestOf } from "./requestPictures";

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
export const MORE_REQUESTED = "More requested";

/* Stage B — THE OTHER REGISTERS of the two request stages, moved here from the surfaces that used them, so every name
   of a request stage is in this file, and a surface that names a query's stage through `stageName` gets "More requested"
   in any register. A surface passes its own table with one of these spread into it. NOT EVERY SURFACE DOES: 86 sites
   still index `STAGE_NAME[status]` directly (lists, histories, pickers), so they name the stored stage. Those were left
   for a ruling (the wording table names the card header only); the Asked again v1 report lists them. */
export const STAGE_ASKED = { [QueryStatus.PARTIAL_REQUESTED]: "Partial asked", [QueryStatus.FULL_REQUESTED]: "Full asked" } as const;
export const STAGE_ASKED_FOR = { [QueryStatus.PARTIAL_REQUESTED]: "Partial asked for", [QueryStatus.FULL_REQUESTED]: "Full asked for" } as const;
export const STAGE_REQ_DOT = { [QueryStatus.PARTIAL_REQUESTED]: "Partial req.", [QueryStatus.FULL_REQUESTED]: "Full req." } as const;
export const STAGE_REQ = { [QueryStatus.PARTIAL_REQUESTED]: "Partial req", [QueryStatus.FULL_REQUESTED]: "Full req" } as const;
/** a request stage's name with no query in hand: a filter, a legend, a group, a picker (the stored stage, never "More") */
export const PARTIAL_REQUESTED_WORD = STAGE_WORDS[QueryStatus.PARTIAL_REQUESTED];
export const FULL_REQUESTED_WORD = STAGE_WORDS[QueryStatus.FULL_REQUESTED];

/**
 * A query's stage, named. `q` is the query (its id finds its picture) or the picture's open request itself; with
 * neither, the stage's own name. `words` is the surface's own table for the same stages (Stage B: a surface that names
 * stages in its own register keeps its words, and takes "More requested" from here).
 */
export function stageName(
  status: QueryStatus | string | null | undefined,
  q?: ({ id: string } & Partial<Pick<Query, "status" | "partialSentDate" | "fullSentDate">>) | { open: { more: boolean; status: QueryStatus | string } | null } | null,
  words: Partial<Record<string, string>> = STAGE_WORDS,
): string {
  const s = String(status ?? "");
  const open = !q ? null : "open" in q ? q.open : openRequestOf(q);
  if (open?.more && open.status === s) return MORE_REQUESTED;
  return words[s] ?? STAGE_WORDS[s as QueryStatus] ?? s;
}
