/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Log a query v1 — THE ONE HOST of the staged journey, rendered by both mount sites (the Query Centre's "+ Log a query"
 * and the Contact list's log flow). It reads the book's agents, packages, letters, synopses and book versions, and its
 * `onSave` is the log save the old form used: a snapshot first, `saveLog` with `logDefaults` and the piece versions the
 * answers name, then the note on the query's card. Undo is that snapshot, restored.
 *
 * ⚠️ The two sites differ only in what "Open {First}'s card" does, so that is the one prop they pass.
 * ⚠️ This replaces the two hand-mirrored `onSaveLog`s the old form had (Queries.tsx and ContactLogFlow.tsx).
 */
import React, { useMemo, useRef } from "react";
import { collection, doc } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { useScriptAllyDb } from "../../../lib/db";
import { ComponentType, QueryStatus, type Manuscript } from "../../../types";
import { activePackageId, packagesFor } from "../../../lib/queryActions/packages";
import { saveLog } from "../../../lib/queryActions/logSave";
import { restoreSnapshot, takeSnapshot } from "../../../lib/queryActions/snapshot";
import { cardWeeks, cardWeeksToSave, firstName, planOf, stageAgents, type BookChoice, type Choice, type LogAnswers, type PlanContext, type StagePackage } from "../../../lib/queryActions/logStages";
import { queriesSent } from "../../../lib/dash2";
import { bookVersionsOf, latestVersion, readVersions } from "../../../lib/bookVersions";
import { bookOf } from "../../../lib/queryActions/sample";
import { previousQueryFor } from "../../../lib/requery";
import { quietWeeksOf } from "../../../lib/queryState";
import { liveCount } from "../../../lib/dashBreakdown";
import { openAddAgent } from "../../../lib/addAgentStore";
import { emptyCreated, toRemoveOnDiscard, toRemoveOnUndo, withHeld, withLogged, withoutAgent, withoutLogged, heldTaskFor, heldTaskText, heldToComplete, type JourneyCreated } from "../../../lib/queryActions/journeyCreated";
import { useToast } from "../../toast/ToastProvider";
import { localYMD } from "../../../lib/shellSidebar";
import { JourneyQueryCard } from "./JourneyQueryCard";
import { packagesUnlocked } from "../../../lib/entitlements";
import { QcLogStages, type Logged } from "./QcLogStages";
import type { LogAgain } from "../../../lib/queryActions/drawerStore";
import { useAgentSave } from "../../agents/card/useAgentSave";
import { draftOf } from "../../../lib/cardDraft";
import { agentPrimary } from "../../../lib/agentDisplay";

const isLiveVersion = (v: { status?: string; retiredAt?: unknown }) => (v.status ?? "Active") !== "Retired" && !v.retiredAt;

export const LogStagesHost: React.FC<{
  ms: Manuscript;
  seedAgentId: string | null;
  onClose: () => void;
  /** "Open {First}'s card": the site's own open-query door */
  onOpenCard: (queryId: string) => void;
  /** v1.2 — the package a door named (a package's builder), preselected on Materials */
  seedPackageId?: string | null;
  /** v1.2 — the old drawer's "Log another": the date and materials carry over */
  again?: LogAgain | null;
  /** v1.2 — set to the journey's leave check, for the host's dimmed page */
  leaveRef?: React.MutableRefObject<(() => void) | null>;
  /** v1.2 — told after a save, with the new query's id and its undo (a door's `onSaved`) */
  onLogged?: (queryId: string, undo: () => Promise<void>) => void;
}> = ({ ms, seedAgentId, onClose, onOpenCard, seedPackageId, again, leaveRef, onLogged }) => {
  const scriptDb = useScriptAllyDb();
  const { currentUser, agents, queries, packages, versions, addJournalEntry, deleteJournalEntry, deleteAgent, addUserTask, updateUserTask } = scriptDb;
  const { showToast } = useToast();
  /* Undo runs later than the save: it reads the journal as it is then, not as it was when the save began */
  const live = useRef(scriptDb);
  live.current = scriptDb;
  const nowMs = useMemo(() => Date.now(), []);
  /* v1.3 — "Save {n} weeks to {First}'s card" goes through the card's own save, quietly (no notice, no consequences
     offer: the toast and the celebration are this journey's) */
  const { saveDraft } = useAgentSave({ editCtx: { queries, agents, msGenre: ms.genre ?? null, msTitle: ms.title ?? null, nowMs } });
  const forBook = useMemo(() => queries.filter((q) => q.manuscriptId === ms.id), [queries, ms.id]);
  /* v2 — what this journey created (an agent, its "Finish" task, a not-sent task), for discard and Undo
     (lib/queryActions/journeyCreated) */
  const made = useRef<JourneyCreated>(emptyCreated());

  const model = useMemo(() => {
    /* v2.1 (D4) — every query for this book, active or closed: an agent with a closed one is already queried */
    const stAgents = stageAgents(agents, forBook, nowMs);
    const active = activePackageId(ms, packages);
    const stPackages: StagePackage[] = packagesFor(ms.id, packages, versions, ms.bookVersions).map((c) => ({
      id: c.id, name: c.name, active: c.id === active, card: c,
      pieces: [c.ql ? (c.qlVersion || "Query letter") : null, c.syn ? (c.synVersion || "Synopsis") : null, c.bookVersion ? `Opening from ${c.bookVersion}` : null, c.other]
        .filter((x): x is string => !!x),
    }));
    const of = (t: ComponentType): Choice[] => (versions ?? [])
      .filter((v) => v.manuscriptId === ms.id && v.componentType === t && isLiveVersion(v as never))
      .sort((a, b) => String(b.createdDate ?? "").localeCompare(String(a.createdDate ?? "")))
      .map((v) => ({ id: v.id, name: v.versionName || (t === ComponentType.QUERY_LETTER ? "Query letter" : "Synopsis") }));
    const bvs = bookVersionsOf(ms);
    const cur = latestVersion(bvs)?.id ?? null;
    const nums = new Map(readVersions(ms).map((v) => [v.id, v.original ? "Original" : `V${v.num}`]));
    const bookVersions: BookChoice[] = [...bvs].sort((a, b) => b.createdDate.localeCompare(a.createdDate)).map((b) => ({ id: b.id, name: b.name, current: b.id === cur, short: nums.get(b.id) }));
    const ctx: PlanContext = { manuscriptId: ms.id, agents, packages: stPackages, letters: of(ComponentType.QUERY_LETTER), synopses: of(ComponentType.SYNOPSIS), bookVersions };
    return { stAgents, stPackages, active, ctx };
  }, [agents, forBook, packages, versions, ms, nowMs]);

  if (!currentUser) return null;

  const onSave = async (a: LogAnswers): Promise<Logged | null> => {
    const uid = currentUser.id;
    const id = doc(collection(db, "users", uid, "queries")).id;
    const prev = previousQueryFor({ id: "__new__", agentId: a.agentId, manuscriptId: ms.id, status: QueryStatus.QUERIED, dateSent: "" }, forBook, a.sent);
    const plan = planOf(a, model.ctx, id, !!prev, Date.now());
    if (!plan) return null;
    let snap;
    try {
      snap = await takeSnapshot(uid, [id]);
      await saveLog(scriptDb, plan);
    } catch (e) {
      console.error("[log a query] save failed", e);
      showToast({ message: "Couldn't log the query. Nothing was saved." });
      return null;
    }
    /* v2.2 · Phase 2 — each note as the Notes tab saves one (a journal entry on the query, dated now), oldest first */
    for (const t of a.notes) await addJournalEntry(id, t);
    /* v1.3 — the card's response time, only when ticked and only now the query is logged (Cancel saves nothing). A card
       save that fails leaves the query logged with its own reply date, and says so. */
    let undoCard: (() => Promise<boolean>) | undefined;
    const wk = a.reply ? cardWeeksToSave(a.reply, cardWeeks(plan.agent)) : null;
    if (wk != null) {
      const base = draftOf(plan.agent);
      const r = await saveDraft(plan.agent, base, { ...base, weeks: wk }, { emit: false });
      if ("error" in r) showToast({ message: `Logged, but ${firstName(agentPrimary(plan.agent))}'s card wasn't updated.` });
      else undoCard = r.undo;
    }
    const s0 = snap;
    made.current = withLogged(made.current, a.agentId);
    /* v2.1 · Phase 4 — logging this agent's query for this book completes a held "Send your query to {name}" task
       (made now or earlier); Undo opens it again */
    const heldDone = heldToComplete(live.current.userTasks ?? [], a.agentId, ms.id).map((t) => t.id);
    const doneAt = new Date().toISOString();
    for (const tid of heldDone) await updateUserTask(tid, { done: true, completedAt: doneAt });
    /* the card first: its snapshot holds the new query, so the log's own undo must run after it. v2 — and an agent this
       journey added for it goes too, with its "Finish" task, when nothing else now uses it */
    const undo = async () => {
      if (undoCard) await undoCard();
      for (const tid of heldDone) await updateUserTask(tid, { done: false, completedAt: null });
      await restoreSnapshot(s0);
      for (const j of live.current.journalEntries.filter((x) => x.queryId === id)) await deleteJournalEntry(j.id);
      const gone = toRemoveOnUndo(made.current, a.agentId);
      made.current = withoutLogged(made.current, a.agentId);
      if (gone) { await deleteAgent(gone.id); made.current = withoutAgent(made.current, gone.id); }
    };
    onLogged?.(id, undo);
    /* the note is the one thing the snapshot does not hold: it lives in journalEntries, keyed by the query */
    return { id, undo, openCard: () => onOpenCard(id), agentGoesOnUndo: () => !!toRemoveOnUndo(made.current, a.agentId) };
  };

  /* Add an agent v2 · B7 — "Add a new agent" is the add journey, opened over this one (lib/addAgentStore): it adds the
     agent through the one add every door uses, and hands this journey the new agent's id once it is on the list. An agent
     added there was added on purpose (its own "is on your list" screen), so discarding this query leaves it on the list. */
  const onAddNew = (name: string, done: (id: string, name: string) => void) => {
    openAddAgent({ name: name.trim() || undefined, over: "laq", onAdded: done });
  };
  /* v2 · Phase 3 — "Not sent yet? Put it on your to-do list": one task per agent, however often it is pressed.
     v2.1 · Phase 4 — dated today, so it is a task on the To-do page and the Dashboard (an undated one is a note, which
     neither shows); its "I've sent it" (`heldSendDoor`) brings the writer back here, and logging completes it */
  const onNotSent = async (agentId: string, agentName: string): Promise<string | null> => {
    const had = heldTaskFor(made.current, agentId);
    if (had) return had;
    const taskId = await addUserTask({ text: heldTaskText(agentName), agentId, manuscriptId: ms.id, dueDate: localYMD(Date.now()) });
    if (taskId) made.current = withHeld(made.current, agentId, taskId);
    return taskId ?? null;
  };
  /* every way out (Cancel, ×, Discard, Done): an agent this journey added that nothing uses goes, with its task */
  const close = () => {
    const gone = toRemoveOnDiscard(made.current);
    for (const g of gone) { made.current = withoutAgent(made.current, g.id); void deleteAgent(g.id); }
    onClose();
  };

  return (
    <QcLogStages nowMs={nowMs} agents={model.stAgents} seedAgentId={seedAgentId} bookTitle={ms.title || "Untitled manuscript"}
      packages={model.stPackages} activePackageId={model.active} letters={model.ctx.letters} synopses={model.ctx.synopses} bookVersions={model.ctx.bookVersions}
      count={queriesSent(forBook, nowMs)} quietWeeks={quietWeeksOf(currentUser)} ctx={model.ctx} book={bookOf(ms.wordCount)} onClose={close}
      onAddNew={onAddNew} onNotSent={onNotSent} bookQueries={forBook}
      activeNow={liveCount(forBook)}
      /* Preview cards v3 — the review and logged screens draw the slide-out query card over the save's own record */
      renderCard={(pv) => <JourneyQueryCard q={pv.query} row={pv.row} agent={pv.agent} queries={[...queries.filter((x) => x.id !== pv.query.id), pv.query]}
        manuscripts={scriptDb.manuscripts} manuscript={ms} packages={packages ?? []} log={[]} nowMs={nowMs} quietWeeks={quietWeeksOf(currentUser)}
        free={!packagesUnlocked(scriptDb.entitlement)} agents={agents} activities={scriptDb.activities ?? []} />}
      onSave={onSave} seedPackageId={seedPackageId} again={again} leaveRef={leaveRef} />
  );
};

