/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57, Phase 2 (design-refs/comps-v57/comparable-titles-v57.html: `layCards()`, `.cc`) — a comp's card
 * in the library. The WHOLE CARD IS ONE BUTTON that opens the comp in the slide-in panel. Top to bottom: the disc (its
 * kind's icon, or the writer's photo), the title in the typewriter face with author · year under it, the shares ring
 * at the right; the navy "In your letter" pill when the letter in use names it; "Shares x of y with your book"; the
 * verdict line with its mark; a rule and the usage line.
 *
 * ⚠️ NO COVER DRAWING, NO WASH, NO SEGMENT METER, NO POSTMARK, NO PILLS, NO "ADD DETAILS" (all v46/v51, removed). A comp
 *    that needs details says so in its verdict line; its details are added from the panel.
 * ⚠️ EVERY FIGURE IS compMatch's AND THE ROW'S: the ring and the line read the same `m.n` and `m.of`.
 */
import React from "react";
import type { CompRow } from "../../../lib/compsLibrary";
import { verdictWords, type CompMatch } from "../../../lib/compMatch";
import { footOf } from "../comps46/CompCard46";
import { StatusMark46 } from "../comps46/marks46";
import { Disc57, I57, Ring57, RingNeeds61 } from "./marks57";

export const CURRENT_PILL57 = "In your letter";

/** "author · year" (a film's author is its director, written "dir. …" by the writer) */
export const byLine57 = (author?: string, year?: number): string => [author?.trim(), year ? String(year) : ""].filter(Boolean).join(" · ");

export const CompCard57: React.FC<{
  row: CompRow;
  m: CompMatch;
  /** the letter in use names it */
  current: boolean;
  /** grouped by where it's used: the group heading already says so */
  hideCurrentPill: boolean;
  onOpen: () => void;
}> = ({ row, m, current, hideCurrentPill, onOpen }) => {
  const c = row.comp;
  /* v61: a comp that needs details shows the dashed ring and no "Shares 0 of 10" line; its verdict is unchanged */
  const unchecked = m.status === "needs";
  return (
    <button type="button" className="cp57-cc" data-cp="card" data-key={row.key} data-status={m.status} data-kind={row.kind}
      data-cx-key={`card:${row.key}`} onClick={onOpen}>
      <span className="cp57-cc-t">
        <Disc57 url={c.coverUrl} kind={row.kind} />
        <span className="cp57-cc-n">
          <b data-cp="card-title">{c.title}</b>
          <em data-cp="card-by">{byLine57(c.author, c.year)}</em>
        </span>
        {unchecked ? <RingNeeds61 size={48} /> : <Ring57 n={m.n} of={m.of} size={48} />}
      </span>
      {current && !hideCurrentPill ? <span className="ql6-use cp57-use" data-cp="card-current">{I57.check}{CURRENT_PILL57}</span> : null}
      {unchecked ? null : <span className="cp57-cc-s" data-cp="shares-line">Shares <b data-cp="shares-n">{m.n} of {m.of}</b> with your book</span>}
      <span className="cp57-cc-v" data-cp="verdict" data-status={m.status}><StatusMark46 status={m.status} />{verdictWords(m)}</span>
      <span className="cp57-cc-f" data-cp="card-foot">{footOf(row)}</span>
    </button>
  );
};
