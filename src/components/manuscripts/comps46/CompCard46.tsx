/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §3 — what is left of the v46 card after v57 (design-refs/comps-v57/) replaced it with
 * comps57/CompCard57: the verdict line (`Verdict46`, which the add/edit drawer's preview, CompForm, still draws) and the
 * usage line (`footOf`, the v57 card's foot, wording unchanged). v46's card, its folded pills, "Shares x of y" toggle,
 * "Add details →", the wash, the meter and the postmark on the card are removed with v57 Phase 2.
 *
 * ⚠️ EVERY FIGURE IS compMatch's AND THE ROW'S: nothing here counts or decides.
 */
import React from "react";
import type { CompRow } from "../../../lib/compsLibrary";
import { verdictWords, type CompMatch } from "../../../lib/compMatch";
import { READY_AT, shelfWhere } from "../../../lib/compsShelf";
import { StatusMark46 } from "./marks46";

/** The verdict line: its mark, then its words (rec is the one in bold). */
export const Verdict46: React.FC<{ m: CompMatch; className?: string }> = ({ m, className }) => (
  <span className={`cp46-vd${m.status === "rec" ? " is-rec" : ""}${className ? ` ${className}` : ""}`} data-cp="verdict" data-status={m.status}>
    <StatusMark46 status={m.status} />{verdictWords(m)}
  </span>
);

/** Where it is used: the card's foot. */
export function footOf(r: CompRow): React.ReactNode {
  const w = shelfWhere(r.where);
  if (w === "sent") {
    const q = r.queries.length;
    return q >= READY_AT
      ? <><b>{r.askedForMore} of {q}</b> agents asked for more</>
      : <>Sent to <b>{q}</b> {q === 1 ? "agent" : "agents"} so far</>;
  }
  return w === "draft" ? "In a draft letter" : "Not used yet";
}
