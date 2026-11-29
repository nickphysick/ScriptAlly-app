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
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { WorkspacePageGrid } from "../../shell/WorkspacePageGrid";
import { useScriptAllyDb } from "../../../lib/db";
import type { BoardCard } from "../../../lib/todoBoard";
import {
  NO_WS_FILTERS, WS_GROUPINGS, WS_GROUPS, breakdownOf, deskChip, mentorLine, passes, milestoneFor, stageVars, trayFigure, wsSections, wsStage,
  type DoneRow, type WsFilters, type WsGrouping, type WsTask,
} from "../../../lib/todoWs";
import { RULE_OFF_WORDS, RULE_TITLE, RULE_PLAIN, type SetAsideItem } from "../../../lib/taskSettings";
import { openQueryPanel } from "../../../lib/queryPanelStore";
import { openAgentCard } from "../../../lib/agentCardStore";
import { openQueryDrawer } from "../../../lib/queryActions/drawerStore";
import { heldSendDoor } from "../../../lib/queryActions/journeyCreated";
import { ESC_LEVEL, escapeDepth, useEscapeLayer } from "../../../lib/escapeStack";
import { SHORTCUTS, isEditableTarget, matchesShortcut, modalOpen } from "../../../lib/shortcuts";
import { TODO_OPEN_TASK_KEY } from "../../../lib/corkboard";
import { TODO_OPEN_COMPOSER } from "../../../lib/todoRoutes";
import { MON, addDays, dayDiff, fmt } from "../../../lib/queryActions/dates";
import { QueryStatus, type UserTask } from "../../../types";
import { type Answers, type Flow, type FlowDone } from "./wsFlows";
import { useWsCore, useWsBatch } from "./useWsCore";
import { DatePick, DeskTiles, DIS, FORM, QUIET_MARK, TICK, ZZ, dayFromYmd } from "./WsControls";
import { NUDGE_MARK } from "../../queries/centre/QcBubble152";
import { PreviewAgentCard, PreviewQueryCard, ScaledCard, useQueryLog } from "./WsPreview";
import { stampedCardRows } from "../../queries/centre/qcCardView";
import { quietWeeksOf } from "../../../lib/queryState";
import { packagesUnlocked } from "../../../lib/entitlements";
import { DismissPop, SnoozePop, SwitchedOffPop, type DismissChoice } from "./WsPops";
import { OwnEmptySide, WsOwnTask } from "./WsOwnTask";
import { StatusDot } from "../../StatusDot";
import { AnchoredPanel } from "../AnchoredPanel";
import TagsPane from "../TagsSheet";
import "./todoWs.css";
import "./todoWs54.css";
import { WsHeader56 } from "./WsHeader56";
import { useTodoLoad, TrayOutline, TrayStill, TrayFailed, DeskOutline, RunOutline, LOAD_WORDS } from "./WsLoading";
import { loadHoldFor } from "../../../lib/todoLoad";
import { useLoadFailure } from "../../notes/useLoadFailure";
import { WsSlim56 } from "./WsSlim56";
import { WsBatch54 } from "./WsBatch54";
import { openingView, type BatchView } from "../../../lib/todoBatch54";
import { devBatchCap } from "../../../lib/todoBatchReviewAid";
import "./todoWs55.css";
import "./todoWs57.css";
import "./todoWs58.css";
import { WsTrayHead55, SVG_EXPAND } from "./WsTrayHead55";
import { filterLine, stripCounts } from "../../../lib/todoTrayHead55";
import { escGoesBack, shortDate, wayBackShown } from "../../../lib/todoNudgeDesk";
import { aheadSteps, asksLine, deskMode, tuckFigure, rememberTodoTask, rememberedTodoTask, selectedTask, storedAsks, todoTaskScope } from "../../../lib/todoArrival";
import { CJ_SPECS } from "../../queries/centre/cardJourneySpecs";
import { cardJourneyHosted } from "../../../lib/queryPanelStore";
import { byEventOrder, getActivityTime } from "../../../lib/queryDerivation";
import { activeManuscriptOf } from "../../../lib/events";
import { STAGE_REPLAY_EVENT } from "../../shell/BarSwitcher";
import { WsRunThrough, type RunLight } from "./WsRunThrough";
import { WsRail } from "./WsRail";
import { WsCorner } from "./WsCorner";
import { WsNudgeDesk } from "./WsNudgeDesk";
import "./todoArrival.css";
import "./todoNudgeDesk.css";
import "./todoStart.css";

