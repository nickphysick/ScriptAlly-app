/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 §3: a comp's card in the library (the ref's `.ct`, `tile()`): the small cover top left; the
 * title, author · year and the "In your current letter" pill beside it; "Shares x of y" with its chevron; the verdict;
 * a dashed rule; where it is used. The navy postmark sits top right on a ranked comp.
 *
 * ⚠️ THE TITLE IS THE REAL BUTTON AND ITS HIT AREA COVERS THE CARD (`.cp46-open::after`, inset 0). "Shares x of y" and
 *    "Add details →" sit above it (z-index 1), so they are their own targets.
 * ⚠️ THE PILLS ARE FOLDED AWAY ON LOAD and not in the DOM until "Shares x of y" is clicked (per card); the key row
 *    comes first, then the shares by heading in compMatch's order.
 * ⚠️ EVERY FIGURE IS compMatch's AND THE ROW'S: nothing here counts or decides.
 *
 * v51 (design-refs/comps-v51/): a white card with a warm 1px edge; the cover (84 × 126, or the typed jacket) top left;
 * across the top 170px a wash — an enlarged, heavily blurred copy of the cover (`Wash51`), aria-hidden, under the
 * content and taking no clicks; the share meter beside "Shares x of y" (`Meter51`, aria-hidden: the words say it);
 * "Add details →" a small navy button; a solid rule above the usage line.
 */
import React from "react";
import type { CompRow } from "../../../lib/compsLibrary";
import { verdictWords, type CompMatch } from "../../../lib/compMatch";
import { READY_AT, compRate, shelfWhere } from "../../../lib/compsShelf";
import { CheckBox46, Chevron46, Cover46, Meter51, NoBox46, Postmark46, StatusMark46, Wash51 } from "./marks46";

export const CURRENT_PILL = "In your current letter";

/** The verdict line: its mark, then its words (rec is the one in bold). */
export const Verdict46: React.FC<{ m: CompMatch; className?: string }> = ({ m, className }) => (
  <span className={`cp46-vd${m.status === "rec" ? " is-rec" : ""}${className ? ` ${className}` : ""}`} data-cp="verdict" data-status={m.status}>
    <StatusMark46 status={m.status} />{verdictWords(m)}
  </span>
);

/** The pills: the key row (solid navy, or outlined with a dash when a check fails), then a white pill per share. */
export const Pills46: React.FC<{ m: CompMatch }> = ({ m }) => (
  <>
    {m.keyPills.length ? (
      <span className="cp46-chips is-key" data-cp="key-pills">
        {m.keyPills.map((p) => (
          <span key={p.k} className={`cp46-chip is-key${p.ok ? "" : " is-no"}`} data-cp="key-pill" data-k={p.k} data-ok={p.ok ? "1" : "0"}>
            {p.ok ? <CheckBox46 /> : <NoBox46 />}{p.label}
          </span>
        ))}
      </span>
    ) : null}
    {m.sharePills.length ? (
      <span className="cp46-chips" data-cp="share-pills">
        {m.sharePills.map((p) => <span key={p.k} className="cp46-chip" data-cp="share-pill" data-k={p.k}><CheckBox46 />{p.label}</span>)}
      </span>
    ) : null}
  </>
);

/** "Shares x of y" — a toggle that unfolds the pills, or plain words when it shares nothing. v51: on a card, the share
 *  meter sits at the right of the same row (`meter`). */
export const Shares46: React.FC<{ m: CompMatch; open: boolean; onToggle: () => void; probe?: string; meter?: boolean }> = ({ m, open, onToggle, probe = "shares", meter }) => (
  <span className="cp46-m" data-cp="shares-line">
    {meter ? <span className="cp51-ct-pp"><Meter51 items={m.items} /></span> : null}
    {m.n ? (
      <button type="button" className="cp46-sht" data-cp={probe} aria-expanded={open} onClick={onToggle}>
        <span>Shares <b data-cp="shares-n">{m.n} of {m.of}</b></span><Chevron46 />
      </button>
    ) : (
      <span className="cp46-sh0" data-cp={probe}>Shares <b data-cp="shares-n">0 of {m.of}</b></span>
    )}
    {open && m.n ? <Pills46 m={m} /> : null}
  </span>
);

/** Where it is used: the card's foot. */
export function footOf(r: CompRow): React.ReactNode {
  const w = shelfWhere(r.where);
  if (w === "sent") {
    const q = r.queries.length;
    return q >= READY_AT
      ? <><b>{r.askedForMore} of {q}</b> agents asked for more</>
      : <>Sent to <b>{q}</b> {q === 1 ? "agent" : "agents"} so far</>;
  }
  return w === "draft" ? "In a draft letter" : "Not used yet";
}

export const CompCard46: React.FC<{
  row: CompRow;
  m: CompMatch;
  /** the current letter names it */
  current: boolean;
  /** grouped by where it's used: the group heading already says so, so the pill is not drawn */
  hideCurrentPill: boolean;
  pillsOpen: boolean;
  onTogglePills: () => void;
  onOpen: () => void;
  onFix: () => void;
}> = ({ row, m, current, hideCurrentPill, pillsOpen, onTogglePills, onOpen, onFix }) => {
  const c = row.comp;
  const ranked = row.queries.length >= READY_AT;
  return (
    <div className="cp46-ct" data-cp="card" data-key={row.key} data-status={m.status} data-kind={row.kind}>
      <Wash51 url={c.coverUrl} kind={row.kind} title={c.title} author={c.author} />
      {ranked ? <Postmark46 pct={compRate(row) ?? 0} className="is-card" /> : null}
      <div className="cp46-ct-top">
        <Cover46 url={c.coverUrl} kind={row.kind} title={c.title} author={c.author} />
        <div className="cp46-ct-tx">
          <button type="button" className="cp46-ct-n cp46-open" data-cp="card-open" data-cx-key={`card:${row.key}`} onClick={onOpen}>{c.title}</button>
          <span className="cp46-ct-b" data-cp="card-by">{[c.author?.trim(), c.year ? String(c.year) : ""].filter(Boolean).join(" · ")}</span>
          {current && !hideCurrentPill ? <span className="cp46-rowu" data-cp="card-current">{CURRENT_PILL}</span> : null}
        </div>
      </div>
      <Shares46 m={m} open={pillsOpen} onToggle={onTogglePills} meter />
      <Verdict46 m={m} />
      {m.status === "needs" ? <button type="button" className="cp46-go cp46-fix" data-cp="card-fix" onClick={onFix}>Add details →</button> : null}
      <span className="cp46-ct-f" data-cp="card-foot">{footOf(row)}</span>
    </div>
  );
};
