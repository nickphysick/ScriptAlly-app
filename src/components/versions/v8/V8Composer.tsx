/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v8 — the Making changes card (design-refs/versions-v8 `composer`, screens 02–04, 12–13): a white framed card,
 * the sand panel on the left (its heading, its line, the Scribe's slot), the form on the right (Name and Started
 * from side by side; What did you change?; the switch, the inline error and "Save version", the page's one filled button).
 * Its heading (5 Dec copy change, superseding the ref's "Making changes?"): "Create another", or "Create your first
 * version" on day one; the line under it and the section's aria-label ("Save a new version") are unchanged.
 * It replaces v7's slide-in New version panel: every door that opened it now brings this card into view.
 *
 * ⚠️ THE DRAFT LIVES ON THE PAGE (`draft` / `setDraft`), never in here, so typed values survive any re-render of the page
 *    — selecting a column, a snapshot arriving, the day-one card giving way to the columns — until they are saved.
 * ⚠️ NOTHING HERE WRITES. "Save version" calls the page's `onSave`, which validates, calls lib/bookVersions and makes
 *    one writeVersionChange batch (Undo is the snapshot). Errors come back to `err` and show inline, never as a toast.
 */
import React from "react";
import type { VersionsModel } from "../../../lib/versionsV2";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME } from "../../../lib/bookVersions";
import { addChanges, changesHint, pastedChanges } from "../../../lib/versionsV8";
import { I } from "../../letters/v5/LettersV5";
import { ArtSlot } from "../../todo/ArtSlot";
import { Info } from "./V8Parts";

export interface ComposerDraft {
  name: string;
  /** the version it starts from; null = the version in use (the default) */
  from: string | null;
  list: string[];
  text: string;
  use: boolean;
}
export const EMPTY_DRAFT: ComposerDraft = { name: "", from: null, list: [], text: "", use: true };
export type ComposerErr = "name" | "dupe" | "change" | "failed" | null;

/** The ref's two information texts, exactly. */
export const TIP_FROM = "The version you made these changes to. Your new version is joined to it on the map further down.";
export const TIP_CHANGES = "Each change is listed on the version, so you can tell your versions apart and see what was different about the ones agents asked to read more of.";
const ERR: Record<Exclude<ComposerErr, null>, string> = {
  name: "Give it a name first.",
  dupe: "You already have a version called this.",
  change: "Add at least one change.",
  failed: "That didn't save. Check your connection and try again.",
};

export interface V8ComposerProps {
  m: VersionsModel;
  /** the first save: no Started from, no switch, and the note about queries already out */
  first: boolean;
  /** queries already out on the first save (the note), else 0 */
  earlier: number;
  draft: ComposerDraft;
  setDraft: (f: (d: ComposerDraft) => ComposerDraft) => void;
  err: ComposerErr;
  setErr: (e: ComposerErr) => void;
  busy: boolean;
  onSave: () => void;
  nameRef: React.RefObject<HTMLInputElement | null>;
  chRef: React.RefObject<HTMLInputElement | null>;
}

/** The version the card starts from: the draft's pick while it is live, else the version in use, else the newest live. */
export const fromOf = (m: VersionsModel, d: ComposerDraft): string | null =>
  d.from && m.live.some((v) => v.id === d.from) ? d.from : m.inUse && m.live.some((v) => v.id === m.inUse) ? m.inUse : m.live[m.live.length - 1]?.id ?? null;

export const V8Composer: React.FC<V8ComposerProps> = ({ m, first, earlier, draft, setDraft, err, setErr, busy, onSave, nameRef, chRef }) => {
  const from = fromOf(m, draft);
  const full = draft.list.length >= MAX_CHANGES;
  const clearErr = () => { if (err) setErr(null); };
  const add = (items: string[]) => setDraft((d) => ({ ...d, list: addChanges(d.list, items) }));
  const onChKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (draft.text.trim()) { add([draft.text]); setDraft((d) => ({ ...d, text: "" })); clearErr(); }
      /* the empty box saves, when it would be valid */
      else if (draft.list.length && draft.name.trim()) onSave();
      return;
    }
    if (e.key === "Backspace" && !draft.text && draft.list.length) {
      e.preventDefault();
      setDraft((d) => ({ ...d, text: d.list[d.list.length - 1], list: d.list.slice(0, -1) }));
    }
  };
  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const t = e.clipboardData.getData("text");
    if (!/[\r\n]/.test(t)) return;
    e.preventDefault();
    add(pastedChanges(t));
    clearErr();
  };
  return (
    <section className="v8-cmp" id="v8-cmp" aria-label="Save a new version" data-vv8="composer" data-first={first ? "true" : undefined}>
      <div className="v8-cmp-in">
        <div className="v8-cmp-t" data-vv8="cmp-panel">
          <h2 className="v8-cmp-h" data-vv8="cmp-h">{first ? "Create your first version" : "Create another"}</h2>
          <p>Save a new version of your manuscript here.</p>
          <ArtSlot name="versions-making-changes" className="v8-art v8-art--cmp" />
          {first && earlier ? (
            <p className="v8-cmp-n" data-vv8="first-note">You already have {earlier} {earlier === 1 ? "query" : "queries"} out. We'll assume the materials that went with these were part of your original manuscript. Don't worry — if that's not the case, it's easy to update.</p>
          ) : null}
        </div>
        <div className="v8-cmp-f">
          <div className={`v8-cf-r${first ? " is-one" : ""}`}>
            <div className="v8-cf">
              <span className="v8-cl"><label htmlFor="v8-c-name">Name</label></span>
              <input id="v8-c-name" ref={nameRef} data-vv8="c-name" placeholder="e.g. Prologue first" autoComplete="off" maxLength={MAX_VERSION_NAME}
                value={draft.name} aria-invalid={err === "name" || err === "dupe" || undefined}
                onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, name: v })); clearErr(); }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); chRef.current?.focus(); } }} />
            </div>
            {first ? null : (
              <div className="v8-cf">
                <span className="v8-cl"><label htmlFor="v8-c-from">Started from</label><Info tip={TIP_FROM} label="Started from" probe="inf-from" /></span>
                <select id="v8-c-from" data-vv8="c-from" value={from ?? ""} onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, from: v })); }}>
                  {m.live.map((v) => <option key={v.id} value={v.id}>{v.original ? v.name : `${v.num} · ${v.name}`}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="v8-cf">
            <span className="v8-cl"><label htmlFor="v8-c-ch">What did you change?</label><Info tip={TIP_CHANGES} label="What did you change?" probe="inf-changes" /></span>
            {draft.list.length ? (
              <ol className="v8-fl-c v8-cch" data-vv8="c-list">
                {draft.list.map((c, i) => (
                  <li key={`${i}-${c}`} data-vv8="c-item"><span>{c}</span>
                    <button type="button" className="v8-rm" data-tip="Remove" aria-label={`Remove ${c}`} data-vv8="c-rm"
                      onClick={() => { setDraft((d) => ({ ...d, list: d.list.filter((_, k) => k !== i) })); chRef.current?.focus(); }}>{I.x}</button>
                  </li>
                ))}
              </ol>
            ) : null}
            <div className="v8-addrow">
              <input id="v8-c-ch" ref={chRef} data-vv8="c-ch" placeholder="e.g. Added a prologue" autoComplete="off" maxLength={MAX_CHANGE_LEN}
                value={draft.text} disabled={full} aria-invalid={err === "change" || undefined}
                onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, text: v })); clearErr(); }}
                onKeyDown={onChKey} onPaste={onPaste} />
              <button type="button" className="v8-b2" data-vv8="c-add" disabled={full}
                onClick={() => { if (draft.text.trim()) { add([draft.text]); setDraft((d) => ({ ...d, text: "" })); clearErr(); } chRef.current?.focus(); }}>Add</button>
            </div>
            <span className="v8-cf-h" data-vv8="c-hint">{changesHint(draft.list.length)}</span>
          </div>
          <div className="v8-cf-u">
            {first ? <span /> : (
              <button type="button" className="v8-tg" aria-pressed={draft.use} data-vv8="c-use" onClick={() => setDraft((d) => ({ ...d, use: !d.use }))}><i />Use it for new queries</button>
            )}
            <span className="v8-cf-e" role="alert" data-vv8="c-err">{err ? ERR[err] : ""}</span>
            <button type="button" className="v8-b1" data-vv8="c-save" disabled={busy} onClick={onSave}>Save version</button>
          </div>
        </div>
      </div>
    </section>
  );
};
