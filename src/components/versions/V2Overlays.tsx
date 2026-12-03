/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v2 — the explainer ("How it works"), the change-version picker and the modal shell that hosts them.
 * Versions v6 DELETED the version drawer (P8), its funnel, the drawer shell and the archive / delete confirm (S04, S05).
 * Versions v7 (2 Dec) DELETED the new / edit form (`VersionForm`), "Which version went?" (`Picker`'s assign mode), the
 * lineage diagram (`Lineage`, `outcomeLine`) and v6's map dialog: the journeys are v7/V7Journeys, on the Query letters
 * v5 panel, and the tree is on the page. Ruling 4 (3 Dec) brought `Picker`'s change mode and `PickRow` back.
 *
 * ⚠️ THEY PORTAL TO <body>, INSIDE A `.vv2` LAYER, because the page's stylesheet is scoped to `.vv2` and the ref's
 *    drawer and modals are children of its <body>. The layer carries the page's state attributes too.
 * ⚠️ NOTHING HERE WRITES. Every save is the page's, through lib/bookVersions and db.writeVersionChange, so its Undo is
 *    one snapshot.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useEscapeLayer, ESC_LEVEL } from "../../lib/escapeStack";
import type { Agent, Query } from "../../types";
import type { V2Version } from "../../lib/bookVersions";
import { laterBy, savedBy, type VersionsModel } from "../../lib/versionsV2";
import { Chevron, Num, XMark, agentLine, sentDay, shortDay } from "./v2Bits";

const EXPLAINER = "/images/versions/explainer-hawk.webp";

/* ══ the layer and the two shells ══════════════════════════════════════════════════════════════════════════ */

export const Layer: React.FC<{ attrs: Record<string, string>; children: React.ReactNode }> = ({ attrs, children }) =>
  /* no document while server-rendering (the render smoke): nothing over the page is open then anyway */
  typeof document === "undefined" ? null : createPortal(<div className="vv2" data-vv2="layer" {...attrs}>{children}</div>, document.body);

/** Focus the first `[data-first]` (else the close button) once open; give focus back to the opener on close. */
function useFocusLoop(open: boolean, root: React.RefObject<HTMLElement | null>, key: unknown) {
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => {
      const f = root.current?.querySelector<HTMLElement>("[data-first]") ?? root.current?.querySelector<HTMLElement>(".cx-x");
      f?.focus();
    }, 60);
    return () => { window.clearTimeout(t); const o = opener.current; if (o && document.contains(o)) requestAnimationFrame(() => o.focus()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key]);
}

export const ModalShell: React.FC<{ open: boolean; kind: "m" | "p"; onClose: () => void; children: React.ReactNode; vv?: string; k?: unknown }> = ({ open, kind, onClose, children, vv, k }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEscapeLayer(open, onClose, ESC_LEVEL.pageModal);
  useFocusLoop(open, ref, k);
  return (
    <div className={`cx-mdim${open ? " on" : ""}`} id={kind === "m" ? "cxMdim" : "cxPdim"} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={kind === "m" ? "cx-modal sm" : "cx-pk"} id={kind === "m" ? "cxModal" : "cxPk"} role="dialog" aria-modal="true"
        aria-labelledby={kind === "p" ? "cxPkT" : undefined} data-vv2={vv}>
        {open ? children : null}
      </div>
    </div>
  );
};

/* ══ "Which version went to {agent}?" — v2's Picker, change mode ══════════════════════════════════════════════════
 * Versions v7 deleted it (2 Dec) with "Which version went?" (now V7Journeys' Pick them); ruling 4 (3 Dec) brings the
 * change mode back, unchanged, for the swap button on the open version's query rows. The assign mode stays deleted:
 * Pick them replaced it. NOTHING HERE WRITES: `onSave` is the page's (one writeVersionChange batch, Toast + Undo). */

