/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Materials shelves v1 (11 Dec; design-refs/materials-four-tabs-v1, brief 2 Phase 5) — add or edit a supplementary
 * material. The New synopsis slide-in's frame (pk70: the hawk, the two-line title, Cancel and Save), with the
 * reference's four parts (`openSup`): What is it? (four kinds and "Something else"), Name it (filled from the kind until
 * the writer types one), Content (write or paste, with a word count; "Attach a file" is hidden — dev has no Storage
 * bucket, Nick's ruling of 4 Dec), Add it to a package (optional).
 *
 * WHAT SAVING WRITES. The manuscript's `extras` (the one list every package and the New package journey read), then
 * the unsent packages whose tick changed — the ids and the names mirror together, as Submission packages writes them
 * (lib/supplementary `supPackagePlan`). A package that has gone out is shown but cannot be ticked or unticked: its
 * contents are fixed (the rules freeze `extraIds` once sent). One toast, "{name} saved.", whose Undo puts every write
 * back as it was.
 */
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { useOverlay } from "../../shell/useOverlay";
import { useScriptAllyDb } from "../../../lib/db";
import { useToast } from "../../toast/ToastProvider";
import { HAWK_STANDING_FULL } from "../../../lib/packagesV43";
import { CANCEL, FAILED } from "../../../lib/packagesV70";
import { newExtraId } from "../../../lib/packagesV26";
import type { Manuscript, PackageExtra, SubmissionPackage } from "../../../types";
import {
  SOMETHING_ELSE, SUP_CONTENT, SUP_CURRENT, SUP_EDIT_T2, SUP_ERR_OTHER, SUP_ERR_TAKEN, SUP_ERR_TYPE, SUP_KINDS, SUP_NAME,
  SUP_NAME_HINT, SUP_NAME_PLACEHOLDER, SUP_NEW_T1, SUP_NEW_T2, SUP_OPTIONAL, SUP_OTHER_PLACEHOLDER, SUP_PKGS, SUP_PKG_LINE, SUP_SENT_LINE,
  SUP_TEXT_MAX, SUP_TEXT_PLACEHOLDER, SUP_WHAT, isSentPkg, supCurrentNote, supDraftOf, supEditT1, supError, supExtraFrom, supNameTaken,
  supOffered, supPackagePlan, supSaved, supWords, type SupDraft,
} from "../../../lib/supplementary";
import { MI } from "./Shelf";

export type SupView = { m: "new" } | { m: "edit"; id: string };
const SAVE = "Save";
const TYPES: readonly string[] = [...SUP_KINDS, SOMETHING_ELSE];
const wordsLine = (n: number): string => `${n.toLocaleString("en-GB")} ${n === 1 ? "word" : "words"}`;

export const SupDrawer: React.FC<{
  view: SupView | null;
  ms: Manuscript;
  extras: readonly PackageExtra[];
  pkgs: readonly SubmissionPackage[];
  onClose: () => void;
  onSaved: (id: string) => void;
}> = ({ view, ...rest }) => (view ? <Body key={view.m === "edit" ? view.id : "new"} view={view} {...rest} /> : null);

const Body: React.FC<{
  view: SupView;
  ms: Manuscript;
  extras: readonly PackageExtra[];
  pkgs: readonly SubmissionPackage[];
  onClose: () => void;
  onSaved: (id: string) => void;
}> = ({ view, ms, extras, pkgs, onClose, onSaved }) => {
  const db = useScriptAllyDb();
  const { showToast } = useToast();
  const editing = view.m === "edit" ? extras.find((x) => x.id === view.id) ?? null : null;
  const [d, setD] = useState<SupDraft>(() => supDraftOf(editing));
  /* the name follows the kind until the writer types one (the reference's `named`) */
  const [named, setNamed] = useState(!!editing);
  const offered = supOffered(pkgs);
  const [ticked, setTicked] = useState<Set<string>>(() => new Set(editing ? offered.filter((p) => (p.extraIds ?? []).includes(editing.id)).map((p) => p.id) : []));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const { trapTab, scrimClick } = useOverlay(rootRef, { scrimClasses: ["pk70-scrim"], onScrimClick: onClose });
  useEscapeLayer(true, onClose, ESC_LEVEL.pageModal);
  const focus = (sel: string) => requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>(sel)?.focus());
  useEffect(() => { focus('[data-msh="sup-type"]'); }, []);

  const current = ms.activePackageId ? offered.find((p) => p.id === ms.activePackageId && !isSentPkg(p)) ?? null : null;
  const pickType = (t: string) => {
    setErr("");
    setD((x) => ({ ...x, type: t, name: named ? x.name : t === SOMETHING_ELSE ? "" : t }));
    focus(t === SOMETHING_ELSE ? '[data-msh="sup-other"]' : `[data-msh="sup-type"][data-c="${t}"]`);
  };
  const tick = (p: SubmissionPackage) => {
    if (isSentPkg(p)) return;
    setTicked((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; });
  };

  const save = async () => {
    if (busy) return;
    const id = editing?.id ?? null;
    const e = supError(d) ?? (supNameTaken(d.name, id, extras) ? SUP_ERR_TAKEN : null);
    if (e) {
      setErr(e);
      focus(e === SUP_ERR_TYPE ? '[data-msh="sup-type"]' : e === SUP_ERR_OTHER ? '[data-msh="sup-other"]' : '[data-msh="sup-name"]');
      return;
    }
    setBusy(true); setErr("");
    const xid = id ?? newExtraId();
    const x = supExtraFrom(d, xid, new Date().toISOString(), editing);
    const before = [...extras];
    const list = editing ? extras.map((e2) => (e2.id === xid ? x : e2)) : [...extras, x];
    const plan = supPackagePlan(xid, ticked, pkgs, list, !!editing && editing.name.trim() !== x.name);
    try { await db.updateManuscript(ms.id, { extras: list }); } catch { setBusy(false); setErr(FAILED); return; }
    const done: typeof plan = [];
    let failed = false;
    for (const u of plan) {
      const why = await db.updatePackage(u.id, u.next);
      if (why) { failed = true; break; }
      done.push(u);
    }
    const undo = async () => {
      for (const u of done) await db.updatePackage(u.id, u.prev);
      await db.updateManuscript(ms.id, { extras: before });
    };
    if (failed) {
      /* nothing half-saved: put back what landed */
      await undo();
      setBusy(false); setErr(FAILED);
      return;
    }
    showToast({ message: supSaved(x.name), undo });
    onSaved(xid);
    onClose();
  };

  const words = supWords(d.text);
  return createPortal(
    <div className="pk70-scrim pk70-layer" ref={rootRef} tabIndex={-1} onClick={scrimClick} onKeyDown={trapTab} data-msh="sup-layer">
      <aside className="pk70 syn1-dr msh-sup-dr" role="dialog" aria-modal="true" aria-labelledby="msh-sup-t" data-msh="sup-drawer" data-m={view.m}>
        <div className="pk70-h one">
          <img src={HAWK_STANDING_FULL} alt="" />
          <div className="pk70-t"><h2 id="msh-sup-t">{editing ? supEditT1(editing.name) : SUP_NEW_T1}<span>{editing ? SUP_EDIT_T2 : SUP_NEW_T2}</span></h2></div>
          <button type="button" className="pk70-x" aria-label="Close" data-msh="sup-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="pk70-b">
          <div className="pk70-fld">
            <span className="pk70-lab" id="msh-sup-what">{SUP_WHAT}</span>
            <div className="msh-pills" role="group" aria-labelledby="msh-sup-what">
              {TYPES.map((t) => (
                <button key={t} type="button" className="msh-pill" aria-pressed={d.type === t} data-msh="sup-type" data-c={t} onClick={() => pickType(t)}>{t}</button>
              ))}
            </div>
            {d.type === SOMETHING_ELSE ? (
              <input className="pk70-in msh-sup-o" type="text" autoComplete="off" aria-label={SUP_WHAT} placeholder={SUP_OTHER_PLACEHOLDER} maxLength={60}
                value={d.other} data-msh="sup-other" onChange={(e) => { setErr(""); setD((x) => ({ ...x, other: e.target.value })); }} />
            ) : null}
          </div>
          <div className="pk70-fld">
            <label htmlFor="msh-sup-n">{SUP_NAME}</label>
            <input id="msh-sup-n" className="pk70-in" type="text" autoComplete="off" placeholder={SUP_NAME_PLACEHOLDER} value={d.name} data-msh="sup-name"
              onChange={(e) => { setErr(""); setNamed(true); setD((x) => ({ ...x, name: e.target.value })); }}
              onKeyDown={(e) => { if (e.key === "Enter") void save(); }} />
            <p className="pk70-hint">{SUP_NAME_HINT}</p>
          </div>
          <div className="pk70-fld">
            <label htmlFor="msh-sup-tx">{SUP_CONTENT}</label>
            <textarea id="msh-sup-tx" className="syn1-ta" placeholder={SUP_TEXT_PLACEHOLDER} maxLength={SUP_TEXT_MAX} value={d.text} data-msh="sup-text"
              onChange={(e) => setD((x) => ({ ...x, text: e.target.value }))} />
            <p className="syn1-wc" aria-live="polite" data-msh="sup-words">{wordsLine(words)}</p>
          </div>
          {offered.length ? (
            <div className="pk70-fld">
              <span className="pk70-lab" id="msh-sup-pk">{SUP_PKGS} <em>{SUP_OPTIONAL}</em></span>
              <div className="pk70-list" role="group" aria-labelledby="msh-sup-pk">
                {offered.map((p) => {
                  const sent = isSentPkg(p), on = ticked.has(p.id);
                  return (
                    <button key={p.id} type="button" className="pk70-row" role="checkbox" aria-checked={on} aria-disabled={sent || undefined} disabled={sent}
                      data-msh="sup-pkg" data-id={p.id} data-sent={sent ? "1" : undefined} onClick={() => tick(p)}>
                      <span className="pk70-ti">{MI.pkg}</span>
                      <span className="pk70-rt">
                        <b>{p.packageName}{current?.id === p.id ? <i>{SUP_CURRENT}</i> : null}</b>
                        <em>{sent ? SUP_SENT_LINE : SUP_PKG_LINE}</em>
                      </span>
                      <span className="pk70-ck">{on ? MI.check : null}</span>
                    </button>
                  );
                })}
              </div>
              {current && ticked.has(current.id) ? (
                <div className="pk70-note msh-sup-note" data-msh="sup-current">
                  <span aria-hidden="true">{MI.pkg}</span>
                  <p><b>{supCurrentNote(current.packageName)[0]}</b>{supCurrentNote(current.packageName)[1]}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="pk70-f">
          <span className="pk70-err" role="alert" data-msh="sup-alert">{err}</span>
          <span className="pk70-sp" />
          <button type="button" className="pk70-lnk" data-msh="sup-cancel" onClick={onClose}>{CANCEL}</button>
          <button type="button" className="pk70-go" disabled={busy} data-msh="sup-save" onClick={() => void save()}>{SAVE}</button>
        </div>
      </aside>
    </div>,
    document.body,
  );
};

