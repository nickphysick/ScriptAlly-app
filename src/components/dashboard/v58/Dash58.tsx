/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD v58 — one screen (ref design-refs/dashboard/dashboard-v58.html).
 *
 * The header is the book being queried. Down the left, the active-queries chart over the Closed and
 * Agents on file hoop cards (v60). Down the right (v71), the task card, which cycles through the
 * plan's items, over the founding writer card. The activity feed is a drawer behind a folder tab.
 *
 * ⚠️ NOTHING HERE WRITES A STATUS. Every action opens the flow that does: the query drawer
 * (`openQueryDrawer`), the agent card, or a route.
 */
import { contactPrefsOf } from "../../../lib/contactPrefs";
import { openQueryPanel, openResponse, responseHosted } from "../../../lib/queryPanelStore";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { ActivityType } from "../../../types";
import type { Activity, Agent, Manuscript, ManuscriptStatus, ManuscriptVersion, Query, SmartImportUsage, Task, TaskFlag, User, UserTask } from "../../../types";
import { scopeActivities, scopeQueries, scopeTasks } from "../../../lib/manuscriptScope";
import { localYMD } from "../../../lib/shellSidebar";
import { liveCount, undatedLiveCount } from "../../../lib/dashBreakdown";
import { closedTile } from "../../../lib/dashClosed";
import { assembleBoardColumns } from "../../../lib/todoColumns";
import { todoRows } from "../../../lib/dashTodo";
import { dashList, needsYouIds, type ListAction, type ListPlan } from "../../../lib/dashList";
import { buildQcRows } from "../../../lib/qcSummary";
import type { TaskCtx } from "../../../lib/dashTaskCard";
import { setUpRows } from "../../../lib/setUp";
import { agentInitials, agentPrimary } from "../../../lib/agentDisplay";
import { openQueryDrawer } from "../../../lib/queryActions/drawerStore";
import { openAgentCard } from "../../../lib/agentCardStore";
import { contactListForStatus } from "../../../lib/contactList";
import { dashAid, useDashHold, type DashAid } from "../../../lib/dashReviewAid";
import { readShape, writeShape } from "../../../lib/dashShape";
import { MONTHS_SHORT } from "../../../lib/dates";
import { readImportNotice, clearImportNotice, onImportNoticeChange, noticeHeadline, noticeWhy, noticeToggle, NOTICE_DISMISS, type ImportNotice } from "../../../lib/importNotice";
import { DashPopupProvider } from "../DashPopup";
import { F1Feed } from "../f1/F1Feed";
import { useMinuteClock } from "../../../lib/useMinuteClock";
import { agentCoverage, isPreQuery } from "../../../lib/dashFirstUse";
import { AgentsHoop } from "../v60/Dash60Left";
import { openNewAgentCard } from "../../../lib/agentCardStore";
import { foundingFoldWrite, winCopy, REMINDER_NOT_NOW, REMINDER_YES, shouldAskReminder, answerFor, answerWrite, dashState, seg, dashPrefsOf, gsHideWrite, gsDoneWrite, lastStepTicked, legacyStartOf, pathAfter, type AnswerChoice, type AnswerWrite, type DashState, type GsLink, type StartPath } from "../../../lib/dashFirstVisit";
import type { UserPaths } from "../../../lib/userPaths";
import { StartCard } from "../fd1/StartCard";
import type { SetUpCardKey } from "../../../lib/setUp";
import { noteFirstWin } from "../../../lib/firstWin";
import { EmptyFeed } from "../fv2/EmptyFeed";
import { ChartQuiet, WithYouQuiet } from "../fd1/Quiet";
import { ResumeCard } from "../fv2/ResumeCard";
import { LoadFailed } from "../../notes/LoadFailed";
import type { PageLoadFailure } from "../../notes/useLoadFailure";
import { ReminderDone } from "../fv2/ReminderAsk";
import { logEvent } from "../../../lib/events";
import type { DraftMeta } from "../../../lib/importDraft";
/* ⚠️ LOADED WHEN FIRST NEEDED: `lib/importDraft` brings Firebase, and this page is also the onboarding ghost, mounted by
   suites and the import loader with no Firebase to load */
const draftStore = () => import("../../../lib/importDraft");
import { FirstWinStamp } from "../fv1/FirstWinStamp";
import { Dash2Band } from "../v2/Dash2Band";
import { UNDATED_FROM, wholeWeeksQuerying } from "../../../lib/dash2";
import { queriesForIds } from "../../../lib/queriesFilterParam";
import { howItsGoing, stageMarks, withoutContradictions } from "../../../lib/dash3";
import { ComingUp } from "../cu1/ComingUp";
import { CU_BIRDS_SEARCH, cuWhen, expectedBack } from "../../../lib/comingUp";
import { withYouIds, withYouItems } from "../../../lib/withYou";
import { quietWeeksOf } from "../../../lib/queryState";
import { Dash3Reminder } from "../v3/Dash3Reminder";
import { Dash2Next } from "../v2/Dash2Next";
import { Dash2Active } from "../v2/Dash2Active";
import { Dash2Founding } from "../v2/Dash2Founding";
import { Dash2Hawk } from "../v2/Dash2Hawk";
import "../oneScreen.css";
import "./dash58.css";
import "../v59/dash59.css";
/* ⚠️ LAST: the bundle orders sheets by first import, and v60's rules win ties against v58's and v59's */
import "../v60/dash60.css";
/* ⚠️ AND v71 LAST OF ALL: its rules win ties against v58–v60's */
import "../v71/dash71.css";
/* ⚠️ AND v77 AFTER IT */
import "../v77/dash77.css";
import "../v105/dash105.css";
/* ⚠️ AND THE FIRST VISIT LAST OF ALL (Dashboard first visit v1): its pre-query layout wins ties */
import "../fv1/fv1.css";
/* ⚠️ AND DASHBOARD FEED v1 AFTER EVERYTHING: the three-column layout (`data-mode="f1"`) wins every tie */
import "../f1/df1.css";
/* ⚠️ AND FIRST VISIT v2 AFTER FEED v1: every first-visit state in the three columns */
import "../fv2/fv2.css";
import "../v2/dash2.css";
import "../v2/dash2Feed.css";
/* ⚠️ AND DASHBOARD v3 LAST OF ALL: its rules win every tie */
import "../v3/dash3.css";
/* ⚠️ AND DASHBOARD FIRST DAYS v1 LAST OF ALL: the start card and the cards in words before the first query */
import "../fd1/fd1.css";

