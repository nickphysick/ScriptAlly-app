/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 (7 Dec; design-refs/submission-packages-v63 `desk()`'s tray) — THE LIST, on the left. Query
 * letters' tiles (`.ql6-tray` › `.ql6-vr`: the disc, the name in the typewriter face with the "In use" pill beside it,
 * one line under it), the selected tile navy; the round navy plus under them (`.ql6-plus`, "New package" on hover); and
 * "{n} retired package(s)" at the foot, drawn as Query letters draws retired letters (`.ql6-tret`, `.ql6-rt`).
 *
 * ⚠️ NO "BRING BACK". v62 has no control to bring a retired package back, so none is drawn (Step 0, item 6). A retired
 *    row opens the package read-only, as v62's retired list did.
 * ⚠️ NOTHING HERE WRITES. Selecting a tile only selects it.
 * ⚠️ THE DISC IS NAVY ON THE PACKAGE IN USE (the ref's `.li.on`); THE TILE IS NAVY WHEN SELECTED.
 */
import React from "react";
import { iconOf } from "../../../lib/packagesV26";
import { askedOfSent, retiredLink, tileLine } from "../../../lib/packagesV63";
import type { SubmissionPackage } from "../../../types";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import { Pic } from "../v26/icons";
import type { Pk62 } from "../v62/usePk62";

/** a package's icon in Query letters' disc (`.ql6-li`; `.on` = the package in use) */
export const PkgDisc: React.FC<{ p: SubmissionPackage; on?: boolean }> = ({ p, on }) => (
  <span className={`ql6-li${on ? " on" : ""}`} aria-hidden="true" data-pk63="disc" data-on={on ? "true" : undefined}><Pic ic={iconOf(p)} cls="k62-pic" /></span>
);

export const Pk63List: React.FC<{
  d: Pk62;
  live: SubmissionPackage[];
  retired: SubmissionPackage[];
  showRetired: boolean;
  openId: string | null;
  stamp: boolean;
  onShowRetired: (on: boolean) => void;
  onOpen: (p: SubmissionPackage) => void;
  onNew: () => void;
}> = ({ d, live, retired, showRetired, openId, stamp, onShowRetired, onOpen, onNew }) => {
  const nr = retired.length;
  return (
    <div className="ql6-tray pk63-tray" role="group" aria-label="Your packages" data-pk62="list">
      {live.map((p) => {
        const i = d.info(p);
        return (
          <button key={p.id} type="button" className="ql6-vr" data-pk62-row={p.id} data-pk63="tile" aria-pressed={p.id === openId} onClick={() => onOpen(p)}>
            <PkgDisc p={p} on={i.inUse} />
            <span className="ql6-vr-n"><span data-pk63="tile-name">{p.packageName}</span>{i.inUse ? <span className={stamp ? "pk63-stamp" : undefined}><UsePill /></span> : null}</span>
            <span className="ql6-vr-s" data-pk63="tile-line">{tileLine(p, i.counts.sent, i.counts.asked)}</span>
          </button>
        );
      })}
      <button type="button" className="ql6-plus" data-pk62="list-new" aria-label="New package" data-tip="New package" onClick={onNew}>{I6.plus}</button>
      {nr ? (
        <div className="ql6-tret" data-pk62="retired">
          <button type="button" className="ql6-lnk" data-pk62="retired-toggle" aria-expanded={showRetired} onClick={() => onShowRetired(!showRetired)}>{retiredLink(nr)}</button>
          {showRetired ? retired.map((p) => {
            const c = d.info(p).counts;
            return (
              <button key={p.id} type="button" className="ql6-rt pk63-rt" data-pk62-row={p.id} data-pk63="retired-row" aria-pressed={p.id === openId} onClick={() => onOpen(p)}>
                <span><b>{p.packageName}</b>{c.sent ? askedOfSent(c.asked, c.sent) : "Not sent"}</span>
              </button>
            );
          }) : null}
        </div>
      ) : null}
    </div>
  );
};
