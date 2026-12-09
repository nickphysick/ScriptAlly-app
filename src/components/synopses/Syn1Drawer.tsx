/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Synopses v1 — New and Edit (brief F; ref `openSyn`): the New package journey's slide-in frame (packages/v70, `.pk70`)
 * without its steps. Fields as MaterialModal has them: a name, and Content — written or pasted text with a live word
 * count, or the existing "name only" file option (a file name, nothing uploaded).
 * ⚠️ NO "FROM VERSION": a version only ever goes with sample pages (data contract; STEP0).
 * ⚠️ EVERY WRITE IS AN EXISTING MATERIAL PATH: new text → `model.addMaterial`; new name-only → `addVersion(createPayload)`
 *    (addMaterial's own call, in "ref" mode); an edit of text → `model.saveMaterial(…, "fix")`; a name-only edit →
 *    `updateVersion`. Once a synopsis has gone out (`isVersionSent`), Edit changes only its name and the store refuses
 *    anything more.
 * Cancel, Escape, ✕ and the scrim close it; focus returns to the opener (useOverlay).
 */
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../lib/escapeStack";
import { useOverlay } from "../shell/useOverlay";
import { useScriptAllyDb } from "../../lib/db";
import { useToast } from "../toast/ToastProvider";
import { countWords, createPayload } from "../../lib/materialDraft";
import { HAWK_STANDING_FULL } from "../../lib/packagesV43";
import { CANCEL, FAILED } from "../../lib/packagesV70";
import { ComponentType } from "../../types";
import type { Pk26Model } from "../packages/v26/usePk26Model";
import * as Y from "../../lib/synopsesV1";
import { Pic } from "../packages/v26/icons";

export type SynDrawer = { m: "new" } | { m: "edit"; id: string };
type Mode = "paste" | "ref";

/* MaterialModal's own words for the content choice and the file option (sentence case: no small uppercase labels) */
const MODE_LABEL: Record<Mode, string> = { paste: "Paste text", ref: "Name only" };
const FILE_SUB = "Just the file name, for your own reference — nothing is uploaded.";
/* the reference's own words (`openSyn`) */
const SAVE = "Save";
const wordCountLine = (n: number): string => `${n} ${n === 1 ? "word" : "words"}`;

export const Syn1Drawer: React.FC<{
  view: SynDrawer | null;
  model: Pk26Model;
  rows: readonly Y.SynRow[];
  versionsOf: (id: string) => Pk26Model["synopsesAll"][number] | null;
  onClose: () => void;
  onMade: (id: string) => void;
}> = ({ view, ...rest }) => (view ? <Body key={view.m === "edit" ? view.id : "new"} view={view} {...rest} /> : null);

const Body: React.FC<{
  view: SynDrawer;
  model: Pk26Model;
  rows: readonly Y.SynRow[];
  versionsOf: (id: string) => Pk26Model["synopsesAll"][number] | null;
  onClose: () => void;
  onMade: (id: string) => void;
}> = ({ view, model, rows, versionsOf, onClose, onMade }) => {
  const db = useScriptAllyDb();
  const { showToast } = useToast();
  const row = view.m === "edit" ? rows.find((r) => r.id === view.id) ?? null : null;
  const mat = view.m === "edit" ? versionsOf(view.id) : null;
  const [name, setName] = useState(row?.name ?? "");
  const [mode, setMode] = useState<Mode>(row?.fileName ? "ref" : "paste");
  const [text, setText] = useState(row?.text ?? "");
  const [file, setFile] = useState(row?.fileName ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const { trapTab, scrimClick } = useOverlay(rootRef, { scrimClasses: ["pk70-scrim"], onScrimClick: onClose });
  useEscapeLayer(true, onClose, ESC_LEVEL.pageModal);
  useEffect(() => { nameRef.current?.focus(); }, []);

  const locked = !!row?.locked;
  const words = countWords(text);
  const sends = row?.pkgs.map((p) => p.packageName) ?? [];
  const canSave = !!name.trim() && !busy;

  const save = async () => {
    if (!canSave) return;
    setBusy(true); setErr(false);
    let ok = false;
    try {
      if (view.m === "new") {
        let id: string | null = null;
        if (mode === "paste") id = await model.addMaterial("syn", { name, summary: "", text });
        else if (model.activeMs) {
          id = await db.addVersion(createPayload({ type: ComponentType.SYNOPSIS, name, mode: "ref", text: "", refName: file }, model.activeMs.id) as Parameters<typeof db.addVersion>[0]);
          if (id) showToast({ message: `${name.trim()} saved.`, undo: async () => { await db.deleteVersion(id!); } });
        }
        if (id) { onMade(id); ok = true; }
      } else if (row && mat) {
        if (locked || mode === "paste" && !row.fileName) {
          ok = await model.saveMaterial(mat, { name, summary: mat.summary, text: locked ? mat.text : text, compIds: null }, "fix");
        } else {
          const prev = { versionName: row.name, fileName: row.fileName, text: row.text };
          const patch = mode === "ref"
            ? { versionName: name.trim(), contentType: "ref", fileName: file.trim() || "untitled.docx" }
            : { versionName: name.trim(), contentType: "text", contentDraft: text, wordCount: countWords(text) };
          const e = await db.updateVersion(row.id, patch as Parameters<typeof db.updateVersion>[1]);
          if (e) showToast({ message: e });
          else {
            ok = true;
            showToast({
              message: "Synopsis saved.",
              undo: async () => {
                await db.updateVersion(row.id, (prev.fileName
                  ? { versionName: prev.versionName, contentType: "ref", fileName: prev.fileName }
                  : { versionName: prev.versionName, contentType: "text", contentDraft: prev.text, wordCount: countWords(prev.text) }) as Parameters<typeof db.updateVersion>[1]);
              },
            });
          }
        }
      }
    } catch { ok = false; }
    setBusy(false);
    if (ok) onClose(); else setErr(true);
  };

  const t1 = view.m === "new" ? Y.NEW_T1 : Y.editT1(row?.name ?? "");
  const t2 = view.m === "new" ? Y.NEW_T2 : Y.EDIT_T2;
  return createPortal(
    <div className="pk70-scrim pk70-layer" ref={rootRef} tabIndex={-1} onClick={scrimClick} onKeyDown={trapTab} data-syn1="drawer-layer">
      <aside className="pk70 syn1-dr" role="dialog" aria-modal="true" aria-labelledby="syn1-dr-t" data-syn1="drawer" data-m={view.m}>
        <div className="pk70-h one">
          <img src={HAWK_STANDING_FULL} alt="" data-syn1="drawer-hawk" />
          <div className="pk70-t"><h2 id="syn1-dr-t">{t1}<span>{t2}</span></h2></div>
          <button type="button" className="pk70-x" aria-label="Close" data-syn1="drawer-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="pk70-b">
          <div className="pk70-fld">
            <label htmlFor="syn1-name">{Y.NAME_LABEL}</label>
            <input id="syn1-name" ref={nameRef} className="pk70-in" type="text" autoComplete="off" value={name} placeholder={Y.NAME_PLACEHOLDER}
              data-syn1="drawer-name" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void save(); }} />
          </div>
          <div className="pk70-fld">
            <span className="pk70-lab" id="syn1-content">{Y.CONTENT_LABEL}</span>
            {locked ? (
              <p className="pk70-hint" data-syn1="drawer-lock">{Y.LOCK_LINE}</p>
            ) : (
              <>
                <div className="syn1-seg" role="group" aria-labelledby="syn1-content" data-syn1="mode">
                  {(["paste", "ref"] as const).map((k) => (
                    <button key={k} type="button" aria-pressed={mode === k} data-k={k} onClick={() => setMode(k)}>{MODE_LABEL[k]}</button>
                  ))}
                </div>
                {mode === "paste" ? (
                  <>
                    <textarea className="syn1-ta" aria-labelledby="syn1-content" placeholder={Y.CONTENT_HINT} value={text}
                      data-syn1="drawer-text" onChange={(e) => setText(e.target.value)} />
                    <p className="syn1-wc" data-syn1="drawer-words" aria-live="polite">{wordCountLine(words)}</p>
                  </>
                ) : (
                  <>
                    <input className="pk70-in" type="text" autoComplete="off" aria-label="File name" value={file} data-syn1="drawer-file" onChange={(e) => setFile(e.target.value)} />
                    <p className="pk70-hint">{FILE_SUB}</p>
                  </>
                )}
              </>
            )}
          </div>
          {view.m === "edit" && sends.length ? (
            <div className="pk70-note" data-syn1="sends">
              <span aria-hidden="true"><Pic ic="box" cls="syn1-nic" /></span>
              <p>{sends.length === 1 ? <><b>{sends[0]}</b> sends this synopsis.</> : <><b>{sends.length} packages</b> send this synopsis: {sends.join(", ")}.</>}</p>
            </div>
          ) : null}
        </div>
        <div className="pk70-f">
          <button type="button" className="pk70-lnk" data-syn1="drawer-cancel" onClick={onClose}>{CANCEL}</button>
          <span className="pk70-err" role="alert" data-syn1="drawer-alert">{err ? FAILED : ""}</span>
          <span className="pk70-sp" />
          <button type="button" className="pk70-go" disabled={!canSave} data-syn1="drawer-save" onClick={() => void save()}>{SAVE}</button>
        </div>
      </aside>
    </div>,
    document.body,
  );
};