export interface Dash58Props {
  loading: boolean;
  /** overnight fixes v1, Part 2 — a read that failed (the host's `useLoadFailure`); absent in labs and the example */
  loadFailure?: PageLoadFailure | null;
  queries: Query[];
  agents: Agent[];
  manuscripts: Manuscript[];
  versions?: ManuscriptVersion[];
  tasks: Task[];
  userTasks: UserTask[];
  activities: Activity[];
  taskFlags: TaskFlag[];
  currentUser: User | null;
  activeManuscript: Manuscript | null;
  onNavigate: (tab: string, sub?: string) => void;
  now?: Date;
  /** v60: the "Import your journey" tile reads the entitlement from it */
  smartImportUsage?: SmartImportUsage | null;
  /** v105: records the founding rank last celebrated (users.foundingSeenTier). Absent (the onboarding ghost) → no celebration, no write. */
  onFoundingSeen?: (tier: number) => void | Promise<void>;
  /** First visit v1: writes the page's own prefs (`todoPrefs.dash`, one dotted leaf each). Absent (the onboarding ghost) → nothing is stored. */
  onPrefs?: (paths: UserPaths) => void | Promise<void>;
  /** Dashboard feed v1: writes the querying goal from the goal sheet (the goals card's own write). Absent → read only. */
  onGoal?: (patch: Partial<User>) => void | Promise<void>;
  /** First visit v2 (Part B): the set-up answer changed on the dashboard — write the SAME fields sign-up wrote
   *  (`User.queryingStage`, `Manuscript.status`). Absent (the onboarding ghost) → shown, never stored. */
  onAnswer?: (msId: string, w: AnswerWrite) => void | Promise<void>;
  /** First visit v2 (Part E): this mount is the example dashboard — sample data, no side effects of any kind */
  example?: boolean;
}

/** Dashboard first visit v2 (Part A): the task card's last "Then:" while the Getting started sheet is open. */
export const THEN_FINISH_GS = "finish getting started";
/** Dashboard first days v1, Phase 2: the founding strip's line until the second Getting started step is done. */
export const foundingWelcome = (first: string): string => `You're one of the first writers here${first ? `, ${first}` : ""}. Thanks for coming early.`;

/** Dashboard feed v1, Part C: the founding card's footer line on this page. */
export const FOUNDING_RANKS_F1 = "Top contributors win a weekly prize.";

const NO_AID: DashAid = { drop: [], noClosed: false, noAgents: false };
const NO_AGENTS: Agent[] = [];
/** Before the first query the page draws no task card, so its plan is empty. */
const EMPTY_PLAN: ListPlan = { groups: [], items: [], thenLabel: "Then", all: { label: "All", tab: "todo" } };

/** The hawk's shadow, cast across the sheet (v59). The same versioned file the other pages place. */
export const DASH_SHADOW = { src: "/images/hawk-shadow.png", version: 1 };

/** The first paint's whole length: the end dot finishes at 900 + 300 = 1200ms; a little after. */
export const PAINT_MS = 1400;


/** "14 Mar 2026" from an ISO date, read as written (no timezone arithmetic). */
const noticeDate = (iso: string | null): string => {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  return m ? `${Number(m[3])} ${MONTHS_SHORT[Number(m[2]) - 1] ?? ""} ${m[1]}` : "Undated";
};

/**
 * THE SKIPPED-ROWS LINE (onboarding v5 part 2; ref design-refs/import-flow-v1).
 *
 * An import that skipped rows says so here, once, with the rows behind it, until it is dismissed.
 * It appears only after such an import: no notice, no row, and no space kept for one.
 *
 * ⚠️ IT TAKES ITS HEIGHT FROM THE CHART, WHICH ALREADY GIVES WAY. It is one more fixed-height row
 * above the header in the page's column, so with the list closed the page is still one screen.
 * Opening the list is the one thing that may make the page scroll: the page grows by the list's
 * own measured height, and nothing else on it changes size.
 */
