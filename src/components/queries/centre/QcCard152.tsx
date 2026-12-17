/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query Centre v152 §2 (design-refs/query-centre-v152/, screens 04, 05, 06, 12, 14–16, 25, 26) — THE QUERY CARD'S
 * DESKTOP READING VIEW, drawn by QcQueryCard149 (the one card, Nick's ruling) when it is not on a phone: the band in
 * the query's state, the head, the book, the tabs, the TRACKING THREAD (each step a message, the waits between them),
 * the Agent and Materials tabs, Notes unchanged, and the reply box as the footer.
 *
 * ⚠️ THE CARD WRITES NOTHING. The reply box's button, the band's ⋯ and every pencil hand back to the page; the
 *    derivations are lib/qcThread152 (pure). Query card v168: ONE WAY TO EDIT — the pencil on the thing (QcEdit168);
 *    the whole-card edit mode (the band's pencil, "Editing", the save bar, the double-click) is retired. The phone's card is QcQueryCard149's own and is not touched.
 * ⚠️ IT PORTALS WITH THE PANEL (document.body), so no page token reaches it: colours are literals and the faces are
 *    the `:root` --sp-* tokens. The tips are portalled again, to body, as fixed boxes — the panel leans, and a rotated
 *    ancestor would be the containing block of anything fixed inside it.
 */
/* Asked again v1 — a request stage counts from the day it was asked (rule 2: a changed request keeps its first date) */
import { openRequestOf } from "../../../lib/requestPictures";
import { firstStepOf } from "../../../lib/stepOf";
import { stageMs } from "../../../lib/stageDates";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { QueryStatus } from "../../../types";
import { type QcRow } from "../../../lib/qcSummary";
import { type QueryState } from "../../../lib/queryState";
import { STAGE_COLOURS, bandBackground, bandInk, lightBand, quietBackground, stageOf, statusBand } from "../../../lib/stageColours";
import { isQuietCard } from "../../../lib/qc154";
import {
  askChips, buildThread, materialGroups, replyBox, viaKind,
  type ReplyAct, type ThreadChip, type ThreadItem, type ThreadStepIn,
} from "../../../lib/qcThread152";
import "./qcv152card.css";
import "./qcv1522card.css";
import "./qcv153thread.css";
import { footer1522, type FootAct, type FootCtx } from "../../../lib/qcFoot1522";
import { waitWords } from "../../../lib/qc1522";
import { MatChips, PopCtx, useOutsideClose, type MatEnv } from "./QcEdit152";
import type { StepMaterial } from "../../../lib/qc152Write";
import { Bubble, StepGlyph, chipIcon } from "./QcBubble152";
import { StatusDot } from "../../StatusDot";
import { matchingSends } from "../../../lib/sendMatch";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
/* Stage colours v1 — last, so the stage colours sit over every earlier layer of the card */
import "./sc1card.css";
/* Query card v158 — the Agent, Materials and Notes tab bodies */
import "./qcv158.css";
import { AgentTab158, type ProfileKey } from "./QcAgent158";
import { ProfileDrawer, journeyName167, type ProfileIn, type ProfilePatch } from "./QcProfile167";
import { MaterialsTab158, type MatEdit168 } from "./QcMaterials158";
import { Foot } from "./QcFoot1581";
/* Query card v160 — the card bumps when a save or an undo lands; the draft settles, the strip, label and footer ease */
import { breatheClose, bump, fadeIn, finishAll, fold, foot as footIn, hold, isHeld, isPressed, markPop, pressAtPointer, pressBack, pressThen, reduced, release, settle, strip as stripIn, toastOut, words } from "./qcMotion160";
import "./qcv160.css";
import { useLanding160, type Motion160 } from "./useLanding160";
/* Query card v164 — the strip carries the track and the status name; the type, the bubbles and the toast to the rules */
import { Track153 } from "./QcSlip153";
import { bookLine164, stripStatus164 } from "../../../lib/qc164";
import "./qcv164.css";
import "./qcv167.css";
/* Query card v168 — one way to edit: the pencil on the thing, the cross and the tick, one thing open at a time */
import { CardMenu, CardMenuItem, Edit168Ctx, EditPen, mut168, useEditRule168 } from "./QcEdit168";
import "./qcv168.css";
/* Query card v169 — the eye-catching card, on a desktop only (`.k169`) */
import { fullDay, offerLine169, quietFoot169, quoteOfQuery, heard169, heardWords169, inFocus169, lifeVars, materialCount, roles169, sinceLine, waitShare } from "../../../lib/qcard169";
import { Track169 } from "./QcTrack169";
import { useIsMobile } from "../../shell/mobileChrome";
import "./qcard169.css";

export interface QcCard152Data {
  /** Asked again v1 · Part 3 rule 4 — the request open now, from the request picture (the composer's "still open") */
  openReq?: import("../../../lib/requestPicture").PictureRequest | null;
  state: QueryState;
  /** the stamped reply date */
  replyMs: number | null;
  /** the offer's deadline or the send-by date */
  dueMs: number | null;
  closedMs: number | null;
  steps: ThreadStepIn[];
  agentWeeks: number | null;
  /** "no reply means no" (true), "always replies" (false), or not known */
  nrmn: boolean | null;
  /** Free accounts see no versions and no packages (the dev switch proves it) */
  free: boolean;
  queriedVia: string | null;
  asks: string[];
  sentLabels: string[];
  lastHeardMs: number | null;
  /** Controls: entry v1 — what the latest reply was ("chased the full") */
  lastHeardWhat?: string | null;
  how: string | null;
  /** v152.1 §3 the footer: the quiet window (weeks) and a close's reason */
  quietWeeks?: number;
  reason?: string | null;
  nudged?: boolean;
  /** v152.2 §3.2 the footer's facts (lib/qcFoot1522) */
  foot?: Omit<FootCtx, "state" | "status" | "first" | "nowMs">;
}
export type CardTab152 = "tracking" | "agent" | "materials" | "notes";

export interface QcCard152Props {
  row: QcRow;
  nowMs: number;
  d: QcCard152Data;
  first: string | null;
  msTitle: string | null;
  bookChips: string[];
  packageName: string | null;
  wishlist: string;
  email: string;
  website: string;
  websiteHref: string | null;
  tab: CardTab152;
  onTab: (t: CardTab152) => void;
  notes: React.ReactNode;
  /** v169 — how many notes the writer has on this query (the Notes tab's count) */
  noteCount?: number;
  onClose: () => void;
  onEditStep: (activityId: string | null) => void;
  onReply: (act: ReplyAct) => void;
  onAgentField: (field: "wishlist" | "email" | "website" | "method" | "reply" | "materials" | null) => void;
  onCopyEmail: () => void;
  /** §3–§4: the view the card shows — the reading card, or an editing or recording view (`editBody`) under the same
   *  band and head; any view but "read" straightens the lean (§2.1) */
  view?: "read" | "record" | "fork" | "fix";
  editBody?: React.ReactNode;
  /** Escape in an editing view: an open menu or calendar closes first, then the view steps back one level (§4.7) */
  onBack?: () => void;
  /** the step just added: its bubble slides in from its own side (§3.2) */
  freshKey?: string | null;
  /** v152.2 §3 — the composer, open at the foot in place of the footer, and the draft it shows in the thread */
  composer?: React.ReactNode;
  draft?: ThreadStepIn | null;
  /** v152.2 §2.4 — the bubble being edited in place (its activity id), and the form drawn in its place */
  editingId?: string | null;
  editNode?: React.ReactNode;
  /** v152.2 §3.1 — the undo toast */
  toast?: { msg: string; onUndo: (() => void) | null } | null;
  /** v152.2 §6.1 — the accept burst */
  burst?: number | null;
  /** v152.2 §3.2 — a footer control: its composer */
  onFoot?: (a: FootAct) => void;
  /** To-do list v53 (D8) — the To-do desk's dress, opt-in (the Query Centre passes none): the book as one row; typing dots
   *  where the new step will go; the step being checked (a soft pulsing ring and "Checking"); the step just logged
   *  (a "Logged" stamp); a send of several things as "your materials" with a paperclip */
  desk?: { bookRow?: boolean; typing?: boolean; checkKey?: string | null; stampKey?: string | null; clip?: { key: string; items: string[]; version: string | null } | null };
  /** Record a response v1, Phase 5 — the grid is behind the dim now, so the band carries ‹ › through the set the card was
   *  opened from (the ← → keys' set). Absent, or a set of one: no arrows. */
  stepCard?: { at: number; of: number; go: (d: 1 | -1) => void } | null;
  /** Record a response v1 — opened from an agent's card, which this card replaced: the band's way back to it */
  backTo?: { label: string; onBack: () => void } | null;
  /** Query card v160 — a save has started, or Undo was pressed (a new `n` each time): the card moves when it lands */
  motion?: Motion160 | null;
  /** Query card v167 §C — the agent's profile as stored (the card adds the seal's initials), and its one save (the agent
   *  card's path; true when it landed). Absent: a tile opens the agent's card at that detail, as before. */
  profile?: Omit<ProfileIn, "initials"> | null;
  onSaveProfile?: (patch: ProfilePatch) => Promise<boolean>;
  /** v167 §C step 3 — the asks drawer's body (QcAsks167), drawn by the host that knows the book */
  asksBody?: (prof: ProfileIn, set: (p: ProfilePatch | null) => void) => React.ReactNode;
  /** Query card v168 — the band's ⋯: move the query to another agent (the existing agent write; true when it landed),
   *  from these agents; and delete it (the existing delete behind its existing confirm) */
  moveTo?: { agents: { id: string; name: string; agency: string | null }[]; onMove: (agentId: string) => Promise<boolean> } | null;
  onDeleteQuery?: (() => void) | null;
  /** Query card v169 — the page guide's practice query (Pip): the PRACTICE tag, stripes on the strip, nothing editable and
   *  nothing written; its Agent tab is this one line */
  practice?: { agentLine: string } | null;
  /** Query card v168 — the Materials tab's own editing: each group's step materials and their save (QcMaterials158) */
  matEdit?: (Omit<MatEdit168, "chips"> & { env: MatEnv }) | null;
}

const PEN = <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>;


const CLIP = <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M10.5 4.5 5.8 9.2a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3L3.6 7.4a4.2 4.2 0 0 0 6 6l3.4-3.4" /></svg>;
const BOOK = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#5f5a53" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 5.5c2.8-1.3 5.8-1.3 8.5.6 2.7-1.9 5.7-1.9 8.5-.6v13c-2.8-1.3-5.8-1.3-8.5.6-2.7-1.9-5.7-1.9-8.5-.6z" /><path d="M12 6.1v13" /></svg>;

/** the queries this page session has already opened: the thread builds in only the first time */
/** Thread edit v1 (BAKED 4) — the desktop card stamps "{n} days later" only from this many days */
export const STAMP_FROM = 14;
const built = new Set<string>();

/** one dark tip at a time, portalled to body (§2.4) — exported for the agent card's "why" tips (Agent card v2.2 B7) */
export function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; head: string | null; body: string } | null>(null);
  const show = (el: Element, body: string, head: string | null = null) => {
    const r = el.getBoundingClientRect();
    setTip({ x: r.left + r.width / 2, y: r.top, head, body });
  };
  const hide = () => setTip(null);
  const node = tip ? createPortal(<TipBox {...tip} />, document.body) : null;
  return { show, hide, node, on: !!tip };
}
/** v168 §7 — what is not edited here says why: a box's props that show `body` in the card's tip box after 250ms of hover,
 *  or at once on keyboard focus (shared with the agent card, Agent card v2.2 B7) */
