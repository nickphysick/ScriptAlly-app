/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * QueryLettersPage — `/materials/letters`, Query letters v5 (2 Dec; design-refs/query-letters-v5): LETTERS YOU TRACK, NOT
 * WRITE. Each letter is a way of structuring a query letter ("Hook-first"); every letter a writer sends is tailored to its
 * agent, and every query that used the structure counts towards it. The page shows which letter is landing.
 *
 * The Query Centre's navy header (`shell/OpenHeader` in `.qc151.qc153`), then one framed workspace whose layout follows
 * the data: no live letters → "How it works"; one → "Your query letter"; two or more → "Which letter is landing".
 * Desktop only: below 768px App.tsx sends the route to Materials on the phone.
 *
 * ⚠️ EVERY FIGURE IS `lib/queryLetters`. "In use" is `inUseLetter`; a query's letter is `resolveLetters`; sent and
 *    asked-for-more are `letterFacts`; the band is `unpickedQueries`. Nothing on this page derives them a second way.
 * ⚠️ NO LETTER TEXT IS READ OR WRITTEN. A stored `contentDraft` stays in the database, untouched and unshown.
 * ⚠️ IT WRITES ONLY THROUGH THE EXISTING WRITERS, and every write has an Undo (no confirm dialogs):
 *    - which letter is in use: `updateManuscriptQuiet({ inUseLetterId })` (the open letter's button, the In use pill);
 *    - a new letter: `addVersion` (contentType "ref", `notes`, `compIds`, no text), Undo `deleteVersion`;
 *    - retire / bring back: `archiveVersion` / `restoreVersion` (status Retired / Active);
 *    - how it's structured: `updateVersion({ notes })`; the comps it names: `updateVersion({ compIds })`, the writer the
 *      Comparable titles picker uses (comp ids minted first through `updateManuscriptQuiet({ comps })`, as it does);
 *    - a picked letter: `updateQuery({ sentVersions: [letterId] })`, the field the edit journey's correction writes;
 *    - the letter a query went with, as a file: `updateQuery({ sentLetterFile })`, its NAME only (no upload).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { deleteField } from "firebase/firestore";
import { useScriptAllyDb } from "../../lib/db";
import { useToast } from "../toast/ToastProvider";
import { ComponentType, type Agent, type ManuscriptVersion, type Query } from "../../types";
import { scopedManuscript } from "../../lib/manuscriptSummary";
import { buildRows } from "../../lib/analytics";
import { manuscriptComps, normalizeComp } from "../../lib/comps";
import { compKey, withCompIds } from "../../lib/compUsage";
import {
  earlierUnrecorded, firstLetterNote, inUseLetter, isLiveLetter, letterFacts, lettersFor, lettersTitle, pageOrder, resolveLetters,
  unpickedQueries, type LetterFacts,
} from "../../lib/queryLetters";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { queriesForIds } from "../../lib/queriesFilterParam";
import { ESC_LEVEL, useEscapeLayer } from "../../lib/escapeStack";
import { agentPrimary } from "../../lib/agentDisplay";
import { OpenHeader } from "../shell/OpenHeader";
import {
  CompChips, DayOne, Ghost, I, KvEdit, KvRest, LetterCard, LettersSkeleton, OpenLetter, RetiredShelf, TryAnother, UnpickedBand,
} from "./v5/LettersV5";
import { JourneyPanel, NewLetterPanel, PickPanel, QlPop, type NewLetterInput } from "./v5/LetterJourneys";
/* the Query Centre's navy header, reused: `shell/OpenHeader` in a `.qc151.qc153` wrapper, dressed by its own sheets */
import "../queries/centre/qcv1531.css";
import "../queries/centre/qcv1534.css";
import "../queries/centre/qcv154.css";
import "../queries/centre/qcv156.css";
import "./v5/qlv5.css";

/** The navy header's drawing: the hawk at the writing desk (v2's; swap the file and bump `?v=` to change it). */
export const QL_HEADER_ART = "/images/letters/query-letters-header.webp?v=ebdfd65b";
export const QUERY_LETTERS_TITLE = "Query letters";
export const NO_LETTERS_TITLE = "No query letters yet";
export const LANDING_SUB = "Every letter you send is tailored to its agent, so no two are identical. Each one here is a way of structuring them, and every query that used it counts towards it.";
export const SAVE_FAILED = "That didn't save. Check your connection and try again.";
/** the page's toasts ride one channel, so a new one replaces the last and opening a journey clears it */
export const QL_TOAST = "qlv5";
/** how long a freshly changed row, chip or shelf item keeps its rust outline */
export const FRESH_MS = 4000;
/** a sent letter whose comps are recorded keeps them (comps v25's rule, enforced by `updateVersion`): the page's words */
/** the file kinds "+ Attach the letter you sent" offers (kept by name only) */
export const LETTER_FILE_ACCEPT = ".doc,.docx,.pdf,.txt,.rtf,.odt,.pages";
export const COMPS_FIXED = "These comps went out with your queries, so they're fixed. If you're naming different comps now, add a new letter.";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

/** the nearest scrolling ancestor's height, published as `--ql5p-port-h` so the ground fills it on a short page */
function usePortHeight(el: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useEffect(() => {
    const node = el.current;
    if (!node || !active || typeof ResizeObserver === "undefined") return undefined;
    let port: HTMLElement | null = node.parentElement;
    while (port && !/(auto|scroll)/.test(getComputedStyle(port).overflowY)) port = port.parentElement;
    const target = port ?? document.documentElement;
    const set = () => node.style.setProperty("--ql5p-port-h", `${target.clientHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(target);
    return () => ro.disconnect();
  }, [el, active]);
}

type Pop = { kind: "use"; anchor: HTMLElement } | { kind: "att"; q: Query; anchor: HTMLElement };
type Journey = { kind: "new"; n: number } | { kind: "pick"; n: number };
type Pen = "desc" | "comps";

export const QueryLettersPage: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const db = useScriptAllyDb();
  const {
    manuscripts, packages, queries, activities, agents, versions, collectionsReady,
    updateManuscriptQuiet, addVersion, updateVersion, deleteVersion, archiveVersion, restoreVersion, updateQuery,
  } = db;
  const { showToast, clearToasts } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);

  const msQueries = useMemo(() => (ms ? (queries as Query[]).filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const rows = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const letters = useMemo(() => (ms ? lettersFor(ms.id, versions) : []), [ms, versions]);
  const live = useMemo(() => letters.filter(isLiveLetter), [letters]);
  const retired = useMemo(() => letters.filter((v) => !isLiveLetter(v)), [letters]);
  const use = useMemo(() => inUseLetter(ms, versions, packages), [ms, versions, packages]);
  const resolved = useMemo(() => (ms ? resolveLetters(ms.id, msQueries, versions, packages) : new Map()), [ms, msQueries, versions, packages]);
  const facts = useMemo(() => new Map<string, LetterFacts>(letters.map((v) => [v.id, letterFacts(v, msQueries, resolved, rows)])), [letters, msQueries, resolved, rows]);
  const unpicked = useMemo(() => (ms ? unpickedQueries(ms.id, msQueries, versions, packages) : []), [ms, msQueries, versions, packages]);
  const ordered = useMemo(() => pageOrder(live, use?.id ?? null), [live, use]);
  const comps = useMemo(() => (ms ? manuscriptComps(ms) : []), [ms]);
  const namedOf = useCallback((ids: readonly string[] | undefined) => (ids ?? []).map((id) => comps.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c), [comps]);
  const byId = useCallback((id: string | null | undefined): ManuscriptVersion | null => (id ? versions.find((v) => v.id === id) ?? null : null), [versions]);

  const pageRef = useRef<HTMLDivElement>(null);
  usePortHeight(pageRef, active);

  /* ── page state ── */
  const [selId, setSelId] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop | null>(null);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [pen, setPen] = useState<{ k: Pen; desc: string; comps: string[]; err: string | null } | null>(null);
  const [penBusy, setPenBusy] = useState(false);
  const penRef = useRef<HTMLDivElement>(null);
  const [stamp, setStamp] = useState<{ key: string; word: string; n: number } | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const freshT = useRef<number | null>(null);
  const firstNotes = useRef(new Map<string, number>());
  const journeyN = useRef(0);

  /* selection: the in-use letter by default, and back to it when the selected letter goes */
  const liveIds = useMemo(() => new Set(live.map((v) => v.id)), [live]);
  const sel = selId && liveIds.has(selId) ? selId : use?.id ?? ordered[0]?.id ?? null;
  const selLetter = live.find((v) => v.id === sel) ?? null;
  const n = live.length;
  const multi = n > 1;

  /* ── feedback: the postmark, the rust outline, the toast ── */
  useEffect(() => { if (!stamp) return undefined; const t = window.setTimeout(() => setStamp(null), 1900); return () => window.clearTimeout(t); }, [stamp]);
  const stampOn = (key: string, word: string) => setStamp((s) => ({ key, word, n: (s?.n ?? 0) + 1 }));
  const markFresh = (ids: readonly string[]) => {
    setFresh(new Set(ids));
    if (freshT.current) window.clearTimeout(freshT.current);
    freshT.current = window.setTimeout(() => setFresh(new Set()), FRESH_MS);
  };
  useEffect(() => () => { if (freshT.current) window.clearTimeout(freshT.current); }, []);
  const toast = (message: string, undo?: () => Promise<void>) => showToast({ message, replaces: QL_TOAST, ...(undo ? { undo, undoneMessage: "Undone." } : {}) });
  const openJourney = (kind: Journey["kind"]) => {
    setPop(null);
    clearToasts?.(QL_TOAST);
    setJourney({ kind, n: ++journeyN.current });
  };

  /* ── which letter is in use: two doors, one writer ── */
  const useFor = async (id: string) => {
    setPop(null);
    if (!ms || id === use?.id) return;
    const before = ms.inUseLetterId;
    /* the page answers at once (selection and postmark); the write's ack can take a moment */
    setSelId(id);
    stampOn(`use:${id}`, "In use");
    await updateManuscriptQuiet(ms.id, { inUseLetterId: id });
    toast(`New queries now go out with ${byId(id)?.versionName ?? "this letter"}.`, async () => {
      await updateManuscriptQuiet(ms.id, { inUseLetterId: before ?? (deleteField() as unknown as string) });
    });
  };

  /* ── retire and bring back ── */
  const retire = async (id: string) => {
    const l = byId(id);
    if (!l || id === use?.id) return; /* a letter in use cannot be retired */
    setPen(null);
    setSelId(null);
    markFresh([id]);
    await archiveVersion(id);
    toast(`${l.versionName} is retired. Its results stay.`, async () => { await restoreVersion(id); });
  };
  const bringBack = async (id: string) => {
    const l = byId(id);
    if (!l) return;
    setSelId(id);
    setPen(null);
    stampOn(`back:${id}`, "Back");
    await restoreVersion(id);
    requestAnimationFrame(() => pageRef.current?.querySelector(`[data-ql5="card"][data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    toast(`${l.versionName} is back.`, async () => { await archiveVersion(id); });
  };

  /* ── comps: a key per library comp; ids are minted on first write, as the Comparable titles picker does ── */
  const compOptions = useMemo(() => comps.map((c, i) => ({ key: compKey(c, i), title: c.title })), [comps]);
  const idsForKeys = async (keys: readonly string[]): Promise<string[]> => {
    if (!ms) return [];
    const at = keys.map((k) => comps.findIndex((c, i) => compKey(c, i) === k)).filter((i) => i >= 0);
    let withIds = comps;
    if (at.some((i) => !comps[i].id)) {
      withIds = withCompIds(comps.map(normalizeComp));
      await updateManuscriptQuiet(ms.id, { comps: withIds });
    }
    return at.map((i) => withIds[i].id!).filter(Boolean);
  };

  /* ── the pencils: one section open at a time; opening another nudges the open one ── */
  const openPen = (k: Pen) => {
    if (!selLetter) return;
    if (pen && pen.k !== k) {
      penRef.current?.animate?.([{ transform: "translateX(-5px)" }, { transform: "translateX(4px)" }, { transform: "none" }], { duration: 260 });
      return;
    }
    const keys = (selLetter.compIds ?? []).map((id) => { const i = comps.findIndex((c) => c.id === id); return i >= 0 ? compKey(comps[i], i) : null; }).filter((x): x is string => !!x);
    setPen({ k, desc: selLetter.notes ?? "", comps: keys, err: null });
  };
  useEffect(() => { setPen(null); }, [sel]);
  const penOk = async () => {
    if (!pen || !selLetter || penBusy) return;
    const l = selLetter;
    setPenBusy(true);
    try {
      if (pen.k === "desc") {
        const next = pen.desc.trim();
        const had = l.notes;
        if (next === (had ?? "").trim()) { setPen(null); return; }
        const err = await updateVersion(l.id, { notes: next ? next.slice(0, 2000) : deleteField() });
        if (err) { setPen({ ...pen, err }); return; }
        setPen(null);
        stampOn(`kv:desc:${l.id}`, "Saved");
        toast(`Saved how ${l.versionName} is structured.`, async () => { await updateVersion(l.id, { notes: had ?? deleteField() }, { restoring: true }); });
      } else {
        const had = Array.isArray(l.compIds) ? [...l.compIds] : null;
        const ids = await idsForKeys(pen.comps);
        if (had && had.length === ids.length && had.every((x, i) => x === ids[i])) { setPen(null); return; }
        const err = await updateVersion(l.id, { compIds: ids });
        if (err) { setPen({ ...pen, err: COMPS_FIXED }); return; }
        setPen(null);
        stampOn(`kv:comps:${l.id}`, "Saved");
        toast(`Saved the comps ${l.versionName} names.`, async () => { await updateVersion(l.id, { compIds: had ?? deleteField() }, { restoring: true }); });
      }
    } finally { setPenBusy(false); }
  };
  useEscapeLayer(!!pen && active && !journey && !pop, () => setPen(null), ESC_LEVEL.page);

  /* ── New letter ── */
  const created = useRef(new Map<string, { before: string | undefined; setUse: boolean }>());
  const saveNew = async (inp: NewLetterInput): Promise<string | null> => {
    if (!ms) return null;
    const firstEver = live.length === 0 && !versions.some((v) => v.manuscriptId === ms.id && v.componentType === ComponentType.QUERY_LETTER);
    const earlier = firstEver ? earlierUnrecorded(ms.id, queries as Query[], versions, packages) : 0;
    const compIds = inp.compKeys.length ? await idsForKeys(inp.compKeys) : [];
    const v: Record<string, unknown> = {
      manuscriptId: ms.id, componentType: ComponentType.QUERY_LETTER, versionName: inp.name.slice(0, 256), fileAttached: false, contentType: "ref",
    };
    if (inp.notes) v.notes = inp.notes.slice(0, 2000);
    if (compIds.length) v.compIds = compIds;
    const id = await addVersion(v as Parameters<typeof addVersion>[0]);
    if (!id) { toast(SAVE_FAILED); return null; }
    const before = ms.inUseLetterId;
    if (inp.use) await updateManuscriptQuiet(ms.id, { inUseLetterId: id });
    created.current.set(id, { before, setUse: inp.use });
    if (earlier > 0) firstNotes.current.set(id, earlier);
    setSelId(id);
    return id;
  };
  const undoNew = async (id: string) => {
    const c = created.current.get(id);
    if (c?.setUse && ms) await updateManuscriptQuiet(ms.id, { inUseLetterId: c.before ?? (deleteField() as unknown as string) });
    await deleteVersion(id);
    created.current.delete(id);
    setSelId(null);
    toast("Undone.");
  };

  /* ── Pick them ── */
  const picked = useRef(new Map<string, string[] | undefined>());
  const savePicks = async (choice: ReadonlyMap<string, string>): Promise<boolean> => {
    const prior = new Map<string, string[] | undefined>();
    const writes: Promise<void>[] = [];
    for (const [qid, lid] of choice) {
      const q = msQueries.find((x) => x.id === qid);
      if (!q) continue;
      prior.set(qid, Array.isArray(q.sentVersions) ? [...q.sentVersions] : undefined);
      writes.push(updateQuery(qid, { sentVersions: [lid] }));
    }
    await Promise.all(writes);
    picked.current = prior;
    markFresh([...prior.keys()]);
    return prior.size > 0;
  };
  const undoPicks = async () => {
    await Promise.all([...picked.current].map(([qid, was]) => updateQuery(qid, { sentVersions: was ?? (deleteField() as unknown as string[]) })));
    picked.current = new Map();
    setFresh(new Set());
    toast("Undone.");
  };

  /* ── the letter each query went with, as a file: kept by name only ── */
  const fileRef = useRef<HTMLInputElement>(null);
  const attachFor = useRef<Query | null>(null);
  const firstOf = (q: Query) => agentPrimary((agents as Agent[]).find((a) => a.id === q.agentId)).split(" ")[0];
  const attach = (q: Query) => { setPop(null); attachFor.current = q; if (fileRef.current) { fileRef.current.value = ""; fileRef.current.click(); } };
  const onFile = async (file: File | undefined) => {
    const q = attachFor.current;
    attachFor.current = null;
    if (!file || !q) return;
    const name = file.name.slice(0, 256);
    const before = q.sentLetterFile;
    markFresh([q.id]);
    await updateQuery(q.id, { sentLetterFile: name });
    toast(`Noted: ${firstOf(q)} got ${name}.`, async () => { await updateQuery(q.id, { sentLetterFile: before ?? (deleteField() as unknown as string) }); });
  };
  const removeFile = async (q: Query) => {
    setPop(null);
    const had = q.sentLetterFile;
    if (!had) return;
    await updateQuery(q.id, { sentLetterFile: deleteField() as unknown as string });
    toast(`Removed ${had}.`, async () => { await updateQuery(q.id, { sentLetterFile: had }); });
  };

  /* ── render ── */
  const loading = !collectionsReady;
  const title = loading ? " " : n === 0 ? NO_LETTERS_TITLE : lettersTitle(n);

  const card = (l: ManuscriptVersion, still = false) => (
    <LetterCard key={l.id} letter={l} facts={facts.get(l.id) ?? letterFacts(l, msQueries, resolved, rows)} rows={rows} comps={namedOf(l.compIds).length}
      inUse={l.id === use?.id} selected={!still && l.id === sel} multi={multi} still={still}
      fresh={!still && fresh.has(l.id)}
      stamp={!still && stamp && (stamp.key === `use:${l.id}` || stamp.key === `back:${l.id}`) ? stamp.word : null}
      popOpen={pop?.kind === "use"}
      onSelect={() => setSelId(l.id)} onUsePop={(anchor) => setPop((p) => (p?.kind === "use" ? null : { kind: "use", anchor }))} />
  );

  const descSection = selLetter ? (pen?.k === "desc" ? (
    <KvEdit ref={penRef} k="desc" title="How it's structured" err={pen.err} busy={penBusy} onOk={() => void penOk()} onNo={() => setPen(null)}>
      <textarea aria-label="How it's structured" data-ql5="kv-text" autoFocus maxLength={2000} value={pen.desc}
        onFocus={(e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length)}
        onChange={(e) => setPen({ ...pen, desc: e.target.value, err: null })} />
    </KvEdit>
  ) : (
    <KvRest k="desc" title="How it's structured" label="Edit how it's structured" stamp={stamp?.key === `kv:desc:${selLetter.id}`} onPen={() => openPen("desc")}>
      {selLetter.notes?.trim() ? <p data-ql5="desc">{selLetter.notes.trim()}</p> : <Ghost />}
    </KvRest>
  )) : null;
  const compsSection = selLetter ? (pen?.k === "comps" ? (
    <KvEdit ref={penRef} k="comps" title="Comps it names" err={pen.err} busy={penBusy} onOk={() => void penOk()} onNo={() => setPen(null)}>
      {compOptions.length ? (
        <div className="ql5-cpick" data-ql5="kv-comps">
          {compOptions.map((c) => (
            <button key={c.key} type="button" className="ql5-cp" aria-pressed={pen.comps.includes(c.key)} data-ql5="kv-comp"
              onClick={() => setPen({ ...pen, err: null, comps: pen.comps.includes(c.key) ? pen.comps.filter((x) => x !== c.key) : [...pen.comps, c.key] })}>{I.book}{c.title}</button>
          ))}
        </div>
      ) : <p className="ql5-quiet">Your comparable titles will show here once you add some.</p>}
    </KvEdit>
  ) : (
    <KvRest k="comps" title="Comps it names" label="Edit the comps it names" stamp={stamp?.key === `kv:comps:${selLetter.id}`} onPen={() => openPen("comps")}>
      <CompChips named={namedOf(selLetter.compIds)} />
    </KvRest>
  )) : null;

  const open = selLetter ? (
    <OpenLetter letter={selLetter} facts={facts.get(selLetter.id)!} agents={agents as Agent[]} named={namedOf(selLetter.compIds)}
      inUse={selLetter.id === use?.id} solo={n === 1}
      onUse={() => void useFor(selLetter.id)} onRetire={() => void retire(selLetter.id)}
      onOpenQuery={(q) => openQueryPanel(q.id, "other")}
      fileOf={(q) => q.sentLetterFile?.trim() || null} freshRows={fresh} attPopFor={pop?.kind === "att" ? pop.q.id : null}
      onAttach={attach} onAttPop={(q, anchor) => setPop((p) => (p?.kind === "att" && p.q.id === q.id ? null : { kind: "att", q, anchor }))}
      onSeeAll={() => navigate(queriesForIds(facts.get(selLetter.id)!.qs.map((q) => q.id), `Sent with ${selLetter.versionName}`))}
      structured={descSection} compsSection={compsSection}
    />
  ) : null;

  const shelf = retired.length
    ? <RetiredShelf letters={retired.map((r) => ({ letter: r, facts: facts.get(r.id)! }))} fresh={fresh} onBack={(id) => void bringBack(id)} />
    : null;
  const band = n && unpicked.length ? <UnpickedBand n={unpicked.length} onPick={() => openJourney("pick")} /> : null;
  const others = live.filter((l) => l.id !== use?.id);

  return (
    <div ref={pageRef} className="ql5p ql5s" data-ql="page" data-ql5-state={loading ? "loading" : n === 0 ? "day-one" : n === 1 ? "one" : "many"}>
      <div className="qc151 qc153 qlp-hdw">
        <OpenHeader
          className="qlp-hd"
          attrs={{ "data-ql": "header", "data-own-header": "" }}
          art={<img src={QL_HEADER_ART} alt="" width={190} height={175} draggable={false} data-ql="art" />}
          artClassName="qlp-art"
          title={title}
          titleAttrs={{ "data-ql": "title", tabIndex: "-1" }}
          forLine={ms ? { lead: "for", text: ms.title, attrs: { "data-ql": "for" } } : null}
          actions={loading ? null : <button type="button" className="qc1531-b qc1531-b--n" data-ql="new" onClick={() => openJourney("new")}>+ New letter</button>}
        />
      </div>

      {loading ? <LettersSkeleton /> : (
        <div className="ql5-frame" data-ql5="frame">
          <div className="ql5-fin">
            {n === 0 ? (<><DayOne />{shelf}</>) : n === 1 ? (<>
              {band}
              <div className="ql5-sec"><h2 className="ql5-h ql5-sec-t">Your query letter</h2></div>
              <div className="ql5-cards" data-ql5="cards">{card(live[0])}<TryAnother onNew={() => openJourney("new")} /></div>
              {open}
              {shelf}
            </>) : (<>
              {band}
              <div className="ql5-sec"><div><h2 className="ql5-h ql5-sec-t">Which letter is landing</h2><p data-ql5="sub">{LANDING_SUB}</p></div></div>
              <div className="ql5-cards" data-ql5="cards">{ordered.map((l) => card(l))}</div>
              {open}
              {shelf}
            </>)}
          </div>
        </div>
      )}

      {pop?.kind === "use" && use ? (
        <QlPop anchor={pop.anchor} label="Which letter new queries use" data="use-pop" onClose={() => setPop(null)}>
          <p>New queries go out with <b>{use.versionName}</b>.</p>
          {others.map((l) => <button key={l.id} type="button" className="ql5-opt" data-ql5="switch" data-id={l.id} onClick={() => void useFor(l.id)}>{I.swap}Switch to {l.versionName}</button>)}
          <small>When you log a query this one is picked for you. You can still choose another each time.</small>
        </QlPop>
      ) : null}

      {pop?.kind === "att" && pop.q.sentLetterFile ? (
        <QlPop anchor={pop.anchor} label="The letter you sent" data="att-pop" onClose={() => setPop(null)}>
          <p><b>{pop.q.sentLetterFile}</b><br />The letter {firstOf(pop.q)} got.</p>
          <button type="button" className="ql5-opt" data-ql5="att-replace" onClick={() => attach(pop.q)}>{I.swap}Replace it</button>
          <button type="button" className="ql5-opt danger" data-ql5="att-remove" onClick={() => void removeFile(pop.q)}>{I.bin}Remove it</button>
          <small>QueryHawk keeps the file's name so you know which one went. The file itself stays where it is.</small>
        </QlPop>
      ) : null}
      <input ref={fileRef} type="file" hidden accept={LETTER_FILE_ACCEPT} data-ql5="file-input" onChange={(e) => void onFile(e.target.files?.[0])} />

      {journey?.kind === "new" ? (
        <JourneyPanel label="A new letter" data="new">
          <NewLetterPanel key={journey.n} first={n === 0} names={letters.map((l) => l.versionName)} comps={compOptions}
            onSave={saveNew} onUndo={undoNew}
            renderCard={(id) => { const l = byId(id); return l ? card(l, true) : null; }}
            firstNote={(id) => { const c = firstNotes.current.get(id); return c ? firstLetterNote(c) : null; }}
            inUseAfter={(id) => created.current.get(id)?.setUse ?? false}
            onAgain={() => openJourney("new")}
            onClose={() => setJourney(null)}
            onDone={(id) => {
              setJourney(null); setSelId(id);
              requestAnimationFrame(() => pageRef.current?.querySelector('[data-ql5="open"]')?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
            }} />
        </JourneyPanel>
      ) : journey?.kind === "pick" ? (
        <JourneyPanel label="Pick the letters" data="pick">
          <PickPanel key={journey.n} queries={unpicked} agents={agents as Agent[]} letters={ordered}
            onSave={savePicks} onUndo={undoPicks} onClose={() => setJourney(null)} />
        </JourneyPanel>
      ) : null}
    </div>
  );
};
