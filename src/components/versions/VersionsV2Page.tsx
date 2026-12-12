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
 * The page, top to bottom (Versions v14, design-refs/versions-v14, "Materials page layout rules v3"): the page heading
 * (the one visible h1, the subheading, "+ New version") → 34px → "My versions" → the Live / Archived tabs row → 46px →
 * the workspace card (v14/V14Work: the list and the open version) → 48px → Version performance (V14Perf, two or
 * more versions gone out) → 48px → Batch tracking (two or more live versions). With no versions: the day one
 * only; while "How it works" is up, the landing page only. Pro (and founding writers); Free sees v2's lock, as built.
 * Versions v15 (design-refs/versions-v15): the slim page header (v15/V15Slim) once the title row scrolls away; the open
 * version's header no longer sticks; "What agents have seen" (v15/V15Seen) in place of "Samples sent"; Batch tracking
 * is the timeline (v15/V15Timeline) in place of v14's month grid.
 *
 * ⚠️ THE ROUTE STAYS /manuscripts/versions, AND THIS FILE KEEPS ITS NAME — App.tsx and every route register import it.
 * ⚠️ EVERY UNDO IS THE SNAPSHOT TAKEN BEFORE ITS WRITE (absent stays absent).
 * ⚠️ THE PAGE ROOT IS NOT `.vv2`: v2's generated sheet reverts every descendant of `.vv2` (`:where(*) { all: revert }`).
 *    Only the lock card's host carries it, so v2's lock card keeps its look.
 * ⚠️ NO WRITING ADVICE ANYWHERE. The page reports figures.
 *
 * Manuscript v30 (11 Dec; BRIEF-1 Phase 4): this page is the Manuscript page's Versions view (`embedded`, under its navy
 * header and switch). The heading row is "Versions", the live count and "+ New version" (v14/V14Head); "N queries have
 * no version recorded" is a full-width bar above the workspace card; the hawk is gone; Version performance and Batch
 * tracking are hidden (`SHOW_VERSION_PERFORMANCE`, `SHOW_BATCH_TRACKING`).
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
import { STAGE_COLOURS } from "../../lib/stageColours";
import { batchesOf, displayNumbers, firstMonthDay, mostAskedForMore, plainOrder, treeOrder } from "../../lib/versionsV11";
import { I } from "../letters/v5/LettersV5";
import { JourneyPanel, QlPop } from "../letters/v5/LetterJourneys";
import { agentLine, sentDay, shortDay, today } from "./v2Bits";
import { pageTo, scrollerOf } from "./v8/V8Parts";
import { V14Head, type ListTab } from "./v14/V14Head";
import { V14Work, type EditResult } from "./v14/V14Work";
import { V14Perf, perfShown } from "./v14/V14Perf";
import { V15Timeline, type BatchRow15 } from "./v15/V15Timeline";
import { V15Slim } from "./v15/V15Slim";
import { V14, unrecordedLine } from "../../lib/versionsV14";

/**
 * Manuscript v30 (BRIEF-1 Phase 4): Version performance and Batch tracking are hidden while Versions is a view of the
 * Manuscript page. Their components, rules and tests are kept; turn either back on here.
 */
export const SHOW_VERSION_PERFORMANCE = false;
export const SHOW_BATCH_TRACKING = false;
import { V15 } from "../../lib/versionsV15";
import { V15How } from "./v15/V15How";
import { SlimFooter } from "../shell/SlimFooter";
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
import "./v12/versionsV12.css";
import "./v14/versionsV14.css";
import "./v15/versionsV15.css";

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

/** Versions' own gate (Pro, or a founding writer): the page's lock card, and since Manuscript v30 the "Versions"
 *  tab's PRO tag (manuscripts/v31/MsTabs; v30's segment) — one rule for both, the dev review aid included. */
export const versionsLocked = (e: Parameters<typeof versionsUnlocked>[0]): boolean => reviewFree() || !versionsUnlocked(e);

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

