/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the page's Pick them journey (design-refs/versions-v7 `pickThem`, screen 09; v8 retired the New version
 * panel for the Making changes card; v9 brought it back as v9/V9NewVersion, which shares this file's Shell) in Query
 * letters v5's journey panel: `JourneyPanel` (imported) around a COPY of letters/v5/LetterJourneys' page-local `Shell`
 * and `useLeave` (the hawk head, the two-line heading, the "Leave without saving?" strip and its shake). They are not
 * exported there, and letters/ is not edited, so they are copied here unchanged but for their data attribute.
 *
 * ⚠️ NOTHING HERE WRITES. The page hands in `onSave`, which calls lib/bookVersions and db.writeVersionChange (one batch,
 *    Undo is the snapshot).
 */
import React, { useRef, useState } from "react";
import type { Agent, Query } from "../../../types";
import { dayOfStored, laterBy, savedBy, type VersionsModel } from "../../../lib/versionsV2";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { FlowHead } from "../../shared/FlowHead";
import { ARCHIVIST } from "../../queries/centre/QcRespondStages";
import { StagePill } from "../../letters/v5/LettersV5";
import { agentLine, shortDay } from "../v2Bits";
import { Disc } from "./V7Parts";

/* ══ the journey shell — COPIED from letters/v5/LetterJourneys.tsx (`Shell`, `useLeave`) ═══════════════════════════ */
export const Shell: React.FC<{
  /** h2: the blush second line; Versions v15 drops it from the New version panel (absent: one heading line) */
  h1: string; h2?: string; data: string; leaveAsk: boolean; onX: () => void; onKeep: () => void; onLeave: () => void;
  shakeRef: React.RefObject<HTMLDivElement | null>; foot: React.ReactNode; children: React.ReactNode;
}> = (p) => (
  <div ref={p.shakeRef} className="laq ql5j ql5s v7j" data-vv7j={p.data}>
    <div className="laq-in">
      <div className="laq-top">
        <FlowHead title={p.h2 ? <>{p.h1}<span className="is-c br" data-vv7j="head-2">{p.h2}</span></> : p.h1} titleKey={`${p.h1}|${p.h2 ?? ""}`}
          mark={<img className="flh-m ql5j-art" src={ARCHIVIST} alt="" width={52} height={52} />}
          onClose={p.onX} data={{ "data-vv7j": "head" }} closeData={{ "data-vv7j": "close" }} />
      </div>
      <div className="laq-sb ql5j-sb" data-vv7j="body">{p.children}</div>
      {p.leaveAsk ? (
        <div className="laq-cf is-leave ql5j-leave" data-vv7j="leave" role="alertdialog" aria-label="Leave without saving?">
          <span className="laq-lv"><b>Leave without saving?</b></span>
          <span className="laq-sp" />
          <button type="button" className="laq-lnk" data-vv7j="keep" autoFocus onClick={p.onKeep}>Keep going</button>
          <button type="button" className="laq-btn is-ghost is-sm" data-vv7j="discard" onClick={p.onLeave}>Leave it</button>
        </div>
      ) : null}
      <div className="laq-cf ql5j-cf" data-vv7j="foot">{p.foot}</div>
    </div>
  </div>
);

export function useLeave(dirty: boolean, onClose: () => void) {
  const [ask, setAsk] = useState(false);
  const shakeRef = useRef<HTMLDivElement>(null);
  const shake = () => {
    const el = shakeRef.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: "none" }, { transform: "translateX(-6px)", offset: 0.2 }, { transform: "translateX(5px)", offset: 0.5 }, { transform: "translateX(-2px)", offset: 0.8 }, { transform: "none" }], { duration: 320 });
  };
  const tryClose = () => { if (!dirty) { onClose(); return; } setAsk(true); shake(); };
  return { ask, setAsk, tryClose, shakeRef };
}

/* ══ Pick them ══════════════════════════════════════════════════════════════════════════════════════════════════ */
export const PickThemPanel: React.FC<{
  m: VersionsModel;
  agents: Map<string, Agent>;
  onSave: (choice: ReadonlyMap<string, string>) => Promise<boolean>;
  onClose: () => void;
}> = ({ m, agents, onSave, onClose }) => {
  /* the rows as they stood when the panel opened */
  const [rows] = useState<Query[]>(() => [...m.unrecorded]);
  const [choice, setChoice] = useState<ReadonlyMap<string, string>>(new Map());
  const [busy, setBusy] = useState(false);
  const k = choice.size;
  const { ask, setAsk, tryClose, shakeRef } = useLeave(k > 0, onClose);
  useEscapeLayer(true, () => { if (ask) setAsk(false); else tryClose(); }, ESC_LEVEL.drawer);
  const pick = (qid: string, vid: string) => setChoice((c) => { const n = new Map(c); if (n.get(qid) === vid) n.delete(qid); else n.set(qid, vid); return n; });
  const save = async () => {
    if (!k || busy) return;
    setBusy(true);
    try { if (await onSave(choice)) onClose(); } finally { setBusy(false); }
  };
  const n = rows.length;
  return (
    <Shell h1="Which version went?" h2={n === 1 ? "1 query to place." : `${n} queries to place.`} data="pick" leaveAsk={ask} shakeRef={shakeRef}
      onX={tryClose} onKeep={() => setAsk(false)} onLeave={onClose}
      foot={<>
        <button type="button" className="laq-lnk" data-vv7j="cancel" onClick={tryClose}>Cancel</button>
        <span className="laq-sp" />
        <button type="button" className="laq-btn" data-vv7j="save" disabled={!k || busy} onClick={() => void save()}>{k ? `Save ${k} ${k === 1 ? "pick" : "picks"}` : "Save"}</button>
      </>}>
      <div className="ql5j-pk" data-vv7j="rows">
        {rows.map((q) => {
          const a = agentLine(q, agents);
          const day = dayOfStored(q.dateSent);
          const chosen = choice.get(q.id) ?? null;
          const cv = chosen ? m.versions.find((v) => v.id === chosen) ?? null : null;
          const late = !!cv && !!day && !savedBy(cv, day);
          return (
            <div key={q.id} className={`ql5j-pkr${chosen ? " on" : ""}`} data-vv7j="row" data-id={q.id} data-day={day ?? ""}>
              <div className="ql5j-pkt">
                <span className="ql5-qi" style={{ width: 40, height: 40 }} aria-hidden="true">{a.initials}</span>
                <span className="ql5j-pkn"><b>{a.name}</b><em>{[a.agency, day ? `queried ${shortDay(day)}` : ""].filter(Boolean).join(" · ")}</em></span>
                <StagePill status={q.status} />
              </div>
              <div className="ql5-cpick" role="group" aria-label={`Which version went to ${a.name}`}>
                {m.live.map((v) => (
                  <button key={v.id} type="button" className="ql5-cp v7j-cp" aria-pressed={chosen === v.id} data-vv7j="chip" data-id={v.id} onClick={() => pick(q.id, v.id)}>
                    <Disc v={v} size="xs" />{v.name}
                  </button>
                ))}
              </div>
              {late && cv && day ? <p className="v7j-late" role="status" data-vv7j="late">Are you sure? This version was saved {laterBy(cv.createdDate, day)} after you sent the query to {a.name}.</p> : null}
            </div>
          );
        })}
      </div>
    </Shell>
  );
};
