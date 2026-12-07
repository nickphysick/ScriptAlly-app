/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7, Phase 3 — the "Results" tab (design-refs/query-letters-v7: `right()` as the v15 look renders it):
 * the hero card, then the sand band, then v6's queries table (DeskResults' `QueriesTable`).
 *
 *   - The hero card is the pale card inside the Dashboard's "With you" (`Dash2Next`'s lead, `.d2-nup.nu-lead`): the full
 *     stage's tint (STAGE_COLOURS.full.tint), the Dashboard's radius. Its big typewriter line is "{m} of {n} asked for
 *     more." with the app's early-days line under it (`earlyDaysLine`); beside it the bar and the four counts.
 *   - The four counts are laid out as the Dashboard header's stat row (`Dash2Band`'s `.d3-marks`): the real StatusDot
 *     (`MARK_STATUS`, lib/dash3 — full and partial draw the request, waiting the query, closed the closed mark), the
 *     number in typewriter, the label in lower case.
 *   - The sand band is "Expected back"'s band (STAGE_COLOURS.queried.band).
 *
 * Query letters v7.1 (design-refs/query-letters-v7-1 `.rln`) — `ResultsLineV7`, the line under "The letter" tab's three cards:
 * the hero card's colour, "{m} of {n} asked for more" (the same two numbers as the hero), a slim bar in the same four
 * groups and colours, and "See results →", which switches to the Results tab. Nothing sent: "Not sent yet", no bar.
 *
 * ⚠️ THE FOUR GROUPS ARE HOW FAR EACH QUERY GOT (Nick, 6 Dec; `resultGroups`), so full + partial is "asked for more".
 * ⚠️ NOTHING HERE WRITES.
 *
 * Query letters v9, Phase 1 (design-refs/query-letters-v9) — THE FOUR GROUPS TAKE THE APP'S STAGE COLOURS, band and
 * edge, so no key is needed: full → Full, partial → Partial, waiting → Queried, closed → Closed. The same source as the
 * Submission packages chart (`GROUP_STAGE` in packages/v63/Pk63Chart over lib/stageColours), never a copy. Painted
 * inline (`ResultSeg`). (Submission packages drew its own `.ql7-sbar` until v65, 7 Dec; its bar is now Pk65Open's `.pk65-sg`.)
 * Each segment names its group and count in its title; the bar keeps its text alternative.
 */
import React from "react";
import { StatusDot } from "../../StatusDot";
import { MARK_STATUS } from "../../../lib/dash3";
import { RESULT_GROUPS, RESULT_LABEL, attachedOfLine, earlyDaysLine, resultBarLabel, type ResultGroup } from "../../../lib/queryLetters";
import { NOT_SENT_LINE } from "../v6/DeskResults";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { GROUP_STAGE } from "../../packages/v63/Pk63Chart";

/** a group's segment title: "{n} asked for the full" (the ref's `title`) */
export const segTitle = (k: ResultGroup, n: number): string => `${n} ${RESULT_LABEL[k].toLowerCase()}`;
/** one segment of a results bar, in its stage's band with its edge inside (v9) */
export const ResultSeg: React.FC<{ k: ResultGroup; n: number; probe: Record<string, string> }> = ({ k, n, probe }) => {
  const st = STAGE_COLOURS[GROUP_STAGE[k]];
  return <i className={`ql7-k-${k}`} style={{ flex: n, background: st.band, boxShadow: `inset 0 0 0 1px ${st.edge}` }} {...probe} data-k={k} data-n={n} title={segTitle(k, n)} />;
};

/** which status mark each group draws: the request for full and partial, the query for waiting, closed for closed */
export const GROUP_MARK = {
  full: MARK_STATUS.full,
  partial: MARK_STATUS.partial,
  waiting: MARK_STATUS.queried,
  closed: MARK_STATUS.closed,
} as const satisfies Record<ResultGroup, string>;

export const HeroV7: React.FC<{ sent: number; more: number; groups: Record<ResultGroup, number> }> = ({ sent, more, groups: g }) => {
  if (!sent) {
    return (
      <div className="ql7-unsent" data-ql6="results" data-sent="0">
        <p className="ql6-fig" data-ql6="fig">Not sent yet</p><span className="ql6-early" data-ql6="not-sent">{NOT_SENT_LINE}</span>
      </div>
    );
  }
  const early = earlyDaysLine(sent);
  return (
    <div className="ql7-hero" data-ql6="results" data-ql7="hero" data-sent={sent} data-more={more}>
      <div className="ql7-hero-l">
        <p className="ql7-stmt" data-ql7="stmt"><b>{more}</b> of <b>{sent}</b> asked for more.</p>
        {early ? <span className="ql6-early" data-ql6="early">{early}</span> : null}
      </div>
      <div className="ql7-hero-r">
        <div className="ql7-sbar" role="img" aria-label={resultBarLabel(g)} data-ql6="bar">
          {RESULT_GROUPS.map((k) => (g[k] ? <ResultSeg key={k} k={k} n={g[k]} probe={{ "data-ql6": "bar-part" }} /> : null))}
        </div>
        <ul className="ql7-srow" data-ql7="srow">
          {RESULT_GROUPS.map((k) => (
            <li key={k} data-ql7="stat" data-k={k} data-n={g[k]}>
              <StatusDot status={GROUP_MARK[k]} overrideSize={20} tone="inherit" decorative />
              <b>{g[k]}</b><small>{RESULT_LABEL[k].toLowerCase()}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

/** "Queries it's gone with", and how many have the letter you sent attached */
export const QueriesBand: React.FC<{ sent: number; attached: number }> = ({ sent, attached }) => (
  <div className="ql7-qband" data-ql7="qband">
    <h3 className="ql6-h">Queries it&rsquo;s gone with</h3>
    {sent ? <span data-ql6="attached-line">{attachedOfLine(attached, sent)}</span> : null}
  </div>
);

/** the results line under "The letter" tab's cards (v7.1); `onSee` switches to the Results tab */
export const SEE_RESULTS = "See results \u2192";
export const ResultsLineV7: React.FC<{ sent: number; more: number; groups: Record<ResultGroup, number>; onSee: () => void }> = ({ sent, more, groups: g, onSee }) => (
  <div className="ql7-rln" data-ql7="rln" data-sent={sent} data-more={more}>
    {sent ? (<>
      <p data-ql7="rln-stmt"><b>{more}</b> of <b>{sent}</b> asked for more</p>
      <div className="ql7-sbar" role="img" aria-label={resultBarLabel(g)} data-ql7="rln-bar">
        {RESULT_GROUPS.map((k) => (g[k] ? <ResultSeg key={k} k={k} n={g[k]} probe={{ "data-ql7": "rln-part" }} /> : null))}
      </div>
    </>) : (<>
      <p data-ql7="rln-stmt">Not sent yet</p><span className="ql7-rln-sp" />
    </>)}
    <button type="button" className="ql7-sea" data-ql7="see" onClick={onSee}>{SEE_RESULTS}</button>
  </div>
);
