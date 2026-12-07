/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ══ VERSIONS v11 — /manuscripts/versions, the workspace (desktop) ══════════════════════════════════════════════
 *
 * Design authority: design-refs/versions-v11/versions-v11.html, laid out as the live Query letters page (the live page
 * wins where the two differ on a shared part). Query letters' parts are reused, never restyled for it: the header
 * (MaterialsPageHeader), the explainer (ExplainerCard), the warning band (`.ql7-nq`), the tiles (`.ql6-vr`), the open
 * card (`.ql7-desk`, its navy band and boxes). The data layer is v2's, unchanged: every figure is lib/versionsV2, every
 * write lib/bookVersions + ONE db.writeVersionChange batch; the list, the "most" tag and the batches are lib/versionsV11.
 *
 * The page, top to bottom (Versions v12, design-refs/versions-v12): a visually hidden h1 (no page header) → the
 * explainer card, which leads (no close) → the warning band → "Your versions" → the list and the open version (V11List,
 * V11Open) → "When they went and where they're at" (V11Batches, two or more versions) → Archived. With no versions:
 * the day one only. Pro (and founding writers); Free sees v2's lock, as built.
 *
 * ⚠️ THE ROUTE STAYS /manuscripts/versions, AND THIS FILE KEEPS ITS NAME — App.tsx and every route register import it.
 * ⚠️ EVERY UNDO IS THE SNAPSHOT TAKEN BEFORE ITS WRITE (absent stays absent).
 * ⚠️ THE PAGE ROOT IS NOT `.vv2`: v2's generated sheet reverts every descendant of `.vv2` (`:where(*) { all: revert }`).
 *    Only the lock card's host carries it, so v2's lock card keeps its look.
 * ⚠️ NO WRITING ADVICE ANYWHERE. The page reports figures.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useScriptAllyDb } from "../../lib/db";
import { MATERIALS_MARGINS, MATERIALS_MARGINS_WIDE } from "../materials/materialsMargins";
import { useToast } from "../toast/ToastProvider";
import type { Agent, Query } from "../../types";
import { scopedManuscript } from "../../lib/manuscriptSummary";
import {
  archiveVersion, bringBackVersion, editVersion, nameProblem, newBookVersionId, saveNewVersion, setInUse, versionSnapshot,
  type EditVersionInput, type VersionFields,
} from "../../lib/bookVersions";
import { buildRows } from "../../lib/analytics";
import { versionsUnlocked } from "../../lib/entitlements";
import { VERSION_NOT_SURE, counts, firstSaveMessage, hasGoneOut, laterBy, savedBy, versionsModel } from "../../lib/versionsV2";
import { factsCounts } from "../../lib/versionsV6";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { queriesForIds } from "../../lib/queriesFilterParam";
import {
  VERSIONS_CHECKLIST, VERSIONS_GUIDE_HIDDEN_PATH, VERSIONS_GUIDE_SEEN_PATH, VERSIONS_GUIDE_UNHIDE_PATH, VERSIONS_LOCKED, VERSIONS_STEP_TEXT,
  versionsGuideDonePath, versionsGuideOf, type VersionsGuideKey,
} from "../../lib/pageChecklist";
import { WorkspacePageGrid } from "../shell/WorkspacePageGrid";
import { PageChecklist } from "../shell/guide/PageChecklist";
import { ExplainerCard } from "../materials/ExplainerCard";
import { V12, archivedLink, liveLine } from "../../lib/versionsV12";
import { STAGE_COLOURS } from "../../lib/stageColours";
import { V11, batchesOf, displayNumbers, firstMonthDay, monthColumns, mostAskedForMore, plainOrder, treeOrder } from "../../lib/versionsV11";
import { I } from "../letters/v5/LettersV5";
import { JourneyPanel, QlPop } from "../letters/v5/LetterJourneys";
import { agentLine, sentDay, shortDay, today } from "./v2Bits";
import { pageTo, scrollerOf } from "./v8/V8Parts";
import { V11List } from "./v11/V11List";
import { V11Open, type EditResult, type OpenTab } from "./v11/V11Open";
import { V11Batches, type BatchRow } from "./v11/V11Batches";
import { V11Archived } from "./v11/V11Archived";
import { V12Landing } from "./v12/V12Landing";
import { useHowItWorks } from "../materials/useHowItWorks";
import { PickThemPanel } from "./v7/V7Journeys";
import { EMPTY_DRAFT, V9NewVersion, fromOf, typedWords, wordsOfVersion, type ComposerDraft, type ComposerErr } from "./v9/V9NewVersion";
import { keepInUse } from "../../lib/versionsV7";
import { addChanges } from "../../lib/versionsV8";
import "./versionsV2.css";
import "./versionsV2.app.css";
import "../letters/v5/qlv5.css";
import "../letters/v5/qlv5j.css";
import "../letters/v6/qlv6.css";
import "../letters/v7/qlv7.css";
import "./v7/versionsV7.css";
import "./v8/versionsV8.css";
import "./v9/versionsV9.css";
import "./v10/versionsV10.css";
import "./v11/versionsV11.css";
import "./v12/versionsV12.css";

