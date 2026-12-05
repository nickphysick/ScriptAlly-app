/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v2 — the explainer ("How it works") and the modal shell that hosts it.
 * Versions v6 DELETED the version drawer (P8), its funnel, the drawer shell and the archive / delete confirm (S04, S05).
 * Versions v7 (2 Dec) DELETED the new / edit form (`VersionForm`), "Which version went?" (`Picker`'s assign mode), the
 * lineage diagram (`Lineage`, `outcomeLine`) and v6's map dialog: the journeys are v7/V7Journeys, on the Query letters
 * v5 panel, and the tree is on the page. Ruling 4 (3 Dec) brought `Picker`'s change mode and `PickRow` back; Versions v8
 * deleted them again (5 Dec): the column's swap button opens the page's popover instead.
 *
 * ⚠️ THEY PORTAL TO <body>, INSIDE A `.vv2` LAYER, because the page's stylesheet is scoped to `.vv2` and the ref's
 *    drawer and modals are children of its <body>. The layer carries the page's state attributes too.
 * ⚠️ NOTHING HERE WRITES. Every save is the page's, through lib/bookVersions and db.writeVersionChange, so its Undo is
 *    one snapshot.
 */
import React, { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useEscapeLayer, ESC_LEVEL } from "../../lib/escapeStack";
import { XMark } from "./v2Bits";

const EXPLAINER = "/images/versions/explainer-hawk.webp";

/* ══ the layer and the two shells ══════════════════════════════════════════════════════════════════════════ */

export const Layer: React.FC<{ attrs: Record<string, string>; children: React.ReactNode }> = ({ attrs, children }) =>
  /* no document while server-rendering (the render smoke): nothing over the page is open then anyway */
  typeof document === "undefined" ? null : createPortal(<div className="vv2" data-vv2="layer" {...attrs}>{children}</div>, document.body);

/** Focus the first `[data-first]` (else the close button) once open; give focus back to the opener on close. */
function useFocusLoop(open: boolean, root: React.RefObject<HTMLElement | null>, key: unknown) {
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => {
      const f = root.current?.querySelector<HTMLElement>("[data-first]") ?? root.current?.querySelector<HTMLElement>(".cx-x");
      f?.focus();
    }, 60);
    return () => { window.clearTimeout(t); const o = opener.current; if (o && document.contains(o)) requestAnimationFrame(() => o.focus()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key]);
}

export const ModalShell: React.FC<{ open: boolean; kind: "m" | "p"; onClose: () => void; children: React.ReactNode; vv?: string; k?: unknown }> = ({ open, kind, onClose, children, vv, k }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEscapeLayer(open, onClose, ESC_LEVEL.pageModal);
  useFocusLoop(open, ref, k);
  return (
    <div className={`cx-mdim${open ? " on" : ""}`} id={kind === "m" ? "cxMdim" : "cxPdim"} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={kind === "m" ? "cx-modal sm" : "cx-pk"} id={kind === "m" ? "cxModal" : "cxPk"} role="dialog" aria-modal="true"
        aria-labelledby={kind === "p" ? "cxPkT" : undefined} data-vv2={vv}>
        {open ? children : null}
      </div>
    </div>
  );
};

/* ══ the explainer (the ref's `how`) ═══════════════════════════════════════════════════════════════════════ */

export const Explainer: React.FC<{ onClose: () => void; onNew: () => void }> = ({ onClose, onNew }) => (
  <>
    <button type="button" className="cx-x lt" aria-label="Close" onClick={onClose}><XMark /></button>
    <div className="cx-explain">
      <div className="cx-xart"><img alt="" src={EXPLAINER} /></div>
      <div>
        <h4>How version tracking works</h4>
        <p>Prologue first? Fast-paced opening? A version is the same story told a different way. Save one each time the opening changes, and QueryHawk tracks which one goes out with each query.</p>
        <ul>
          <li><i>1</i><span><b>Save a version</b> when you cut a prologue, reorder chapters or rewrite pages.</span></li>
          <li><i>2</i><span><b>Put it in a package</b> on Submission packages. New queries send what that package holds.</span></li>
          <li><i>3</i><span><b>See what’s landing.</b> Each version shows how often agents asked to read more.</span></li>
        </ul>
      </div>
      <div className="cx-xf">Once a version has gone out, its record is fixed. You can still rename it.<button type="button" className="cx-lnk" onClick={onNew}>Save a version</button></div>
    </div>
  </>
);
