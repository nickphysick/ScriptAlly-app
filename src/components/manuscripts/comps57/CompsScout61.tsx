/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v61 (7 Dec; design-refs/comps-v61/comparable-titles-v61.html, the ref's `scout()` under `x-slim`):
 * THE SCOUT, ONE SLIM WHITE ROW, 48 below the library — the drawing (58), "The Scout" (the typewriter, 20px), a blush
 * "Coming soon", one line, the link "See an example" and "Tell me when it's ready" (white, navy outline; the page wires
 * it to `notifyPrefs.comps` as before). The link opens, inside the same card under a hairline, the four lines (plain)
 * and the example find as the top card of a stack (a white head, no tint). Open or closed is not remembered.
 *
 * ⚠️ THE EXAMPLE IS A PICTURE. Its Verified pill, ring, "Add to my list", "Query now" and "Example only" are spans in
 *    one `role="img"` block with one name, its inner card `aria-hidden` (Chrome's tree otherwise still lists an image's
 *    text children), so none of them is a Tab stop or a node in the accessibility tree, and the
 *    block takes no clicks (`pointer-events: none`). No "1 of 5", no arrows. Lock: P9.
 * ⚠️ NO NAVY BAND, NO SAND STRIP, NO PALE-BLUE BLOCK anywhere in it (v57's are retired with CompsScout57).
 */
import React, { useId, useState } from "react";
import { Ic46 } from "../comps46/marks46";
import { I57, Ring57 } from "./marks57";

export const SCOUT_ART61 = "/images/contact/discover-binoculars-bird.webp";
export const SCOUT_TITLE61 = "The Scout";
export const SCOUT_LINE61 = "Finds recent books, films and shows like yours.";
export const SCOUT_SOON61 = "Coming soon";
export const SCOUT_SEE61 = "See an example";
export const SCOUT_HIDE61 = "Hide the example";
export const SCOUT_TELL61 = "Tell me when it’s ready";
export const SCOUT_TOLD61 = "We’ll let you know";
export const SCOUT_STRIP61: readonly { t: string; icon: React.ReactNode }[] = [
  { t: "Looks through the last five years", icon: I57.search },
  { t: "Verifies every title is real", icon: I57.shield },
  { t: "Checks each one against your manuscript", icon: I57.check },
  { t: "You choose what joins your library", icon: I57.plus },
];
export const SCOUT_EXAMPLE_ONLY61 = "Example only";

/** The Scout's one example find: the ref's sample, fixed. Its ring is its own figure, not a match. */
export const SCOUT_FIND61 = {
  title: "Harbour Lights Out",
  author: "Tess Cavanagh",
  year: 2025,
  shares: { n: 9, of: 10 },
  details: [["Genre", "Literary fiction"], ["Age category", "Adult"], ["Came out", "2025"], ["How it did", "Did well"]] as readonly (readonly [string, string])[],
  why: "Both follow a daughter who goes home to a working coast to settle a family debt, told close in the first person, with the same quiet, salt-worn tone.",
} as const;
/** the example's one accessible name: what the picture shows */
export const SCOUT_EXAMPLE_NAME61 = `An example of what the Scout will find: ${SCOUT_FIND61.title}, ${SCOUT_FIND61.author}, ${SCOUT_FIND61.year}`;

export const CompsScout61: React.FC<{ asked: boolean; onTell: () => void; initiallyOpen?: boolean }> = ({ asked, onTell, initiallyOpen = false }) => {
  const [open, setOpen] = useState(initiallyOpen);
  const exId = useId();
  const f = SCOUT_FIND61;
  return (
    <section className="cp61-scout" aria-label={SCOUT_TITLE61} data-cp="scout">
      <div className="cp61-sr" data-cp="scout-row">
        <img className="cp61-sart" alt="" src={SCOUT_ART61} width={58} height={58} />
        <div className="cp61-st">
          <h2 className="cp61-sh" data-cp="scout-title">{SCOUT_TITLE61}</h2>
          <span className="cp61-soon" data-cp="scout-soon">{SCOUT_SOON61}</span>
          <p data-cp="scout-line">{SCOUT_LINE61}</p>
        </div>
        <button type="button" className="cp61-lnk" data-cp="scout-ex" data-cx-key="scout-ex" aria-expanded={open} aria-controls={exId} onClick={() => setOpen((o) => !o)}>
          {open ? SCOUT_HIDE61 : SCOUT_SEE61}
        </button>
        <button type="button" className="cp61-b is-o" data-cp="scout-btn" aria-pressed={asked} onClick={onTell}>{asked ? SCOUT_TOLD61 : SCOUT_TELL61}</button>
      </div>
      {open ? (
        <div className="cp61-sx" id={exId} data-cp="scout-x">
          <ul className="cp61-sst" data-cp="scout-strip">
            {SCOUT_STRIP61.map((s) => <li key={s.t}>{s.icon}<span>{s.t}</span></li>)}
          </ul>
          {/* ⚠️ A PICTURE OF A FIND: one name, no Tab stops, no clicks */}
          <div className="cp61-stk" role="img" aria-label={SCOUT_EXAMPLE_NAME61} data-cp="scout-example">
            <div className="cp61-fd" aria-hidden="true">
              <div className="cp61-fd-h">
                <span className="ql6-li cp57-li"><Ic46 n="book" /></span>
                <div className="cp61-fd-t"><b data-cp="scout-example-title">{f.title}</b><em>{`${f.author} · ${f.year}`}</em></div>
                <span className="cp61-vf" data-cp="scout-verified">{I57.shield}Verified</span>
                <Ring57 n={f.shares.n} of={f.shares.of} size={64} probe="scout-ring" />
              </div>
              <div className="cp61-fd-k" data-cp="scout-details">
                {f.details.map(([k, v]) => (
                  <div key={k}><span className="cp57-fm is-y">{I57.check}</span><em>{k}</em><b>{v}</b></div>
                ))}
              </div>
              <div className="cp61-fd-w" data-cp="scout-why"><b>Why it matches</b><p>{f.why}</p></div>
              <div className="cp61-fd-a" data-cp="scout-acts">
                <span className="cp61-sb is-p">{I57.plus}Add to my list</span>
                <span className="cp61-sb is-o">Query now</span>
                <i data-cp="scout-example-only">{SCOUT_EXAMPLE_ONLY61}</i>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};