const ImportNoticeRow: React.FC<{ notice: ImportNotice; onDismiss: () => void; onListHeight: (h: number) => void }> = ({ notice, onDismiss, onListHeight }) => {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    /* its own box and the gap above it: everything opening it adds to the row */
    const el = open ? listRef.current : null;
    onListHeight(el ? el.offsetHeight + (parseFloat(getComputedStyle(el).marginTop) || 0) : 0);
    return () => onListHeight(0);
  }, [open, onListHeight, notice]);
  const why = noticeWhy(notice);
  return (
    <div className="d58-notice" role="status" data-d58="notice">
      <div className="d58-noticeline">
        <p className="d58-noticetext"><b>{noticeHeadline(notice.count)}</b>{why ? ` ${why}` : ""}</p>
        <span className="d58-noticeacts">
          {notice.rows.length > 0 && (
            <button type="button" className="d58-noticebtn" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-d58="notice-toggle">
              {noticeToggle(notice.count, open)}
            </button>
          )}
          <button type="button" className="d58-noticebtn" onClick={onDismiss} data-d58="notice-dismiss">{NOTICE_DISMISS}</button>
        </span>
      </div>
      {open && (
        <ul className="d58-noticelist" ref={listRef} data-d58="notice-list">
          {notice.rows.map((r, i) => (
            <li key={i} data-d58="notice-row">
              <span>{[r.who, r.status, noticeDate(r.sentDate)].filter(Boolean).join(" · ")}</span>
              <small>{r.reason}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** The feed column while the page loads (v1.1): plain shimmer blocks, a day heading then two entries,
 *  repeated. No text, so it cannot say anything about data that has not arrived. */
const FeedSkeleton: React.FC = () => (
  <div className="d2-fsk" data-d2="feed-skeleton" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
);

export const Dash58: React.FC<Dash58Props> = ({
  loading: dataLoading, queries, agents: agentsIn, manuscripts, tasks, userTasks, activities, taskFlags, currentUser,
  activeManuscript, onNavigate, now: nowProp, versions = [], smartImportUsage = null,
  onFoundingSeen, onPrefs, onGoal, onAnswer, example = false, loadFailure,
}) => {
  /* Feed live v1: a clock that moves — re-read when the activities change, each minute, and on return to the tab — but
     changes at most once a minute, so every derivation below rebuilds once a minute, never on every render. A `now`
     prop (tests, the example) still wins. */
  const ticking = useMinuteClock(activities);
  const now = nowProp ?? ticking;
  /* a DEV-ONLY review aid (feed live v1): `window.__SA_RENDERS.dash58` counts this page's renders. The MODE test is at
     the call site, so a production build folds it away. */
  if (import.meta.env.MODE !== "production" && typeof window !== "undefined") {
    const w = window as unknown as { __SA_RENDERS?: Record<string, number> };
    w.__SA_RENDERS = { ...w.__SA_RENDERS, dash58: (w.__SA_RENDERS?.dash58 ?? 0) + 1 };
  }
  const navigate = useNavigate();
  /* ⚠️ BOTH AID READS CARRY THE MODE GATE AT THE CALL SITE. `MODE` is replaced statically, so in a
     production build each branch is dead and the aid's module is unreachable — a guard inside the
     module would fold to inert and still ship. The condition is a build constant, so the hook is
     called on every render or on none. */
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const held = import.meta.env.MODE !== "production" ? useDashHold() : false;
  const loading = dataLoading || held;
  /* overnight fixes v1, Part 2 — a failed read: the grid gives way to the error (never the set-up card or the empty
     feed, both of which offer an import), and the band's figures show nothing rather than 0 */
  const loadFail = loadFailure ?? null;
  const aid = import.meta.env.MODE !== "production" ? dashAid() : NO_AID;
  /* v60: the dev aid's "no agents" hands the page none (the day-one state); production never reads it */
  const agents = aid.noAgents ? NO_AGENTS : agentsIn;

  const scopeId = activeManuscript?.id ?? null;
  const msIds = useMemo(() => new Set(manuscripts.map((m) => m.id)), [manuscripts]);
  const scopedQueries = useMemo(() => scopeQueries(queries, scopeId), [queries, scopeId]);
  const scopedActivities = useMemo(() => scopeActivities(activities, scopeId), [activities, scopeId]);
  const scopedTasks = useMemo(() => scopeTasks(tasks, queries, msIds, scopeId), [tasks, queries, msIds, scopeId]);
  /* ⚠️ THE ONE PRE-QUERY PREDICATE (v60): the chart's empty state AND both columns' first-use swap
     read this one value, so they cannot disagree. Data, never a flag. */
  const empty = isPreQuery(scopedQueries);

  /* ── the left column ── */
  const activeCount = loading ? null : liveCount(scopedQueries);
  const closed = useMemo(() => {
    if (loading) return null;
    return closedTile(aid.noClosed ? [] : scopedQueries, scopedActivities);
  }, [loading, scopedQueries, scopedActivities, aid.noClosed]);

  /* ── first visit v1: the set-up answer, the tip, and Getting started ──
     ⚠️ EVERY PREFERENCE IS A PREFERENCE, NEVER A SOURCE: the answer chooses a path and an order, the tip
     index chooses which tip opens, and Hide hides a page. None of them is read by anything that counts. */
  const prefs = useMemo(() => dashPrefsOf(currentUser), [currentUser]);
  /* first visit v2 (Part B): the answer is the SIGN-UP answer. A change on the dashboard is held locally as well, so a
     click shows at once (and the ghost, which has no writer, still answers); the held status is what the label reads
     until the manuscript document comes back with it. */
  const [answerHeld, setAnswerHeld] = useState<Record<string, { path: StartPath; status: ManuscriptStatus | null }>>({});
  const heldNow = scopeId ? answerHeld[scopeId] : undefined;
  const msStatus = heldNow?.status ?? activeManuscript?.status ?? null;
  const path: StartPath | null = heldNow?.path ?? answerFor({ stage: currentUser?.queryingStage, status: activeManuscript?.status, legacy: legacyStartOf(prefs, scopeId) });
  const choose = (c: AnswerChoice) => {
    if (!scopeId) return;
    const w = answerWrite(c, currentUser?.queryingStage, msStatus);
    setAnswerHeld((o) => ({ ...o, [scopeId]: { path: pathAfter(c, msStatus), status: w.status ?? (msStatus as ManuscriptStatus | null) } }));
    void onAnswer?.(scopeId, w);
    /* Part I: the answer changed on the dashboard */
    const to = pathAfter(c, msStatus);
    if (!example && to !== (path ?? "ready")) logEvent(currentUser?.id, "path_changed", to, { from: path ?? "ready", to });
  };
  const logQuery = () => openQueryDrawer({ mode: "log", ...(scopeId ? { manuscriptId: scopeId } : {}) });
  const addAgent = () => openNewAgentCard({ from: "button", host: "panel" });
  const goGs = (go: GsLink) => {
    if (go === "manuscript") onNavigate("manuscripts", "Add a manuscript");
    else if (go === "agent") addAgent();
    else if (go === "import") onNavigate("import");
    else if (go === "log") logQuery();
    /* the letter and synopsis are written where the packages are (Submission packages); Dashboard first days v1: the
       letter-only step opens Query letters, the page its row's chip names — the same place the To-do desk opens */
    else if (go === "materials") onNavigate("manuscripts", "Submission packages");
    else if (go === "letter") onNavigate("manuscripts", "Query letters");
    else if (go === "discover") onNavigate("agents", "Discover");
    /* first visit v2 (Part C): "It's ready →" is the ready answer — READY_TO_QUERY, and not querying yet */
    else if (go === "ready") choose("ready");
    else onNavigate("manuscripts", "Comparable titles");
  };
  /* Dashboard first days v1: ONE derivation (lib/setUp), the same one the To-do list's Setting up pile reads */
  const gsRows = useMemo(
    () => setUpRows({ path, manuscripts, agentCount: agents.length, scopedQueryCount: scopedQueries.length, versions, activeManuscript }),
    [manuscripts, agents.length, scopedQueries.length, versions, activeManuscript, path],
  );
  const gsHidden = !!scopeId && !!prefs.gsHidden[seg(scopeId)];
  /* first visit v2 (Part A): Getting started is the sheet under the manuscript card — always before the first query,
     and afterwards while any row is undone and the writer has not hidden it. Otherwise the goal sheet has the slot. */
  /* first visit v2 (Part H): every row done → the finish line, until it is closed; closed or hidden → the goal sheet */
  /* Dashboard first days v1 · Phase 3: the finish line and its slot are retired — once querying, set-up is With you's
     (until the fifth step strikes "All set up", or the writer hides it) */
  /* Part I: a Getting started row ticking while this page is mounted. The rows already done when it first loads are not
     ticks; nor is anything in the ghost or the example. */
  const gsSeen = useRef<Set<string> | null>(null);
  const gsDoneSent = useRef(false);
  useEffect(() => {
    if (loading || example || !currentUser || rootRef.current?.closest(".im-ghost")) return;
    const done = new Set(gsRows.filter((r) => r.done).map((r) => r.key));
    if (gsSeen.current) for (const k of done) if (!gsSeen.current.has(k)) logEvent(currentUser.id, "getting_started_step", path ?? "ready", { step: k });
    /* consistency wrap-up v1: the tick that finishes the list is set-up done — logged once per account (todoPrefs.dash.gsDone) */
    if (onPrefs && !prefs.gsDone && !gsDoneSent.current && lastStepTicked(gsSeen.current, gsRows)) {
      gsDoneSent.current = true;
      void onPrefs(gsDoneWrite());
      logEvent(currentUser.id, "getting_started_done", path ?? "ready");
      /* Dashboard first days v1: the stamp strikes once, "All set up" and the day (account-wide, like gsDone) */
      noteFirstWin({ kind: "setup", uid: currentUser.id, msId: null, ...winCopy.setup(localYMD(Date.now())) });
    }
    gsSeen.current = done;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, gsRows]);
  /* "Hide" only once the first query exists: before it, Getting started is the page's whole job */
  const gsHide = !empty && scopeId && onPrefs && !example ? () => {
    void onPrefs(gsHideWrite(scopeId));
    logEvent(currentUser?.id, "getting_started_hidden", path ?? "ready");
  } : undefined;

  /* ── the list: the board's own cards, then the contact list's, then the clock's ── */
  const plan = useMemo(() => {
    /* first run: no query on this book yet, so there is no task card at all (first visit v2, Part A) */
    if (empty && aid.drop.length === 0) return EMPTY_PLAN;
    const cols = assembleBoardColumns({
      tasks: scopedTasks, userTasks, queries, agents, manuscripts, taskFlags, activities: scopedActivities,
      now: now.getTime(), today: localYMD(now.getTime()), mutedTaskRules: currentUser?.mutedTaskRules, hkSettled: contactPrefsOf(currentUser, new Date()).settled,
    }).cols;
    const cards = [...cols.todo, ...cols.today];
    const rows = todoRows({ cards, data: { queries, agents, manuscripts, userTasks, activities: scopedActivities } });
    return dashList({
      rows, cards, queries, scopedQueries, agents, activities: scopedActivities, allActivities: activities,
      userTasks, manuscript: activeManuscript, user: currentUser, now, drop: aid.drop,
      /* first visit v1 (Part C): Getting started stays a page — after the real tasks, before housekeeping — until
         every row is done or the writer hides it */
      /* first visit v2 (Part A): Getting started is a sheet under the manuscript card now, never a page of this card */
      start: null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedTasks, userTasks, queries, scopedQueries, agents, manuscripts, taskFlags, scopedActivities, activities, activeManuscript, currentUser, now, aid.drop.join(","), empty, versions, scopeId]);

  /* Dashboard v3, Phase 2: an agent who has asked for materials is never also a nudge or a close in Next up */
  const nextPlan = useMemo(() => withoutContradictions(plan, queries), [plan, queries]);

  /* v2.1: the feed opens a big event only while its query is in Next up's "Agents are waiting" group */
  const needsYou = useMemo(() => needsYouIds(plan), [plan]);

  /* v71: the task card reads the Query Centre's own rows for the dates it draws */
  const taskCtx = useMemo<TaskCtx>(
    () => ({ queries, agents, qcRows: buildQcRows(scopedQueries, agents, scopedActivities, now.getTime()), nowMs: now.getTime() }),
    [queries, agents, scopedQueries, scopedActivities, now],
  );

  /* Dashboard "Coming up" v1: a slice of Birds-eye over the same rows. Gone quiet is the writer's setting (Settings ›
     "A query goes quiet after"), in days, as Birds-eye reads it (the bars use it).
     Dashboard "With you" + "Expected back" v1 — one job per card: With you is the writer's move (Next up's tasks, its
     "Coming up" fallback dropped); Expected back is the agent's (reply-by dates today to 42 days ahead), and never a
     query With you holds. */
  const quietDays = quietWeeksOf(currentUser) * 7;
  const withYou = useMemo(() => withYouItems(nextPlan), [nextPlan]);
  const back = useMemo(() => expectedBack(taskCtx.qcRows, now.getTime(), withYouIds(withYou), agents), [taskCtx, now, withYou, agents]);

  const run = (a: ListAction) => {
    /* Record a response v1 — a response is the query's card and its composer, over the dashboard */
    if (a.kind === "drawer" && a.request.mode === "resp" && a.request.queryId && responseHosted()) { openResponse({ queryId: a.request.queryId, from: "dashboard" }); return; }
    if (a.kind === "drawer") openQueryDrawer({ ...a.request });
    else if (a.kind === "agent") openAgentCard(a.agentId, { tab: a.tab, focus: a.focus, from: "hk", sequence: a.sequence });
    else onNavigate(a.tab, a.sub);
  };
  /* ⚠️ "VIEW TASK →" NEVER COMPLETES A TASK (v59). It opens the place where the task is done
     properly: a query's task opens that query in the query panel (as the chart does), where the
     task's step is offered with its fields; housekeeping opens the agent card's editor; a ready agent
     opens the log flow prefilled; a first-run step opens its own flow or page. */
  const viewTask = (a: ListAction) => {
    const qid = a.kind === "drawer" && a.request.mode !== "log" ? a.request.queryId : undefined;
    if (qid) openQueryPanel(qid, "dashboard");
    else run(a);
  };
  /* Next up v1, Phase 3 — a lead button opens the slide-out AT the task's step, filled in and waiting: the query's panel,
     with the task's own journey stepped into it (as the Query Centre's tray buttons do). The writer confirms there.
     A response is the card's composer (`run`); a task about no query opens what it opens today. */
  const stepTask = (a: ListAction) => {
    const qid = a.kind === "drawer" && a.request.mode !== "log" && a.request.mode !== "resp" ? a.request.queryId : undefined;
    if (!qid || a.kind !== "drawer") { run(a); return; }
    const q = queries.find((x) => x.id === qid);
    const ag = q ? agents.find((x) => x.id === q.agentId) : undefined;
    const name = (ag?.name || ag?.agency || "The agent").trim();
    openQueryPanel(qid, "dashboard", { ...a.request, panel: { name, agency: (ag?.name ? ag?.agency ?? "" : "").trim(), first: (ag?.name || "").trim().split(/\s+/)[0] ?? "" } });
  };

  /* ── the founding writer card (v105): a press ID — the writer's name and founding number, feedback composed in the
     card, the rank read live from their own `foundingStats` doc. The sidebar's Give feedback (FeedbackDock) is unchanged. */
  /* the example (first visit v2, Part E) reads no founding stats: its writer is a sample */
  const fwUid = example ? null : currentUser?.id ?? null;

  /* ── the page's own scrollport: the height the one screen fills ──
     ⚠️ MEASURED, NEVER `100vh`: the page starts under the top bar. `--d58-chrome` is the rest of
     the window, so the floor below which the page scrolls is a 650px window's scrollport. */
  const rootRef = useRef<HTMLDivElement>(null);
  /* v59: the page SHEET (`.ws-window`) — the folder tab and the hawk's shadow are placed in it, not in
     the page, so neither moves with the page's content. `r` is the page's side gutter (the header
     buttons' right edge, measured). */
  const [sheet, setSheet] = useState<{ el: HTMLElement; r: number } | null>(null);
  const onDash = useLocation().pathname === "/dashboard";
  useLayoutEffect(() => {
    const root = rootRef.current;
    const port = root?.closest(".ws-wbody") as HTMLElement | null;
    if (!root || !port) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const cs = getComputedStyle(port);
      const h = port.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (h <= 0) return; // not laid out (another page is on screen): keep the last honest reading
      const set = (k: string, v: number) => { const s = `${Math.round(v)}px`; if (root.style.getPropertyValue(k) !== s) root.style.setProperty(k, s); };
      set("--d58-port-h", h);
      set("--d58-chrome", window.innerHeight - h);
      /* the tab sits a stated distance inside the page SHEET's corner; the page's own box is inset
         from it by the scroller's gutter, so that inset is measured rather than assumed */
      const winEl = root.closest(".ws-window") as HTMLElement | null;
      const win = winEl?.getBoundingClientRect();
      const box = root.getBoundingClientRect();
      if (win && box.width > 0) set("--d58-inset-r", Math.max(0, win.right - box.right));
      /* v59: the folder tab sits on the SHEET's bottom edge, so the page's foot is measured from the
         sheet: what lies between the page's content box and the sheet's bottom is subtracted from the
         room the tab needs (34 + 22). */
      if (win) {
        const pr = port.getBoundingClientRect();
        set("--d58-inset-b", Math.max(0, win.bottom - pr.bottom) + (parseFloat(cs.paddingBottom) || 0));
        /* the buttons' right edge; before the first query there are none (first visit v1), so the header's
           own content edge — where they would end — stands in for it */
        /* Dashboard feed v1: the pinned feed column — its top is where it rests (the first left card's top, measured
           at the page's own scroll offset, so it reads the same scrolled or not), and its foot is 14px above the
           sheet's bottom. ⚠️ MEASURED, NEVER `100vh`. */
        const cols = root.querySelector<HTMLElement>('[data-d2="grid"]');
        if (cols) {
          const stick = cols.getBoundingClientRect().top - pr.top + port.scrollTop - (parseFloat(cs.paddingTop) || 0);
          set("--df1-stick", Math.max(0, stick));
          set("--df1-feed-h", Math.max(320, win.bottom - 14 - (pr.top + (parseFloat(cs.paddingTop) || 0) + Math.max(0, stick))));
        }
        const btnEl = root.querySelector<HTMLElement>('[data-d58="buttons"]');
        const head = root.querySelector<HTMLElement>('[data-d58="header"]') ?? cols;
        const btns = btnEl?.getBoundingClientRect();
        const edge = btns && btns.width > 0 ? btns.right
          : head ? head.getBoundingClientRect().right - (parseFloat(getComputedStyle(head).paddingRight) || 0) : 0;
        if (edge > 0) setSheet((o) => {
          const r = Math.round(win.right - edge);
          return o && o.el === winEl && o.r === r ? o : { el: winEl!, r };
        });
      }
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(measure); };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(port);
    ro?.observe(root);
    window.addEventListener("resize", schedule);
    return () => { ro?.disconnect(); window.removeEventListener("resize", schedule); if (frame) window.cancelAnimationFrame(frame); };
  }, []);

  const hoopNeedRef = useRef(0);
  /* ── v60: the left column's floor in the querying state — what the two hoop cards need ──
     ⚠️ RESTORED IN DASHBOARD v71 PART E: retiring it with v60's grid was wrong — v71's `1.72fr 1fr` cut the
     Closed legend at 1440×900 and the Agents legend at 1100×800 (DB71 G1). It now feeds v71's grid.
     Each card's width, less its legend's box, plus the legend's NATURAL width (a Range over each row,
     which is the text's own width whatever the column does — so this cannot feed back on itself). */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const measure = () => {
      /* while loading, the floor is the one the last loaded page measured: the hoops' figures (and
         "+n this week") are not known yet, and a narrower column would jump when they land */
      if (loading) {
        const v = shape.hoopNeed > 0 ? `${shape.hoopNeed}px` : "";
        if (root.style.getPropertyValue("--d60-hoop-need") !== v) { if (v) root.style.setProperty("--d60-hoop-need", v); else root.style.removeProperty("--d60-hoop-need"); }
        return;
      }
      let need = 0;
      const width = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
      for (const card of root.querySelectorAll<HTMLElement>(".d60-hoopcard")) {
        const hl = card.querySelector<HTMLElement>(".d60-hl");
        const row = card.querySelector<HTMLElement>(".os-bandrow");
        if (!hl || card.offsetWidth <= 0) continue;
        /* ⚠️ READ UNWRAPPED: a cramped card wraps its labels (the container query), and a wrapped width
           read back as the need would hold the column at the cramped size for ever. `nowrap` for the
           instant of the read, in a layout effect, so nothing is painted that way. */
        const lis = [...hl.querySelectorAll<HTMLElement>("li, .d60-ready")];
        for (const li of lis) li.style.whiteSpace = "nowrap";
        let natural = 0;
        for (const li of hl.querySelectorAll("li")) natural = Math.max(natural, width(li));
        /* ⚠️ FROM FIXED PARTS, never "card − legend box + natural": the legend is shrink-to-fit, so with
           room to spare its box IS its natural width and that sum is just the card's own width — a
           floor that ratchets wider on every load. The card's chrome, the body's padding, the hoop
           and the gap do not depend on the column. */
        const hb = card.querySelector<HTMLElement>(".d60-hb");
        const hoop = card.querySelector<HTMLElement>(".d60-hoop");
        if (hb && hoop) {
          const cs = getComputedStyle(hb);
          const chrome = card.offsetWidth - hb.clientWidth;
          need = Math.max(need, chrome + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + hoop.offsetWidth + (parseFloat(cs.columnGap) || 0) + natural);
        }
        /* and the band: its title and its link side by side, with the row's gap */
        if (row) {
          const kids = [...row.children] as HTMLElement[];
          const sum = kids.reduce((t, k) => t + width(k), 0) + Math.max(0, kids.length - 1) * (parseFloat(getComputedStyle(row).columnGap) || 12);
          need = Math.max(need, card.offsetWidth - row.clientWidth + sum);
        }
        for (const li of lis) li.style.whiteSpace = "";
      }
      const n = need > 0 ? Math.ceil(need) : 0;
      /* remembered for the next loading page the moment it changes — the shape effect below runs before
         the webfonts land, and a floor written then is the narrower one */
      if (n > 0 && n !== hoopNeedRef.current && !example) writeShape({ ...readShape(), hoopNeed: n });
      hoopNeedRef.current = n;
      const v = need > 0 ? `${Math.ceil(need)}px` : "";
      if (root.style.getPropertyValue("--d60-hoop-need") !== v) {
        if (v) root.style.setProperty("--d60-hoop-need", v); else root.style.removeProperty("--d60-hoop-need");
      }
    };
    measure();
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  });

  /* ── what the loading page should be the shape of: this account's last loaded page ── */
  const [shape] = useState(() => readShape());
  const focusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (loading) return;
    const h = focusRef.current?.getBoundingClientRect().height ?? 0;
    /* the example's shape is not the writer's: it is never remembered as the loading page's */
    if (example) return;
    writeShape({ focusH: h > 0 ? Math.round(h) : shape.focusH, closed: closed && closed.total === 0 ? "none" : "some", today: false, pre: empty, agents: agents.length > 0, hoopNeed: hoopNeedRef.current || shape.hoopNeed });
  }, [loading, plan, closed, shape.focusH, empty, agents.length]);

  /* ── v60: first use, and the two hoops ──
     While loading, the page draws whichever state the shape memory last saw, so the swap never
     flashes; once loaded it is the one predicate's answer. */
  const pre = loading ? shape.pre : empty;
  /* Dashboard v3, Phase 5: where Getting started sits — read off `pre`, so it follows the loading page's shape memory too.
     All done is gone: v2's finish line is not drawn on this page. */
  const gsLeft = gsRows.filter((r) => !r.done).length;
  /* Dashboard first days v1: before the first query Getting started is the start card (never a sheet in a column) */
  const gsPlace: "start" | "with-you" | "none" = pre ? "start" : !gsHidden && gsLeft > 0 ? "with-you" : "none";
  /* the start card's "{name} is on your contact list.": the agent most recently added with no query for this book */
  const waiting = useMemo(() => {
    const queried = new Set(scopedQueries.map((q) => q.agentId));
    const a = agents.filter((x) => !queried.has(x.id)).sort((x, y) => (y.dateAdded ?? "").localeCompare(x.dateAdded ?? ""))[0];
    return a ? { name: agentPrimary(a), initials: agentInitials(a) } : null;
  }, [agents, scopedQueries]);
  const userFirst = (currentUser?.name ?? "").trim().split(/\s+/)[0] ?? "";
  /* first visit v2 (Part A): which first-visit state the page is in; while loading, the shape memory's */
  /* ── first visit v2 (Part F): a Smart Import review left halfway, for this book (or for a book set-up has not made yet) ── */
  const [draftMeta, setDraftMeta] = useState<DraftMeta | null>(null);
  const draftUid = example ? null : currentUser?.id ?? null;
  useEffect(() => {
    if (!draftUid) { setDraftMeta(null); return undefined; }
    let off: (() => void) | null = null;
    let live = true;
    void draftStore().then((m) => { if (live) off = m.subscribeDraftMeta(draftUid, setDraftMeta); });
    return () => { live = false; off?.(); };
  }, [draftUid]);
  const resumeDraft = draftMeta && (draftMeta.manuscriptId === null || draftMeta.manuscriptId === scopeId) ? draftMeta : null;
  const fvState: DashState = loading ? (shape.pre ? "pre" : "querying") : dashState(scopedQueries, !!resumeDraft);

  /* Dashboard first days v1: the first-visit tour, its "?" menu door and the example dashboard are retired — with one
     start card there is nothing left to point at. The stored tour flag stays readable (dashPrefsOf); nothing
     writes it any more. */
  /* the start card's pointed-at step rings the cards it fills (fd1.css, `data-fd1-lit`) */
  const [lit, setLit] = useState<readonly SetUpCardKey[] | null>(null);
  const cov = useMemo(
    () => agentCoverage({ agents, queries, manuscript: activeManuscript, now, todayIso: localYMD(now.getTime()) }),
    [agents, queries, activeManuscript, now],
  );
  const toContacts = () => onNavigate("agents");

  /* ── the skipped-rows line: read for this account, and read again whenever it changes ──
     This page stays mounted while the writer is on the Import page, so reading once showed the
     notice it found on arrival (or none) after an import made there, until a reload. */
  const uid = currentUser?.id ?? "";
  const [notice, setNotice] = useState<ImportNotice | null>(null);
  useEffect(() => {
    if (!uid) return;
    setNotice(readImportNotice(uid));
    return onImportNoticeChange(() => setNotice(readImportNotice(uid)));
  }, [uid]);
  const [noticeListH, setNoticeListH] = useState(0);
  const dismissNotice = () => { clearImportNotice(uid); setNotice(null); setNoticeListH(0); };

  /* ── the first paint (v59): once per mount, at the moment the data first finishes loading ──
     Never on a refresh, a re-render, a resize, a drawer closing or a manuscript switch: the latch
     is the first loading → loaded edge and nothing else. A LAYOUT effect, so the attribute is on the
     page in the same frame the loaded content first paints. It comes off when the sequence is over,
     because a transform held by `fill-mode` keeps a stacking context alive — and a column that is a
     stacking context would trap its cards beneath the hawk's shadow on hover. */
  const [paint, setPaint] = useState(false);
  const painted = useRef(false);
  useLayoutEffect(() => {
    if (loading || painted.current) return undefined;
    painted.current = true;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    setPaint(true);
    const t = window.setTimeout(() => setPaint(false), PAINT_MS);
    return () => window.clearTimeout(t);
  }, [loading]);

  /* Dashboard v3, Phase 1: the header's stage marks — current-stage counts for this manuscript */
  const marks = useMemo(() => stageMarks(scopedQueries), [scopedQueries]);
  /* Phase 4a: the chart's third view — sent, ever asked for more, ever an offer */
  const going = useMemo(() => (loading ? null : howItsGoing(scopedQueries, scopedActivities, agents, now.getTime())), [loading, scopedQueries, scopedActivities, agents, now]);
  const author = (currentUser?.name ?? "").trim();
  const title = (activeManuscript?.title ?? "").trim();
  /* the empty feed's two entries, derived: the book's own date (else its MANUSCRIPT_ADDED activity) and the account's */
  const feedDate = (iso: string | null | undefined): string | null => {
    const t = iso ? Date.parse(iso) : NaN;
    if (!Number.isFinite(t)) return null;
    const d = new Date(t);
    return localYMD(t) === localYMD(now.getTime()) ? "today" : `${d.getDate()} ${MONTHS_SHORT[d.getMonth()] ?? ""}`;
  };
  const feedMs = activeManuscript ? {
    title: title || "your manuscript",
    date: feedDate(activeManuscript.createdDate ?? scopedActivities.find((a) => a.activityType === ActivityType.MANUSCRIPT_ADDED)?.date),
  } : null;

  /* ── first visit v2 (Part G): the nudge-email ask — once per account, after its first query, under that query's row ── */
  const [reminderSaid, setReminderSaid] = useState<"yes" | "not_now" | null>(null);
  const firstQuery = useMemo(() => {
    const dated = queries.filter((q) => q.dateSent).sort((a, b) => Date.parse(a.dateSent!) - Date.parse(b.dateSent!));
    return dated[0] ?? queries[0] ?? null;
  }, [queries]);
  const askReminder = !loading && !example && !!currentUser && !!onPrefs && !!firstQuery && reminderSaid === null
    && shouldAskReminder({ queries: queries.length, answered: prefs.reminder, storedNudges: (currentUser?.notifyPrefs as { nudges?: unknown } | undefined)?.nudges });
  const reminderNode = askReminder && firstQuery ? (
    /* Dashboard v3, Phase 2: the ask as one line — same two answers, same writes */
    <Dash3Reminder
      onYes={() => { setReminderSaid("yes"); void onPrefs?.(REMINDER_YES); logEvent(currentUser?.id, "reminder_answered", path ?? "ready", { answer: "yes" }); }}
      onNotNow={() => { setReminderSaid("not_now"); void onPrefs?.(REMINDER_NOT_NOW); logEvent(currentUser?.id, "reminder_answered", path ?? "ready", { answer: "not_now" }); }}
    />
  ) : reminderSaid === "yes" ? <ReminderDone onSettings={() => navigate("/account")} /> : null;

  /* ── the querying page's cards (Dashboard feed v1). Each is the app's own component; the layout below places them. ── */
  /* ⚠️ DASHBOARD v3, Phase 2: the Closed queries card is off the Dashboard (ClosedHoop stays exported in v60/Dash60Left) */
  const agentsCard = (
    <AgentsHoop loading={loading} cov={cov} play={paint} onReady={toContacts}
      /* v118 Part B — a slice or row opens the Contact list filtered to that status */
      onOpen={(k) => navigate(contactListForStatus(k))}
      agents={agents} queries={queries} msId={scopeId}
      onDiscover={() => onNavigate("agents", "Discover")} onImport={() => onNavigate("import")} onAddAgent={addAgent} />
  );

  return (
    <div ref={rootRef} className="os-root d58 d2" data-mode="d2" data-scope={scopeId ?? ""} data-fv2={fvState} data-paint={paint ? "1" : undefined}
      data-fd1={pre && !loadFail ? "pre" : undefined} data-fd1-lit={lit?.join(" ") || undefined} style={noticeListH > 0 ? ({ ["--d58-notice-list-h" as string]: `${noticeListH}px` } as React.CSSProperties) : undefined}>
      <DashPopupProvider rootRef={rootRef}>
        <div className="d58-page" data-d58="page" data-loading={loading ? "1" : "0"}>
          {notice && <ImportNoticeRow notice={notice} onDismiss={dismissNotice} onListHeight={setNoticeListH} />}
          {/* ⚠️ DASHBOARD v2 (3 Nov) as v2.2 lays it out (6 Nov; ref design-refs/dashboard-v2-2): the navy title band, the
              founding writer band, then three columns of framed cards — left: With you (Next up until 29 Nov), then Agents on file · middle: the
              queries chart, then Closed queries · right: the feed, as tall as the grid row (so its scroll area ends level
              with the taller of the other two columns). Before the first query the middle holds the set-up card and the
              right the empty feed. */}
          {/* Dashboard v3, Phase 1: the stage marks in the band; Log a query is the top bar's alone */}
          <Dash2Band loading={loading} title={title} author={author}
            weeks={loading || loadFail ? null : wholeWeeksQuerying(scopedQueries, now)}
            marks={loading || loadFail ? [] : marks}
            onRecord={() => onNavigate("queries", "Record a response")} onAddAgent={() => onNavigate("agents", "Add an agent")}
            /* Dashboard first days v1 · Phase 2: no header buttons until the first query on this manuscript */
            buttons={!pre} />
          {/* ⚠️ DASHBOARD v2.2 (Part A; ref design-refs/dashboard-v2-2): the founding writer is a full-width band under the
              navy header, never a card inside a column. */}
          {/* Part D: the rank last celebrated is `users.foundingSeenTier` (v105's field); never written from the ghost or the example */}
          <Dash2Founding loading={loading} uid={fwUid} seenTier={currentUser?.foundingSeenTier}
            onSeen={example || !onFoundingSeen ? undefined : onFoundingSeen}
            /* Part E: the fold is `todoPrefs.dash.foundingFolded`, one dotted leaf; absent onPrefs → this view's only */
            folded={prefs.foundingFolded} onFold={onPrefs && !example ? (f) => onPrefs(foundingFoldWrite(f)) : undefined}
            onAllNotes={example ? undefined : () => navigate("/your-notes")}
            /* Dashboard first days v1 · Phase 2: the welcome line until the second Getting started step is done */
            welcome={!loading && gsRows.filter((r) => r.done).length < 2 ? foundingWelcome(userFirst) : null} />
          {loadFail ? <LoadFailed words={loadFail.words} onRetry={loadFail.retry} busy={loadFail.busy} probe="dashboard" /> : (
          <div className="d2-grid" data-d2="grid">
            {/* ⚠️ DASHBOARD v3 (ref design-refs/dashboard-v3.html), Phase 2: left — With you (Next up until 29 Nov), Agents on file,
                Getting started; middle — the chart, then Expected back (the Coming up card, renamed 29 Nov); right — the feed */}
            {/* Dashboard first days v1 · Phase 1: before the first query, ONE start card across the left two columns (the
                resume card takes its left part while an import draft waits); the feed beside both rows */}
            {pre && (
              <StartCard loading={loading} title={title} first={userFirst} path={path} rows={gsRows} onChoose={choose} onGo={goGs}
                waiting={loading ? null : waiting} onLight={setLit}
                resume={fvState === "resume" && resumeDraft ? (
                  <ResumeCard meta={resumeDraft} now={now}
                    onCarryOn={() => navigate("/import?resume=1")}
                    onStartAgain={() => { if (draftUid) void draftStore().then((m) => m.deleteDraft(draftUid)).finally(() => navigate("/import?start=smart")); }} />
                ) : null} />
            )}
            <div className="d2-col d2-left" data-d2="left" data-gs={gsPlace}>
              {/* Dashboard first days v1: Getting started by stage — before the first query the start card leads (above); once
                  querying, its steps are With you's until the fifth is done or the writer hides them */}
              {!pre && <Dash2Next loading={loading} plan={nextPlan} ctx={taskCtx} onView={viewTask} onStep={stepTask} onSeeAll={() => onNavigate(plan.all.tab, plan.all.sub)}
                nextBack={back.items[0] ? { name: back.items[0].r.name, when: cuWhen(back.items[0].d) } : null}
                /* Dashboard first days v1 · Phase 3: set-up lives in With you once querying (the Getting started sheet and the one-row fold are retired) */
                setUp={gsPlace === "with-you" ? { rows: gsRows, path, queries: scopedQueries.length, onGo: goGs, onHide: gsHide, onTodo: () => onNavigate("todo") } : null} />}
              {/* Dashboard first days v1 · Phase 2: With you is in its place before the first query, in words */}
              {pre && <WithYouQuiet loading={loading} />}
              {agentsCard}
            </div>
            <div className="d2-col d2-mid" data-d2="mid">
              {pre ? <ChartQuiet loading={loading} /> : (
                <Dash2Active loading={loading} queries={scopedQueries} activities={scopedActivities} agents={agents}
                  activeCount={activeCount} undatedCount={loading ? 0 : undatedLiveCount(scopedQueries)} now={now} going={going}
                  onAddDates={(ids) => navigate(queriesForIds(ids, UNDATED_FROM))} />
              )}
              {/* Dashboard "Coming up" v1 (ref design-refs/dashboard-coming-up-v6.html), in Expected back's slot: a row opens
                  its query's slide-out card; the band's link opens the Queries page on Birds-eye; before the first query, the
                  empty state. The bars grow out of the today line on every arrival on the Dashboard. */}
              <ComingUp loading={loading} items={pre ? [] : back.items} total={pre ? 0 : back.total} nowMs={now.getTime()} quietDays={quietDays} active={onDash && !loading}
                onOpen={(id) => openQueryPanel(id, "dashboard")} onBirds={() => navigate(`/queries${CU_BIRDS_SEARCH}`)} onLog={logQuery} pre={pre} />
            </div>
            <div className="d2-right" data-d2="right">
              <div className="d2-feed" data-d2="feed">
                {loading ? <FeedSkeleton /> : pre ? <EmptyFeed manuscript={feedMs} joined={feedDate(currentUser?.trialStartDate)} /> : (
                  <F1Feed loading={loading} activities={scopedActivities} queries={queries} agents={agents} manuscripts={manuscripts} userName={author} now={now}
                    needsYou={needsYou}
                    under={reminderNode && firstQuery ? { queryId: firstQuery.id, node: reminderNode } : null} />
                )}
              </div>
            </div>
            <FirstWinStamp uid={currentUser?.id ?? null} active={onDash && !loading && !example && !rootRef.current?.closest(".im-ghost")} shown={prefs.wins} onPrefs={onPrefs} />
          </div>
          )}
        </div>
      </DashPopupProvider>
      {/* ⚠️ DASHBOARD v2 (Part F): the hawk in the corner, ONLY WHILE THE DASHBOARD IS THE PAGE ON SCREEN — every page
          stays mounted. Portalled to <body>, so a transform on the stage page can never become his containing block.
          Never in the onboarding ghost or the example. The v59 shadow layer it replaces is retired. */}
      {/* Dashboard first days v1: one illustration per screen — no corner hawk while the start card (the Mentor) is drawn */}
      {onDash && !example && !pre && typeof document !== "undefined" && !rootRef.current?.closest(".im-ghost") && createPortal(<Dash2Hawk />, document.body)}
    </div>
  );
};