const MENTOR = "/images/todo/mentor.webp";
/** To-do nudge desk v1: the way back's overview mark (four squares) */
const OVERVIEW = <svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.5" y="2.5" width="5.5" height="5.5" rx="1.5" /><rect x="10" y="2.5" width="5.5" height="5.5" rx="1.5" /><rect x="2.5" y="10" width="5.5" height="5.5" rx="1.5" /><rect x="10" y="10" width="5.5" height="5.5" rx="1.5" /></svg>;
const HOUR = "/images/todo/hour.webp";
/** the row is brought into the tray's own view; never scrollIntoView, which would scroll the page too */
function revealRow(key: string): void {
  const r = document.querySelector<HTMLElement>(`.tws [data-tws-row="${CSS.escape(key)}"]`);
  const list = r?.closest<HTMLElement>(".tws-tl");
  if (!r || !list) return;
  const top = r.offsetTop - list.offsetTop, bot = top + r.offsetHeight;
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


const initialsOf = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] ?? "").slice(0, 2)).toUpperCase() || "··"; };
const dayWord = (ms: number, today: Date): string => {
  const d = new Date(ms); const n = dayDiff(new Date(d.getFullYear(), d.getMonth(), d.getDate()), today);
  return n === 0 ? "Today" : n === -1 ? "Yesterday" : `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
};

const dayIsoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** the check step's day words: Today, Yesterday, Tomorrow, else "31 Jan" */
const whenWord3 = (d: Date, today: Date): string => { const n = dayDiff(d, today); return n === 0 ? "Today" : n === -1 ? "Yesterday" : n === 1 ? "Tomorrow" : fmt(d); };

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
interface Corner { key: string; first: string; next: string; nextKey: string | null; nextFirst: string | null; undo: (() => Promise<void>) | null }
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
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 60000); return () => window.clearInterval(id); }, []);
  /* To-do on the phone v1, Phase A: the workspace's brain is useWsCore, shared with the phone (moved, unchanged) */
  const core = useWsCore(now);
  const { today, todayYmd, hkGroups: _hk, all: liveAll, quietFacts, limitFor, snoozeTask, openCard, snoozed, doneRows, asideTitle, offRows } = core;
  void _hk;

  /* v53 (D10): while a logged task is stamped and slides out it stays in the tray (the save has already taken it off
     the live board); the counts tick over once it has gone */
  const [held, setHeld] = useState<Held | null>(null);
  const [mile, setMile] = useState<Mile | null>(null);
  const all = useMemo(() => (held && !liveAll.some((t) => t.key === held.task.key) ? [...liveAll, held.task] : liveAll), [liveAll, held]);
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
  const grouping: WsGrouping = groupingPick ?? (WS_GROUPINGS.some((g) => g.id === prefs?.trayGrouping) ? prefs!.trayGrouping! : "category");
  const [menu, setMenuState] = useState(false);
  /* v55 (D2): search turns the head's one line into a field */
  const [searching, setSearching] = useState(false);
  /* v53 (D4): Housekeeping starts folded — its header, its count and Quick fill; the header opens it */
  const [shut, setShut] = useState<ReadonlySet<string>>(() => new Set(["house"]));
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
  const visible = useMemo(() => all.filter((t) => passes(t, filters)), [all, filters]);
  const sections = useMemo(() => wsSections(visible, grouping), [visible, grouping]);
  const order = useMemo(() => sections.flatMap((s) => (shut.has(s.id) ? [] : s.tasks)), [sections, shut]);
  /* ⚠️ ONE COUNT (v51.1): the To do tab, the desk's "n/m" and the group headings all count the rows the tray holds —
     every group, Housekeeping's one-row-per-agent included, a collapsed group too. ‹ › still step only the open groups. */
  const seq = useMemo(() => sections.flatMap((s) => s.tasks), [sections]);
  useEscapeLayer(menu, () => setMenuState(false), ESC_LEVEL.page);
  const openSearch = () => { setTab("todo"); setMenuState(false); setSearching(true); };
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
  const sel = selectedTask(order, all, selKey);
  useEffect(() => { rememberTodoTask(arrScope, selKey); }, [arrScope, selKey]);
  const [A, setA] = useState<Answers>({});
  const [qi, setQi] = useState(0);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pop, setPop] = useState<{ kind: "snooze" | "dismiss"; opener: HTMLElement | null } | null>(null);
  /** v52 (7 Nov): "Tasks you've switched off", opened from the Done tab's foot or the Filters menu */
  const [offPop, setOffPop] = useState<HTMLElement | null>(null);
  const [linkPicking, setLinkPicking] = useState(false);
  /* v54 (D9): the batch's view this time round (null: the saved choice, else by size); the row whose card the side shows */
  const [batchView, setBatchView] = useState<BatchView | null>(null);
  const [batchFocus, setBatchFocus] = useState<string | null>(null);
  /* the batch row's place (v51.1): queries skipped this time round, and queries saved but not yet gone from the board */
  /* ⚠️ DECLARED ABOVE `go`, which resets its skips (moved to useWsBatch, unchanged) */
  const batch = useWsBatch(sel, selKey, setSelKey, all);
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
  const go = useCallback((key: string | null) => {
    if (cornerHold.current) { cornerHold.current = false; setHeld(null); }
    setCorner(null);
    setFadeKey(key && !selRef.current ? key : null);
    setNudgeOther(false);
    setSelKey(key); setA({}); setQi(0); setMile(null); setAdding(false); setPop(null); setLinkPicking(false); batch.resetSkip(); setBatchView(null); setBatchFocus(null);
    if (key) requestAnimationFrame(() => revealRow(key));
  }, []);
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
    const off = () => go(null);
    window.addEventListener(STAGE_REPLAY_EVENT, off);
    return () => window.removeEventListener(STAGE_REPLAY_EVENT, off);
  }, [go]);

  /* arrival: the Corkboard's "open this task", and "+ New task" from elsewhere */
  useEffect(() => {
    /* read once the board is in: the key is one-shot, so reading it before the tasks arrive would lose the task */
    if (location.pathname !== "/todo" || !loaded) return;
    let id: string | null = null, compose: string | null = null;
    try { id = sessionStorage.getItem(TODO_OPEN_TASK_KEY); compose = sessionStorage.getItem("sa.todoCompose"); } catch { /* private mode */ }
    try { sessionStorage.removeItem(TODO_OPEN_TASK_KEY); sessionStorage.removeItem("sa.todoCompose"); } catch { /* private mode */ }
    if (id) { const t = all.find((x) => x.userTask?.id === id || x.key === id); if (t) go(t.key); }
    if (compose) { setMile(null); setAdding(true); }
  }, [location.pathname, loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  /* To-do arrival v1 · Phase 3: is a task asked for — chosen already, or an arrival key waiting to be read? */
  const taskAsked = (): boolean => {
    if (selKey) return true;
    try { return !!sessionStorage.getItem(TODO_OPEN_TASK_KEY); } catch { return false; }
  };
  /* the shell's "+ Task" while already on /todo: an event, not the one-shot key (AppShell, TODO_OPEN_COMPOSER) */
  useEffect(() => {
    const on = () => { setMile(null); setAdding(true); };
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

  /* ── the scrollport's height, published for the workspace (never 100vh) ── */
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    const sc = root?.querySelector<HTMLElement>(".wpg-scroll");
    if (!root || !sc) return undefined;
    const put = () => { const h = sc.clientHeight; if (h > 0) root.style.setProperty("--tws-port", `${h}px`); };
    put();
    const ro = new ResizeObserver(put);
    ro.observe(sc);
    return () => ro.disconnect();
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

  const nextKeyAfter = (t: WsTask): string | null => { const i = order.findIndex((x) => x.key === t.key); return (order[i + 1] ?? order[i - 1])?.key ?? null; };

  const doSnooze = async (t: WsTask, days: number, until: Date) => {
    setPop(null);
    const next = nextKeyAfter(t);
    const undo = await snoozeTask(t, days);
    if (!undo) { flash("That task can’t be snoozed that far."); return; }
    go(next);
    flash(core.snoozeWords(t, until), async () => { await undo(); go(t.key); });
  };

  const openLinked = (u: UserTask) => {
    if (u.queryId) openQueryPanel(u.queryId, "other");
    else if (u.agentId) openAgentCard(u.agentId);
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
    if (w.toTodo) setTab("todo");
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
  const qLog = useQueryLog(currentUser?.id ?? null, (sel?.kind === "batch" ? batchFocus : null) ?? deskT?.query?.id ?? null);
  const linkLog = useQueryLog(currentUser?.id ?? null, deskT?.kind === "own" ? deskT.userTask?.queryId ?? null : null);
  const userFirst = (currentUser?.name ?? "").trim().split(/\s+/)[0] || "";
  const flow: Flow | null = useMemo(() => core.makeFlow(sel, deskT, A, setA, (m) => flash(m)),
    [sel, deskT, A, today, currentUser?.id, userFirst, queries, agents, manuscripts, activities, taskFlags]); // eslint-disable-line react-hooks/exhaustive-deps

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
      /* To-do start v2 · Phase 3 — THE CORNER CARD, on the nudge desk only: the nudge is saved as now, the button reads
         "Logged" and the new bubble lands in the card (the held stamp, unchanged), and the card rises in the corner. It
         replaces the snackbar and the milestone: its own Undo, then the next nudge (or Where to start after the last). */
      if (logNudge) {
        const i = order.findIndex((x) => x.key === t.key);
        const nextNudge = order.slice(i + 1).find((x) => x.kind === "nudge" && x.key !== t.key) ?? null;
        cornerHold.current = true;
        setHeld({ task: t, phase: "stamp" });
        setCorner({ key: t.key, first: t.first, next: shortDate(logNudge.then), nextKey: nextNudge?.key ?? null, nextFirst: nextNudge?.first ?? null, undo: d.undo ?? null });
        return;
      }
      finish(t, next, d, groupGone, listGone);
    } catch (e) {
      console.error("[to-do] the save failed", e);
      flash("Couldn’t save that. Nothing was changed.");
    } finally { setBusy(false); }
  };
  /* the corner card's ways out: on (Next, or 7 seconds), Undo (the save's own, and the task back where it was), Esc */
  const cornerOn = () => { const c = corner; go(c?.nextKey ?? null); };
  const cornerUndo = async () => {
    const c = corner;
    if (!c) return;
    setCorner(null);
    try { if (c.undo) await c.undo(); } catch { flash("Couldn’t undo that."); }
    cornerHold.current = false; setHeld(null);
    go(c.key);
  };
  useEscapeLayer(!!corner, () => setCorner(null), ESC_LEVEL.page);
  const ownDone = async (t: WsTask) => {
    const u = t.userTask;
    if (!u || busy || held) return;
    setBusy(true);
    const next = nextKeyAfter(t);
    const ms = milestoneFor(all, t);
    const groupGone = ms === "group", listGone = ms === "list";
    try {
      const undo = await core.ownDoneWrite(u);
      finish(t, next, { head: "Done.", msg: "", undo, snack: { msg: `Done: “${(u.text ?? "").trim() || "your task"}”`, sub: "it’s on your Done list" } }, groupGone, listGone);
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
      if (location.pathname !== "/todo" || isEditableTarget(e.target) || escapeDepth() > 0 || e.metaKey || e.ctrlKey || e.altKey) return;
      /* To-do nudge desk v1 · Phase 1 — Esc goes back to "Where to start" from an open task (a text field, a pop, a menu,
         a dialog or a journey keeps its own Esc: the checks above, and modalOpen) */
      /* To-do nudge desk v1 · Phase 2: 1, 2 and 3 pick the nudge desk's answers (no text field has focus: the guard above) */
      /* To-do nudge desk v2: only while step 2 is unlocked (step 1 confirmed); 3 opens Another day's picker */
      if (nd && nd.sent && tab === "todo" && !held && !adding && !pop && ["1", "2", "3"].includes(e.key)) {
        e.preventDefault();
        if (e.key === "3") setNudgeOther(true); else { setNudgeOther(false); nd.pick(e.key === "1" ? "today" : "yesterday"); }
        return;
      }
      if (escGoesBack({ key: e.key, selected: !!sel, held: !!held, adding, startShown: wayBackShown(all), modal: modalOpen() })) { e.preventDefault(); goBack(); return; }
      if (matchesShortcut(SHORTCUTS.todoDown, e) && tab === "todo") { e.preventDefault(); move(1); }
      else if (matchesShortcut(SHORTCUTS.todoUp, e) && tab === "todo") { e.preventDefault(); move(-1); }
      else if (matchesShortcut(SHORTCUTS.todoSearch, e)) { e.preventDefault(); openSearch(); }
      else if (matchesShortcut(SHORTCUTS.todoSnooze, e) && sel && !held && !adding) { e.preventDefault(); setPop({ kind: "snooze", opener: snzRef.current }); }
      else if (matchesShortcut(SHORTCUTS.todoDismiss, e) && sel && !held && !adding) { e.preventDefault(); setPop({ kind: "dismiss", opener: disRef.current }); }
      else if (matchesShortcut(SHORTCUTS.todoAdd, e)) { e.preventDefault(); setMile(null); setAdding(true); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  /* ── v53 (D2): the thin header names the page, and the book beside it only when the account has one (the tray spans
     every book, so a book's name over all of them would be false) ── */
  const statBook = manuscripts.length === 1 ? (manuscripts[0].title ?? "").trim() || null : null;
  /* ── v53 (D3): the breakdown bar reads the category groups the tray draws, so its counts are the groups' counts ── */
  /* v55 (D4): read off EVERY task, never the filtered view — a search or a filter narrows the list, never the counts */
  const catSections = useMemo(() => wsSections(all, "category"), [all]);
  const bd = useMemo(() => breakdownOf(catSections), [catSections]);
  /* To-do arrival v1: "Where to start" is on the desk (nothing open, something needs the writer); what it lights */
  const running = deskMode({ loaded, all, selected: !!sel }) === "run" && !adding;
  /* To-do nudge desk v1 · Phase 1: back to "Where to start" — nothing open, the visit's memory follows (its effect) */
  const goBack = () => { setRunLightState(null); go(null); };
  /* To-do start v2 · Phase 1 — THE LIST'S ONE FOLD, three states: open, the « strip (the writer's choice, saved), and the
     rail (while "Where to start" shows; also while the tasks load with no task asked for, so arrival never animates the
     list shut; a failed load opens the list, where Retry is). One grid column and one transition on `.tws-ws`. */
  /* ⚠️ THE RAIL NEEDS NO TASK CHOSEN (`selKey`), NOT MERELY NONE FOUND (`sel`). A save's local snapshot drops the task a
     moment before the desk holds it (Log it, Mark done) or moves on (Snooze, Dismiss); keyed on `sel`, the list folded
     to the rail for that render and came back remounted at its top. */
  const fold: "open" | "strip" | "rail" = (loaded ? running && !selKey : load.phase !== "failed" && !taskAsked()) ? "rail" : slim ? "strip" : "open";
  /* the unfold from the rail eases over 340ms (the « fold keeps its own 300ms): marked on the render that changes it */
  const railFrom = useRef(fold === "rail");
  const railEase = useRef(false);
  if ((fold === "rail") !== railFrom.current) { railEase.current = true; railFrom.current = fold === "rail"; }
  /* a door on "Where to start" (a pile, a disc, a rail group, Start, »): the task opens as arrival v1 opens it, and its
     row is brought into view again once the list has unfolded (it was measured at the narrow width) */
  const openFromStart = (key: string) => {
    setRunLightState(null); go(key);
    /* its group opens too (Housekeeping starts folded), so the open row is drawn and brought into view */
    const g = all.find((t) => t.key === key)?.group;
    if (g && shut.has(g)) setShut((x) => { const n = new Set(x); n.delete(g); return n; });
    /* a door unfolds the list, even where the writer keeps it as the « strip (for this visit; the saved choice is kept) */
    if (slim) setSlimPick(false);
    if (fold === "rail") window.setTimeout(() => revealRow(key), UNFOLD_MS + 40);
  };
  const [runLight, setRunLightState] = useState<RunLight>(null);
  const setRunLight = (l: RunLight) => setRunLightState(running ? l : null);
  const litNow: RunLight = running ? runLight : null;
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

  /* v56: the header's (and the slim bar's) "+ Add a task" — one action */
  const openAdd = () => { setMile(null); setAdding(true); };
  /* v56: settle the page on the pinned workspace (the header scrolled away), the page's own scroller to its end */
  const settle = () => {
    const sc = rootRef.current?.querySelector<HTMLElement>(".wpg-scroll");
    if (!sc) return;
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sc.scrollTo({ top: sc.scrollHeight - sc.clientHeight, behavior: reduce ? "auto" : "smooth" });
  };
  /* v54 (D1): "Quick fill" opens the "Fill in what you sent" batch (there is one: v51.1 folds every gap into it) */
  const quickFill = () => { setTab("todo"); go("materials-batch"); setBatchView("table"); };
  /* D9: a pick is remembered (todoPrefs.batchView, one leaf) and used from then on */
  const savedBatchView = (currentUser?.todoPrefs as { batchView?: BatchView } | undefined)?.batchView ?? null;
  const pickBatchView = (v: BatchView) => { setBatchView(v); void updateUserPaths({ "todoPrefs.batchView": v }).catch(() => flash("Couldn’t save that choice.")); };

  /* ── render: the tray ── */
  const toggleSet = <T,>(s: ReadonlySet<T>, v: T) => { const n = new Set(s); if (n.has(v)) n.delete(v); else n.add(v); return n; };
  /* v55 (D4): the filters (never the search, never the grouping) clear here; the line says what is showing */
  const clearFilters = () => setFilters((f) => ({ ...f, types: new Set(), whens: new Set() }));
  const fLine = filterLine(filters, visible.length, all.length);

  /**
   * v53 (D4): every row leads with its glyph — the query's status (StatusDot), a nudge's "!" ring, Gone quiet's dotted
   * ring, a form for housekeeping, a real tick for the writer's own task. To-do arrival v1: one drawing for the row and
   * the run-through's discs; a disc (`cls` given) carries its own stage colours, as the row carries them for its glyph.
   */
  const avatar = (t: WsTask, cls?: string) => {
    const glyph = t.kind === "nudge" ? NUDGE_MARK : t.kind === "quiet" ? QUIET_MARK
      : t.query ? <StatusDot status={t.query.status as QueryStatus} overrideSize={20} decorative /> : null;
    const k = t.kind === "own" ? "own" : t.group === "house" ? "form" : glyph ? "glyph" : undefined;
    const stage = cls ? wsStage(t) : null;
    return (
      <span className={cls ? `tws-av ${cls}` : "tws-av"} data-k={k} data-tws={cls ? undefined : "glyph"} aria-hidden="true"
        data-tws58-stage={stage ?? undefined} style={cls ? stageVars(stage, t.query?.status) as React.CSSProperties | undefined : undefined}>
        {k === "own" ? TICK : k === "form" ? FORM : glyph ?? initialsOf(t.agentName || t.title)}
      </span>
    );
  };
  const row = (t: WsTask) => {
    const fig = trayFigure(t, now);
    const on = !!sel && sel.key === t.key && !adding;
    const house = t.group === "house";
    /* v58: the query's stage, as custom properties the glyph's disc reads (none for an own task or housekeeping) */
    const stage = wsStage(t);
    /* To-do arrival v1: while "Where to start" shows, a row lights with its pile or its disc, and lights its disc */
    const runLit = litNow ? litNow.keys.has(t.key) : false;
    return (
      <div key={t.key} className="tws-ti" role="button" tabIndex={0} data-tws-row={t.key} data-kind={t.kind} aria-current={on ? "true" : undefined}
        data-tws58-stage={stage ?? undefined} style={stageVars(stage, t.query?.status) as React.CSSProperties | undefined}
        data-ticked={held?.task.key === t.key ? "" : undefined} data-leaving={held?.task.key === t.key && held.phase === "leave" ? "" : undefined}
        data-twa-lit={runLit ? "" : undefined}
        onMouseEnter={running ? () => setRunLight({ src: "task", key: t.key, group: t.group, keys: new Set([t.key]) }) : undefined}
        onMouseLeave={running ? () => setRunLight(null) : undefined}
        onClick={() => go(t.key)} onKeyDown={(e) => { if (e.key === "Enter") go(t.key); }} title={t.title}>
        {avatar(t)}
        <span className="tws-tx"><b>{t.title}</b><span>{t.kind === "own" ? "Your task" : t.agency || t.agentName || ""}</span></span>
        {house ? <span className="tws-qf" data-tws="quick-fill">Quick fill</span>
          /* To-do arrival v1 · Phase 5 — tucked at every width: "{n} days" on the first line, the rest of the words under it */
          : <span className="tws-du" data-tws="figure" data-late={fig?.late ? "" : undefined}>{fig ? (() => { const f = tuckFigure(fig); return (
              <><span className="tws-du1"><b>{f.n}</b>{f.unit ? <> <span>{f.unit}</span></> : null}</span>{f.rest ? <small>{f.rest}</small> : null}</>
            ); })() : null}</span>}
        <span className="tws-qact">
          <span role="button" tabIndex={0} aria-label={t.kind === "own" ? "Move it" : "Snooze"} title={t.kind === "own" ? "Move it" : "Snooze"}
            onClick={(e) => { e.stopPropagation(); go(t.key); setPop({ kind: "snooze", opener: e.currentTarget as HTMLElement }); }}>{ZZ}</span>
          <span role="button" tabIndex={0} aria-label={t.kind === "own" ? "Delete" : "Dismiss"} title={t.kind === "own" ? "Delete" : "Dismiss"}
            onClick={(e) => { e.stopPropagation(); go(t.key); setPop({ kind: "dismiss", opener: e.currentTarget as HTMLElement }); }}>{DIS}</span>
        </span>
      </div>
    );
  };

  /* ⚠️ DECLARED ABOVE trayBody, which reads it during render (an IIFE reading a later const is a TDZ that tsc cannot see) */
  const sectionsBody = (() => {
    if (!visible.length) return <p className="tws55-none" data-tws55="none">No tasks match. <button type="button" onClick={() => setFilters(NO_WS_FILTERS)}>Clear the filters</button></p>;
    return sections.map((s) => {
      if (!s.tasks.length && s.id !== "yours") return null;
      const isShut = shut.has(s.id);
      const house = s.id === "house" && !hkMore && s.tasks.length > 4;
      const rows = house ? s.tasks.slice(0, 4) : s.tasks;
      return (
        <React.Fragment key={s.id}>
          <div className="tws-gbw" data-tws-group={s.id}>
            <button type="button" className="tws-gb" data-band={s.band} aria-expanded={!isShut} onClick={() => setShut((x) => toggleSet(x, s.id))}>
              <b>{s.name}</b><em>{s.tasks.length}</em><span className="tws58-rule" data-tws58="rule" aria-hidden="true" /><span className="tws-cv" aria-hidden="true">⌄</span>
            </button>
            {/* v53 (D4): Housekeeping's Quick fill opens the group on its first task */}
            {s.id === "house" && s.tasks.length ? (
              <button type="button" className="tws-qfb" data-tws="quick-fill-group"
                onClick={() => { setShut((x) => { const n = new Set(x); n.delete("house"); return n; }); go(s.tasks[0].key); }}>Quick fill</button>
            ) : null}
          </div>
          {isShut ? null : (
            <>
              {rows.map(row)}
              {house ? <button type="button" className="tws-more" onClick={() => setHkMore(true)}>Show {s.tasks.length - 4} more</button> : null}
              {s.id === "yours" ? <button type="button" className="tws-addt" onClick={() => { setMile(null); setAdding(true); }}>+ Add a task</button> : null}
            </>
          )}
        </React.Fragment>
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
          <p className="tws-note">{clearedN ? <><b>{clearedN} cleared this week.</b> Anything you dismissed is here too, in case you change your mind.</> : "Nothing cleared yet this week."}</p>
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
          {offRows.length ? <button type="button" className="tws-offlink" data-tws="off-open" onClick={(e) => setOffPop(e.currentTarget)}>Tasks you’ve switched off ({offRows.length})</button> : null}
        </>
      );
    }
    if (!all.length) return <div className="tws-empty">Nothing to do yet.</div>;
    /* To-do nudge desk v1 · Phase 1 — THE WAY BACK: "Where to start", pinned above the first group, while it exists */
    return <>{wayBackShown(all) ? (
      <div className="tws-ti twn-back" role="button" tabIndex={0} data-twn="back" aria-current={running ? "true" : undefined}
        onClick={goBack} onKeyDown={(e) => { if (e.key === "Enter") goBack(); }} title="Where to start">
        <span className="tws-av" data-k="overview" aria-hidden="true">{OVERVIEW}</span>
        <span className="tws-tx"><b>Where to start</b><span>Your day at a glance</span></span>
        <kbd className="twn-kbd" aria-hidden="true">Esc</kbd>
      </div>
    ) : null}{sectionsBody}</>;
  })();
  /* ── render: the desk ── */
  const desk = (() => {
    /* B1: nor does the desk — no "Nothing to do yet", no "You're all caught up." before the tasks are in; its navy bar
       at once, the outline from 150ms (R2, R4) */
    /* To-do arrival v1 · Phase 3: with no task asked for (nothing chosen, no arrival key waiting) the page will open on
       "Where to start", so the outline takes the run-through's shape */
    if (!loaded) return taskAsked() ? <DeskOutline on={load.phase === "outline"} /> : <RunOutline on={load.phase === "outline"} />;
    if (adding) return <AddTask today={today} onCancel={() => setAdding(false)} onAdd={async (text, due, detail) => {
      /* the desk goes back at once; the new task is opened when it lands, unless another has been picked meanwhile
         (the write resolves when the server answers, which can be after the writer has moved on) */
      setAdding(false);
      const before = selRef.current;
      const id = await addUserTask({ text, dueDate: due, ...(detail ? { detail } : {}) });
      flash(`Added “${text}”.`);
      if (id && selRef.current === before) go(id);
    }} />;
    const mode = deskMode({ loaded, all, selected: !!sel });
    if (mode === "empty") {
      return (
        <div className="tws-wsx"><div className="tws-calm">
          <img src={MENTOR} alt="" />
          <div><h2>Nothing to do yet</h2><p>Tasks show up here when something needs doing. You pick one from the tray and finish it right here.</p>
            <div className="tws-bt"><button type="button" className="tws-btn" data-k="k" onClick={() => openQueryDrawer({ mode: "log" } as never)}>+ Log a query</button><button type="button" className="tws-btn" data-k="o" onClick={() => setAdding(true)}>+ Add a task</button></div></div>
        </div></div>
      );
    }
    /* To-do arrival v1: nothing open and something needs the writer — "Where to start", on the page (no desk card) */
    if (mode === "run") return <WsRunThrough key="run" now={new Date(now)} userFirst={userFirst} all={all} sections={catSections} first={order[0] ?? null}
      glyph={avatar} onOpen={openFromStart} lit={litNow} onLight={setRunLight} />;
    if (!sel) {
      return (
        <div className="tws-wsx"><div className="tws-calm">
          <img src={HOUR} alt="" />
          <div><h2>You’re all caught up.</h2><p>No agent is waiting on you and nothing needs a nudge.</p>
            <div className="tws-bt"><button type="button" className="tws-btn" data-k="o" onClick={() => setAdding(true)}>+ Add a task</button></div></div>
        </div></div>
      );
    }
    const t = deskT ?? sel;
    const chip = deskChip(t, now);
    /* v58 (phase 7): the hawk's bubble wears the task's query stage; a task with no query keeps the blush bubble */
    const deskStage = wsStage(t);
    const seqPos = seq.findIndex((x) => x.key === t.key);
    const band = t.group === "wait" ? "wait" : t.group;
    const meta = t.kind === "own" ? "Your task" : [t.agentName, t.agency && t.agency !== t.agentName ? t.agency : ""].filter(Boolean).join(" · ");
    const own = t.kind === "own" && t.userTask;
    const linked = own && (t.userTask!.queryId || t.userTask!.agentId);
    const linkQ = own && t.userTask!.queryId ? queries.find((q) => q.id === t.userTask!.queryId) ?? null : null;
    const linkA = own ? agents.find((a) => a.id === (t.userTask!.agentId ?? linkQ?.agentId)) ?? null : null;
    const steps = t.userTask?.steps ?? [];
    /* To-do arrival v1 · Phase 4: a door-only journey flow (desktop, the journey hosted) shows its steps ahead */
    const cjKind = t.query && (t.kind === "send" || t.kind === "rr") ? "send" as const : t.query && t.kind === "offer" ? "offer" as const : null;
    const ahead = !own && flow?.door && !flow.questions.length && !flow.commit && cjKind && cardJourneyHosted(cjKind)
      ? aheadSteps(CJ_SPECS[cjKind]?.stages({} as never, { othersN: 0 } as never) ?? [],
        { name: t.agentName || t.first, first: t.first },
        cjKind === "send" ? asksLine(t.first, storedAsks(t.query, [...qLog].map((r, i) => ({ r, k: { time: getActivityTime(r.date), id: String(r.id ?? ""), i } })).sort((a, b) => byEventOrder(a.k, b.k)).map((x) => x.r))) : null)
      : null;

    /* the questions column */
    let main: React.ReactNode;
    if (own) {
      const heldDoor = heldSendDoor(t.userTask);
      main = (
        <>
          {heldDoor
            /* Log a query v2.1 · Phase 4 — a query put on hold in Log a query: "I've sent it" opens Log a query at Sent with
               the agent chosen; logging it completes this task */
            ? <div className="tws-mnote" data-tws="held"><img src={MENTOR} alt="" /><p>Not sent yet. When it has gone, press “I’ve sent it” and log it.</p>
                <button type="button" className="tws-btn" data-k="k" data-tws="held-sent" onClick={() => openQueryDrawer(heldDoor)}>I’ve sent it</button></div>
            : <div className="tws-mnote"><img src={MENTOR} alt="" /><p>{steps.length ? "This one’s yours. Tick the steps off as you go, then mark it done." : "This one’s yours. Mark it done when it’s finished, or break it into steps if it’s a big one."}</p></div>}
          <WsOwnTask task={t.userTask!} today={today} agents={agents} queries={queries} picking={linkPicking} setPicking={setLinkPicking}
            titleOf={(id) => manuscripts.find((m) => m.id === id)?.title?.trim() || null}
            w={{ update: (f) => updateUserTask(t.userTask!.id, f), done: () => void ownDone(t), said: (m) => flash(m) }} />
        </>
      );
    } else if (flow && nd) {
      /* To-do nudge desk v1 · Phase 2 — a nudge is one step: the sentence and its three clean answers (no rail, no
         numbers, no check step); Log it in the footer runs the flow's own commit */
      main = <WsNudgeDesk t={t} nd={nd} today={today} stage={deskStage} otherOpen={nudgeOther} setOtherOpen={setNudgeOther} />;
    } else if (flow && ahead) {
      /* To-do arrival v1 · Phase 4 — STEPS AHEAD. A journey task on the desktop (Card journeys v1: a send, an R&R, an
         offer to answer) has nothing to answer on the desk; the desk lists the steps its journey will take, in the
         To-do's own rail, none answered here, with the journey's one button under them. The journey opens exactly as
         before (the same label, the same handler). */
      main = (
        <>
          <div className="tws-mnote" data-tws="hawk" data-tws58-stage={deskStage ?? undefined} style={stageVars(deskStage, t.query?.status) as React.CSSProperties | undefined}><img src={MENTOR} alt="" /><p>{mentorLine(t)}</p></div>
          <p className="twa-lead" data-twa="lead">{flow.door!.label} takes you through this, one step at a time:</p>
          <ol className="tws-rail twa-ahead" data-twa="ahead">
            {ahead.map((st, i) => (
              <li key={st.key} className="tws-st" data-st={st.done ? "done" : "todo"} data-twa-step={st.key}>
                <span className="tws-sn" aria-hidden="true">{st.done ? TICK : i + 1}</span>
                <div className="tws-sx"><span className="tws-sq">{st.strong ? <b>{st.strong}</b> : null}{st.text}</span>{st.sub ? <small className="twa-ssub" data-twa="asks">{st.sub}</small> : null}</div>
              </li>
            ))}
          </ol>
          <div className="twa-act"><button type="button" className="tws-go" data-tws="primary" data-twa="door" onClick={flow.door!.open}>{flow.door!.label}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></button></div>
        </>
      );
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
    const previewDraft = held ? flow?.draft ?? null : flow && Object.values(A).some((v) => v !== undefined) ? flow.draft : flow ? { section: flow.draft.section } : null;
    /* v53 (D8): typing dots while questions are open, the future card on the check step, the stamped card once logged */
    const cardMode: "typing" | "future" | "logged" | "plain" = held?.task.key === t.key ? "logged"
      /* To-do nudge desk v1: typing until a day is picked, then the future "You nudged" event, dated to that day */
      : nd ? (nd.picked ? "future" : "typing")
      : onCheck && flow?.draft.ghost ? "future" : flow?.commit && cur < qs.length ? "typing" : "plain";
    const previewFor = () => {
      if (own) {
        if (linkQ) return (
          <ScaledCard kind="query" focusKey={linkQ.id} label={`Open the full query card ↗`} onOpen={() => openLinked(t.userTask!)}>
            <PreviewQueryCard q={linkQ} row={cardRows.get(linkQ.id) ?? null} agent={linkA} queries={queries} manuscripts={manuscripts} manuscript={manuscripts.find((m) => m.id === linkQ.manuscriptId) ?? null} packages={packages} log={linkLog} draft={null} nowMs={now} quietWeeks={quietWeeks} free={cardFree} mode="plain" />
          </ScaledCard>
        );
        if (linkA) return (
          <ScaledCard kind="agent" focusKey={linkA.id} label="Open the full agent card ↗" onOpen={() => openLinked(t.userTask!)}>
            <PreviewAgentCard agent={linkA} queries={queries} activities={activities} agents={agents} manuscript={manuscripts[0] ?? null} manuscripts={manuscripts} personalGenres={currentUser?.personalGenres ?? []} draft={null} nowMs={now} />
          </ScaledCard>
        );
        return null;
      }
      if (t.kind === "fix" && t.agent) return (
        <ScaledCard kind="agent" focusKey={`${t.key}|${JSON.stringify(previewDraft?.agentPatch ?? {})}`} label="Open the full agent card ↗" onOpen={() => openCard(t)}>
          <PreviewAgentCard agent={t.agent} queries={queries} activities={activities} agents={agents} manuscript={ms} manuscripts={manuscripts} personalGenres={currentUser?.personalGenres ?? []} draft={previewDraft} nowMs={now} />
        </ScaledCard>
      );
      if (t.query) return (
        <ScaledCard kind="query" focusKey={`${t.key}|${cardMode}`} label="Open the full query card ↗" onOpen={() => openCard(t)}>
          <PreviewQueryCard q={t.query} row={cardRows.get(t.query.id) ?? null} agent={t.agent ?? null} queries={queries} manuscripts={manuscripts} manuscript={ms} packages={packages} log={qLog} draft={previewDraft} nowMs={now} quietWeeks={quietWeeks} free={cardFree}
            mode={cardMode} agents={agents} activities={activities} />
        </ScaledCard>
      );
      return null;
    };
    const side = own && !linked ? <div className="tws-wp"><div className="tws-wpl"><span>Linked card</span></div><OwnEmptySide onLink={() => setLinkPicking(true)} /></div>
      : (() => { const p = previewFor(); const fut = cardMode === "future" && !!t.query; return p ? (
        <div className="tws-wp" data-tws="side" data-future={fut ? "" : undefined} onMouseMove={clipHover} onMouseLeave={() => setClipPop(null)}>
          {own ? <div className="tws-wpl"><span>{`Linked: ${(linkA?.name || linkA?.agency || "").trim().split(/\s+/)[0]}’s ${linkQ ? "query" : "agent"} card`}</span></div> : null}
          {fut ? <p className="tws-flabel" data-tws="future-label">How {t.first}’s card will look once you log it</p> : null}
          {p}
        </div>
      ) : null; })();

    /* the footer (v52 Part C): the questions column's own. Snooze and Dismiss on the left; "n of m" and the ONE primary
       button on the right, always in this place — nothing advances until it is pressed */
    let primary: React.ReactNode = null;
    let progress: string | null = null;
    let back: React.ReactNode = null;
    if (own) {
      progress = steps.length ? `${steps.filter((x) => x.done).length} of ${steps.length} steps` : null;
      primary = <button type="button" className="tws-go" data-tws="primary" disabled={busy} onClick={() => void ownDone(t)}>{TICK}Mark done</button>;
    } else if (flow && nd) {
      /* To-do nudge desk v1: Snooze and Dismiss as now; Log it, disabled until a day is picked; no progress, no Back */
      primary = <button type="button" className="tws-go" data-tws="primary" data-log="" data-logged={logged ? "" : undefined} disabled={!nd.picked || busy || logged} onClick={() => void logIt()}>{logged ? <>{TICK}Logged</> : flow.verb ?? "Log it"}</button>;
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
      } else if (!qs.length && flow.door && !ahead) {
        /* (a journey task's button sits under its steps on the desk instead — one button for the one action) */
        primary = <button type="button" className="tws-go" data-tws="primary" onClick={flow.door.open}>{flow.door.label}</button>;
      }
      progress = !total ? null : `${cur + 1} of ${t.kind === "quiet" && !A.act ? "a few" : total}`;
      back = cur > 0 && !logged ? <button type="button" className="tws-sb tws-back" data-tws="back" onClick={() => setQi(cur - 1)}>← Back</button> : null;
    }
    /* v54 (D4–D9): a "Fill in what you sent" batch is its own desk — the band, the view switch and two views */
    const isBatch = sel.kind === "batch" && (sel.batch?.length ?? 0) > 1;
    /* ⚠️ a dev-only review aid trims the batch (lib/todoBatchReviewAid); gated HERE so production never reaches it */
    const cap = import.meta.env.MODE !== "production" ? devBatchCap() : null;
    const bQueue = isBatch ? (cap ? sel.batch!.slice(0, cap) : sel.batch!) : [];
    const batchViewNow: BatchView = batchView ?? openingView(bQueue.length, savedBatchView);
    const footBtns = (
      <>
          <button ref={snzRef} type="button" className="tws-sb" aria-label={own ? "Move it" : "Snooze"} title={own ? "Move it (S)" : "Snooze (S)"} aria-expanded={pop?.kind === "snooze"} onClick={(e) => setPop(pop?.kind === "snooze" ? null : { kind: "snooze", opener: e.currentTarget })}>{ZZ}<span>{own ? "Move it" : "Snooze"}</span><kbd>S</kbd></button>
          <button ref={disRef} type="button" className="tws-sb" aria-label={own ? "Delete" : "Dismiss"} title={own ? "Delete (D)" : "Dismiss (D)"} aria-expanded={pop?.kind === "dismiss"} onClick={(e) => setPop(pop?.kind === "dismiss" ? null : { kind: "dismiss", opener: e.currentTarget })}>{DIS}<span>{own ? "Delete" : "Dismiss"}</span><kbd>D</kbd></button>
      </>
    );
    const foot = (
      <div className="tws-wf" data-tws="footer" data-over={over ? "" : undefined} data-twn-foot={nd ? "" : undefined}>
        {footBtns}
        <span className="tws-sp" />
        {progress ? <em className="tws-prog" data-tws="progress">{progress}</em> : null}
        {back}
        {primary}
      </div>
    );

    return (
      <div key={t.key} className="tws-wsx tws-in" data-tws="desk" data-twa-fade={fadeKey === sel.key ? "" : undefined} data-phase={held?.task.key === t.key ? held.phase : undefined} style={{ containerType: "inline-size" } as React.CSSProperties}>
        {isBatch ? (
          <WsBatch54 key={`${sel.key}|${bQueue.length}`} queue={bQueue} queries={queries} agents={agents} wordCount={ms?.wordCount ?? null}
            view={batchViewNow} onView={pickBatchView} updateQuery={(id, patch) => db.updateQuery(id, patch)} flash={flash}
            onFocus={setBatchFocus} footLeft={footBtns}
            card={(() => { const fq = queries.find((q) => q.id === batchFocus) ?? t.query ?? null; const fa = fq ? agents.find((x) => x.id === fq.agentId) ?? null : null; return fq ? (
              <ScaledCard kind="query" focusKey={`${fq.id}|batch`} label="Open the full query card ↗" onOpen={() => openQueryPanel(fq.id, "other")}>
                <PreviewQueryCard q={fq} row={cardRows.get(fq.id) ?? null} agent={fa} queries={queries} manuscripts={manuscripts} manuscript={manuscripts.find((m) => m.id === fq.manuscriptId) ?? null} packages={packages} log={qLog} draft={null} nowMs={now} quietWeeks={quietWeeks} free={cardFree} mode="plain" agents={agents} activities={activities} />
              </ScaledCard>
            ) : null; })()} />
        ) : (
          <>
          <div className="tws-wh" data-band={band}>
            <h2 data-tws="desk-title">{t.kind === "batch" && bCur ? `${t.first} · ${bRemaining.indexOf(bCur) + 1} of ${bRemaining.length}` : t.title}</h2>
            {meta ? <span className="tws-m">{t.kind === "batch" ? t.agency || meta : meta}</span> : null}
            <span className="tws-sp" />
            {chip ? <span className="tws-dchip" data-late={chip.late ? "" : undefined}><b>{chip.b}</b>{chip.s ? ` ${chip.s}` : ""}</span> : null}
            {seqPos >= 0 ? <span className="tws-pos" data-tws="pos"><b>{seqPos + 1}</b>/{seq.length}</span> : null}
            <button type="button" className="tws-wb" aria-label="Previous task (K)" title="Previous (K)" onClick={() => move(-1)}>‹</button>
            <button type="button" className="tws-wb" aria-label="Next task (J)" title="Next (J)" onClick={() => move(1)}>›</button>
          </div>
          <div className="tws-wbody">
            <div className="tws-wcol" data-tws="qcol">
              <div className="tws-wq" ref={setWqEl} data-tws="questions">{main}{t.kind === "batch" && bRemaining.length > 1 && !held ? (
                <div className="tws-skip"><button type="button" className="tws-lnk" data-tws="skip" onClick={skipOne}>Skip this one</button></div>
              ) : null}</div>
              {foot}
            </div>
            {side}
          </div>
          </>
        )}
        {pop?.kind === "snooze" ? <SnoozePop t={t} today={today} limit={limitFor(t)} opener={pop.opener} onClose={() => setPop(null)} onSnooze={(d, u) => void doSnooze(t, d, u)} /> : null}
        {pop?.kind === "dismiss" ? (
          <DismissPop t={t} ruleWord={(() => { const r = (t.item.card as BoardCard & { sweepRule?: string }).sweepRule; return r && r in RULE_PLAIN ? RULE_PLAIN[r] : null; })()}
            opener={pop.opener} onClose={() => setPop(null)} onSnoozeInstead={() => setPop({ kind: "snooze", opener: snzRef.current })} onChoose={(c) => void doDismiss(t, c)} />
        ) : null}
        {corner && corner.key === t.key ? <WsCorner key={corner.key} first={corner.first} next={corner.next} nextFirst={corner.nextFirst} onNext={cornerOn} onUndo={() => void cornerUndo()} /> : null}
      </div>
    );
  })();

  return (
    <div ref={rootRef} className="tws-root" data-tws="root">
      <WorkspacePageGrid className="tws-wpg" scrollLabel="To-do list" masthead={null}>
        <div className="tws tws56" data-tws="page">
          {/* v56: the slim bar, first in the page so it is sticky for the whole page; it takes no space and shows once
              the navy panel has gone under it */}
          <WsSlim56 todo={all.length} bd={bd} book={statBook} onAdd={openAdd} />
          {/* v56: the page header is the Query Centre's navy panel — the hawk at the desk, "{n} things to do", "for {book}"
              between rules (one book only), "+ Add a task" and "Quick fill", the ring and "What needs doing". A segment
              settles the page on the pinned workspace, then scrolls the tray to its group. */}
          <WsHeader56 todo={loaded ? all.length : null} loading={loaded ? null : load.phase === "outline" ? "outline" : "blank"} bd={loaded ? bd : NO_BREAKDOWN} book={statBook}
            onAdd={openAdd}
            onQuickFill={all.some((x) => x.key === "materials-batch") ? () => quickFill() : null}
            onJump={(k) => { settle(); jump(k); }} />

          {/* To-do load v1 — the workspace is always drawn: while loading it carries aria-busy and one polite message, and a
              failed read shows in the tray (R7), never "Nothing to do yet." (overnight fixes v1, Part 2) */}
          <span className="twl-live" role="status" aria-live="polite" data-twl="live">{loaded || load.phase === "failed" ? "" : LOAD_WORDS.live}</span>
          <div className="tws-ws" data-tws="workspace" data-slim={fold === "strip" ? "" : undefined} data-rail={fold === "rail" ? "" : undefined}
            data-twr-ease={railEase.current ? "" : undefined} aria-busy={loaded ? undefined : true} data-twl-phase={load.phase} data-twl-enter={load.entering ? "" : undefined}>
            {fold === "rail" ? (
              <WsRail sections={loaded ? catSections : []} glyph={avatar} expandIcon={SVG_EXPAND} startIcon={OVERVIEW}
                onUnfold={() => { if (order[0]) openFromStart(order[0].key); }} firstKey={order[0]?.key ?? null} onOpen={openFromStart}
                lit={litNow ? (litNow.src === "pile" ? litNow.id : litNow.group) : null} />
            ) : fold === "strip" ? (
              /* v55 (D5): the tray as a 64px strip — » and one round count per category group (the name is its
                 tooltip); a click anywhere on the strip opens the tray again */
              <aside className="tws-tray tws55-strip" data-tws="tray" data-slim="" aria-label="Your tasks" onClick={() => setSlim(false)}>
                <button type="button" className="tws55-ic" data-tws="expand" aria-label="Open the list" title="Open the list" onClick={(e) => { e.stopPropagation(); setSlim(false); }}>{SVG_EXPAND}</button>
                {stripCounts(all).map((g) => (
                  <span key={g.id} className="tws55-sdot" data-k={g.id} data-tws55-strip={g.id} title={g.name} aria-label={`${g.name}: ${g.n}`}>{g.n}</span>
                ))}
              </aside>
            ) : (
            <aside className="tws-tray" data-tws="tray" aria-label="Your tasks">
              <div className="tws55-th">
                <WsTrayHead55 tab={tab} onTab={(t) => { setTab(t); setMenuState(false); }} todo={loaded ? all.length : null}
                  searching={searching} q={filters.q} onQ={(q) => setFilters((f) => ({ ...f, q }))} onOpenSearch={openSearch} onCloseSearch={closeSearch}
                  menu={menu} onMenu={setMenu}
                  filters={filters} onType={(k) => { setTab("todo"); setFilters((f) => ({ ...f, types: toggleSet(f.types, k) })); }}
                  onWhen={(k) => { setTab("todo"); setFilters((f) => ({ ...f, whens: toggleSet(f.whens, k) })); }}
                  onClear={clearFilters}
                  grouping={grouping} onGroup={(g) => { setTab("todo"); setGrouping(g); }} groupings={WS_GROUPINGS}
                  onCollapse={() => setSlim(true)} menuRef={filtRef}
                  extra={<button type="button" className="tws-mlink" data-tws="tags-open" onClick={() => { setMenuState(false); setTagsOpen(true); }}>Manage your tags</button>} />
                {!loaded && load.still ? <TrayStill /> : null}
                {tab === "todo" && fLine ? (
                  <p className="tws55-fline" data-tws55="fline">{fLine} · <button type="button" data-tws55="fline-clear" onClick={clearFilters}>Clear</button></p>
                ) : null}
              </div>
              <div className="tws-tl" data-tws="list" data-twa-lit={litNow ? (litNow.src === "pile" ? litNow.id : litNow.group) : undefined}>{trayBody}</div>
            </aside>
            )}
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
