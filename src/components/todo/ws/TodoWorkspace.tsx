/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do list v50 — THE TASK WORKSPACE (design-refs/todo-list-v50/todo-list-v50.html). Desktop only (768px up); the
 * phone keeps its own page (`TodoRoute` chooses).
 *
 * A slim navy header names the one task that matters most. Under it the workspace docks at the top of the page: a tray
 * of tasks on the left (To do · Snoozed · Done), and a desk on the right where the selected task is done — the Mentor's
 * line, the questions one at a time, a summary of what gets logged, and the real query or agent card beside it showing
 * the change as it is made.
 *
 * ⚠️ THE TRAY IS THE BOARD'S. The tasks come from `assembleBoardColumns` and `trayItem`, the same derivation the sidebar
 *    badge and every To-do surface reads; this page only expands a housekeeping sweep into one row per agent.
 * ⚠️ EVERY WRITE IS AN EXISTING ONE (see `wsFlows`): nothing here writes a status, a flag or a task any other way.
 */
import { openRequestFromFeed, openRequestOf } from "../../../lib/requestPictures";
import { sendRowLine } from "../../../lib/requestVoice";
import { threadAskOf } from "../../../lib/threadAsk";
import { WsOwnDesk } from "./WsOwnDesk";
import { deskNext, type DeskNextIn } from "../../../lib/todoDeskNext";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { WorkspacePageGrid } from "../../shell/WorkspacePageGrid";
import { useScriptAllyDb } from "../../../lib/db";
import type { BoardCard } from "../../../lib/todoBoard";
import {
  NO_WS_FILTERS, WS_GROUPINGS, WS_GROUPS, mentorLine, passes, milestoneFor, stageVars, wsSections, wsStage,
  type DoneRow, type WsFilters, type WsGroupId, type WsGrouping, type WsTask,
  nudgeOrCloseTitle,
} from "../../../lib/todoWs";
import { RULE_OFF_WORDS, RULE_TITLE, RULE_PLAIN, type SetAsideItem } from "../../../lib/taskSettings";
import { openQueryPanel } from "../../../lib/queryPanelStore";
import { openAgentCard } from "../../../lib/agentCardStore";
import { openQueryDrawer } from "../../../lib/queryActions/drawerStore";
import { openNewAgentCard } from "../../../lib/agentCardStore";
import { gsHideWrite, type GsKey } from "../../../lib/dashFirstVisit";
import { setUpPartsCtx, type SetUpGo } from "../../../lib/setUp";
import { SetUpPile, WsSetUpDesk } from "./WsSetUp";
import { heldSendDoor } from "../../../lib/queryActions/journeyCreated";
import { ESC_LEVEL, escapeDepth, useEscapeLayer } from "../../../lib/escapeStack";
import { SHORTCUTS, isEditableTarget, matchesShortcut, modalOpen } from "../../../lib/shortcuts";
import { TODO_OPEN_TASK_KEY } from "../../../lib/corkboard";
import { PILE_PARAM, QUICK_FILL_TASK, TODO_COMPOSE_KEY, TODO_OVERVIEW_PATH, TODO_PATH, TODO_QUICK_FILL_KEY, pileOf } from "../../../lib/todoLinks";
import { TODO_OPEN_COMPOSER } from "../../../lib/todoRoutes";
import { MON, addDays, dayDiff, dm, fmt } from "../../../lib/queryActions/dates";
import { nudgeDayWord } from "../../../lib/todoNudgeDesk";
import { dayWords as dayWordsOf } from "./WsDeskParts";
import { QueryStatus, type UserTask } from "../../../types";
import { type Answers, type Draft, type Flow, type FlowDone } from "./wsFlows";
import { useWsCore, useWsBatch } from "./useWsCore";
import { DatePick, DeskTiles, DIS, TICK, ZZ, dayFromYmd } from "./WsControls";
import { RowFace, SHUT_ON_ARRIVAL, listGlyph, savedGrouping, taskGlyph, useDeskCounts, useSetUpLeft } from "./wsShared";
import { NextFoot, PreviewAgentCard, PreviewQueryCard, ScaledCard, useQueryLog } from "./WsPreview";
import { stampedCardRows } from "../../queries/centre/qcCardView";
import { quietWeeksOf } from "../../../lib/queryState";
import { packagesUnlocked } from "../../../lib/entitlements";
import { DismissPop, SnoozePop, SwitchedOffPop, type DismissChoice } from "./WsPops";
import { WsOwnTask } from "./WsOwnTask";
import { AnchoredPanel } from "../AnchoredPanel";
import { STAMP, THOUGHT_BELOW, WsThought, thoughtFits, type ThoughtKind } from "./WsThought";
import { WsAddDrawer } from "./WsAddDrawer";
import { addFields, confirmTail, emptyDraft, type AddDraft, type AddForm } from "../../../lib/todoAddDrawer";
import TagsPane from "../TagsSheet";
import "./todoWs.css";
import "./todoWs54.css";
import { TasksPlainHeader } from "../TasksPlainHeader";
import "./todoWsOnly.css";
import "./todoOneScreen.css";
import { useTodoLoad, TrayOutline, TrayStill, TrayFailed, DeskOutline, LOAD_WORDS } from "./WsLoading";
import { loadHoldFor } from "../../../lib/todoLoad";
import { useLoadFailure } from "../../notes/useLoadFailure";
import { WsBatch54 } from "./WsBatch54";
import { openingView, type BatchView } from "../../../lib/todoBatch54";
import { devBatchCap } from "../../../lib/todoBatchReviewAid";
import "./todoWs55.css";
import "./todoWs57.css";
import "./todoWs58.css";
import { WsGroupIcon, WsTrayHead55, SVG_EXPAND } from "./WsTrayHead55";
import { shortDate } from "../../../lib/todoNudgeDesk";
import { deskMode, forgetTodoTask, needsYou, rememberTodoTask, rememberedTodoTask, selectedTask, todoTaskScope, tuckFigure } from "../../../lib/todoArrival";
import { cardJourneyHosted } from "../../../lib/queryPanelStore";
import { buildJourneyCtx, saveJourney } from "../../queries/centre/cardJourneySave";
import { SEND_SPEC, type SendState } from "../../queries/centre/cjSend";
import { OFFER_SPEC, type OfferState } from "../../queries/centre/cjOffer";
import type { CJSpec } from "../../queries/centre/QcCardJourney";
import { restoreSnapshot } from "../../../lib/queryActions/snapshot";
import { NOUN, deadlineOf, expectOf, offerHold, WsOfferDesk, WsSendDesk, offerDraft, offerLeft, offerReady, offerWords, sendSuccess, sendDraft, sendLeft, sendReady, type OfferUi, type SendUi } from "./WsJourneyDesks";
import { WsSigned } from "./WsSigned";
import { DeskExits, DeskHead, EXIT_ICON, type DeskExit } from "./WsDeskParts";
import { monthLong } from "../../../lib/queryActions/logStages";
import { WsCloseDesk, closeSuccess, closeLeft, closeReady, closeVerb, type CloseAnswers } from "./WsCloseDesk";
import { isLive } from "../../queryActions/journeys/common";
import { activeManuscriptOf } from "../../../lib/events";
import { STAGE_REPLAY_EVENT } from "../../shell/BarSwitcher";
import { arriveColumn, leaveColumn, type LeftColumn } from "./wsStartOpen";
import { arrivePaper, leavePaper, type LeftPaper } from "./wsWelcomeSwap";
import { needLine, startWords } from "../../../lib/todoStart3";
import { needYou } from "../../../lib/todoHeader54";
import { sendAskMs, startFigure } from "./wsStartDays";
import { holdPage, placePage, useStepInView } from "./wsGlide";
import { SaveNext, SendThem, WsAsksDesk } from "./WsHouseDesks";
import { asksDone, blankHouse, fillDone, houseAny, houseToAgent, type HouseAnswer } from "../../../lib/todoHouse";
import { commitCardSave } from "../../../lib/agentCardSave";
import { hrefFor } from "../../../lib/quickAdd";
import { bookOf } from "../../../lib/queryActions/sample";
import "./todoHouse.css";
import "./todoStart3.css";
import { WsRail } from "./WsRail";
import { WsSuccess, type SuccessWords } from "./WsSuccess";
import { STAGE_COLOURS, statusBand } from "../../../lib/stageColours";
import { WsNudgeDesk } from "./WsNudgeDesk";
import "./todoArrival.css";
import "./todoNudgeDesk.css";
import "./todoStart.css";
import "./todoJourneys.css";
import "./todoDesks.css";
/* To-do workspace v2 (design-refs/todo-workspace-v2): the desk beside the title, the foot buttons, the plain open row, the
   uncoloured icons. Loaded last. */
import "./todoWorkspace2.css";
import "./todoDenserList.css";
import "./todoHolding.css";
import { autoOpen, chipTarget, escCloses, holdChips, holdStep, listFold, snoozedLink, type DeskSel, type HoldChipId, type HoldEvent } from "../../../lib/todoHolding";
import { stageThread, stepsToGo, threadVars } from "../../../lib/todoDeskParts";

const MENTOR = "/images/todo/mentor.webp";
/** To-do nudge desk v1: the way back's overview mark (four squares) */
/** Tasks overview v1 · Part B: how long a chosen task may be missing (a save in flight) before the first task takes the desk */
const GONE_MS = 800;
/** To-do one screen v1: the workspace's foot sits this far above the window's */
const WINDOW_FOOT = 24;
/** Part D: the add card's height before it has been drawn once (its real height replaces it) */
const THOUGHT_GUESS_H = 110;
/** Part D: how long the Your tasks ring and the Corkboard tab mark last */
const PULSE_MS = 1400;
const HOUR = "/images/todo/hour.webp";
/** the row is brought into the tray's own view; never scrollIntoView, which would scroll the page too */
function revealRow(key: string): void {
  const r = document.querySelector<HTMLElement>(`.tws [data-tws-row="${CSS.escape(key)}"]`);
  const list = r?.closest<HTMLElement>(".tws-tl");
  if (!r || !list) return;
  /* read from the boxes, never offsetTop: a row's offset parent is its tray (To-do journeys v1, `.tjl-tray` is
     positioned), so offsetTop counted from the tray and rows below the first group were scrolled to the wrong place */
  const top = r.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop, bot = top + r.offsetHeight;
  if (top < list.scrollTop + 40) list.scrollTop = Math.max(0, top - 40);
  else if (bot > list.scrollTop + list.clientHeight) list.scrollTop = bot - list.clientHeight + 8;
}
/** To-do start v2 · Phase 1: the rail's unfold (the workspace's own grid-column transition, set to this in todoStart.css) */
const UNFOLD_MS = 340;
/* v55 (D6): the collapse and the grouping are saved to the writer's prefs (todoPrefs.trayCollapsed / trayGrouping, one
   leaf each, beside v54's batchView); v52's per-device `sa.todoTraySlim` is no longer read */
const DAY = 86400000;
const UNDO_MS = 7000;
/** To-do load v1: the header's breakdown while the tasks load — every count 0, so the ring draws its track alone */
const NO_BREAKDOWN = { wait: 0, nudge: 0, quiet: 0, house: 0, late: 0, need: 0 } as const;
/** v53 (D10): the snackbar after a log runs for 6s; the stamp holds the logged task on the desk for ~850ms first */
const SNACK_MS = 6000;
const STAMP_MS = 850;
const LEAVE_MS = 380;
const reducedMotion = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };


