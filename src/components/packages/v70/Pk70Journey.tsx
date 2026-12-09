/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v70 (9 Dec; ref design-refs/packages-synopses-v69/, `openJ` / `drawJ`, the `.nj` rules) — THE NEW
 * PACKAGE JOURNEY. Replaces v68.1's one-drawer New (packages/v681, deleted). A slide-in in the look of Log a query:
 * navy header with the page's hawk, the two-line Special Elite title, six numbered steps, one question per step, a
 * footer. Every word is lib/packagesV70's.
 *   1 Name · 2 Letter · 3 Sample · 4 Synopsis · 5 Supplementary · 6 Save
 * A finished step shows a tick and can be pressed to go back; steps not reached yet are disabled.
 * Footer: "Cancel" on step one, "Back" after; "Continue" filled navy on the right ("Skip for now" on Letter while none
 * is picked; nothing on Synopsis until a row is picked); "Save package" on the last step.
 * Escape, ✕ and the scrim close it; focus returns to the opener (useOverlay).
 *
 * Rulings of 9 Dec: every extra is its own row and arrives ticked; any can be unticked (no kinds). The synopsis never
 * appears in step 5. "Add a new version" opens the existing Versions form (the parent hides this journey meanwhile and
 * hands back the version it made as `madeVersion`); letters, synopses and extras are made in place with a name only.
 * The one write is the parent's `onSave` (usePk62Actions `createPackage`).
 */
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PackageExtra } from "../../../types";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { useOverlay } from "../../shell/useOverlay";
import { HAWK_STANDING_FULL } from "../../../lib/packagesV43";
import * as W from "../../../lib/packagesV70";
import { Ic } from "./pk70Icons";

export interface JRow { id: string; name: string; line: string }
export interface JLetter extends JRow { written: boolean }

