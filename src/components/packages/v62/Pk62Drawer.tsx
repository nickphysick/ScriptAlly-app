/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v62 §5.9 — New package and Edit package, in the app's slide-out drawer. The fields are the ones
 * the page has always had: the name, "Who is it for?" (the package's note) and its icon.
 *   New    (v70: Pk70Journey — see below)
 *   Edit   "Rename it, or change its icon or its note."             · Save
 * Edit also offers, at its foot:
 *   - never sent:                    "Delete this package"
 *   - sent:                          "You can't delete this package because agents have received it."
 *   - sent, not retired, not in use: "Retire this package" (Retire had no place in the ref; it is the page's only way)
 * The drawer traps focus, closes on Escape, the scrim or ✕, and gives focus back to the button that opened it.
 * v70 (9 Dec): "new" is the New package journey (packages/v70/Pk70Journey; v68.1's one-drawer Pk681New is deleted).
 * Edit keeps its fields, words and buttons, drawn in the journey's frame (navy header with the page's hawk, the
 * two-line title — "Edit package." and its line — no steps). Body below is Edit only.
 */
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PACKAGE_ICONS, type PackageIcon, type SubmissionPackage } from "../../../types";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { iconOf } from "../../../lib/packagesV26";
import { useOverlay } from "../../shell/useOverlay";
import { PicBare } from "../v26/icons";
import type { PkInfo } from "./usePk62";
import { Pk70Journey } from "../v70/Pk70Journey";
import { HAWK_STANDING_FULL } from "../../../lib/packagesV43";
import { Ic } from "../v70/pk70Icons";

export type DrawerView = { m: "new" } | { m: "edit"; id: string };

const Body: React.FC<{
  p: SubmissionPackage;
  i: PkInfo;
  onClose: () => void;
  onSave: (p: SubmissionPackage, d: { name: string; note: string; icon: PackageIcon }) => Promise<boolean>;
  onDelete: (p: SubmissionPackage) => Promise<boolean>;
  onRetire: (p: SubmissionPackage) => Promise<boolean>;
}> = ({ p, i, onClose, onSave, onDelete, onRetire }) => {
  const [name, setName] = useState(p.packageName);
  const [note, setNote] = useState(p.note ?? "");
  const [ic, setIc] = useState<PackageIcon>(iconOf(p));
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const { trapTab, scrimClick } = useOverlay(rootRef, { scrimClasses: ["pk70-scrim"], onScrimClick: onClose });
  useEscapeLayer(true, onClose, ESC_LEVEL.pageModal);
  useEffect(() => { nameRef.current?.focus(); }, []);

  const ok = async () => {
    if (busy) return;
    if (!name.trim()) { setErr(true); nameRef.current?.focus(); return; }
    setBusy(true);
    const done = await onSave(p, { name, note, icon: ic });
    setBusy(false);
    if (done) onClose();
  };
  const onEnter = (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); void ok(); } };
  const onIconKey = (e: React.KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const n = PACKAGE_ICONS.indexOf(ic);
    const next = PACKAGE_ICONS[(n + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + PACKAGE_ICONS.length) % PACKAGE_ICONS.length];
    setIc(next);
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(`[data-pk62-icon="${next}"]`)?.focus());
  };
  const canRetire = i.sent && !i.retired && !i.inUse;

  return (
    <div className="pk70-scrim pk70-layer" ref={rootRef} tabIndex={-1} onClick={scrimClick} onKeyDown={trapTab} data-pk62="drawer-layer">
      <aside className="pk70" role="dialog" aria-modal="true" aria-labelledby="k62-hdrT" aria-describedby="k62-hdrS" data-pk62="drawer" data-pk70="edit">
        <div className="pk70-h one">
          <img src={HAWK_STANDING_FULL} alt="" data-pk70="hawk" />
          <div className="pk70-t"><h2><span id="k62-hdrT" className="pk70-t1">Edit package</span><span id="k62-hdrS">Rename it, or change its icon or its note.</span></h2></div>
          <button type="button" className="pk70-x" aria-label="Close" onClick={onClose}><Ic k="x" /></button>
        </div>
        <div className="pk70-b">
          <div className="pk70-fld"><label htmlFor="pk70-e-name">Name</label>
            <input id="pk70-e-name" ref={nameRef} value={name} className="pk70-fi" aria-invalid={err || undefined} placeholder="e.g. Agents who want a synopsis" autoComplete="off"
              data-pk62="d-name" onChange={(e) => { setName(e.target.value); setErr(false); }} onKeyDown={onEnter} />
            {err ? <small className="pk70-err" role="alert">Give it a name.</small> : null}
          </div>
          <div className="pk70-fld"><label htmlFor="pk70-e-note">Who is it for?</label>
            <input id="pk70-e-note" className="pk70-fi" value={note} placeholder="A note to yourself" autoComplete="off" data-pk62="d-note" onChange={(e) => setNote(e.target.value)} onKeyDown={onEnter} />
            <small>Just for you. Agents don’t see this.</small>
          </div>
          <div className="pk70-fld"><span className="pk70-lab" id="k62-icL">Icon</span>
            <div className="pk70-icons" role="radiogroup" aria-labelledby="k62-icL" onKeyDown={onIconKey}>
              {PACKAGE_ICONS.map((k) => (
                <button type="button" key={k} role="radio" aria-checked={ic === k} aria-label={k} tabIndex={ic === k ? 0 : -1} data-pk62-icon={k} onClick={() => setIc(k)}><PicBare ic={k} /></button>
              ))}
            </div>
          </div>
          {i.sent ? <p data-pk62="cant-delete">You can’t delete this package because agents have received it.</p>
            : <p><button type="button" className="pk70-lnk" data-pk62="delete" onClick={async () => { if (await onDelete(p)) onClose(); }}>Delete this package</button></p>}
          {canRetire ? <p><button type="button" className="pk70-lnk" data-pk62="retire" onClick={async () => { if (await onRetire(p)) onClose(); }}>Retire this package</button></p> : null}
        </div>
        <div className="pk70-f">
          <button type="button" className="pk70-lnk" onClick={onClose}>Cancel</button>
          <span className="pk70-sp" />
          <button type="button" className="pk70-go" disabled={busy} data-pk62="d-ok" onClick={() => void ok()}>Save</button>
        </div>
      </aside>
    </div>
  );
};

export const Pk62Drawer: React.FC<{
  view: DrawerView | null;
  pkgOf: (id: string) => SubmissionPackage | null;
  infoOf: (p: SubmissionPackage) => PkInfo;
  onClose: () => void;
  /** v70: what the New package journey offers and how it saves (everything but onClose) */
  newProps: Omit<React.ComponentProps<typeof Pk70Journey>, "onClose">;
  onSave: (p: SubmissionPackage, d: { name: string; note: string; icon: PackageIcon }) => Promise<boolean>;
  onDelete: (p: SubmissionPackage) => Promise<boolean>;
  onRetire: (p: SubmissionPackage) => Promise<boolean>;
}> = ({ view, pkgOf, infoOf, onClose, newProps, ...rest }) => {
  if (!view) return null;
  if (view.m === "new") return <Pk70Journey key="new" {...newProps} onClose={onClose} />;
  const p = pkgOf(view.id);
  if (!p) return null;
  return createPortal(<Body key={view.id} p={p} i={infoOf(p)} onClose={onClose} {...rest} />, document.body);
};
