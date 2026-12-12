/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ══ THE MANUSCRIPT PAGE (v30) — one page, two views ══
 *
 * Design authority: design-refs/materials-four-tabs-v1 (the Manuscript tab; BRIEF-1). Locks: v30/msv30.test.tsx and
 * tests/e2e/manuscriptV30.measure.ts (MS30); the header's right block, the drawer and Undo keep v29's locks
 * (v29/msv29.test.tsx).
 *
 * THE NAVY HEADER (no drawing; one button, "Edit details"; the book's vitals on the right) and THE SWITCH under it
 * (v31/MsTabs since Manuscript v31, a tab bar: "The book" at /manuscripts, "Versions" at /manuscripts/versions), then the view:
 *   · The book (v30/MsBook) — the logline on the page, the Elevator pitch and Details cards, the synopses strip;
 *   · Versions — the Versions page (versions/VersionsV2Page), rendered `embedded`.
 * Every edit is the one Edit details drawer (`v28/MsEditDrawer`, on the shared HalfDrawer), opened on a field from
 * either view; a save's toast carries Undo. No footer on a book's page.
 *
 * ⚠️ THE ONLY PRO INFORMATION HERE IS VERSIONS' OWN GATE, on its segment (BRIEF-1 Phase 1). Packages, materials, comps
 *    and activity are their own pages' business.
 * ⚠️ SINGLE-MANUSCRIPT BY DESIGN. The page shows the SCOPED manuscript — the shell's own
 *    `scriptally_active_manuscript_id` selection resolved through `scopedManuscript` — read on every arrival
 *    (`location.key`), because the switcher writes the key and re-opens the route.
 * ⚠️ THE EMPTY AND JUST-DELETED STATES ARE v21's, UNCHANGED.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useScriptAllyDb } from "../../../lib/db";
import { queryingSince, scopedManuscript } from "../../../lib/manuscriptSummary";
import { msGuideDone } from "../../../lib/manuscriptV27";
import { COPY_FAILED, PITCH, type PitchKey } from "../../../lib/manuscriptV29";
import { invokeCapture } from "../../shell/railNav";
import { ActivityType, ComponentType } from "../../../types";
import type { MsGuideKey } from "../../../lib/manuscriptV27";
import { MS_CHECKLIST, MS_GUIDE_HIDDEN_PATH, MS_GUIDE_SEEN_PATH, MS_GUIDE_UNHIDE_PATH, msGuideOf } from "../../../lib/pageChecklist";
import { WorkspacePageGrid } from "../../shell/WorkspacePageGrid";
import { PK65_MARGINS } from "../../packages/v65/pk65Margins";
import { SlimFooter } from "../../shell/SlimFooter";
import { AppFooter } from "../../shell/AppFooter";
import { PageChecklist, type FlowCard } from "../../shell/guide/PageChecklist";
import { useToast } from "../../toast/ToastProvider";
import { EmptyPreviews, MsBanner } from "./Msv21Parts";
import { Msv21AddManuscript } from "./Msv21Dialogs";
import { MsEditDrawer, type EditField } from "../v28/MsEditDrawer";
import { MsHeader } from "../v27/Msv27Parts";
import { writeClipboard } from "../v29/Msv29Parts";
import { PlainPageHeader } from "../../shell/PlainPageHeader";
import { MS_HEADER, msHeaderLine } from "../../../lib/manuscriptV31";
import { BookDetails, JacketBand, LoglineSection, PitchSection, SynopsesStrip } from "../v30/MsBook";
import { BOOK } from "../../../lib/manuscriptV30";
import { isRetired } from "../../../lib/packagesOverview";
import { MS_PANEL_ID, MS_VIEW_PATH, MsTabs, msTabId, type MsView } from "../v31/MsTabs";
import { VersionsV2Page, versionsLocked } from "../../versions/VersionsV2Page";
import { readVersions } from "../../../lib/bookVersions";
import heroArt from "../../../assets/manuscripts/hero-archivist.png";
import "./msv12.css";
import "./msv21.css";
import "../v27/msv27.css";

/** The shell's shared scope key — the sidebar switcher writes it; this page only reads. */
const ACTIVE_MS_KEY = "scriptally_active_manuscript_id";

export const EMPTY_TITLE = "Let's add your book";
export const EMPTY_SUB = "Title, word count, genre and a line about it. It takes a minute, and everything else in QueryHawk hangs off it.";
export const DELETED_TITLE = "Add your book again";
export const deletedSub = (title: string): string =>
  `${title} has been deleted, along with its queries and materials. Add a manuscript to start again.`;

/** The guide's step cards (Part D): what each says, and which section of Edit details it lights. */
export const MS_STEP_CARDS: Record<MsGuideKey, { field: EditField; title: string; body: React.ReactNode }> = {
  details: { field: "basics", title: "Check the basics", body: <>Agents filter on <b>genre</b>, <b>age category</b> and <b>word count</b> first. Make sure they’re right, then press <b>Save details</b>.</> },
  logline: { field: "logline", title: "Your logline", body: <>One sentence that captures the hook: who it’s about, what they want and what stands in the way. It opens your query letter. Then press <b>Save details</b>.</> },
  pitch: { field: "elevatorPitch", title: "Your elevator pitch", body: <>Longer than your logline: the hook, then the stakes and what makes it yours. You never know when the right person might ask what your book’s all about, and it might be the moment that matters. Say it out loud: if it trips you up, trim it. Then press <b>Save details</b>.</> },
  synopsis: { field: "synopsis", title: "Your synopsis", body: <>The whole story in brief, ending included. Agents often ask for one alongside your opening pages. Then press <b>Save details</b>.</> },
};
export const MS_ALL_DONE = { title: "Your book's set up", line: "Everything an agent asks about the book, in one place. Next, try smart querying." };
export const MS_FINAL = { kicker: "Manuscripts · 4 of 4", title: "Your book’s set up.", line: "Everything an agent asks about the book, in one place. Now put it to work with smart querying." };
/** No help article covers a manuscript's details yet; Learn more goes to the Help Centre (its Materials area). */

/** The book this page last showed, for the session. Module scope: it must outlive the page's own
 *  state, and it holds nothing but an id and a title. */
let lastShown: { id: string; title: string } | null = null;
/** The deleted book the toast has already announced, so a re-render never repeats it. */
let announced: string | null = null;

export interface ManuscriptPageProps {
  onNavigate: (tab: string, subPage?: string) => void;
  active?: boolean;
  openId?: string | null;
  /** Manuscript v30: which view under the header — The book (/manuscripts) or Versions (/manuscripts/versions) */
  view?: MsView;
}

export const ManuscriptPage: React.FC<ManuscriptPageProps> = ({ onNavigate, active = true, openId = null, view = "book" }) => {
  const {
    currentUser, manuscripts, queries, activities, versions, collectionsReady, entitlement,
    updateManuscript, updateManuscriptQuiet, deleteActivity, addManuscript, updateUserPaths,
  } = useScriptAllyDb();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  /* ⚠️ KEYED ON location.key: the switcher writes the key and re-opens the route */
  const stored = useMemo(() => {
    try { return localStorage.getItem(ACTIVE_MS_KEY); } catch { return null; }
  }, [location.key]);
  const ms = useMemo(() => scopedManuscript(manuscripts, openId ?? stored), [manuscripts, openId, stored]);

  const msQueries = useMemo(() => (ms ? queries.filter((q) => q.manuscriptId === ms.id) : []), [ms, queries]);
  const since = useMemo(() => queryingSince(msQueries), [msQueries]);
  const author = (currentUser?.name ?? "").trim() || null;

  /* ══ the edit drawer ═══════════════════════════════════════════════════════════════════════ */

  /** null closed · otherwise open, on the named section (or none) */
  const [edit, setEdit] = useState<{ field?: EditField } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [flowKey, setFlowKey] = useState<MsGuideKey | null>(null);
  const [nonce, setNonce] = useState(0);
  /** v29 Part F: the pitch rows a save changed, flashed once */
  const [flash, setFlash] = useState<PitchKey[]>([]);
  useEffect(() => {
    if (!flash.length) return undefined;
    const t = window.setTimeout(() => setFlash([]), 1200);
    return () => window.clearTimeout(t);
  }, [flash]);

  /* ⚠️ UNDO IS A GENUINE INVERSE (CLAUDE.md "Undo"). `updateManuscript` narrates every save into the feed
     ("You updated a manuscript's details"), so the undo neither goes back through it (a compensating entry) nor leaves
     that record: the feed rows for this book that were not there when the drawer opened are the ones the save made,
     and Undo deletes them. The fields go back through the quiet write; a status move's `statusChangedDate` is put back
     in a second quiet write, because the quiet write re-stamps it after the fields whenever the status moves. */
  const live = useRef({ activities, deleteActivity, updateManuscriptQuiet });
  live.current = { activities, deleteActivity, updateManuscriptQuiet };
  const feedBefore = useRef<Set<string>>(new Set());
  const feedOf = (id: string) => live.current.activities
    .filter((a) => a.activityType === ActivityType.MANUSCRIPT_UPDATED && a.manuscriptId === id).map((a) => a.id);

  const openEdit = useCallback((field?: EditField) => {
    if (ms) feedBefore.current = new Set(feedOf(ms.id));
    setEdit({ field });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms]);
  const closeEdit = useCallback(() => { setEdit(null); setFlowKey(null); }, []);

  /* ══ the just-deleted state ═════════════════════════════════════════════════════════════════ */

  if (ms) lastShown = { id: ms.id, title: ms.title };
  const deleted = !ms && collectionsReady && lastShown && !manuscripts.some((m) => m.id === lastShown!.id) ? lastShown : null;
  useEffect(() => {
    if (!deleted || announced === deleted.id) return;
    announced = deleted.id;
    showToast({ message: `${deleted.title} deleted.` });
  }, [deleted, showToast]);

  /* ══ the guide (Part D) ═════════════════════════════════════════════════════════════════════ */

  const guide = msGuideOf(currentUser);
  const done = useMemo(() => msGuideDone(ms), [ms]);
  const markSeen = useCallback(() => { if (!guide.seen) void updateUserPaths(MS_GUIDE_SEEN_PATH); }, [guide.seen, updateUserPaths]);
  const hideGuide = useCallback(() => { void updateUserPaths(MS_GUIDE_HIDDEN_PATH); }, [updateUserPaths]);
  const unhideGuide = useCallback(() => { void updateUserPaths(MS_GUIDE_UNHIDE_PATH); }, [updateUserPaths]);
  /* every step opens Edit details on its own field */
  const startStep = useCallback((k: MsGuideKey) => {
    const card = MS_STEP_CARDS[k];
    openEdit(card.field);
    setFlowKey(k);
    return true;
  }, [openEdit]);
  const toVersions = useCallback(() => onNavigate("manuscripts", "Versions"), [onNavigate]);
  const toPackages = useCallback(() => onNavigate("manuscripts", "Submission packages"), [onNavigate]);
  const flow: FlowCard | null = useMemo(() => {
    if (!flowKey || !edit) return null;
    const card = MS_STEP_CARDS[flowKey];
    const n = MS_CHECKLIST.findIndex((i) => i.key === flowKey) + 1;
    return {
      id: `ms-${flowKey}`, kicker: `Manuscripts · Step ${n} of ${MS_CHECKLIST.length}`, title: card.title, body: card.body,
      target: () => document.querySelector<HTMLElement>(`[data-ms21-sect="${card.field}"]`),
      passThrough: true, follow: true, above: true,
      onBack: () => { setFlowKey(null); setNonce((x) => x + 1); },
      onEscape: () => setFlowKey(null),
    };
  }, [flowKey, edit]);
  const targetFor = useCallback(() => ({ el: null, text: "" }), []);

  /* ══ render ═════════════════════════════════════════════════════════════════════════════════ */

  const grid = (children: React.ReactNode, state: "filled" | "empty" | "deleted" | "loading") => (
    <WorkspacePageGrid className="msv12-wpg" masthead={null} scrollLabel="Manuscripts">
      <div className={`msv12-own msv12-root ms21${state === "filled" ? " ms27 ms29" : ""}`} data-msv12="page" data-ms21="page" data-ms27="page" data-state={state}>
        {children}
        {/* v27: the populated page has no footer; the empty and deleted states keep v21's */}
        {state === "empty" || state === "deleted" ? <AppFooter onNavigate={(t, sub) => onNavigate(t, sub)} /> : null}
      </div>
    </WorkspacePageGrid>
  );

  /* nothing is known yet: neither state is drawn, so the empty state never flashes before a book */
  if (!ms && !collectionsReady) return grid(<MsHeader kind="loading" />, "loading");

  if (!ms) {
    return grid(
      <>
        {/* Workspace headers v1: the navy header, with no book — its title and the one button (the sub line went with
            the old header: EMPTY_SUB / deletedSub are no longer drawn) */}
        <MsHeader kind="empty" title={deleted ? DELETED_TITLE : EMPTY_TITLE} onAdd={() => setAddOpen(true)} />
        <div className="ms21-emptyb" data-ms21="empty">
          <MsBanner big>Here's what this page does once your book is in.</MsBanner>
          <EmptyPreviews />
        </div>
        {addOpen ? <Msv21AddManuscript addManuscript={addManuscript} onClose={() => setAddOpen(false)} /> : null}
      </>,
      deleted ? "deleted" : "empty",
    );
  }

  const book = view === "book";
  /* the switch's count: live versions on the book (lib/versionsV2's `live`, read straight off the manuscript) */
  const liveVersions = readVersions(ms).filter((v) => !v.archived).length;
  /* the synopses strip's count: this book's live synopses (Synopses' own documents; a retired one is not counted — Nick, 11 Dec) */
  const synopses = versions.filter((v) => v.manuscriptId === ms.id && v.componentType === ComponentType.SYNOPSIS && !isRetired(v)).length;
  /** the page's own classes: on the column for The book only — never an ancestor of the Versions view, whose sheets
   *  were written without `.msv12-own`'s face reset or `.ms21`'s button and margin resets */
  const OWN = "msv12-own ms21 ms27 ms29";
  const msId = ms.id;
  const undo = async (inverse: Record<string, unknown>) => {
    const { statusChangedDate, ...fields } = inverse;
    const made = feedOf(msId).filter((id) => !feedBefore.current.has(id));
    await live.current.updateManuscriptQuiet(msId, fields as never);
    if ("statusChangedDate" in inverse) await live.current.updateManuscriptQuiet(msId, { statusChangedDate } as never);
    for (const id of made) await live.current.deleteActivity(id);
  };
  const copy = async (k: PitchKey, text: string) => {
    const ok = await writeClipboard(text);
    showToast({ message: ok ? PITCH.find((p) => p.k === k)!.copied : COPY_FAILED });
    return ok;
  };

  /* ⚠️ MANUSCRIPT v30: ONE COLUMN FOR BOTH VIEWS. The header and the switch are the column's first child on The book
     and on Versions alike, so a switch re-renders only what is under them: nothing above moves or remounts, and the
     header's position is the same box on both (measured, tests/e2e/manuscriptV30.measure.ts). */
  return (
    <WorkspacePageGrid className="msv12-wpg ms30-wpg" masthead={null} scrollLabel={book ? "Manuscripts" : "Versions"}>
      <div className={`ms30-col ${PK65_MARGINS}${book ? ` msv12-root ${OWN}` : ""}`} data-msv12="page" data-ms21="page" data-ms27="page" data-ms30="page"
        data-view={view} data-state="filled">
        <div className={OWN} data-ms30="top">
          {/* Manuscript v31 (B1): the plain header shared with Materials and Submission packages' size, in place of the navy
              one, on both views. Its one button follows the view: Edit details on The book (the drawer, Undo as before),
              + New version on Versions (Versions' own `?new=1` door: the existing journey; locked, it opens nothing). */}
          <PlainPageHeader title={MS_HEADER.title} line={msHeaderLine(ms.title, author)} attrs={{ "data-ms31": "header" }}
            button={book
              ? { label: MS_HEADER.edit, onClick: () => openEdit("basics"), attrs: { "data-ms31": "header-button", "data-ms29": "edit-details" } }
              : { label: MS_HEADER.newVersion, onClick: () => navigate(`${MS_VIEW_PATH.versions}?new=1`),
                attrs: { "data-ms31": "header-button", "data-mph": "new", disabled: versionsLocked(entitlement) || undefined } }} />
          {/* Manuscript v31 (B2): the underlined tab bar, in place of v30's segmented control; Versions' PRO tag is on its tab */}
          <MsTabs view={view} versions={liveVersions} locked={versionsLocked(entitlement)}
            onView={(v) => navigate(MS_VIEW_PATH[v])} />
        </div>
        {/* the tab bar's panel: whichever view the address names */}
        <div className="ms31-panel" role="tabpanel" id={MS_PANEL_ID} aria-labelledby={msTabId(view)} data-ms31="panel">
        {book ? (
          <>
            <PageChecklist page="Manuscripts" items={MS_CHECKLIST} done={done} seen={guide.seen} hidden={guide.hidden}
            active={active} ready={collectionsReady} targetFor={targetFor} onSeen={markSeen} onHide={hideGuide}
            art={heroArt} onStart={startStep} flow={flow} openNonce={nonce}
            /* never over a task: the edit form open */
            quiet={!!edit} onUnhide={unhideGuide} pillClass="pck-pill--ms27" closeOnFocusOut
            allDone={{
              ...MS_ALL_DONE,
              after: (
                <>
                  <button type="button" className="ms27-gl" data-ms27="guide-versions" onClick={toVersions}>Save your first version</button>
                  <button type="button" className="ms27-gl" data-ms27="guide-packages" onClick={toPackages}>Build a package</button>
                </>
              ),
            }}
            finalNote={{
              ...MS_FINAL,
              actions: [
                { label: "Save your first version", onClick: toVersions, attrs: { "data-ms27": "final-versions" } },
                { label: "Build a package", onClick: toPackages, attrs: { "data-ms27": "final-packages" } },
              ],
            }} />
            {/* The book (Manuscript v31): the jacket band, the two columns, the synopses strip. The stored pitch synopsis is
                untouched (v30). */}
            <div className="ms30-book" data-ms30="book">
              {/* Manuscript v31 (B4): the jacket band — cover, title, author and genres, nothing else */}
              <JacketBand ms={ms} author={author} />
              {/* Manuscript v31 (B5): two columns, 7 : 4 — the Logline and Elevator pitch on the left, Book details on the
                  right; below 1100px the panel drops under the pitch, full width (B6) */}
              <div className="ms31-cols" data-ms31="cols">
                <div className="ms31-cl" data-ms31="left">
                  <LoglineSection ms={ms} flash={flash.includes("logline")} onEdit={(k) => openEdit(k)} onCopy={copy} />
                  <PitchSection ms={ms} flash={flash.includes("elevatorPitch")} onEdit={(k) => openEdit(k)} onCopy={copy} />
                </div>
                <aside className="ms31-cr" aria-label="Book details" data-ms31="right">
                  <BookDetails ms={ms} since={since} queries={msQueries.length} onEdit={() => openEdit("basics")}
                    onSeeQueries={() => onNavigate("queries")} onLogQuery={() => invokeCapture("query", onNavigate)} />
                </aside>
              </div>
              <SynopsesStrip n={synopses} onOpen={() => navigate(BOOK.synopsesPath)} />
            </div>
            {/* Materials margins v1: the slim footer, once, at The book's foot. The Versions tab draws its own (VersionsV2Page),
                so each tab shows exactly one. */}
            <SlimFooter onNavigate={onNavigate} />
          </>
        ) : (
          <VersionsV2Page embedded onNavigate={onNavigate} active={active} />
        )}
        </div>

        {/* the one Edit details drawer, from either view: its own cascade (the HalfDrawer draws in place) */}
        {edit ? (
          <div className={OWN} style={{ display: "contents" }}>
            <MsEditDrawer ms={ms} since={since} updateManuscript={updateManuscript} onClose={closeEdit} focus={edit.field}
              undo={undo} onChanged={setFlash} />
          </div>
        ) : null}
      </div>
    </WorkspacePageGrid>
  );
};
