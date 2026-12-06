/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7 (6 Dec; design-refs/query-letters-v7: `desk()`, `actions()`, `seg2()`, `body()`, `comps()`, `lfile()`)
 * — THE OPEN LETTER, BUILT FROM THE DASHBOARD'S PARTS. The two-column desk of v6 is retired. One card:
 *   - the frame: the app's rim and hairline frame (`.sp-rc` › `.sp-rc-in`, primitives.css: the Dashboard card's white
 *     frame and inner panel, `--sp-rc-*`);
 *   - the band: navy, as the Dashboard's chart card ("{n} active queries"): the letter icon in a cream disc, the name in
 *     cream typewriter, the in-use pill or "Use for new queries", then at the right the segmented control (the chart
 *     card's `.d22-tog`, values copied: it is markup inside Dash2Active, not a component) and Rename / Retire;
 *   - "The letter": three small banded cards (What it includes, blue-grey as "With you"; Comps it mentions and
 *     Attachments, sand as "Expected back"); "Results": DeskResultsV7.
 *
 * ⚠️ NOTHING HERE WRITES. The page hands in every action; every write goes through the existing writers.
 * ⚠️ A SENT LETTER WITH NO COMPS RECORDED accepts ONE save (db.updateVersion's guard, comps v25): adding opens the library
 *    as a multi-select with ticks and "Save comps", and nothing is written until Save. Escape or clicking away discards.
 */
import React from "react";
import type { CompTitle } from "../../../types";
import { I6, LetterDisc6, UsePill, type CompOptionV6, type RenameState } from "../v6/LettersV6";

export type LetterTab = "letter" | "results";
export const TAB_LABEL: Record<LetterTab, string> = { letter: "The letter", results: "Results" };
const TABS: readonly LetterTab[] = ["letter", "results"];

/* ══ the band ══════════════════════════════════════════════════════════════════════════════════════════════════════ */
export interface LetterBandProps {
  name: string;
  inUse: boolean;
  tab: LetterTab;
  rename: RenameState | null;
  penRef: React.RefObject<HTMLButtonElement | null>;
  onTab: (t: LetterTab) => void;
  onUse: () => void;
  onRenameStart: () => void;
  onRenameChange: (value: string) => void;
  onRenameSave: () => void;
  onRenameCancel: () => void;
  onRetire: () => void;
}

/** the chart card's segmented control (values copied from dash2Active.css `.d22-tog`), two choices */
export const LetterSeg: React.FC<{ name: string; tab: LetterTab; onTab: (t: LetterTab) => void }> = ({ name, tab, onTab }) => (
  <span className="ql7-tog" role="tablist" aria-label={name} data-ql7="seg">
    {TABS.map((t) => (
      <button key={t} type="button" role="tab" aria-selected={tab === t} data-ql7="seg-b" data-t={t} onClick={() => onTab(t)}>{TAB_LABEL[t]}</button>
    ))}
  </span>
);

export const LetterBand: React.FC<LetterBandProps> = (p) => (
  <div className="ql7-band" data-ql7="band">
    <LetterDisc6 inUse={p.inUse} />
    {p.rename ? (
      <span className="ql6-rn" data-ql6="rename">
        <input className="ql7-name ql6-rn-in" data-ql6="rename-input" aria-label="Letter name" autoFocus maxLength={40} value={p.rename.value}
          aria-invalid={p.rename.err ? true : undefined} aria-describedby={p.rename.err ? "ql7-rn-err" : undefined}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => p.onRenameChange(e.target.value)}
          onKeyDown={(e) => {
            /* Escape is the page's layer (escapeStack listens in the capture phase) */
            if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); p.onRenameSave(); }
          }} />
        <button type="button" className="ql7-ia ql7-ok" data-ql6="rename-ok" data-tip="Save" aria-label="Save the name" onClick={p.onRenameSave}>{I6.check}</button>
        <button type="button" className="ql7-ia" data-ql6="rename-no" data-tip="Cancel" aria-label="Cancel" onClick={p.onRenameCancel}>{I6.x}</button>
        {p.rename.err ? <span className="ql7-rn-err" id="ql7-rn-err" role="alert" data-ql6="rename-err">{p.rename.err}</span> : null}
      </span>
    ) : <h2 className="ql7-name" data-ql6="desk-name">{p.name}</h2>}
    {p.rename ? null : p.inUse
      ? <UsePill long />
      : <button type="button" className="ql7-b1" data-ql6="use" onClick={p.onUse}>Use for new queries</button>}
    <span className="ql7-sp" />
    {p.rename ? null : (<>
      <LetterSeg name={p.name} tab={p.tab} onTab={p.onTab} />
      <button ref={p.penRef} type="button" className="ql7-ia" data-ql6="rename-pen" data-tip="Rename" aria-label="Rename" onClick={p.onRenameStart}>{I6.pen}</button>
      {p.inUse ? null : <button type="button" className="ql7-ia" data-ql6="retire" data-tip="Retire this letter" aria-label="Retire this letter" onClick={p.onRetire}>{I6.box}</button>}
    </>)}
  </div>
);

/* ══ "Comps it mentions" ══════════════════════════════════════════════════════════════════════════════════════════ */
export const NO_COMPS = "This letter doesn’t mention any comps yet.";
export const COMPS_FIXED = "Comps are fixed once a letter has gone out.";
export const COMPS_ONCE = "You can't change these once saved, because this letter has already gone out.";

