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
 *
 * v69 (design-refs/comps-v69/comparable-titles-v69.html: `.kc`, `how8()`): three rows, 9 apart, in a white card with a
 * #dde2e9 edge. Row 1: the 32 disc, the title on one line (cut with an ellipsis; the whole title stays in the button's
 * name and a `title`), "author · year", the ring at 40. Row 2: the verdict (mark + words; a comp that needs details: a
 * blush dot and "Needs a few details") with the navy "In your letter" pill at its end. Row 3, how it is doing: sent — the
 * results bar in the panel's four outcomes and "x of y asked for more"; in a draft letter only — a grey dot and "In a
 * draft letter, not sent yet"; otherwise a grey dot and "Not used yet". "Shares x of y with your book" left the card
 * (the ring keeps its label).
 * ⚠️ THE BAR IS THE PANEL'S: `results` is compResults69, the computation the panel's Results tab reads.
 */
import React from "react";
import type { CompRow } from "../../../lib/compsLibrary";
import { verdictWords, type CompMatch } from "../../../lib/compMatch";
import { RESULT_GROUPS, resultBarLabel } from "../../../lib/queryLetters";
import { ResultSeg } from "../../letters/v7/ResultsV7";
import { StatusMark46 } from "../comps46/marks46";
import { IN_DRAFT69, NEEDS69, NOT_USED69 } from "../comps67/compsCopy67";
import type { PanelResults57 } from "./CompPanel57";
import { Disc57, Ring57, RingNeeds61 } from "./marks57";

export const CURRENT_PILL57 = "In your letter";

/** "author · year" (a film's author is its director, written "dir. …" by the writer) */
export const byLine57 = (author?: string, year?: number): string => [author?.trim(), year ? String(year) : ""].filter(Boolean).join(" · ");

/** v69: a comp's results bar — the panel's four outcomes in its order and colours; `cls` sizes it (card 6, table 8) */
export const ResultsBar69: React.FC<{ r: PanelResults57; cls: string; probe: string }> = ({ r, cls, probe }) => (
  <span className={cls} role="img" aria-label={resultBarLabel(r.groups)} data-cp={probe}>
    {RESULT_GROUPS.map((k) => (r.groups[k] ? <ResultSeg key={k} k={k} n={r.groups[k]} probe={{ "data-cp": "seg" }} /> : null))}
  </span>
);

export const CompCard57: React.FC<{
  row: CompRow;
  m: CompMatch;
  /** the letter in use names it */
  current: boolean;
  /** grouped by where it's used: the group heading already says so */
  hideCurrentPill: boolean;
  /** v69: how it has done (compResults69) */
  results: PanelResults57;
  onOpen: () => void;
}> = ({ row, m, current, hideCurrentPill, results: r, onOpen }) => {
  const c = row.comp;
  const unchecked = m.status === "needs";
  return (
    <button type="button" className="cp69-kc" data-cp="card" data-key={row.key} data-status={m.status} data-kind={row.kind}
      data-cx-key={`card:${row.key}`} title={c.title} onClick={onOpen}>
      <span className="cp69-kc-t">
        <Disc57 url={c.coverUrl} kind={row.kind} />
        <span className="cp69-kc-n">
          <b data-cp="card-title">{c.title}</b>
          <em data-cp="card-by">{byLine57(c.author, c.year)}</em>
        </span>
        {unchecked ? <RingNeeds61 size={40} /> : <Ring57 n={m.n} of={m.of} size={40} pct />}
      </span>
      <span className="cp69-kc-v" data-cp="verdict" data-status={m.status}>
        {unchecked ? <i className="cp69-dot cp69-dot-b" aria-hidden="true" /> : <StatusMark46 status={m.status} />}
        <span>{unchecked ? NEEDS69 : verdictWords(m)}</span>
        {current && !hideCurrentPill ? <span className="cp69-kp" data-cp="card-current">{CURRENT_PILL57}</span> : null}
      </span>
      {r.sent ? (
        <span className="cp69-kc-h" data-cp="card-foot" data-how="sent">
          <ResultsBar69 r={r} cls="cp69-bar" probe="card-bar" />
          <span><b data-cp="card-more">{r.more}</b> of {r.sent} asked for more</span>
        </span>
      ) : (
        <span className="cp69-kc-h" data-cp="card-foot" data-how={row.letters.length ? "draft" : "none"}>
          <i className="cp69-dot" aria-hidden="true" />{row.letters.length ? IN_DRAFT69 : NOT_USED69}
        </span>
      )}
    </button>
  );
};