const dayWord = (ms: number, today: Date): string => {
  const d = new Date(ms); const n = dayDiff(new Date(d.getFullYear(), d.getMonth(), d.getDate()), today);
  return n === 0 ? "Today" : n === -1 ? "Yesterday" : `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
};

const dayIsoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** the check step's day words: Today, Yesterday, Tomorrow, else "31 Jan" */
const whenWord3 = (d: Date, today: Date): string => { const n = dayDiff(d, today); return n === 0 ? "Today" : n === -1 ? "Yesterday" : n === 1 ? "Tomorrow" : fmt(d); };

/** the own-task desk's headline (Where to start writes the same one) */
const OWN_HEAD = <>One of <em>your own</em> tasks.</>;
/** v53 (D10): a cleared group's words (the button names the next group, or the desk) */
const MILESTONE: Partial<Record<string, { head: string; msg: string }>> = {
  wait: { head: "No agents waiting on you.", msg: "You’ve sent everything that was asked for." },
  nudge: { head: "No nudges due.", msg: "Every nudge on your list is logged." },
  quiet: { head: "Nothing’s gone quiet.", msg: "Every quiet query has an answer from you." },
  house: { head: "Housekeeping’s done.", msg: "Every gap on your list is filled in." },
  yours: { head: "Your own tasks are done.", msg: "Nothing of yours is left on the list." },
};

interface Toast { msg: string; sub?: string; undo?: () => Promise<void>; id: number }
/** v53 (D10): the task just logged, held on the desk and in the tray while it is stamped and slides out */
interface Held { task: WsTask; phase: "stamp" | "leave" }
/** To-do start v2 · Phase 3: the corner card's facts, taken when the nudge is logged */
/** the neutral paper tint (giving it longer, an own task): the card column's own ground */
const PAPER = "#f6f2ec";
/** Housekeeping's own ground (the Where to start pile's) */
const HOUSE = "var(--tsv-house-f)";
const poss = (n: string): string => (/s$/i.test(n) ? `${n}’` : `${n}’s`);
const SENT_STATUS = { partial: QueryStatus.PARTIAL_SENT, full: QueryStatus.FULL_SENT, rr: QueryStatus.RESUBMITTED } as const;
/** a task in short, for "Next: …": "Jonathan’s full", "Priya’s offer", "Nudge William", an own task's words */
const shortTask = (n: WsTask): string => n.kind === "send" ? `${n.first}’s ${n.title.endsWith("full") ? "full" : "partial"}` : n.kind === "rr" ? `${n.first}’s revision`
  : n.kind === "offer" ? `${n.first}’s offer` : n.kind === "nudge" ? `Nudge ${n.first}` : n.kind === "quiet" ? n.first
  : n.kind === "fix" && n.need === "materials" ? `${n.first}’s asks`
  : n.title.length > 28 ? `${n.title.slice(0, 27)}…` : n.title;
/** To-do journeys v1.2 · Phase 4 — the breakpoint: below it (and from 768px), an open task shows the list as its rail.
 *  Started at 1440 and raised by measurement (tests/e2e/todoFitBreakpoint.measure.ts): with the list open the reply-time
 *  card wraps to 217px up to 1458 and is 177px, as at 1512, from 1459. */
export const TASK_RAIL_QUERY = "(min-width: 768px) and (max-width: 1458.98px)";
/** v1.2.1: the header's fold and return, matching todoJourneys.css */
const FOLD_MS = 200;
/** v3.1: how long after the tasks land the page is kept on the workspace while it settles */
const HOLD_MS = 1200;
const NUM_WORD = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
/** To-do journeys v1.1 · Phase 3: the success screen's facts, taken when the desk is logged (the answers, for Undo) */
interface Corner { key: string; words: SuccessWords; ground: string; origin: { x: number; y: number }; nextLabel: string; nextKey: string | null; undo: (() => Promise<void>) | null; answers: Answers; stay?: boolean }
/** To-do journeys v1 · Phase 5: the full-screen moment after "I accepted" */
interface Signed { key: string; first: string; on: Date; others: string; nextKey: string | null; undo: () => Promise<void> }
/** v53 (D10): the celebration, for a milestone only — a group emptied, or the whole list */
interface Mile { head: string; msg: string; btn: string }

export const TodoWorkspace: React.FC<{ onNavigate: (tab: string, sub?: string, opts?: { agentId?: string; manuscriptId?: string }) => void }> = ({ onNavigate }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const db = useScriptAllyDb();
  const {
    tasks, userTasks, queries, agents, manuscripts, taskFlags, activities, packages, currentUser, collectionsReady, tasksReady, tasksReadFailed,
    addUserTask, updateUserTask, deleteUserTask, restoreUserTask, upsertTaskFlag, dismissTask, restoreTaskFlag, updateUserProfile, updateUserPaths,
  } = db;

  /* overnight fixes v1, Part 2 — non-null while a read this page draws from is down (lib/loadFailure) */
  const loadFail = useLoadFailure();
  /* To-do load v1 (B1) — THE PAGE'S ONE ANSWER TO "HAVE THE TASKS LOADED?": the store's `tasksReady` (the list computed
     with every read it needs), or `collectionsReady` where a context predates it. Every empty state below, the page
     header's numbers and the arrival keys read it; nothing here decides "no tasks" from an empty array alone. */
  const tasksIn = tasksReady ?? collectionsReady;
  const readFailed = !!loadFail || !!tasksReadFailed;
  /* B5 — the review switch (`/todo?load=fast|normal|slow|fail`): ⚠️ THE CALL SITE CARRIES THE BUILD GATE, so a production
     build compiles the branch out; `loadHoldFor` refuses production too. Read once per mount. */
  const [loadHold] = useState<number | null>(() => (import.meta.env.MODE !== "production" ? loadHoldFor(location.search, import.meta.env.MODE) : null));
  /* B2–B4 — the load's phase: blank (0–150ms), the outline, failed (an error, or 5s), loaded */
  const load = useTodoLoad(tasksIn, readFailed, loadHold);
  const loaded = load.phase === "loaded";
  /* while loading the ring is its track alone (R4): a partial list must not draw segments (measured: housekeeping's arc
     showed under the outline) */
  /* "Try again" (R7): re-subscribe the reads that failed where the store can (queries, agents, manuscripts); for anything
     else — the own-tasks or flags listener, or 5s with no answer — reload the route */
  const retryLoad = () => {
    if (loadFail) loadFail.retry();
    else window.location.reload();
    load.restart();
  };
  /* the clock, re-read each minute */
  const [now, setNow] = useState(() => Date.now());
  /* v1.2 · Phase 4: is the window below the breakpoint (the media query, read live; never stored)? */
  const [narrow, setNarrow] = useState(() => { try { return window.matchMedia(TASK_RAIL_QUERY).matches; } catch { return false; } });
  useEffect(() => {
    let m: MediaQueryList;
    try { m = window.matchMedia(TASK_RAIL_QUERY); } catch { return undefined; }
    const f = () => setNarrow(m.matches);
    f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 60000); return () => window.clearInterval(id); }, []);
  /* To-do on the phone v1, Phase A: the workspace's brain is useWsCore, shared with the phone (moved, unchanged) */
  const core = useWsCore(now);
  const { today, todayYmd, hkGroups: _hk, all: liveAll, quietFacts, limitFor, snoozeTask, openCard, snoozed, doneRows, setAsideRows, asideTitle, offRows } = core;
  void _hk;

  /* v53 (D10): while a logged task is stamped and slides out it stays in the tray (the save has already taken it off
     the live board); the counts tick over once it has gone */
  const [held, setHeld] = useState<Held | null>(null);
  const [mile, setMile] = useState<Mile | null>(null);
  const all = useMemo(() => (held && !liveAll.some((t) => t.key === held.task.key) ? [...liveAll, held.task] : liveAll), [liveAll, held]);
  /* ── Dashboard first days v1 · Phase 4 — SET-UP: the Dashboard's own derivation (lib/setUp), never stored. Shown until
     the fifth step is done or, once querying, hidden (gsHidden — the Dashboard's Hide; before the first query neither page
     can hide it). Its rows are not tasks: `all` never holds one, so the badge and "need you" never count them. ── */
  /* Tasks overview v1: moved to wsShared (`useSetUpLeft`), which the Tasks overview reads too */
  const { suMs, suPath, suQueries, suRows, suLeft } = useSetUpLeft();
  const [suKey, setSuKey] = useState<GsKey | null>(null);
  const logged = !!held;

  /* ── the tray: tab, filters, grouping ── */
  const [tab, setTab] = useState<"todo" | "snoozed" | "done">("todo");
  const [filters, setFilters] = useState<WsFilters>(NO_WS_FILTERS);
  const filtRef = useRef<HTMLButtonElement>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  /* v55 (D6): the grouping and the collapse come back from the writer's prefs; a choice made here wins until the page
     is left, and is written as one leaf each. Filters and search are never saved. */
  const prefs = currentUser?.todoPrefs as { trayGrouping?: WsGrouping; trayCollapsed?: boolean } | undefined;
  const [groupingPick, setGroupingPick] = useState<WsGrouping | null>(null);
  const grouping: WsGrouping = groupingPick ?? savedGrouping(prefs);
  const [menu, setMenuState] = useState(false);
  /* v55 (D2): search turns the head's one line into a field */
  const [searching, setSearching] = useState(false);
  /* v53 (D4): Housekeeping starts folded — its header, its count and Quick fill; the header opens it */
  const [shut, setShut] = useState<ReadonlySet<string>>(() => new Set(SHUT_ON_ARRIVAL));
  const [hkMore, setHkMore] = useState(false);
  const [slimPick, setSlimPick] = useState<boolean | null>(null);
  const slim = slimPick ?? prefs?.trayCollapsed === true;
  const setMenu = (open: boolean) => { setMenuState(open); };
  const setSlim = (v: boolean) => {
    railEase.current = false;
    setSlimPick(v); setMenuState(false);
    void updateUserPaths({ "todoPrefs.trayCollapsed": v }).catch(() => flash("Couldn’t save that choice."));
  };
  const setGrouping = (g: WsGrouping) => {
    setGroupingPick(g); setShut(new Set());
    void updateUserPaths({ "todoPrefs.trayGrouping": g }).catch(() => flash("Couldn’t save that choice."));
  };
  /* v3.1 · Phase 2 — the one day count: each task's, as its own desk's timeline draws it. v3.2: the list's chips, the desk
     bar and the list's order read it too (wsStartDays `deskCount`) */
  /* Tasks overview v1: moved to wsShared (`useDeskCounts`), which the Tasks overview reads too */
  const { counts, countOf, daysOf } = useDeskCounts(all, now, today, quietFacts);
  const visible = useMemo(() => all.filter((t) => passes(t, filters)), [all, filters]);
  /* v3.2 — within each group, longest-waited first, on that count */
  const sections = useMemo(() => wsSections(visible, grouping, daysOf), [visible, grouping, counts]); // eslint-disable-line react-hooks/exhaustive-deps
  const order = useMemo(() => sections.flatMap((s) => (shut.has(s.id) ? [] : s.tasks)), [sections, shut]);
  /* ⚠️ ONE COUNT (v51.1): the To do tab, the desk's "n/m" and the group headings all count the rows the tray holds —
     every group, Housekeeping's one-row-per-agent included, a collapsed group too. ‹ › still step only the open groups. */
  const seq = useMemo(() => sections.flatMap((s) => s.tasks), [sections]);
  useEscapeLayer(menu, () => setMenuState(false), ESC_LEVEL.page);
  const openSearch = () => { tabTo("todo"); setMenuState(false); setSearching(true); };
  const closeSearch = () => { setSearching(false); setFilters((f) => ({ ...f, q: "" })); };

  /* ── selection ──
     To-do arrival v1 (Phase 1) — NO TASK IS OPEN UNTIL THE WRITER CHOOSES. Landing with no task asked for selects nothing
     and the desk is "Where to start"; an arrival key opens its task (below); coming back in the same visit reopens the
     task that was open (this page stays mounted, so its state carries it; the visit's memory in lib/todoArrival carries it
     across a remount). The memory's scope is the account and the active book: a switch of book clears the selection. */
  const arrScope = todoTaskScope(currentUser?.id, activeManuscriptOf(manuscripts)?.id);
  const [selKey, setSelKey] = useState<string | null>(() => rememberedTodoTask(arrScope));
  const selRef = useRef<string | null>(null);
  selRef.current = selKey;
  /* To-do holding state v1 (lib/todoHolding) — NOTHING OPEN IS A CHOICE. Arriving with no task named, or any of the four
     closes, holds the desk ("Select a task to get started"); nothing opens by itself while `holding`. A save that names
     no next task is not holding: the first task opens, as built. `parked` is the To do task the Snoozed or Done tab set
     aside, reopened on the way back if it is still listed. */
  const [holding, setHolding] = useState<boolean>(() => !rememberedTodoTask(arrScope));
  const [parked, setParked] = useState<string | null>(null);
  const holdRef = useRef({ holding, parked });
  holdRef.current = { holding, parked };
  /* To-do housekeeping v1 — "Fill in what you sent" one at a time: from its first save the desk holds the task as it was
     opened, because every save takes a query off the board (and the row itself changes name at one, and goes at none) */
  const [fillHold, setFillHold] = useState<{ task: WsTask; next: WsTask | null } | null>(null);
  /* v3.1 · Phase 4 — the asks desk holds its task while it saves: the store drops it from the list the moment the write is
     made, and the server's answer (and the feed row after it) comes later. With nothing found, the desk was Where to
     start for all of that time. */
  const [askHold, setAskHold] = useState<WsTask | null>(null);
  const sel = fillHold && fillHold.task.key === selKey ? fillHold.task : askHold && askHold.key === selKey ? askHold : selectedTask(order, all, selKey);
  /* Tasks overview v1 · Part B — NO "WHERE TO START": the desk holds the open task, and arriving with none asked for opens
     the first task in the list's order (the layout effect under `openFromStart`). The day's overview is /todo/overview. */
  const view = sel;
  useEffect(() => { rememberTodoTask(arrScope, selKey); }, [arrScope, selKey]);
  const [A, setA] = useState<Answers>({});
  /* To-do nudge or close v1 · Phase 3 — THE OTHER WAY OUT. A nudge's desk switches to closing it (or giving it longer), a
     gone-quiet desk to a nudge, in place: the switch is the desk's answers (`A.j`), so the answers of the journey left are
     dropped with it. The desk is built as the other kind (`reKind`); the list's row, the task's key and its snooze stay
     its own. Each journey saves exactly what it saves today (wsFlows `nudgeFlow`, `quietFlow`). */
  const jWay: "close" | "nudge" | null = A.j === "close" || A.j === "nudge" ? A.j : null;
  /* nudge or close v1 · Phase 3 — the nudge and gone-quiet desks have no Dismiss: every way out leaves a true record
     (log the nudge, close it, give it longer) or Snooze */
  const noDismiss = (x: WsTask | null): boolean => !!x && (x.kind === "nudge" || x.kind === "quiet");
  /* To-do desks v1 — Snooze is on the send, own-task and housekeeping desks (and the rest as built); never on a nudge, a
     gone-quiet query or an offer */
  const snoozeHere = (x: WsTask | null): boolean => !!x && x.kind !== "nudge" && x.kind !== "quiet" && x.kind !== "offer";
  const reKind = (x: WsTask | null): WsTask | null => (x && jWay && (x.kind === "nudge" || x.kind === "quiet") ? { ...x, kind: jWay === "close" ? "quiet" : "nudge" } : x);
  const [qi, setQi] = useState(0);
  const [busy, setBusy] = useState(false);
  /* To-do workspace v2 · B — THE ADD DRAWER replaces the old add form (which turned the desk into "A new task"): every
     "add" on this page opens it (`openAddFrom`), and the desk never changes. Its draft is kept here, so closing it keeps
     what was typed until the writer leaves the page. (The Corkboard still hosts the old form, AddTask, for its own add.) */
  const [addOpen, setAddOpen] = useState(false);
  const [addDraft, setAddDraft] = useState<AddDraft>(() => emptyDraft("task", ""));
  const [addSaid, setAddSaid] = useState<{ id: number; text: string; tail: string; undo: () => Promise<void>; at: { left: number; bottom: number } } | null>(null);
  const tomorrowYmd = (() => { const t = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; })();
  /** every "add" on this page: the drawer, on the form asked for, with whatever was typed before (focus returns to the
   *  control that opened it: the drawer shell's focus hook) */
  const openAddFrom = (form: AddForm, _opener: HTMLElement | null) => {
    setMile(null);
    setAddDraft((d) => ({ ...d, form, day: d.day && d.day >= todayYmd ? d.day : tomorrowYmd }));
    setAddOpen(true);
  };
  const [pop, setPop] = useState<{ kind: "snooze" | "dismiss"; opener: HTMLElement | null } | null>(null);
  /** v52 (7 Nov): "Tasks you've switched off", opened from the Done tab's foot or the Filters menu */
  const [offPop, setOffPop] = useState<HTMLElement | null>(null);
  const [linkPicking, setLinkPicking] = useState(false);
  /* v54 (D9): the batch's view this time round (null: the saved choice, else by size); the row whose card the side shows */
  const [batchView, setBatchView] = useState<BatchView | null>(null);
  const [batchFocus, setBatchFocus] = useState<string | null>(null);
  /* the batch row's place (v51.1): queries skipped this time round, and queries saved but not yet gone from the board */
  /* ⚠️ DECLARED ABOVE `go`, which resets its skips (moved to useWsBatch, unchanged) */
  const batch = useWsBatch(view, selKey, setSelKey, all, !!fillHold);
  const { bRemaining, bCur, deskT } = batch;
  /* To-do arrival v1: the desk opened from "Where to start" appears with load v1's 220ms fade, and no slide. Held by
     key (never cleared on a timer), so the attribute never changes on a mounted desk and its animation never restarts */
  const [fadeKey, setFadeKey] = useState<string | null>(null);
  /* To-do nudge desk v2: whether the nudge desk's "Another day" picker is open (closed whenever another task opens) */
  const [nudgeOther, setNudgeOther] = useState(false);
  /* To-do start v2 · Phase 3: the corner card after Log it on a nudge; while it (or the logged nudge it left) is on the
     desk, the logged task is held there. Any move off it ends the hold. */
  const [corner, setCorner] = useState<Corner | null>(null);
  const cornerHold = useRef(false);
  /* To-do journeys v1.2 · Phase 4 — below the breakpoint the list opened OVER the desk (the rail's », or a group), and the
     button that opened it (focus goes back to it when it folds). Any task chosen folds it. */
  const [listOver, setListOver] = useState<{ opener: HTMLElement | null } | null>(null);
  /* To-do Where to start v3 · Phase 5 — the first task opens, and is left again, in the same desk (wsStartOpen.ts) */
  const firstRef = useRef<string | null>(null);
  firstRef.current = order[0]?.key ?? seq[0]?.key ?? null;
  const leaving = useRef<LeftColumn | null>(null);
  /* To-do welcome v1 · Phase 2 — crossing between Where to start and a task, the Mentor and the card swap (wsWelcomeSwap.ts) */
  const paperLeft = useRef<LeftPaper | null>(null);
  const go = useCallback((key: string | null) => {
    const f = firstRef.current;
    if (f && ((key === f && !selRef.current) || (!key && selRef.current === f))) leaving.current = leaveColumn(rootRef.current);
    if (!!key !== !!selRef.current) paperLeft.current = leavePaper(rootRef.current);
    /* v1.2.2 — at the breakpoint and up, opening a task brings the workspace into view, and (v3.1) so does coming back
       from one; below it the fold (v1.2.1) already does this */
    if (!window.matchMedia?.(TASK_RAIL_QUERY).matches && (key || selRef.current)) placePage(rootRef.current);
    if (cornerHold.current) { cornerHold.current = false; setHeld(null); }
    setFillHold(null);
    setListOver(null);
    setCorner(null);
    setFadeKey(key && !selRef.current ? key : null);
    setNudgeOther(false);
    setSelKey(key); setSuKey(null); setA({}); setQi(0); setMile(null); setPop(null); setLinkPicking(false); batch.resetSkip(); setBatchView(null); setBatchFocus(null);
    /* holding state v1: every move through here is a pick or the built move on (lib/todoHolding `pick`, `moved`) */
    setHolding(false); setParked(null);
    if (key) requestAnimationFrame(() => revealRow(key));
  }, []);
  /** holding state v1: an event through the one rule (lib/todoHolding `holdStep`); a changed key goes through `go`, so
   *  closing treats the desk's answers exactly as switching to another task does */
  const step = (e: HoldEvent) => {
    const was: DeskSel = { key: selRef.current, ...holdRef.current };
    const n = holdStep(was, e);
    if (n.key !== was.key) go(n.key);
    setHolding(n.holding); setParked(n.parked);
  };
  const closeTask = () => step({ k: "close" });
  /** every tab change on this page: the Snoozed and Done tabs park the open To do task (lib/todoHolding `tab`) */
  const tabTo = (to: "todo" | "snoozed" | "done") => {
    if (to === tab) return;
    const empty = to === "snoozed" ? snoozed.length === 0 : to === "done" ? doneRows.length + setAsideRows.length === 0 : false;
    step({ k: "tab", from: tab, to, empty, listed: (k) => all.some((x) => x.key === k) });
    setTab(to);
  };
  const move = (dir: 1 | -1) => {
    if (!order.length) return;
    /* from "Where to start" (nothing open): next opens the first task, previous the last */
    if (!sel) { go((dir === 1 ? order[0] : order[order.length - 1]).key); return; }
    const i = order.findIndex((t) => t.key === sel.key);
    go(order[(i + dir + order.length) % order.length].key);
  };
  /* a switch of book (the bar's switcher replays the stage's entrance) closes the open task: the page opens on
     "Where to start" for the new book */
  useEffect(() => {
    const off = () => step({ k: "manuscript" });
    window.addEventListener(STAGE_REPLAY_EVENT, off);
    return () => window.removeEventListener(STAGE_REPLAY_EVENT, off);
  });

  /* To-do holding state v1 — LEAVING THE TASKS SECTION forgets the open task (back from outside, the desk holds); back to
     the list from the Overview or the Corkboard reopens it only if it is still listed. ⚠️ DECLARED ABOVE the arrival
     effect, so a task named on the way in (its own effect, below) is picked after this has run. */
  const lastPath = useRef(location.pathname);
  useEffect(() => {
    const was = lastPath.current, now = location.pathname;
    lastPath.current = now;
    if (was === now) return;
    const inTasks = (p: string) => p === TODO_PATH || p.startsWith(`${TODO_PATH}/`);
    if (!inTasks(now)) { if (inTasks(was)) { step({ k: "leave" }); forgetTodoTask(); } return; }
    const k = selRef.current;
    if (now === TODO_PATH && inTasks(was) && k && !all.some((x) => x.key === k) && !fillHold && !askHold) step({ k: "close" });
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  /* the four closes, two of them here: the page title, and the "To-do list" tab clicked while on it (the shell's
     current tab, read by its probe hook: the shell itself is untouched) */
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h = titleRef.current;
    const onTitle = () => { if (selRef.current) closeTask(); };
    h?.addEventListener("click", onTitle);
    const onTab = (e: MouseEvent) => {
      if (location.pathname !== TODO_PATH) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('[data-shell="tab"]') && selRef.current) closeTask();
    };
    document.addEventListener("click", onTab, true);
    return () => { h?.removeEventListener("click", onTitle); document.removeEventListener("click", onTab, true); };
  });

  /* arrival: the Corkboard's "open this task", and "+ New task" from elsewhere */
  useEffect(() => {
    /* read once the board is in: the key is one-shot, so reading it before the tasks arrive would lose the task */
    if (location.pathname !== "/todo" || !loaded) return;
    let id: string | null = null, compose: string | null = null, qf: string | null = null;
    try { id = sessionStorage.getItem(TODO_OPEN_TASK_KEY); compose = sessionStorage.getItem(TODO_COMPOSE_KEY); qf = sessionStorage.getItem(TODO_QUICK_FILL_KEY); } catch { /* private mode */ }
    try { sessionStorage.removeItem(TODO_OPEN_TASK_KEY); sessionStorage.removeItem(TODO_COMPOSE_KEY); sessionStorage.removeItem(TODO_QUICK_FILL_KEY); } catch { /* private mode */ }
    /* Tasks overview v1 — a pile's Open (`?pile=`): that pile's first task, as the list orders it; then the address is
       put back to /todo, so the parameter is read once */
    const pile = pileOf(new URLSearchParams(location.search).get(PILE_PARAM));
    if (pile) {
      const t = catSections.find((x) => x.id === pile)?.tasks[0];
      if (t) openFromStart(t.key);
      navigate(TODO_PATH, { replace: true });
    }
    /* a task asked for by key (the Corkboard, the search palette, the Tasks overview); its group opens with it */
    if (id) {
      const t = all.find((x) => x.userTask?.id === id || x.key === id);
      if (t) { openFromStart(t.key); if (qf && t.key === QUICK_FILL_TASK) { setTab("todo"); setBatchView("table"); } }
    }
    if (compose) openAddFrom("task", null);
  }, [location.pathname, location.search, loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  /* To-do arrival v1 · Phase 3: is a task asked for — chosen already, or an arrival key waiting to be read? */
  const taskAsked = (): boolean => {
    if (selKey) return true;
    try { return !!sessionStorage.getItem(TODO_OPEN_TASK_KEY); } catch { return false; }
  };
  /* the shell's "+ Task" while already on /todo: an event, not the one-shot key (AppShell, TODO_OPEN_COMPOSER) */
  useEffect(() => {
    const on = () => openAddFrom("task", null);
    window.addEventListener(TODO_OPEN_COMPOSER, on);
    return () => window.removeEventListener(TODO_OPEN_COMPOSER, on);
  }, []);

  /* ── the toast ── */
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);
  const flash = useCallback((msg: string, undo?: () => Promise<void>, sub?: string) => {
    setToast({ msg, undo, sub, id: ++toastSeq.current });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), sub ? SNACK_MS : undo ? UNDO_MS : 3200);
  }, []);
  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  /* ── Tasks overview v1 · Part D: where "Thought of something else?" goes, or null where it does not fit whole. Its height
     is its own, measured once drawn (and remembered, so a resize asks again against it); the room is the scrollport's foot
     less the workspace's, read while the page sits at its top. ── */
  const wsRef = useRef<HTMLDivElement>(null);
  const thoughtRef = useRef<HTMLDivElement>(null);
  const thoughtH = useRef(THOUGHT_GUESS_H);
  const [thoughtAt, setThoughtAt] = useState<{ left: number; top: number; width: number } | null>(null);
  const [thoughtTick, setThoughtTick] = useState(0);
  useLayoutEffect(() => {
    const root = rootRef.current, ws = wsRef.current;
    const sc = root?.querySelector<HTMLElement>(".wpg-scroll");
    if (!root || !ws || !sc) return undefined;
    const wide = () => { try { return window.matchMedia("(min-width: 768px)").matches; } catch { return true; } };
    const place = () => {
      const card = thoughtRef.current;
      if (card && card.offsetHeight > 0) thoughtH.current = card.offsetHeight;
      const r = root.getBoundingClientRect(), s2 = sc.getBoundingClientRect(), w = ws.getBoundingClientRect();
      const still = sc.scrollTop === 0 && sc.scrollHeight <= sc.clientHeight + 1;
      const fits = wide() && r.width > 0 && w.height > 0 && still && thoughtFits(s2.bottom - w.bottom, thoughtH.current);
      const next = fits ? { left: Math.round(w.left - r.left), top: Math.round(s2.bottom - r.top - THOUGHT_BELOW - thoughtH.current), width: Math.round(w.width) } : null;
      setThoughtAt((o) => (o && next && o.left === next.left && o.top === next.top && o.width === next.width ? o : next));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(sc); ro.observe(ws); ro.observe(root);
    if (thoughtRef.current) ro.observe(thoughtRef.current);
    window.addEventListener("resize", place);
    sc.addEventListener("scroll", place, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener("resize", place); sc.removeEventListener("scroll", place); };
  }, [thoughtTick, !!thoughtAt]); // eslint-disable-line react-hooks/exhaustive-deps
  /* after a write: a ring on the Your tasks pile, or a mark on the Corkboard tab, for about a second (none under reduced motion) */
  const [pulseYours, setPulseYours] = useState(0);
  /* To-do workspace v2 · B — the drawer's save: the built create (`addUserTask`), then the drawer closes, the page marks
     where it went (as "Thought of something else?" does), and the confirmation shows bottom left over the list with Undo.
     Undo is the built undo of a create (`deleteUserTask`) and reopens the drawer on the same form with the words back.
     The open task never changes. A failed write keeps the drawer open (false). */
  const addSaidTimer = useRef<number | null>(null);
  const submitAdd = async (): Promise<boolean> => {
    const d = addDraft;
    const fields = addFields(d, todayYmd);
    if (!fields) return false;
    let id: string | undefined;
    try { id = await addUserTask(fields); } catch { id = undefined; }
    if (!id) return false;
    const made = id;
    setAddOpen(false);
    setAddDraft(emptyDraft(d.form, tomorrowYmd));
    markAdded(d.form);
    const tray = rootRef.current?.querySelector<HTMLElement>('[data-tws="page"] [data-tws="tray"]')?.getBoundingClientRect();
    const at = tray && tray.width > 0 ? { left: Math.round(tray.left + 12), bottom: Math.max(16, Math.round(window.innerHeight - tray.bottom + 4)) } : { left: 24, bottom: 24 };
    if (addSaidTimer.current) window.clearTimeout(addSaidTimer.current);
    setAddSaid({
      id: Date.now(), text: fields.text, tail: confirmTail(fields, todayYmd), at,
      undo: async () => {
        setAddSaid(null);
        await deleteUserTask(made);
        setAddDraft(d);
        setAddOpen(true);
      },
    });
    addSaidTimer.current = window.setTimeout(() => setAddSaid(null), UNDO_MS);
    return true;
  };
  /* what was typed is kept until the writer leaves the page */
  useEffect(() => {
    if (location.pathname === TODO_PATH) return;
    setAddOpen(false); setAddDraft(emptyDraft("task", tomorrowYmd)); setAddSaid(null);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const markAdded = (what: ThoughtKind) => {
    setThoughtTick((n) => n + 1);
    if (reducedMotion()) return;
    if (what === "task") {
      setPulseYours((n) => n + 1);
      window.setTimeout(() => setPulseYours(0), PULSE_MS);
      return;
    }
    const tab = document.querySelector<HTMLElement>('[data-shell="tab-siblings"] [data-sib="noteboard"]');
    if (!tab) return;
    tab.setAttribute("data-tws-pinned", "");
    window.setTimeout(() => tab.removeAttribute("data-tws-pinned"), PULSE_MS);
  };

  /* ── the scrollport's height, published for the workspace (never 100vh) ── */
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const sc = root?.querySelector<HTMLElement>(".wpg-scroll");
    if (!root || !sc) return undefined;
    /* To-do one screen v1: the page's foot pays what puts the workspace's foot 24px above the WINDOW's — 24 less the
       shell's own gap under the scroller, measured (never a constant) */
    const put = () => {
      const h = sc.clientHeight;
      if (h > 0) root.style.setProperty("--tws-port", `${h}px`);
      const gap = window.innerHeight - sc.getBoundingClientRect().bottom;
      root.style.setProperty("--tws-foot", `${Math.max(0, Math.round((WINDOW_FOOT - gap) * 10) / 10)}px`);
    };
    put();
    const ro = new ResizeObserver(put);
    ro.observe(sc);
    window.addEventListener("resize", put);
    return () => { ro.disconnect(); window.removeEventListener("resize", put); };
  }, []);

  /* ── v53 (D1): the questions scroll above the pinned footer; the footer takes a soft shadow while more is hidden
     beneath its edge. Derived from the scroller's own numbers on scroll, resize and any change inside it. ── */
  const [wqEl, setWqEl] = useState<HTMLDivElement | null>(null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const el = wqEl;
    if (!el) { setOver(false); return undefined; }
    const f = () => setOver(el.scrollHeight > el.clientHeight + 2 && el.scrollTop + el.clientHeight < el.scrollHeight - 2);
    f();
    el.addEventListener("scroll", f, { passive: true });
    const ro = new ResizeObserver(f); ro.observe(el);
    const mo = new MutationObserver(f); mo.observe(el, { subtree: true, childList: true, characterData: true });
    return () => { el.removeEventListener("scroll", f); ro.disconnect(); mo.disconnect(); };
  }, [wqEl]);
  /* To-do one screen v1 — WHEN A STEP BECOMES THE ACTIVE ONE (an answer, or a question moving on by itself), it is brought
     wholly into view inside the questions area: that scroller only, never scrollIntoView (which would move the page).
     Every desk marks its open step `data-st="open"`; the step open when the desk arrives is left where it is. */
  useEffect(() => {
    const el = wqEl;
    if (!el || typeof MutationObserver === "undefined") return undefined;
    const openStep = () => el.querySelector<HTMLElement>('[data-st="open"]');
    let last = openStep();
    const bring = () => {
      const st = openStep();
      if (!st || st === last) return;
      last = st;
      const box = el.getBoundingClientRect(), r = st.getBoundingClientRect();
      const top = r.top - box.top + el.scrollTop, bottom = top + r.height;
      let want = el.scrollTop;
      if (bottom > el.scrollTop + el.clientHeight - 8) want = bottom - el.clientHeight + 8;
      if (top < want + 8) want = top - 8;
      want = Math.max(0, Math.min(want, el.scrollHeight - el.clientHeight));
      if (Math.abs(want - el.scrollTop) < 1) return;
      el.scrollTo({ top: want, behavior: reducedMotion() ? "auto" : "smooth" });
    };
    const mo = new MutationObserver(() => window.requestAnimationFrame(bring));
    mo.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-st"] });
    return () => mo.disconnect();
  }, [wqEl]);
  /* v1.2.2 — the open step kept in view as a step opens or the desk advances */
  useStepInView(wqEl);

  const nextKeyAfter = (t: WsTask): string | null => { const i = order.findIndex((x) => x.key === t.key); return (order[i + 1] ?? order[i - 1])?.key ?? null; };

  const doSnooze = async (t: WsTask, days: number, until: Date) => {
    setPop(null);
    const next = nextKeyAfter(t);
    const undo = await snoozeTask(t, days);
    if (!undo) { flash("That task can’t be snoozed that far."); return; }
    go(next);
    flash(core.snoozeWords(t, until), async () => { await undo(); go(t.key); });
  };



  const doDismiss = async (t: WsTask, c: DismissChoice) => {
    setPop(null);
    if (c === "logit") { setQi(0); if (t.kind === "nudge") setA((a) => ({ ...a, sent: true })); flash("Answer the questions, and it’s logged."); return; }
    if (c === "card") { openCard(t); return; }
    if (c === "withdraw" && t.query) { openQueryDrawer({ mode: "close", queryId: t.query.id, preset: { closeWhy: "withdraw" } } as never); return; }
    const next = nextKeyAfter(t);
    const w = await core.dismissWrite(t, c);
    if (w === "error") { flash("Couldn’t save that. Nothing was changed."); return; }
    if (!w) return;
    go(next);
    flash(w.msg, w.undo ? async () => { await w.undo!(); if (w.back) go(t.key); } : undefined);
  };

  /* To-do nudge or close v1 · Phase 5 — housekeeping's Dismiss is "I don't know", recorded per gap (useWsCore
     `unknownWrite`): an agent's one gap settled as Not known, or one query's "what you sent" set aside. A batch stays
     open on its next query. */
  const unknownQuery = (t: WsTask): string | null => (t.kind === "batch" ? bCur?.queryId ?? null : t.query?.id ?? null);
  const houseUnknown = (t: WsTask | null): boolean => !!t && !!core.unknownTarget(t, unknownQuery(t));
  const doUnknown = async (t: WsTask) => {
    if (busy || held) return;
    const qid = unknownQuery(t);
    let w: Awaited<ReturnType<typeof core.unknownWrite>>;
    try { w = await core.unknownWrite(t, qid); } catch { flash("Couldn’t save that. Nothing was changed."); return; }
    if (!w) return;
    if (t.kind === "batch" && bRemaining.length > 1) { setA({}); setQi(0); flash(w.msg, w.undo); return; }
    const next = nextKeyAfter(t);
    go(next);
    flash(w.msg, w.undo ? async () => { await w!.undo!(); go(t.key); } : undefined);
  };

  /* ── the Snoozed and Done tabs ── */
  const clearedN = doneRows.length;
  const turnOn = async (rule: string) => {
    const before = currentUser?.mutedTaskRules ?? [];
    await updateUserProfile({ mutedTaskRules: before.filter((k) => k !== rule) });
    if (offRows.length <= 1) setOffPop(null);
    flash(`${RULE_OFF_WORDS[rule] ?? RULE_TITLE[rule] ?? "Those tasks"} are back on.`, async () => { await updateUserProfile({ mutedTaskRules: before }); });
  };
  const bringBack = async (a: SetAsideItem) => {
    const w = await core.bringBackWrite(a);
    if (w.toTodo) tabTo("todo");
    flash(w.msg, w.undo);
  };

  /* ── the batch row on the desk (v51.1): one query at a time ── */
  const skipOne = () => { if (batch.skipOne()) { setA({}); setQi(0); } };

  /* ── the card preview's rows: the Query Centre's own, stamped the same way (v52 Part D) ── */
  const quietWeeks = quietWeeksOf(currentUser);
  const cardRows = useMemo(() => new Map(stampedCardRows(queries, agents, activities, quietWeeks, now).map((r) => [r.id, r])),
    [queries, agents, activities, quietWeeks, now]);
  const cardFree = !packagesUnlocked(db.entitlement);

  /* ── the flow on the desk ── */
  const qLog = useQueryLog(currentUser?.id ?? null, (view?.kind === "batch" ? batchFocus : null) ?? deskT?.query?.id ?? null);
  const userFirst = (currentUser?.name ?? "").trim().split(/\s+/)[0] || "";
  const flow: Flow | null = useMemo(() => core.makeFlow(reKind(view), reKind(deskT), A, setA, (m) => flash(m)),
    [view, deskT, A, today, currentUser?.id, userFirst, queries, agents, manuscripts, activities, taskFlags]); // eslint-disable-line react-hooks/exhaustive-deps

  /* To-do journeys v1 · Phases 4–5 — A SEND (partial, full, revision) AND AN OFFER TO ANSWER ARE ASKED ON THE DESK. On the
     desktop these were doors to Card journeys v1 (the flow above stays a door, for the phone and every other caller);
     the desk asks the journey's own questions in place and saves through the journey's own save (cardJourneySave
     `saveJourney`). The journey's context is read once as the task opens, as the journey's host reads it. */
  const jKind: "send" | "offer" | null = !view || !deskT?.query ? null
    : (view.kind === "send" || view.kind === "rr") && cardJourneyHosted("send") ? "send"
    : view.kind === "offer" && deskT.query.status === QueryStatus.OFFER && cardJourneyHosted("offer") ? "offer" : null;
  /* Thread truth lock v1 — the send desk's request is the one the thread draws (its day and its materials), once read */
  const jAsk = useMemo(() => (jKind === "send" && deskT?.query && view?.kind !== "batch" && qLog.length
    ? threadAskOf(qLog.map((r) => ({ id: String(r.id ?? ""), data: r })), deskT.query, deskT.agent ?? null) : null), [jKind, deskT?.query, view?.kind, qLog]); // eslint-disable-line react-hooks/exhaustive-deps
  const jCtx = useMemo(() => (jKind && deskT?.query ? { ...buildJourneyCtx(deskT.query.id, { queries, agents, manuscripts, activities, versions: db.versions as never }, Date.now()), ask: jAsk } : null),
    [jKind, view?.key, !!sel, jAsk]); // eslint-disable-line react-hooks/exhaustive-deps
  /* To-do desks v1.1 · ruling 1 — with a reply time saved for the agent, "When might {First} reply?" starts answered (the
     journey's own `replyOk`, at the saved weeks): it folds like a finished step and counts for nothing; Change opens it */
  const jSend: SendState | null = jKind === "send" && jCtx ? { ...SEND_SPEC.init(jCtx), askMs: sendAskMs(jCtx.q, jCtx.nowMs, jCtx.ask?.ms), ...(jCtx.weeks ? { replyOk: true } : {}), ...(A.cj as Partial<SendState> | undefined) } : null;
  const jOffer: OfferState | null = jKind === "offer" && jCtx ? { ...OFFER_SPEC.init(jCtx), ...(A.cj as Partial<OfferState> | undefined) } : null;
  const setJ = (p: Record<string, unknown>) => setA((a) => ({ ...a, cj: { ...((a.cj as object | undefined) ?? {}), ...p } }));
  const jUi = (A.ui as Record<string, unknown> | undefined) ?? {};
  const setJUi = (p: Record<string, unknown>) => setA((a) => ({ ...a, ui: { ...((a.ui as object | undefined) ?? {}), ...p } }));
  /* To-do desks v1 · 2.3 — "Still deciding" is ready at once: it is the hold */
  const offerLater = !!jOffer && !!(jUi as Partial<OfferUi>).later;
  const jReady = jSend ? sendReady(jSend) : jOffer && jCtx ? offerLater || offerReady(jOffer, jCtx) : false;
  const jLeft = jSend ? sendLeft(jSend) : jOffer && jCtx ? (offerLater ? 0 : offerLeft(jOffer, jCtx)) : 0;
  /* To-do journeys v1 · Phase 6 — CLOSE OR KEEP WAITING on the desk: the Gone quiet flow's own answers (`act`, `why`,
     `weeks`), so its own saves run; "Give it longer" is the flow's hold (Keep waiting), in weeks */
  const cAns: CloseAnswers | null = reKind(view)?.kind === "quiet" && deskT?.query && flow ? {
    act: A.act === "close" || A.act === "wait" || A.act === "replied" ? A.act : null, weeks: typeof A.weeks === "number" ? A.weeks as number : 4, wkOk: A.wkOk === true,
  } : null;
  const setC = (p: Partial<CloseAnswers>) => setA((a) => ({ ...a, ...p, ...(p.act ? { why: p.act === "close" ? "noreply" : undefined, weeks: typeof a.weeks === "number" ? a.weeks : 4 } : {}) }));
  /* nudge or close v1 · Phase 3 — the switch: the other journey, its answers fresh ("Close it" and "Give it longer" arrive
     picked, as the ref's links say); the calendar and any pop close with it */
  const switchWay = (j: "close" | "nudge", act?: "close" | "wait") => {
    setA(j === "close" && act ? { j, act, weeks: 4, ...(act === "close" ? { why: "noreply" } : {}) } : { j });
    setQi(0); setNudgeOther(false); setPop(null);
  };
  /* the full-screen moment after "I accepted" (Phase 5), the one exception to the corner card */
  const [signed, setSigned] = useState<Signed | null>(null);

  const qs = flow?.questions ?? [];
  /* To-do nudge desk v1: the desktop nudge desk (the phone, which builds the same flow, reads `questions`) */
  const nd = flow?.nudgeDesk ?? null;
  const cur = Math.min(qi, qs.length);
  const allDone = qs.length > 0 && cur >= qs.length;
  /* v53 (D7): the check step is open once every question is answered, on any flow that logs */
  const onCheck = !!flow?.commit && cur >= qs.length;

  /**
   * v53 (D10) — "STAMP, THEN ON". Log it saves, then for ~850ms the desk shows it landed (the button reads "✓ Logged", the
   * card's new step is real and stamped, the row's glyph ticks); then the row slides out, the desk crossfades to the next
   * task, the counts tick over and the snackbar names what happened, with Undo. Only a milestone — a group emptied, or
   * the whole list — earns the celebration.
   * ⚠️ Undo is the save's own (the drawer's snapshot): every document back, and the task back in its place.
   */
  const finish = (t: WsTask, next: string | null, d: FlowDone, groupGone: boolean, listGone: boolean) => {
    const go2 = () => {
      setHeld(null);
      go(next);
      const undo = d.undo ? async () => { await d.undo!(); setMile(null); go(t.key); } : undefined;
      flash(d.snack?.msg ?? d.head, undo, d.snack?.sub ?? d.msg);
      if (listGone) setMile({ head: "All caught up.", msg: "Nothing needs you right now.", btn: "Back to the desk" });
      else if (groupGone) {
        const name = WS_GROUPS.find((g) => g.id === t.group)?.name ?? "";
        const nextG = next ? WS_GROUPS.find((g) => g.id === all.find((x) => x.key === next)?.group)?.name ?? null : null;
        const m = MILESTONE[t.group] ?? { head: `${name} is clear.`, msg: "" };
        setMile({ head: m.head, msg: m.msg, btn: nextG ? `On to ${nextG.toLowerCase()} →` : "Back to the desk" });
      }
    };
    if (reducedMotion()) { go2(); return; }
    setHeld({ task: t, phase: "stamp" });
    window.setTimeout(() => {
      setHeld((h) => (h && h.task.key === t.key ? { ...h, phase: "leave" } : h));
      window.setTimeout(go2, LEAVE_MS);
    }, STAMP_MS);
  };
  const logIt = async () => {
    if (!sel || !flow?.commit || busy || held) return;
    setBusy(true);
    const t = sel;
    const next = nextKeyAfter(t);
    const ms = milestoneFor(all, t);
    const groupGone = ms === "group", listGone = ms === "list";
    const logNudge = flow.nudgeDesk ?? null;
    try {
      const d = await flow.commit();
      /* a batch with more to go: the snackbar, and the next query opens; the stamp waits for the last */
      if (t.kind === "batch" && bCur && bRemaining.length > 1) {
        const qid = bCur.queryId;
        batch.markSaved(qid);
        setA({}); setQi(0);
        flash(d.snack?.msg ?? d.msg, d.undo ? async () => { await d.undo!(); batch.unmarkSaved(qid); } : undefined, d.snack?.sub);
        return;
      }
      /* To-do journeys v1.1 · Phase 3 — the nudge desk ends with the success screen, on the query-sent stage's colour */
      if (logNudge) {
        raiseSuccess(t, { stamp: "Nudged", on: logNudge.picked, line: `Your nudge is with ${t.first}.`, sub: `${t.first}’s next reminder is ${shortDate(logNudge.then)}.` },
          STAGE_COLOURS.queried.band, d.undo ?? null);
        return;
      }
      finish(t, next, d, groupGone, listGone);
    } catch (e) {
      console.error("[to-do] the save failed", e);
      flash("Couldn’t save that. Nothing was changed.");
    } finally { setBusy(false); }
  };
  /* the success screen's ways out: on (Next, or 4.5 seconds), Undo (the save's own, the task back where it was, its
     answers intact), Esc (dismissed; the finished task stays in its place) */
  const cornerOn = () => { const c = corner; go(c?.nextKey ?? null); };
  const cornerUndo = async () => {
    const c = corner;
    if (!c) return;
    setCorner(null);
    try { if (c.undo) await c.undo(); } catch { flash("Couldn’t undo that."); }
    cornerHold.current = false; setHeld(null);
    /* the fill desk is still open on its own rows: the undone query is its current one again */
    if (c.stay) return;
    go(c.key);
    setA(c.answers);
  };
  useEscapeLayer(!!corner, () => setCorner(null), ESC_LEVEL.page);
  /* v1.2 · Phase 4: Esc folds the list opened over the desk (one layer above the page's own Esc) */
  useEscapeLayer(!!listOver, () => closeOver(), ESC_LEVEL.page);
  /* "Next: …": the task after this one in the list's order, in short ("Jonathan’s full"), or Where to start */
  const nextAfter = (t: WsTask): WsTask | null => { const i = order.findIndex((x) => x.key === t.key); return order.slice(i + 1).find((x) => x.key !== t.key) ?? null; };
  /** …and in the whole list, a folded group's tasks included (Housekeeping starts folded) */
  const nextAfterSeq = (t: WsTask): WsTask | null => { const i = seq.findIndex((x) => x.key === t.key); return i < 0 ? null : seq.slice(i + 1).find((x) => x.key !== t.key) ?? null; };
  const nextLabelOf = (n: WsTask | null) => (!n ? "Where to start" : `Next: ${shortTask(n)}`);
  /**
   * v1.1 · Phase 3 — the desk is logged: it holds the stamped task and raises the success screen over the desk below the
   * navy bar, on `ground`, washing out from the Log it button (its centre, read now, relative to the desk's body).
   */
  const raiseSuccess = (t: WsTask, words: SuccessWords, ground: string, undo: (() => Promise<void>) | null, then?: { next: WsTask | null; stay: boolean }) => {
    const n = then ? then.next : nextAfter(t);
    const body = [...document.querySelectorAll<HTMLElement>('[data-tws="desk"] .tws-wbody')].find((e) => e.getBoundingClientRect().height > 0);
    const btn = body?.querySelector<HTMLElement>('[data-tws="primary"]');
    const br = body?.getBoundingClientRect(), r = btn?.getBoundingClientRect();
    const origin = br && r && br.width > 0 ? { x: ((r.left + r.width / 2 - br.left) / br.width) * 100, y: ((r.top + r.height / 2 - br.top) / br.height) * 100 } : { x: 80, y: 95 };
    cornerHold.current = true;
    setHeld({ task: t, phase: "stamp" });
    setCorner({ key: t.key, words, ground, origin, nextLabel: nextLabelOf(n), nextKey: n?.key ?? null, undo, answers: A, stay: then?.stay });
  };
  /**
   * Phases 4–5 — LOG IT on a send or an offer: the journey's own save. A refusal (the rules' size limit on a fuller
   * query, or any failure) shows the app's existing error and keeps every answer on the desk.
   */
  const logJourney = async () => {
    if (!sel || !jCtx || !currentUser?.id || busy || held || !jReady) return;
    const t = sel;
    const q = jCtx.q;
    setBusy(true);
    /* To-do desks v1 · 2.3 — "Still deciding": the offer's own hold (its snooze, which keeps it on the list, quieter), back
       the day before the answer is due; nothing is logged on the query */
    if (offerLater) {
      try {
        const h = offerHold(jCtx, today);
        const next = nextKeyAfter(t);
        const undo = await core.snoozeTask(t, h.days);
        go(next);
        flash(`It comes back on ${fmt(h.until)}.`, undo ? async () => { await undo(); go(t.key); } : undefined);
      } catch { flash("Couldn’t save that. Nothing was changed."); } finally { setBusy(false); }
      return;
    }
    try {
      const spec = (jSend ? SEND_SPEC : OFFER_SPEC) as CJSpec<unknown>;
      const { snap, refused } = await saveJourney({ uid: currentUser.id, spec, s: (jSend ?? jOffer) as unknown, ctx: jCtx,
        agent: agents.find((a) => a.id === q.agentId) ?? null, ms: manuscripts.find((m) => m.id === q.manuscriptId) ?? null, quietWeeks });
      const undo = async () => { await restoreSnapshot(snap); };
      if (refused.length) flash("Logged. Couldn’t mark every other agent to tell.");
      if (jSend) { raiseSuccess(t, sendSuccess(jSend, jCtx.first), statusBand(SENT_STATUS[jSend.k]), undo); return; }
      if (jOffer?.ans === "yes") {
        const words = offerWords(jOffer, jCtx, jCtx.othersN);
        cornerHold.current = true;
        setHeld({ task: t, phase: "stamp" });
        setSigned({ key: t.key, first: jCtx.first, on: new Date(jOffer.whenMs ?? Date.now()), others: words.others, nextKey: nextAfter(t)?.key ?? null, undo });
        return;
      }
      if (jOffer) raiseSuccess(t, offerWords(jOffer, jCtx, jCtx.othersN).declined, STAGE_COLOURS.closed.band, undo);
    } catch (e) {
      console.error("[to-do] the journey's save failed", e);
      flash("Couldn’t save that. Nothing was changed.");
    } finally { setBusy(false); }
  };
  /** Phase 6 — the close desk's button: Close the query, or Set the reminder (the flow's own saves), then the corner card */
  const logClose = async () => {
    if (!sel || !flow?.commit || !cAns || busy || held || !closeReady(cAns) || cAns.act === "replied") return;
    const t = sel;
    setBusy(true);
    try {
      const d = await flow.commit();
      const out = queries.filter((q) => isLive(q) && q.id !== t.query?.id).length;
      raiseSuccess(t, closeSuccess(cAns, t.first, out, today), cAns.act === "wait" ? PAPER : STAGE_COLOURS.closed.band, d.undo ?? null);
    } catch (e) {
      console.error("[to-do] the close desk's save failed", e);
      flash("Couldn’t save that. Nothing was changed.");
    } finally { setBusy(false); }
  };
  /* ── To-do housekeeping v1 · Phase 4 — "What materials does {first} ask for?", answered on the desk. Saved exactly where the
     agent's card saves them (`commitCardSave`, the agent's own encoder), then the next of its kind in the list. */
  const askT = view?.kind === "fix" && view.need === "materials" && view.agent ? view : null;
  const askA: HouseAnswer = (A.house as HouseAnswer | undefined) ?? blankHouse();
  const [askRun, setAskRun] = useState<{ n: number; key: string; first: string; a: HouseAnswer } | null>(null);
  /* the run is this sitting at these desks: leaving them ends it (a logged one is still on the desk until it moves on) */
  useEffect(() => { if (!askT && !held) setAskRun(null); }, [!!askT, !!held]); // eslint-disable-line react-hooks/exhaustive-deps
  const askNext = (t: WsTask): WsTask | null => { const i = seq.findIndex((x) => x.key === t.key); return seq.slice(i + 1).find((x) => x.kind === "fix" && x.need === "materials") ?? null; };
  const askGone = useRef<{ key: string; done: () => void } | null>(null);
  useEffect(() => { const g = askGone.current; if (g && !liveAll.some((x) => x.key === g.key)) g.done(); }, [liveAll]);
  const saveAsks = async (a: HouseAnswer) => {
    const t = askT;
    if (!t?.agent || !currentUser?.id || busy || held || !houseAny(a)) return;
    setBusy(true);
    const next = askNext(t), after = nextAfterSeq(t), was = askRun;
    setAskHold(t);
    /* the last save's Undo goes with it: pressed while this one is on its way, it would land on that task instead */
    setToast(null);
    /* v3.1 — ON AS SOON AS THE WRITE HAS TAKEN THE TASK OFF THE LIST, not once the server has answered (nor the feed row after
       it): a slow answer held the desk for as long as it took. Undo waits for it; a refusal comes back to the task. */
    const saved = commitCardSave({ uid: currentUser.id, agent: t.agent, queries, patch: { materialsWanted: houseToAgent(a) } as never, resolveTaskFlag: db.resolveTaskFlag })
      .then((out) => { if ("error" in out.res) throw new Error(String((out.res as { error: unknown }).error)); return out; });
    let moved = false;
    saved.catch((e) => {
      if (!moved) return;
      console.error("[to-do] the asks' save failed after moving on", e);
      cornerHold.current = false; setHeld(null);
      go(t.key); setA({ house: a }); setAskRun(was);
      flash("Couldn’t save that. Nothing was changed.");
    });
    try {
      await Promise.race([saved, new Promise<void>((done) => { askGone.current = { key: t.key, done }; })]);
      moved = true;
      const undo = async () => { const out = await saved; if (!out.undo) throw new Error("no snapshot"); await out.undo(); setAskRun(was); };
      const n = (was?.n ?? 0) + 1;
      setAskRun({ n, key: t.key, first: t.first, a });
      if (next) {
        go(next.key);
        flash(`Saved on ${poss(t.first)} card.`, async () => { await undo(); go(t.key); setA({ house: a }); });
      } else { setToast(null); raiseSuccess(t, { stamp: "Saved", on: today, line: asksDone(n), sub: "Each is on the agent’s card under “What they ask for”." }, HOUSE, undo, { next: after, stay: false }); }
    } catch (e) {
      console.error("[to-do] the asks' save failed", e);
      flash("Couldn’t save that. Nothing was changed.");
    } finally { askGone.current = null; setAskHold(null); setBusy(false); }
  };
  const signedBack = () => { const g = signed; setSigned(null); cornerHold.current = false; setHeld(null); go(g?.nextKey ?? null); };
  const signedUndo = async () => {
    const g = signed;
    if (!g) return;
    setSigned(null);
    try { await g.undo(); } catch { flash("Couldn’t undo that."); }
    cornerHold.current = false; setHeld(null);
    go(g.key);
  };
  const ownDone = async (t: WsTask) => {
    const u = t.userTask;
    if (!u || busy || held) return;
    setBusy(true);
    try {
      const undo = await core.ownDoneWrite(u);
      /* To-do journeys v1 · Phase 7 — today's own-task finish and its Undo; then the words strike through, "Done" lands on
         the slip, and the corner card (in place of the snackbar and the stamp-then-on) */
      const left = all.filter((x) => x.kind === "own" && x.key !== t.key).length;
      raiseSuccess(t, { stamp: "Done", on: today, line: "Ticked off.", sub: `${left === 0 ? "None" : left <= 10 ? NUM_WORD[left] : String(left)} of your own tasks left.` }, PAPER, undo ?? null);
    } catch { flash("Couldn’t save that. Nothing was changed."); } finally { setBusy(false); }
  };

  /* v53 (D8): the new bubble's paperclip lists what went; the card is a picture (inert), so the hover is read off the
     chip's place under the pointer and the list is drawn over the page, where nothing can cut it off */
  const [clipPop, setClipPop] = useState<{ x: number; y: number } | null>(null);
  const clipHover = (e: React.MouseEvent<HTMLElement>) => {
    const c = e.currentTarget.querySelector<HTMLElement>('[data-qc153="clip"]');
    const r = c?.getBoundingClientRect();
    const inside = !!r && e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2;
    if (inside && r && !clipPop) setClipPop({ x: r.left + r.width / 2, y: r.bottom });
    else if (!inside && clipPop) setClipPop(null);
  };

  /* ── keys: J/K move, S snooze, D dismiss, / find, N add ── */
  const snzRef = useRef<HTMLButtonElement>(null);
  const disRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      /* To-do holding state v1 — Esc closes the open task, only with nothing open over it (a drawer, menu, picker or card
         each push an Escape layer, and the stack hears the key first) and the writer not typing (lib/todoHolding) */
      if (e.key === "Escape" && location.pathname === TODO_PATH && !e.defaultPrevented
        && escCloses({ open: !!selRef.current, tab, layers: escapeDepth(), modal: modalOpen(), typing: isEditableTarget(e.target) || isEditableTarget(document.activeElement) })) {
        e.preventDefault(); closeTask(); return;
      }
      if (location.pathname !== "/todo" || isEditableTarget(e.target) || escapeDepth() > 0 || e.metaKey || e.ctrlKey || e.altKey) return;
      /* To-do nudge desk v1 · Phase 2: 1, 2 and 3 pick the nudge desk's answers (no text field has focus: the guard above) */
      /* To-do nudge desk v2: only while step 2 is unlocked (step 1 confirmed); 3 opens Another day's picker */
      if (sel && nd && nd.sent && tab === "todo" && !held && !addOpen && !pop && ["1", "2", "3"].includes(e.key)) {
        e.preventDefault();
        if (e.key === "3") setNudgeOther(true); else { setNudgeOther(false); nd.pick(e.key === "1" ? "today" : "yesterday"); }
        return;
      }
      if (matchesShortcut(SHORTCUTS.todoDown, e) && tab === "todo") { e.preventDefault(); move(1); }
      else if (matchesShortcut(SHORTCUTS.todoUp, e) && tab === "todo") { e.preventDefault(); move(-1); }
      else if (matchesShortcut(SHORTCUTS.todoSearch, e)) { e.preventDefault(); openSearch(); }
      else if (matchesShortcut(SHORTCUTS.todoSnooze, e) && sel && !held && !addOpen && snoozeHere(sel)) { e.preventDefault(); setPop({ kind: "snooze", opener: snzRef.current }); }
      else if (matchesShortcut(SHORTCUTS.todoDismiss, e) && sel && !held && !addOpen && houseUnknown(sel)) { e.preventDefault(); void doUnknown(sel); }
      else if (matchesShortcut(SHORTCUTS.todoDismiss, e) && sel && !held && !addOpen && !noDismiss(sel)) { e.preventDefault(); setPop({ kind: "dismiss", opener: disRef.current }); }
      else if (matchesShortcut(SHORTCUTS.todoAdd, e)) { e.preventDefault(); openAddFrom("task", null); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  /* ── v53 (D3): the breakdown bar reads the category groups the tray draws, so its counts are the groups' counts ── */
  /* v55 (D4): read off EVERY task, never the filtered view — a search or a filter narrows the list, never the counts */
  const catSections = useMemo(() => wsSections(all, "category", daysOf), [all, counts]); // eslint-disable-line react-hooks/exhaustive-deps
  /* To-do arrival v1: "Where to start" is on the desk (nothing open, something needs the writer); what it lights */
  /* Phase 4: the set-up step whose desk is open — the one picked; else, with no task open and none needing the writer
     (where the desk would say "Nothing to do yet" or "You're all caught up."), the first step left */
  const suOpen: GsKey | null = !loaded ? null : suKey && suLeft.some((r) => r.key === suKey) ? suKey
    : !sel && !all.some(needsYou) && suLeft[0] ? suLeft[0].key : null;
  const openSu = (k: GsKey) => { go(null); setSuKey(k); };
  const suGo = (g: SetUpGo) => {
    switch (g.kind) {
      case "manuscript": onNavigate("manuscripts", "Add a manuscript"); return;
      case "agent": openNewAgentCard({ from: "button", host: "panel" }); return;
      case "discover": onNavigate("agents", "Discover"); return;
      case "log": openQueryDrawer({ mode: "log", ...(suMs ? { manuscriptId: suMs.id } : {}), ...(g.agentId ? { agentId: g.agentId } : {}) } as never); return;
      case "import": onNavigate("import"); return;
      case "materials": onNavigate("manuscripts", "Submission packages"); return;
      case "comps": onNavigate("manuscripts", "Comparable titles"); return;
      case "letter": onNavigate("manuscripts", "Query letters"); return;
      /* the desk never writes: "It's ready to query" opens the Dashboard, whose start card holds the answer */
      case "ready": onNavigate("dashboard"); return;
      default: { const unhandled: never = g; return unhandled; }
    }
  };
  const suHide = suQueries > 0 && suMs ? () => { setSuKey(null); void updateUserPaths(gsHideWrite(suMs.id)).catch(() => flash("Couldn’t save that choice.")); } : null;
  /** v1.2 · Phase 4: the list over the desk — opened from the rail, folded back by Esc, a click outside or « */
  const openOver = (opener: HTMLElement | null, group?: string) => {
    setListOver({ opener });
    if (group) window.setTimeout(() => jump(group), 60);
    window.setTimeout(() => {
      const t = [...document.querySelectorAll<HTMLElement>('[data-tj="list-over"]')].find((e) => e.getBoundingClientRect().width > 0);
      (t?.querySelector<HTMLElement>('[data-tws-row][aria-current="true"]') ?? t?.querySelector<HTMLElement>("[data-tws-row], button"))?.focus({ preventScroll: true });
    }, 80);
  };
  const closeOver = () => setListOver((o) => { if (o?.opener) window.setTimeout(() => o.opener?.focus(), 0); return null; });
  /* To-do start v2 · Phase 1 — THE LIST'S ONE FOLD, three states: open, the « strip (the writer's choice, saved), and the
     rail (while "Where to start" shows; also while the tasks load with no task asked for, so arrival never animates the
     list shut; a failed load opens the list, where Retry is). One grid column and one transition on `.tws-ws`. */
  /* ⚠️ THE RAIL NEEDS NO TASK CHOSEN (`selKey`), NOT MERELY NONE FOUND (`sel`). A save's local snapshot drops the task a
     moment before the desk holds it (Log it, Mark done) or moves on (Snooze, Dismiss); keyed on `sel`, the list folded
     to the rail for that render and came back remounted at its top. */
  /* To-do journeys v1.2 · Phase 4 — BELOW THE BREAKPOINT, A TASK OPEN SHOWS THE LIST AS ITS RAIL. A property of the window's
     width (`TASK_RAIL_QUERY`), never stored: widening past it brings the three columns back, narrowing folds the list;
     the writer's answers are the page's own state and survive both. At and above it, the fold is exactly as before. */
  const deskRail = narrow && loaded && !!selKey;
  /* widening past the breakpoint (or the task closing) folds any list opened over the desk — ⚠️ declared below deskRail,
     which its dependency list reads during render */
  useEffect(() => { if (!deskRail && listOver) setListOver(null); }, [deskRail]); // eslint-disable-line react-hooks/exhaustive-deps
  /* To-do journeys v1.2.1 — BELOW THE BREAKPOINT THE HEADER AND THE SLIM BAR FOLD AWAY WHILE A TASK IS OPEN, and the workspace
     takes their height (todoJourneys.css reads `data-tj-fold` and `--tj-head`). `--tj-head` is the workspace's measured
     place in the page with the header in the flow: the page's height less the workspace's, its foot and whatever the
     fold has already taken, so it reads the same folded, unfolded or on the way. The slim bar's reader only reads on a
     scroll or a resize, and the header returns on neither: it is asked again once the header is back, and the bar
     stays away (`data-tj-slimoff`) until then. */
  /* To-do Where to start v3.1 · Phase 1 — ARRIVAL PINS THE WORKSPACE. At the breakpoint and up the page is put at its end on
     arrival (wsGlide `holdPage`: at once, and kept there until the tasks are in or the writer scrolls).
     v3.2 (Nick, 2 Dec) — BELOW THE BREAKPOINT WHERE TO START IS PLACED THE SAME WAY, the header a scroll away; the fold is for
     an open task only (and, while loading, for a task the address asks for). */
  const foldOn = narrow && (loaded ? !!selKey : load.phase !== "failed" && taskAsked());
  const pinTheirs = useRef(false);
  useLayoutEffect(() => { pinTheirs.current = false; }, [location.pathname]);
  useLayoutEffect(() => {
    if (location.pathname !== "/todo" || (narrow && taskAsked()) || pinTheirs.current) return undefined;
    const off = holdPage(rootRef.current, () => { pinTheirs.current = true; });
    const t = loaded ? window.setTimeout(off, HOLD_MS) : 0;
    return () => { window.clearTimeout(t); off(); };
  }, [location.pathname, narrow, loaded]);
  useLayoutEffect(() => {
    const page = rootRef.current?.querySelector<HTMLElement>(":scope [data-tws='page']");
    const head = page?.querySelector<HTMLElement>(":scope > [data-tws='header']");
    const ws = page?.querySelector<HTMLElement>(":scope > [data-tws='workspace']");
    if (!page || !head || !ws) return undefined;
    const put = () => {
      if (!head.offsetHeight) return;
      const h = page.getBoundingClientRect().height - ws.getBoundingClientRect().height - parseFloat(getComputedStyle(page).paddingBottom) - parseFloat(getComputedStyle(ws).marginTop);
      /* a measured place is not a movement: arriving (v3.1) is instant */
      page.setAttribute("data-tj-still", "");
      page.style.setProperty("--tj-head", `${Math.round(h * 100) / 100}px`);
      void page.offsetHeight;
      page.removeAttribute("data-tj-still");
    };
    put();
    const ro = new ResizeObserver(put);
    ro.observe(head);
    return () => ro.disconnect();
  }, []);
  /* v3.2 — below the breakpoint, back from a task to Where to start: the fold opens and the header returns above the
     workspace, so the page is held at its end while it does (the workspace stays where it is; the header is a scroll away) */
  const wasFolded = useRef(foldOn);
  useLayoutEffect(() => {
    const was = wasFolded.current;
    wasFolded.current = foldOn;
    if (foldOn || !was || !narrow || selKey) return undefined;
    const off = holdPage(rootRef.current, () => {});
    const t = window.setTimeout(off, FOLD_MS * 3);
    return () => { window.clearTimeout(t); off(); };
  }, [foldOn]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const page = rootRef.current?.querySelector<HTMLElement>(":scope [data-tws='page']");
    if (!page) return undefined;
    if (foldOn) { page.setAttribute("data-tj-slimoff", ""); return undefined; }
    if (!page.hasAttribute("data-tj-slimoff")) return undefined;
    /* To-do start v3 · Phase 1 — asked once the header's OWN move has ended (its transitionend), not after a fixed time: a
       busy machine was still moving it 240ms on, so the bar was read against a header that was not back yet, and stayed
       over it. The fallback is for a move that never reports (cancelled by a resize); none to wait for, no wait. */
    const head = page.querySelector<HTMLElement>(":scope > [data-tws='header']");
    let done = false, raf = 0;
    const back = () => {
      if (done) return;
      done = true;
      page.closest<HTMLElement>(".wpg-scroll")?.dispatchEvent(new Event("scroll"));
      raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => page.removeAttribute("data-tj-slimoff")); });
    };
    const end = (e: TransitionEvent) => { if (e.target === head && e.propertyName === "transform") back(); };
    head?.addEventListener("transitionend", end);
    const still = !head || getComputedStyle(head).transitionDuration.split(",").every((d) => parseFloat(d) === 0);
    /* the fallback looks before it reads: a header still moving is still waited for */
    let t = 0;
    const late = () => { if (head?.getAnimations?.().some((a) => a.playState === "running")) t = window.setTimeout(late, FOLD_MS); else back(); };
    t = window.setTimeout(still ? back : late, still ? 0 : FOLD_MS * 2);
    return () => { head?.removeEventListener("transitionend", end); window.clearTimeout(t); cancelAnimationFrame(raf); };
  }, [foldOn]);
  /* Tasks overview v1 · Part B: the list is open on arrival (and while the tasks load); the rail is the narrow desk's only */
  /* To-do holding state v1.1 — with nothing open (every holding state) the list is open at full width, whatever fold was
     remembered, and its « arrow is hidden; with a task open the fold is as built (lib/todoHolding `listFold`) */
  const nothingOpen = loaded && !selKey && !suOpen;
  const { fold, arrow: foldArrow } = listFold({ nothingOpen, narrowOpen: deskRail, slim });
  /* the unfold from the rail eases over 340ms (the « fold keeps its own 300ms): marked on the render that changes it */
  const railFrom = useRef(fold === "rail");
  const railEase = useRef(false);
  if ((fold === "rail") !== railFrom.current) { railEase.current = true; railFrom.current = fold === "rail"; }
  /* a door on "Where to start" (a pile, a disc, a rail group, Start, »): the task opens as arrival v1 opens it, and its
     row is brought into view again once the list has unfolded (it was measured at the narrow width) */
  useLayoutEffect(() => { const x = leaving.current; leaving.current = null; if (x) arriveColumn(x); }, [selKey]);
  useLayoutEffect(() => { const x = paperLeft.current; paperLeft.current = null; if (x) arrivePaper(x, rootRef.current); }, [selKey]);
  /* the card column's width with the list open (todoWs57.css), whatever the list is doing now: the card stays put */
  useLayoutEffect(() => {
    const ws = rootRef.current?.querySelector<HTMLElement>('[data-tws="workspace"]');
    if (!ws) return undefined;
    const put = () => {
      const w = ws.clientWidth;
      if (w > 0) ws.style.setProperty("--tsv-pvw", `${Math.min(568, Math.max(window.innerWidth < 1400 ? 380 : 390, 0.42 * (w - Math.min(396, Math.max(340, 0.29 * w)))))}px`);
    };
    put();
    const ro = new ResizeObserver(put);
    ro.observe(ws);
    return () => ro.disconnect();
  }, []);
  const openFromStart = (key: string) => {
    go(key);
    /* its group opens too (Housekeeping starts folded), so the open row is drawn and brought into view */
    const g = all.find((t) => t.key === key)?.group;
    if (g && shut.has(g)) setShut((x) => { const n = new Set(x); n.delete(g); return n; });
    /* a door unfolds the list, even where the writer keeps it as the « strip (for this visit; the saved choice is kept) */
    if (slim) setSlimPick(false);
    if (fold === "rail") window.setTimeout(() => revealRow(key), UNFOLD_MS + 40);
  };
  /* Tasks overview v1 · Part B — ON ARRIVAL THE FIRST TASK IS ON THE DESK. With nothing chosen (no add, no set-up step open,
     no task or pile asked for by the link, which its own effect opens) the first task in the list's order opens. A chosen
     task that has gone (done elsewhere, a stale memory) gives way to it once no save holds the desk. */
  const firstT = order[0] ?? seq[0] ?? all.find(needsYou) ?? null;
  const linkAsked = (): boolean => {
    if (new URLSearchParams(location.search).get(PILE_PARAM)) return true;
    try { return !!sessionStorage.getItem(TODO_OPEN_TASK_KEY); } catch { return false; }
  };
  useLayoutEffect(() => {
    if (location.pathname !== TODO_PATH || !loaded || suOpen || deskMode({ loaded, all, selected: false }) !== "run" || linkAsked()) return undefined;
    /* To-do holding state v1 — only when the writer did not choose to hold (lib/todoHolding `autoOpen`) */
    const a = autoOpen({ key: selKey, holding, parked }, { found: !!sel, first: firstT?.key ?? null, saving: !!fillHold || !!askHold });
    if (!a || !firstT) return undefined;
    if (a === "now") { openFromStart(firstT.key); return undefined; }
    const t = window.setTimeout(() => openFromStart(firstT.key), GONE_MS);
    return () => window.clearTimeout(t);
  }, [location.pathname, location.search, loaded, suOpen, !!sel, selKey, firstT?.key, !!fillHold, !!askHold, holding]); // eslint-disable-line react-hooks/exhaustive-deps
  const jump = (id: string) => {
    setShut((x) => { const n = new Set(x); n.delete(id); return n; });
    /* the TRAY scrolls, never the page: its own scrollTop, never scrollIntoView */
    requestAnimationFrame(() => {
      const list = document.querySelector<HTMLElement>(".tws [data-tws=\"list\"]");
      const head = list?.querySelector<HTMLElement>(`[data-tws-group="${id}"]`);
      if (!list || !head) return;
      const top = head.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - 8;
      list.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    });
  };


  /* v54 (D1): "Quick fill" opens the "Fill in what you sent" batch (there is one: v51.1 folds every gap into it) */
  const quickFill = () => { tabTo("todo"); go("materials-batch"); setBatchView("table"); };
  const hasBatch = all.some((x) => x.key === "materials-batch");
  /* D9: a pick is remembered (todoPrefs.batchView, one leaf) and used from then on */
  const savedBatchView = (currentUser?.todoPrefs as { batchView?: BatchView } | undefined)?.batchView ?? null;
  const pickBatchView = (v: BatchView) => { setBatchView(v); void updateUserPaths({ "todoPrefs.batchView": v }).catch(() => flash("Couldn’t save that choice.")); };

  /* ── render: the tray ── */
  const toggleSet = <T,>(s: ReadonlySet<T>, v: T) => { const n = new Set(s); if (n.has(v)) n.delete(v); else n.add(v); return n; };
  /* v55 (D4): the filters (never the search, never the grouping) clear here; the line says what is showing */

  /**
   * v53 (D4): every row leads with its glyph — the query's status (StatusDot), a nudge's "!" ring, Gone quiet's dotted
   * ring, a form for housekeeping, a real tick for the writer's own task. To-do arrival v1: one drawing for the row and
   * the run-through's discs; a disc (`cls` given) carries its own stage colours, as the row carries them for its glyph.
   */
  /* Tasks overview v1: the glyph is wsShared's `taskGlyph` (moved), which the Tasks overview draws too */
  const avatar = (t: WsTask, cls?: string) => taskGlyph(t, cls);

  /** `onOpen` (Where to start's "Then"): the same row, opening through it, with no quick actions and no list hook */
  /* Asked again v1.2 — a send row on a request for more names what was asked for, from the feed the page holds */
  const moreRowLine = (t: WsTask): string | null => (t.kind === "send" && t.query && openRequestOf(t.query)?.more
    ? sendRowLine(openRequestFromFeed(t.query.id, activities as never), t.agentName || t.first) : null);
  const row = (t: WsTask, onOpen?: (key: string) => void) => {
    /* v3.1: a "Then" row is the list's row on its desk's own count */
    /* v3.1: a "Then" row on its desk's own count; v3.2: every row */
    const on = !!sel && sel.key === t.key;
    /* To-do workspace v2 · A5: no stage colour on the row (v58's tint is gone); its icon is the stage glyph in ink, at the
       stage the query card preview reads (`cardRows`, the Query Centre's stamped row), with its corner mark */
    const stage = t.query ? ((cardRows.get(t.query.id)?.status ?? t.query.status) as QueryStatus) : null;
    return (
      <div key={t.key} className="tws-ti" role="button" tabIndex={0} data-tws-row={onOpen ? undefined : t.key} data-tsv-then={onOpen ? t.key : undefined} data-twa-open={onOpen ? t.key : undefined} data-kind={t.kind} aria-current={on ? "true" : undefined}
        data-ticked={held?.task.key === t.key ? "" : undefined} data-leaving={held?.task.key === t.key && held.phase === "leave" ? "" : undefined}
        onClick={() => (onOpen ?? go)(t.key)} onKeyDown={(e) => { if (e.key === "Enter") (onOpen ?? go)(t.key); }} title={t.title}>
        {/* Tasks overview v1: the glyph, the words and the chip are wsShared's `RowFace` (moved), which the overview draws too */}
        <RowFace t={t} count={countOf(t)} nowMs={now} glyph={listGlyph(t, stage)} sub={moreRowLine(t)} />
        {onOpen ? null : <span className="tws-qact">
          {/* To-do desks v1.1 · ruling 5 — Snooze only on the rows whose desks have it (send, own, housekeeping) */}
          {snoozeHere(t) ? <span role="button" tabIndex={0} aria-label={t.kind === "own" ? "Move it" : "Snooze"} title={t.kind === "own" ? "Move it" : "Snooze"}
            onClick={(e) => { e.stopPropagation(); go(t.key); setPop({ kind: "snooze", opener: e.currentTarget as HTMLElement }); }}>{ZZ}</span> : null}
          {/* To-do desks v1 · ruling 3 (Nick, 2 Dec) — no Dismiss on a nudge or gone-quiet row, to match their desks */}
          {noDismiss(t) ? null : <span role="button" tabIndex={0} aria-label={t.kind === "own" ? "Delete" : "Dismiss"} title={t.kind === "own" ? "Delete" : "Dismiss"}
            onClick={(e) => { e.stopPropagation(); go(t.key); setPop({ kind: "dismiss", opener: e.currentTarget as HTMLElement }); }}>{DIS}</span>}
        </span>}
      </div>
    );
  };

  /* ⚠️ DECLARED ABOVE trayBody, which reads it during render (an IIFE reading a later const is a TDZ that tsc cannot see) */
  const sectionsBody = (() => {
    if (!visible.length) return <p className="tws55-none" data-tws55="none">No tasks match. <button type="button" onClick={() => setFilters(NO_WS_FILTERS)}>Clear the filters</button></p>;
    return sections.map((s) => {
      /* Your tasks stays for its "+ Add a task" */
      if (!s.tasks.length && s.id !== "yours") return null;
      const isShut = shut.has(s.id);
      const house = s.id === "house" && !hkMore && s.tasks.length > 4;
      const rows = house ? s.tasks.slice(0, 4) : s.tasks;
      /* To-do journeys v1 · Phase 1 — EACH GROUP IS ONE TRAY: its band (the count, the name, the chevron) and its rows,
         in the Where to start pile's colours (todoJourneys.css); a folded group is its band alone */
      return (
        <section key={s.id} className="tjl-tray" data-tjl={s.id} data-band={s.band} data-shut={isShut ? "" : undefined}>
          <div className="tws-gbw" data-tws-group={s.id} data-pulse={s.id === "yours" && pulseYours ? "" : undefined}>
            <button type="button" className="tws-gb" data-band={s.band} aria-expanded={!isShut} onClick={() => setShut((x) => toggleSet(x, s.id))}>
              <b>{s.name}</b><em>{s.tasks.length}</em><span className="tws58-rule" data-tws58="rule" aria-hidden="true" /><span className="tws-cv" aria-hidden="true">⌄</span>
            </button>
            {/* Tasks overview v1.1: Housekeeping's Quick fill is the page's Quick fill (the header's, before): the "Fill in what
                you sent" batch, in its table. A sibling of the band's own button, so it never folds or unfolds the group. */}
            {s.id === "house" && s.tasks.length ? (
              <button type="button" className="tws-qfb" data-tws="quick-fill-group" disabled={!hasBatch} onClick={quickFill}>Quick fill</button>
            ) : null}
          </div>
          {isShut ? null : (
            <>
              {rows.map((t) => row(t))}
              {house ? <button type="button" className="tws-more" onClick={() => setHkMore(true)}>Show {s.tasks.length - 4} more</button> : null}
              {s.id === "yours" ? <button type="button" className="tws-addt" onClick={(e) => openAddFrom("task", e.currentTarget)}>+ Add a task</button> : null}
            </>
          )}
        </section>
      );
    });
  })();

  const trayBody = (() => {
    /* B1: nothing in the tray says "nothing" until the tasks are in — the outline, then the failed state (R1, R4, R7) */
    if (!loaded) return load.phase === "failed" ? <TrayFailed onRetry={retryLoad} busy={loadFail?.busy} /> : <TrayOutline on={load.phase === "outline"} />;
    if (tab === "snoozed") {
      const byDay = new Map<string, SetAsideItem[]>();
      for (const a of [...snoozed].sort((x, y) => (x.until ?? "").localeCompare(y.until ?? ""))) {
        const k = a.until ? `Back on ${fmt(new Date(a.until))}` : "Snoozed";
        byDay.set(k, [...(byDay.get(k) ?? []), a]);
      }
      return (
        <>
          <p className="tws-note">Snoozed tasks come back to <b>To do</b> on their own. Bring one back early if you’re ready for it.</p>
          {snoozed.length === 0 ? <div className="tws-empty">Nothing snoozed.</div> : [...byDay].map(([k, list]) => (
            <React.Fragment key={k}>
              <div className="tws-dlab">{k}</div>
              {list.map((a) => (
                <div key={a.id} className="tws-ti" data-tws-snoozed={a.id}>
                  <span className="tws-av" data-k="muted" aria-hidden="true">{ZZ}</span>
                  <span className="tws-tx"><b>{asideTitle(a)}</b><span>{a.kind === "snooze" ? [a.who, "Snoozed"].filter(Boolean).join(" · ") : a.who}</span></span>
                  <span />
                  <button type="button" className="tws-bb" onClick={() => void bringBack(a)}>Bring back</button>
                </div>
              ))}
            </React.Fragment>
          ))}
        </>
      );
    }
    if (tab === "done") {
      const byDay = new Map<string, DoneRow[]>();
      for (const r of doneRows) { const k = dayWord(r.ms, today); byDay.set(k, [...(byDay.get(k) ?? []), r]); }
      return (
        <>
          <p className="tws-note">{clearedN ? <b>{clearedN} cleared this week.</b> : "Nothing cleared yet this week."}</p>
          {[...byDay].map(([k, list]) => (
            <React.Fragment key={k}>
              <div className="tws-dlab">{k}</div>
              {list.map((r) => (
                <div key={r.key} className="tws-ti" data-muted={r.dis ? "" : undefined} data-tws-done={r.key}>
                  <span className="tws-av" data-k={r.dis ? "muted" : "done"} aria-hidden="true">{r.dis ? DIS : TICK}</span>
                  <span className="tws-tx"><b>{r.label}</b><span>{r.sub}</span></span>
                  <span />
                  {r.dis ? <button type="button" className="tws-bb" onClick={() => void bringBack(r.dis!)}>{r.dis.kind === "rule" ? "Turn back on" : "Bring back"}</button> : null}
                </div>
              ))}
            </React.Fragment>
          ))}
          {/* To-do nudge or close v1 · Phase 5 — SET ASIDE: every task set aside and still holding, whenever it was, each with
              Bring back; one that came back on its own is not listed */}
          {setAsideRows.length ? (
            <div data-tws="set-aside">
              <div className="tws-dlab">Set aside</div>
              {setAsideRows.map((a) => (
                <div key={a.id} className="tws-ti" data-muted="" data-tws-aside={a.id}>
                  <span className="tws-av" data-k="muted" aria-hidden="true">{DIS}</span>
                  <span className="tws-tx"><b>{asideTitle(a)}</b><span>{a.at ? `Set aside ${fmt(new Date(a.at))}` : "Set aside"}</span></span>
                  <span />
                  <button type="button" className="tws-bb" onClick={() => void bringBack(a)}>Bring back</button>
                </div>
              ))}
            </div>
          ) : null}
          {offRows.length ? <button type="button" className="tws-offlink" data-tws="off-open" onClick={(e) => setOffPop(e.currentTarget)}>Tasks you’ve switched off ({offRows.length})</button> : null}
        </>
      );
    }
    /* Phase 4: before the first query (or with nothing else to do) the Setting up pile is the list */
    if (!all.length) return suLeft.length ? <SetUpPile rows={suRows} path={suPath} open={suOpen} onOpen={openSu} /> : <div className="tws-empty">Nothing to do yet.</div>;
    return <>{sectionsBody}{/* Phase 4: always the last pile */}<SetUpPile rows={suRows} path={suPath} open={suOpen} onOpen={openSu} /></>;
  })();
  /* ── To-do holding state v1: what the desk holds with nothing open (lib/todoHolding) ──
     "none": the To do tab's holding state; "snoozed" / "done": those tabs' own, until a row there is picked. Never while a
     link's task is on its way (the built outline shows for that moment) or before the tasks are in. */
  const holdKind: "none" | "snoozed" | "done" | null = !loaded || suOpen || sel || !holding ? null
    : tab !== "todo" ? tab
    : deskMode({ loaded, all, selected: false }) === "run" && !linkAsked() ? "none" : null;
  const holdStart = useRef<HTMLButtonElement>(null);
  /* on arrival (and after a close) the keyboard is on "Start at the top", unless the writer is already typing somewhere */
  useEffect(() => {
    if (holdKind !== "none" || location.pathname !== TODO_PATH) return;
    if (isEditableTarget(document.activeElement)) return;
    holdStart.current?.focus({ preventScroll: true });
  }, [holdKind, location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const holdDesk = (() => {
    if (!holdKind) return null;
    const art = <img className="twh-art" src={MENTOR} alt="" draggable={false} />;
    if (holdKind !== "none") return (
      <div className="twh" data-tws="hold" data-twh={holdKind}>
        {art}
        {holdKind === "snoozed" ? <><h2 className="twh-h">Select a snoozed task to see it</h2><p className="twh-p">Each one comes back to your list on its date.</p></>
          : <><h2 className="twh-h">Select a finished task to look back</h2><p className="twh-p">You’ve finished {clearedN} so far.</p></>}
      </div>
    );
    const chips = holdChips(Object.fromEntries(catSections.map((x) => [x.id, x.tasks.length])));
    const pickChip = (id: HoldChipId) => { const t = chipTarget(seq, id); if (t) openFromStart(t.key); };
    const first = firstT;
    const fig = first && first.group !== "house" ? startFigure(first, countOf(first), now) : null;
    const days = fig ? (() => { const f = tuckFigure(fig); return [f.n, f.unit].filter(Boolean).join(" "); })() : null;
    return (
      <div className="twh" data-tws="hold" data-twh="none">
        {art}
        <h2 className="twh-h">Select a task to get started</h2>
        {chips.length ? (
          <div className="twh-chips" data-twh="chips">
            {chips.map((c) => <button key={c.id} type="button" className="twh-chip" data-twh-chip={c.id} onClick={() => pickChip(c.id)}><b>{c.n}</b> {c.words}</button>)}
          </div>
        ) : null}
        <button ref={holdStart} type="button" className="twh-go" data-twh="start" onClick={() => { if (first) openFromStart(first.key); }}>Start at the top</button>
        {first ? <p className="twh-first" data-twh="first">First up: <b>{first.title}</b>{days ? ` · ${days}` : ""}</p> : null}
      </div>
    );
  })();

  /* ── render: the desk ── */
  const desk = (() => {
    /* B1: nor does the desk — no "Nothing to do yet", no "You're all caught up." before the tasks are in; its navy bar
       at once, the outline from 150ms (R2, R4) */
    /* Tasks overview v1 · Part B: the page always opens on a task's desk, so the outline is the desk's */
    if (!loaded) return <DeskOutline on={load.phase === "outline"} />;
    /* Phase 4: a set-up step's desk (picked from the pile, or the first step left when the list holds nothing else) */
    if (suOpen) return <WsSetUpDesk rows={suRows} path={suPath} step={suOpen} onGo={suGo} onHide={suHide}
      ctx={setUpPartsCtx({ path: suPath, agents, queries, versions: db.versions ?? [], activeManuscript: suMs })} />;
    if (holdDesk) return holdDesk;
    const mode = deskMode({ loaded, all, selected: !!sel });
    /* Tasks overview v1 · Part B: the empty states keep today's words and add the way to the Overview */
    const toOverview = <p className="tws-tov"><button type="button" className="tws-lnk" data-tws="to-overview" onClick={() => navigate(TODO_OVERVIEW_PATH)}>See your Tasks overview</button></p>;
    if (mode === "empty") {
      /* To-do holding state v1.1 — the empty list is a holding state too: on the page, in the holding column; its built
         words and buttons are kept, and the way to the Snoozed tab is added when there are any */
      return (
        <div className="twh" data-tws="hold" data-twh="empty">
          <img className="twh-art" src={MENTOR} alt="" draggable={false} />
          <h2 className="twh-h">Nothing to do yet</h2>
          <p className="twh-p">Tasks show up here when something needs doing. You pick one from the tray and finish it right here.</p>
          <div className="tws-bt twh-bt"><button type="button" className="tws-btn" data-k="k" onClick={() => openQueryDrawer({ mode: "log" } as never)}>+ Log a query</button><button type="button" className="tws-btn" data-k="o" onClick={(e) => openAddFrom("task", e.currentTarget)}>+ Add a task</button></div>
          {toOverview}
          {snoozed.length ? <p className="tws-tov"><button type="button" className="tws-lnk" data-twh="to-snoozed" onClick={() => tabTo("snoozed")}>{snoozedLink(snoozed.length)}</button></p> : null}
        </div>
      );
    }
    /* the first task is on its way to the desk (the arrival effect, or the link's): its outline, never "all caught up" */
    if (!view && firstT && mode === "run") return <DeskOutline on={false} />;
    if (!view) {
      return (
        <div className="tws-wsx"><div className="tws-calm">
          <img src={HOUR} alt="" />
          <div><h2>You’re all caught up.</h2><p>No agent is waiting on you and nothing needs a nudge.</p>
            <div className="tws-bt"><button type="button" className="tws-btn" data-k="o" onClick={(e) => openAddFrom("task", e.currentTarget)}>+ Add a task</button></div>
            {toOverview}</div>
        </div></div>
      );
    }
    const t = deskT ?? view;
    /* v3.2: the desk bar's figure is the row's, on the one count */
    const chip = (() => { const f = startFigure(t, countOf(t), now); return f ? { b: f.n, s: f.words, late: f.late } : null; })();
    /* v58 (phase 7): the hawk's bubble wears the task's query stage; a task with no query keeps the blush bubble */
    const deskStage = wsStage(t);
    const thread = stageThread(t);
    const seqPos = seq.findIndex((x) => x.key === t.key);
    const band = t.group === "wait" ? "wait" : t.group;
    /* To-do desks v1 · 2.5 — your own task's bar: "Your task", and when it was added */
    const ownAdded = t.kind === "own" && t.userTask?.createdAt ? new Date(t.userTask.createdAt) : null;
    const meta = t.kind === "own" ? (ownAdded && Number.isFinite(ownAdded.getTime()) ? `Added ${ownAdded.getDate()} ${monthLong(ownAdded.getFullYear(), ownAdded.getMonth())}` : "Your task") : [t.agentName, t.agency && t.agency !== t.agentName ? t.agency : ""].filter(Boolean).join(" · ");
    const own = t.kind === "own" && t.userTask;

    /* the questions column */
    let main: React.ReactNode;
    if (own) {
      /* To-do journeys v1 · Phase 7 — YOUR OWN TASK: one column, the headline, and the task as a paper slip (WsOwnTask's
         desktop variant: every edit its own field, as before). The tick is the footer's Mark as done. A query put on
         hold in Log a query keeps its "I've sent it" (Log a query v2.1), on the slip. */
      const heldDoor = heldSendDoor(t.userTask);
      const added = t.userTask!.createdAt ? new Date(t.userTask!.createdAt) : null;
      /* To-do desks v1 · 2.5 — your own task in the agreed layout (WsOwnDesk): the task as the headline, the slim line, "Is it
         done?", and Tick it off. A query held in Log a query keeps its slip and its "I've sent it", as built. */
      /* To-do desks v1.1 · ruling 4 — "Edit" opens the editor that was here before v1 (WsOwnTask's slip: the words, the date,
         the link, each saved as it settles); "Done" returns to the desk, which reads the task as saved */
      if (!heldDoor && A.ownEdit !== true) main = <WsOwnDesk task={t.userTask!} today={today} done={A.ownDone === true} setDone={(d) => setA((a) => ({ ...a, ownDone: d }))} />;
      else main = (
        <div className="tjd" data-tj="desk" data-tj-kind="own">
          <DeskHead head={OWN_HEAD}
            sub={heldDoor ? "Not sent yet. When it has gone, press “I’ve sent it” and log it." : `You added it on ${added ? `${added.getDate()} ${monthLong(added.getFullYear(), added.getMonth())}` : "today"}. Tick it off when it’s done.`} />
          <WsOwnTask task={t.userTask!} today={today} agents={agents} queries={queries} picking={linkPicking} setPicking={setLinkPicking}
            titleOf={(id) => manuscripts.find((m) => m.id === id)?.title?.trim() || null}
            slip={{ done: held?.task.key === t.key, onHeldSent: heldDoor ? () => openQueryDrawer(heldDoor) : null }}
            w={{ update: (f) => updateUserTask(t.userTask!.id, f), done: () => void ownDone(t), said: (m) => flash(m) }} />
        </div>
      );
    } else if (askT) {
      /* To-do housekeeping v1 · Phase 4 — what an agent asks for, answered on the desk */
      const site = (askT.agent!.website ?? "").trim();
      main = <WsAsksDesk k={t.key} first={t.first} agency={t.agency || t.agentName || t.first} site={site ? hrefFor(site) : null} a={askA} set={(x) => setA((y) => ({ ...y, house: x }))}
        book={bookOf(manuscripts[0]?.wordCount ?? null)} busy={busy || logged} last={askRun && askRun.key !== t.key ? askRun : null} onSame={() => { if (askRun) void saveAsks(askRun.a); }} />;
    } else if (flow && nd) {
      /* To-do nudge desk v1 · Phase 2 — a nudge is one step: the sentence and its three clean answers (no rail, no
         numbers, no check step); Log it in the footer runs the flow's own commit */
      main = <WsNudgeDesk t={t} nd={nd} today={today} stage={deskStage} otherOpen={nudgeOther} setOtherOpen={setNudgeOther} />;
    } else if (jSend && jCtx) {
      /* To-do journeys v1 · Phase 4 — the send asked on the desk (Card journeys v1's Mark sent, in place) */
      main = <WsSendDesk c={jCtx} agency={t.agency} s={jSend} ui={{ when: null, other: null, ...(jUi as Partial<SendUi>) }} set={setJ} setUi={setJUi} today={today} />;
    } else if (cAns && t.query && flow) {
      /* To-do journeys v1 · Phase 6 — close or keep waiting, one decision on the desk */
      main = <WsCloseDesk t={t} q={t.query} facts={quietFacts(t)} a={cAns} set={setC} today={today} maxWeeks={Math.floor(limitFor(t).ceiling / 7)} />;
    } else if (jOffer && jCtx) {
      /* To-do journeys v1 · Phase 5 — the offer answered on the desk (Card journeys v1's Answer an offer, in place) */
      main = <WsOfferDesk c={jCtx} s={jOffer} ui={{ when: null, ...(jUi as Partial<OfferUi>) }} set={setJ} setUi={setJUi} today={today} />;
    } else if (flow) {
      /* the nudge and Gone quiet lines read the agent's stated reply time, where one is set */
      const facts = t.kind === "quiet" || t.kind === "nudge" ? quietFacts(t) : undefined;
      const curQ = cur < qs.length ? qs[cur] : null;
      const hasCheck = !!flow.commit;
      /* v53 (D6) — THE STEPS AS A RAIL: one question open, the finished ones a line each ("change" goes back with the
         later answers kept), the ones to come a grey line; "Check it, then log it" is the last step on every kind that
         logs (D7). The hawk sits above the rail, and steps aside on the check step. */
      main = (
        <DeskTiles.Provider value={true}>
          {onCheck ? null : <div className="tws-mnote" data-tws="hawk" data-tws58-stage={deskStage ?? undefined} style={stageVars(deskStage, t.query?.status) as React.CSSProperties | undefined}><img src={MENTOR} alt="" /><p>{mentorLine(t, facts)}</p></div>}
          <ol className="tws-rail" data-tws="rail">
            {qs.map((q, i) => i < cur ? (
              <li key={q.key} className="tws-st" data-st="done" data-tws-step={q.key}>
                <span className="tws-sn" aria-hidden="true">{TICK}</span>
                <div className="tws-sx"><span className="tws-sq">{q.title}</span>
                  <span className="tws-sa" data-tws-qa={q.key}><b>{q.summary}</b> · <button type="button" className="tws-chg" aria-label={`Change: ${q.title}`} onClick={() => setQi(i)}>change</button></span></div>
              </li>
            ) : i === cur && curQ ? (
              <li key={q.key} className="tws-st tws-q" data-st="open" data-tws-q={q.key} data-tws-step={q.key}>
                <span className="tws-sn" aria-hidden="true">{i + 1}</span>
                <div className="tws-sx"><h3 className="tws-qh">{q.title}</h3>
                  {q.hint ? <span className="tws-hint">{q.hint}</span> : null}
                  <div className="tws-qbody">{q.body}</div></div>
              </li>
            ) : (
              <li key={q.key} className="tws-st" data-st="todo" data-tws-step={q.key}>
                <span className="tws-sn" aria-hidden="true">{i + 1}</span>
                <div className="tws-sx"><span className="tws-sq">{q.title}</span></div>
              </li>
            ))}
            {hasCheck ? (
              <li className="tws-st" data-st={onCheck ? "open" : "todo"} data-tws="check" data-tws-step="check">
                <span className="tws-sn" aria-hidden="true">{qs.length + 1}</span>
                <div className="tws-sx">
                  {onCheck ? <h3 className="tws-qh tws-chh">Check it, then log it</h3> : <span className="tws-sq">Check it, then log it</span>}
                  {onCheck ? (
                    <div className="tws-sumx" data-tws="story">
                      <span className="tws-ill" data-art="courier-hawk" aria-hidden="true" />
                      <div className="tws-sumb">
                        <p className="tws-lead" data-tws="sentence">{flow.sentence}</p>
                        {flow.timeline?.length ? (
                          <ol className="tws-tl3" data-tws="timeline" data-n={Math.min(3, flow.timeline.length)}>
                            {flow.timeline.slice(0, 3).map((pt, k) => (
                              <li key={k} data-now={k === 0 ? "" : undefined} data-tws-at={dayIsoOf(pt.at)}>
                                <span className="tws-tart" data-art={pt.art} aria-hidden="true" />
                                <span className="tws-tdot" aria-hidden="true" />
                                <b className="tws-twhen">{whenWord3(pt.at, today)}</b>
                                <span className="tws-twhat">{pt.what}</span>
                              </li>
                            ))}
                          </ol>
                        ) : null}
                        <p className="tws-after" data-tws="after">{flow.after ?? "This task leaves your list."} The card on the right shows how it’ll look.</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </li>
            ) : null}
          </ol>
        </DeskTiles.Provider>
      );
    }

    /* the card preview column */
    const ms = t.query ? manuscripts.find((m) => m.id === t.query!.manuscriptId) ?? null : manuscripts[0] ?? null;
    /* the pending change shows once something has been answered */
    /* once logged, the draft only names the new step (for the card's stamp); the card itself is the live one */
    const jDraft: Draft | null = jSend ? (jReady || held ? sendDraft(jSend) : {}) : jOffer ? (jReady || held ? offerDraft(jOffer) : {}) : null;
    const previewDraft = jDraft ? jDraft : cAns && cAns.act !== "close" && !held ? null : held ? flow?.draft ?? null : flow && Object.values(A).some((v) => v !== undefined) ? flow.draft : flow ? { section: flow.draft.section } : null;
    /* v53 (D8): typing dots while questions are open, the future card on the check step, the stamped card once logged */
    const cardMode: "typing" | "future" | "logged" | "plain" = held?.task.key === t.key ? "logged"
      /* To-do journeys v1: a send or an offer on the desk is typing until every step is answered, then the future step */
      : jDraft ? (jReady ? "future" : "typing")
      /* v1.1 · Phase 4: close or keep waiting — typing until a choice; Close it shows the close to come; Give it longer and
         "{First} replied" add nothing to the query, so the thread ends as it stands */
      : cAns ? (cAns.act === "close" ? "future" : cAns.act ? "plain" : "typing")
      /* To-do nudge desk v1: typing until a day is picked, then the future "You nudged" event, dated to that day */
      : nd ? (nd.picked ? "future" : "typing")
      : onCheck && flow?.draft.ghost ? "future" : flow?.commit && cur < qs.length ? "typing" : "plain";
    /* To-do desks v1 · 1.5 — THE NEXT FOOT, from the desk's answers (lib/todoDeskNext): what comes next, as the desk stands */
    const nextFoot = (() => {
      if (!t.query) return null;
      let n: DeskNextIn | null = null;
      if (nd) n = { k: "nudge", first: t.first, picked: nd.picked ? nudgeDayWord(nd.picked, today) : null };
      else if (jSend && jCtx) {
        /* v1.1 · ruling 1 — a saved reply time: "Reply expected · by {date}" from the start (from today until a send day is picked) */
        const savedRt = !!jCtx.weeks && jSend.replyOk && !jSend.wkNone;
        const e = expectOf(jSend) ?? (savedRt ? addDays(today, jSend.wk * 7).getTime() : null);
        n = { k: "send", first: jCtx.first, noun: NOUN[jSend.k], request: jCtx.ask?.req ?? (t.query ? openRequestOf(t.query) : null), days: countOf(t)?.days ?? null, ready: jReady || savedRt, expectedBy: e != null ? dm(new Date(e)) : null };
      }
      else if (jOffer && jCtx) { const by = deadlineOf(jCtx); n = { k: "offer", first: jCtx.first, by: by ? dm(by) : null, ans: offerLater ? "later" : jOffer.ans, on: jOffer.whenMs != null ? dayWordsOf(new Date(jOffer.whenMs), today) : null }; }
      else if (cAns) n = { k: "close", first: t.first, past: chip ? `${chip.b} ${chip.s}` : null, act: cAns.act, backOn: cAns.act === "wait" && cAns.wkOk ? dm(addDays(today, cAns.weeks * 7)) : null };
      return n ? <NextFoot n={deskNext(n)} disc={STAGE_COLOURS[deskStage ?? "queried"].band} /> : null;
    })();
    const previewFor = () => {
      if (t.kind === "fix" && t.agent) return (
        <ScaledCard kind="agent" focusKey={`${t.key}|${JSON.stringify(previewDraft?.agentPatch ?? {})}`} label="Open the full agent card ↗" onOpen={() => openCard(t)}>
          <PreviewAgentCard agent={t.agent} queries={queries} activities={activities} agents={agents} manuscript={ms} manuscripts={manuscripts} personalGenres={currentUser?.personalGenres ?? []} draft={previewDraft} nowMs={now} />
        </ScaledCard>
      );
      if (t.query) return (
        <ScaledCard kind="query" focusKey={`${t.key}|${cardMode}`} label="Open the full query card ↗" onOpen={() => openCard(t)} next={nextFoot}>
          <PreviewQueryCard q={t.query} row={cardRows.get(t.query.id) ?? null} agent={t.agent ?? null} queries={queries} manuscripts={manuscripts} manuscript={ms} packages={packages} log={qLog} draft={previewDraft} nowMs={now} quietWeeks={quietWeeks} free={cardFree}
            mode={cardMode} agents={agents} activities={activities} />
        </ScaledCard>
      );
      return null;
    };
    /* Phase 7: an own task has no preview card and no card column: the desk is one column.
       To-do welcome v1 · Phase 2 (rulings 1 and 2) — while nothing is open the paper column holds the Mentor and nothing
       else: no card (it is mounted only while a task is open), no words. He is decorative (alt="", aria-hidden). */
    const side = own ? null
      : (() => { const p = previewFor(); const fut = cardMode === "future" && !!t.query; return p ? (
        <div className="tws-wp" data-tws="side" data-future={fut ? "" : undefined} onMouseMove={clipHover} onMouseLeave={() => setClipPop(null)}>
          {p}
          {askT ? <SendThem a={askA} k={t.key} first={askT.first} /> : null}
        </div>
      ) : null; })();

    /* the footer (v52 Part C): the questions column's own. Snooze and Dismiss on the left; "n of m" and the ONE primary
       button on the right, always in this place — nothing advances until it is pressed */
    let primary: React.ReactNode = null;
    let progress: string | null = null;
    let back: React.ReactNode = null;
    /* To-do journeys v1 · Phase 3: while the filled button is disabled, how many steps are left, said beside it */
    let left = 0;
    /* To-do desks v1 — "Ready to log" beside the one button, once every step is answered */
    let readyToLog = false;
    if (cAns && flow) {
      /* Phase 6: the button names the act; "Record the reply" opens Record a response as built */
      left = logged ? 0 : closeLeft(cAns);
      readyToLog = !logged && closeReady(cAns);
      primary = cAns.act === "replied" && flow.door
        ? <button type="button" className="tws-go" data-tws="primary" onClick={flow.door.open}>Record the reply <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></button>
        : <button type="button" className="tws-go" data-tws="primary" data-log="" data-logged={logged ? "" : undefined} disabled={!closeReady(cAns) || busy || logged} onClick={() => void logClose()}>
          {logged ? <>{TICK}Logged</> : closeVerb(cAns)}</button>;
    } else if (jSend || jOffer) {
      /* Phases 4–5: one filled button, disabled until every step is answered; how many are left said beside it */
      left = logged ? 0 : jLeft;
      readyToLog = !logged && jReady;
      primary = <button type="button" className="tws-go" data-tws="primary" data-log="" data-logged={logged ? "" : undefined} disabled={!jReady || busy || logged} onClick={() => void logJourney()}>
        {logged ? <>{TICK}Logged</> : "Log it"}</button>;
    } else if (own) {
      /* To-do desks v1 · 2.5 — Tick it off, once "It's done" is pressed (a held query keeps Mark as done, as built) */
      const heldO = !!heldSendDoor(t.userTask);
      if (!heldO) { left = logged || A.ownDone === true ? 0 : 1; readyToLog = !logged && A.ownDone === true; }
      primary = <button type="button" className="tws-go" data-tws="primary" data-log="" data-logged={logged ? "" : undefined} disabled={busy || logged || (!heldO && A.ownDone !== true)} onClick={() => void ownDone(t)}>{logged ? <>{TICK}Done</> : heldO ? "Mark as done" : "Tick it off"}</button>;
    } else if (flow && nd) {
      /* To-do nudge desk v1: Snooze and Dismiss as now; Log it, disabled until a day is picked; no progress, no Back */
      left = logged ? 0 : (nd.sent ? 0 : 1) + (nd.picked ? 0 : 1);
      readyToLog = !logged && !!nd.picked;
      primary = <button type="button" className="tws-go" data-tws="primary" data-log="" data-logged={logged ? "" : undefined} disabled={!nd.picked || busy || logged} onClick={() => void logIt()}>{logged ? <>{TICK}Logged</> : flow.verb ?? "Log it"}</button>;
    } else if (askT) {
      primary = <SaveNext off={busy || logged || !houseAny(askA)} onClick={() => void saveAsks(askA)} />;
    } else if (flow) {
      const q = cur < qs.length ? qs[cur] : null;
      const last = cur === qs.length - 1;
      const total = qs.length + (flow.commit ? 1 : 0);
      if (q && flow.door && last && q.answered) {
        primary = <button type="button" className="tws-go" data-tws="primary" onClick={flow.door.open}>{flow.door.label}</button>;
      } else if (q) {
        primary = <button type="button" className="tws-go" data-tws="primary" data-next="" disabled={!q.answered} onClick={() => setQi(cur + 1)}>Next →</button>;
      } else if (onCheck) {
        primary = <button type="button" className="tws-go" data-tws="primary" data-log="" data-logged={logged ? "" : undefined} disabled={busy || logged} onClick={() => void logIt()}>{logged ? <>{TICK}Logged</> : flow.verb ?? "Log it"}</button>;
      } else if (!qs.length && flow.door) {
        primary = <button type="button" className="tws-go" data-tws="primary" onClick={flow.door.open}>{flow.door.label}</button>;
      }
      progress = !total ? null : `${cur + 1} of ${t.kind === "quiet" && !A.act ? "a few" : total}`;
      back = cur > 0 && !logged ? <button type="button" className="tws-sb tws-back" data-tws="back" onClick={() => setQi(cur - 1)}>← Back</button> : null;
    }
    /* v54 (D4–D9): a "Fill in what you sent" batch is its own desk — the band, the view switch and two views */
    /* To-do housekeeping v1 — a batch of one (its row names its agent) is the same desk */
    const oneGap = !!sel && sel.kind === "other" && !!sel.query && (sel.item.card.taskType === "materials_unrecorded" || sel.item.card.taskType === "materials_unrecorded_bulk");
    const isBatch = !!sel && (sel.kind === "batch" && (sel.batch?.length ?? 0) > 0) || oneGap;
    /* ⚠️ a dev-only review aid trims the batch (lib/todoBatchReviewAid); gated HERE so production never reaches it */
    const cap = import.meta.env.MODE !== "production" ? devBatchCap() : null;
    const bFull = oneGap ? [{ queryId: sel.query!.id, agentId: sel.agent?.id ?? sel.query!.agentId }] : sel?.batch ?? [];
    const bQueue = isBatch ? (cap ? bFull.slice(0, cap) : bFull) : [];
    const batchViewNow: BatchView = batchView ?? openingView(bQueue.length, savedBatchView);
    /* To-do desks v1 · 1.2 — THE OTHER WAYS OUT ARE THE FOOTER'S, by desk (the step card holds only the steps): a nudge can be
       closed or given longer (no Snooze); a gone-quiet query can be nudged instead, unless the agent's policy is no reply
       means no (as the query card, v169.1.1) — a nudge switched to closing always has its way back; a send can be
       withdrawn or snoozed; an offer has none (it needs an answer; "Still deciding" is its hold); your own task can be
       deleted or snoozed. Housekeeping and every other desk keep the footer they had. */
    const snoozeExit: DeskExit = { k: "snooze", label: "Snooze", icon: EXIT_ICON.clock, title: "Snooze (S)", go: (el) => setPop(pop?.kind === "snooze" ? null : { kind: "snooze", opener: el }) };
    const exits: DeskExit[] | null = nd && noDismiss(t) ? [{ k: "close", label: "Close it", icon: EXIT_ICON.close, go: () => switchWay("close", "close") },
        ...(limitFor(t).ceiling >= 7 ? [{ k: "longer", label: "Give it longer", icon: EXIT_ICON.clock, go: () => switchWay("close", "wait") }] : [])]
      : cAns && noDismiss(t) ? (t.kind === "quiet" && quietFacts(t).nrmn ? [] : [{ k: "nudge", label: `Nudge ${t.first} instead`, icon: EXIT_ICON.nudge, go: () => switchWay("nudge") }])
      : jSend && t.query ? [{ k: "withdraw", label: "Withdraw it", icon: EXIT_ICON.close, go: () => openQueryDrawer({ mode: "close", queryId: t.query!.id, preset: { closeWhy: "withdraw" } } as never) }, snoozeExit]
      : jOffer ? []
      : own ? [
        /* v1.1 · ruling 4 — Edit opens the task's editor in place; while it is open the same button reads Done */
        ...(heldSendDoor(t.userTask) ? [] : [A.ownEdit === true
          ? { k: "edit", label: "Done", icon: EXIT_ICON.done, go: () => setA((a) => ({ ...a, ownEdit: false })) }
          : { k: "edit", label: "Edit", icon: EXIT_ICON.pencil, go: () => setA((a) => ({ ...a, ownEdit: true })) }]),
        { k: "delete", label: "Delete it", icon: EXIT_ICON.trash, title: "Delete (D)", go: (el) => setPop(pop?.kind === "dismiss" ? null : { kind: "dismiss", opener: el }) }, snoozeExit]
      /* 2.6 — housekeeping: the same footer, Snooze and "I don't know" (per gap, nudge-or-close v1) as words with their icon */
      : houseUnknown(t) ? [snoozeExit, { k: "unknown", label: "I don’t know", icon: EXIT_ICON.unsure, title: "I don’t know (D)", go: () => void doUnknown(t) }]
      : null;
    const footBtns = exits ? <DeskExits exits={exits} refs={{ snooze: snzRef, delete: disRef }} /> : (
      <>
          <button ref={snzRef} type="button" className="tws-sb" aria-label="Snooze" title="Snooze (S)" aria-expanded={pop?.kind === "snooze"} onClick={(e) => setPop(pop?.kind === "snooze" ? null : { kind: "snooze", opener: e.currentTarget })}>{ZZ}<span>Snooze</span><kbd>S</kbd></button>
          {houseUnknown(t) ? <button type="button" className="tws-sb" data-tws="unknown" title="I don’t know (D)" onClick={() => void doUnknown(t)}>{DIS}<span>I don’t know</span><kbd>D</kbd></button>
            : noDismiss(t) ? null : <button ref={disRef} type="button" className="tws-sb" aria-label={own ? "Delete" : "Dismiss"} title={own ? "Delete (D)" : "Dismiss (D)"} aria-expanded={pop?.kind === "dismiss"} onClick={(e) => setPop(pop?.kind === "dismiss" ? null : { kind: "dismiss", opener: e.currentTarget })}>{DIS}<span>{own ? "Delete" : "Dismiss"}</span><kbd>D</kbd></button>}
      </>
    );
    const foot = (
      <div className="tws-wf" data-tws="footer" data-over={over ? "" : undefined} data-twn-foot={nd || jSend || jOffer || cAns || askT ? "" : undefined}>
        {footBtns}
        <span className="tws-sp" />
        {progress ? <em className="tws-prog" data-tws="progress">{progress}</em> : null}
        {back}
        {stepsToGo(left) ? <em className="tj-left" data-tj="left">{stepsToGo(left)}</em>
          : readyToLog ? <em className="tj-left" data-tj="left" data-tdx="ready">Ready to log</em> : null}
        {primary}
      </div>
    );

    return (
      /* To-do journeys v1 · Phase 2 — THE STAGE THREAD (lib/todoDeskParts): the query's stage colour under the navy bar
         and at the top of the card column's ground; none for an own task or housekeeping. A task opened from the list
         eases in from the list's side (`data-tj-in`); one opened from "Where to start" keeps arrival v1's fade. */
      <div key={t.key} className="tws-wsx tws-in" data-tws="desk" data-twa-fade={fadeKey === view.key ? "" : undefined} data-tj-in={fadeKey === view.key ? undefined : ""}
        data-tsv-open="1"
        data-tj-thread={thread ? "" : undefined} data-tdx-stage={deskStage ?? undefined} data-phase={held?.task.key === t.key ? held.phase : undefined}
        style={{ containerType: "inline-size", ...(threadVars(thread) ?? {}) } as React.CSSProperties}>
        {isBatch ? (
          <WsBatch54 key={sel.key} queue={bQueue} queries={queries} agents={agents} wordCount={ms?.wordCount ?? null}
            view={batchViewNow} onView={pickBatchView} updateQuery={(id, patch) => db.updateQuery(id, patch)} flash={flash}
            onFocus={setBatchFocus} footLeft={footBtns} colRef={setWqEl} over={over}
            onDrained={() => setFillHold(null)}
            onHold={() => setFillHold((h) => h ?? { task: sel, next: nextAfterSeq(sel) })}
            onAllSaved={(n, undo) => { const w = fillDone(n); setToast(null); raiseSuccess(sel, { stamp: "Done", on: today, line: w.line, sub: w.sub }, HOUSE, undo, { next: (fillHold ?? { next: nextAfterSeq(sel) }).next, stay: true }); }}
            success={corner && corner.key === sel.key ? <WsSuccess key={corner.key} {...corner.words} ground={corner.ground} origin={corner.origin} nextLabel={corner.nextLabel} onNext={cornerOn} onUndo={() => void cornerUndo()} /> : null}
            card={(() => { const fq = queries.find((q) => q.id === batchFocus) ?? t.query ?? null; const fa = fq ? agents.find((x) => x.id === fq.agentId) ?? null : null; return fq ? (
              <ScaledCard kind="query" focusKey={`${fq.id}|batch`} label="Open the full query card ↗" onOpen={() => openQueryPanel(fq.id, "other")}>
                <PreviewQueryCard q={fq} row={cardRows.get(fq.id) ?? null} agent={fa} queries={queries} manuscripts={manuscripts} manuscript={manuscripts.find((m) => m.id === fq.manuscriptId) ?? null} packages={packages} log={qLog} draft={null} nowMs={now} quietWeeks={quietWeeks} free={cardFree} mode="plain" agents={agents} activities={activities} />
              </ScaledCard>
            ) : null; })()} />
        ) : (
          <>
          <div className="tws-wh" data-band={band}>
            <h2 data-tws="desk-title">{t.kind === "batch" && bCur ? `${t.first} · ${bRemaining.indexOf(bCur) + 1} of ${bRemaining.length}`
              : noDismiss(t) && jWay ? nudgeOrCloseTitle(reKind(t)!.kind as "nudge" | "quiet", t.first) : t.kind === "own" ? "Your task" : t.title}</h2>
            {meta ? <span className="tws-m">{t.kind === "batch" ? t.agency || meta : meta}</span> : null}
            <span className="tws-sp" />
            {/* Tasks overview v1 · Part C (`.posn`): the task's place in the list, "{i} of {n}", before the days chip */}
            {seqPos >= 0 ? <span className="tws-posn" data-tws="pos"><i>{seqPos + 1}</i> of <i>{seq.length}</i></span> : null}
            {chip ? <span className="tws-dchip" data-late={chip.late ? "" : undefined}><b>{chip.b}</b>{chip.s ? ` ${chip.s}` : ""}</span> : null}
            <button type="button" className="tws-wb" aria-label="Previous task (K)" title="Previous (K)" onClick={() => move(-1)}>‹</button>
            <button type="button" className="tws-wb" aria-label="Next task (J)" title="Next (J)" onClick={() => move(1)}>›</button>
            {/* To-do holding state v1 — the cross: closes the task, back to the holding state (as Esc, the title, the tab) */}
            <button type="button" className="tws-wb twh-x" data-tws="close-task" aria-label="Close this task" title="Close this task (Esc)" onClick={closeTask}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div className="tws-wbody">
            <div className="tws-wcol" data-tws="qcol">
              <div key="desk" className="tws-wq" ref={setWqEl} data-tws="questions">{main}{t.kind === "batch" && bRemaining.length > 1 && !held ? (
                <div className="tws-skip"><button type="button" className="tws-lnk" data-tws="skip" onClick={skipOne}>Skip this one</button></div>
              ) : null}</div>
              {foot}
            </div>
            {side}
            {/* v1.1 · Phase 3: the success screen takes the desk below the navy bar (both columns), never the list */}
            {corner && corner.key === t.key ? <WsSuccess key={corner.key} {...corner.words} ground={corner.ground} origin={corner.origin} nextLabel={corner.nextLabel}
              onNext={cornerOn} onUndo={() => void cornerUndo()} /> : null}
          </div>
          </>
        )}
        {pop?.kind === "snooze" ? <SnoozePop t={t} today={today} limit={limitFor(t)} opener={pop.opener} onClose={() => setPop(null)} onSnooze={(d, u) => void doSnooze(t, d, u)} /> : null}
        {pop?.kind === "dismiss" ? (
          <DismissPop t={t} ruleWord={(() => { const r = (t.item.card as BoardCard & { sweepRule?: string }).sweepRule; return r && r in RULE_PLAIN ? RULE_PLAIN[r] : null; })()}
            opener={pop.opener} onClose={() => setPop(null)} onSnoozeInstead={() => setPop({ kind: "snooze", opener: snzRef.current })} onChoose={(c) => void doDismiss(t, c)} />
        ) : null}
      </div>
    );
  })();

  /* the list as the tray draws it: in its column, or (v1.2 · Phase 4, `over`) opened over the desk below the breakpoint */
  const fullTray = (over: boolean) => (
            <aside className="tws-tray" data-tws="tray" aria-label="Your tasks" data-tj={over ? "list-over" : undefined}
              role={over ? "dialog" : undefined} aria-modal={over ? false : undefined}>
              <div className="tws55-th">
                <WsTrayHead55 tab={tab} onTab={(t) => { tabTo(t); setMenuState(false); }} todo={loaded ? all.length + suLeft.length : null}
                  done={loaded ? clearedN : null}
                  searching={searching} q={filters.q} onQ={(q) => setFilters((f) => ({ ...f, q }))} onOpenSearch={openSearch} onCloseSearch={closeSearch}
                  onCollapse={over || foldArrow ? () => (over ? closeOver() : setSlim(true)) : undefined}
                  /* To-do denser list v1 — Group is an icon in the tabs row (the breakdown bar and the "Group:" row are gone) */
                  group={tab === "todo" ? (
                    <WsGroupIcon open={menu} onOpen={setMenu} grouping={grouping} onGroup={(g) => { tabTo("todo"); setGrouping(g); }} groupings={WS_GROUPINGS} btnRef={filtRef}
                      extra={<button type="button" className="tws-mlink" data-tws="tags-open" onClick={() => { setMenuState(false); setTagsOpen(true); }}>Manage your tags</button>} />
                  ) : null} />
                {!loaded && load.still ? <TrayStill /> : null}
              </div>
              <div className="tws-tl" data-tws="list">{trayBody}</div>
              {/* To-do workspace v2 · A3 — the two buttons pinned to the foot of the list, on every tab; the list scrolls
                  behind them */}
              <div className="tw2-foot" data-tw2="foot">
                <button type="button" className="tw2-fb" data-tw2="add-task" onClick={(e) => openAddFrom("task", e.currentTarget)}>+ Add task</button>
                <button type="button" className="tw2-fb" data-tw2="make-note" onClick={(e) => openAddFrom("note", e.currentTarget)}>+ Make note</button>
              </div>
            </aside>
  );

  return (
    <div ref={rootRef} className="tws-root" data-tws="root">
      <WorkspacePageGrid className="tws-wpg" scrollLabel="To-do list" masthead={null}>
        <div className="tws tws56" data-tws="page" data-tj-fold={foldOn ? "" : undefined}>
          {/* To-do journeys v1 · Phase 5: the full-screen moment, inside the page so it reads the page's tokens */}
          {signed ? <WsSigned first={signed.first} on={signed.on} userFirst={userFirst} others={signed.others} onBack={signedBack} onUndo={() => void signedUndo()} /> : null}
          {/* Tasks overview v1 · Part B — THE PLAIN HEADER (Corkboard v17: TasksPlainHeader, the Tasks pages' shared one).
              To-do workspace v2 · A1–A3: the title alone (`tph--solo`), as wide as the list column, at every height: no
              count line, no "+ Add a task" (the list's foot has the buttons); the desk rises beside it (todoWorkspace2.css).
              `data-tws="header"` keeps the narrow fold (todoJourneys.css) folding it while a task is open. */}
          <TasksPlainHeader title="To-do list" className="tws-phd tph--solo" titleRef={titleRef}
            attrs={{ "data-tws": "header", ...(selKey ? { "data-tph-close": "" } : {}) }} />

          {/* To-do load v1 — the workspace is always drawn: while loading it carries aria-busy and one polite message, and a
              failed read shows in the tray (R7), never "Nothing to do yet." (overnight fixes v1, Part 2) */}
          <span className="twl-live" role="status" aria-live="polite" data-twl="live">{loaded || load.phase === "failed" ? "" : LOAD_WORDS.live}</span>
          <div ref={wsRef} className="tws-ws" data-tws="workspace" data-slim={fold === "strip" ? "" : undefined} data-rail={fold === "rail" ? "" : undefined} data-tj-deskrail={deskRail ? "" : undefined}
            data-twr-ease={railEase.current ? "" : undefined} aria-busy={loaded ? undefined : true} data-twl-phase={load.phase} data-twl-enter={load.entering ? "" : undefined}>
            {fold === "rail" ? (
              <WsRail sections={loaded ? catSections : []} glyph={avatar} expandIcon={SVG_EXPAND}
                onUnfold={() => { if (order[0]) openFromStart(order[0].key); }} firstKey={order[0]?.key ?? null} onOpen={openFromStart}
                desk={deskRail ? { current: sel?.group ?? null, expanded: !!listOver,
                  onUnfold: (el) => (listOver ? closeOver() : openOver(el)), onGroup: (id, el) => openOver(el, id) } : undefined} />
            ) : fold === "strip" ? (
              /* Tasks overview v1.1 — THE LIST FOLDED, ON THE WIDE PAGE, IS THE RAIL (it was v55's 64px strip of four
                 unlabelled counts, which left out Your tasks): every pile with something in it, its count on its disc and
                 its label under it; the open task's pile on a white tile. » unfolds the list; a pile unfolds it at that pile. */
              <WsRail sections={loaded ? catSections : []} glyph={avatar} expandIcon={SVG_EXPAND} onUnfold={() => setSlim(false)} onOpen={() => {}}
                desk={{ current: sel?.group ?? null, expanded: false, onUnfold: () => setSlim(false),
                  onGroup: (id) => { setSlim(false); window.setTimeout(() => jump(id), UNFOLD_MS + 40); } }} />
            ) : (
            fullTray(false)
            )}
            {/* v1.2 · Phase 4: below the breakpoint, the full list over the desk, anchored to the workspace's left edge at its
                normal width; the desk dimmed behind it; a click outside folds it back */}
            {deskRail && listOver ? <><div className="tj-scrim" data-tj="scrim" aria-hidden="true" onClick={closeOver} />{fullTray(true)}</> : null}
            <section className="tws-desk" data-tws="desk-col">{desk}
              {mile ? (
                <div className="tws-mile" data-tws="milestone" role="status">
                  <div><span className="tws-mph" data-art="hawk" aria-hidden="true" /><h2>{mile.head}</h2>{mile.msg ? <p>{mile.msg}</p> : null}
                    <button type="button" className="tws-mbtn" data-tws="milestone-go" onClick={() => setMile(null)}>{mile.btn}</button></div>
                </div>
              ) : null}
            </section>
          </div>
        </div>
      </WorkspacePageGrid>
      {/* Tasks overview v1 · Part D — "Thought of something else?": only where it fits whole, 48px clear of the workspace
          and 32px clear of the window's foot (`thoughtAt`), placed by measurement, never by a constant offset */}
      {thoughtAt ? (
        <div ref={thoughtRef} className="tws-layer tws-thw" data-tws="thought-wrap" style={{ left: thoughtAt.left, top: thoughtAt.top, width: thoughtAt.width }}>
          <WsThought today={today} todayYmd={todayYmd}
            onTask={(text, dueDate) => addUserTask({ text, dueDate })}
            onNote={(text) => addUserTask({ text })}
            onUndo={(id) => deleteUserTask(id)}
            onAdded={markAdded} />
        </div>
      ) : null}
      {offPop && offRows.length ? <SwitchedOffPop rows={offRows} opener={offPop} onClose={() => setOffPop(null)} onTurnOn={(r) => void turnOn(r)} /> : null}
      {tagsOpen && filtRef.current ? (
        <AnchoredPanel anchor={filtRef.current} ariaLabel="Tags" variant="panel" onClose={(back) => { setTagsOpen(false); if (back) filtRef.current?.focus(); }}>
          <TagsPane />
        </AnchoredPanel>
      ) : null}
      {clipPop && flow?.draft.sent && flow.draft.sent.length > 1 ? (
        <div className="tws-layer tws-clippop" role="tooltip" data-tws="clip-pop"
          style={{ left: Math.max(8, Math.min(clipPop.x - 110, window.innerWidth - 228)), top: Math.min(clipPop.y + 8, window.innerHeight - 140) }}>
          {flow.draft.sent.map((x) => <span key={x}>{x}</span>)}{flow.draft.version ? <span className="tws-cpv">{flow.draft.version}</span> : null}
        </div>
      ) : null}
      {/* To-do workspace v2 · B — the add drawer (on the built HalfDrawer, portalled) and its confirmation */}
      <WsAddDrawer open={addOpen} draft={addDraft} setDraft={setAddDraft} today={today} onClose={() => setAddOpen(false)} onSubmit={submitAdd} />
      {addSaid ? (
        <div key={addSaid.id} className="tws-layer tw2-snack" role="status" data-tw2="said" style={{ left: addSaid.at.left, bottom: addSaid.at.bottom }}>
          {STAMP}
          <span><b>{addSaid.text}</b>{addSaid.tail}</span>
          <button type="button" data-tw2="undo" onClick={() => { void addSaid.undo().catch(() => flash("Couldn’t undo that.")); }}>Undo</button>
        </div>
      ) : null}
      {toast ? (
        <div key={toast.id} className="tws-layer tws-toast" role="status" data-tws="toast" data-snack={toast.sub ? "" : undefined}>
          {toast.sub ? <span className="tws-snt" aria-hidden="true">{TICK}</span> : null}
          <span>{toast.msg}{toast.sub ? <small data-tws="snack-sub"> · {toast.sub}</small> : null}</span>
          {toast.undo ? <button type="button" data-tws="undo" onClick={async () => { const u = toast.undo!; setToast(null); try { await u(); } catch { flash("Couldn’t undo that."); } }}>Undo</button> : null}
          {toast.sub ? <span className="tws-snbar" aria-hidden="true"><i /></span> : null}
        </div>
      ) : null}
    </div>
  );
};

/** + Add a task: the words, a date, and notes. No "task or note" question: a task always has a date.
 *  Exported for the Corkboard's "Add a task" (Corkboard v2), which hosts THIS form rather than a copy. */
export const AddTask: React.FC<{ today: Date; onCancel: () => void; onAdd: (text: string, due: string, detail: string) => Promise<void> }> = ({ today, onCancel, onAdd }) => {
  const [text, setText] = useState("");
  const [due, setDue] = useState<string | null>(null);
  const [cal, setCal] = useState(false);
  const [notes, setNotes] = useState("");
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const opts: [string, string][] = [["Today", ymd(today)], ["Tomorrow", ymd(addDays(today, 1))], ["Next week", ymd(addDays(today, ((8 - today.getDay()) % 7) || 7))]];
  useEscapeLayer(true, onCancel, ESC_LEVEL.page);
  const ready = text.trim().length > 0 && !!due;
  return (
    <div className="tws-wsx" data-tws="add">
      <div className="tws-wh" data-band="yours"><h2>A new task</h2></div>
      <div className="tws-addcard">
        <input className="tws-newt" autoFocus placeholder="What do you need to do?" value={text} onChange={(e) => setText(e.target.value)} aria-label="What do you need to do" />
        <span className="tws-lbl">When’s it due?</span>
        <div className="tws-opts" role="radiogroup" aria-label="When it’s due">
          {opts.map(([l, v]) => <button key={l} type="button" role="radio" aria-checked={due === v && !cal} onClick={() => { setCal(false); setDue(v); }}>{l}</button>)}
          <button type="button" role="radio" aria-checked={cal} onClick={() => setCal(true)}>{cal && due ? fmt(dayFromYmd(due)) : "A date…"}</button>
        </div>
        {cal ? <div style={{ marginTop: 10 }}><DatePick value={due ? dayFromYmd(due) : addDays(today, 1)} today={addDays(today, -1)} dir="future" onPick={(d) => setDue(ymd(d))} /></div> : null}
        <span className="tws-lbl">Notes <i style={{ fontWeight: 400 }}>· optional</i></span>
        <textarea className="tws-ta" placeholder="Anything to remember" value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Notes" />
      </div>
      <div className="tws-wf">
        <button type="button" className="tws-sb" onClick={onCancel}>Cancel</button>
        <span className="tws-sp" />
        <button type="button" className="tws-go" disabled={!ready} onClick={() => void onAdd(text.trim(), due!, notes.trim())}>Add to your tray →</button>
      </div>
    </div>
  );
};
