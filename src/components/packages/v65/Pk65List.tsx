/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 (7 Dec; design-refs/submission-packages-v65 `tray()`, "v76 ghost tiles", "v77 subtler than
 * navy", "v78 where In use sits", "v79 sticky list") — THE LIST, on the left. Replaces v63's Pk63List.
 *
 * A tile: the package's disc, its name, one line beneath; "In use" is a pill beside that line. The selected tile is
 * light with a navy outline and a pointer towards the open package — never navy. Under a live list, ghost tiles fill
 * it to three slots: the first is a working "New package" button, the rest are inert outlines, hidden from assistive tech.
 * The list stays in view while the open package scrolls (pk65.css: sticky, and it scrolls itself when taller than the
 * window).
 *
 * ⚠️ NOTHING HERE WRITES. Selecting a tile only selects it.
 * ⚠️ THE ORDER IS THE PAGE'S (v64's "In use first"; there is no order menu any more).
 */
import React from "react";
import { iconOf } from "../../../lib/packagesV26";
import { tileLine } from "../../../lib/packagesV63";
import { NO_RETIRED, type ListView } from "../../../lib/packagesV64";
import { GHOST_NEW, GHOST_NEW_LINE, ghostCount } from "../../../lib/packagesV65";
import type { SubmissionPackage } from "../../../types";
import { I6 } from "../../letters/v6/LettersV6";
import { Pic } from "../v26/icons";
import type { Pk62 } from "../v62/usePk62";

/** a package's icon in Query letters' disc (`.ql6-li`; `.on` = the package in use) — moved here from v63's list */
export const PkgDisc: React.FC<{ p: SubmissionPackage; on?: boolean }> = ({ p, on }) => (
  <span className={`ql6-li${on ? " on" : ""}`} aria-hidden="true" data-pk63="disc" data-on={on ? "true" : undefined}><Pic ic={iconOf(p)} cls="k62-pic" /></span>
);

/** the "In use" pill beside a tile's line */
export const InUseMark: React.FC<{ stamp?: boolean }> = ({ stamp }) => (
  <em className={`pk65-upl${stamp ? " pk63-stamp" : ""}`} data-pk65="tile-in-use">{I6.check}In use</em>
);

export const Pk65List: React.FC<{
  d: Pk62;
  /** the packages the page shows (live or retired), already in order */
  pkgs: SubmissionPackage[];
  view: ListView;
  openId: string | null;
  stamp: boolean;
  onOpen: (p: SubmissionPackage) => void;
  onNew: () => void;
}> = ({ d, pkgs, view, openId, stamp, onOpen, onNew }) => {
  const ghosts = view === "live" ? ghostCount(pkgs.length) : { button: false, inert: 0 };
  return (
    <div className="pk65-tray" role="group" aria-label={view === "ret" ? "Retired packages" : "Your packages"} data-pk62="list" data-pk64-view={view}>
      {view === "ret" && !pkgs.length ? <p className="pk64-none" data-pk64="no-retired">{NO_RETIRED}</p> : null}
      {pkgs.map((p) => {
        const i = d.info(p);
        return (
          <button key={p.id} type="button" className="pk65-vr" data-pk62-row={p.id} data-pk63="tile" data-retired={i.retired ? "true" : undefined}
            data-in-use={i.inUse ? "true" : undefined} aria-pressed={p.id === openId} onClick={() => onOpen(p)}>
            <PkgDisc p={p} on={i.inUse} />
            <span className="pk65-vr-n"><span data-pk63="tile-name">{p.packageName}</span></span>
            <span className="pk65-vr-s" data-pk65="tile-row">
              <span data-pk63="tile-line">{tileLine(p, i.counts.sent, i.counts.asked)}</span>
              {i.inUse ? <InUseMark stamp={stamp} /> : null}
            </span>
          </button>
        );
      })}
      {ghosts.button ? (
        <button type="button" className="pk65-gh" data-pk62="list-new" data-pk65="ghost-new" onClick={onNew}>
          <span className="pk65-gh-d" aria-hidden="true">{I6.plus}</span>
          <span className="pk65-gh-t"><b>{GHOST_NEW}</b><em>{GHOST_NEW_LINE}</em></span>
        </button>
      ) : null}
      {Array.from({ length: ghosts.inert }, (_, n) => (
        <div key={n} className="pk65-gh is-inert" aria-hidden="true" data-pk65="ghost">
          <span className="pk65-gh-d" />
          <span className="pk65-gh-t"><i /><i /></span>
        </div>
      ))}
    </div>
  );
};