const PickRow: React.FC<{ i: number; q: Query; m: VersionsModel; agents: Map<string, Agent>; cur: string | null; open: boolean; onToggle: () => void; onPick: (id: string | null) => void }> = ({ i, q, m, agents, cur, open, onToggle, onPick }) => {
  const v = cur ? m.versions.find((x) => x.id === cur) ?? null : null;
  const sd = sentDay(q);
  const a = agentLine(q, agents);
  const list = [...m.live].sort((x, y) => y.num - x.num);
  const arch = [...m.archived].sort((x, y) => y.num - x.num);
  const yes = list.filter((x) => savedBy(x, sd)), no = list.filter((x) => !savedBy(x, sd));
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) (menu.current?.querySelector<HTMLElement>('[aria-selected="true"]') ?? menu.current?.querySelector<HTMLElement>(".vp-o"))?.focus(); }, [open]);
  const opt = (x: V2Version, ok: boolean) => (
    <button type="button" key={x.id} role="option" className="vp-o" aria-selected={x.id === cur} data-late={ok ? undefined : "1"} data-vv2="pick" onClick={() => onPick(x.id)}>
      <span className={`vl-n${x.id === m.inUse ? " on" : ""}`}><Num v={x} /></span>
      <span className="vp-ot"><b>{x.name}</b><small>{x.original ? "Your original manuscript" : `Saved ${shortDay(x.createdDate)}${ok || !sd ? "" : ` · ${laterBy(x.createdDate, sd)} later`}`}</small></span>
      {x.id === cur ? <i>✓</i> : null}
    </button>
  );
  return (
    <div className={`vp-row${open ? " open" : ""}`} data-vv2="pick-row">
      <span className="av">{a.initials}</span>
      <div className="vp-who"><b>{a.name}</b><small>{a.agency ? `${a.agency} · ` : ""}sent {shortDay(sd)}</small></div>
      <button type="button" className={`vp-b${v ? "" : " none"}`} data-vp={i} aria-haspopup="listbox" aria-expanded={open} onClick={onToggle} data-vv2="pick-trigger">
        {v ? <><span className={`vl-n${v.id === m.inUse ? " on" : ""}`}><Num v={v} /></span><span className="vp-t">{v.name}</span></> : <span className="vp-t">Not sure yet</span>}
        <Chevron />
      </button>
      {v && sd && !savedBy(v, sd) ? <p className="vp-w" role="status" data-vv2="late"><b>Are you sure?</b> {v.name} was saved {laterBy(v.createdDate, sd)} after you sent the query to {a.name}.</p> : null}
      {open ? (
        <div className="vp-m" role="listbox" aria-label={`Version sent to ${a.name}`} ref={menu}>
          {yes.map((x) => opt(x, true))}
          <button type="button" role="option" className="vp-o ns" aria-selected={!cur} onClick={() => onPick(null)}>
            <span className="vl-n">?</span><span className="vp-ot"><b>Not sure yet</b><small>Left out of the comparison for now</small></span>{!cur ? <i>✓</i> : null}
          </button>
          {no.length ? <><p className="vp-k">Saved after you sent this query</p>{no.map((x) => opt(x, false))}</> : null}
          {arch.length ? <><p className="vp-k">Archived</p>{arch.map((x) => opt(x, savedBy(x, sd)))}</> : null}
        </div>
      ) : null}
    </div>
  );
};

export const Picker: React.FC<{ q: Query; m: VersionsModel; agents: Map<string, Agent>; onClose: () => void; onSave: (picks: Map<string, string | null>) => void }> = ({ q, m, agents, onClose, onSave }) => {
  const [ch, setCh] = useState<Map<string, string | null>>(() => new Map([[q.id, m.resolved.get(q.id) ?? null]]));
  const [open, setOpen] = useState(0);
  const was = m.resolved.get(q.id) ?? null, cur = ch.get(q.id) ?? null;
  const wasV = was ? m.versions.find((x) => x.id === was) : null;
  const who = agentLine(q, agents).name;
  const same = cur === was;
  return (
    <>
      <div className="cx-ph"><div className="tx"><h3 id="cxPkT">Which version went to {who}?</h3><small>Now counted under {wasV ? (wasV.original ? "the original" : wasV.name) : "no version"}</small></div><button type="button" className="cx-x" aria-label="Close" onClick={onClose}><XMark /></button></div>
      <div className="vp-list"><PickRow i={0} q={q} m={m} agents={agents} cur={cur} open={open === 0} onToggle={() => setOpen(open === 0 ? -1 : 0)} onPick={(id) => { setCh(new Map([[q.id, id]])); setOpen(-1); }} /></div>
      <div className="cx-pf">
        <span className="cx-nt" id="mvN">{same ? "Pick the version that went." : cur ? `Moves to ${m.versions.find((x) => x.id === cur)?.name}.` : "It will stay out of the comparison."}</span>
        <button type="button" className="cx-b g" onClick={onClose}>Cancel</button>
        <button type="button" className="cx-b p" id="mvS" disabled={same} onClick={() => onSave(ch)} data-vv2="pick-save">Save</button>
      </div>
    </>
  );
};

/* ══ the explainer (the ref's `how`) ═══════════════════════════════════════════════════════════════════════ */

export const Explainer: React.FC<{ onClose: () => void; onNew: () => void }> = ({ onClose, onNew }) => (
  <>
    <button type="button" className="cx-x lt" aria-label="Close" onClick={onClose}><XMark /></button>
    <div className="cx-explain">
      <div className="cx-xart"><img alt="" src={EXPLAINER} /></div>
      <div>
        <h4>How version tracking works</h4>
        <p>Prologue first? Fast-paced opening? A version is the same story told a different way. Save one each time the opening changes, and QueryHawk tracks which one goes out with each query.</p>
        <ul>
          <li><i>1</i><span><b>Save a version</b> when you cut a prologue, reorder chapters or rewrite pages.</span></li>
          <li><i>2</i><span><b>Put it in a package</b> on Submission packages. New queries send what that package holds.</span></li>
          <li><i>3</i><span><b>See what’s landing.</b> Each version shows how often agents asked to read more.</span></li>
        </ul>
      </div>
      <div className="cx-xf">Once a version has gone out, its record is fixed. You can still rename it.<button type="button" className="cx-lnk" onClick={onNew}>Save a version</button></div>
    </div>
  </>
);
