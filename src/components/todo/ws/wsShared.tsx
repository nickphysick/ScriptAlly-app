/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tasks overview v1 (design-refs/tasks-overview-v1) — WHAT THE TO-DO LIST AND THE TASKS OVERVIEW SHARE, moved out of
 * TodoWorkspace unchanged so the two pages read one count, one order and one row face:
 *   · `useDeskCounts` — every task's own desk's day count (v3.2's "one count everywhere"), keyed by the task;
 *   · `useSetUpLeft` — the Dashboard's set-up steps left (Dashboard first days v1), never stored;
 *   · `listOrder` — the list's order on arrival (the grouping the writer keeps, Housekeeping folded);
 *   · `TaskGlyph` and `RowFace` — the row's glyph, its title and agency line, and its days chip.
 * ⚠️ MOVED, NOT REBUILT. Each body is the code that stood in TodoWorkspace; the list draws its rows through these.
 */
import React, { useMemo } from "react";
import { useScriptAllyDb } from "../../../lib/db";
import { scopeQueries } from "../../../lib/manuscriptScope";
import { activeManuscriptOf } from "../../../lib/events";
import { setUpHiddenFor, setUpPathOf, setUpRows, setUpShown } from "../../../lib/setUp";
import { WS_GROUPINGS, stageVars, wsSections, wsStage, type WsGroupId, type WsGrouping, type WsTask } from "../../../lib/todoWs";
import { RAIL_GROUPS } from "./WsRail";
import { tuckFigure } from "../../../lib/todoArrival";
import { QueryStatus, type Query } from "../../../types";
import { requestAskedAt } from "../../../lib/stageDates";
import { useThreadAsks } from "./useThreadAsks";
import { NUDGE_MARK } from "../../queries/centre/QcBubble152";
import { StatusDot } from "../../StatusDot";
import { FORM, QUIET_MARK, TICK } from "./WsControls";
import { deskCount, startFigure, type DeskCount } from "./wsStartDays";
import type { QuietFacts } from "../../../lib/todoWs";
import { ROW_MARK_WORDS, rowMark } from "../../../lib/todoRowMark";

const initialsOf = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0] ?? "").slice(0, 2)).toUpperCase() || "··"; };

/** v3.1 · Phase 2 — the one day count: each task's, as its own desk's timeline draws it (moved from TodoWorkspace) */
export function useDeskCounts(all: readonly WsTask[], now: number, today: Date, quietFacts: (t: WsTask) => QuietFacts) {
  const { activities, currentUser } = useScriptAllyDb();
  /* Thread truth lock v1 — a request task whose query holds no request date counts from the day its thread draws (the
     import's day, Nick 14 Dec): only those threads are read (useThreadAsks); every other count reads the same day off the
     query. The open send desk reads its own query's thread (TodoWorkspace `jAsk`). */
  const askQueries = useMemo(() => {
    const out: Query[] = [];
    for (const t of all) if (t.query && (t.kind === "send" || t.kind === "rr") && requestAskedAt(t.query) == null) out.push(t.query);
    return out;
  }, [all]);
  const asks = useThreadAsks(currentUser?.id, askQueries);
  const askOf = (id: string) => asks.get(id)?.ms;
  const logs = useMemo(() => {
    const m = new Map<string, typeof activities>();
    for (const a of activities) { if (!a.queryId) continue; const l = m.get(a.queryId); if (l) l.push(a); else m.set(a.queryId, [a]); }
    for (const l of m.values()) l.sort((x, y) => String(x.date).localeCompare(String(y.date)));
    return m;
  }, [activities]);
  const counts = useMemo(() => {
    const m = new Map<string, DeskCount | null>();
    for (const t of all) m.set(t.key, deskCount(t, { today, nowMs: now, logOf: (id) => logs.get(id) ?? [], askOf, quietFacts }));
    return m;
  }, [all, logs, asks, today, now, quietFacts]); // eslint-disable-line react-hooks/exhaustive-deps
  const countOf = (t: WsTask): DeskCount | null => (counts.has(t.key) ? counts.get(t.key) ?? null : deskCount(t, { today, nowMs: now, logOf: (id) => logs.get(id) ?? [], askOf, quietFacts }));
  const daysOf = (t: WsTask): number | null => countOf(t)?.days ?? null;
  return { counts, countOf, daysOf };
}

/** Dashboard first days v1 · Phase 4 — the set-up steps (the Dashboard's own derivation, never stored; moved from TodoWorkspace) */
export function useSetUpLeft() {
  const db = useScriptAllyDb();
  const { manuscripts, agents, queries, currentUser } = db;
  const suMs = activeManuscriptOf(manuscripts);
  const suPath = setUpPathOf(currentUser, suMs);
  const suQueries = scopeQueries(queries, suMs?.id ?? null).length;
  const suAll = useMemo(() => setUpRows({ path: suPath, manuscripts, agentCount: agents.length, scopedQueryCount: suQueries, versions: db.versions ?? [], activeManuscript: suMs }),
    [suPath, manuscripts, agents.length, suQueries, db.versions, suMs]);
  const suRows = setUpShown(suAll, suQueries > 0 && setUpHiddenFor(currentUser, suMs?.id ?? null)) ? suAll : [];
  const suLeft = suRows.filter((r) => !r.done);
  return { suMs, suPath, suQueries, suRows, suLeft };
}

