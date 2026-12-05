/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ══ VERSIONS v7 — /manuscripts/versions, the family tree (desktop) ═══════════════════════════════════════════════
 *
 * Design authority: design-refs/versions-v7/versions-v7.html (structure, order, copy, spacing and interactions). It is
 * NOT authority for parts the app already has: the navy header and slim bar are WorkspaceNavyHeader; the founding band,
 * StatusDot, toast, the Query letters v5 journey panel, popover and postmark are the app's own (letters/v5, imported).
 * The data layer is v2's, unchanged: every figure is lib/versionsV2, every write lib/bookVersions + ONE
 * db.writeVersionChange batch; the tree's geometry, words and timeline maths are lib/versionsV7.
 *
 * The page, top to bottom: the navy header ("{n} versions", "of {title}", + New version · How it works) → the founding
 * writer band → the notice for queries with no version recorded → the tree (no heading, no sheet) → the open version, on
 * its sheet → "When each version went out", on its sheet → the Archived shelf. With no versions: the header, the band
 * and the three step cards. Pro (and founding writers); Free sees v2's lock, as built.
 *
 * ⚠️ THE ROUTE STAYS /manuscripts/versions, AND THIS FILE KEEPS ITS NAME — App.tsx and every route register import it.
 * ⚠️ EVERY UNDO IS THE SNAPSHOT TAKEN BEFORE ITS WRITE (absent stays absent).
 * ⚠️ THE PAGE ROOT IS NOT `.vv2`: v2's generated sheet reverts every descendant of `.vv2` (`:where(*) { all: revert }`).
 *    Only the lock card's host carries it, so v2's lock card keeps its look.
 * ⚠️ NO WRITING ADVICE ANYWHERE. The page reports figures.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useScriptAllyDb } from "../../lib/db";
import { useToast } from "../toast/ToastProvider";
import type { Agent, Query } from "../../types";
import { scopedManuscript } from "../../lib/manuscriptSummary";
import {
  archiveVersion, bringBackVersion, editVersion, nameProblem, newBookVersionId, saveNewVersion, setInUse, versionSnapshot,
  type EditVersionInput, type VersionFields,
} from "../../lib/bookVersions";
import { buildRows } from "../../lib/analytics";
import { versionsUnlocked } from "../../lib/entitlements";
import { VERSION_NOT_SURE, firstSaveMessage, hasGoneOut, versionsModel } from "../../lib/versionsV2";
import { factsCounts } from "../../lib/versionsV6";
import { versionsTitle } from "../../lib/versionsV7";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { queriesForIds } from "../../lib/queriesFilterParam";
import {
  VERSIONS_CHECKLIST, VERSIONS_GUIDE_HIDDEN_PATH, VERSIONS_GUIDE_SEEN_PATH, VERSIONS_GUIDE_UNHIDE_PATH, VERSIONS_LOCKED, VERSIONS_STEP_TEXT,
  versionsGuideDonePath, versionsGuideOf, type VersionsGuideKey,
} from "../../lib/pageChecklist";
import { WorkspacePageGrid } from "../shell/WorkspacePageGrid";
import { PageChecklist } from "../shell/guide/PageChecklist";
import { WorkspaceNavyHeader } from "../shell/WorkspaceNavyHeader";
import { I } from "../letters/v5/LettersV5";
import { JourneyPanel, QlPop } from "../letters/v5/LetterJourneys";
import { agentLine, today } from "./v2Bits";
import { Explainer, Layer, ModalShell, Picker } from "./V2Overlays";
import { V7DayOne, V7Founding, V7Notice, V7Shelf } from "./v7/V7Parts";
import { V7Tree, layoutOf } from "./v7/V7Tree";
import { V7Open, type EditResult } from "./v7/V7Open";
import { V7Timeline } from "./v7/V7Timeline";
import { PickThemPanel } from "./v7/V7Journeys";
import { EMPTY_DRAFT, V8Composer, fromOf, type ComposerDraft, type ComposerErr } from "./v8/V8Composer";
import { keepInUse } from "../../lib/versionsV7";
import { addChanges } from "../../lib/versionsV8";
import "./versionsV2.css";
import "./versionsV2.app.css";
import "../letters/v5/qlv5.css";
import "../letters/v5/qlv5j.css";
import "./v7/versionsV7.css";
import "./v8/versionsV8.css";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";
const SCROLLS = "/images/versions/versions-scrolls-hawk.webp";
const CHANNEL = "vv7";