export interface CompsV7Props {
  named: readonly CompTitle[];
  /** recorded and gone out: chips without crosses, nothing to add */
  fixed: boolean;
  /** gone out with nothing recorded: one save, picked as a multi-select */
  once: boolean;
  options: readonly CompOptionV6[];
  popOpen: boolean;
  /** the multi-select's ticks (keys), held by the page until Save */
  ticked: ReadonlySet<string>;
  popRef: React.RefObject<HTMLDivElement | null>;
  addRef: React.RefObject<HTMLButtonElement | null>;
  onTogglePop: () => void;
  onPick: (key: string) => void;
  onTick: (key: string) => void;
  onSaveTicked: () => void;
  onRemove: (id: string) => void;
}
const compIcon = (m: CompTitle["media"]) => (m === "tv" ? I6.tv : I6.book);
export const CompsBlockV7: React.FC<CompsV7Props> = (p) => {
  const canAdd = !p.fixed && p.options.length > 0;
  return (
    <div className="ql6-pn ql7-card ql6-cps" data-ql6="comps" data-ql7="card" data-band="sand" data-once={p.once ? "true" : undefined} data-fixed={p.fixed ? "true" : undefined}>
      <div className="ql6-ph ql7-ph"><h3 className="ql6-h ql6-pn-t">Comps it mentions</h3>{p.named.length ? <span data-ql6="comps-count">{p.named.length}</span> : null}</div>
      {p.named.length ? null : <p className="ql6-none" data-ql6="comps-none">{NO_COMPS}</p>}
      {p.named.length || canAdd ? (
        <div className="ql6-chs" data-ql6="chips">
          {p.named.map((c) => (
            <span key={c.id ?? c.title} className="ql6-ch" data-ql6="chip">
              {compIcon(c.media)}<span>{c.title}</span>
              {p.fixed || p.once ? null : <button type="button" className="ql6-rm" data-ql6="chip-rm" aria-label={`Remove ${c.title}`} onClick={() => c.id && p.onRemove(c.id)}>{I6.x}</button>}
            </span>
          ))}
          {canAdd ? (
            <button ref={p.addRef} type="button" className="ql6-ch ql6-ch-add" data-ql6="comp-add" aria-expanded={p.popOpen} aria-haspopup="true" onClick={p.onTogglePop}>+ Add a comp</button>
          ) : null}
        </div>
      ) : null}
      {p.fixed ? <p className="ql6-fixed" data-ql6="comps-fixed">{COMPS_FIXED}</p> : null}
      {p.popOpen && canAdd ? (
        p.once ? (
          <div ref={p.popRef} className="ql6-pop ql7-multi" role="group" aria-label="Comps from your library" data-ql6="comp-pop" data-ql7="multi">
            <p>From your library</p>
            {p.options.map((c) => {
              const on = p.ticked.has(c.key);
              return (
                <button key={c.key} type="button" role="checkbox" aria-checked={on} data-ql7="tick" data-key={c.key} onClick={() => p.onTick(c.key)}>
                  <span className={`ql7-tk${on ? " on" : ""}`} aria-hidden="true">{I6.check}</span>{compIcon(c.media)}<span className="ql7-tt">{c.title}</span>
                </button>
              );
            })}
            <p className="ql7-once" data-ql7="once">{COMPS_ONCE}</p>
            <div className="ql7-multi-f">
              <button type="button" className="ql7-save" data-ql7="save-comps" disabled={!p.ticked.size} onClick={p.onSaveTicked}>Save comps</button>
            </div>
          </div>
        ) : (
          <div ref={p.popRef} className="ql6-pop" role="group" aria-label="Comps from your library" data-ql6="comp-pop">
            <p>From your library</p>
            {p.options.map((c) => (
              <button key={c.key} type="button" data-ql6="comp-pick" onClick={() => p.onPick(c.key)}>{compIcon(c.media)}{c.title}</button>
            ))}
          </div>
        )
      ) : null}
    </div>
  );
};

/* ══ "Attachments" (v6's "The letter itself" under its new name; same single file, same fields) ══════════════════ */
export const LetterFileBlockV7: React.FC<{ file: string | null; at: string | null; onAttach: () => void; onRemove: () => void }> = ({ file, at, onAttach, onRemove }) => (
  <div className="ql6-pn ql7-card" data-ql6="letter-file" data-ql7="card" data-band="sand">
    <div className="ql6-ph ql7-ph"><h3 className="ql6-h ql6-pn-t">Attachments</h3></div>
    {file ? (<>
      <div className="ql6-lf" data-ql6="lf">
        <span className="ql6-lf-i">{I6.file}</span>
        <div><b data-ql6="lf-name">{file}</b>{at ? <em data-ql6="lf-at">Attached {at}</em> : null}</div>
        <button type="button" className="ql6-rm" data-ql6="lf-rm" aria-label={`Remove ${file}`} onClick={onRemove}>{I6.x}</button>
      </div>
      <button type="button" className="ql6-lnk" data-ql6="lf-replace" onClick={onAttach}>Replace it</button>
    </>) : (
      <button type="button" className="ql6-lf ql6-lf-add" data-ql6="lf-add" onClick={onAttach}>
        <span className="ql6-lf-i">{I6.clip}</span>
        <span><b>Attach a copy of this letter</b><em>Word or PDF, so it&rsquo;s here when you need it</em></span>
      </button>
    )}
  </div>
);
