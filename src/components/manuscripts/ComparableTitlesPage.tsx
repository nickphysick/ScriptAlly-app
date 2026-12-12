/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v46 (4 Dec; ref design-refs/comps-v46/comparable-titles-v46.html), a re-layout of v32. Route
 * /manuscripts/comps.
 *
 * Comps are TRACKED: a comp has a stable id, a query letter records the comps it mentions, and every query is traced
 * to its letter, so each comp knows which queries it went out with (lib/compUsage).
 * The page (v46): the shared navy header (no right-hand block); the banner; the library card (search, show, group,
 * sort; one quiet line for a sent letter whose comps were never chosen; the cards in their groups) beside the Scout's
 * sticky "Coming soon" column; the podium; the app's footer. Every card shows what the comp shares with the manuscript
 * and whether it is recommended (lib/compMatch). A card or a podium card opens the comp's detail drawer
 * (comps46/CompDetail46); adding and editing stay in the comp drawer; "Choose its comps" and "Add to a letter" open the
 * picker. With no comps: the navy header and the "How it works" card. v32's shelf, open card, striped band and
 * Comp-pendium are retired (tests/e2e/RETIRED-comps-v46.md).
 *
 * ⚠️ STORE FACTS. The order is array position; every figure is derived at render. Every comp write
 * goes through `normalizeComp` and `withCompIds`, so optional fields stay omit-empty and every comp
 * the page writes carries a stable id.
 *
 * ⚠️ NO WRITE FAILS SILENTLY. Each comp write shows its change at once, awaits the store, and on a
 * refusal puts the list back and says so (`lib/compsWrite.ts`).
 *
 * ⚠️ SCOPE IS THE SIDEBAR SWITCHER'S, READ EVERY RENDER, never latched in state.
 * ⚠️ THE CURRENT LETTER IS `inUseLetter` (lib/queryLetters), the Letters page's "In use for new queries".
 *
 * v57 (7 Dec; design-refs/comps-v57/comparable-titles-v57.html), in the Materials style of Query letters v7.1 and
 * Versions v11: the plain Materials header (no navy header, no slim bar), the Materials margins, the explainer card, the
 * solid blush notice for a sent letter with no comps recorded (one at a time, oldest first, no "Later").
 * ⚠️ A COVER IS UPLOADED ON SAVE, NEVER BEFORE (lib/compCover): a failed upload saves nothing and says so. A cover the
 *    writer replaced or removed, or whose comp was removed, is deleted once the save's Undo has gone (`COVER_DELETE_AFTER`,
 *    past the toast's 6 s, or at once on `pagehide` when the tab closes); Undo cancels that delete and deletes the new one instead.
 *
 * v61 (7 Dec; design-refs/comps-v61/comparable-titles-v61.html), tighter: no page header once there is a comp (the
 * opening card leads, with "+ Add a comp" and "How it works"; closed, one slim row), 160 margins, smaller type and solid
 * white cards, the typewriter face only on the opening heading and "The Scout"; no podium (v57's CompsPodium57 is
 * deleted; "Best response" sorting stays); the Scout is one slim row with its example behind a link (comps57/CompsScout61).
 *
 * v67 (8 Dec; design-refs/comps-v67/comparable-titles-v67.html), "Materials page layout rules v1": no explainer card and no
 * slim row (and no stored "closed" state); the page opens with the title row (comps67/CompsTitleRow67: the hawk, "Your
 * comparable titles", "How it works" as a quiet link, "+ Add a comp"); margins clamp(24px, 12.5vw, 160px). Under it the
 * tools row (comps67/CompsTools67: the Show menu as four tabs with search-blind counts; Find, Group and Sort), then the
 * workspace 28 below it: the notice when there is one, then the groups. The Scout is the second section, 64 below the
 * last card (comps67/CompsScout67: a heading, a line, a white card with the words and a drawn picture; v61's slim row and
 * its example are deleted).
 *
 * v69 (8 Dec; design-refs/comps-v69/comparable-titles-v69.html), "Materials page layout rules v3": the page heading on the
 * page background (comps67/CompsWorkspace69 `CompsHeading69`: h1 "Comparable titles", the subheading, "+ Add a comp"),
 * then "My comparable titles" and the tabs row with "How it works" at its end (`CompsTabs69`, the control focus returns
 * to), then ONE white card (`Workspace69`: the sticky sand header with "Showing x of y" and Find, Group and Sort; the hawk
 * on the header's edge; the notice as a quiet row; the pale pane with the groups). Then "Comp performance"
 * (comps67/CompsPerf69, two or more comps sent), then the Scout in its card. Every comp's results are compResults69, the
 * panel's computation, so the cards, the table and the panel agree.
 *
 * v78 (9 Dec; design-refs/comps-v78/comparable-titles-v78.html): a slim bar on scroll (comps78/CompsSlim78: the title and
 * "+ Add a comp", 52 high); the sand header no longer sticks; the cards' ring as a percentage (the panel and the table keep
 * "x of y"); day one is this page itself ("+ Add your first comp", no tabs, a dashed card and two pale ones, no table);
 * "How it works" is a panel from the right (comps78/CompsHow78), so v67's landing page is retired
 * (tests/e2e/RETIRED-comps-v69.md); a "Discover" heading over the Scout.
 * v78 Phase 3: adding a comp is a journey (comps78/CompAddJourney78) in a side panel, over the same form
 * (CompForm `useCompForm`); `add()` here is still the one place that writes. Editing stays in the drawer, which only
 * edits now.
 * v78 Phase 4: the notice's "Choose its comps" (a sent letter with nothing recorded) is a journey too
 * (comps78/CompChooseJourney78, saved through comps78/recordComps78); the old dialog (comps25/CompLetterPicker) keeps
 * its other three uses: an unsent letter, a recorded letter, and one comp across letters.
 */
import { SHORTCUTS, isEditableTarget, matchesShortcut } from "../../lib/shortcuts";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { deleteField } from "firebase/firestore";
import { useScriptAllyDb } from "../../lib/db";
import { CompShares, CompTitle, ManuscriptVersion } from "../../types";
import { WorkspacePageGrid } from "../shell/WorkspacePageGrid";
import { SlimFooter } from "../shell/SlimFooter";
import { isShelvedPresentation } from "../../lib/manuscriptPage";
import { CompDraft, MAX_COMPS, manuscriptComps, normalizeComp, withCompAdded, withCompEdited, withCompRemoved } from "../../lib/comps";
import { currentYear } from "../../lib/compsPage";
import { SAVE_FAILED, runWrite } from "../../lib/compsWrite";
import { MAX_LETTER_COMPS, compKey, compsInLetter, usageModel, withCompIds } from "../../lib/compUsage";
import { buildRows } from "../../lib/compsLibrary";
import { andList } from "../../lib/compsShelf";
import { matchComp, type CompMatch, type MatchBook } from "../../lib/compMatch";
import { filter46, groups46, sort46, type Group46, type Item46, type Show46, type Sort46 } from "../../lib/compsLibrary46";
import { inUseLetter } from "../../lib/queryLetters";
import { nextVersionName } from "../../lib/versionLock";
import { escapeDepth } from "../../lib/escapeStack";
import { useToast } from "../toast/ToastProvider";
import { useCompsHold } from "../../lib/compsLoadHold";
import { CompDrawer, DrawerState } from "./comps25/CompDrawer";
import type { CoverChange } from "./CompForm";
import { COVER_FAILED, COVER_TOO_BIG, deleteCover, uploadCover } from "../../lib/compCover";
import { CompLetterPicker, PickerRequest } from "./comps25/CompLetterPicker";
import { openerOf, refocus } from "./comps28/refocus";
import { CompsLibrary57 } from "./comps57/CompsLibrary57";
import { CompPanel57, type CompTab57, type PanelLetter57, type PanelResults57 } from "./comps57/CompPanel57";
import { compResults69 } from "./comps57/compResults69";
import { openQueryPanel } from "../../lib/queryPanelStore";
import { WhyPop46 } from "./comps46/WhyPop46";
import "./compsV2.css";
import "./comps25/compsV25.css";
import "./comps28/comps28.css";
import "./comps30/comps30.css";
import "./comps46/comps46.css";
import "./comps57/comps57.css";
import { MaterialsPageHeader } from "../materials/MaterialsPageHeader";
import { MATERIALS_MARGINS } from "../materials/materialsMargins";
import { STAGE_COLOURS } from "../../lib/stageColours";
import "../letters/v5/qlv5.css";
import "../letters/v6/qlv6.css";
import "../letters/v7/qlv7.css";
import { ADD_COMP57, FULL_LINE57, COMPS_TITLE57, NOTICE_BUTTON57, noticeLead57 } from "./comps57/compsCopy57";
import { CompsHeading69, CompsTabs69, Workspace69 } from "./comps67/CompsWorkspace69";
import { CompsPerf69 } from "./comps67/CompsPerf69";
import { CompsScout67 } from "./comps67/CompsScout67";
import { tabInForce67, tabs67 } from "./comps67/compsTabs67";
import "./comps67/comps67.css";
import { I57 } from "./comps57/marks57";
import { CompsSlim78 } from "./comps78/CompsSlim78";
import { CompsHow78 } from "./comps78/CompsHow78";
import { CompAddJourney78 } from "./comps78/CompAddJourney78";
import { CompChooseJourney78, type ChooseLetter78, type ChooseSave78 } from "./comps78/CompChooseJourney78";
import { recordComps78, type RecordPlan78 } from "./comps78/recordComps78";
import { SidePanel } from "../shell/SidePanel";
import { ADD_FIRST78, ADD_FIRST_CARD78, NOTICE_REST78, nowNone78, nowRef78 } from "./comps78/compsCopy78";
import "./comps78/comps78.css";
import { MI, Shelf, ShelfCard, ShelfGrid, ShelfLink, ShelfOpen, type ShelfHost } from "../materials/library/Shelf";
import { HOW_IT_WORKS, compByLine, compCardExtra } from "../../lib/materialsLibrary";

/** Shared with the sidebar's switcher and the packages page — the section's one active-manuscript key. */
const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";
export const COMPS_ROUTE = "/manuscripts/comps";
/** comps v46 §5: a replaced or removed cover is deleted this long after the save, once its toast's Undo has gone. */
export const COVER_DELETE_AFTER = 6500;
/** a comp a sent letter mentions cannot be removed (the edit drawer's words, also the panel's Remove) */
export const REMOVE_BLOCKED = "You can’t remove this comp because a letter you’ve sent mentions it.";

/**
 * Materials shelves v1 (11 Dec; brief 2): with `shelf`, this page draws the Comparable titles SHELF of the Materials page
 * (`/materials/library`) — the count, the cards, the comp's built detail view in place, "How it works" beside the
 * heading — through its own rows, matches, writers and journeys, unchanged. Without it, the page is as it was (unrouted).
 */
export const ComparableTitlesPage: React.FC<{
  onNavigate?: (tab: string, subPageName?: string, opts?: { manuscriptId?: string }) => void;
  shelf?: ShelfHost;
}> = ({ onNavigate, shelf }) => {
  const { currentUser, manuscripts, versions, packages, queries, activities, agents, updateManuscript, updateVersion, addVersion, deleteVersion, collectionsReady, updateUserPaths } = useScriptAllyDb();
  const { showToast } = useToast();
  const location = useLocation();
  const routeActive = shelf ? shelf.active : location.pathname === COMPS_ROUTE;

  /* ⚠️ EVERY HOOK ABOVE THE FIRST EARLY RETURN. */
  const [show, setShow] = useState<Show46>("all");
  const [group, setGroup] = useState<Group46>("rec");
  const [sort, setSort] = useState<Sort46>("own");
  const [find, setFind] = useState("");
  /** the comp open in the slide-in panel, and its tab (v57: "The comp" or "Results") */
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<CompTab57>("comp");
  /** Materials shelves v1: the comp open in place on the Materials page's shelf */
  const [shelfKey, setShelfKey] = useState<string | null>(null);
  /** v46: "What makes a comp recommended?" */
  const [why, setWhy] = useState(false);
  /** v78: "How it works", a short panel from the right */
  const [how, setHow] = useState(false);
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  /** v78: Add a comp is a journey (comps78/CompAddJourney78) in a side panel; the drawer only edits */
  const [adding, setAdding] = useState(0);
  /** the journey's "leave?" question, asked by the scrim */
  const addLeave = useRef<(() => void) | null>(null);
  /** v78 Phase 4: Choose its comps, for the notice's sent letter with nothing recorded (`n` makes "Next" a new journey) */
  const [choosing, setChoosing] = useState<(ChooseLetter78 & { n: number }) | null>(null);
  const chooseLeave = useRef<(() => void) | null>(null);
  const [picker, setPicker] = useState<PickerRequest | null>(null);
  /** the optimistic list while a write is in flight */
  const [pending, setPending] = useState<{ msId: string; comps: CompTitle[] } | null>(null);
  const seq = useRef(0);
  const compsRef = useRef<CompTitle[]>([]);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const findRef = useRef<HTMLInputElement | null>(null);
  const busyRef = useRef(false);
  /** comps v46 §5: covers waiting to be deleted (their Undo may still bring them back), and an upload in flight */
  const coverDeletes = useRef(new Map<string, number>());
  const uploading = useRef(false);

  /* a dev-only review aid, gated HERE on the build mode so production never carries the module */
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const held = import.meta.env.MODE !== "production" ? useCompsHold() : false;

  const selectedMsId = typeof window === "undefined" ? null : localStorage.getItem(ACTIVE_MS_KEY);
  const ordered = [...manuscripts].sort((a, b) => Number(isShelvedPresentation(a)) - Number(isShelvedPresentation(b)));
  const activeMs = manuscripts.find((m) => m.id === selectedMsId) ?? ordered[0] ?? null;
  const stored = activeMs ? manuscriptComps(activeMs) : [];
  const comps = pending && activeMs && pending.msId === activeMs.id ? pending.comps : stored;
  compsRef.current = comps;
  const full = comps.length >= MAX_COMPS;

  /* ── everything the page shows, derived ── */
  const shown = useMemo(() => (activeMs ? { ...activeMs, comps } : null), [activeMs, comps]);
  const model = useMemo(
    () => (shown ? usageModel(shown, versions, packages, queries, activities) : null),
    [shown, versions, packages, queries, activities],
  );
  const letters = useMemo(() => (model?.letters ?? []) as ManuscriptVersion[], [model]);
  const rows = useMemo(() => (model && shown ? buildRows({
    comps, usage: model.usage, letters, packages: packages.filter((p) => p.manuscriptId === shown.id),
    queries, agents, asked: model.asked, letterOfQuery: model.letterOfQuery,
  }) : []), [model, shown, comps, letters, packages, queries, agents]);
  const nowLetter = useMemo(() => inUseLetter(activeMs, versions, packages), [activeMs, versions, packages]);
  const currentKeys = useMemo(() => {
    const ids = new Set(compsInLetter(comps, nowLetter).map((c) => c.id));
    return new Set(comps.flatMap((c, i) => (c.id && ids.has(c.id) ? [compKey(c, i)] : [])));
  }, [comps, nowLetter]);
  const now = currentYear();
  /* v46: the manuscript side of every match (its Edit details drawer's fields) */
  const book: MatchBook = useMemo(() => ({
    title: activeMs?.title ?? "", genre: activeMs?.genre ?? "", subGenres: activeMs?.subGenres, ageCategory: activeMs?.ageCategory ?? "",
    wordCount: activeMs?.wordCount ?? 0, period: activeMs?.period, settingCountry: activeMs?.settingCountry, settingKind: activeMs?.settingKind,
  }), [activeMs]);
  const items: Item46[] = useMemo(() => rows.map((row) => ({ row, m: matchComp(row.comp, book, now), current: currentKeys.has(row.key) })), [rows, book, now, currentKeys]);
  const matchByKey = useMemo(() => new Map<string, CompMatch>(items.map((i) => [i.row.key, i.m])), [items]);
  /* v67: the tabs (four of the Show menu's options); a chosen tab that empties falls back to "All" */
  const tabs = useMemo(() => tabs67(items), [items]);
  const tab = tabInForce67(items, show);
  const shownItems = useMemo(() => sort46(filter46(items, tab, find), sort), [items, tab, find, sort]);
  const groups = useMemo(() => groups46(shownItems, group, sort), [shownItems, group, sort]);
  /* v57: one sent letter at a time, oldest first (`unrecordedLetters` is oldest first); it goes once its comps are
     recorded. No "Later". */
  const notice = model?.unrecorded[0] ?? null;
  const detailRow = detailKey ? rows.find((r) => r.key === detailKey) ?? null : null;
  /* v57 Phase 3, v69: every comp's results — the panel's computation (comps57/compResults69), read by the cards, the
     performance table and the panel alike */
  const resultsByKey = useMemo(() => new Map(rows.map((r) => [r.key, compResults69(r, queries, activities)])), [rows, queries, activities]);
  const detailResults: PanelResults57 | null = detailRow ? resultsByKey.get(detailRow.key) ?? null : null;
  const editRow = drawer && drawer.mode === "edit" ? rows.find((r) => r.key === drawer.key) ?? null : null;

  /* v78: every "+ Add a comp", the N key, the dashed card and day one open the journey (a new one each time) */
  const openAdd = useCallback(() => {
    if (compsRef.current.length >= MAX_COMPS) return;
    setPicker(null);
    setDrawer(null);
    setDetailKey(null);
    setAdding((n) => n + 1);
  }, []);
  /* ⚠️ FOCUS GOES BACK WHERE IT CAME FROM (comps v28 §E): the control focused when the FIRST layer opened takes focus
     again when the LAST one closes; a re-rendered opener is found by its `data-cx-key` (comps28/refocus). */
  const openerRef = useRef<HTMLElement | null>(null);
  const anyLayer = !!drawer || !!picker || !!detailRow || why || how || adding > 0 || !!choosing;
  const hadLayer = useRef(false);
  useEffect(() => {
    if (anyLayer && !hadLayer.current) openerRef.current = openerOf();
    if (!anyLayer && hadLayer.current) { const el = openerRef.current; openerRef.current = null; refocus(el); }
    hadLayer.current = anyLayer;
  }, [anyLayer]);
  const openAddRef = useRef(openAdd);
  openAddRef.current = openAdd;
  /* the Materials page's "+ Add material" and `?new=comps` ask for a new comp */
  const addSignal = shelf?.addSignal ?? 0;
  useEffect(() => {
    if (addSignal <= 0) return;
    /* "+ Add a comp"'s own rule: at the ceiling it says so instead of opening */
    if (compsRef.current.length >= MAX_COMPS) showToast({ message: FULL_LINE57 }); else openAddRef.current();
  }, [addSignal]); // eslint-disable-line react-hooks/exhaustive-deps
  const overlayRef = useRef(false);
  overlayRef.current = anyLayer;

  /* the page's keys: N adds, / finds. Never in a field, never over a layer, and only when THIS page is the
     one on screen (every workspace page stays mounted). */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const add = matchesShortcut(SHORTCUTS.compAdd, e), look = matchesShortcut(SHORTCUTS.compsFind, e);
      if (!add && !look) return;
      if (isEditableTarget(e.target) || overlayRef.current) return;
      if (!pageRef.current || pageRef.current.getBoundingClientRect().height === 0) return;
      if (escapeDepth() > 0) return;
      /* v78: day one is the page itself, so N adds there too; there is nothing to find yet */
      if (look && !findRef.current) return;
      e.preventDefault();
      if (add) openAddRef.current();
      else findRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* comps v46 §5: a cover waiting on its Undo is deleted NOW when the tab closes or the page goes away, not left
     behind with its timer. The Undo dies with the page, so nothing can bring it back. Best effort: the request is sent,
     and a browser may still cut it off as the tab closes (a failure is logged by `deleteCover`). */
  useEffect(() => {
    const waiting = coverDeletes.current;
    const flush = () => {
      for (const [url, t] of waiting) { window.clearTimeout(t); void deleteCover(url); }
      waiting.clear();
    };
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, []);

  if (!currentUser) return null;

  // ── writes ──
  /** Show `next` now, write it, and on a refusal put the list back and say so. Never rejects. */
  const commit = async (next: CompTitle[]): Promise<boolean> => {
    if (!activeMs) return false;
    const msId = activeMs.id;
    const mine = ++seq.current;
    const clean = withCompIds(next.map(normalizeComp));
    setPending({ msId, comps: clean });
    compsRef.current = clean;
    const ok = await runWrite(
      () => updateManuscript(msId, { comps: clean }),
      () => showToast({ message: SAVE_FAILED }),
    );
    if (seq.current === mine) setPending(null);
    return ok;
  };

  const indexOfKey = (key: string): number => compsRef.current.findIndex((c, i) => compKey(c, i) === key);

  /* ── covers (comps v46 §5) ── */
  const deleteCoverLater = (url?: string) => {
    if (!url || coverDeletes.current.has(url)) return;
    coverDeletes.current.set(url, window.setTimeout(() => { coverDeletes.current.delete(url); void deleteCover(url); }, COVER_DELETE_AFTER));
  };
  const keepCover = (url?: string) => {
    const t = url ? coverDeletes.current.get(url) : undefined;
    if (t !== undefined) { window.clearTimeout(t); coverDeletes.current.delete(url!); }
  };
  /** The cover a save ends with: the new thumbnail's URL once uploaded, none when removed, else the draft's own.
   *  `false` when the upload failed (the page has said so, and nothing is saved). */
  const coverFor = async (draft: CompDraft, change: CoverChange): Promise<string | undefined | false> => {
    if (change === null) return undefined;
    if (!(change instanceof Blob)) return draft.coverUrl;
    try {
      return await uploadCover(currentUser.id, change);
    } catch (e) {
      showToast({ message: e instanceof Error && e.message === COVER_TOO_BIG ? COVER_TOO_BIG : COVER_FAILED });
      return false;
    }
  };

  /** v78: Add a comp's last step. Uploads the cover, then writes; true once the comp is on the list (the journey then
   *  shows "On your list."). A refused write has put the list back and said so: the journey stays on its last step. */
  const add = async (draft: CompDraft, o: { cover?: CoverChange } = {}): Promise<boolean> => {
    if (uploading.current) return false;
    uploading.current = true;
    let coverUrl: string | undefined | false;
    try { coverUrl = await coverFor(draft, o.cover); } finally { uploading.current = false; }
    if (coverUrl === false) return false;
    const [comp] = withCompIds([normalizeComp({ ...draft, coverUrl, source: "user" })]);
    const next = withCompAdded(compsRef.current, comp);
    if (next === compsRef.current) { showToast({ message: FULL_LINE57 }); return false; }
    if (!(await commit(next))) { if (coverUrl) void deleteCover(coverUrl); return false; }
    setShow("all"); setFind("");
    showToast({
      message: `Added ${comp.title}.`,
      undo: async () => {
        const at = compsRef.current.findIndex((c) => c.id === comp.id);
        if (at >= 0 && await commit(withCompRemoved(compsRef.current, at)) && coverUrl) void deleteCover(coverUrl);
      },
    });
    return true;
  };

  const save = async (key: string, draft: CompDraft, o: { cover?: CoverChange } = {}) => {
    if (uploading.current) return;
    uploading.current = true;
    let coverUrl: string | undefined | false;
    try { coverUrl = await coverFor(draft, o.cover); } finally { uploading.current = false; }
    if (coverUrl === false) return;
    const index = indexOfKey(key);
    if (index < 0) return;
    const before = compsRef.current[index];
    const next = withCompIds(withCompEdited(compsRef.current, index, { ...draft, coverUrl }));
    void commit(next);
    setDrawer(null);
    const replaced = before.coverUrl && before.coverUrl !== coverUrl ? before.coverUrl : undefined;
    deleteCoverLater(replaced);
    showToast({
      message: `Saved ${draft.title}.`,
      /* ⚠️ EVERY FIELD COMES BACK: the comp as it was, cover included; a cover uploaded by this save is deleted */
      undo: async () => {
        keepCover(replaced);
        const ok = await commit(compsRef.current.map((c, i) => (i === index ? { ...before, id: next[index].id } : c)));
        if (ok && coverUrl && coverUrl !== before.coverUrl) void deleteCover(coverUrl);
      },
    });
  };

  const remove = (key: string) => {
    const index = indexOfKey(key);
    if (index < 0) return;
    const gone = compsRef.current[index];
    setDrawer(null);
    void commit(withCompRemoved(compsRef.current, index));
    deleteCoverLater(gone.coverUrl);
    showToast({
      message: `Removed ${gone.title}.`,
      /* ⚠️ RESTORED AT ITS ORIGINAL INDEX, never appended: position is the writer's own order */
      undo: async () => {
        keepCover(gone.coverUrl);
        const back = [...compsRef.current];
        back.splice(Math.min(index, back.length), 0, gone);
        await commit(back);
      },
    });
  };

  /** Give the comps a letter is about to record an id first (all of them, in one write), only when one of THOSE has
   *  none: the comps are not rewritten otherwise (CV25 E2). Null when that write was refused. */
  const ensureIds = async (at: number[]): Promise<CompTitle[] | null> => {
    const cur = compsRef.current;
    if (at.every((i) => cur[i]?.id)) return cur;
    const withIds = withCompIds(cur.map(normalizeComp));
    return (await commit(withIds)) ? withIds : null;
  };
  /** the page repaints with the new record BEFORE the picker closes, so the focus it gives back finds the opener */
  const twoFrames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

  /** Write the ticked comps to ONE letter. A comp with no id yet is given one first. */
  const saveLetter = async (letterId: string, keys: string[]) => {
    if (busyRef.current) return;
    const letter = letters.find((l) => l.id === letterId);
    if (!letter) return;
    busyRef.current = true;
    try {
      const cur = compsRef.current;
      const at = keys.map((k) => cur.findIndex((c, i) => compKey(c, i) === k)).filter((i) => i >= 0);
      const withIds = await ensureIds(at);
      if (!withIds) return;
      const ids = at.map((i) => withIds[i].id!).filter(Boolean);
      const had = Array.isArray(letter.compIds) ? [...letter.compIds] : null;
      const sent = model?.sentByLetter.get(letterId) ?? 0;
      const err = await updateVersion(letterId, { compIds: ids });
      if (err) { showToast({ message: err }); return; }
      await twoFrames();
      setPicker(null);
      const titles = ids.map((id) => withIds.find((c) => c.id === id)?.title ?? "").filter(Boolean);
      showToast({
        message: had === null && sent > 0
          ? (ids.length ? `Saved. ${sent} ${sent === 1 ? "query" : "queries"} added to ${andList(titles)}.` : `Saved. ${letter.versionName} didn’t mention any comps.`)
          : `Saved ${letter.versionName}.`,
        /* the version document's record, put back exactly as it was: its list, or no list at all */
        undo: async () => { await updateVersion(letterId, { compIds: had ?? deleteField() }, { restoring: true }); },
      });
    } finally {
      busyRef.current = false;
    }
  };

  /** v78 Phase 4: Choose its comps' Save (comps78/recordComps78). One comps write for comps added or completed in the
   *  journey — refused: nothing is written to the letter and the journey stays on its last step; then the letter's record
   *  through the same path as `saveLetter` (`ensureIds`, `updateVersion(letterId, { compIds })`) — refused: it says so and
   *  stays, and the comps stay. The toast says the done screen's sentence; its Undo puts the letter's record back exactly
   *  (its list, or no list at all) and closes the done screen if it is up. Comps added on the way stay. */
  const saveChoose = async (plan: RecordPlan78): Promise<ChooseSave78> => {
    const letter = letters.find((l) => l.id === plan.letterId);
    if (busyRef.current || !letter) return { status: "refused", error: SAVE_FAILED };
    busyRef.current = true;
    try {
      const had = Array.isArray(letter.compIds) ? [...letter.compIds] : null;
      const r = await recordComps78(plan, {
        comps: () => compsRef.current,
        commit,
        ensureIds,
        updateVersion: (letterId, ids) => updateVersion(letterId, { compIds: ids }),
      }, had);
      if (r.status === "refused") {
        if (r.stage === "letter") showToast({ message: r.error ?? SAVE_FAILED });
        return { status: "refused", error: r.error ?? SAVE_FAILED };
      }
      const name = letter.versionName;
      showToast({
        message: r.ids.length ? nowRef78(name, andList(r.titles)) : nowNone78(name),
        undo: async () => {
          await updateVersion(plan.letterId, { compIds: had ?? deleteField() }, { restoring: true });
          setChoosing((c) => (c && c.letterId === plan.letterId ? null : c));
        },
      });
      return { status: "saved", titles: r.titles };
    } finally {
      busyRef.current = false;
    }
  };

  /** "Add to a letter": put ONE comp into, or take it out of, each unsent letter, as ticked. Sent letters never change. */
  const saveForComp = async (key: string, letterIds: string[]) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      const at = indexOfKey(key);
      const withIds = at < 0 ? null : await ensureIds([at]);
      if (!withIds || at < 0) return;
      const id = withIds[at].id!;
      const want = new Set(letterIds);
      const changes: { letterId: string; had: string[] | null; next: string[] }[] = [];
      for (const l of letters) {
        if ((model?.sentByLetter.get(l.id) ?? 0) > 0) continue;
        const had = Array.isArray(l.compIds) ? [...l.compIds] : null;
        const has = !!had?.includes(id);
        if (want.has(l.id) && !has && (had?.length ?? 0) < MAX_LETTER_COMPS) changes.push({ letterId: l.id, had, next: [...(had ?? []), id] });
        if (!want.has(l.id) && has) changes.push({ letterId: l.id, had, next: had!.filter((x) => x !== id) });
      }
      const done: typeof changes = [];
      for (const c of changes) {
        const err = await updateVersion(c.letterId, { compIds: c.next });
        if (err) { showToast({ message: err }); break; }
        done.push(c);
      }
      await twoFrames();
      setPicker(null);
      if (!done.length) return;
      showToast({
        message: "Saved.",
        undo: async () => { for (const c of done) await updateVersion(c.letterId, { compIds: c.had ?? deleteField() }, { restoring: true }); },
      });
    } finally {
      busyRef.current = false;
    }
  };

  /** A fixed letter cannot change; this makes its next version, with the same comps, through the app's own create path. */
  const newVersion = async (letterId: string) => {
    if (busyRef.current || !activeMs) return;
    const src = versions.find((v) => v.id === letterId);
    if (!src) return;
    busyRef.current = true;
    try {
      const name = nextVersionName(src.versionName, letters.map((l) => l.versionName));
      const copy: Record<string, unknown> = {
        manuscriptId: src.manuscriptId, componentType: src.componentType, versionName: name, fileAttached: false,
        compIds: [...(src.compIds ?? [])],
      };
      for (const k of ["contentType", "contentDraft", "contentLink", "fileName", "wordCount", "notes", "bookVersionId"] as const) {
        if (src[k] !== undefined && src[k] !== null && src[k] !== "") copy[k] = src[k];
      }
      const id = await addVersion(copy as Parameters<typeof addVersion>[0]);
      if (!id) { showToast({ message: SAVE_FAILED }); return; }
      setPicker({ letterId: id });
      showToast({ message: `Made ${name}.`, undo: async () => { setPicker(null); await deleteVersion(id); } });
    } finally {
      busyRef.current = false;
    }
  };

  // ── render ──
  const loading = !collectionsReady || held;
  /* ⚠️ THREE STATES, AND LOADING IS NEITHER OF THE OTHER TWO: an account with comps must never be shown the empty page
     first. The state is the comp count and nothing else, so the first save and the last remove switch it with no reload. */
  const isEmpty = comps.length === 0;
  const empty = !loading && !!activeMs && isEmpty;
  const listed = !loading && !!activeMs && !isEmpty;
  /* v78: "How it works" is a panel (comps78/CompsHow78), a layer like the others: the page's keys stand down, and focus
     goes back to the link that opened it. v67's landing page and `?how=1` are retired (tests/e2e/RETIRED-comps-v69.md). */
  const openPicker = (letterId: string | null, forKey?: string) => { setDrawer(null); setDetailKey(null); setAdding(0); setChoosing(null); setPicker({ letterId, forKey }); };
  const openDetail = (key: string) => { setDrawer(null); setPicker(null); setAdding(0); setChoosing(null); setDetailTab("comp"); setDetailKey(key); };
  /** v78: the notice's "Choose its comps" opens the journey for that letter; the old dialog keeps its other three uses */
  const openChoose = (letterId: string) => {
    const u = model?.unrecorded.find((x) => x.letterId === letterId);
    if (!u) return;
    setDrawer(null); setPicker(null); setDetailKey(null); setAdding(0);
    setChoosing((c) => ({ letterId: u.letterId, name: u.name, queries: u.queries, n: (c?.n ?? 0) + 1 }));
  };
  /** another sent letter still waiting, oldest first, once this one is saved */
  const nextUnrecorded = choosing ? model?.unrecorded.find((x) => x.letterId !== choosing.letterId) ?? null : null;
  const openEdit = (key: string, focus?: "note" | "details") => {
    setDetailKey(null);
    setDrawer({ mode: "edit", key, focusNote: focus === "note", focusDetails: focus === "details" });
  };
  /** v46 §4: a "only you can say" toggle in the detail drawer is a write, at once; the score follows */
  const toggleShare = (key: string, k: keyof CompShares) => {
    const at = indexOfKey(key);
    if (at < 0) return;
    const c = compsRef.current[at];
    const on = c.shares?.[k] === true;
    void commit(compsRef.current.map((x, i) => (i === at ? { ...x, shares: { ...x.shares, [k]: !on } } : x)));
  };
  /* v30 §D, kept: one leaf, read back from the user document, so it survives a reload */
  const scoutAsked = !!currentUser.notifyPrefs?.comps;
  const toggleScout = () => {
    const was = scoutAsked;
    void updateUserPaths({ "notifyPrefs.comps": !was });
    showToast({
      message: was ? "Okay, we won’t let you know." : "We’ll let you know when the Scout is ready.",
      undo: async () => { await updateUserPaths({ "notifyPrefs.comps": was }); },
    });
  };
  const letterById = new Map(letters.map((l) => [l.id, l]));
  const detailLetters: PanelLetter57[] = detailRow ? detailRow.letters.map((l) => ({ id: l.id, name: l.name, inUse: l.id === nowLetter?.id })) : [];
  /* v61, kept: "+ Add a comp" keeps v57's ceiling: at 100 it says so instead of opening the drawer */
  const addComp = () => (full ? showToast({ message: FULL_LINE57 }) : openAdd());
  /* the Dashboard's band colours, as Query letters and Versions pass them (lib/stageColours) */
  const bands = { "--ql7-blue": STAGE_COLOURS.full.bandRequested, "--ql7-sand": STAGE_COLOURS.queried.band, "--ql7-hero": STAGE_COLOURS.full.tint } as React.CSSProperties;

  /* ── Materials shelves v1: the shelf ── */
  const shelfRow = shelfKey ? rows.find((r) => r.key === shelfKey) ?? null : null;
  const shelfLetters: PanelLetter57[] = shelfRow ? shelfRow.letters.map((l) => ({ id: l.id, name: l.name, inUse: l.id === nowLetter?.id })) : [];
  /* choosing a card opens it on "The comp" and brings it into view; choosing it again closes it */
  const openShelfItem = (key: string) => {
    if (key === shelfKey) { setShelfKey(null); return; }
    setDetailTab("comp");
    setShelfKey(key);
    requestAnimationFrame(() => document.getElementById("shelf-comps")?.querySelector<HTMLElement>('[data-msh="open"]')?.scrollIntoView({ block: "nearest", behavior: "auto" }));
  };
  const layersEl = (
    <>
      {activeMs && (
        <>
          <CompDrawer
            state={routeActive ? drawer : null} row={editRow} comps={comps}
            removeBlocked={editRow && editRow.where === "sent" ? REMOVE_BLOCKED : null}
            onClose={() => setDrawer(null)}
            onSave={(d, o) => { if (editRow) void save(editRow.key, d, o); }}
            onRemove={() => editRow && remove(editRow.key)}
            onShowExisting={(index) => { const c = comps[index]; if (c) { setShow("all"); setFind(""); openDetail(compKey(c, index)); } }}
            match={{ book, now }}
          />
          <CompPanel57
            row={routeActive ? detailRow : null} m={detailRow ? matchByKey.get(detailRow.key) ?? null : null} bookTitle={activeMs.title}
            tab={detailTab} letters={detailLetters} results={detailResults}
            onTab={setDetailTab}
            onClose={() => setDetailKey(null)}
            onToggle={(k) => { if (detailRow) toggleShare(detailRow.key, k); }}
            onEdit={(focus) => { if (detailRow) openEdit(detailRow.key, focus); }}
            onRemove={() => {
              if (!detailRow) return;
              /* a comp a sent letter mentions cannot be removed (the edit drawer's rule, kept) */
              if (detailRow.where === "sent") { showToast({ message: REMOVE_BLOCKED }); return; }
              setDetailKey(null);
              remove(detailRow.key);
            }}
            onAddToLetter={() => { if (detailRow) openPicker(null, detailRow.key); }}
            onWhy={() => setWhy(true)}
            onOpenQuery={(id) => openQueryPanel(id, "other")}
          />
          <WhyPop46 open={routeActive && why && listed} onClose={() => setWhy(false)} />
          <CompsHow78 open={routeActive && how && (empty || listed)} onClose={() => setHow(false)} />
          {routeActive && adding > 0 ? (
            <SidePanel label="Add a comp" className="qsp" attrs={{ "data-cp": "add-panel" }} onScrim={() => addLeave.current?.()}>
              <CompAddJourney78 key={adding}
                existing={comps.map((x, index) => ({ title: x.title, index }))}
                match={{ book, now }}
                onAdd={(d, o) => add(d, o)}
                onShowExisting={(index) => { const c = comps[index]; if (c) { setAdding(0); setShow("all"); setFind(""); openDetail(compKey(c, index)); } }}
                onClose={() => setAdding(0)}
                leaveRef={addLeave} />
            </SidePanel>
          ) : null}
          {routeActive && choosing && listed ? (
            <SidePanel label="Choose its comps" className="qsp" attrs={{ "data-cp": "choose-panel" }} onScrim={() => chooseLeave.current?.()}>
              <CompChooseJourney78 key={choosing.n}
                letter={choosing} comps={comps} now={now}
                onSave={saveChoose}
                nextLetter={nextUnrecorded ? { letterId: nextUnrecorded.letterId, name: nextUnrecorded.name } : null}
                onNext={openChoose}
                onClose={() => setChoosing(null)}
                leaveRef={chooseLeave} />
            </SidePanel>
          ) : null}
          <CompLetterPicker
            request={routeActive ? picker : null} letters={letters} currentLetterId={nowLetter?.id ?? null} comps={comps} rows={rows} now={now}
            sentByLetter={model?.sentByLetter ?? new Map()}
            onClose={() => setPicker(null)}
            onSave={(letterId, keys) => void saveLetter(letterId, keys)}
            onSaveForComp={(key, ids) => void saveForComp(key, ids)}
            onNewVersion={(letterId) => void newVersion(letterId)}
            onOpenPackages={() => { setPicker(null); onNavigate?.("manuscripts", "Submission packages"); }}
          />
        </>
      )}
    </>
  );
  if (shelf) {
    return (
      <>
        <Shelf k="comps" count={loading ? null : comps.length} open={shelf.open} onToggle={shelf.onToggle}
          headExtra={<ShelfLink probe="how" onClick={() => setHow(true)}>{HOW_IT_WORKS}</ShelfLink>}>
          {/* the old page's notice (a sent letter with no comps recorded), at the top of the shelf, in the letters notice's form */}
          {listed && notice ? (
            <div className="ql7-nq" data-cp="notice" data-letter={notice.letterId} data-n={notice.queries}>
              <p><b>{noticeLead57(notice.name, notice.queries)}</b> {NOTICE_REST78}</p>
              <button type="button" className="ql7-b2" data-cp="notice-go" onClick={() => openChoose(notice.letterId)}>{NOTICE_BUTTON57}</button>
            </div>
          ) : null}
          {/* Materials fixes v2 (A4): the grid ends with the ghost add card; with no comps it shows the card alone */}
          {listed || empty ? (
            <ShelfGrid label="Your comparable titles" add={{ k: "comps", onAdd: addComp }}>
              {/* in the writer's own order; every figure is the page's own: matchComp (n of of), buildRows (letters) */}
              {items.map(({ row, m }) => (
                <ShelfCard key={row.key} k="comps" id={row.key} icon={row.kind === "tv" ? MI.tv : MI.comps}
                  cover={row.comp.coverUrl ? <span className="msh-cover" aria-hidden="true"><img className="msh-cover-img" src={row.comp.coverUrl} alt="" loading="lazy" data-msh="cover" /></span> : undefined}
                  name={row.comp.title} sub={compByLine(row.comp.author, row.comp.year)}
                  extra={compCardExtra(m.n, m.of, row.letters.length)}
                  selected={row.key === shelfKey} onSelect={() => openShelfItem(row.key)} />
              ))}
            </ShelfGrid>
          ) : null}
          {/* the comp, in place: the comps page's own detail view (CompPanel57 — The comp / Results), drawn as a card */}
          {listed && shelfRow && activeMs ? (
            <ShelfOpen k="comps" id={shelfRow.key} name={shelfRow.comp.title} onClose={() => setShelfKey(null)}>
              <CompPanel57 inline
                row={shelfRow} m={matchByKey.get(shelfRow.key) ?? null} bookTitle={activeMs.title}
                tab={detailTab} letters={shelfLetters} results={resultsByKey.get(shelfRow.key) ?? null}
                onTab={setDetailTab}
                onClose={() => setShelfKey(null)}
                onToggle={(k) => toggleShare(shelfRow.key, k)}
                onEdit={(focus) => openEdit(shelfRow.key, focus)}
                onRemove={() => {
                  if (shelfRow.where === "sent") { showToast({ message: REMOVE_BLOCKED }); return; }
                  setShelfKey(null);
                  remove(shelfRow.key);
                }}
                onAddToLetter={() => openPicker(null, shelfRow.key)}
                onWhy={() => setWhy(true)}
                onOpenQuery={(id) => openQueryPanel(id, "other")}
              />
            </ShelfOpen>
          ) : null}
        </Shelf>
        {layersEl}
      </>
    );
  }

  return (
    <WorkspacePageGrid className="cp57-wpg" scrollLabel="Comparable titles" masthead={null}>
      {/* ⚠️ v57: the root borrows Query letters' classes (`.ql5p.ql5s.ql6p.ql7p`), as Versions v11 does: the cool ground and
          its watermark (qlv5.css), the tab's colour (inkShell.css reads `.ql5p`), the notice and the v7 parts (qlv7.css) */}
      <div className={`cp46 cp57 ql5p ql5s ql6p ql7p ${MATERIALS_MARGINS}`} style={bands} data-cpv="page" data-cp="page" data-state={loading ? "loading" : empty ? "empty" : listed ? "listed" : "none"} ref={pageRef}>
        {/* Only a writer with no manuscript at all still gets the plain header's title (there is nothing to list). */}
        {!loading && !activeMs ? <MaterialsPageHeader title={COMPS_TITLE57} line={null} attrs={{ "data-cp": "header" }} primary={null} /> : null}
        {/* v69: the page heading (the page's only visible h1), the tabs row, the workspace card, the table, the Scout.
            v78: day one is this same page (no tabs, the card's header says there are none yet, a dashed card and two
            pale ones, no table); the slim bar shows once the heading has scrolled away. */}
        {empty || listed ? (
          <>
            <CompsSlim78 label={empty ? ADD_FIRST78 : ADD_COMP57} onAdd={addComp} />
            <CompsHeading69 onAdd={addComp} label={empty ? ADD_FIRST78 : ADD_COMP57} />
            <CompsTabs69 tabs={empty ? [] : tabs} tab={tab} onTab={setShow} onHow={() => setHow(true)} />
            <Workspace69 shown={shownItems.length} total={items.length} find={find} findRef={findRef} onFind={setFind}
              group={group} onGroup={setGroup} sort={sort} onSort={setSort} zero={empty}
              notice={listed && notice ? (
                <div className="cp69-n-row" data-cp="notice" data-letter={notice.letterId} data-n={notice.queries}>
                  <i aria-hidden="true" />
                  <p><b>{noticeLead57(notice.name, notice.queries)}</b> {NOTICE_REST78}</p>
                  <button type="button" className="cp69-lk" data-cp="notice-go" data-cx-key="notice-go" onClick={() => openChoose(notice.letterId)}>{NOTICE_BUTTON57}</button>
                </div>
              ) : null}>
              {empty ? (
                <div className="cp69-grid" data-cp="day-one">
                  <button type="button" className="cp69-kc cp69-gho cp78-first" data-cp="add-tile" data-first="" data-cx-key="add-tile" onClick={addComp}>{I57.plus}<b>{ADD_FIRST_CARD78}</b></button>
                  {[0, 1].map((n) => (
                    <div key={n} className="cp69-kc cp78-gk" aria-hidden="true" data-cp="ghost-card">
                      <span className="cp69-kc-t"><i className="cp78-gk-d" /><span className="cp78-gk-l"><i style={{ width: "62%" }} /><i style={{ width: "40%" }} /></span><i className="cp78-gk-r" /></span>
                      <i className="cp78-gk-b" style={{ width: "46%" }} /><i className="cp78-gk-b" style={{ width: "78%" }} />
                    </div>
                  ))}
                </div>
              ) : (
                <CompsLibrary57
                  groups={groups} shownCount={shownItems.length} group={group} tabId={`cp67-tab-${tab}`}
                  results={resultsByKey}
                  onOpen={openDetail}
                  onAdd={tab === "all" && !find.trim() && !full ? openAdd : null}
                />
              )}
            </Workspace69>
            {listed ? <CompsPerf69 items={items} results={resultsByKey} onOpen={openDetail} /> : null}
            <CompsScout67 asked={scoutAsked} onTell={toggleScout} />
          </>
        ) : null}
        {/* v78.1: the slim footer Versions shows (shell/SlimFooter since Materials margins v1, one sheet for every page) */}
        {empty || listed ? <SlimFooter onNavigate={(t, sub) => onNavigate?.(t, sub)} /> : null}
      </div>

      {layersEl}
    </WorkspacePageGrid>
  );
};
