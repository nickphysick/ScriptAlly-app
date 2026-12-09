/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v14 (8 Dec; design-refs/versions-v14 `qvHtml()`, screens 01, 03–09) — THE WORKSPACE CARD. One white card
 * of two panes: the list (316px, pale blue-grey, stays put and scrolls inside itself) and the open version (a sand
 * header that stays put, then four sections). One column below 1100px. Replaces Versions v11/v12's V11List, V11Open
 * and V11Archived (deleted in the same commit).
 *
 * ⚠️ EVERY FIGURE IS `versionFacts` (via `factsCounts`); the bars group the same counted queries by result
 *    (lib/queryLetters `resultGroupOf`, coloured by Packages' GROUP_STAGE). Nothing is counted twice or anew.
 * ⚠️ THE HAWK IS A CHILD OF THE CARD, NOT OF THE HEADER: it scrolls away while the header sticks, and nothing in the card
 *    moves it. It is flipped in CSS (`scaleX(-1)`), never with a flipped file. Hidden below 1100px.
 * ⚠️ THE ARCHIVED TAB IS READ-ONLY: an "Archived" pill, "Bring back" the only button, no "+ Add a change", no remove on
 *    changes, no change-version button, "Started from" plain text.
 * ⚠️ NOTHING HERE WRITES. The page hands in every action; every write is the page's, one batch, with an Undo.
 * ⚠️ THE OLD PROBES MOVE WITH THEIR CONTROLS (`data-vv11="tile"`, `"open"`, `"use"`, `"edit"`, `"new-from"`, `"archive"`,
 *    `data-vv8="add-in"`, `"qswap"` …) so the guide and the page's popovers find them.
 */
import React, { useEffect, useRef, useState } from "react";
import type { Agent, Manuscript, Query } from "../../../types";
import type { AnalyticsRow } from "../../../lib/analytics";
import { MAX_CHANGES, MAX_CHANGE_LEN, MAX_VERSION_NAME, type EditVersionInput, type V2Version, type VersionRefusal } from "../../../lib/bookVersions";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { counts, type VersionFacts } from "../../../lib/versionsV2";
import { factsCounts } from "../../../lib/versionsV6";
import { addChanges, pastedChanges } from "../../../lib/versionsV8";
import { V15, seenOf, seenTotal } from "../../../lib/versionsV15";
import { V15Seen } from "../v15/V15Seen";
import { sentDayOf, type ListRow } from "../../../lib/versionsV11";
import {
  V14, agentsLine, changesFromLine, metaLine, notSentLine, ofAsked, repliedLine, seeAllLine, unrecordedLine, verdictOf14,
} from "../../../lib/versionsV14";
import { RESULT_GROUPS, RESULT_LABEL, resultGroupOf, type ResultGroup } from "../../../lib/queryLetters";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { I, Postmark, StagePill } from "../../letters/v5/LettersV5";
import { I6, UsePill } from "../../letters/v6/LettersV6";
import { GROUP_STAGE } from "../../packages/v63/Pk63Chart";
import { V9Steps } from "../v9/V9Steps";
import { agentLine, commas, shortDay } from "../v2Bits";
import type { ListTab } from "./V14Head";

export type EditResult = "ok" | "failed" | VersionRefusal;
/** how many of the queries it's gone with show before "See all" */
export const QUERY_ROWS = 8;
/** the hawk with scrolls: the pack's stand-in cut-out (design-refs/versions-v14/assets), scaled to 2× its 132px */
export const HAWK14 = "/images/versions/versions-hawk-scrolls-cutout.webp";

const BRANCH = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M7 12h3c4 0 3-6 7-6M10 12c4 0 3 6 7 6" /><circle cx="5" cy="12" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="19" cy="18" r="2" /></svg>;

export const wordsOf = (v: V2Version, ms: Manuscript): number | null => (v.original ? (ms.wordCount > 0 ? ms.wordCount : null) : v.wordCount);

/** each result group's count among a version's (or a batch's) counted queries */
export function groupsOf(qs: readonly Query[], rows: ReadonlyMap<string, AnalyticsRow>): Record<ResultGroup, number> {
  const n: Record<ResultGroup, number> = { full: 0, partial: 0, waiting: 0, closed: 0 };
  for (const q of qs) n[resultGroupOf(q, rows as Map<string, AnalyticsRow>)] += 1;
  return n;
}

/** a bar in the query status colours, one segment per result group that has any */
export const ResultBar: React.FC<{ g: Record<ResultGroup, number>; className: string; probe: string; style?: React.CSSProperties }> = ({ g, className, probe, style }) => (
  <i className={className} data-vv14={probe} style={style} role="img" aria-label={RESULT_GROUPS.map((k) => `${RESULT_LABEL[k]}: ${g[k]}`).join(", ")}>
    {RESULT_GROUPS.filter((k) => g[k] > 0).map((k) => <u key={k} data-g={k} data-n={g[k]} style={{ flex: g[k], background: STAGE_COLOURS[GROUP_STAGE[k]].band }} />)}
  </i>
);

/** the verdict chip (lib/versionsV14 `verdictOf14`); nothing on a version with nothing sent */
export const VerdictChip: React.FC<{ c: { sent: number; replied: number; more: number } }> = ({ c }) => {
  const d = verdictOf14(c);
  return d ? <span className={`v14-vch ${d.key}`} data-vv14="verdict" data-k={d.key}>{d.label}</span> : null;
};

export const MostMark: React.FC = () => <span className="v14-most" data-vv11="most" data-vv14="most">{I6.check}{V14.most}</span>;

export const ArchivedPill: React.FC = () => <span className="v14-rtd" data-vv14="archived-pill">{V14.archived}</span>;

/* ══ the list pane ═════════════════════════════════════════════════════════════════════════════════════════════════ */
const ListCard: React.FC<{
  v: V2Version; n: number; f: VersionFacts; parent: V2Version | null; rows: ReadonlyMap<string, AnalyticsRow>;
  inUse: boolean; selected: boolean; onSelect: () => void;
}> = ({ v, n, f, parent, rows, inUse, selected, onSelect }) => {
  const c = factsCounts(f);
  return (
    <button type="button" className={`v14-c${selected ? " sel" : ""}`} data-vv11="tile" data-vv14="card" data-id={v.id} aria-pressed={selected}
      data-sent={c.sent} data-more={c.more} onClick={selected ? undefined : onSelect}>
      <span className="v14-i" aria-hidden="true" data-vv11="disc">{n}</span>
      <span className="v14-n">
        <b><span data-vv11="tile-name">{v.name}</span>{inUse ? <UsePill /> : null}</b>
        <em data-vv14="card-from">{parent ? changesFromLine(v.changes.length, parent.name) : V14.whereStarted}</em>
        {c.sent ? (
          <span className="v14-st" data-vv11="tile-line"><ResultBar g={groupsOf(f.qs, rows)} className="v14-bar" probe="card-bar" />{ofAsked(c.more, c.sent)}</span>
        ) : (
          <span className="v14-st no" data-vv11="tile-line"><i className="v14-dot" aria-hidden="true" />{V14.notSent}</span>
        )}
      </span>
    </button>
  );
};

export interface V14WorkProps {
  tab: ListTab;
  ms: Manuscript;
  /** the cards in order (live: number order or the tree; archived: number order) */
  list: readonly ListRow[];
  nums: ReadonlyMap<string, number>;
  facts: ReadonlyMap<string, VersionFacts>;
  all: readonly V2Version[];
  rows: ReadonlyMap<string, AnalyticsRow>;
  agents: Map<string, Agent>;
  inUse: string | null;
  sel: V2Version;
  connect: boolean;
  unrecorded: number;
  most: string | null;
  /** more than one live version: the query rows' "Change version" */
  multi: boolean;
  stamp: { word: string; n: number } | null;
  archOpen: boolean;
  swapFor: string | null;
  focusAdd?: number;
  hawk: boolean;
  workRef?: React.Ref<HTMLDivElement>;
  onSelect: (id: string) => void;
  onPick: () => void;
  onNew: () => void;
  onUse: () => void;
  onEdit: (input: EditVersionInput) => Promise<EditResult>;
  onNewFrom: () => void;
  onArchiveAsk: (anchor: HTMLElement) => void;
  onBringBack: () => void;
  onChanges: (next: string[], kind: "added" | "removed") => Promise<boolean>;
  onOpenQuery: (q: Query) => void;
  onSwap: (q: Query, anchor: HTMLElement) => void;
  onSeeAll: (qs: Query[]) => void;
}

export const V14Work: React.FC<V14WorkProps> = (p) => {
  const arc = p.tab === "archived";
  const by = new Map(p.all.map((x) => [x.id, x]));
  const parentOf = (v: V2Version) => (v.parentId ? by.get(v.parentId) ?? null : null);
  return (
    <div ref={p.workRef} className={`v14-card${arc ? " arc" : ""}${p.connect && !arc ? " tree" : ""}`} data-vv11="workspace" data-vv14="card-ws"
      data-tab={p.tab} role="tabpanel" id="vv14-panel" aria-labelledby={`vv14-tab-${p.tab}`}>
      <div className="v14-l">
        <div className="v14-ls" data-vv11="list" data-vv14="list" data-order={p.connect && !arc ? "tree" : "plain"} role="group" aria-label={arc ? V14.archived : V14.mine}>
          {!arc && p.unrecorded ? (
            <div className="v14-note" data-vv8="notice" data-n={p.unrecorded}>
              <p><b>{unrecordedLine(p.unrecorded)}</b></p>
              <button type="button" className="v14-lnk" data-vv8="pick" onClick={p.onPick}>{V14.pick}</button>
            </div>
          ) : null}
          {p.list.map(({ v, gut }) => (
            <div key={v.id} className="v14-row" data-vv11="row" data-id={v.id} data-depth={arc ? 0 : gut.length}>
              {(arc ? [] : gut).map((g, i) => <span key={i} className={`v14-g${g ? ` ${g}` : " v"}`} aria-hidden="true" />)}
              <ListCard v={v} n={p.nums.get(v.id) ?? 0} f={p.facts.get(v.id)!} parent={parentOf(v)} rows={p.rows}
                inUse={!arc && v.id === p.inUse} selected={v.id === p.sel.id} onSelect={() => p.onSelect(v.id)} />
            </div>
          ))}
          {arc ? null : (
            <button type="button" className="v14-new" data-vv11="new" data-vv14="new-card" onClick={p.onNew}><i aria-hidden="true">+</i>{V14.newCard}</button>
          )}
        </div>
      </div>
      <V14Open key={`${p.tab}-${p.sel.id}`} {...p} v={p.sel} n={p.nums.get(p.sel.id) ?? 0} f={p.facts.get(p.sel.id)!} parent={parentOf(p.sel)}
        parentNum={parentOf(p.sel) ? p.nums.get(parentOf(p.sel)!.id) ?? 0 : 0} arc={arc} />
      {p.hawk ? <img className="v14-hk" src={HAWK14} alt="" aria-hidden="true" data-vv14="hawk" draggable={false} /> : null}
    </div>
  );
};

/* ══ the open version ══════════════════════════════════════════════════════════════════════════════════════════════ */
const V14Open: React.FC<V14WorkProps & { v: V2Version; n: number; f: VersionFacts; parent: V2Version | null; parentNum: number; arc: boolean }> = (p) => {
  const { ms, v, f, arc } = p;
  const c = factsCounts(f);
  const inUse = !arc && v.id === p.inUse;
  const words = wordsOf(v, ms);
  /* Withdrawn left out (v2's `counts`), so the table's {n} is the figure's sent; f.all is newest first */
  const listed = f.all.filter(counts);
  /* Versions v15.2: What agents have seen measures against the version's count, else the manuscript's */
  const total = seenTotal(words, ms.wordCount);
  const seen = seenOf(listed, p.rows, total);

  /* ── name and word count, edited in the header ── */
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(v.name);
  const [wc, setWc] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nameIn = useRef<HTMLInputElement>(null);
  const wordsIn = useRef<HTMLInputElement>(null);
  /** Versions v15.2: "Add a word count" opens the same Edit, focused on the word count */
  const toWords = useRef(false);
  const startEdit = (at: "name" | "words" = "name") => { toWords.current = at === "words"; setName(v.name); setWc(words ? commas(words) : ""); setErr(null); setEditing(true); };
  useEffect(() => {
    if (!editing) return;
    requestAnimationFrame(() => {
      const el = toWords.current ? wordsIn.current : nameIn.current;
      toWords.current = false;
      if (!el) return;
      if (el === wordsIn.current) { el.focus({ preventScroll: true }); el.closest(".v14-h")?.scrollIntoView({ block: "nearest", behavior: "instant" as ScrollBehavior }); }
      else el.focus();
      el.select();
    });
  }, [editing]);
  const saveEdit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const n = parseInt(wc.replace(/\D/g, ""), 10);
      const r = await p.onEdit({ name, wordCount: Number.isFinite(n) && n > 0 ? n : null });
      if (r === "ok") setEditing(false);
      else setErr(r === "name" ? (name.trim() ? "You already have a version called this." : "Give it a name first.") : r === "failed" ? "That didn't save. Check your connection and try again." : "That couldn't be saved. Nothing has changed.");
    } finally { setBusy(false); }
  };
  const editKeys = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void saveEdit(); } };
  useEscapeLayer(editing, () => setEditing(false), ESC_LEVEL.page);

  /* ── "+ Add a change": opens the add row; Enter adds one, a pasted list adds one per line (never past eight) ── */
  const [adding, setAdding] = useState(false);
  const [add, setAdd] = useState("");
  const addIn = useRef<HTMLInputElement>(null);
  useEffect(() => { if (p.focusAdd && !arc && !v.original) { setAdding(true); requestAnimationFrame(() => addIn.current?.focus({ preventScroll: true })); } }, [p.focusAdd, arc, v.original]);
  useEffect(() => { if (adding) requestAnimationFrame(() => addIn.current?.focus({ preventScroll: true })); }, [adding]);
  const full = v.changes.length >= MAX_CHANGES;
  const addThese = async (incoming: string[]) => {
    if (full) return;
    const next = addChanges(v.changes, incoming);
    if (next.length === v.changes.length) { addIn.current?.focus(); return; }
    if (await p.onChanges(next, "added")) { setAdd(""); addIn.current?.focus({ preventScroll: true }); }
  };
  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const t = e.clipboardData.getData("text");
    if (!/[\r\n]/.test(t)) return;
    e.preventDefault();
    void addThese(pastedChanges(t));
  };

  const hb = (probe: string, icon: React.ReactNode, label: React.ReactNode, onClick: (e: React.MouseEvent<HTMLButtonElement>) => void, fill = false, extra: Record<string, unknown> = {}) => (
    <button type="button" className={`v14-b${fill ? " fill" : ""}`} data-vv11={probe} onClick={onClick} {...extra}>{icon}<span>{label}</span></button>
  );
  const buttons = arc ? hb("back", null, V14.bringBack, () => p.onBringBack(), true) : (<>
    {v.original ? null : hb("edit", I6.pen, V14.edit, () => startEdit(), false, { "aria-pressed": editing })}
    {hb("new-from", BRANCH, <>New <i className="v14-lg">version </i>from this</>, () => p.onNewFrom())}
    {v.original || inUse ? null : hb("archive", I6.box, V14.archive, (e) => p.onArchiveAsk(e.currentTarget), false, { "aria-haspopup": "dialog", "aria-expanded": p.archOpen })}
    {inUse ? null : hb("use", I6.check, V14.use, () => p.onUse(), true)}
  </>);

  const sec = (key: string, h: string, body: React.ReactNode, side?: React.ReactNode) => (
    <section className="v14-s" data-vv11="box" data-box={key} aria-label={h}>
      <div className="v14-sh2"><h3 data-vv11="box-h">{h}</h3>{side ? <span data-vv14="side">{side}</span> : null}</div>
      {body}
    </section>
  );

  const from = p.parent ? (
    <div className="v14-from" data-vv14="from">
      <span>{V14.startedFrom}</span>
      {p.parent.archived || arc
        ? <span className="v14-pv" data-vv14="from-pill"><i>{p.parentNum}</i>{p.parent.name}</span>
        : <button type="button" className="v14-pv" data-vv14="from-pill" onClick={() => p.onSelect(p.parent!.id)}><i>{p.parentNum}</i>{p.parent.name}</button>}
    </div>
  ) : null;

  const changes = v.original ? <p className="v14-none" data-vv8="original-note">{V14.originalNote}</p> : (<>
    {from}
    {v.changes.length ? (
      <ol className="v14-fl" data-vv8="changes">
        {v.changes.map((x, i) => (
          <li key={`${i}-${x}`} data-vv8="change"><i aria-hidden="true">{i + 1}</i><span>{x}</span>
            {!arc && v.changes.length > 1 ? <button type="button" className="v14-rm" data-tip="Remove" aria-label={`Remove ${x}`} data-vv8="change-rm"
              onClick={() => void p.onChanges(v.changes.filter((_, k) => k !== i), "removed")}>{I.x}</button> : null}
          </li>
        ))}
      </ol>
    ) : null}
    {arc || full ? null : adding ? (
      <div className="v14-addrow" data-vv10="add-row">
        <input ref={addIn} value={add} autoComplete="off" maxLength={MAX_CHANGE_LEN} aria-label={`Add a change to ${v.name}`} data-vv8="add-in"
          onChange={(e) => setAdd(e.target.value)} onPaste={onPaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void addThese([add]); }
            if (e.key === "Escape" && !add) { e.stopPropagation(); setAdding(false); }
          }} />
        <button type="button" className="v14-b" data-vv8="add" onClick={() => void addThese([add])}><span>Add</span></button>
      </div>
    ) : (
      <button type="button" className="v14-lnk v14-addl" data-vv14="add" onClick={() => setAdding(true)}>{V14.addChange}</button>
    )}
  </>);

  const seenBody = <V15Seen s={seen} total={total} name={v.name} onAddWords={v.original || editing ? null : () => startEdit("words")} />;

  const back = c.sent ? (
    <div className="v14-res" data-vv14="came-back">
      <div className="v14-fig" data-vv8="col-fig" data-more={c.more} data-sent={c.sent}>
        <b>{c.more} of {c.sent}</b> {V14.askedForMore}
        <em data-vv14="replied-line">{repliedLine(c.replied, c.sent - c.replied)}</em>
        <span className="v14-tags"><VerdictChip c={c} />{p.most === v.id ? <MostMark /> : null}</span>
      </div>
      <div className="v14-steps"><V9Steps c={c} probe="col-steps" /></div>
    </div>
  ) : <p className="v14-none" data-vv8="col-fig">{notSentLine(v.name)}</p>;

  const shown = listed.slice(0, QUERY_ROWS);
  const swap = p.multi && !arc;
  const table = listed.length ? (<>
    <table className="v14-q" data-vv8="who">
      <thead><tr><th scope="col">{V14.agent}</th><th scope="col">{V14.status}</th><th scope="col" className="num">{V14.sent}</th>{swap ? <th scope="col"><span className="v14-sr">Change version</span></th> : null}</tr></thead>
      <tbody>
        {shown.map((q) => {
          const a = agentLine(q, p.agents);
          return (
            <tr key={q.id} data-vv8="qrow" data-id={q.id} data-status={q.status}>
              <th scope="row"><button type="button" data-vv8="qopen" onClick={() => p.onOpenQuery(q)}><i aria-hidden="true">{a.initials}</i><b>{a.name}</b>{a.agency ? <em>{a.agency}</em> : null}</button></th>
              <td><StagePill status={q.status} /></td>
              <td className="num" data-vv14="sent-day">{shortDay(sentDayOf(q, p.rows))}</td>
              {swap ? <td className="v14-swc"><button type="button" className="v14-sw" data-tip="Change version" aria-label={`Change the version for ${a.name}`} data-vv8="qswap"
                aria-haspopup="dialog" aria-expanded={p.swapFor === q.id} onClick={(e) => p.onSwap(q, e.currentTarget)}>{I.swap}</button></td> : null}
            </tr>
          );
        })}
      </tbody>
    </table>
    <button type="button" className="v14-lnk v14-more" data-vv8="see-all" onClick={() => p.onSeeAll(listed)}>{seeAllLine(listed.length)}</button>
  </>) : <p className="v14-none" data-vv8="not-sent">None yet.</p>;

  return (
    <section className="v14-d" data-vv11="open" data-vv14="open" data-id={v.id} aria-label={v.name}>
      <div className="v14-h" data-vv11="bar" data-vv14="header">
        {editing ? (
          <div className="v14-ed" data-vv8="tile-edit">
            <input ref={nameIn} className="v14-ed-n" value={name} maxLength={MAX_VERSION_NAME} aria-label="Version name" data-vv8="rename-in" onChange={(e) => { setName(e.target.value); setErr(null); }} onKeyDown={editKeys} />
            <label className="v14-ed-w"><input ref={wordsIn} inputMode="numeric" value={wc} aria-label="Word count" data-vv8="words-in" onChange={(e) => setWc(e.target.value)} onKeyDown={editKeys} /> {V14.words}</label>
            <span className="v14-tc">
              <button type="button" className="ok" aria-label="Save" data-vv8="edit-ok" disabled={busy} onClick={() => void saveEdit()}>{I.tick}</button>
              <button type="button" className="no" aria-label="Cancel" data-vv8="edit-no" onClick={() => setEditing(false)}>{I.x}</button>
            </span>
            {err ? <span className="v14-err" role="alert" data-vv8="edit-err">{err}</span> : null}
          </div>
        ) : (<>
          <div className="v14-h1">
            <h2 data-vv11="name">{v.name}</h2>
            {inUse ? <UsePill /> : null}
            {arc ? <ArchivedPill /> : null}
            <em data-vv11="meta">{metaLine(p.n, words ? commas(words) : null, shortDay(v.createdDate))}</em>
          </div>
          <div className="v14-h2" data-vv14="buttons">{buttons}</div>
        </>)}
        {p.stamp ? <Postmark key={p.stamp.n} word={p.stamp.word} className="v14-post" /> : null}
      </div>
      {sec("changes", V14.whatChanged, changes, v.original ? null : `${v.changes.length} ${v.changes.length === 1 ? "change" : "changes"}`)}
      {sec("seen", V15.seen, seenBody, listed.length ? agentsLine(listed.length) : null)}
      {sec("replies", V14.cameBack, back)}
      {sec("queries", V14.goneWith, table, listed.length ? agentsLine(listed.length) : null)}
    </section>
  );
};
