/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FIRST DAYS v1 · PHASE 4 — SET-UP ON THE TO-DO LIST (ref design-refs/dashboard-first-days-v1.html, `todoPage`).
 *
 * The "Setting up" pile and its desk. ⚠️ DERIVED, NEVER STORED: the rows are `lib/setUp`'s `setUpRows`, the same call the
 * Dashboard makes, so both pages show the same steps in the same order (fd1SetUpLocks.test.tsx). A step is not a task:
 * no tick, no snooze, no delete, and the Tasks badge (`todoBadgeCount`) never counts one.
 *
 *   SetUpPile   always the last pile: a pale blue head ("{n} Setting up", "{n} of 5 done" on the right), then a row per
 *               step left — glyph disc, the deed, "Setting up" beneath, and a chip naming where it is done. The open row
 *               takes the navy edge.
 *   WsSetUpDesk the navy band ("Setting up", "{n} of 5 done", "{i}/{n}"); the hawk, the deed as the headline (first word
 *               rust, typewriter) and the note; the five steps as a line (done ones filled, this one ringed); the step's
 *               parts (`setUpParts`); "Once that's in: …"; and the foot, "Hide setting up" left, "{n} more after this" /
 *               "Last one" right. ⚠️ EVERY BUTTON OPENS AN EXISTING FLOW; NOTHING ON THE DESK WRITES. Hide is the one
 *               preference write, and it is the page's (`onHide`), not the desk's.
 */
import React from "react";
import { gsCopy, type GsKey, type StartPath } from "../../../lib/dashFirstVisit";
import {
  SETUP_HIDE_DESK, SETUP_WORD, doneOfFive, lowerFirst, setUpParts, setUpWhere,
  type SetUpGo, type SetUpPartsCtx, type SetUpRow,
} from "../../../lib/setUp";
import { MENTOR } from "./WsDeskParts";
import { SetUpGoLabel } from "../../shared/SetUpGoLabel";
import "./todoSetUp.css";


const Ring: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);

export const setUpMoreAfter = (left: number): string => (left > 1 ? `${left - 1} more after this` : "Last one");
export const SETUP_THEN_LEAD = "Once that's in:";

export const SetUpPile: React.FC<{
  rows: readonly SetUpRow[];
  path: StartPath | null;
  /** the step whose desk is open (the navy edge), or null */
  open: GsKey | null;
  onOpen: (k: GsKey) => void;
}> = ({ rows, path, open, onOpen }) => {
  const left = rows.filter((r) => !r.done);
  const done = rows.length - left.length;
  if (!left.length) return null;
  return (
    <section className="tjl-tray tsu-pile" data-tsu="pile" data-n={left.length}>
      <div className="tsu-gh" data-tsu="head">
        <b>{left.length}</b><span>{SETUP_WORD}</span><small data-tsu="done">{doneOfFive(done)}</small>
      </div>
      {left.map((r) => {
        const c = gsCopy(r.key, path);
        const on = open === r.key;
        return (
          <div key={r.key} className="tws-ti tsu-row" role="button" tabIndex={0} data-tsu="row" data-key={r.key} aria-current={on ? "true" : undefined}
            onClick={() => onOpen(r.key)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(r.key); } }} title={c.deed}>
            <span className="tsu-gd" aria-hidden="true"><Ring /></span>
            <span className="tws-tx"><b>{c.deed}</b><span>{SETUP_WORD}</span></span>
            <span className="tsu-chip" data-tsu="chip"><SetUpGoLabel label={setUpWhere(r.key, path)} /></span>
          </div>
        );
      })}
    </section>
  );
};

export const WsSetUpDesk: React.FC<{
  rows: readonly SetUpRow[];
  path: StartPath | null;
  step: GsKey;
  ctx: SetUpPartsCtx;
  onGo: (go: SetUpGo) => void;
  onHide: (() => void) | null;
}> = ({ rows, path, step, ctx, onGo, onHide }) => {
  const left = rows.filter((r) => !r.done);
  const done = rows.length - left.length;
  const pos = left.findIndex((r) => r.key === step) + 1;
  const c = gsCopy(step, path);
  const [w1, ...wr] = c.deed.split(" ");
  const P = setUpParts(step, ctx);
  const nxt = P.parts.findIndex((p) => !p.ok);
  return (
    <div className="tsu-desk" data-tsu="desk" data-key={step}>
      <div className="tsu-dh" data-tsu="band">
        <h3>{SETUP_WORD}</h3><i data-tsu="band-done">{doneOfFive(done)}</i><span className="tsu-pos" data-tsu="pos">{pos}/{left.length}</span>
      </div>
      <div className="tsu-db">
        <div className="tsu-dhead">
          <img src={MENTOR} alt="" draggable={false} />
          <div>
            <h4 data-tsu="headline"><em>{w1}</em> {wr.join(" ")}</h4>
            <p data-tsu="note">{c.note}</p>
          </div>
        </div>
        <ol className="tsu-five" data-tsu="five" aria-label={`${SETUP_WORD}: ${doneOfFive(done)}`}>
          {rows.map((r) => (
            <li key={r.key} className={r.done ? "is-done" : r.key === step ? "is-cur" : undefined} data-key={r.key} data-state={r.done ? "done" : r.key === step ? "cur" : "todo"}>
              {gsCopy(r.key, path).deed}
            </li>
          ))}
        </ol>
        <p className="tsu-dq" data-tsu="q">{P.q}</p>
        <div className="tsu-parts" data-tsu="parts" data-kind={P.kind}>
          {P.parts.map((p, i) => {
            const isNext = i === nxt;
            return (
              <React.Fragment key={p.id}>
                {P.kind === "doors" && i > 0 ? <span className="tsu-or">or</span> : null}
                <div className={`tsu-part${p.ok ? " is-ok" : isNext ? " is-next" : ""}`} data-tsu="part" data-id={p.id} data-ok={p.ok ? "1" : "0"}>
                  {p.disc ? <span className="tsu-disc" aria-hidden="true">{p.disc}</span> : <span className="tsu-mk" aria-hidden="true">{p.ok || P.kind === "doors" ? "" : i + 1}</span>}
                  <span className="tsu-tx"><b>{p.title}</b>{p.sub ? <span>{p.sub}</span> : null}</span>
                  {p.ok
                    ? (p.open ? <button type="button" className="tsu-lnk" data-tsu="open" onClick={() => onGo(p.open!)}>Open</button> : null)
                    : <button type="button" className={isNext ? "tsu-btn" : "tsu-btn2"} data-tsu="go" data-filled={isNext ? "1" : "0"} onClick={() => onGo(p.go)}>{isNext ? <SetUpGoLabel label={p.btn} /> : p.btn}</button>}
                </div>
              </React.Fragment>
            );
          })}
        </div>
        <p className="tsu-then" data-tsu="then"><span aria-hidden="true">→</span><span><b>{SETUP_THEN_LEAD}</b> {lowerFirst(P.then)}</span></p>
      </div>
      <div className="tsu-df" data-tsu="foot">
        {onHide ? <button type="button" data-tsu="hide" onClick={onHide}>{SETUP_HIDE_DESK}</button> : null}
        <i data-tsu="more">{setUpMoreAfter(left.length)}</i>
      </div>
    </div>
  );
};
