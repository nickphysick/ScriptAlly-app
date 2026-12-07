/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v62's piece pickers, MOVED unchanged out of Pk62Open (deleted in v63, 7 Dec) so v63's open package
 * can open them: the radio list under a piece (one option per line; choosing saves at once and closes it; "+ Write or
 * paste a new …"; the put-away ones on request), and the "+ Add one" field for a new extra.
 */
import React, { useEffect, useRef, useState } from "react";
import type { Piece } from "./usePk62";

export type StepKey = "let" | "ver" | "syn";
const LABEL: Record<StepKey | "ext", string> = { let: "Query letter", ver: "Sample", syn: "Synopsis", ext: "Other extras" };
const NEW_LINK: Record<StepKey, string> = { let: "+ Write or paste a new query letter", ver: "+ Save a new version", syn: "+ Write or paste a new synopsis" };

/** A radio list under a row: arrow keys move between the options, as a radio group does. */
export const Options: React.FC<{ k: StepKey; items: Piece[]; chosen: string | null; onPick: (id: string) => void; onNone?: () => void; onNew: () => void; away?: Piece[]; onOpenAway?: (id: string) => void }> = ({ k, items, chosen, onPick, onNone, onNew, away = [], onOpenAway }) => {
  const box = useRef<HTMLDivElement | null>(null);
  const [showAway, setShowAway] = useState(false);
  useEffect(() => {
    (box.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ?? box.current?.querySelector<HTMLElement>('[role="radio"]'))?.focus();
  }, []);
  const onKey = (e: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    const all = [...(box.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])];
    const i = all.indexOf(document.activeElement as HTMLElement);
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    all[(i + step + all.length) % all.length]?.focus();
  };
  const sel = items.some((x) => x.id === chosen) ? chosen : null;
  return (
    <div className="k62-opts" data-pk62-opts={k}>
      {items.length ? (
        <div className="k62-opts-g" role="radiogroup" aria-label={LABEL[k]} ref={box} onKeyDown={onKey}>
          {items.map((x, n) => (
            <button key={x.id} type="button" role="radio" aria-checked={x.id === sel} tabIndex={x.id === sel || (!sel && n === 0) ? 0 : -1}
              className="k62-chk" data-pk62-option={x.id} onClick={() => onPick(x.id)}>
              <span><b>{x.name}</b>{x.desc ? <em>{x.desc}</em> : null}</span><i aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
      <p className="k62-opts-f">
        {onNone ? <button type="button" className="k62-go" data-pk62="no-synopsis" onClick={onNone}>Send no synopsis</button> : null}
        <button type="button" className="k62-go k62-go-q" data-pk62={`new-${k}`} onClick={onNew}>{NEW_LINK[k]}</button>
        {away.length && onOpenAway ? <button type="button" className="k62-go k62-go-q" aria-expanded={showAway} data-pk62={`away-${k}`} onClick={() => setShowAway((v) => !v)}>{showAway ? "Hide put away" : `Put away (${away.length})`}</button> : null}
      </p>
      {/* ⚠️ A PUT-AWAY MATERIAL STILL HAS A WAY BACK: Open opens its drawer, which offers "Bring it back" */}
      {showAway && onOpenAway ? (
        <ul className="k62-away" data-pk62={`away-list-${k}`}>
          {away.map((x) => <li key={x.id}><span><b>{x.name}</b><small>Put away</small></span><button type="button" className="k62-go" onClick={() => onOpenAway(x.id)}>Open</button></li>)}
        </ul>
      ) : null}
    </div>
  );
};

export const AddExtra: React.FC<{ onAdd: (name: string) => Promise<void> }> = ({ onAdd }) => {
  const [on, setOn] = useState(false);
  const [v, setV] = useState("");
  const ref = useRef<HTMLInputElement | null>(null);
  useEffect(() => { if (on) ref.current?.focus(); }, [on]);
  if (!on) return <button type="button" className="k62-tag k62-tag-add" data-pk62="extra-add" onClick={() => setOn(true)}>+ Add one</button>;
  const done = async () => { const n = v.trim(); setOn(false); setV(""); if (n) await onAdd(n); };
  return (
    <input ref={ref} className="k62-tag-in" aria-label="Name of the extra" placeholder="e.g. Author bio" value={v}
      onChange={(e) => setV(e.target.value)} onBlur={() => void done()}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void done(); } if (e.key === "Escape") { e.stopPropagation(); setOn(false); setV(""); } }} />
  );
};

