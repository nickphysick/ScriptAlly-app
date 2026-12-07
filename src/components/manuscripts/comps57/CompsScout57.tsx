/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v57, Phase 4 (design-refs/comps-v57/comparable-titles-v57.html: `scout()` with `S.scf === "band"`,
 * `.sA`, `.sc-st`, `.s2-cap`, `.stk`, `.fd`) — THE SCOUT, ONE FULL-WIDTH BANDED CARD AT THE FOOT OF THE PAGE, still "Coming
 * soon" only. The Dashboard card's white frame (`.sp-rc` › `.sp-rc-in`) with Query letters v7's navy band: the Scout
 * drawing, "The Scout", its line, a cream "Coming soon" pill and "Tell me when it's ready" (v30's `notifyPrefs.comps`
 * wish, unchanged, with its toast); a sand strip of four short lines; "What its finds will look like" with "1 of 5" and
 * two arrow rings; then one example find, drawn as the top card of a stack with the edges of two more beneath it.
 *
 * ⚠️ THE EXAMPLE IS FIXED SAMPLE CONTENT FROM ONE CONSTANT (`SCOUT_FIND57`). It is not matched against the writer's
 *    manuscript (its ring is the constant's own figure), never stored, and nothing in it can be clicked.
 * ⚠️ PICTURES, NOT CONTROLS: "Add to my list", "Query now", the two arrows and "1 of 5" are spans and svgs inside an
 *    `aria-hidden` wrapper, never focusable, taking no clicks. "Query now" has no behaviour of any kind.
 * ⚠️ NOTHING HERE IS PRODUCED BY, OR LABELLED AS, AI.
 */
import React from "react";
import { Ic46 } from "../comps46/marks46";
import { I57, Ring57 } from "./marks57";

export const SCOUT_ART57 = "/images/contact/discover-binoculars-bird.webp";
export const SCOUT_LINE57 = "Finds recent books, films and shows like yours.";
export const SCOUT_SOON57 = "Coming soon";
export const SCOUT_TELL57 = "Tell me when it’s ready";
export const SCOUT_TOLD57 = "We’ll let you know";
export const SCOUT_STRIP57: readonly { t: string; icon: React.ReactNode }[] = [
  { t: "Looks through the last five years", icon: I57.search },
  { t: "Verifies every title is real", icon: I57.shield },
  { t: "Checks each one against your manuscript", icon: I57.check },
  { t: "You choose what joins your library", icon: I57.plus },
];
export const SCOUT_CAP57 = "What its finds will look like";
export const SCOUT_COUNT57 = "1 of 5";
export const SCOUT_EXAMPLE_ONLY57 = "Example only";

/** The Scout's one example find: the ref's sample, fixed. Its ring is its own figure, not a match. */
export const SCOUT_FIND57 = {
  title: "Harbour Lights Out",
  author: "Tess Cavanagh",
  year: 2025,
  shares: { n: 9, of: 10 },
  details: [["Genre", "Literary fiction"], ["Age category", "Adult"], ["Came out", "2025"], ["How it did", "Did well"]] as readonly (readonly [string, string])[],
  why: "Both follow a daughter who goes home to a working coast to settle a family debt, told close in the first person, with the same quiet, salt-worn tone.",
} as const;

export const CompsScout57: React.FC<{ asked: boolean; onTell: () => void }> = ({ asked, onTell }) => {
  const f = SCOUT_FIND57;
  return (
    <section className="sp-rc cp57-scout" aria-label="The Scout" data-cp="scout">
      <div className="sp-rc-in cp57-scout-in">
        <div className="ql7-band cp57-sband" data-cp="scout-band">
          <img className="cp57-sart" alt="" src={SCOUT_ART57} width={76} height={76} />
          <div className="cp57-dh-t">
            <h2 className="ql7-name">The Scout</h2>
            <em data-cp="scout-line">{SCOUT_LINE57}</em>
          </div>
          <span className="cp57-soon" data-cp="scout-soon">{SCOUT_SOON57}</span>
          <span className="ql7-sp" />
          <button type="button" className="ql7-b1 cp57-crm" data-cp="scout-btn" aria-pressed={asked} onClick={onTell}>{asked ? SCOUT_TOLD57 : SCOUT_TELL57}</button>
        </div>
        <ul className="cp57-sst" data-cp="scout-strip">
          {SCOUT_STRIP57.map((s) => <li key={s.t}>{s.icon}<span>{s.t}</span></li>)}
        </ul>
        <div className="cp57-sb">
          <p className="cp57-cap" data-cp="scout-cap">
            <span>{SCOUT_CAP57}</span>
            {/* ⚠️ A PICTURE OF A PAGER, NOT A PAGER */}
            <span className="cp57-nav" aria-hidden="true" data-cp="scout-nav">{I57.left}<b>{SCOUT_COUNT57}</b>{I57.right}</span>
          </p>
          <div className="cp57-stk" data-cp="scout-example">
            <div className="cp57-fd">
              <div className="cp57-fd-h">
                <span className="ql6-li cp57-li" aria-hidden="true"><Ic46 n="book" /></span>
                <div className="cp57-fd-t"><b data-cp="scout-example-title">{f.title}</b><em data-cp="scout-example-by">{`${f.author} · ${f.year}`}</em></div>
                <span className="cp57-vf" data-cp="scout-verified">{I57.shield}Verified</span>
                <Ring57 n={f.shares.n} of={f.shares.of} size={64} probe="scout-ring" />
              </div>
              <div className="cp57-fd-k" data-cp="scout-details">
                {f.details.map(([k, v]) => (
                  <div key={k}><span className="cp57-fm is-y" aria-hidden="true">{I57.check}</span><em>{k}</em><b>{v}</b></div>
                ))}
              </div>
              <div className="cp57-fd-w" data-cp="scout-why"><b>Why it matches</b><p>{f.why}</p></div>
              <div className="cp57-fd-a" data-cp="scout-acts-row">
                {/* ⚠️ PICTURES OF BUTTONS, NOT BUTTONS: spans, aria-hidden, unreachable by Tab, take no clicks */}
                <span className="cp57-fd-pics" aria-hidden="true" data-cp="scout-acts">
                  <span className="cp57-sb-b is-p">{I57.plus}Add to my list</span>
                  <span className="cp57-sb-b is-o">Query now</span>
                </span>
                <i data-cp="scout-example-only">{SCOUT_EXAMPLE_ONLY57}</i>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