/* ⚠️ A REVIEW AID FOR THE FREE STATE, DEV BUILDS ONLY (as v1): with founding access on, no account is locked, so the
   lock is reachable on dev through `sessionStorage["sa.dev.versionsFree"] = "1"`. MODE is statically replaced, so a
   production build carries none of this. */
const reviewFree = (): boolean => {
  if (import.meta.env.MODE === "production") return false;
  try { return sessionStorage.getItem("sa.dev.versionsFree") === "1"; } catch { return false; }
};

type Pop = { kind: "use" | "arch"; anchor: HTMLElement } | null;
type Journey = { kind: "pick"; n: number } | null;
type Stamp = { id: string; word: string; n: number } | null;

/** The page scroller and the slim bar's published height (`--wpg-stuck-h`). */
const scrollerOf = (el: HTMLElement | null): { sc: HTMLElement | null; stuck: number } => {
  const sc = el?.closest<HTMLElement>(".wpg-scroll") ?? null;
  const wpg = el?.closest<HTMLElement>(".wpg") ?? null;
  const stuck = wpg ? parseFloat(getComputedStyle(wpg).getPropertyValue("--wpg-stuck-h")) || 0 : 0;
  return { sc, stuck };
};

/**
 * Query letters v5's QlPop opens BELOW its anchor and never flips (letters/v5 is import-only here). It follows the page
 * as it scrolls, so before opening one near the foot of the screen the page scrolls just enough to leave it room.
 */
const POP_ROOM = 300;
const roomFor = (anchor: HTMLElement) => {
  const { sc } = scrollerOf(anchor);
  if (!sc) return;
  const bottom = Math.min(sc.getBoundingClientRect().bottom, window.innerHeight);
  const short = anchor.getBoundingClientRect().bottom + POP_ROOM - bottom;
  if (short > 0) sc.scrollBy({ top: short });
};