export function useWhy(tip: ReturnType<typeof useTip>): (body: string) => Record<string, unknown> {
  const whyT = useRef(0);
  useEffect(() => () => window.clearTimeout(whyT.current), []);
  return (body: string) => {
    const on = (e: React.SyntheticEvent<HTMLElement>) => { const el = e.currentTarget; window.clearTimeout(whyT.current); whyT.current = window.setTimeout(() => tip.show(el, body), 250); };
    const off = () => { window.clearTimeout(whyT.current); tip.hide(); };
    return { tabIndex: 0, "data-qc168-why": body, onMouseEnter: on, onFocus: on, onMouseLeave: off, onBlur: off };
  };
}
const TipBox: React.FC<{ x: number; y: number; head: string | null; body: string }> = ({ x, y, head, body }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.max(8, Math.min(x - w / 2, window.innerWidth - w - 8));
    const top = y - h - 8 < 8 ? y + 26 : y - h - 8;
    setPos({ left, top });
  }, [x, y, head, body]);
  return (
    <div ref={ref} className="qc152-pop" role="tooltip" data-qc152="tip" style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}>
      {head ? <b>{head}</b> : null}{body}
    </div>
  );
};

/** v152.1 §2.8 — a thread with more than five steps folds its earliest into one button; the last three always show */
const PREV = <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>;
const NEXT = <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>;

/** v160 — what the strip, the label and the footer looked like, read off the page */
interface Snap160 { bg: string; img: string; word: string; cur: string; foot: string; footH: number | null }
function readSnap160(root: HTMLElement): Snap160 {
  const band = root.querySelector<HTMLElement>(":scope > .qc152-in > [data-qc152='band']");
  /* v164 — the label is gone; its mark's place is the track's current step (which step, and what it draws) */
  const cur = root.querySelector<HTMLElement>("[data-qc164='track'] [data-qc153='node'][data-state='cur']");
  const ft = root.querySelector<HTMLElement>("[data-qc152='reply']");
  const bs = band ? getComputedStyle(band) : null;
  return {
    bg: bs?.backgroundColor ?? "", img: bs?.backgroundImage ?? "none", word: band?.querySelector("[data-qc152='band-word']")?.textContent ?? "",
    cur: cur ? `${cur.getAttribute("title") ?? ""}|${cur.innerHTML}` : "",
    foot: ft ? `${ft.dataset.rows ?? ""}|${ft.textContent ?? ""}` : "", footH: ft ? ft.offsetHeight : null,
  };
}

export const FOLD_OVER = 5;
export const FOLD_KEEP = 3;
/** After testing fixes v3.1 — a drawing of the card that must be shorter (a journey's end screen with no room left, see
    PreviewTilt's `PvtOver`) folds sooner, with this same fold: more than `over` steps fold all but the last `keep` */
export const ThreadFoldCtx = React.createContext<{ over: number; keep: number }>({ over: FOLD_OVER, keep: FOLD_KEEP });

/** v169 — how long the arrival runs, from the mock */
const PLAY_MS = 2600;

