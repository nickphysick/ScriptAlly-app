/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * QcOpenCard — the open query, DOCKED to the right of every view (Query Centre v11).
 *
 * It is the app's existing query drawer, re-housed: the same data, the same three tabs (Tracking ·
 * Agent · Notes) whose bodies arrive as nodes built by the page, the same actions, the same
 * Correction UI (it lives inside the Tracking tab's timeline). What changes is where it lives — a
 * sticky card in the stage's right column, not a panel over the page — and how it looks. Under 900px
 * of main column the page mounts today's `QueryPanel` drawer instead; this component is never an
 * overlay and never draws a scrim.
 *
 * ⚠️ IT CAPS ITSELF TO THE SCROLLPORT, NEVER TO `100vh`. The scroller starts below the shell's bar,
 * so `100vh` over-claims by that offset; `WorkspacePageGrid` publishes `--wpg-port-h` for exactly
 * this reader. The body scrolls inside the frame and the footer is pinned.
 *
 * ⚠️ THE TAB BODIES SIT INSIDE `.qcv-legacy`, where the page's font reset stops: the timeline, the
 * notes thread and the agent tab were written against brand.tsx's defaults.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AgentDisc } from "../../shared/AgentDisc";
import { StatusDot } from "../../StatusDot";
import { FramedCard } from "../../containers/FramedCard";
import { queryVerbs } from "../../../lib/queryRowFacts";
import { turnFor } from "../../../lib/queryCardFacts";
import { STAGE_NAME, factLine, primaryActionLabel, standLine, tileCourt, type QcRow } from "../../../lib/qcSummary";
import { TAB_KEY, readTab, PANEL_TAB_EVENT, type PanelTab } from "../QueryPanel";
import { QcMenu } from "./QcMenu";
import { keptTracking, leadDoors } from "../../../lib/queryActions/entry";
import type { DrawerMode } from "../../../lib/queryActions/drawerStore";
import type { SubmissionPackage } from "../../../types";
import { formatDate } from "../../../lib/dates";
import "./qcvPage.css";
import "./qcvOpen.css";
import "./qcvOpenPanel.css";
import "../panel/panelTabs.css";
import { stageName } from "../../../lib/stageWords";

export type OpenAction = "nudge" | "snooze" | "closed" | "suggestClose";

/** "14 Mar", and the year only when it is not this one. */
const dayOf = (ms: number, nowMs: number): string =>
  formatDate(new Date(ms), new Date(ms).getFullYear() === new Date(nowMs).getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
const sentence = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const QcOpenCard: React.FC<{
  row: QcRow;
  nowMs: number;
  /** The live packages — for a retired tag and a migrated query's name only; what went is the query's. */
  packages?: readonly SubmissionPackage[];
  /** Clear the selection — the view goes back to full width. */
  onClose?: () => void;
  /**
   * Contact list v16 §F — the query was opened from its agent's panel: the masthead leads with "← Back to {first}",
   * and there is no Agent tab (the reader came from the agent).
   */
  backTo?: { label: string; onBack: () => void } | null;
  manuscriptTitle: string | null;
  /** Audience, genre, word count — each omitted where the manuscript does not state it. */
  manuscriptTags: readonly string[];
  /** The handlers receive their BUTTON: the desks and popovers notch to the control that opened them. */
  onPrimary: (anchor: HTMLElement) => void;
  onAction: (action: OpenAction, anchor: HTMLElement) => void;
  liveAction?: "primary" | OpenAction | null;
  tracking: React.ReactNode;
  agentTab: React.ReactNode;
  notesTab: React.ReactNode;
  noteCount: number;
  /**
   * Query actions v1 — the footer's doors, by status (the mock's table, `cardDoors`). When given,
   * the footer draws one button per door and the ⋯ menu keeps only what no door covers (snooze).
   */
  onDoor?: (mode: DrawerMode, anchor: HTMLElement) => void;
  /** Query actions v1 (D7) — the quiet "Delete query" at the footer's right, behind an inline confirm. */
  onDeleteQuery?: () => void;
  /**
   * Query panel v1 §B — how the manuscript is named. The Query Centre already names it, so the card says
   * nothing ("none"); opened over any other page it is one muted caption under the head ("caption").
   */
  manuscript?: "none" | "caption";
  /** v139 §B — the page guide's practice query: a PRACTICE tag in the masthead, faint stripes on it, and the tab it is
   *  left on is not remembered */
  practice?: boolean;
}> = ({ row, nowMs, packages = [], onClose, manuscriptTitle, manuscriptTags, onPrimary, onAction, liveAction = null, tracking, agentTab, notesTab, noteCount, onDoor, onDeleteQuery, manuscript = "none", backTo = null, practice = false }) => {
  const [askDelete, setAskDelete] = useState(false);
  const [tab, setTab] = useState<PanelTab>(readTab);
  /* v138.2 §C — "Open the full timeline →" asks for Tracking even when this card is already open */
  useEffect(() => {
    const on = (e: Event) => setTab((e as CustomEvent<PanelTab>).detail);
    window.addEventListener(PANEL_TAB_EVENT, on);
    return () => window.removeEventListener(PANEL_TAB_EVENT, on);
  }, []);
  /* opened from the agent's panel there is no Agent tab: a remembered "agent" reads as Tracking there */
  const shownTab: PanelTab = backTo && tab === "agent" ? "tracking" : tab;
  const pickTab = (t: PanelTab) => { setTab(t); if (practice) return; try { sessionStorage.setItem(TAB_KEY, t); } catch { /* the default is fine */ } };
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const closeMore = useCallback(() => setMoreOpen(false), []);

  /* ⚠️ ONE PREDICATE decides what a query offers — `queryVerbs`, the same one the drawer reads */
  const verbs = queryVerbs(turnFor(row.status));
  const action = primaryActionLabel(row.status);
  /* Query panel v1 §C — the next move is the primary (`panelDoors`); a year of silence leads with Close */
  /* `leadDoors` is the list tray's predicate too: after "Keep tracking" Close stops leading both, and the ⋯ menu
     offers "Suggest closing again" to clear the flag */
  const doors = onDoor ? leadDoors(row) : [];
  const keepTracking = keptTracking(row);
  const more: { key: OpenAction; label: string }[] = onDoor
    ? [
      ...(verbs.nudge ? [{ key: "snooze" as const, label: "Snooze the nudge" }] : []),
      ...(keepTracking && row.court === "agent" ? [{ key: "suggestClose" as const, label: "Suggest closing again" }] : []),
    ]
    : [
      ...(verbs.nudge ? [{ key: "nudge" as const, label: "Nudge the agent" }, { key: "snooze" as const, label: "Snooze the nudge" }] : []),
      ...(verbs.markClosed ? [{ key: "closed" as const, label: "Mark closed" }] : []),
    ];

  const court = tileCourt(row.status) ?? "closed";
  /* rust in the footer: an agent's reply past its date, or the writer's own send-by date gone */
  const over = row.pastExpected || (row.court === "you" && row.expectedMs != null && row.expectedMs < nowMs);
  const dayLine = row.court === "closed"
    ? (row.stageStartMs != null ? `Closed ${dayOf(row.stageStartMs, nowMs)}` : null)
    : [row.dayN != null ? `Day ${row.dayN}` : null, row.sentMs != null ? `queried ${dayOf(row.sentMs, nowMs)}` : null].filter(Boolean).join(" \u00b7 ") || null;

  return (
    <FramedCard as="aside" container={false} probe="open" className={`qcv-open qcv-own${practice ? " qcv-open--practice" : ""}`} frameClassName="qcv-open-fr"
      label={`${row.agentName}, ${row.agency}`}
      rest={{ "data-status": row.status, "data-id": row.id, "data-court": court, "data-over": over ? "true" : undefined, "data-tab": shownTab }}>
      {/* Query panel v2 §A — the masthead: navy, the court's colour along its top edge, and nothing in small capitals.
          Whose court it is in is said by that colour, the disc and the footer's line, never by a label. */}
      <header className="qcv-open-mast" data-qcv="open-mast">
        {backTo ? <button type="button" className="qcv-open-back" data-qcv="open-back" onClick={backTo.onBack}>{"\u2190"} {backTo.label}</button> : null}
        <div className="qcv-open-who">
          <AgentDisc initials={row.initials} standing={row.court === "closed" ? "closed" : "querying"} className="qcv-open-ini" />
          <div className="qcv-open-whotx">
            {practice ? <span className="qcv-open-ptag" data-qc139="ptag">PRACTICE</span> : null}
            <h2 className="qcv-open-nm">{row.agentName}</h2>
            <span className="qcv-open-ag">{row.agency}</span>
          </div>
          {onClose && (
            <button type="button" className="qcv-open-x" data-qcv="open-close" aria-label="Close this query" onClick={onClose}><span aria-hidden="true">{"\u00d7"}</span></button>
          )}
        </div>
        <p className="qcv-open-line">
          <span className="qcv-open-pill"><StatusDot status={row.status} overrideSize={14} decorative />{stageName(row.status, { id: row.id })}</span>
          {dayLine && <span className="qcv-open-day" data-qcv="open-day">{dayLine}</span>}
        </p>
        {/* over a page that does not already name the manuscript, one muted caption says which book this is */}
        {manuscript === "caption" && manuscriptTitle && (
          <p className="qcv-open-for" data-qcv="open-for">for <i>{manuscriptTitle}</i></p>
        )}
        <div className="qcv-open-tabs" role="tablist" aria-label="Query detail">
          {(backTo ? (["tracking", "notes"] as const) : (["tracking", "agent", "notes"] as const)).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={shownTab === t} onClick={() => pickTab(t)}>
              {t === "tracking" ? "Tracking" : t === "agent" ? "Agent" : noteCount > 0 ? <>Notes <i className="qcv-open-tabn">{"\u00b7"} {noteCount}</i></> : "Notes"}
            </button>
          ))}
        </div>
      </header>

      <div className="qcv-open-body">
        <div className="qcv-open-tab qcv-legacy" role="tabpanel">
          {shownTab === "notes" ? notesTab : shownTab === "agent" ? agentTab : tracking}
        </div>
      </div>

      {/* §C — on the Notes tab the composer is the foot (the notes thread draws it): the action footer steps aside */}
      {shownTab === "notes" ? null : <>
      <div className="qcv-open-ft" data-qcv="open-foot">
        <p className="qcv-open-stand"><b>{standLine(row)}</b><span>{sentence(factLine(row, nowMs))}</span></p>
        {more.length > 0 && (
          <button ref={moreRef} type="button" className={`qcv-open-more${liveAction && liveAction !== "primary" ? " qcv-open-more--live" : ""}`} aria-haspopup="menu" aria-expanded={moreOpen}
            aria-label={`More actions for ${row.agentName}`} data-qcv="open-more" onClick={() => setMoreOpen((o) => !o)}>
            <i aria-hidden="true">···</i>
          </button>
        )}
        {!onDoor && action && (
          <button type="button" className={`qcv-open-act${liveAction === "primary" ? " qcv-open-act--live" : ""}`} data-qcv="open-action" onClick={(e) => onPrimary(e.currentTarget)}>{action}</button>
        )}
      </div>
      {askDelete && onDeleteQuery ? (
        <div className="qcv-open-doors">
          <div className="qcv-open-delc" data-qcv="open-delc" role="alertdialog" aria-label="Delete this whole query?">
            <span><b>Delete this whole query?</b>Its history and reminders go too.</span>
            <button type="button" onClick={() => setAskDelete(false)}>Keep</button>
            <button type="button" className="d" data-qcv="open-del-go" onClick={() => { setAskDelete(false); onDeleteQuery(); }}>Delete</button>
          </div>
        </div>
      ) : (doors.length > 0 || onDeleteQuery) && (
        <div className="qcv-open-doors" data-qcv="open-doors">
          {doors.map((d) => (
            <button key={d.mode} type="button" className={d.primary ? "qcv-open-act" : "qcv-open-cb"} data-qcv={d.primary ? "open-action" : "open-door"} data-door={d.mode}
              onClick={(e) => onDoor!(d.mode, e.currentTarget)}>{d.label}</button>
          ))}
          {onDeleteQuery ? <button type="button" className="qcv-open-cdel" data-qcv="open-del" onClick={() => setAskDelete(true)}>Delete query</button> : null}
        </div>
      )}
      </>}
      {moreOpen && (
        <QcMenu anchor={moreRef.current} label="More actions" onClose={closeMore} placement="up"
          groups={[{ kind: "action", current: "", items: more.map((m) => ({ key: m.key, label: m.label })), onPick: (k) => { if (moreRef.current) onAction(k as OpenAction, moreRef.current); } }]} />
      )}
    </FramedCard>
  );
};