const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";
const SCROLLS = "/images/versions/versions-scrolls-hawk.webp";
const CHANNEL = "vv7";
/** Versions v11's explainer key (lib/explainerCard: `sa.explainer.versions.{uid}`). v12's card cannot be closed: the
 *  key is no longer read, and the page clears it for the writer (Versions v12, decision 1). */
export const EXPLAINER_CARD = "versions";

/* ⚠️ A REVIEW AID FOR THE FREE STATE, DEV BUILDS ONLY (as v1): with founding access on, no account is locked, so the
   lock is reachable on dev through `sessionStorage["sa.dev.versionsFree"] = "1"`. MODE is statically replaced, so a
   production build carries none of this. */
const reviewFree = (): boolean => {
  if (import.meta.env.MODE === "production") return false;
  try { return sessionStorage.getItem("sa.dev.versionsFree") === "1"; } catch { return false; }
};

type Pop = { kind: "arch"; id: string; anchor: HTMLElement } | { kind: "swap"; q: Query; from: string; anchor: HTMLElement } | null;
type Journey = { kind: "pick"; n: number } | { kind: "new"; n: number } | null;
type Stamp = { id: string; word: string; n: number } | null;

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

  const msQueries = useMemo(() => (ms ? (queries as Query[]).filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const rows = useMemo(() => new Map(buildRows(msQueries, activities, agents as Agent[], Date.now()).map((r) => [r.id, r])), [msQueries, activities, agents]);
  const m = useMemo(() => versionsModel(ms, msQueries, packages, materials, rows), [ms, msQueries, packages, materials, rows]);
  const agentById = useMemo(() => new Map((agents as Agent[]).map((a) => [a.id, a])), [agents]);
  const fresh = m.versions.length === 0;
  /* Versions v11: the list (number order, or the tree), each version's number and figure, the one "Most asked for more" */
  const [connect, setConnect] = useState(false);
  const nums = useMemo(() => displayNumbers(m.versions), [m.versions]);
  const listRows = useMemo(() => (connect ? treeOrder(m.live, m.versions) : plainOrder(m.live)), [connect, m.live, m.versions]);
  const tileCounts = useMemo(() => new Map(m.versions.map((v) => { const c = factsCounts(m.facts.get(v.id)!); return [v.id, { more: c.more, sent: c.sent }]; })), [m]);
  /* "When they went and where they're at": each live version's batches, in number order; the months run from the
     earliest live version's saved month (or an earlier batch's) to this month */
  const batchRows = useMemo<BatchRow[]>(() => [...m.live].sort((a, b) => a.num - b.num).map((v) => {
    const f = m.facts.get(v.id)!;
    return { v, n: nums.get(v.id) ?? 0, sent: factsCounts(f).sent, batches: batchesOf(f.qs, rows) };
  }), [m, nums, rows]);
  const months = useMemo(() => {
    const t = today();
    return monthColumns(firstMonthDay(m.live.map((v) => v.createdDate.slice(0, 10)), batchRows.flatMap((r) => r.batches.map((b) => b.first)), t), t);
  }, [m.live, batchRows]);
  const most = useMemo(() => mostAskedForMore(m.live.map((v) => ({ id: v.id, ...tileCounts.get(v.id)! }))), [m.live, tileCounts]);
  /** the open version's tab: kept when another version is selected */
  const [tab, setTab] = useState<OpenTab>("changes");
  const [focusAdd, setFocusAdd] = useState(0);
  const dkRef = useRef<HTMLDivElement>(null);

  /* Versions v12: the explainer card is always shown (it has no close). v11's stored "closed" flag is cleared, never read. */
  const uid = currentUser?.id ?? null;
  useEffect(() => { if (uid) { try { localStorage.removeItem(`sa.explainer.${EXPLAINER_CARD}.${uid}`); } catch { /* storage off: nothing to clear */ } } }, [uid]);
  const archRef = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop>(null);
  const [journey, setJourney] = useState<Journey>(null);
  const [stamp, setStamp] = useState<Stamp>(null);
  const [freshShelf, setFreshShelf] = useState<ReadonlySet<string>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  /* Versions v12: "How it works" is the landing page swapped in for the workspace (materials/useHowItWorks: `?how=1`,
     one history entry, Escape / Back / the pill return with the scroll position and focus on the card's button) */
  const howBtn = useRef<HTMLButtonElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const hw = useHowItWorks({
    path: "/manuscripts/versions", active, allowed: !!ms && collectionsReady && (locked || !fresh),
    scroller: () => rootRef.current?.closest<HTMLElement>(".wpg-scroll") ?? null, howRef: howBtn, backRef: backBtn,
  });
  /** a version saved from "How it works": once the workspace is back, bring it (and the new version) into view */
  const toWorkspace = useRef(false);
  useEffect(() => {
    if (hw.open || !toWorkspace.current) return;
    toWorkspace.current = false;
    requestAnimationFrame(() => pageTo(dkRef.current, "top"));
  }, [hw.open]);
  /* ── the New version panel: its draft lives here (the panel only draws it); cleared on every open and on a save ── */
  const [draft, setDraftState] = useState<ComposerDraft>(EMPTY_DRAFT);
  const setDraft = useCallback((f: (d: ComposerDraft) => ComposerDraft) => setDraftState(f), []);
  const [cErr, setCErr] = useState<ComposerErr>(null);
  const [cBusy, setCBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const chRef = useRef<HTMLInputElement>(null);
  const jn = useRef(0);

  /* the page opens on the version in use; a pick holds until it stops being live (an Undo of its save, an archive) */
  const sel = picked && m.live.some((v) => v.id === picked) ? picked : m.inUse && m.live.some((v) => v.id === m.inUse) ? m.inUse : m.live[0]?.id ?? null;
  useEffect(() => { setPop((p) => (p?.kind === "swap" ? p : null)); }, [sel]);
  useEffect(() => { if (!stamp) return; const t = window.setTimeout(() => setStamp(null), 2400); return () => window.clearTimeout(t); }, [stamp]);
  useEffect(() => { if (!freshShelf.size) return; const t = window.setTimeout(() => setFreshShelf(new Set()), 2400); return () => window.clearTimeout(t); }, [freshShelf]);
  const stampOn = (id: string, word: string) => setStamp((s) => ({ id, word, n: (s?.n ?? 0) + 1 }));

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
    /* never inside a day-one picture (the real parts, drawing the example) */
    const live = (el: HTMLElement) => !el.closest('[data-vv11="picture"]');
    const q = (s: string) => [...(page?.querySelectorAll<HTMLElement>(s) ?? [])].find(live) ?? null;
    /* Versions v11: edit is the open version's add box, use its "Use for new queries" (else the in-use tile), check
       the first tile that has gone out */
    const tiles = [...(page?.querySelectorAll<HTMLElement>('[data-vv11="tile"]') ?? [])].filter(live);
    const el = k === "add" ? q('[data-vv2="header"] [data-mph="new"]')
      : k === "edit" ? q('[data-vv11="open"] [data-vv8="add-in"]')
        : k === "use" ? q('[data-vv11="use"]') ?? q('[data-vv11="tile"][aria-pressed="true"]')
          : tiles.find((c) => !c.querySelector('[data-vv11="tile-line"]')?.textContent?.startsWith("Not sent")) ?? tiles[0] ?? null;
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

  /** A tile's in-place edit (name and word count) and a column's change add / remove: one editVersion batch each. */
  const editOne = async (id: string, input: EditVersionInput, message: string): Promise<EditResult> => {
    if (!ms || locked) return "failed";
    const fields = editVersion(ms, id, input, hasGoneOut(m, id));
    if (typeof fields === "string") return fields;
    const before = versionSnapshot(ms);
    const ok = await writeVersionChange(ms.id, fields);
    if (!ok) { if (input.changes !== undefined) showToast({ message: "That didn't save. Check your connection and try again.", replaces: CHANNEL }); return "failed"; }
    tick("edit");
    stampOn(id, "Saved");
    showToast({ message, replaces: CHANNEL, undo: undoTo(before), undoneMessage: "Undone." });
    return "ok";
  };
  const onEdit = (id: string, input: EditVersionInput) => editOne(id, input, "Saved.");
  const onChanges = async (id: string, next: string[], kind: "added" | "removed") =>
    (await editOne(id, { changes: next }, kind === "added" ? "Change added." : "Change removed.")) === "ok";

  /** "Save version": the panel's draft → one saveNewVersion batch, the switch applied with v7's keepInUse. */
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
    /* the typed count, else the Started-from version's (the hint says which) */
    const wordCount = typedWords(draft.words) ?? wordsOfVersion(parent, ms);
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
    setJourney(null);
    setPicked(id);
    if (hw.open) { toWorkspace.current = true; hw.close("none"); }
    setFocusAdd((n) => n + 1);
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
    setPop(null);
    const who = agentLine(q, agentById).name;
    const to = entries[0]?.[1] ? m.versions.find((v) => v.id === entries[0][1]) : null;
    showToast({
      message: to ? `${who} now counts towards ${to.name}.` : `${who} is out of the comparison until you choose a version.`,
      replaces: CHANNEL, undo: async () => { await writeVersionChange(ms.id, null, { queries: before }); }, undoneMessage: "Undone.",
    });
  };

  /** Select a version (no write). `page` also brings the list and the open version into view. */
  const select = (id: string, page: boolean) => {
    if (locked) return;
    setPicked(id);
    if ((m.facts.get(id)?.n ?? 0) > 0) tick("check");
    if (page) requestAnimationFrame(() => pageTo(dkRef.current, "top"));
  };
  /** The four doors (the header, a tile's "New version from this", the ghost column, the day-one card): the panel,
   *  opened on a clean draft, Started from preset to `from` when given. Focus lands in Name (the drawer's first field). */
  const openNew = (from: string | null) => {
    if (locked || !ms) return;
    setPop(null);
    setDraftState({ ...EMPTY_DRAFT, from });
    setCErr(null);
    setJourney({ kind: "new", n: ++jn.current });
  };
  const openPick = () => { if (!locked && m.unrecorded.length) { setPop(null); setJourney({ kind: "pick", n: ++jn.current }); } };

  const attrs = { "data-page": "v", "data-tier": locked ? "free" : "pro", "data-ms": fresh ? "fresh" : "full" };
  const state = !collectionsReady ? "loading" : locked ? "locked" : fresh ? (msQueries.length ? "pre" : "fresh") : "filled";
  const archV = pop?.kind === "arch" ? m.versions.find((v) => v.id === pop.id) ?? null : null;
  const swapQ = pop?.kind === "swap" ? pop : null;
  const swapFrom = swapQ ? m.versions.find((v) => v.id === swapQ.from) ?? null : null;
  const togglePop = (next: NonNullable<Pop>, same: boolean) => { if (same) { setPop(null); return; } roomFor(next.anchor); setPop(next); };
  const selV = sel ? m.live.find((v) => v.id === sel) ?? null : null;
  const un = m.unrecorded.length;
  /* the box bands' colours, read as Query letters reads them (the Dashboard's stage colours) */
  const bands = { "--ql7-blue": STAGE_COLOURS.full.bandRequested, "--ql7-sand": STAGE_COLOURS.queried.band, "--ql7-hero": STAGE_COLOURS.full.tint } as React.CSSProperties;
  const shelf = m.archived.map((v) => { const c = factsCounts(m.facts.get(v.id)!); return { v, more: c.more, sent: c.sent }; });

  return (
    <WorkspacePageGrid className="vv2-wpg" masthead={null} scrollLabel="Versions">
      <div ref={rootRef} className={`vv7 vv11 vv12 ql5p ql5s ql6p ql7p ${MATERIALS_MARGINS} ${MATERIALS_MARGINS_WIDE}`} style={bands} data-vv2="page" data-state={state} {...attrs}>
        {ms && collectionsReady ? (
          <PageChecklist page="Versions" items={VERSIONS_CHECKLIST} done={doneMap} seen={guide.seen} hidden={guide.hidden}
            active={active && !locked} ready={collectionsReady} targetFor={targetFor} art={SCROLLS} disabled={disabled}
            onSeen={() => { if (!guide.seen) void updateUserPaths(VERSIONS_GUIDE_SEEN_PATH); }}
            onHide={() => { void updateUserPaths(VERSIONS_GUIDE_HIDDEN_PATH); }}
            onUnhide={() => { void updateUserPaths(VERSIONS_GUIDE_UNHIDE_PATH); }}
            quiet={hw.open || !!journey} empty={fresh} />
        ) : null}
        {/* Versions v12: no page header — the folder tab names the page; one visually hidden h1 for assistive tech */}
        <h1 className="v12-sr" data-vv12="h1">{V12.title}</h1>
        {/* the explainer card leads (Comparable titles v61's opt-in ExplainerCard: buttons under the line, no close).
            `data-vv2="header"` / `data-mph="new"`: the probes the guide and the older locks press for "+ New version" */}
        {ms && collectionsReady && !fresh && !locked && !hw.open ? (
          <div className="v12-lead" data-vv2="header">
            <ExplainerCard label="What versions are for" heading={V12.explainerHeading} line={V12.explainerLine}
              art={{ src: SCROLLS }} onClose={null} className="v12-mex"
              actions={<>
                <button ref={howBtn} type="button" className="v12-b v12-b--o" data-vv12="how" onClick={hw.show}>{V12.how}</button>
                <button type="button" className="v12-b v12-b--p" data-mph="new" data-vv12="new" onClick={() => openNew(null)}>{V12.newVersion}</button>
              </>} />
          </div>
        ) : null}
        {ms && collectionsReady && !fresh && !locked && !hw.open && un ? (
          <div className="ql7-nq v12-nq" data-vv8="notice" data-n={un}>
            <p><b>{un === 1 ? "1 query has" : `${un} queries have`} no version recorded.</b> Say which version each one went with, so it counts.</p>
            <button type="button" className="ql7-b2" data-vv8="pick" onClick={openPick}>Pick them</button>
          </div>
        ) : null}

          {/* Versions v12.1: on the Free plan the lock card's "How it works" swaps this landing page in for the lock
              card and its inert workspace, which are NOT RENDERED meanwhile (day one's disabled create buttons and its
              closing band would otherwise sit hidden in the page) — no create button, no closing band; the pill returns
              to the lock card, where focus goes back to "How it works" (howBtn is that button while locked). VV12-14. */}
          {locked && ms && hw.open ? <V12Landing mode="how" canCreate={false} onNew={() => {}} onBack={() => hw.close()} backRef={backBtn} /> : null}
          {locked && hw.open ? null : (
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
                      <button ref={howBtn} type="button" className="p2" data-vv12="lock-how" onClick={hw.show}>How it works</button>
                      <small>Plans run only while you’re querying.</small>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="v7-under" inert={locked || undefined} data-vv2="under">

              {ms && collectionsReady && fresh ? <V12Landing mode="day-one" onNew={() => openNew(null)} disabled={locked} /> : null}
              {ms && !fresh && !locked && hw.open ? <V12Landing mode="how" onNew={() => openNew(null)} onBack={() => hw.close()} backRef={backBtn} /> : null}

              {ms && !fresh && !hw.open ? (
                <>
                  {/* "Your versions": on the page, not in a container; "{n} live", the archived link, the tree toggle */}
                  <div className="v12-yv" data-vv12="yours">
                    <div className="v12-yv-t">
                      <h2 className="v12-h2" data-vv12="yours-h">{V12.yours}</h2>
                      <p className="v12-yv-l"><b data-vv11="count">{liveLine(m.live.length)}</b>{shelf.length ? (<>{" · "}
                        <button type="button" className="v12-lnk" data-vv12="archived-link"
                          onClick={() => pageTo(archRef.current, "top")}>{archivedLink(shelf.length)}</button></>) : null}</p>
                    </div>
                    {m.live.length > 1 ? (
                      <button type="button" className="ql6-lnk v11-lnk v12-lnk" data-vv11="connect" aria-pressed={connect} onClick={() => setConnect((c) => !c)}>
                        {connect ? V11.plain : V11.connect}
                      </button>
                    ) : null}
                  </div>
                  {selV ? (
                    <div ref={dkRef} className="ql6-dk v11-dk" data-vv11="workspace">
                      <V11List rows={listRows} nums={nums} counts={tileCounts} inUse={m.inUse} sel={sel} connect={connect}
                        onSelect={(id) => select(id, false)} onNew={() => openNew(null)} />
                      <V11Open key={selV.id} ms={ms} v={selV} n={nums.get(selV.id) ?? 0} f={m.facts.get(selV.id)!}
                        parent={selV.parentId ? m.versions.find((x) => x.id === selV.parentId) ?? null : null}
                        rows={rows} agents={agentById} inUse={selV.id === m.inUse} multi={m.live.length > 1} most={most === selV.id}
                        tab={tab} onTab={setTab} focusAdd={focusAdd}
                        stamp={stamp && stamp.id === selV.id ? stamp : null}
                        archOpen={pop?.kind === "arch" && pop.id === selV.id} swapFor={swapQ?.q.id ?? null}
                        onUse={() => void onUse(selV.id)}
                        onEdit={(input) => onEdit(selV.id, input)}
                        onNewFrom={() => openNew(selV.id)}
                        onArchiveAsk={(anchor) => togglePop({ kind: "arch", id: selV.id, anchor }, pop?.kind === "arch" && pop.id === selV.id)}
                        onChanges={(next, kind) => onChanges(selV.id, next, kind)}
                        onOpenQuery={(q) => openQueryPanel(q.id, "other")}
                        onSwap={(q, anchor) => { if (!locked) togglePop({ kind: "swap", q, from: selV.id, anchor }, swapQ?.q.id === q.id); }}
                        onSeeAll={(qs) => navigate(queriesForIds(qs.map((q) => q.id), `Sent with ${selV.name}`))} />
                    </div>
                  ) : null}
                  {m.live.length > 1 ? (
                    <V11Batches rows={batchRows} months={months} inUse={m.inUse} sel={sel}
                      onRow={(id) => select(id, false)} onBlock={(id) => { setTab("results"); select(id, true); }} />
                  ) : null}
                  {shelf.length ? <V11Archived ref={archRef} items={shelf} fresh={freshShelf} onBack={(id) => void onBringBack(id)} /> : null}
                </>
              ) : null}
            </div>
          </div>
          )}

        {pop?.kind === "arch" && archV ? (
          <QlPop anchor={pop.anchor} label={`Archive ${archV.name}`} data="arch-pop" onClose={() => setPop(null)}>
            <p><b>Archive {archV.name}?</b> You won't be able to pick it for new queries. Queries already sent with it don't change, and you can bring it back.</p>
            <div className="v7-pop-row">
              <button type="button" className="sp-btn sp-btn--line ql5-b2" data-vv7="arch-keep" onClick={() => setPop(null)}>Keep it</button>
              <button type="button" className="sp-btn sp-btn--fill" data-vv7="arch-go" onClick={() => void onArchive(archV.id)}>Archive</button>
            </div>
          </QlPop>
        ) : null}
        {swapQ && swapFrom ? (() => {
          const sd = sentDay(swapQ.q);
          return (
            <QlPop anchor={swapQ.anchor} label={`Which version went to ${agentLine(swapQ.q, agentById).name}`} data="swap-pop" onClose={() => setPop(null)}>
              <p>Which version went to <b>{agentLine(swapQ.q, agentById).name}</b>? It's counted under {swapFrom.name} now.</p>
              {[...m.live].sort((a, b) => a.num - b.num).filter((v) => v.id !== swapFrom.id).map((v) => (
                <button key={v.id} type="button" className="ql5-opt v8-mv" data-vv8="swap-opt" data-id={v.id}
                  onClick={() => void onMoved(new Map([[swapQ.q.id, v.id]]), swapQ.q)}>
                  {I.swap}<span>{v.name}{!savedBy(v, sd) && sd ? <em> saved {laterBy(v.createdDate, sd)} after you sent it</em> : null}</span>
                </button>
              ))}
            </QlPop>
          );
        })() : null}

        {journey?.kind === "new" && ms ? (
          <JourneyPanel label={fresh ? "Create your first version" : "Create another"} data="vv9-new">
            <V9NewVersion key={journey.n} ms={ms} m={m} earlier={fresh ? m.sentTotal : 0} draft={draft} setDraft={setDraft}
              err={cErr} setErr={setCErr} busy={cBusy} onSave={() => void onSaveNew()} nameRef={nameRef} chRef={chRef}
              onClose={() => { setJourney(null); setDraftState(EMPTY_DRAFT); setCErr(null); }} />
          </JourneyPanel>
        ) : null}
        {journey?.kind === "pick" ? (
          <JourneyPanel label="Which version went?" data="vv7-pick">
            <PickThemPanel key={journey.n} m={m} agents={agentById} onSave={onPicked} onClose={() => setJourney(null)} />
          </JourneyPanel>
        ) : null}

      </div>
    </WorkspacePageGrid>
  );
};