export const VersionsV2Page: React.FC<{ onNavigate: (tab: string, subPage?: string) => void; active?: boolean }> = ({ active = true }) => {
  const db = useScriptAllyDb();
  const { manuscripts, packages, queries, activities, agents, versions: materials, currentUser, collectionsReady, writeVersionChange, updateUserPaths } = db;
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);
  const locked = reviewFree() || !versionsUnlocked(db.entitlement);
  /* the band says "You have full access as a founding writer": only true of a founding writer, so only they see it */
  const founding = db.entitlement?.basis === "founding";

  const msQueries = useMemo(() => (ms ? (queries as Query[]).filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const rows = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const m = useMemo(() => versionsModel(ms, msQueries, packages, materials, rows), [ms, msQueries, packages, materials, rows]);
  const agentById = useMemo(() => new Map((agents as Agent[]).map((a) => [a.id, a])), [agents]);
  const layout = useMemo(() => layoutOf(m), [m]);
  /* one funnel scale across every card: the most-sent live version */
  const scaleMax = useMemo(() => Math.max(1, ...m.live.map((v) => m.facts.get(v.id)?.n ?? 0)), [m]);
  const fresh = m.versions.length === 0;

  const [how, setHow] = useState(false);
  /** the query whose version is being changed (the open sheet's swap button; ruling 4, 3 Dec) */
  const [moving, setMoving] = useState<Query | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop>(null);
  const [journey, setJourney] = useState<Journey>(null);
  const [stamp, setStamp] = useState<Stamp>(null);
  const [stampKey, setStampKey] = useState<string | null>(null);
  const [freshShelf, setFreshShelf] = useState<ReadonlySet<string>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  const reveal = useRef<{ id: string } | null>(null);
  /* ── the Making changes card: its draft lives here, so typed values survive every re-render until saved ── */
  const [draft, setDraftState] = useState<ComposerDraft>(EMPTY_DRAFT);
  const setDraft = useCallback((f: (d: ComposerDraft) => ComposerDraft) => setDraftState(f), []);
  const [cErr, setCErr] = useState<ComposerErr>(null);
  const [cBusy, setCBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const chRef = useRef<HTMLInputElement>(null);
  const jn = useRef(0);

  /* the page opens on the version in use; a pick holds until it stops being live (an Undo of its save, an archive) */
  const sel = picked && m.live.some((v) => v.id === picked) ? picked : m.inUse && m.live.some((v) => v.id === m.inUse) ? m.inUse : m.live[0]?.id ?? null;
  const selV = sel ? m.versions.find((v) => v.id === sel) ?? null : null;
  useEffect(() => { setPop(null); }, [sel]);
  useEffect(() => { if (!stamp) return; const t = window.setTimeout(() => setStamp(null), 2400); return () => window.clearTimeout(t); }, [stamp]);
  useEffect(() => { if (!stampKey) return; const t = window.setTimeout(() => setStampKey(null), 2400); return () => window.clearTimeout(t); }, [stampKey]);
  useEffect(() => { if (!freshShelf.size) return; const t = window.setTimeout(() => setFreshShelf(new Set()), 2400); return () => window.clearTimeout(t); }, [freshShelf]);
  const stampOn = (id: string, word: string) => setStamp((s) => ({ id, word, n: (s?.n ?? 0) + 1 }));

  /* ── selection: scroll just enough to show the top of the open sheet, never losing the clicked card ── */
  useLayoutEffect(() => {
    const r = reveal.current;
    if (!r || r.id !== sel) return;
    reveal.current = null;
    const root = rootRef.current;
    const open = root?.querySelector<HTMLElement>('[data-vv7="open"]');
    const card = root?.querySelector<HTMLElement>(`[data-vv7="card"][data-id="${CSS.escape(r.id)}"]`);
    const { sc, stuck } = scrollerOf(root ?? null);
    if (!open || !card || !sc) return;
    const box = sc.getBoundingClientRect();
    const top = box.top + stuck + 12;
    const bottom = Math.min(box.bottom, window.innerHeight);
    const want = open.getBoundingClientRect().top + 140 - bottom;
    if (want <= 0) return;
    const room = card.getBoundingClientRect().top - top;
    const by = Math.min(want, Math.max(0, room));
    if (by > 0) sc.scrollBy({ top: by, behavior: "smooth" });
  }, [sel]);

  /* ── the guide ── */
  const guide = versionsGuideOf(currentUser);
  const doneMap = useMemo(() => ({ ...guide.done, ...(m.versions.some((v) => !v.original) ? { add: true } : {}) }), [guide.done, m.versions]);
  const tick = useCallback((k: VersionsGuideKey) => { if (!guide.done[k]) void updateUserPaths(versionsGuideDonePath(k)); }, [guide.done, updateUserPaths]);
  const disabled = useMemo(() => {
    const d: Partial<Record<VersionsGuideKey, string>> = {};
    if (!doneMap.edit && !m.versions.length) d.edit = VERSIONS_LOCKED.edit;
    if (!doneMap.use && m.live.length < 2) d.use = VERSIONS_LOCKED.use;
    if (!doneMap.check && !m.versions.some((v) => (m.facts.get(v.id)?.n ?? 0) > 0)) d.check = VERSIONS_LOCKED.check;
    return d;
  }, [doneMap, m]);
  const targetFor = useCallback((k: VersionsGuideKey) => {
    const page = document.querySelector<HTMLElement>('[data-vv2="page"]');
    const q = (s: string) => page?.querySelector<HTMLElement>(s) ?? null;
    const cards = [...(page?.querySelectorAll<HTMLElement>('[data-vv7="card"]') ?? [])];
    const el = k === "add" ? q('[data-wsnh-page="versions"] [data-vv2="new"]')
      : k === "edit" ? q('[data-vv7="pen-changes"]') ?? q('[data-vv7="pen-name"]')
        : k === "use" ? q('[data-vv7="use"]') ?? q('[data-vv7="in-use"]')
          : cards.find((c) => !c.querySelector('[data-vv7="card-fig"]')?.textContent?.startsWith("Not sent")) ?? cards[0] ?? null;
    return { el, text: VERSIONS_STEP_TEXT[k] };
  }, []);

  /* ── writes: one batch each, Undo is the snapshot ── */
  const undoTo = useCallback((before: VersionFields, after?: () => void) => async () => {
    if (!ms) return;
    await writeVersionChange(ms.id, before);
    after?.();
  }, [ms, writeVersionChange]);
  const write = useCallback(async (fields: VersionFields | string): Promise<VersionFields | null> => {
    if (!ms || locked) return null;
    if (typeof fields === "string") { showToast({ message: "That couldn't be saved. Nothing has changed.", replaces: CHANNEL }); return null; }
    const before = versionSnapshot(ms);
    const ok = await writeVersionChange(ms.id, fields);
    if (!ok) { showToast({ message: "That didn't save. Check your connection and try again.", replaces: CHANNEL }); return null; }
    return before;
  }, [ms, locked, writeVersionChange, showToast]);

  const onEdit = async (input: EditVersionInput): Promise<EditResult> => {
    if (!ms || !selV || locked) return "failed";
    const fields = editVersion(ms, selV.id, input, hasGoneOut(m, selV.id));
    if (typeof fields === "string") return fields;
    const before = versionSnapshot(ms);
    const ok = await writeVersionChange(ms.id, fields);
    if (!ok) return "failed";
    tick("edit");
    setStampKey(`${input.name !== undefined ? "name" : input.changes !== undefined ? "changes" : "words"}:${selV.id}`);
    showToast({ message: "Saved.", replaces: CHANNEL, undo: undoTo(before), undoneMessage: "Undone." });
    return "ok";
  };

  /** "Save version": the card's draft → one saveNewVersion batch, the switch applied with v7's keepInUse. */
  const onSaveNew = async () => {
    if (!ms || locked || cBusy) return;
    const first = m.versions.length === 0;
    const nm = draft.name.trim();
    if (!nm) { setCErr("name"); nameRef.current?.focus(); return; }
    if (nameProblem(nm, m.versions) === "taken") { setCErr("dupe"); nameRef.current?.focus(); return; }
    const changes = draft.text.trim() ? addChanges(draft.list, [draft.text]) : draft.list;
    if (!changes.length) { setCErr("change"); chRef.current?.focus(); return; }
    const parentId = first ? null : fromOf(m, draft);
    const parent = parentId ? m.versions.find((v) => v.id === parentId) ?? null : null;
    const wordCount = !parent ? null : parent.original ? (ms.wordCount > 0 ? ms.wordCount : null) : parent.wordCount;
    const use = first || draft.use;
    const id = newBookVersionId();
    const earlier = m.sentTotal;
    const was = m.inUse;
    const made = saveNewVersion(ms, { name: nm, changes, wordCount, parentId }, today(), { version: id, original: newBookVersionId() });
    setCBusy(true);
    let before: VersionFields | null = null;
    try { before = await write(typeof made === "string" ? made : keepInUse(made, use, was)); } finally { setCBusy(false); }
    if (!before) { setCErr("failed"); return; }
    setDraftState(EMPTY_DRAFT);
    setCErr(null);
    setPicked(id);
    reveal.current = { id };
    tick("add");
    stampOn(id, "Saved");
    showToast({
      message: first ? firstSaveMessage(nm, earlier) : `${nm} saved.`,
      replaces: CHANNEL, undo: undoTo(before), undoneMessage: "Undone.",
    });
  };

  const onUse = async (id: string) => {
    if (!ms) return;
    setPop(null);
    const old = m.inUse;
    const before = await write(setInUse(ms, id));
    if (!before) return;
    if (old && old !== id) tick("use");
    stampOn(id, "In use");
    const nv = m.versions.find((v) => v.id === id);
    showToast({ message: `${nv?.name} is now in use for new queries. Queries already sent don't change.`, replaces: CHANNEL, undo: undoTo(before), undoneMessage: "Undone." });
  };

  const onArchive = async (id: string) => {
    if (!ms) return;
    const v = m.versions.find((x) => x.id === id);
    setPop(null);
    if (!v) return;
    const before = await write(archiveVersion(ms, id, today(), m.inUse));
    if (!before) return;
    setPicked(null);
    setFreshShelf(new Set([id]));
    showToast({ message: `${v.name} archived. Its results stay.`, replaces: CHANNEL, undo: undoTo(before, () => setPicked(id)), undoneMessage: "Undone." });
  };

  const onBringBack = async (id: string) => {
    if (!ms) return;
    const v = m.versions.find((x) => x.id === id);
    const before = await write(bringBackVersion(ms, id));
    if (!before) return;
    setPicked(id);
    stampOn(id, "Back");
    showToast({ message: `${v?.name} is back with your versions.`, replaces: CHANNEL, undo: undoTo(before), undoneMessage: "Undone." });
  };

  const onPicked = async (choice: ReadonlyMap<string, string>): Promise<boolean> => {
    if (!ms || locked || !choice.size) return false;
    const entries = [...choice];
    const before = entries.map(([qid]) => ({ id: qid, bookVersionId: (msQueries.find((q) => q.id === qid)?.bookVersionId ?? null) as string | null }));
    const after = entries.map(([qid, vid]) => ({ id: qid, bookVersionId: vid }));
    const ok = await writeVersionChange(ms.id, null, { queries: after });
    if (!ok) { showToast({ message: "That didn't save. Check your connection and try again.", replaces: CHANNEL }); return false; }
    setJourney(null);
    const k = after.length;
    const left = m.unrecorded.length - k;
    showToast({
      message: `${k} ${k === 1 ? "query" : "queries"} placed.${left > 0 ? ` ${left} still to pick.` : ""}`,
      replaces: CHANNEL, undo: async () => { await writeVersionChange(ms.id, null, { queries: before }); }, undoneMessage: "Undone.",
    });
    return true;
  };

  /** Change one sent query's version: v2's change path, unchanged (one batch; Undo writes the query's old value back). */
  const onMoved = async (picks: Map<string, string | null>, q: Query) => {
    if (!ms || locked) return;
    const entries = [...picks];
    const before = entries.map(([qid]) => ({ id: qid, bookVersionId: (msQueries.find((x) => x.id === qid)?.bookVersionId ?? null) as string | null }));
    const after = entries.map(([qid, vid]) => ({ id: qid, bookVersionId: vid ?? VERSION_NOT_SURE }));
    const ok = await writeVersionChange(ms.id, null, { queries: after });
    if (!ok) { showToast({ message: "That didn't save. Check your connection and try again.", replaces: CHANNEL }); return; }
    setMoving(null);
    const who = agentLine(q, agentById).name;
    const to = entries[0]?.[1] ? m.versions.find((v) => v.id === entries[0][1]) : null;
    showToast({
      message: to ? `${who} now counts towards ${to.name}.` : `${who} is out of the comparison until you choose a version.`,
      replaces: CHANNEL, undo: async () => { await writeVersionChange(ms.id, null, { queries: before }); }, undoneMessage: "Undone.",
    });
  };

  /** Open a version. From a card, a link or a line the page scrolls just enough to show the open sheet. */
  const select = (id: string, scroll: boolean) => {
    if (locked) return;
    setPicked(id);
    if ((m.facts.get(id)?.n ?? 0) > 0) tick("check");
    reveal.current = scroll ? { id } : null;
  };
  /** Every door that opened v7's New version panel: bring the Making changes card into view and focus Name. */
  const openNew = (from: string | null) => {
    if (locked || !ms) return;
    setPop(null);
    if (from) setDraft((d) => ({ ...d, from }));
    const card = rootRef.current?.querySelector<HTMLElement>('[data-vv8="composer"]');
    const { sc, stuck } = scrollerOf(card ?? null);
    if (card && sc) {
      const box = sc.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      if (r.top < box.top + stuck + 16 || r.bottom > Math.min(box.bottom, window.innerHeight)) sc.scrollBy({ top: r.top - box.top - stuck - 24, behavior: "smooth" });
    }
    nameRef.current?.focus({ preventScroll: true });
  };
  const openPick = () => { if (!locked && m.unrecorded.length) { setPop(null); setJourney({ kind: "pick", n: ++jn.current }); } };

  const attrs = { "data-page": "v", "data-tier": locked ? "free" : "pro", "data-ms": fresh ? "fresh" : "full" };
  const state = !collectionsReady ? "loading" : locked ? "locked" : fresh ? (msQueries.length ? "pre" : "fresh") : "filled";
  const inUseV = !fresh ? m.versions.find((v) => v.id === m.inUse) ?? null : null;
  const un = m.unrecorded.length;
  const shelf = m.archived.map((v) => { const c = factsCounts(m.facts.get(v.id)!); return { v, more: c.more, sent: c.sent }; });

  return (
    <WorkspacePageGrid className="vv2-wpg" masthead={null} scrollLabel="Versions">
      <div ref={rootRef} className="vv7 ql5s" data-vv2="page" data-state={state} {...attrs}>
        {ms && collectionsReady ? (
          <PageChecklist page="Versions" items={VERSIONS_CHECKLIST} done={doneMap} seen={guide.seen} hidden={guide.hidden}
            active={active && !locked} ready={collectionsReady} targetFor={targetFor} art={SCROLLS} disabled={disabled}
            onSeen={() => { if (!guide.seen) void updateUserPaths(VERSIONS_GUIDE_SEEN_PATH); }}
            onHide={() => { void updateUserPaths(VERSIONS_GUIDE_HIDDEN_PATH); }}
            onUnhide={() => { void updateUserPaths(VERSIONS_GUIDE_UNHIDE_PATH); }}
            quiet={how || !!journey} empty={fresh} />
        ) : null}
        <div className="ms25">
          <WorkspaceNavyHeader page="versions" art="versions-header" loading={!collectionsReady}
            title={<span data-vv7="title">{versionsTitle(m.live.length)}</span>}
            forLine={ms ? { lead: "of", text: ms.title } : null}
            actions={<>
              <button type="button" className="qc1531-b qc1531-b--n" data-vv2="new" disabled={!ms || locked} onClick={() => openNew(null)}>+ New version</button>
              <button type="button" className="qc1531-b qc1531-b--g" data-vv2="how" onClick={() => setHow(true)}>How it works</button>
            </>}
            bar={ms ? {
              title: "Versions",
              aside: inUseV ? <><em>In use</em><b data-vv7="slim-inuse">{inUseV.name}</b></> : null,
              button: { label: "+ New version", onClick: () => openNew(null), disabled: locked },
            } : null} />

          <div className="v7-lockwrap">
            {locked ? (
              <div className="vv2 v7-lockhost" data-tier="free">
                <div className="mc lockwrap">
                  <div className="qk lockcard" role="region" aria-labelledby="lkH" data-vv2="lock">
                    <div className="qk-st nv"><span>Versions · part of Pro</span><span>{ms?.title ?? ""}</span></div>
                    <div className="bd">
                      <h2 id="lkH">Find out which opening gets agents reading on.</h2>
                      <p className="d">Save each version of your manuscript as it changes. QueryHawk records which one went out with every query, then shows you which is landing.</p>
                      <ul>
                        <li><i>1</i><span><b>A league table.</b> Every version side by side.</span></li>
                        <li><i>2</i><span><b>Every query, by version.</b> One timeline of who saw what.</span></li>
                        <li><i>3</i><span><b>Fix the record.</b> Say which version went, even after it’s sent.</span></li>
                      </ul>
                    </div>
                    <div className="ft">
                      <button type="button" className="p1" data-vv2="plans" onClick={() => navigate("/plans")}>See plans</button>
                      <button type="button" className="p2" onClick={() => setHow(true)}>How it works</button>
                      <small>Plans run only while you’re querying.</small>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="v7-under" inert={locked || undefined} data-vv2="under">
              {founding && !locked ? <V7Founding /> : null}

              {ms && collectionsReady ? (
                <V8Composer m={m} first={fresh} earlier={fresh ? m.sentTotal : 0} draft={draft} setDraft={setDraft}
                  err={cErr} setErr={setCErr} busy={cBusy} onSave={() => void onSaveNew()} nameRef={nameRef} chRef={chRef} />
              ) : null}

              {ms && collectionsReady && fresh ? <V7DayOne /> : null}

              {ms && !fresh ? (
                <>
                  {un ? <V7Notice n={un} onPick={openPick} /> : null}
                  <V7Tree m={m} layout={layout} sel={sel} scaleMax={scaleMax} stamp={stamp} usePopOpen={pop?.kind === "use"}
                    onSelect={(id, how) => select(id, how !== "key")}
                    onUsePop={(anchor) => { if (pop?.kind !== "use") roomFor(anchor); setPop((p) => (p?.kind === "use" ? null : { kind: "use", anchor })); }} />
                  {selV ? (
                    <div className="v7-sheet v7-sheet--open">
                      <V7Open ms={ms} m={m} v={selV} agents={agentById} stampKey={stampKey}
                        onEdit={onEdit}
                        onUse={() => void onUse(selV.id)}
                        onArchiveAsk={(anchor) => { if (pop?.kind !== "arch") roomFor(anchor); setPop((p) => (p?.kind === "arch" ? null : { kind: "arch", anchor })); }}
                        archOpen={pop?.kind === "arch"}
                        onNewFrom={() => openNew(selV.id)}
                        onOpen={(id) => select(id, true)}
                        onOpenQuery={(q) => openQueryPanel(q.id, "other")}
                        onChangeVersion={(q) => { if (!locked) { setPop(null); setMoving(q); } }}
                        onSeeAll={(qs) => navigate(queriesForIds(qs.map((q) => q.id), `Sent with ${selV.name}`))} />
                    </div>
                  ) : null}
                  <div className="v7-sheet v7-sheet--tl">
                    <V7Timeline m={m} sel={sel} today={today()} onSelect={(id) => select(id, false)} />
                  </div>
                  {shelf.length ? <V7Shelf items={shelf} fresh={freshShelf} onBack={(id) => void onBringBack(id)} /> : null}
                </>
              ) : null}
            </div>
          </div>
        </div>

        {pop?.kind === "use" && inUseV ? (
          <QlPop anchor={pop.anchor} label="Which version new queries use" data="use-pop" onClose={() => setPop(null)}>
            <p>New queries use <b>{inUseV.name}</b>.</p>
            {m.live.filter((v) => v.id !== m.inUse).map((v) => (
              <button key={v.id} type="button" className="ql5-opt" data-vv7="use-opt" data-id={v.id} onClick={() => void onUse(v.id)}>{I.swap}Use {v.name} instead</button>
            ))}
            <small>Queries already sent don't change.</small>
          </QlPop>
        ) : null}
        {pop?.kind === "arch" && selV ? (
          <QlPop anchor={pop.anchor} label={`Archive ${selV.name}`} data="arch-pop" onClose={() => setPop(null)}>
            <p><b>Archive {selV.name}?</b> You won't be able to pick it for new queries. Queries already sent with it don't change, and you can bring it back.</p>
            <div className="v7-pop-row">
              <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="arch-keep" onClick={() => setPop(null)}>Keep it</button>
              <button type="button" className="sp-btn sp-btn--fill" data-vv7="arch-go" onClick={() => void onArchive(selV.id)}>Archive</button>
            </div>
          </QlPop>
        ) : null}

        {journey?.kind === "pick" ? (
          <JourneyPanel label="Which version went?" data="vv7-pick">
            <PickThemPanel key={journey.n} m={m} agents={agentById} onSave={onPicked} onClose={() => setJourney(null)} />
          </JourneyPanel>
        ) : null}

        <Layer attrs={attrs}>
          <ModalShell open={!!moving} kind="p" onClose={() => setMoving(null)} vv="picker" k={moving?.id}>
            {moving ? <Picker q={moving} m={m} agents={agentById} onClose={() => setMoving(null)} onSave={(p) => void onMoved(p, moving)} /> : null}
          </ModalShell>
          <ModalShell open={how} kind="m" onClose={() => setHow(false)} vv="how">
            <Explainer onClose={() => setHow(false)} onNew={() => { setHow(false); openNew(null); }} />
          </ModalShell>
        </Layer>
      </div>
    </WorkspacePageGrid>
  );
};
