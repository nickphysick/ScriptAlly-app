/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v6 (5–6 Dec; design-refs/query-letters-v6/query-letters-v6.html) — THE LIST AND THE DESK. The page's
 * parts, ported from the reference's `desk()`, `actions()`, `parts()`, `comps()` and `lfile()`: the letter list on the
 * left (`.tray`) and the blocks for what the letter includes. v7 (6 Dec) builds the open letter from the Dashboard's parts
 * (v7/LettersV7: the band, the comps and Attachments cards); v6's desk header, comps and letter-file blocks are retired.
 *
 * ⚠️ NAVY ON A LIST ROW MEANS SELECTED; THE PILL MEANS IN USE. The selected row is navy with cream words and a navy
 *    pointer towards the desk (the ref's `.vr[aria-pressed=true]`). The letter in use carries the "In use" pill and a
 *    navy disc whether or not it is selected.
 * ⚠️ NOTHING HERE WRITES. The page hands in every action; every write goes through the existing writers with an Undo.
 * ⚠️ THE REF'S STAND-INS ARE NOT PORTED: the envelope is the app's query-letter material icon (`MaterialIcon` "letter"),
 *    the status pill is the Queries list's (`StagePill`), the agent disc is the Query Centre's (`AgentDisc`).
 */
import React from "react";
import type { CompTitle, ManuscriptVersion } from "../../../types";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { I } from "../v5/LettersV5";

/* ── the ref's icons the v5 set lacks ── */
const Sv: React.FC<{ d: React.ReactNode; w?: number }> = ({ d, w = 1.9 }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
export const I6 = {
  ...I,
  file: <Sv w={1.7} d={<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></>} />,
  clip: <Sv w={2} d={<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />} />,
  tv: <Sv w={1.7} d={<><rect x="2" y="7" width="20" height="15" rx="2" /><path d="m17 2-5 5-5-5" /></>} />,
  book: <Sv w={1.7} d={<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />} />,
  pen: <Sv w={2} d={<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>} />,
  box: <Sv w={2} d={<><rect x="2" y="3" width="20" height="5" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" /></>} />,
  x: <Sv w={2.4} d={<path d="M18 6 6 18M6 6l12 12" />} />,
  check: <Sv w={2.6} d={<path d="M20 6 9 17l-5-5" />} />,
  down: <Sv w={2.4} d={<path d="m6 9 6 6 6-6" />} />,
  plus: <Sv w={2.4} d={<path d="M12 5v14M5 12h14" />} />,
};

/** the query-letter material icon in its disc (the ref's `.li`); navy when the letter is in use */
export const LetterDisc6: React.FC<{ inUse?: boolean }> = ({ inUse }) => (
  <span className={`ql6-li${inUse ? " on" : ""}`} aria-hidden="true" data-ql6="disc" data-on={inUse ? "true" : undefined}><MaterialIcon kind="letter" size={20} /></span>
);

/** the "In use" pill (the ref's `.use`) */
export const UsePill: React.FC<{ long?: boolean }> = ({ long }) => (
  <span className="ql6-use" data-ql6={long ? "desk-in-use" : "in-use"}>{I6.check}{long ? "In use for new queries" : "In use"}</span>
);

/** "x of y asked for more", or "Not sent yet" (the ref's `sub`) */
export const rowLine = (sent: number, more: number): string => (sent ? `${more} of ${sent} asked for more` : "Not sent yet");

/* ══ the list ══════════════════════════════════════════════════════════════════════════════════════════════════════ */
export interface RowData { letter: ManuscriptVersion; sent: number; more: number }

export const LetterRow: React.FC<{ row: RowData; inUse: boolean; selected: boolean; still?: boolean; onSelect?: () => void }> = ({ row, inUse, selected, still, onSelect }) => {
  const inner = (<>
    <LetterDisc6 inUse={inUse} />
    <span className="ql6-vr-n"><span data-ql6="row-name">{row.letter.versionName}</span>{inUse ? <UsePill /> : null}</span>
    <span className="ql6-vr-s" data-ql6="row-line">{rowLine(row.sent, row.more)}</span>
  </>);
  return still
    ? <div className="ql6-vr is-still" data-ql6="row" data-id={row.letter.id}>{inner}</div>
    : <button type="button" className="ql6-vr" data-ql6="row" data-id={row.letter.id} aria-pressed={selected} onClick={onSelect}>{inner}</button>;
};

export interface TrayProps {
  rows: readonly RowData[];
  inUseId: string | null;
  selId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  retired: readonly RowData[];
  showRetired: boolean;
  onToggleRetired: () => void;
  onBack: (id: string) => void;
}
export const LetterTray = React.forwardRef<HTMLDivElement, TrayProps>((p, ref) => {
  const nr = p.retired.length;
  return (
    <div ref={ref} className="ql6-tray" data-ql6="tray" role="group" aria-label="Your letters">
      {p.rows.map((r) => (
        <LetterRow key={r.letter.id} row={r} inUse={r.letter.id === p.inUseId} selected={r.letter.id === p.selId} onSelect={() => p.onSelect(r.letter.id)} />
      ))}
      {/* v7: a round navy plus centred under the list, labelled for screen readers and on hover (the ref's `.plus`) */}
      <button type="button" className="ql6-plus" data-ql6="new-row" aria-label="New letter" data-tip="New letter" onClick={p.onNew}>{I6.plus}</button>
      {nr ? (
        <div className="ql6-tret" data-ql6="retired">
          <button type="button" className="ql6-lnk" data-ql6="retired-toggle" aria-expanded={p.showRetired} onClick={p.onToggleRetired}>
            {nr} retired letter{nr > 1 ? "s" : ""}
          </button>
          {p.showRetired ? p.retired.map((r) => (
            <div key={r.letter.id} className="ql6-rt" data-ql6="retired-row" data-id={r.letter.id}>
              <span><b>{r.letter.versionName}</b>{r.sent ? `${r.sent} sent` : "Not sent"}</span>
              <button type="button" className="ql6-lnk" data-ql6="back" onClick={() => p.onBack(r.letter.id)}>Bring back</button>
            </div>
          )) : null}
        </div>
      ) : null}
    </div>
  );
});
LetterTray.displayName = "LetterTray";

/* ══ the open letter's name, edited inline (v7's band, LettersV7) ══════════════════════════════════════════════════ */
export interface RenameState { value: string; err: string | null }

/* ══ the left column ══════════════════════════════════════════════════════════════════════════════════════════════ */
export const NOTHING_NOTED = "Nothing noted yet. List what goes into this letter, in order, so you can tell your letters apart.";

export interface IncludesProps {
  items: readonly string[];
  adding: boolean;
  draft: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onDraft: (v: string) => void;
  onStartAdd: () => void;
  onAdd: () => void;
  onCloseAdd: () => void;
  onRemove: (i: number) => void;
}
export const IncludesBlock: React.FC<IncludesProps> = (p) => (
  <div className="ql6-pn" data-ql6="includes">
    <div className="ql6-ph"><h3 className="ql6-h ql6-pn-t">What it includes</h3></div>
    {p.items.length ? (
      <ol className="ql6-parts" data-ql6="parts">
        {p.items.map((it, i) => (
          <li key={`${i}:${it}`} data-ql6="part">
            <span>{it}</span>
            <button type="button" className="ql6-rm" data-ql6="part-rm" aria-label={`Remove ${it}`} onClick={() => p.onRemove(i)}>{I6.x}</button>
          </li>
        ))}
      </ol>
    ) : <p className="ql6-none" data-ql6="parts-none">{NOTHING_NOTED}</p>}
    {p.adding ? (
      <div className="ql6-addrow" data-ql6="part-add-row">
        <input ref={p.inputRef} type="text" data-ql6="part-input" placeholder="e.g. Opens with the hook" aria-label="Add something this letter includes" maxLength={2000}
          value={p.draft} onChange={(e) => p.onDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); p.onAdd(); }
          }} />
        <button type="button" className="sp-btn sp-btn--line ql6-b2" data-ql6="part-add" onClick={p.onAdd}>Add</button>
      </div>
    ) : <button type="button" className="ql6-lnk" data-ql6="part-start" onClick={p.onStartAdd}>+ Add to the list</button>}
  </div>
);

export interface CompOptionV6 { key: string; title: string; media?: CompTitle["media"] }
/** loading, at the final sizes: three list rows and the desk */
export const WorkspaceSkeleton: React.FC = () => (
  <div className="ql6-dk" data-ql6="skeleton" aria-busy="true" aria-label="Loading your letters">
    <div className="ql6-tray">{[0, 1, 2].map((i) => <div key={i} className="ql6-vr is-sk"><span className="ql6-li" /><span className="ql6-sk" /></div>)}</div>
    <section className="ql7-desk sp-rc"><div className="ql7-in sp-rc-in"><div className="ql7-band"><span className="ql6-li" /><span className="ql6-sk" /></div><div className="ql7-dab ql7-sk-body" /></div></section>
  </div>
);