/** the grouping the writer keeps (v55 D6: `todoPrefs.trayGrouping`), else Category */
export function savedGrouping(prefs: { trayGrouping?: WsGrouping } | undefined): WsGrouping {
  return WS_GROUPINGS.some((g) => g.id === prefs?.trayGrouping) ? prefs!.trayGrouping! : "category";
}

/** the groups the list holds folded when it opens (v53 D4: Housekeeping) */
export const SHUT_ON_ARRIVAL: ReadonlySet<string> = new Set(["house"]);

/** the list's order as it opens: its sections, longest waited first, the folded groups left out (TodoWorkspace's `order`) */
export function listOrder(all: readonly WsTask[], grouping: WsGrouping, daysOf: (t: WsTask) => number | null, shut: ReadonlySet<string> = SHUT_ON_ARRIVAL): WsTask[] {
  return wsSections(all, grouping, daysOf).flatMap((s) => (shut.has(s.id) ? [] : s.tasks));
}

/**
 * v53 (D4): every row leads with its glyph — the query's status (StatusDot), a nudge's "!" ring, Gone quiet's dotted
 * ring, a form for housekeeping, a real tick for the writer's own task. A disc (`cls` given) carries its own stage
 * colours, as the row carries them for its glyph. (TodoWorkspace's `avatar`, moved.)
 */
export function taskGlyph(t: WsTask, cls?: string): React.ReactNode {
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
}

/**
 * The row's face: its glyph, its title and agency line, and its figure — Housekeeping's "Quick fill", else the days chip
 * (To-do journeys v1 · Phase 1: "{n} days" in a pill, the whole wording its title and accessible name).
 */
/**
 * To-do workspace v2 · A5 (design-refs/todo-workspace-v2 `.gi`) — THE TO-DO LIST ROW'S ICON: no colour. A 30px white disc
 * with a #bfb6a8 ring holding the row's glyph in ink: a row about a query shows that query's stage (the StatusDot mark)
 * at `stage`, the stage the page's query card preview reads (TodoWorkspace's `cardRows`), so the row and the card agree;
 * an own task keeps its tick and housekeeping its form. At the top right, the corner mark (lib/todoRowMark): "They
 * asked", "You sent" or "Past its date", each with its words as the text alternative.
 * The list only: the folded rail, the Overview and Where to start's discs keep `taskGlyph`.
 */
const MARK_IN = <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M8 2L2.5 7.5M2.5 3.6v3.9h3.9" /></svg>;
const MARK_OUT = <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 8l5.5-5.5M3.6 2.5h3.9v3.9" /></svg>;
export function listGlyph(t: WsTask, stage: QueryStatus | null): React.ReactNode {
  const k = t.kind === "own" ? "own" : t.group === "house" ? "form" : stage ? "glyph" : undefined;
  const mark = rowMark(t);
  return (
    <span className="tw2-gi" data-tws="glyph" data-tw2-k={k}>
      <span className="tws-av" data-k={k} aria-hidden="true">
        {k === "own" ? TICK : k === "form" ? FORM : stage ? <StatusDot status={stage} overrideSize={18} decorative /> : initialsOf(t.agentName || t.title)}
      </span>
      {mark ? <i className="tw2-mk" data-tw2-mark={mark} role="img" aria-label={ROW_MARK_WORDS[mark]} title={ROW_MARK_WORDS[mark]}>{mark === "late" ? <span aria-hidden="true">!</span> : mark === "in" ? MARK_IN : MARK_OUT}</i> : null}
    </span>
  );
}

export const RowFace: React.FC<{ t: WsTask; count: DeskCount | null; nowMs: number; glyph?: React.ReactNode;
  /** Asked again v1.2 — a send row on a request for more: "{Agent name} · Pages 11 to 60, synopsis" (requestVoice `sendRowLine`) */
  sub?: string | null }> = ({ t, count, nowMs, glyph, sub }) => {
  const fig = startFigure(t, count, nowMs);
  return (
    <>
      {glyph ?? taskGlyph(t)}
      <span className="tws-tx"><b>{t.title}</b><span data-tws="row-sub">{sub ?? (t.kind === "own" ? "Your task" : t.agency || t.agentName || "")}</span></span>
      {t.group === "house" ? <span className="tws-qf" data-tws="quick-fill">Quick fill</span>
        : fig ? (() => { const f = tuckFigure(fig); const full = [fig.n, fig.words].filter(Boolean).join(" "); return (
            <span className="tws-du tjl-chip" data-tws="figure" data-late={fig.late ? "" : undefined} title={full} aria-label={full} role="img">
              <span className="tws-du1" aria-hidden="true"><b>{f.n}</b>{f.unit ? <> <span>{f.unit}</span></> : null}</span>
            </span>
          ); })() : <span className="tws-du" data-tws="figure" />}
    </>
  );
};

/**
 * Tasks overview v1 — THE PILES, IN THE PILES' ORDER (the rail's: Agents are waiting, Nudges, Gone quiet, Your tasks,
 * Housekeeping), each with its tasks in the list's order; only the piles with anything in them. The Overview's sections
 * read it (the To-do list's breakdown bar, its other reader, went in To-do denser list v1).
 */
export function pilesInOrder(catSections: readonly { id: string; tasks: WsTask[] }[]): { id: WsGroupId; name: string; tasks: WsTask[] }[] {
  const byId = new Map(catSections.map((s) => [s.id, s.tasks]));
  return RAIL_GROUPS.map((g) => ({ id: g.id, name: g.name, tasks: byId.get(g.id) ?? [] })).filter((g) => g.tasks.length > 0);
}
