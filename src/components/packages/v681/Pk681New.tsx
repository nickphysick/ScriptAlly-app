/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v68.1 (8 Dec) — NEW PACKAGE ASKS FOR EVERYTHING IN ONE DRAWER. Pk62Drawer's "new" mode renders
 * this body inside the same shell (scrim, focus trap, Escape, ✕, the k62 head and foot); Edit is unchanged.
 *   the name (focused on open) · the version the sample is from (pills, one, the Versions page's number order) · the query letter (pills; pressing the
 *   chosen one again clears it) · what goes only if an agent asks (the synopsis — the store holds one — and any number
 *   of the manuscript's extras) · "Use this package for new queries" (off by default) · Cancel · Save package.
 * The stops are lib/packagesV681 `stopOf`, shown by the foot (role="alert"); the write is one `db.addPackage`
 * (usePk62Actions `createWith`). On a failed write the drawer stays filled and says so.
 * With no versions or no letters, today's link ("+ Save a new version" / "+ Write or paste a new query letter") stands
 * in place of the pills.
 */
import React, { useEffect, useRef, useState } from "react";
import type { PackageExtra } from "../../../types";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { useOverlay } from "../../shell/useOverlay";
import type { Piece } from "../v62/usePk62";
import type { StepKey } from "../v62/Pk62Pieces";
import {
  ASKS_Q, CANCEL, FAILED, LETTER_Q, NAME_PLACEHOLDER, NAME_Q, NEW_LINE, NEW_TITLE, SAVE, STOP_WORDS, USE_SWITCH, USE_SWITCH_LINE, VERSION_Q,
  stopOf, type NewDraft, type Stop,
} from "../../../lib/packagesV681";

const TICK = <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const EMPTY_LINK: Record<"ver" | "let", string> = { ver: "+ Save a new version", let: "+ Write or paste a new query letter" };

const Pill: React.FC<{ on: boolean; k: string; id: string; onClick: () => void; children: React.ReactNode }> = ({ on, k, id, onClick, children }) => (
  <button type="button" className="pk681-pill" aria-pressed={on} data-pk681-pill={k} data-id={id} onClick={onClick}>{on ? TICK : null}<span>{children}</span></button>
);

export const Pk681New: React.FC<{
  versions: Piece[]; letters: Piece[]; synopses: Piece[]; extras: PackageExtra[];
  preVersion: string | null;
  onClose: () => void;
  onSave: (d: NewDraft) => Promise<boolean>;
  onNewPiece: (k: StepKey) => void;
}> = ({ versions, letters, synopses, extras, preVersion, onClose, onSave, onNewPiece }) => {
  const [name, setName] = useState("");
  const [versionId, setVersionId] = useState<string | null>(preVersion && versions.some((v) => v.id === preVersion) ? preVersion : null);
  const [letterId, setLetterId] = useState<string | null>(null);
  const [synopsisId, setSynopsisId] = useState<string | null>(null);
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [use, setUse] = useState(false);
  const [stop, setStop] = useState<Stop | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const { trapTab, scrimClick } = useOverlay(rootRef, { scrimClasses: ["k62-dim"], onScrimClick: onClose });
  useEscapeLayer(true, onClose, ESC_LEVEL.pageModal);
  useEffect(() => { nameRef.current?.focus(); }, []);
  /* `?new=1&version=` preselects that version — once the versions have loaded (the drawer can open before the
     manuscript's versions arrive), and never over a version the writer has already picked */
  const preApplied = useRef(false);
  useEffect(() => {
    if (preApplied.current || !preVersion || !versions.some((v) => v.id === preVersion)) return;
    preApplied.current = true;
    setVersionId((x) => x ?? preVersion);
  }, [preVersion, versions]);
  /* a stop clears as soon as what it asked for is there */
  useEffect(() => { if (stop && stopOf({ name, versionId, letterId, use }, versions.length > 0) !== stop) setStop(null); }, [name, versionId, letterId, use, stop, versions.length]);

  const save = async () => {
    if (busy) return;
    const s = stopOf({ name, versionId, letterId, use }, versions.length > 0);
    setStop(s); setFailed(false);
    if (s === "name") { nameRef.current?.focus(); return; }
    if (s) return;
    setBusy(true);
    const ok = await onSave({ name, versionId, letterId, synopsisId, extraIds, use });
    setBusy(false);
    if (ok) onClose(); else setFailed(true);
  };
  const toggleExtra = (id: string) => setExtraIds((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  const alert = stop ? STOP_WORDS[stop] : failed ? FAILED : null;

  return (
    <div className="k62-dim k62-layer" ref={rootRef} tabIndex={-1} onClick={scrimClick} onKeyDown={trapTab} data-pk62="drawer-layer">
      <aside className="k62-hdr pk681" role="dialog" aria-modal="true" aria-labelledby="k62-hdrT" aria-describedby="k62-hdrS" data-pk62="drawer" data-pk681="new">
        <div className="k62-hdr-head">
          <h3 id="k62-hdrT">{NEW_TITLE}</h3>
          <small id="k62-hdrS">{NEW_LINE}</small>
          <button type="button" className="k62-hdr-x" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="k62-hdr-body">
          <label className="k62-fld pk681-q"><span>{NAME_Q}</span>
            <input ref={nameRef} value={name} className={stop === "name" ? "k62-err" : undefined} aria-invalid={stop === "name" || undefined}
              placeholder={NAME_PLACEHOLDER} autoComplete="off" data-pk62="d-name" data-pk681="name"
              onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
          </label>
          <div className="k62-fld pk681-q" role="group" aria-labelledby="pk681-vq" data-pk681="versions">
            <span id="pk681-vq">{VERSION_Q}</span>
            {versions.length ? (
              <div className="pk681-pills">{versions.map((v) => <Pill key={v.id} k="ver" id={v.id} on={versionId === v.id} onClick={() => setVersionId(v.id)}>{v.name}</Pill>)}</div>
            ) : <button type="button" className="k62-go k62-go-q" data-pk681="no-versions" onClick={() => onNewPiece("ver")}>{EMPTY_LINK.ver}</button>}
          </div>
          <div className="k62-fld pk681-q" role="group" aria-labelledby="pk681-lq" data-pk681="letters">
            <span id="pk681-lq">{LETTER_Q}</span>
            {letters.length ? (
              <div className="pk681-pills">{letters.map((l) => <Pill key={l.id} k="let" id={l.id} on={letterId === l.id} onClick={() => setLetterId((x) => (x === l.id ? null : l.id))}>{l.name}</Pill>)}</div>
            ) : <button type="button" className="k62-go k62-go-q" data-pk681="no-letters" onClick={() => onNewPiece("let")}>{EMPTY_LINK.let}</button>}
          </div>
          {synopses.length || extras.length ? (
            <div className="k62-fld pk681-q" role="group" aria-labelledby="pk681-aq" data-pk681="asks">
              <span id="pk681-aq">{ASKS_Q}</span>
              <div className="pk681-pills">
                {synopses.map((s) => <Pill key={s.id} k="syn" id={s.id} on={synopsisId === s.id} onClick={() => setSynopsisId((x) => (x === s.id ? null : s.id))}>{s.name}</Pill>)}
                {extras.map((e) => <Pill key={e.id} k="ext" id={e.id} on={extraIds.includes(e.id)} onClick={() => toggleExtra(e.id)}>{e.name}</Pill>)}
              </div>
            </div>
          ) : null}
          <div className="pk681-sw">
            <button type="button" role="switch" aria-checked={use} aria-labelledby="pk681-swl" aria-describedby="pk681-sws" data-pk681="use" onClick={() => setUse((x) => !x)}><i aria-hidden="true" /></button>
            <span><b id="pk681-swl">{USE_SWITCH}</b><small id="pk681-sws">{USE_SWITCH_LINE}</small></span>
          </div>
        </div>
        <div className="k62-hdr-foot pk681-foot">
          {alert ? <p className="pk681-alert" role="alert" data-pk681="alert" data-stop={stop ?? "failed"}>{alert}</p> : null}
          <button type="button" className="k62-go pk681-cancel" data-pk681="cancel" onClick={onClose}>{CANCEL}</button>
          <button type="button" className="k62-btn k62-pri" disabled={busy} data-pk62="d-ok" data-pk681="save" onClick={() => void save()}>{SAVE}</button>
        </div>
      </aside>
    </div>
  );
};
