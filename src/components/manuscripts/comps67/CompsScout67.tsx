/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v67, Phase 3 (design-refs/comps-v67: `scout()` under `slim`, the picture `spic()` "pile") — THE SCOUT
 * AS THE PAGE'S SECOND SECTION, 64 below the last card. On the page: "The Scout" (serif, 600, 24) with the blush
 * "Coming soon" pill beside it, and one line (15.5). Then, 18 below, a white card (a #e3dcd0 hairline, 14 corners,
 * padding 36/40/40) in two columns (40/60, 44 between, centred): the paragraph (16.5) and "Tell me when it's ready"
 * (filled navy, 40 high; the page wires it to `notifyPrefs.comps` as before, and it reads "We'll let you know" once
 * pressed); and a picture — four greyed placeholder rows with one find lifted out of the pile third, on a white card with a
 * 2px navy outline, the Scout's drawing perched at the top right. Under 1020 the picture drops under the words; up to
 * 1180 the "Verified" pill and the drawing leave the picture (the ref's own breakpoints).
 * v69 (design-refs/comps-v69: `scout()`, `.v8sec .s2c`): 48 below what precedes it, with NO heading on the page — the card
 * (#e7e0d5, 12 corners, padding 32/36/36) opens with "The Scout" (24) and its pill, 12 above the paragraph (15.5); the
 * button is 38 high with 8 corners; v67's line "Finds recent books, films and shows like yours." is gone.
 *
 * ⚠️ THE PICTURE IS A PICTURE: `aria-hidden`, no Tab stops, no clicks (`pointer-events: none`). Fixed content. Lock: R8.
 * ⚠️ NO "See an example", no example stack, "Why it matches", "Add to my list", "Query now", "Example only" or the four
 *    short lines (v61's CompsScout61 is deleted).
 */
import React from "react";
import { Ic46 } from "../comps46/marks46";
import { I57, Ring57 } from "../comps57/marks57";
import { DISCOVER78 } from "../comps78/compsCopy78";
import { SCOUT_ART67, SCOUT_FIND67, SCOUT_SOON67, SCOUT_TELL67, SCOUT_TEXT67, SCOUT_TITLE67, SCOUT_TOLD67 } from "./compsCopy67";

/** a greyed placeholder row of the pile: a disc, two bars, an empty ring */
const Ghost: React.FC = () => (
  <div className="cp67-sp-g"><span className="cp67-sp-gd" /><span className="cp67-sp-gl"><i style={{ width: "58%" }} /><i style={{ width: "34%" }} /></span><span className="cp67-sp-gr" /></div>
);

export const CompsScout67: React.FC<{ asked: boolean; onTell: () => void }> = ({ asked, onTell }) => {
  const f = SCOUT_FIND67;
  return (
    <section className="cp67-scout cp69-sec" aria-labelledby="cp78-discover" data-cp="scout">
      {/* v78: a "Discover" section heading, as "My comparable titles"; "The Scout" in the card goes typewriter at 40 */}
      <h2 className="cp69-s" id="cp78-discover" data-cp="discover">{DISCOVER78}</h2>
      <div className="cp67-s-c" data-cp="scout-card">
        <div className="cp67-s-w">
          <div className="cp67-s-h">
            <h3 id="cp67-scout-h" className="cp67-s-t" data-cp="scout-title">{SCOUT_TITLE67}</h3>
            <span className="cp67-soon" data-cp="scout-soon">{SCOUT_SOON67}</span>
          </div>
          <p data-cp="scout-text">{SCOUT_TEXT67}</p>
          <button type="button" className="cp67-s-b" data-cp="scout-btn" aria-pressed={asked} onClick={onTell}>{asked ? SCOUT_TOLD67 : SCOUT_TELL67}</button>
        </div>
        {/* ⚠️ A PICTURE: hidden from the tree, no Tab stops, no clicks */}
        <div className="cp67-sp" aria-hidden="true" data-cp="scout-picture">
          <img className="cp67-sp-h" alt="" src={SCOUT_ART67} width={150} height={147} data-cp="scout-art" />
          <div className="cp67-sp-w">
            <Ghost /><Ghost />
            <div className="cp67-sp-f" data-cp="scout-find">
              <span className="ql6-li cp57-li cp67-sp-li"><Ic46 n="book" /></span>
              <span className="cp67-sp-n"><b>{f.title}</b><em>{`${f.author} · ${f.year}`}</em></span>
              <span className="cp67-vf" data-cp="scout-verified">{I57.shield}Verified</span>
              <Ring57 n={f.n} of={f.of} size={60} probe="scout-ring" pct />
            </div>
            <Ghost /><Ghost />
          </div>
        </div>
      </div>
    </section>
  );
};