/** The loading card: band, disc, two lines, pill, manuscript block, tab line, three timeline rows, footer. */
export const QcOpenCardSkeleton: React.FC = () => (
  <FramedCard as="aside" container={false} probe="open" className="qcv-open qcv-own" frameClassName="qcv-open-fr" bandClassName="qcv-open-bd" bandFill="#e9e4dc" band={<b className="qcv-open-crt">&nbsp;</b>} rest={{ "aria-hidden": "true" }}>
    <div className="qcv-open-body qcv-skw" style={{ paddingBottom: 18 }}>
      <div className="qcv-open-who"><span className="qcv-sk qcv-sk--r" style={{ width: 42, height: 42 }} /><div><span className="qcv-sk" style={{ width: "70%", height: 17 }} /><span className="qcv-sk qcv-sk--t" style={{ width: "45%", height: 9 }} /></div><span className="qcv-sk qcv-sk--p" style={{ width: 96, height: 24 }} /></div>
      <div className="qcv-open-ms"><span className="qcv-sk" style={{ width: 60, height: 8 }} /><span className="qcv-sk qcv-sk--t" style={{ width: "72%", height: 20 }} /><span className="qcv-sk qcv-sk--t" style={{ width: "55%", height: 16 }} /></div>
      <div className="qcv-open-tabs" style={{ paddingBottom: 9 }}><span className="qcv-sk" style={{ width: 180, height: 14 }} /></div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "16px 1fr 44px", gap: 11, marginTop: 16 }}><span className="qcv-sk qcv-sk--r" style={{ width: 16, height: 16 }} /><span className="qcv-sk" style={{ width: "64%", height: 13 }} /><span className="qcv-sk" style={{ width: 44, height: 9 }} /></div>
      ))}
    </div>
    <div className="qcv-open-ft qcv-skw" data-qcv="open-foot"><span className="qcv-sk" style={{ width: "46%", height: 22 }} /><span className="qcv-sk qcv-sk--p" style={{ width: 150, height: 38, marginLeft: "auto" }} /></div>
  </FramedCard>
);