export const Pk70Journey: React.FC<{
  letters: JLetter[]; versions: JRow[]; synopses: JRow[]; extras: PackageExtra[];
  /** `?new=1&version=` — that version already picked */
  preVersion: string | null;
  /** the parent has the Versions form open: this journey stays mounted, out of sight, keeping everything picked */
  hidden: boolean;
  /** the version the Versions form just made, picked on the way back */
  madeVersion: string | null;
  onClose: () => void;
  onSave: (d: W.NewDraft, written: boolean) => Promise<boolean>;
  onAdd: (k: "let" | "syn" | "ext", name: string) => Promise<string | null>;
  onNewVersion: () => void;
}> = ({ letters, versions, synopses, extras, preVersion, hidden, madeVersion, onClose, onSave, onAdd, onNewVersion }) => {
  const [step, setStep] = useState(0);
  const [max, setMax] = useState(0);
  const [name, setName] = useState("");
  const [letterId, setLetterId] = useState<string | null>(null);
  const [versionId, setVersionId] = useState<string | null>(preVersion && versions.some((v) => v.id === preVersion) ? preVersion : null);
  const [synopsisId, setSynopsisId] = useState<string | null>(null);
  const [extraIds, setExtraIds] = useState<string[]>(() => W.startingExtras(extras));
  const [use, setUse] = useState(false);
  const [err, setErr] = useState<W.Stop | "failed" | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  /** made in this journey: marked "New" in their list */
  const [fresh, setFresh] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const addRef = useRef<HTMLInputElement | null>(null);
  const { trapTab, scrimClick } = useOverlay(rootRef, { scrimClasses: ["pk70-scrim"], onScrimClick: onClose });
  useEscapeLayer(!hidden, onClose, ESC_LEVEL.pageModal);
  const key = W.STEPS[step][0];

  /* the extras arrive with the manuscript; if the journey opened before them, they arrive ticked once */
  const extrasSeen = useRef(extras.length > 0);
  useEffect(() => { if (!extrasSeen.current && extras.length) { extrasSeen.current = true; setExtraIds((xs) => Array.from(new Set([...xs, ...W.startingExtras(extras)]))); } }, [extras]);
  /* `?new=1&version=` — once the versions have loaded, and never over a version already picked */
  const preApplied = useRef(false);
  useEffect(() => {
    if (preApplied.current || !preVersion || !versions.some((v) => v.id === preVersion)) return;
    preApplied.current = true;
    setVersionId((x) => x ?? preVersion);
  }, [preVersion, versions]);
  /* back from the Versions form with a new version: it is picked, marked New, and the journey moves on */
  const lastMade = useRef<string | null>(null);
  useEffect(() => {
    if (!madeVersion || madeVersion === lastMade.current) return;
    lastMade.current = madeVersion;
    setVersionId(madeVersion); setFresh((f) => [...f, madeVersion]); setAdding(false); setErr(null);
    setStep((s) => { const n = W.STEPS[s][0] === "ver" ? s + 1 : s; setMax((m) => Math.max(m, n)); return n; });
  }, [madeVersion]);

  /* focus, as the reference draws it: the add field, else the name, else the picked row, else the first row, else Continue */
  useEffect(() => {
    if (hidden) return;
    const b = rootRef.current;
    if (!b) return;
    const f = b.querySelector<HTMLElement>("[data-pk70='add-name']") ?? b.querySelector<HTMLElement>("[data-pk70='name']")
      ?? b.querySelector<HTMLElement>(".pk70-row[aria-pressed='true']") ?? b.querySelector<HTMLElement>(".pk70-row") ?? b.querySelector<HTMLElement>("[data-pk70='next']");
    f?.focus({ preventScroll: true });
    bodyRef.current?.scrollTo?.({ top: 0 });
  }, [step, adding, hidden]);

  const letter = letters.find((l) => l.id === letterId) ?? null;
  /* a letter made in place has no text; one whose row has not arrived yet is not written either */
  const written = !letterId || (letter?.written ?? false);
  useEffect(() => { if (!written) setUse(false); }, [written]);

  const goTo = (n: number) => { setErr(null); setAdding(false); setStep(n); setMax((m) => Math.max(m, n)); };
  const next = () => {
    const s = W.stepStop(key, { name, versionId });
    if (s) { setErr(s); return; }
    goTo(step + 1);
  };
  const back = () => { setErr(null); setAdding(false); setStep((s) => Math.max(0, s - 1)); };
  const go = (to: number) => {
    if (to === step) return;
    if (!W.canGo(to, step, max, name)) { if (step === 0 && !name.trim()) setErr("name"); return; }
    setErr(null); setAdding(false); setStep(to);
  };
  const pick = (k: "let" | "ver" | "syn", id: string) => {
    if (k === "let") setLetterId(id);
    if (k === "ver") setVersionId(id);
    if (k === "syn") setSynopsisId(id);
    setErr(null); setAdding(false);
    const n = step + 1;
    setStep(n); setMax((m) => Math.max(m, n));
  };
  const addOk = async () => {
    const v = addRef.current?.value.trim() ?? "";
    if (!v) { addRef.current?.focus(); return; }
    if (key !== "let" && key !== "syn" && key !== "ext") return;
    setBusy(true);
    const id = await onAdd(key, v);
    setBusy(false);
    if (!id) return;
    setFresh((f) => [...f, id]);
    setAdding(false);
    if (key === "ext") { setExtraIds((xs) => (xs.includes(id) ? xs : [...xs, id])); return; }
    pick(key, id);
  };
  const save = async () => {
    if (busy) return;
    const s = W.saveStop({ name, versionId, letterId, use });
    if (s) { setErr(s); return; }
    setErr(null); setBusy(true);
    const ok = await onSave({ name, letterId, versionId, synopsisId, extraIds, use: use && written }, written);
    setBusy(false);
    if (ok) onClose(); else setErr("failed");
  };

  const row = (k: "let" | "ver" | "syn" | "ext", x: JRow, on: boolean, multi = false) => (
    <button key={x.id} type="button" className="pk70-row" data-pk70-row={k} data-id={x.id}
      {...(multi ? { role: "checkbox", "aria-checked": on } : { "aria-pressed": on })}
      onClick={() => (k === "ext" ? setExtraIds((xs) => W.toggleId(xs, x.id)) : pick(k, x.id))}>
      <span className="pk70-ti"><Ic k={k} /></span>
      <span className="pk70-rt"><b>{x.name}{fresh.includes(x.id) ? <i data-pk70="new-tag">{W.NEW_TAG}</i> : null}</b>{x.line ? <em>{x.line}</em> : null}</span>
      <span className={`pk70-ck${multi ? " sq" : ""}`}>{on ? <Ic k="check" /> : null}</span>
    </button>
  );
  const addBox = (k: W.AddKind) => {
    if (!W.ADDS_IN_PLACE[k]) return <button type="button" className="pk70-add" data-pk70="add" data-k={k} onClick={onNewVersion}><span>+</span><u>{W.ADD_LINK[k]}</u></button>;
    if (!adding) return <button type="button" className="pk70-add" data-pk70="add" data-k={k} onClick={() => setAdding(true)}><span>+</span><u>{W.ADD_LINK[k]}</u></button>;
    const kk = k as Exclude<W.AddKind, "ver">;
    return (
      <div className="pk70-addf" data-pk70="add-form">
        <label htmlFor="pk70-new">{W.ADD_LINK[k]}</label>
        <div>
          <input id="pk70-new" ref={addRef} type="text" autoComplete="off" placeholder={W.ADD_PLACEHOLDER[kk]} data-pk70="add-name"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addOk(); } }} />
          <button type="button" className="pk70-go sm" disabled={busy} data-pk70="add-ok" onClick={() => void addOk()}>{W.ADD_BUTTON[kk]}</button>
          <button type="button" className="pk70-lnk" data-pk70="add-no" onClick={() => setAdding(false)}>{W.CANCEL}</button>
        </div>
        <p>{W.ADD_NOTE[k]}</p>
      </div>
    );
  };

  let body: React.ReactNode = null;
  if (key === "name") body = (
    <>
      <h3 className="pk70-q"><label htmlFor="pk70-name">{W.NAME_Q}</label></h3>
      <input id="pk70-name" className="pk70-in" type="text" autoComplete="off" value={name} placeholder={W.NAME_PLACEHOLDER} data-pk70="name"
        aria-invalid={err === "name" || undefined} onChange={(e) => { setName(e.target.value); if (err === "name") setErr(null); }}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); next(); } }} />
      <p className="pk70-hint">{W.NAME_HINT}</p>
    </>
  );
  if (key === "let") body = (
    <>
      <h3 className="pk70-q">{W.LETTER_Q}</h3>
      <div className="pk70-list" data-pk70="list">{letters.map((x) => row("let", x, letterId === x.id))}</div>
      {addBox("let")}
    </>
  );
  if (key === "ver") body = (
    <>
      <h3 className="pk70-q">{W.VERSION_Q}</h3>
      <div className="pk70-list" data-pk70="list">{versions.map((x) => row("ver", x, versionId === x.id))}</div>
      {addBox("ver")}
    </>
  );
  if (key === "syn") body = (
    <>
      <h3 className="pk70-q">{W.SYN_Q}</h3>
      <p className="pk70-hint top">{W.SYN_HINT}</p>
      <div className="pk70-list" data-pk70="list">
        {synopses.map((x) => row("syn", x, synopsisId === x.id))}
        <button type="button" className="pk70-row" data-pk70-row="syn" data-id={W.SYN_NONE_ID} aria-pressed={synopsisId === W.SYN_NONE_ID} onClick={() => pick("syn", W.SYN_NONE_ID)}>
          <span className="pk70-ti o"><Ic k="syn" /></span>
          <span className="pk70-rt"><b>{W.SYN_NONE}</b><em>{W.SYN_NONE_LINE}</em></span>
          <span className="pk70-ck">{synopsisId === W.SYN_NONE_ID ? <Ic k="check" /> : null}</span>
        </button>
      </div>
      {addBox("syn")}
    </>
  );
  if (key === "ext") body = (
    <>
      <h3 className="pk70-q">{W.EXT_Q}</h3>
      <div className="pk70-note" data-pk70="core-note"><span><Ic k="syn" /></span><p>{W.EXT_NOTE[0]}<b>{W.EXT_NOTE[1]}</b>{W.EXT_NOTE[2]}<b>{W.EXT_NOTE[3]}</b>{W.EXT_NOTE[4]}</p></div>
      {extras.length ? <div className="pk70-list" data-pk70="list">{extras.map((x) => row("ext", { id: x.id, name: x.name, line: "" }, extraIds.includes(x.id), true))}</div> : null}
      {addBox("ext")}
    </>
  );
  if (key === "save") {
    const v = versions.find((x) => x.id === versionId) ?? null;
    const sy = synopsisId && synopsisId !== W.SYN_NONE_ID ? synopses.find((x) => x.id === synopsisId) ?? null : null;
    const xs = extras.filter((e) => extraIds.includes(e.id)).map((e) => e.name);
    const line = (k: "let" | "ver" | "syn", lab: string, val: string, to: W.StepKey, cls: string, sum: string) => (
      <div className={`pk70-sr ${cls}`} data-pk70-sum={sum}>
        <span className="pk70-ti"><Ic k={k} /></span>
        <span className="pk70-rt"><em>{lab}</em><b>{val}</b></span>
        <button type="button" className="pk70-lnk" data-pk70="change" data-to={to} onClick={() => go(W.stepIndex(to))}>{W.CHANGE}</button>
      </div>
    );
    body = (
      <>
        <h3 className="pk70-q">{W.SAVE_Q}</h3>
        <div className="pk70-sum" data-pk70="summary">
          <div className="pk70-sn"><b data-pk70="sum-name">{name.trim()}</b><button type="button" className="pk70-lnk" data-pk70="rename" onClick={() => go(0)}>{W.RENAME}</button></div>
          <p className="pk70-grp">{W.CORE}</p>
          {line("let", W.SUM_LETTER, letter ? letter.name : W.SUM_NO_LETTER, "let", letter ? "" : "need", "let")}
          {line("ver", W.SUM_SAMPLE, v ? v.name : W.NONE_YET, "ver", v ? "" : "need", "ver")}
          {line("syn", W.SUM_SYN, sy ? sy.name : W.NONE_YET, "syn", sy ? "" : "opt", "syn")}
          <p className="pk70-grp">{W.SUPP}</p>
          {line("syn", W.SUM_SUPP, xs.length ? xs.join(", ") : W.NOTHING_YET, "ext", xs.length ? "" : "opt", "ext")}
        </div>
        <button className="pk70-tg" type="button" role="switch" aria-checked={use && written} aria-disabled={!written || undefined} data-pk70="use"
          aria-labelledby="pk70-tgl" aria-describedby="pk70-tgs" onClick={() => { if (written) setUse((u) => !u); }}>
          <i aria-hidden="true" />
          <span><b id="pk70-tgl">{W.USE_SWITCH}</b><span id="pk70-tgs">{written ? W.USE_SWITCH_LINE : W.UNWRITTEN}</span></span>
        </button>
      </>
    );
  }

  const alert = err === "failed" ? W.FAILED : err ? W.STOP_WORDS[err] : "";
  const quietNext = (key === "let" && !letterId) || (key === "syn" && !synopsisId);
  return createPortal(
    <div className="pk70-scrim pk70-layer" ref={rootRef} tabIndex={-1} hidden={hidden} onClick={scrimClick} onKeyDown={trapTab} data-pk62="drawer-layer">
      <aside className="pk70" role="dialog" aria-modal="true" aria-label={W.J_LABEL} data-pk62="drawer" data-pk70="journey" data-step={key}>
        <div className="pk70-h">
          <img src={HAWK_STANDING_FULL} alt="" data-pk70="hawk" />
          <div className="pk70-t"><h2>{W.J_TITLE}<span>{W.J_TITLE_2}</span></h2></div>
          <button type="button" className="pk70-x" aria-label="Close" data-pk70="close" onClick={onClose}><Ic k="x" /></button>
          <ol className="pk70-st" data-pk70="steps">
            {W.STEPS.map(([k, label], i) => {
              const done = i < step && i <= max, cur = i === step;
              return (
                <li key={k} className={cur ? "cur" : done ? "done" : ""}>
                  <button type="button" disabled={i > max} aria-current={cur ? "step" : undefined} data-pk70-step={k} onClick={() => go(i)}>
                    <span>{done ? <Ic k="check" /> : i + 1}</span>{label}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="pk70-b" ref={bodyRef}>{body}</div>
        <div className="pk70-f">
          {step ? <button type="button" className="pk70-lnk" data-pk70="back" onClick={back}>{W.BACK}</button>
            : <button type="button" className="pk70-lnk" data-pk70="cancel" onClick={onClose}>{W.CANCEL}</button>}
          <span className="pk70-err" role="alert" data-pk70="alert" data-stop={err ?? ""}>{alert}</span>
          <span className="pk70-sp" />
          {key === "let" && !letterId ? <button type="button" className="pk70-lnk" data-pk70="skip" onClick={() => goTo(step + 1)}>{W.SKIP}</button> : null}
          {key === "save" ? <button type="button" className="pk70-go" disabled={busy} data-pk70="save" onClick={() => void save()}>{W.SAVE}</button>
            : quietNext ? null : <button type="button" className="pk70-go" disabled={busy} data-pk70="next" onClick={next}>{W.CONTINUE}</button>}
        </div>
      </aside>
    </div>,
    document.body,
  );
};