export const VersionsV2Page: React.FC<{
  onNavigate: (tab: string, subPage?: string) => void;
  active?: boolean;
  /** Manuscript v30: the Versions VIEW of the Manuscript page (v12/ManuscriptPage), under its header and switch — no
   *  grid of its own and no Materials margins (the Manuscript page's column is its width) */
  embedded?: boolean;
}> = ({ onNavigate, active = true, embedded = false }) => {
  const db = useScriptAllyDb();
  const { manuscripts, packages, queries, activities, agents, versions: materials, currentUser, collectionsReady, writeVersionChange, updateUserPaths } = db;
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const stored = useMemo(() => { try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; } }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, stored), [manuscripts, stored]);
  const locked = versionsLocked(db.entitlement);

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
  /* Batch tracking: each live version's batches, in number order; the months run from the earliest live version's saved
     month (or an earlier batch's) to this month */
  const batchRows = useMemo<BatchRow15[]>(() => [...m.live].sort((a, b) => a.num - b.num).map((v) => {
    const f = m.facts.get(v.id)!;
    return { v, n: nums.get(v.id) ?? 0, f, batches: batchesOf(f.qs, rows) };
  }), [m, nums, rows]);
  const lineStart = useMemo(() => firstMonthDay(m.live.map((v) => v.createdDate.slice(0, 10)), batchRows.flatMap((r) => r.batches.map((b) => b.first)), today()), [m.live, batchRows]);
  const most = useMemo(() => mostAskedForMore(m.live.map((v) => ({ id: v.id, ...tileCounts.get(v.id)! }))), [m.live, tileCounts]);
  /* Versions v14: Live / Archived (not saved: Live on every visit); on Archived the first archived version opens */
  const [ltab, setLtab] = useState<ListTab>("live");
  const [aPicked, setAPicked] = useState<string | null>(null);
  useEffect(() => { if (!active) setLtab("live"); }, [active]);
  const arcRows = useMemo(() => plainOrder(m.archived), [m.archived]);
  const onArc = ltab === "archived" && m.archived.length > 0;
  const [focusAdd, setFocusAdd] = useState(0);
  const dkRef = useRef<HTMLDivElement>(null);

  /* Versions v12 cleared v11's stored explainer "closed" flag; v14 has no explainer card, and the flag stays cleared. */
  const uid = currentUser?.id ?? null;
  useEffect(() => { if (uid) { try { localStorage.removeItem(`sa.explainer.${EXPLAINER_CARD}.${uid}`); } catch { /* storage off: nothing to clear */ } } }, [uid]);
  const [picked, setPicked] = useState<string | null>(null);
  const [pop, setPop] = useState<Pop>(null);
  const [journey, setJourney] = useState<Journey>(null);
  const [stamp, setStamp] = useState<Stamp>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  /* Versions v12: "How it works" is the landing page swapped in for the workspace (materials/useHowItWorks: `?how=1`,
     one history entry, Escape / Back / the pill return with the scroll position and focus on the card's button) */
  const howBtn = useRef<HTMLButtonElement>(null);
  /* Versions v15: with a version saved, "How it works" is a slide-in panel (v15/V15How); not saved across visits */
  const [how, setHow] = useState(false);
  useEffect(() => { if (!active || fresh || locked) setHow(false); }, [active, fresh, locked]);
  const backBtn = useRef<HTMLButtonElement>(null);
  const hw = useHowItWorks({
    path: "/manuscripts/versions", active, allowed: !!ms && collectionsReady && (locked || !fresh),
    scroller: () => rootRef.current?.closest<HTMLElement>(".wpg-scroll") ?? null, howRef: howBtn, backRef: backBtn,
  });
  /* Versions v15.1 (Nick, 9 Dec): with a version saved, `?how=1` opens the slide-in panel, not the landing page; the
     parameter is then dropped from the address (the panel is not an address of its own). Locked: the landing page, as
     before. Day one: ignored, as before (`allowed`). */
  const hwSlide = hw.open && !locked && !fresh;
  useEffect(() => {
    if (!hwSlide) return;
    setPop(null); setHow(true); hw.close("none");
  }, [hwSlide]); // eslint-disable-line react-hooks/exhaustive-deps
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
    /* Manuscript v31 (B3): "+ New version" is the Manuscript page's header button now, outside this page's root */
    const el = k === "add" ? page?.closest('[data-ms30="page"]')?.querySelector<HTMLElement>('[data-ms31="header"] [data-mph="new"]') ?? null
      : k === "edit" ? q('[data-vv11="open"] [data-vv8="add-in"]') ?? q('[data-vv11="open"] [data-vv14="add"]')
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
    showToast({ message: `${v.name} archived. Its results stay.`, replaces: CHANNEL, undo: undoTo(before, () => setPicked(id)), undoneMessage: "Undone." });
  };

  const onBringBack = async (id: string) => {
    if (!ms) return;
    const v = m.versions.find((x) => x.id === id);
    const before = await write(bringBackVersion(ms, id));
    if (!before) return;
    setPicked(id);
    /* Versions v14: bringing back the last archived version returns to Live with it open */
    if (m.archived.length <= 1) setLtab("live");
    else setAPicked(null);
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
    if (ltab === "archived" && m.archived.some((v) => v.id === id)) { setAPicked(id); return; }
    if (m.live.some((v) => v.id === id)) setLtab("live");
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
  /* Materials overview v4 (11 Dec): `?new=1` is a fifth door — the Overview's "Add a version" and its Versions tile's
     strip. Read once the manuscript and the data are in, then dropped from the address (the panel is not an address
     of its own). Locked, it opens nothing: Versions keeps its own gate. */
  const wantsNew = new URLSearchParams(location.search).get("new") === "1";
  useEffect(() => {
    if (!wantsNew || !active || !collectionsReady || !ms) return;
    const sp = new URLSearchParams(location.search);
    sp.delete("new");
    const rest = sp.toString();
    navigate({ pathname: location.pathname, search: rest ? `?${rest}` : "", hash: location.hash }, { replace: true });
    openNew(null);
  }, [wantsNew, active, collectionsReady, ms?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const aSel = onArc ? (aPicked && m.archived.some((v) => v.id === aPicked) ? aPicked : arcRows[0]?.v.id ?? null) : null;
  const openV = onArc ? m.archived.find((v) => v.id === aSel) ?? null : selV;

  const page = (
      <div ref={rootRef} className={`vv7 vv11 vv12 vv14 vv15 ql5p ql5s ql6p ql7p${embedded ? " vv30" : ` ${MATERIALS_MARGINS} ${MATERIALS_MARGINS_WIDE}`}`} style={bands} data-vv2="page" data-state={state} {...attrs}>
        {ms && collectionsReady ? (
          <PageChecklist page="Versions" items={VERSIONS_CHECKLIST} done={doneMap} seen={guide.seen} hidden={guide.hidden}
            active={active && !locked} ready={collectionsReady} targetFor={targetFor} art={SCROLLS} disabled={disabled}
            onSeen={() => { if (!guide.seen) void updateUserPaths(VERSIONS_GUIDE_SEEN_PATH); }}
            onHide={() => { void updateUserPaths(VERSIONS_GUIDE_HIDDEN_PATH); }}
            onUnhide={() => { void updateUserPaths(VERSIONS_GUIDE_UNHIDE_PATH); }}
            quiet={hw.open || how || !!journey} empty={fresh} />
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

              {ms && !fresh && !(locked && hw.open) ? (
                <>
                  <V15Slim onNew={() => openNew(null)} />
                  <V14Head tab={onArc ? "archived" : "live"} live={m.live.length} archived={m.archived.length} connect={connect}
                    onTab={(t) => { setLtab(t); setAPicked(null); setPop(null); }} onConnect={() => setConnect((c) => !c)}
                    onHow={() => { setPop(null); setHow(true); }} howRef={locked ? null : howBtn} /* locked: howBtn is the lock card's (VV12-14) */ />
                  {/* Manuscript v30: the notice left the list for a full-width bar above the workspace card (Query
                      letters' blush notice and its outline button), on the Live tab only, as it was */}
                  {!onArc && un ? (
                    <div className="ql7-nq v30-nq" data-vv8="notice" data-n={un}>
                      <p><b>{unrecordedLine(un)}</b></p>
                      <button type="button" className="ql7-b2" data-vv8="pick" onClick={openPick}>{V14.pick}</button>
                    </div>
                  ) : null}
                  {openV ? (
                    <V14Work tab={onArc ? "archived" : "live"} ms={ms} list={onArc ? arcRows : listRows} nums={nums} facts={m.facts} all={m.versions}
                      rows={rows} agents={agentById} inUse={m.inUse} sel={openV} connect={connect} most={most}
                      multi={m.live.length > 1} stamp={stamp && stamp.id === openV.id ? stamp : null}
                      archOpen={pop?.kind === "arch" && pop.id === openV.id} swapFor={swapQ?.q.id ?? null} focusAdd={focusAdd} workRef={dkRef}
                      onSelect={(id) => select(id, false)} onNew={() => openNew(null)}
                      onUse={() => void onUse(openV.id)}
                      onEdit={(input) => onEdit(openV.id, input)}
                      onNewFrom={() => openNew(openV.id)}
                      onArchiveAsk={(anchor) => togglePop({ kind: "arch", id: openV.id, anchor }, pop?.kind === "arch" && pop.id === openV.id)}
                      onBringBack={() => void onBringBack(openV.id)}
                      onChanges={(next, kind) => onChanges(openV.id, next, kind)}
                      onOpenQuery={(q) => openQueryPanel(q.id, "other")}
                      onSwap={(q, anchor) => { if (!locked) togglePop({ kind: "swap", q, from: openV.id, anchor }, swapQ?.q.id === q.id); }}
                      onSeeAll={(qs) => navigate(queriesForIds(qs.map((q) => q.id), `Sent with ${openV.name}`))} />
                  ) : null}
                  {SHOW_VERSION_PERFORMANCE && perfShown(m.versions, m.facts) ? (
                    <V14Perf versions={[...m.versions].sort((a, b) => (nums.get(a.id) ?? 0) - (nums.get(b.id) ?? 0))} facts={m.facts} rows={rows} nums={nums}
                      inUse={m.inUse} most={most} onOpen={(id) => select(id, true)} />
                  ) : null}
                  {SHOW_BATCH_TRACKING && m.live.length > 1 ? (
                    <V15Timeline rows={batchRows} start={lineStart} today={today()} inUse={m.inUse} sel={sel} analytics={rows} agents={agentById}
                      onRow={(id) => select(id, false)} onResults={(id) => select(id, true)} onOpenQuery={(q) => openQueryPanel(q.id, "other")} />
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
          )}

        {ms && collectionsReady && !(locked && hw.open) ? <SlimFooter onNavigate={onNavigate} /> : null}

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

        {how && !fresh && !locked ? <V15How onClose={() => setHow(false)} onHelp={() => { setHow(false); onNavigate("help"); }} /> : null}
        {journey?.kind === "new" && ms ? (
          <JourneyPanel label={fresh ? V15.firstPanel : V15.newPanel} data="vv9-new">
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
  );
  return embedded ? page : <WorkspacePageGrid className="vv2-wpg" masthead={null} scrollLabel="Versions">{page}</WorkspacePageGrid>;
};
