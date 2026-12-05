/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v9 — the New version panel (design-refs/versions-v9 `newVersion`, screens 03–05). It replaces v8's
 * always-on Making changes card: the same draft, the same checks and the same save, in the slide-in panel "Which
 * version went?" uses (`JourneyPanel` around v7/V7Journeys' `Shell` and `useLeave`: the hawk head, the two-line
 * heading, the "Leave without saving?" strip, the footer).
 * Four doors open it: the header's "+ New version", a tile's "New version from this" (Started from preset), the ghost
 * column's "+ New version" and the day-one card's button.
 *
 * ⚠️ MOVED FROM v8/V8Composer, NOT FORKED. `ComposerDraft`, `EMPTY_DRAFT`, `ComposerErr`, the two tips and `fromOf`
 *    live here now and nowhere else; the change list's rules are lib/versionsV8 (`addChanges`, `pastedChanges`,
 *    `changesHint`).
 * ⚠️ THE DRAFT LIVES ON THE PAGE, never in here. NOTHING HERE WRITES: "Save version" calls the page's `onSave`, which
 *    validates, calls lib/bookVersions and makes one writeVersionChange batch (Undo is the snapshot). Errors come back
 *    to `err` and show in the footer.
 * ⚠️ DIRTY = anything typed or added (name, a change, the half-typed change, the word count). Choosing Started from or
 *    the switch is not input of its own.
 */
import React from "react";
import type { Manuscript } from "../../../types";
import type { VersionsModel } from "../../../lib/versionsV2";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME, type V2Version } from "../../../lib/bookVersions";
import { addChanges, changesHint, pastedChanges } from "../../../lib/versionsV8";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { I } from "../../letters/v5/LettersV5";
import { commas } from "../v2Bits";
import { Disc } from "../v7/V7Parts";
import { Shell, useLeave } from "../v7/V7Journeys";
import { Info } from "../v8/V8Parts";

export interface ComposerDraft {
  name: string;
  /** the version it starts from; null = the version in use (the default) */
  from: string | null;
  list: string[];
  text: string;
  /** the word count as typed; blank keeps the Started-from version's */
  words: string;
  use: boolean;
}
export const EMPTY_DRAFT: ComposerDraft = { name: "", from: null, list: [], text: "", words: "", use: true };
export type ComposerErr = "name" | "dupe" | "change" | "failed" | null;

/** The ref's two information texts, exactly. */
export const TIP_FROM = "The version you made these changes to. Your new version is joined to it on the map further down.";
export const TIP_CHANGES = "Each change is listed on the version, so you can tell your versions apart and see what was different about the ones agents asked to read more of.";
export const ERR: Record<Exclude<ComposerErr, null>, string> = {
  name: "Give it a name first.",
  dupe: "You already have a version called this.",
  change: "Add at least one change.",
  failed: "That didn't save. Check your connection and try again.",
};

/** The version it starts from: the draft's pick while it is live, else the version in use, else the newest live. */
export const fromOf = (m: VersionsModel, d: ComposerDraft): string | null =>
  d.from && m.live.some((v) => v.id === d.from) ? d.from : m.inUse && m.live.some((v) => v.id === m.inUse) ? m.inUse : m.live[m.live.length - 1]?.id ?? null;

/** A version's word count: Original reads the manuscript's own; null when none is known. */
export const wordsOfVersion = (v: V2Version | null, ms: Manuscript): number | null =>
  !v ? null : v.original ? (ms.wordCount > 0 ? ms.wordCount : null) : v.wordCount && v.wordCount > 0 ? v.wordCount : null;

/** The typed word count, digits only; null when blank or zero (then the Started-from version's is kept). */
export const typedWords = (s: string): number | null => { const n = parseInt(s.replace(/\D/g, ""), 10); return Number.isFinite(n) && n > 0 ? n : null; };

/** Anything typed or added: closing then asks first. */
export const draftDirty = (d: ComposerDraft): boolean => !!d.name.trim() || d.list.length > 0 || !!d.text.trim() || !!d.words.trim();

export interface V9NewVersionProps {
  ms: Manuscript;
  m: VersionsModel;
  /** queries already out on the first save (the note), else 0 */
  earlier: number;
  draft: ComposerDraft;
  setDraft: (f: (d: ComposerDraft) => ComposerDraft) => void;
  err: ComposerErr;
  setErr: (e: ComposerErr) => void;
  busy: boolean;
  onSave: () => void;
  onClose: () => void;
  nameRef: React.RefObject<HTMLInputElement | null>;
  chRef: React.RefObject<HTMLInputElement | null>;
}