export const QcCard152: React.FC<QcCard152Props> = (p) => {
  const { row: r, nowMs, d } = p;
  /* v169 — desktop only: below 768 the card is exactly what it was (the phone's To-do sheet draws this component) */
  const k169 = !useIsMobile() && !mut168("169E1");
  const first = p.first || "the agent";
  /* Stage colours v1 — the strip is the card's stage Band in ink (the sheen on an offer); gone quiet (the grid card's
     own test, lib/qc154 `isQuietCard`) fades that band to white. Its words are v152.2's. The card publishes its stage's
     four colours as --band / --tint / --edge / --mark for the pill, the footer disc and the draft outline. */
  /* v164 — the strip's status: the track and the status's own name (lib/qc164) */
  const ss = stripStatus164(r);
  const stage = stageOf(r.status);
  const quietRow = stage !== "offer" && isQuietCard(r, nowMs);
  /* v169.1 — on a desktop a gone-quiet strip is flat: the track's joins, the z's and the footer say it, never a fade */
  const quiet = quietRow && (!k169 || mut168("169E1b"));
  const bandBg = quiet ? quietBackground(r.status) : bandBackground(r.status);
  const sc = STAGE_COLOURS[stage];
  /* Plumage colours v1 — the card's band is its status's (requested lighter than sent). Plumage colours v2: no outline */
  const band = statusBand(r.status);
  const stageVars = { ["--band" as string]: band, ["--tint" as string]: sc.tint, ["--edge" as string]: sc.edge, ["--mark" as string]: sc.mark,
    ["--fdisc" as string]: quiet ? `linear-gradient(90deg, ${band}, #fff)` : lightBand(r.status) } as React.CSSProperties;
  /* v168 — a step open in place is not a journey: the book, the tabs and the footer stay (only the composer folds them) */
  const jOpen = !!p.composer;
  const tip = useTip();
  /* v168 §7 — what is not edited here says why: the card's own tip box, after 250ms of hover or on keyboard focus */
  const why = useWhy(tip);
  const view = p.view ?? "read";
  const rootRef = useRef<HTMLDivElement>(null);
  /* Thread edit v1 (check e) — THE EDITED BUBBLE'S TOP STAYS PUT. A thread shorter than its pane stands on a flexible
     spacer (`.k169 .qc152-th::before`) that shrinks as the opened bubble grows, which would lift it (measured on the To-do
     drawer's card: 112px → 34px). The pencil records the row's top; while the step is open the thread's min-height gives
     the spacer back what the bubble took, and it is cleared when the step closes. */
  const pin = useRef<{ id: string; top: number } | null>(null);
  useLayoutEffect(() => {
    const th = rootRef.current?.querySelector<HTMLElement>("[data-qc152='thread']");
    if (!th) return;
    const row = p.editingId && pin.current?.id === p.editingId ? th.querySelector<HTMLElement>(":scope > [data-te1='edit']") : null;
    if (!row || mut168("TE1P")) { th.style.minHeight = ""; if (!p.editingId) pin.current = null; return; }
    const fit = () => { const d = (pin.current?.top ?? row.offsetTop) - row.offsetTop; if (Math.abs(d) >= 1) th.style.minHeight = `${Math.max(0, th.offsetHeight + d)}px`; };
    fit();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    ro?.observe(row);
    return () => { ro?.disconnect(); };
  }, [p.editingId]);
  const [popOpen, setPopOpen] = useState<string | null>(null);
  const [rootEl, setRootEl] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => { setRootEl(rootRef.current); }, []);
  const pop = { root: rootEl, open: popOpen, setOpen: setPopOpen };
  useOutsideClose(pop);
  /* ══ v168 — ONE THING OPEN AT A TIME (QcEdit168). The card's own toast for "Changes discarded" (the cross's Undo
     reopens the thing with its draft); a toast from the page replaces it. A card with no footer actions is a preview
     (the To-do desk's card): it draws no pencils. */
  const [local168, setLocal168] = useState<{ msg: string; onUndo: (() => void) | null; n: number } | null>(null);
  useEffect(() => { setLocal168(null); }, [r.id]);
  useEffect(() => { if (p.toast) setLocal168(null); }, [p.toast?.msg, !!p.toast]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!local168) return undefined;
    const t = window.setTimeout(() => setLocal168(null), 5200);
    return () => window.clearTimeout(t);
  }, [local168?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const ed168 = useEditRule168(r.id, (msg, undo) => setLocal168({ msg, onUndo: undo, n: Date.now() }), () => rootRef.current);
  const toast = local168 ? { msg: local168.msg, onUndo: local168.onUndo ? () => { const u = local168.onUndo; setLocal168(null); u?.(); } : null } : p.toast ?? null;
  const live168 = !p.desk && !!p.onFoot && !p.practice;
  /* every other door on the card goes through the rule: unchanged, what is open closes and the click goes on */
  const g168 = (go: () => void) => ed168.guard(go);
  /* v168 §5 — the band's ⋯ (in the pencil's place): its menu, and the move list by the agent's name */
  const [bandMenu, setBandMenu] = useState<null | "menu" | "move">(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setBandMenu(null); }, [r.id]);
  const bandMore = live168 && (!!p.moveTo || !!p.onDeleteQuery);
  useEffect(() => { setPopOpen(null); }, [view, r.id]);
  /* ONE Escape handler for the editing views: the open popover first, then one level back */
  useEscapeLayer(view !== "read", () => { if (popOpen) setPopOpen(null); else p.onBack?.(); }, ESC_LEVEL.pageModal);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLDivElement>(null);
  /* ══ v167 §C/§D — THE PROFILE DRAWER: in the composer's slot; a journey already open waits under it, still mounted
     (hidden), so every answer and its step stay as they were. Saving, going back or Esc returns to it, focus on the
     control it left. */
  const [prof, setProf] = useState<{ k: ProfileKey; journey: string | null; back: HTMLElement | null } | null>(null);
  const [profBusy, setProfBusy] = useState(false);
  const [just, setJust] = useState<{ k: ProfileKey; n: number } | null>(null);
  const jFocus = useRef<HTMLElement | null>(null);
  useEffect(() => { setProf(null); setJust(null); jFocus.current = null; }, [r.id]);
  /* the journey's last focused control, remembered as the writer moves through it */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const on = (e: FocusEvent) => { const t = e.target as HTMLElement; if (t.closest?.("[data-qc1522='composer']")) jFocus.current = t; };
    root.addEventListener("focusin", on);
    return () => root.removeEventListener("focusin", on);
  }, []);
  const profileIn: ProfileIn | null = p.profile ? { ...p.profile, initials: r.initials } : null;
  const openProf = (k: ProfileKey) => {
    const cp = rootRef.current?.querySelector<HTMLElement>(":scope > .qc152-in > [data-qc1522='composer']");
    setProf({ k, journey: cp ? journeyName167(cp.dataset.j ?? "") : null, back: document.activeElement as HTMLElement | null });
  };
  const closeProf = () => {
    const was = prof;
    setProf(null);
    window.requestAnimationFrame(() => {
      const cp = rootRef.current?.querySelector<HTMLElement>(":scope > .qc152-in > [data-qc1522='composer']");
      const to = cp ? (jFocus.current && cp.contains(jFocus.current) ? jFocus.current : cp.querySelector<HTMLElement>("button, input, textarea")) : was?.back;
      if (to && to.isConnected) to.focus({ preventScroll: true });
    });
  };
  const saveProf = async (patch: ProfilePatch) => {
    if (!prof || !p.onSaveProfile || profBusy) return;
    const k = prof.k;
    setProfBusy(true);
    let ok = false;
    try { ok = await p.onSaveProfile(patch); } finally { setProfBusy(false); }
    if (ok) { setJust({ k, n: Date.now() }); closeProf(); }
  };
  const queryStepId = firstStepOf(d.steps, (x) => x.status === QueryStatus.QUERIED && !x.kind)?.activityId ?? null;
  const openStep = (id: string | null) => { p.onTab("tracking"); p.onEditStep(id); };
  const thread: ThreadItem[] = buildThread(d.steps, { first, nowMs, state: d.state, replyMs: d.replyMs, agentWeeks: d.agentWeeks, ...(k169 ? { stampFrom: STAMP_FROM } : {}) });
  const box = replyBox({ state: d.state, status: r.status, first, nowMs, dueMs: d.dueMs, replyMs: d.replyMs, closedMs: d.closedMs, steps: d.steps, quietWeeks: d.quietWeeks, reason: d.reason ?? null, nudged: d.nudged });
  const [buildId, setBuildId] = useState<string | null>(null);
  /* §2.8 the fold opens for this card only, and folds again when the card reopens */
  const [unfold, setUnfold] = useState(false);
  useEffect(() => { setUnfold(false); }, [r.id]);
  const foldAt = React.useContext(ThreadFoldCtx);
  useLayoutEffect(() => { if (!built.has(r.id)) { built.add(r.id); setBuildId(r.id); } else setBuildId(null); }, [r.id]);
  /* v169 — the arrival plays once, as the card opens (and for each query stepped to); never under reduced motion */
  const [play, setPlay] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (!k169 || reduced()) return undefined;
    setPlay(r.id);
    const t = window.setTimeout(() => setPlay(null), PLAY_MS);
    return () => window.clearTimeout(t);
  }, [r.id, k169]);
  const playing = k169 && play === r.id;

  /* the thread opens scrolled to the end, on every query and every return to Tracking.
     v164 — ⚠️ not when the only change is the thread LOSING a step (an undo): v160's fold is still drawing the step that
     left, and with the toast now in the layout the thread's box is a row shorter, so the fold's last frames overflow it
     and a scroll to the end jumps the bubbles above by 10px for two frames (QC160-7, 22 Nov). The fold shrinks in place. */
  const lastScroll = useRef<{ k: string; n: number } | null>(null);
  useLayoutEffect(() => {
    const el = bodyRef.current;
    const k = `${r.id}|${p.tab}|${!!p.composer}|${p.draft?.status}|${p.draft?.kind}`, was = lastScroll.current;
    lastScroll.current = { k, n: thread.length };
    if (was && was.k === k && thread.length < was.n) return;
    if (el && p.tab === "tracking") el.scrollTop = el.scrollHeight;
    /* v169.1 — Notes run oldest first and open at the newest, above the writing box */
    else if (el) el.scrollTop = k169 && p.tab === "notes" && !mut168("169D1") ? el.scrollHeight : 0;
  }, [r.id, p.tab, thread.length, !!p.composer, p.draft?.status, p.draft?.kind]);
  /* v164 — the toast takes its own row above the footer, so the thread's box shortens when it arrives: the thread stays
     at its end (only on arriving — on leaving, the box grows and nothing needs to move) */
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (el && toast && p.tab === "tracking" && !ed168.open) el.scrollTop = el.scrollHeight;
  }, [!!toast]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { tip.hide(); }, [r.id, p.tab]); // eslint-disable-line react-hooks/exhaustive-deps

  /* a chip's tip closes on any click elsewhere */
  useEffect(() => {
    if (!tip.on) return undefined;
    const off = (e: MouseEvent) => { if (!(e.target as Element).closest?.(".qc152-ch")) tip.hide(); };
    document.addEventListener("click", off);
    return () => document.removeEventListener("click", off);
  }, [tip.on]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ══ v160 — WHEN A SAVE OR AN UNDO LANDS (lib: ./useLanding160, ./qcMotion160) ══════════════════════════════════
     The landing is the first frame the card's drawing changes; everything below starts in it. The frame bumps once.
     A draft showing for the save stays on screen until its step arrives, and the step takes the draft's place in the
     same element (its React key is the draft's), where it settles. A step that arrives without a draft enters with
     `.new` at once; a wait line that appears fades in. The strip and the label ease when the stage or the word moves;
     the footer's new contents rise in. */
  const sig160 = JSON.stringify([r.status, d.state, d.foot?.phase ?? null, thread.filter((x) => x.t === "msg").map((x) => x.key)]);
  const lastDraft = useRef<ThreadStepIn | null>(null);
  const draftSeq = useRef(0);
  const alias = useRef<{ id: string; map: Map<string, string>; col: Map<string, string> }>({ id: r.id, map: new Map(), col: new Map() });
  if (alias.current.id !== r.id) alias.current = { id: r.id, map: new Map(), col: new Map() };
  const keysAtStart = useRef<Set<string> | null>(null);
  const snap160 = useRef<Snap160 | null>(null);
  const [enter, setEnter] = useState<string[]>([]);
  /* v161 Phase 2 — a held landing (its count), released on the first quiet frame after the page says the save is done */
  const [heldN, setHeldN] = useState(0);
  /* Phase 3 — the steps an undo (or a delete) took away, still drawn while they fold: each with the keys that stood
     before it, so it is drawn where it was */
  type Leaving = { item: ThreadItem; before: string[] };
  const lastThread = useRef<{ id: string; items: ThreadItem[] }>({ id: r.id, items: thread });
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const landing = useLanding160(p.motion, sig160, r.id, {
    start: () => {
      const root = rootRef.current;
      /* a motion still running ends at once (Undo pressed while the confirm runs): no half-drawn step */
      finishAll(root);
      if (leaving.length) setLeaving([]);
      snap160.current = root ? readSnap160(root) : null;
      keysAtStart.current = new Set(thread.map((x) => x.key));
    },
    land: (kind, first) => {
      const root = rootRef.current;
      if (!root) return;
      /* a motion still running ends at once — before anything new is made, and never what is held for this landing */
      if (!reduced() && !isHeld(root)) finishAll(root);
      /* v161 — the motion of this landing is held until the page has finished drawing it (the release below) */
      if (first && !reduced()) { hold(root); setHeldN((n) => n + 1); }
      if (first) bump(root.closest<HTMLElement>(".spanel"), root, kind);
      const start = keysAtStart.current ?? new Set<string>();
      keysAtStart.current = new Set(thread.map((x) => x.key));
      if (settledNow) { draftSeq.current += 1; lastDraft.current = null; }
      if (reduced()) { snap160.current = readSnap160(root); return; }
      /* (the fold's elements are drawn by this render: goneNow, below) */
      const was = snap160.current, now = readSnap160(root);
      snap160.current = now;
      const el = (k: string) => root.querySelector<HTMLElement>(`[data-qc152='thread'] > [data-rk="${CSS.escape(alias.current.map.get(k) ?? k)}"]`);
      const fresh = thread.filter((x) => !start.has(x.key));
      const entering: string[] = [];
      for (const it of fresh) {
        const e = el(it.key);
        if (!e) continue;
        if (it.t === "wait") { if (!(kind === "save" && it.key === settledWait)) fadeIn(root, e); continue; }
        if (kind === "save" && it.key === settledNow) settle(root, e, alias.current.col.get(it.key) ?? "#b9ad9e");
        else entering.push(it.key);
      }
      if (entering.length) { setEnter(entering); window.setTimeout(() => setEnter((x) => x.filter((k) => !entering.includes(k))), 700); }
      /* Phase 3 — the steps that went fold away: opacity first, then their height and top margin */
      if (goneNow.length) {
        setLeaving((x) => [...x.filter((l) => !goneNow.some((g) => g.item.key === l.item.key)), ...goneNow]);
        const els = goneNow.map((g) => el(g.item.key)).filter((e): e is HTMLElement => !!e);
        const keys = goneNow.map((g) => g.item.key);
        fold(root, els, () => setLeaving((x) => x.filter((l) => !keys.includes(l.item.key))));
      }
      if (was && (was.word !== now.word || was.bg !== now.bg || was.img !== now.img || was.cur !== now.cur)) {
        const band = root.querySelector<HTMLElement>(":scope > .qc152-in > [data-qc152='band']");
        if (band) stripIn(root, band, was);
        /* v164 — the motion follows the move: the strip's word was the status name's, the label's mark is the track's
           current mark (the label, and its colour ease, are gone with it) */
        words(root, [band?.querySelector<HTMLElement>("[data-qc152='band-word']") ?? null]);
        markPop(root, band?.querySelector<HTMLElement>("[data-qc164='track'] [data-qc153='node'][data-state='cur'] > span") ?? null);
      }
      const ft = root.querySelector<HTMLElement>("[data-qc152='reply']");
      if (ft && was && was.foot !== now.foot) footIn(root, ft, was.footH);
    },
  });
  /* the draft is held while its save is under way (the page clears it as the save starts) */
  const saving = landing.started() === "save";
  const draftIn = p.draft ?? (saving ? lastDraft.current : null);
  const draftKey = `__draft:${draftSeq.current}`;
  const draftCol = (m: { side: string; status: QueryStatus | null }) => (m.side === "me" || !m.status ? "#b9ad9e" : STAGE_COLOURS[stageOf(m.status)].mark);
  /* the step that arrived for it takes its key */
  let settledNow: string | null = null, settledWait: string | null = null;
  if (saving && !p.draft && draftIn && keysAtStart.current) {
    const start = keysAtStart.current;
    const tgt = thread.filter((x): x is Extract<ThreadItem, { t: "msg" }> => x.t === "msg" && !start.has(x.key)).pop();
    if (tgt) {
      if (!alias.current.map.has(tgt.key)) {
        alias.current.map.set(tgt.key, draftKey);
        alias.current.col.set(tgt.key, draftCol(tgt));
        const w = thread[thread.indexOf(tgt) - 1];
        if (w && w.t === "wait" && !start.has(w.key)) alias.current.map.set(w.key, `${draftKey}:w`);
      }
      settledNow = tgt.key;
      const w = thread[thread.indexOf(tgt) - 1];
      settledWait = w && w.t === "wait" && alias.current.map.get(w.key) === `${draftKey}:w` ? w.key : null;
    }
  }
  const showDraft = !!draftIn && !settledNow;
  /* Phase 3 — the steps this render took away, found in the render that drops them, so their elements are kept (and the
     thread's scroll-to-end sees them still there) */
  const goneNow: Leaving[] = (() => {
    const start = keysAtStart.current;
    if (!landing.started() || !start || lastThread.current.id !== r.id || reduced()) return [];
    const now = new Set(thread.map((x) => x.key));
    const old = lastThread.current.items;
    return old.flatMap((it, i) => (!now.has(it.key) && start.has(it.key) && !leaving.some((l) => l.item.key === it.key) ? [{ item: it, before: old.slice(0, i).map((x) => x.key) }] : []));
  })();
  const rk = (k: string) => alias.current.map.get(k) ?? k;
  useLayoutEffect(() => { if (p.draft) lastDraft.current = p.draft; lastThread.current = { id: r.id, items: thread }; });
  useLayoutEffect(() => { setLeaving([]); }, [r.id]);
  /* v161 Phase 2 — RELEASE: once the page says the save or the undo is done (its write acknowledged, so the page's own
     re-render of it has run), wait for three quick frames in a row (≤ 40ms apart: nothing long is running) and play the
     held motion. 4s after the landing it plays regardless. */
  const motionDone = !!p.motion?.done;
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !isHeld(root)) return undefined;
    const cap = window.setTimeout(() => release(root), 4000);
    if (!motionDone) return () => window.clearTimeout(cap);
    let raf = 0, last = performance.now(), quiet = 0;
    const tick = (t: number) => {
      quiet = t - last <= 40 ? quiet + 1 : 0;
      last = t;
      if (quiet >= 3) release(root); else raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => { window.cancelAnimationFrame(raf); window.clearTimeout(cap); };
  }, [heldN, motionDone]);
  useEffect(() => () => release(rootRef.current), [r.id]);
  /* v161.1 — nothing landed: the page withdrew the motion (the save failed or was refused), or the save finished and drew
     nothing within 1.5s. The frame eases back to 1 with no pop. (The press's own 4s net is the last resort.) */
  const motionN = p.motion?.n ?? null;
  useEffect(() => {
    const frame = rootRef.current?.closest<HTMLElement>(".spanel") ?? null;
    if (!p.motion) { pressBack(frame); return undefined; }
    if (!motionDone) return undefined;
    const t = window.setTimeout(() => { const root = rootRef.current; if (isPressed(frame) && !isHeld(root)) pressBack(frame); }, 1500);
    return () => window.clearTimeout(t);
  }, [motionN, motionDone, !p.motion]); // eslint-disable-line react-hooks/exhaustive-deps

  /* v164 — what went is ONE LINE: a paperclip, then each item in Source Serif, joined by " · ". Each item is still its
     own button and does what its chip did (the tip, with its detail). v168.2: a chip with no detail (a step's own
     materials) shows its label alone, never a head over an empty line. */
  /* Query card thread v1 (B6) — on the desktop card the materials are chips, each with its material's icon (the full
     manuscript its status glyph); no paperclip and no " · ". Each is still its own button with its tip. */
  const chips = (cs: ThreadChip[], key: string) => cs.length && k169 ? (
    <span className="qc152-chs k169-chs" data-qc152="chips">
      {cs.map((c, i) => (
        <button key={`${key}-${i}`} type="button" className="qc152-ch k169-ch" data-qc152="chip"
          onClick={(e) => { e.stopPropagation(); if (c.detail) tip.show(e.currentTarget, c.detail, c.label); else tip.show(e.currentTarget, c.label); }}
          onBlur={() => tip.hide()}>{c.icon === "full" ? <StatusDot status={QueryStatus.FULL_SENT} overrideSize={13} decorative /> : chipIcon(c.icon, 13)}{c.label}</button>
      ))}
    </span>
  ) : cs.length ? (
    <span className="qc152-chs qc164-went" data-qc152="chips">
      {CLIP}
      {cs.map((c, i) => (
        <React.Fragment key={`${key}-${i}`}>
          {i ? <span className="qc164-sep" aria-hidden="true"> · </span> : null}
          <button type="button" className="qc152-ch" data-qc152="chip"
            onClick={(e) => { e.stopPropagation(); if (c.detail) tip.show(e.currentTarget, c.detail, c.label); else tip.show(e.currentTarget, c.label); }}
            onBlur={() => tip.hide()}>{c.label}</button>
        </React.Fragment>
      ))}
    </span>
  ) : null;

  /* v152.2 §3.1 — the draft: the same derivation as a real step, after its own wait line, with a dashed edge in its colour */
  const draftNode: React.ReactNode[] = (() => {
    if (!showDraft || !draftIn) return [];
    const all = buildThread([...d.steps, draftIn], { first, nowMs, state: d.state, replyMs: d.replyMs, agentWeeks: d.agentWeeks });
    const at = all.findIndex((x) => x.t === "msg" && x.key === "__draft");
    const m = all[at];
    if (!m || m.t !== "msg") return [];
    const prevMs = [...d.steps].filter((x) => x.ms != null).map((x) => x.ms!).sort((a, b) => a - b).pop() ?? null;
    const gap = prevMs != null && draftIn.ms != null ? Math.max(0, Math.round((new Date(draftIn.ms).setHours(0, 0, 0, 0) - new Date(prevMs).setHours(0, 0, 0, 0)) / 86_400_000)) : null;
    /* a draft keeps its dashed outline: the writer's in v152.2's stone, the agent's in the Mark of the stage it moves to */
    const col = draftCol(m);
    /* v160 — keyed beside the thread's own steps, so the step that arrives for it can take its element */
    return [
      gap != null ? <div key={`${draftKey}:w`} className={`qc1522-lt ${m.side}`} data-qc1522="draft-wait" data-rk={`${draftKey}:w`}>{waitWords(gap)}</div> : null,
      <React.Fragment key={draftKey}><Bubble wordsFirst side={m.side} status={m.status} kind={m.kind} title={m.title} date={m.date} dated={m.dated} tint={m.tint} grey={m.grey} initials={r.initials}
        chips={m.chips.length ? <span className="qc152-chs qc164-went">{CLIP}{m.chips.map((c, k) => <React.Fragment key={k}>{k ? <span className="qc164-sep" aria-hidden="true"> · </span> : null}<span className="qc152-ch">{c.label}</span></React.Fragment>)}</span> : null}
        via={m.via} quote={m.quote} follows={m.follows} nth={null} sub={m.sub} className="qc1522-draft" stamp={m.stamp} viaIcon={m.side === "me" ? viaKind(m.via) : null}
        outer={{ "data-qc152": "msg", "data-qc1522": "draft", "data-side": m.side, "data-rk": draftKey, style: { ["--dr" as string]: col } }} /></React.Fragment>,
    ];
  })();

  const desk = p.desk ?? {};
  /* v160 — the toast leaving: what it said, held for its 220ms */
  const prevToast = useRef<{ msg: string; undo: boolean; id: string } | null>(null);
  const [toastGone, setToastGone] = useState<{ msg: string; undo: boolean; k: number } | null>(null);
  useLayoutEffect(() => {
    const was = prevToast.current, now = toast ? { msg: toast.msg, undo: !!toast.onUndo, id: r.id } : null;
    if (was && was.id === r.id && (!now || now.msg !== was.msg) && !reduced()) setToastGone({ msg: was.msg, undo: was.undo, k: performance.now() });
    prevToast.current = now;
  }, [toast?.msg, !!toast, r.id]); // eslint-disable-line react-hooks/exhaustive-deps
  /* v158: no day pill above a day's first message (each bubble's stamp is its date) and no status line under the newest
     one (the footer says where the query stands); the wait between two messages is "N days later" at the side */
  const clipChip = (c: { items: string[]; version: string | null }) => (
    <span className="qc153-clip" data-qc153="clip" tabIndex={0}>{CLIP}{c.items.length}
      <span className="qc153-clippop" role="tooltip" data-qc153="clip-pop">{c.items.map((x) => <span key={x}>{x}</span>)}{c.version ? <span>{c.version}</span> : null}</span>
    </span>
  );
  /* §2.8 the fold: with more than five steps, everything before the last three sits behind one button */
  const msgIdx = thread.map((it, i) => (it.t === "msg" ? i : -1)).filter((i) => i >= 0);
  const folded = !unfold && msgIdx.length > foldAt.over ? msgIdx.length - foldAt.keep : 0;
  const shown0 = folded ? thread.slice(msgIdx[folded]) : thread;
  /* v160 — the leaving steps, each after the nearest step that stood before it and is still drawn */
  const outKeys = new Set([...leaving, ...goneNow].map((l) => l.item.key));
  const shown = [...leaving.filter((l) => !goneNow.some((g) => g.item.key === l.item.key)), ...goneNow].reduce<ThreadItem[]>((acc, l) => {
    const at = (() => { for (let j = l.before.length - 1; j >= 0; j--) { const ix = acc.findIndex((x) => x.key === l.before[j]); if (ix >= 0) return ix + 1; } return 0; })();
    return [...acc.slice(0, at), l.item, ...acc.slice(at)];
  }, shown0);
  /* Query card thread v1 — the newest full step is in focus, every earlier one is past (lib/qcard169 roles169) */
  const roles = k169 ? roles169(thread) : null;
  /* Query card thread v1 (B7, B8) — the sends that match the request they answer */
  const matched = k169 ? matchingSends(d.steps) : null;
  if (roles && mut168("169T2")) for (const [k, v] of roles) if (v === "past") roles.set(k, "now");
  if (roles && mut168("169B1")) { for (const x of thread) if (x.t === "msg" && x.status === QueryStatus.QUERIED) roles.set(x.key, "now"); }
  if (roles && mut168("169B2")) { for (const x of thread) if (x.t === "msg" && x.kind === "nudge") roles.set(x.key, "nudge"); }
  /* Thread lifecycle v2 (L1) — the one live step: what roles169 puts in focus; with none in focus, the offer or the pass,
     which roles169 gives its own role when it is the agent's latest reply (it is then the newest step). roles169 is not
     changed. */
  const liveKey = roles ? ([...roles].find(([, v]) => inFocus169(v))?.[0] ?? [...roles].find(([, v]) => v === "offer" || v === "pass")?.[0] ?? null) : null;
  /* Thread edit v1 (BAKED 2) — the agent's seal shows on their latest reply only (a note is never one); every other step of
     theirs keeps the seal's column, so one left edge holds for the agent's side and the notes (BAKED 1) */
  const sealKey = k169 ? [...thread].reverse().find((x) => x.t === "msg" && x.side === "them" && x.kind !== "reply")?.key ?? null : null;
  const share = k169 && r.status === QueryStatus.QUERIED && d.state === "agent" ? waitShare(r.sentMs ?? null, d.replyMs, nowMs) : null;
  const trackingPane = (
    <div className={`qc152-th${buildId === r.id && !k169 ? " build" : ""}`} data-qc152="thread" data-steps={msgIdx.length}>
      {folded ? (
        <button type="button" className="qc152-coll" data-qc152="fold" onClick={() => setUnfold(true)}>{folded} earlier {folded === 1 ? "step" : "steps"} · show</button>
      ) : null}
      {[...shown.map((it, i) => {
        if (it.t === "wait") {
          /* v152.2 §2.2 — one italic line on the side of the next message; never a pill or a hairline */
          if (folded && i === 0) return null;
          const out = outKeys.has(it.key);
          return <div key={rk(it.key)} className={`qc1522-lt ${it.side}${out ? " qc160-out" : ""}`} data-qc152="wait" data-qc1522="wait" data-side={it.side} data-label={it.label} data-rk={rk(it.key)} title={it.tip ?? undefined}
            data-leaving={out ? "" : undefined} aria-hidden={out || undefined} inert={out || undefined} style={playing ? { animationDelay: `${150 + i * 200}ms` } : undefined}>{k169 ? <span className="k169-gl">{it.label}</span> : it.label}</div>;
        }
        const out = outKeys.has(it.key);
        /* Thread edit v1 (BAKED 7) — the step being edited is this same bubble made editable: the editor (QcStepEditTe1)
           is handed the bubble as `bubbleOf`, settled (straightened), full width, with no pencil */
        if (p.editingId && it.activityId === p.editingId && p.editNode) {
          const node = React.isValidElement<{ bubbleOf?: unknown }>(p.editNode) && k169 && !mut168("TE1E")
            ? React.cloneElement(p.editNode, { bubbleOf: (edit: NonNullable<React.ComponentProps<typeof Bubble>["edit"]>, ec: React.ReactNode) => (
              <Bubble wordsFirst side={it.side} status={it.status} kind={it.kind} title={roles?.get(it.key) === "offer" ? offerLine169(first) : it.title} date={it.date} dated={it.dated}
                stamp={it.stamp} q169={roles ? { role: roles.get(it.key) ?? null, live: false, quote: it.kind === "nudge" ? quoteOfQuery(thread) : null, vars: lifeVars(it.status, it.side, it.kind) } : null}
                tint={it.tint} grey={it.grey} initials={r.initials} chips={ec ?? chips(it.chips, it.key)} via={it.via} quote={null} follows={it.follows} nth={it.nth} sub={null} noteSub={it.t === "msg" && it.lead ? it.lead : null}
                className={["te1-ed", it.side === "them" && it.key !== sealKey ? "k169-ghost" : ""].filter(Boolean).join(" ")}
                outer={{ "data-qc152": "msg", "data-te1": "edit", "data-rk": rk(it.key), "data-side": it.side, "data-status": it.status ?? undefined, "data-kind": it.kind ?? undefined, "data-activity": it.activityId }}
                edit={edit} />) })
            : p.editNode;
          return <React.Fragment key={it.key}>{node}</React.Fragment>;
        }
        const clip = desk.clip && (it.activityId === desk.clip.key || it.key === desk.clip.key) ? desk.clip : null;
        const checking = !!desk.checkKey && (it.activityId === desk.checkKey || it.key === desk.checkKey);
        const stamped = !!desk.stampKey && (it.activityId === desk.stampKey || it.key === desk.stampKey);
        return (
          <React.Fragment key={rk(it.key)}>
            <Bubble wordsFirst side={it.side} status={it.status} kind={it.kind} title={clip ? `You sent ${first} your materials` : roles?.get(it.key) === "offer" ? offerLine169(first) : it.title} date={it.date} dated={it.dated}
              stamp={it.stamp} viaIcon={it.side === "me" ? viaKind(it.via) : null}
              q169={roles ? { role: roles.get(it.key) ?? null, live: it.key === liveKey, quote: it.kind === "nudge" ? quoteOfQuery(thread) : null, vars: lifeVars(it.status, it.side, it.kind) } : null}
              fullDate={k169 && it.dayMs != null ? fullDay(it.dayMs) : null}
              confirm={!!matched?.has(it.key)}
              tint={it.tint} grey={it.grey} initials={r.initials} chips={clip ? clipChip(clip) : chips(it.chips, it.key)} via={it.via} quote={it.quote} follows={it.follows} nth={it.nth} sub={it.sub} noteSub={it.t === "msg" && it.lead ? it.lead : null}
              className={[k169 && it.side === "them" && it.key !== sealKey ? "k169-ghost" : "", k169 && it.replaced ? "k169-rp" : "", (p.freshKey && (it.activityId === p.freshKey || it.key === p.freshKey) && !alias.current.map.has(it.key)) || enter.includes(it.key) ? "new" : "", checking ? "qc153-chk" : "", stamped ? "qc153-lgd" : "", out ? "qc160-out" : ""].filter(Boolean).join(" ") || undefined}
              mark={checking ? <span className="qc153-chkw" data-qc153="checking">Checking</span> : stamped ? <span className="qc153-stamp" data-qc153="logged">Logged</span> : null}
              outer={{ "data-qc152": "msg", "data-rk": rk(it.key), "data-side": it.side, "data-status": it.status ?? undefined, "data-kind": it.kind ?? undefined, "data-activity": it.activityId, "data-field": it.key === "field-nudge" ? "" : undefined,
                "data-qc168-host": live168 && it.key !== "field-nudge" && !out ? "" : undefined,
                ...(out ? { "data-leaving": "", "aria-hidden": true, inert: true } : {}), style: { animationDelay: playing ? `${150 + i * 200}ms` : `${i * 45}ms` } }}
              /* v161 — a nudge drawn from the query's field has no activity to edit. v168 — the pencil on the bubble's
                 corner (the "✎ Edit" pill is gone); it opens that step where its bubble is */
              after={it.key === "field-nudge" || !live168 || out ? null : <EditPen label={it.title} data={{ "data-qc168-k": `step:${it.activityId ?? it.key}` }}
                onOpen={() => g168(() => {
                  const row = it.activityId ? rootRef.current?.querySelector<HTMLElement>(`[data-qc152='thread'] > [data-activity='${CSS.escape(it.activityId)}']`) : null;
                  pin.current = row && it.activityId ? { id: it.activityId, top: row.offsetTop } : null;
                  p.onEditStep(it.activityId ?? null);
                })} />} />
          </React.Fragment>
        );
      }), ...draftNode]}
      {desk.typing ? (
        /* v53 (D8): while the To-do's questions are open, the writer is "typing" where the new step will go */
        <div className="qc152-m me qc153-typing" data-qc153="typing"><div className="qc152-bx" data-qc152="bubble"><span className="qc153-dots" aria-label="Being logged"><i /><i /><i /></span></div></div>
      ) : null}
    </div>
  );

  /* §2.6 the Agent tab */
  const ask = askChips(d.asks, d.sentLabels);
  /* v158 §3 / v167 §B — the Agent tab: three tiles, what the agent asks for, and the row to the agent's full card. Every
     value is the agent's own record (lib/qcCardView). A tile or the asks list opens the agent's card at that detail.
     The agent is always named, never a pronoun. */
  const agentPane = p.practice ? <p className="qc139-pagent" data-qc139="pip-agent">{p.practice.agentLine}</p> : (
    <AgentTab158 first={first} initials={r.initials} nowMs={nowMs} weeks={d.agentWeeks} nrmn={d.nrmn} how={d.how} queriedVia={d.queriedVia}
      sentMs={r.sentMs ?? null} lastHeardMs={d.lastHeardMs} lastHeardWhat={d.lastHeardWhat ?? null} k169={k169 ? { heard: heard169(d.steps), heardWords: heardWords169(d.steps) } : null} asks={ask} hasAsks={d.asks.length > 0}
      onOpen={(k) => g168(() => (profileIn && p.onSaveProfile ? openProf(k) : p.onAgentField(k === "weeks" ? "reply" : k === "method" ? "method" : "materials")))}
      onFullCard={() => g168(() => p.onAgentField(null))} editing={prof?.k ?? null} just={just}
      heardWhy={why(d.lastHeardMs != null ? `From ${first}’s latest reply on Tracking` : `Fills in when you record ${first}’s reply`)} />
  );

  /* v158 §4 — the Materials tab, by what each thing went with (lib/qcThread152 materialGroups). v168: each group edits
     its own items here, saved through its step's own save with the date unchanged (the page's `matEdit`); a pending
     group's ghost row keeps v167's door, the send journey. The tab never changes. */
  /* v169 — a closed query shows what went, never a request that will not be answered now */
  const groups = materialGroups(d.steps, { nowMs }).filter((g, i) => !(k169 && g.pending && d.state === "closed") && !(mut168("169C2") && i > 0));
  const matEdit0 = live168 && p.matEdit ? {
    ...p.matEdit,
    chips: (id: string, mats: StepMaterial[], onChange: (m: StepMaterial[]) => void, stepMs: number) => (
      /* v168.1 — the open group is the tab's own rows (lock L15's mutation draws the chips) */
      <MatChips id={id} mats={mats} onChange={onChange} env={p.matEdit!.env} stepMs={stepMs} request={false} addLabel="+ Add" look={mut168("15") ? "chips" : "rows"} />),
  } : null;
  const matEdit = matEdit0 && mut168("6") ? { ...matEdit0, save: async (g: { activityId: string | null }) => { openStep(g.activityId ?? queryStepId); return false; } } : matEdit0;
  /* v169 — Materials counts every item sent or asked for so far, Notes the writer's notes; nothing at none */
  const tabCount = (t: CardTab152): React.ReactNode => {
    const n = !k169 ? 0 : t === "materials" ? materialCount(groups) : t === "notes" ? p.noteCount ?? 0 : 0;
    return n ? <span className="k169-tc" data-k169="count">{n}</span> : null;
  };
  const matPane = (
    <MaterialsTab158 k169={k169 ? { first } : null} groups={groups} packageName={!d.free ? p.packageName ?? null : null} edit={matEdit}
      onAddTo={(g) => { if (g.pending) p.onFoot?.("sent"); }} />
  );

  return (
    <PopCtx.Provider value={pop}>
    <Edit168Ctx.Provider value={ed168}>
    <div ref={rootRef} className={`qc149c qcv-legacy qc152${k169 ? ` k169${playing ? " k169-play" : ""}` : ""}`} data-k169-practice={k169 && p.practice ? "" : undefined} data-k169-desk={k169 && p.desk ? "" : undefined} data-qc149c="card" data-qc152="card" data-mode={view === "read" ? "view" : view} data-view={view} data-qc163-stage={stage}
      data-lean={view === "read" && !jOpen && !p.editingId && !ed168.open && !prof ? undefined : "flat"} data-qc167-prof={prof ? prof.k : undefined} data-qc167-jc={p.composer ? "" : undefined} data-id={r.id} data-state={d.state} data-j={jOpen ? "" : undefined} data-phase={d.foot?.phase ?? undefined}
      data-stage={stage} data-k169-quiet={k169 && quietRow ? "" : undefined} data-quiet={quiet ? "" : undefined} data-qc164="" data-qc168-open={ed168.open ?? undefined} style={stageVars}>
      <div ref={inRef} className="qc152-in">
        <div className="qc152-band" data-qc152="band" data-stage={stage} data-quiet={quiet ? "" : undefined}
          style={{ background: bandBg, color: bandInk(r.status) }}>
          {p.backTo ? <button type="button" className="qc152-bkto" data-qc152="back-to" onClick={() => g168(p.backTo!.onBack)}>← {p.backTo.label}</button> : null}
          {/* v164 — the four-step track and the status name; the footer says whose move it is */}
          <span className="qc164-st" data-qc164="status" role="img" aria-label={ss.label}>
            {k169 && !mut168("169H1") ? (
              /* v169 — the current mark is a white capsule on the track, holding the mark and the status name */
              <span className="qc164-trk" data-qc164="track" aria-hidden="true"><Track169 t={ss.track} status={r.status} name={ss.name} quiet={quietRow} /></span>
            ) : <>
            <span className="qc164-trk" data-qc164="track" aria-hidden="true"><Track153 t={ss.track} status={r.status} /></span>
            <span className="qc164-w" data-qc152="band-word" aria-hidden="true">{ss.name}</span>
            </>}
          </span>
          <span className="qc164-sp" aria-hidden="true" />
          {p.stepCard && p.stepCard.of > 1 ? <>
            <button type="button" className="qc152-x" data-qc152="prev" aria-label="Previous query" title="Previous query" disabled={p.stepCard.at <= 0} onClick={(e) => { const fr = e.currentTarget.closest<HTMLElement>(".spanel"); g168(() => { breatheClose(fr); p.stepCard!.go(-1); }); }}>{PREV}</button>
            <button type="button" className="qc152-x" data-qc152="next" aria-label="Next query" title="Next query" disabled={p.stepCard.at >= p.stepCard.of - 1} onClick={(e) => { const fr = e.currentTarget.closest<HTMLElement>(".spanel"); g168(() => { breatheClose(fr); p.stepCard!.go(1); }); }}>{NEXT}</button>
          </> : null}
          {/* v168 — no pencil on the band: each thing is edited where it is. Its ⋯ holds the two things that are the
              whole query's: moving it to another agent, and deleting it */}
          {mut168("1") ? <button type="button" className="qc152-x" data-qc152="pencil" aria-label="Edit this query">{PEN}</button> : null}
          {bandMore ? <button ref={moreRef} type="button" className="qc152-x" data-qc168="band-more" aria-label="More for this query" title="More"
            aria-haspopup="menu" aria-expanded={bandMenu === "menu"} onClick={() => g168(() => setBandMenu((m) => (m === "menu" ? null : "menu")))}>⋯</button> : null}
          <button type="button" className="qc152-x" data-qc149c="close" aria-label="Close the query" title="Close" onClick={() => g168(p.onClose)}>✕</button>
        </div>
        <div className="qc152-agent">
          <span className="qc152-disc" aria-hidden="true">{r.initials}</span>
          <div className="qc152-who">{p.practice ? <span className="k169-ptag" data-qc139="ptag">PRACTICE</span> : null}<div ref={nameRef} className="qc152-nm qcv-open-nm" data-qc149c="name">{r.agentName}</div><div className="qc152-ag" data-qc164="agency">{r.agency || ""}</div></div>
          {/* v164 — no status label (the strip names it); the day sits at the row's end, by the strip's old rule */}
          {k169 ? <span className="k169-since" data-k169="since" {...why("Counted from the step’s date. Change it on its step in Tracking")}>{sinceLine(r.status, d.steps, d.closedMs, nowMs, (r.query ? openRequestOf(r.query)?.askedMs : null) ?? stageMs(r.query?.lastStatusChange))}</span>
            : d.state !== "closed" && r.dayN != null ? <span className="qc164-day" data-qc164="day" {...why("Counted from the day you queried. Change that date on its step in Tracking")}>Day {r.dayN}</span> : null}
        </div>
        {view !== "read" ? p.editBody : <>
        {desk.bookRow ? (
          /* v53 (D8): the To-do card's book is one row — its height goes to Tracking */
          <div className="qc153-bkrow" data-qc152="book" data-qc153="book-row"><span>Querying</span><b>{p.msTitle ?? "No manuscript"}</b></div>
        ) : (
        <div className="qc152-ms" data-qc152="book" {...why("A query stays with its book")}>
          <span className="qc152-bk" aria-hidden="true">{BOOK}</span>
          {/* v164 — no "QUERYING" label; the title in --sp-h-card; genre and word count one sentence-case line */}
          <div><b>{p.msTitle ?? "No manuscript"}</b>
            {p.bookChips.length ? <div className="qc164-bkl" data-qc164="book-line">{bookLine164(p.bookChips)}</div> : null}</div>
        </div>
        )}
        <div className="qc152-tabs" role="tablist" aria-label="The query">
          {(["tracking", "agent", "materials", "notes"] as const).map((t) => (
            <button key={t} type="button" role="tab" data-qc152="tab" data-tab={t} aria-selected={p.tab === t} onClick={() => (mut168("5") ? p.onTab(t) : g168(() => p.onTab(t)))}>
              {t === "tracking" ? "Tracking" : t === "agent" ? "Agent" : t === "materials" ? "Materials" : "Notes"}{tabCount(t)}
            </button>
          ))}
        </div>
        <div ref={bodyRef} className="qc152-body" data-qc152="body" role="tabpanel">
          {p.tab === "tracking" ? trackingPane : p.tab === "agent" ? agentPane : p.tab === "materials" ? matPane : <div className="qc152-notes">{p.notes}</div>}
        </div>
        {prof && profileIn ? (
          <ProfileDrawer key={`${r.id}:${prof.k}`} k={prof.k} prof={profileIn} journey={prof.journey} busy={profBusy} onBack={closeProf} onSave={(x) => void saveProf(x)}
            asks={p.asksBody ? (set) => p.asksBody!(profileIn, set) : undefined} />
        ) : null}
        {p.composer ? p.composer : prof ? null : d.foot ? (() => {
          /* v152.2 §3.2 — the footer: two lines, the button, and the quieter link. v158.1: with more than one action it is
             two rows (Foot, below) */
          const ft = footer1522({ ...d.foot, state: d.state, status: r.status, first, nowMs });
          /* v169.1 — gone quiet, on a desktop: one row, Close the query and the nudge beside it (the same journeys). "They
             replied" moves to the strip's ⋯, so a late reply keeps its door. */
          if (k169 && d.state === "quiet") {
            const q = quietFoot169(d.steps, d.foot.nudgeMs, nowMs);
            const nrmn = !!d.foot.policyClose && !mut168("169N1");
            return <Foot late={false} icon={{ k: "clock" }} lead="Gone quiet" sub={nrmn ? `No reply means no from ${first}` : q.sub} inline
              primary={{ label: "Close the query", tone: "navy", act: "close", run: () => g168(() => p.onFoot?.("close")), hook: { "data-qc152": "reply-btn" } }}
              /* v169.1.1 — no reply means no: no nudge, against the agent's own policy (Expected back v2.1's one rule) */
              others={[nrmn ? { label: "Record it", act: "resp", run: () => g168(() => p.onFoot?.("resp")), hook: { "data-qc1522": "foot-link" } }
                : { label: q.nudged ? "Nudge again" : "Nudge", act: "nudge", run: () => g168(() => p.onFoot?.("nudge")), hook: { "data-qc1522": "foot-link" } }]}
              under={nrmn || mut168("169N2") ? null : { label: "Heard back? Record it", act: "resp", run: () => g168(() => p.onFoot?.("resp")), hook: { "data-k169": "heard" } }}
              outer={{ "data-qc1522": "footer", "data-act": "close" }} />;
          }
          const primary = ft.button ? { label: ft.button.label, tone: ft.button.tone, act: ft.button.act as string, run: () => g168(() => p.onFoot?.(ft.button!.act)), hook: { "data-qc152": "reply-btn", ...(p.practice ? { "data-door": ft.button.act } : {}) } as Record<string, string> } : null;
          const linkA = ft.link ? { label: ft.link.label, act: ft.link.act as string, run: () => g168(() => p.onFoot?.(ft.link!.act)), hook: { "data-qc1522": "foot-link" } } : null;
          const repliedA = ft.replied ? { label: ft.replied.label, act: "resp", run: () => g168(() => p.onFoot?.("resp")), hook: { "data-qc1522": "foot-replied" } } : null;
          /* Thread lifecycle v2 (L10) — the reply date is drawn once: where the footer shows the wait bar, its icon is the
             query's plain status glyph, never the progress ring as well */
          /* Card replies v1 (BAKED 1) — while a request is open and nothing has gone, the door to the agent's reply is a line
             of text above the footer; the footer itself is unchanged. It opens the same journey the card opens. */
          const door = k169 && d.state === "materials" && !p.practice && p.onFoot ? (
            <div className="crv1-door" data-crv1="door">Heard from {first} since? <button type="button" className="crv1-lnk" data-crv1="door-link" onClick={() => g168(() => p.onFoot?.("resp"))}>Log their reply</button></div>
          ) : null;
          return <>{door}<Foot late={ft.late} icon={share != null ? { k: "stage", status: r.status } : ft.icon} lead={ft.lead} sub={ft.sub} primary={primary} others={[linkA, repliedA]} bar={share}
            outer={{ "data-qc1522": "footer", "data-act": ft.button?.act ?? "none" }} /></>;
        })() : (
          <Foot late={box.late} icon={box.icon} lead={box.lead} sub={box.sub}
            primary={{ label: box.button, tone: box.tone, act: box.act, arrow: true, run: () => g168(() => p.onReply(box.act)), hook: { "data-qc152": "reply-btn" } }}
            others={[box.second ? { label: box.second.label, act: box.second.act, run: () => g168(() => p.onReply(box.second!.act)), hook: { "data-qc152": "reply-second" } } : null]}
            outer={{ "data-act": box.act }} />
        )}
        </>}
        {bandMenu === "menu" ? (
          <CardMenu root={inRef.current} anchor={moreRef.current} onClose={() => setBandMenu(null)} label="This query" hook="band-menu">
            {/* Card replies v1 (BAKED 2) — "{First} replied" in every state a reply can be recorded in (v169.1 had it on gone
                quiet only); the rows below are untouched */}
            {k169 && d.state !== "closed" ? <CardMenuItem label={`${first.charAt(0).toUpperCase()}${first.slice(1)} replied`} data={{ "data-act": "replied" }} onPick={() => { setBandMenu(null); p.onFoot?.("resp"); }} /> : null}
            {p.moveTo ? <CardMenuItem label="Move to another agent" data={{ "data-act": "move" }} onPick={() => setBandMenu("move")} /> : null}
            {p.onDeleteQuery ? <CardMenuItem label="Delete this query" rust data={{ "data-act": "delete" }} onPick={() => { setBandMenu(null); if (!mut168("12")) p.onDeleteQuery!(); }} /> : null}
          </CardMenu>
        ) : null}
        {bandMenu === "move" && p.moveTo ? (
          <CardMenu root={inRef.current} anchor={nameRef.current} onClose={() => setBandMenu(null)} label="Who’s this query to?" hook="move-menu">
            <div className="ph">Who’s this query to?</div>
            {p.moveTo.agents.map((a) => <CardMenuItem key={a.id} on={a.id === r.query.agentId} label={a.name} sub={a.agency} data={{ "data-v": a.id }}
              onPick={() => { setBandMenu(null); if (a.id !== r.query.agentId && !mut168("11")) void p.moveTo!.onMove(a.id); }} />)}
            <div className="pf">Moves this query to another agent. Their details come with them.</div>
          </CardMenu>
        ) : null}
        {toastGone ? (
          /* v160 — the toast that timed out or was replaced leaves over 220ms (a copy: the live one is already gone) */
          <div key={toastGone.k} className="qc1522-toast qc160-tout" aria-hidden="true" data-qc160="toast-out"
            ref={(el) => { if (el && !el.dataset.out) { el.dataset.out = "1"; const k = toastGone.k; toastOut(el, () => setToastGone((g) => (g && g.k === k ? null : g))); } }}>
            <span>{toastGone.msg}</span>{toastGone.undo ? <button type="button" tabIndex={-1}>Undo</button> : null}
          </div>
        ) : null}
        {toast ? <div className="qc1522-toast" role="status" data-qc1522="toast"><span>{toast.msg}</span>{toast.onUndo ? <button type="button" data-qc1522="undo" onPointerDown={(e) => pressAtPointer(e.currentTarget.closest<HTMLElement>(".spanel"))} onClick={(e) => { const u = toast?.onUndo; if (u) pressThen(e.currentTarget.closest<HTMLElement>(".spanel"), u, true); }}>Undo</button> : null}</div> : null}
        {p.burst ? <div key={p.burst} className="qc1522-burst" aria-hidden="true" data-qc1522="burst">{Array.from({ length: 46 }, (_, k) => <i key={k} style={{ left: `${(k * 37) % 100}%`, background: ["#f2ebe0", "#f3d3c6", "#d3dce7", "#cbd9be"][k % 4], animationDelay: `${(k % 7) * 0.08}s` }} />)}</div> : null}
      </div>
      {tip.node}
    </div>
    </Edit168Ctx.Provider>
    </PopCtx.Provider>
  );
};
