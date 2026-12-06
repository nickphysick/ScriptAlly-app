/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * QueryLettersPage — `/materials/letters`. Query letters v6 (5–6 Dec; design-refs/query-letters-v6): THE LIST AND THE
 * DESK. Letters you track, not write (v5): each letter is a way of structuring a query letter, and every query that used
 * it counts towards it.
 *
 * The navy page header is exactly v5's (`shell/OpenHeader` in `.qc151.qc153`; the ref's header is not ported). Under it
 * is one workspace: the letter list on the left (`LetterTray`), one letter open on a single surface on the right (the
 * desk: `DeskHead`, then a warm paper left column and the results on the right). v5's row of cards, the open letter
 * beneath it, "Which letter is landing", the full-width band and the foot-of-page retired shelf are gone from this page.
 * Desktop only: below 768px App.tsx sends the route to Materials on the phone.
 *
 * ⚠️ EVERY FIGURE IS `lib/queryLetters`. "In use" is `inUseLetter`; a query's letter is `resolveLetters`; sent and
 *    asked-for-more are `letterFacts`; the no-letter note is `unpickedQueries`; what a letter includes is `letterIncludes`.
 * ⚠️ NO LETTER TEXT IS READ OR WRITTEN. A stored `contentDraft` stays in the database, untouched and unshown.
 * ⚠️ IT WRITES ONLY THROUGH THE EXISTING WRITERS, and every write has an Undo (no confirm dialogs):
 *    - which letter is in use: `updateManuscriptQuiet({ inUseLetterId })`;
 *    - a new letter: `addVersion` (contentType "ref", `includes`, `compIds`, no text), Undo `deleteVersion`;
 *    - retire / bring back: `archiveVersion` / `restoreVersion`; the name: `updateVersion({ versionName })`;
 *    - what it includes: `updateVersion(includesWrite(…))` — `includes` only, the old `notes` is never touched;
 *    - the comps it mentions: `updateVersion({ compIds })`, which refuses a letter that has gone out (`letterFixed`);
 *    - the letter itself: `updateVersion(letterFileWrite(…))`, its NAME and day only (no upload);
 *    - a picked letter: `updateQuery({ sentVersions: [letterId] })`;
 *    - the letter a query went with, as a file: `updateQuery({ sentLetterFile })`, its NAME only.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { deleteField } from "firebase/firestore";
import { useScriptAllyDb } from "../../lib/db";
import { useToast } from "../toast/ToastProvider";
import { ComponentType, type Agent, type ManuscriptVersion, type Query } from "../../types";
import { scopedManuscript } from "../../lib/manuscriptSummary";
import { buildRows } from "../../lib/analytics";
import { manuscriptComps, normalizeComp } from "../../lib/comps";
import { compKey, letterFixed, withCompIds } from "../../lib/compUsage";
import { dayMonth } from "../../lib/dates";
import {
  cleanIncludes, earlierUnrecorded, firstLetterNote, includesWrite, inUseLetter, isLiveLetter, letterFacts, letterFileWrite, letterIncludes,
  lettersFor, lettersTitle, pageOrder, resolveLetters, resultGroups, sortQueries, unpickedQueries, type LetterFacts, type SortKey,
} from "../../lib/queryLetters";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { ESC_LEVEL, useEscapeLayer } from "../../lib/escapeStack";
import { agentPrimary } from "../../lib/agentDisplay";
import { OpenHeader } from "../shell/OpenHeader";
import { DayOne, I } from "./v5/LettersV5";
import { JourneyPanel, NewLetterPanel, PickPanel, QlPop, type NewLetterInput } from "./v5/LetterJourneys";
import {
  CompsBlock, DeskHead, IncludesBlock, LetterFileBlock, LetterRow, LetterTray, WorkspaceSkeleton, type RenameState, type RowData,
} from "./v6/LettersV6";
import { QueriesTable, ResultsBlock } from "./v6/DeskResults";
/* the Query Centre's navy header, reused: `shell/OpenHeader` in a `.qc151.qc153` wrapper, dressed by its own sheets */
import "../queries/centre/qcv1531.css";
import "../queries/centre/qcv1534.css";
import "../queries/centre/qcv154.css";
import "../queries/centre/qcv156.css";
import "./v5/qlv5.css";
import "./v6/qlv6.css";
import { revealDesk, useDeskFit } from "./v6/deskFit";