export const V9NewVersion: React.FC<V9NewVersionProps> = ({ ms, m, earlier, draft, setDraft, err, setErr, busy, onSave, onClose, nameRef, chRef }) => {
  const first = m.versions.length === 0;
  const from = first ? null : fromOf(m, draft);
  const pw = wordsOfVersion(from ? m.versions.find((v) => v.id === from) ?? null : null, ms);
  const full = draft.list.length >= MAX_CHANGES;
  const { ask, setAsk, tryClose, shakeRef } = useLeave(draftDirty(draft), onClose);
  useEscapeLayer(true, () => { if (ask) setAsk(false); else tryClose(); }, ESC_LEVEL.drawer);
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
    <Shell h1={first ? "Create your first version" : "Create another"} h2="Save a new version of your manuscript here." data="new"
      leaveAsk={ask} shakeRef={shakeRef} onX={tryClose} onKeep={() => setAsk(false)} onLeave={onClose}
      foot={<>
        <button type="button" className="laq-lnk" data-vv7j="cancel" onClick={tryClose}>Cancel</button>
        <span className="v9-cf-e" role="alert" data-vv9="err">{err ? ERR[err] : ""}</span>
        <button type="button" className="laq-btn" data-vv7j="save" data-vv9="save" disabled={busy} onClick={onSave}>Save version</button>
      </>}>
      {first && earlier ? (
        <p className="v7j-pulled" data-vv9="first-note">You already have {earlier} {earlier === 1 ? "query" : "queries"} out. We'll assume the materials that went with these were part of your original manuscript. Don't worry — if that's not the case, it's easy to update.</p>
      ) : null}
      <div className="ql5j-q">
        <span className="ql5j-lab v9-lab"><label htmlFor="vv9-name">Name</label></span>
        <input id="vv9-name" ref={nameRef} className="v7j-in" data-vv9="name" placeholder="e.g. Prologue first" autoComplete="off" maxLength={MAX_VERSION_NAME}
          value={draft.name} aria-invalid={err === "name" || err === "dupe" || undefined}
          onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, name: v })); clearErr(); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); chRef.current?.focus(); } }} />
      </div>
      {first ? null : (
        <div className="ql5j-q">
          <span className="ql5j-lab v9-lab" id="vv9-from-l">Started from<Info tip={TIP_FROM} label="Started from" probe="inf-from" /></span>
          <div className="ql5-cpick" role="group" aria-labelledby="vv9-from-l" data-vv9="from">
            {m.live.map((v) => (
              <button key={v.id} type="button" className="ql5-cp v7j-cp" aria-pressed={v.id === from} data-vv9="from-chip" data-id={v.id}
                onClick={() => setDraft((d) => ({ ...d, from: v.id }))}>
                <Disc v={v} size="xs" />{v.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ql5j-q">
        <span className="ql5j-lab v9-lab"><label htmlFor="vv9-ch">What did you change?</label><Info tip={TIP_CHANGES} label="What did you change?" probe="inf-changes" /></span>
        {draft.list.length ? (
          <ol className="v8-fl-c v9-cch" data-vv9="list">
            {draft.list.map((c, i) => (
              <li key={`${i}-${c}`} data-vv9="item"><span>{c}</span>
                <button type="button" className="v8-rm" data-tip="Remove" aria-label={`Remove ${c}`} data-vv9="rm"
                  onClick={() => { setDraft((d) => ({ ...d, list: d.list.filter((_, k) => k !== i) })); chRef.current?.focus(); }}>{I.x}</button>
              </li>
            ))}
          </ol>
        ) : null}
        <div className="v9-addrow">
          <input id="vv9-ch" ref={chRef} className="v7j-in" data-vv9="ch" placeholder="e.g. Added a prologue" autoComplete="off" maxLength={MAX_CHANGE_LEN}
            value={draft.text} disabled={full} aria-invalid={err === "change" || undefined}
            onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, text: v })); clearErr(); }}
            onKeyDown={onChKey} onPaste={onPaste} />
          <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv9="add" disabled={full}
            onClick={() => { if (draft.text.trim()) { add([draft.text]); setDraft((d) => ({ ...d, text: "" })); clearErr(); } chRef.current?.focus(); }}>Add</button>
        </div>
        <div className="ql5j-hint" data-vv9="hint">{changesHint(draft.list.length)}</div>
      </div>
      <div className="ql5j-q">
        <span className="ql5j-lab v9-lab"><label htmlFor="vv9-w">Word count</label></span>
        <input id="vv9-w" className="v7j-in v7j-w" data-vv9="words" inputMode="numeric" autoComplete="off" value={draft.words}
          onChange={(e) => { const v = e.target.value; setDraft((d) => ({ ...d, words: v })); }} />
        <div className="ql5j-hint" data-vv9="words-hint">{pw ? `Leave it blank to keep ${commas(pw)}.` : "Leave it blank if you don't know it yet."}</div>
      </div>
      {first ? null : (
        <button type="button" className="ql5j-tg" aria-pressed={draft.use} data-vv9="use" onClick={() => setDraft((d) => ({ ...d, use: !d.use }))}>
          <i /><span><b>Use it for new queries</b><span>Log a query will pick it for you. You can still choose another each time.</span></span>
        </button>
      )}
    </Shell>
  );
};
