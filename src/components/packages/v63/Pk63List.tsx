/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 (7 Dec; design-refs/submission-packages-v63 `desk()`'s tray) — THE LIST, on the left. Query
 * letters' tiles (`.ql6-tray` › `.ql6-vr`: the disc, the name in the typewriter face with the "In use" pill beside it,
 * one line under it), the selected tile navy; the round navy plus under them (`.ql6-plus`, "New package" on hover).
 *
 * v64: the list shows whichever of Live / Retired the toolbar has chosen (Pk64Toolbar), in its order; v63's
 * "{n} retired package(s)" link at the foot is gone. A retired package is drawn in the same tile and opens read-only;
 * "Bring back" is in the open package's band.
 * ⚠️ NOTHING HERE WRITES. Selecting a tile only selects it.
 * ⚠️ THE DISC IS NAVY ON THE PACKAGE IN USE (the ref's `.li.on`); THE TILE IS NAVY WHEN SELECTED.
 */
import React from "react";
import { iconOf } from "../../../lib/packagesV26";
import { tileLine } from "../../../lib/packagesV63";
import { NO_RETIRED, type ListView } from "../../../lib/packagesV64";
import type { SubmissionPackage } from "../../../types";
import { I6 } from "../../letters/v6/LettersV6";
import { InUseTab } from "../../materials/InUseTab";
import { Pic } from "../v26/icons";
import type { Pk62 } from "../v62/usePk62";

/** a package's icon in Query letters' disc (`.ql6-li`; `.on` = the package in use) */
export const PkgDisc: React.FC<{ p: SubmissionPackage; on?: boolean }> = ({ p, on }) => (
  <span className={`ql6-li${on ? " on" : ""}`} aria-hidden="true" data-pk63="disc" data-on={on ? "true" : undefined}><Pic ic={iconOf(p)} cls="k62-pic" /></span>
);

export const Pk63List: React.FC<{
  d: Pk62;
  /** v64: the packages the toolbar shows (Live or Retired), already in the toolbar's order */
  pkgs: SubmissionPackage[];
  view: ListView;
  openId: string | null;
  stamp: boolean;
  onOpen: (p: SubmissionPackage) => void;
  onNew: () => void;
}> = ({ d, pkgs, view, openId, stamp, onOpen, onNew }) => (
  <div className="ql6-tray pk63-tray" role="group" aria-label={view === "ret" ? "Retired packages" : "Your packages"} data-pk62="list" data-pk64-view={view}>
    {view === "ret" && !pkgs.length ? <p className="pk64-none" data-pk64="no-retired">{NO_RETIRED}</p> : null}
    {pkgs.map((p) => {
      const i = d.info(p);
      return (
        <button key={p.id} type="button" className="ql6-vr" data-pk62-row={p.id} data-pk63="tile" data-retired={i.retired ? "true" : undefined}
          aria-pressed={p.id === openId} onClick={() => onOpen(p)}>
          <PkgDisc p={p} on={i.inUse} />
          <span className="ql6-vr-n"><span data-pk63="tile-name">{p.packageName}</span></span>
          <span className="ql6-vr-s" data-pk63="tile-line">{tileLine(p, i.counts.sent, i.counts.asked)}</span>
          {/* v64: In use is a tab on the tile's corner, so the name keeps the tile's full width */}
          {i.inUse ? <InUseTab cls={stamp ? "pk63-stamp" : undefined} /> : null}
        </button>
      );
    })}
    <button type="button" className="ql6-plus" data-pk62="list-new" aria-label="New package" data-tip="New package" onClick={onNew}>{I6.plus}</button>
  </div>
);