/** The navy header's drawing: the hawk at the writing desk (v2's; swap the file and bump `?v=` to change it). */
export const QL_HEADER_ART = "/images/letters/query-letters-header.webp?v=ebdfd65b";
export const QUERY_LETTERS_TITLE = "Query letters";
export const NO_LETTERS_TITLE = "No query letters yet";
export const SAVE_FAILED = "That didn't save. Check your connection and try again.";
/** the page's toasts ride one channel, so a new one replaces the last and opening a journey clears it */
export const QL_TOAST = "qlv5";
/** the file kinds the attach choosers offer (kept by name only) */
export const LETTER_FILE_ACCEPT = ".doc,.docx,.pdf,.txt,.rtf,.odt,.pages";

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

type Pop = { kind: "att"; q: Query; anchor: HTMLElement };
type Journey = { kind: "new"; n: number } | { kind: "pick"; n: number };

export const QueryLettersPage: React.FC<{ active?: boolean }> = ({ active = true }) => {
  const db = useScriptAllyDb();
  const {
    manuscripts, packages, queries, activities, agents, versions, collectionsReady,
    updateManuscriptQuiet, addVersion, updateVersion, deleteVersion, archiveVersion, restoreVersion, updateQuery,
  } = db;
  const { showToast, clearToasts } = useToast();
  const location = useLocation();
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
  const rowOf = useCallback((l: ManuscriptVersion): RowData => { const f = facts.get(l.id); return { letter: l, sent: f?.sent ?? 0, more: f?.more ?? 0 }; }, [facts]);

  const pageRef = useRef<HTMLDivElement>(null);
  const dkRef = useRef<HTMLDivElement>(null);
  const dlRef = useRef<HTMLDivElement>(null);
  const qsRef = useRef<HTMLDivElement>(null);
  usePortHeight(pageRef, active);

  /* ── page state ── */
  const [selId, setSelId] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop | null>(null);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [showRet, setShowRet] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [compPop, setCompPop] = useState(false);
  const [rename, setRename] = useState<RenameState | null>(null);
  /* the table's order: Status, furthest along first, by default; the same column again reverses it */
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "status", d: 1 });
  const partRef = useRef<HTMLInputElement>(null);
  const penRef = useRef<HTMLButtonElement>(null);
  const compPopRef = useRef<HTMLDivElement>(null);
  const compAddRef = useRef<HTMLButtonElement>(null);
  const firstNotes = useRef(new Map<string, number>());
  const journeyN = useRef(0);

  /* selection: the in-use letter by default, and back to it when the selected letter goes */
  const liveIds = useMemo(() => new Set(live.map((v) => v.id)), [live]);
  const sel = selId && liveIds.has(selId) ? selId : use?.id ?? ordered[0]?.id ?? null;
  const selLetter = live.find((v) => v.id === sel) ?? null;
  const n = live.length;

  /* a new letter on the desk: nothing half-done carries over, and its left column starts at the top */
  useEffect(() => {
    setAdding(false); setDraft(""); setCompPop(false); setRename(null);
    if (dlRef.current) dlRef.current.scrollTop = 0;
    if (qsRef.current) qsRef.current.scrollTop = 0;
  }, [sel]);
  /* a changed sort starts the table at the top; attaching (or anything else) keeps its place */
  const sortKey = `${sort.k}:${sort.d}`;
  useEffect(() => { if (qsRef.current) qsRef.current.scrollTop = 0; }, [sortKey]);
  const onSort = (k: SortKey) => setSort((s) => (s.k === k ? { k, d: s.d > 0 ? -1 : 1 } : { k, d: 1 }));

  const toast = (message: string, undo?: () => Promise<void>) => showToast({ message, replaces: QL_TOAST, ...(undo ? { undo, undoneMessage: "Undone." } : {}) });
  const openJourney = (kind: Journey["kind"]) => {
    setPop(null); setCompPop(false);
    clearToasts?.(QL_TOAST);
    setJourney({ kind, n: ++journeyN.current });
  };
  /* choosing a letter brings the fitted workspace into view (the ref's reveal()) */
  const select = (id: string) => { setSelId(id); requestAnimationFrame(() => revealDesk(dkRef.current)); };

  /* ── which letter is in use ── */
  const useFor = async (id: string) => {
    if (!ms || id === use?.id) return;
    const before = ms.inUseLetterId;
    setSelId(id);
    await updateManuscriptQuiet(ms.id, { inUseLetterId: id });
    toast(`New queries now go out with ${byId(id)?.versionName ?? "this letter"}.`, async () => {
      await updateManuscriptQuiet(ms.id, { inUseLetterId: before ?? (deleteField() as unknown as string) });
    });
  };

  /* ── retire and bring back: retiring folds the retired letters open, so the letter can be seen going there ── */
  const retire = async (id: string) => {
    const l = byId(id);
    if (!l || id === use?.id) return; /* a letter in use cannot be retired */
    setSelId(null);
    setShowRet(true);
    await archiveVersion(id);
    toast(`${l.versionName} retired. You can bring it back at any time.`, async () => { await restoreVersion(id); });
  };
  const bringBack = async (id: string) => {
    const l = byId(id);
    if (!l) return;
    setSelId(id);
    await restoreVersion(id);
    toast(`${l.versionName} is back.`, async () => { await archiveVersion(id); });
  };

  /* ── rename: the name becomes a field; Enter or the tick saves, Escape or the cross cancels, focus goes back to the pencil ── */
  /* ⚠️ focus goes back to the pencil AFTER the render that brings it back: the pencil is not there while the name is a
     field, and after the awaited save a requestAnimationFrame could run before React committed (QL6-J4, 6 Dec) */
  const penBack = useRef(false);
  const renameEnd = () => { penBack.current = true; setRename(null); };
  useEffect(() => { if (!rename && penBack.current) { penBack.current = false; penRef.current?.focus(); } }, [rename]);
  const renameSave = async () => {
    if (!rename || !selLetter) return;
    const next = rename.value.trim();
    if (!next) { setRename({ ...rename, err: "Give the letter a name." }); return; }
    if (next === selLetter.versionName) { renameEnd(); return; }
    if (letters.some((l) => l.id !== selLetter.id && l.versionName.trim().toLowerCase() === next.toLowerCase())) {
      setRename({ ...rename, err: `You already have a letter called ${next}.` });
      return;
    }
    const l = selLetter;
    const before = l.versionName;
    const err = await updateVersion(l.id, { versionName: next.slice(0, 256) });
    if (err) { setRename({ ...rename, err }); return; }
    renameEnd();
    toast(`Renamed to ${next}.`, async () => { await updateVersion(l.id, { versionName: before }, { restoring: true }); });
  };
  useEscapeLayer(!!rename && active && !journey, renameEnd, ESC_LEVEL.page);

  /* ── what it includes ── */
  const includes = selLetter ? letterIncludes(selLetter) : [];
  const addPart = async () => {
    if (!selLetter) return;
    const v = draft.trim();
    if (!v) { setAdding(false); return; }
    const err = await updateVersion(selLetter.id, includesWrite([...includes, v]));
    if (err) { toast(SAVE_FAILED); return; }
    setDraft("");
    requestAnimationFrame(() => partRef.current?.focus());
  };
  const removePart = async (i: number) => {
    if (!selLetter) return;
    const l = selLetter;
    const had = Array.isArray(l.includes) ? [...l.includes] : null;
    const err = await updateVersion(l.id, includesWrite(includes.filter((_, j) => j !== i)));
    if (err) { toast(SAVE_FAILED); return; }
    toast(`Removed from ${l.versionName}.`, async () => { await updateVersion(l.id, { includes: had ?? deleteField() }, { restoring: true }); });
  };
  useEffect(() => { if (adding) requestAnimationFrame(() => partRef.current?.focus()); }, [adding]);
  useEscapeLayer(adding && active && !journey, () => { setAdding(false); setDraft(""); }, ESC_LEVEL.page);

  /* ── comps: a key per library comp; ids are minted on first write, as the Comparable titles picker does ── */
  const compOptions = useMemo(() => comps.map((c, i) => ({ key: compKey(c, i), title: c.title, media: c.media })), [comps]);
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
  const selNamed = selLetter ? namedOf(selLetter.compIds) : [];
  /* comps v25's rule, read and kept as it is: a letter that has gone out with its comps recorded keeps them */
  const selFixed = selLetter ? letterFixed(selLetter, queries as Query[], versions, packages) : false;
  const restOptions = compOptions.filter((o) => {
    const c = comps.find((x, i) => compKey(x, i) === o.key);
    return !(c?.id && (selLetter?.compIds ?? []).includes(c.id));
  });
  const pickComp = async (key: string) => {
    if (!selLetter) return;
    const l = selLetter;
    setCompPop(false);
    const had = Array.isArray(l.compIds) ? [...l.compIds] : null;
    const [id] = await idsForKeys([key]);
    if (!id) return;
    const err = await updateVersion(l.id, { compIds: [...(had ?? []).filter((x) => x !== id), id] });
    if (err) { toast(err); return; }
    requestAnimationFrame(() => compAddRef.current?.focus());
  };
  const removeComp = async (id: string) => {
    if (!selLetter) return;
    const l = selLetter;
    const had = Array.isArray(l.compIds) ? [...l.compIds] : null;
    const title = comps.find((c) => c.id === id)?.title ?? "That comp";
    const err = await updateVersion(l.id, { compIds: (had ?? []).filter((x) => x !== id) });
    if (err) { toast(err); return; }
    toast(`${title} removed from ${l.versionName}.`, async () => { await updateVersion(l.id, { compIds: had ?? deleteField() }, { restoring: true }); });
  };
  useEscapeLayer(compPop && active && !journey, () => { setCompPop(false); compAddRef.current?.focus(); }, ESC_LEVEL.page);
  useEffect(() => {
    if (!compPop) return undefined;
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (compPopRef.current?.contains(t) || compAddRef.current?.contains(t)) return;
      setCompPop(false);
    };
    document.addEventListener("mousedown", down, true);
    return () => document.removeEventListener("mousedown", down, true);
  }, [compPop]);

  /* ── the letter itself: one copy kept on the letter, by name only, with the day it was attached ── */
  const lfRef = useRef<HTMLInputElement>(null);
  const lfFor = useRef<ManuscriptVersion | null>(null);
  const attachLetterFile = () => { if (!selLetter) return; lfFor.current = selLetter; if (lfRef.current) { lfRef.current.value = ""; lfRef.current.click(); } };
  const onLetterFile = async (file: File | undefined) => {
    const l = lfFor.current;
    lfFor.current = null;
    if (!file || !l) return;
    const before = { letterFile: l.letterFile, letterFileAt: l.letterFileAt };
    const err = await updateVersion(l.id, letterFileWrite(file.name, new Date()));
    if (err) { toast(SAVE_FAILED); return; }
    toast(before.letterFile ? "Letter file replaced." : `Letter attached to ${l.versionName}.`, async () => {
      await updateVersion(l.id, { letterFile: before.letterFile ?? deleteField(), letterFileAt: before.letterFileAt ?? deleteField() }, { restoring: true });
    });
  };
  const removeLetterFile = async () => {
    if (!selLetter?.letterFile) return;
    const l = selLetter;
    const had = { letterFile: l.letterFile, letterFileAt: l.letterFileAt };
    const err = await updateVersion(l.id, { letterFile: deleteField(), letterFileAt: deleteField() });
    if (err) { toast(SAVE_FAILED); return; }
    toast(`${had.letterFile} removed.`, async () => { await updateVersion(l.id, { letterFile: had.letterFile, letterFileAt: had.letterFileAt ?? deleteField() }, { restoring: true }); });
  };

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
    const includes = cleanIncludes(inp.includes);
    if (includes.length) v.includes = includes;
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
    return prior.size > 0;
  };
  const undoPicks = async () => {
    await Promise.all([...picked.current].map(([qid, was]) => updateQuery(qid, { sentVersions: was ?? (deleteField() as unknown as string[]) })));
    picked.current = new Map();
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
  const agentById = useMemo(() => new Map((agents as Agent[]).map((a) => [a.id, a])), [agents]);
  const selFacts = selLetter ? facts.get(selLetter.id) ?? null : null;
  const selRows = selFacts ? sortQueries(selFacts.qs, sort.k, sort.d, (q) => agentPrimary(agentById.get(q.agentId))) : [];
  const selGroups = selFacts ? resultGroups(selFacts, rows) : { full: 0, partial: 0, waiting: 0, closed: 0 };

  /* fitted to the screen at 1100px and up, once there is a letter on the desk (deskFit.ts) */
  const fitH = useDeskFit(dkRef, active && !loading && !!selLetter);

  const desk = selLetter ? (
    <section className="ql6-desk" data-ql6="desk" data-id={selLetter.id} aria-label={selLetter.versionName}>
      <DeskHead letter={selLetter} inUse={selLetter.id === use?.id} rename={rename} penRef={penRef}
        onUse={() => void useFor(selLetter.id)}
        onRenameStart={() => setRename({ value: selLetter.versionName, err: null })}
        onRenameChange={(value) => setRename({ value, err: null })}
        onRenameSave={() => void renameSave()} onRenameCancel={renameEnd}
        onRetire={() => void retire(selLetter.id)} />
      <div className="ql6-dg">
        <div ref={dlRef} className="ql6-dl" data-ql6="desk-left">
          <IncludesBlock items={includes} adding={adding} draft={draft} inputRef={partRef}
            onDraft={setDraft} onStartAdd={() => setAdding(true)} onAdd={() => void addPart()} onCloseAdd={() => { setAdding(false); setDraft(""); }}
            onRemove={(i) => void removePart(i)} />
          <CompsBlock named={selNamed} fixed={selFixed} options={restOptions} popOpen={compPop} popRef={compPopRef} addRef={compAddRef}
            onTogglePop={() => setCompPop((o) => !o)} onPick={(k) => void pickComp(k)} onRemove={(id) => void removeComp(id)} />
          <LetterFileBlock file={selLetter.letterFile?.trim() || null} at={selLetter.letterFileAt ? dayMonth(selLetter.letterFileAt) : null}
            onAttach={attachLetterFile} onRemove={() => void removeLetterFile()} />
        </div>
        <div className="ql6-dr" data-ql6="desk-right">
          <ResultsBlock sent={selFacts?.sent ?? 0} more={selFacts?.more ?? 0} groups={selGroups} />
          <QueriesTable rows={selRows} sent={selFacts?.sent ?? 0} agents={agentById} sort={sort} bodyRef={qsRef}
            fileOf={(q) => q.sentLetterFile?.trim() || null} attPopFor={pop?.kind === "att" ? pop.q.id : null}
            onSort={onSort} onOpenQuery={(q) => openQueryPanel(q.id, "other")} onAttach={attach}
            onAttPop={(q, anchor) => setPop((p) => (p?.kind === "att" && p.q.id === q.id ? null : { kind: "att", q, anchor }))} />
        </div>
      </div>
    </section>
  ) : null;

  return (
    <div ref={pageRef} className="ql5p ql5s ql6p" data-ql="page" data-ql5-state={loading ? "loading" : n === 0 ? "day-one" : n === 1 ? "one" : "many"}>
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

      {loading ? <WorkspaceSkeleton /> : (
        <div ref={dkRef} className={`ql6-dk${fitH ? " fit" : ""}`} data-ql6="workspace" data-fit={fitH ?? undefined}
          style={fitH ? ({ "--dkh": `${fitH}px` } as React.CSSProperties) : undefined}>
          <LetterTray rows={ordered.map(rowOf)} inUseId={use?.id ?? null} selId={sel} onSelect={select} onNew={() => openJourney("new")}
            unpicked={n ? unpicked.length : 0} onPick={() => openJourney("pick")}
            retired={retired.map(rowOf)} showRetired={showRet} onToggleRetired={() => setShowRet((s) => !s)} onBack={(id) => void bringBack(id)} />
          {desk ?? <div className="ql6-day1" data-ql6="day-one"><DayOne /></div>}
        </div>
      )}

      {pop?.kind === "att" && pop.q.sentLetterFile ? (
        <QlPop anchor={pop.anchor} label="The letter you sent" data="att-pop" onClose={() => setPop(null)}>
          <p><b>{pop.q.sentLetterFile}</b><br />The letter {firstOf(pop.q)} got.</p>
          <button type="button" className="ql5-opt" data-ql5="att-replace" onClick={() => attach(pop.q)}>{I.swap}Replace it</button>
          <button type="button" className="ql5-opt danger" data-ql5="att-remove" onClick={() => void removeFile(pop.q)}>{I.bin}Remove it</button>
          <small>QueryHawk keeps the file's name so you know which one went. The file itself stays where it is.</small>
        </QlPop>
      ) : null}
      <input ref={fileRef} type="file" hidden accept={LETTER_FILE_ACCEPT} data-ql5="file-input" onChange={(e) => void onFile(e.target.files?.[0])} />
      <input ref={lfRef} type="file" hidden accept={LETTER_FILE_ACCEPT} data-ql6="lf-input" onChange={(e) => void onLetterFile(e.target.files?.[0])} />

      {journey?.kind === "new" ? (
        <JourneyPanel label="A new letter" data="new">
          <NewLetterPanel key={journey.n} first={n === 0} names={letters.map((l) => l.versionName)} comps={compOptions}
            onSave={saveNew} onUndo={undoNew}
            renderCard={(id) => { const l = byId(id); return l ? <div className="ql6p"><LetterRow row={rowOf(l)} inUse={created.current.get(id)?.setUse ?? false} selected={false} still /></div> : null; }}
            firstNote={(id) => { const c = firstNotes.current.get(id); return c ? firstLetterNote(c) : null; }}
            inUseAfter={(id) => created.current.get(id)?.setUse ?? false}
            onAgain={() => openJourney("new")}
            onClose={() => setJourney(null)}
            onDone={(id) => { setJourney(null); setSelId(id); }} />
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
