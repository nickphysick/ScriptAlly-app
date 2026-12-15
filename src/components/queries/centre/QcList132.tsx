/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * "YOUR QUERIES" — THE LIST (Query Centre v132 §3; ref design-refs/query-centre/query-centre-v132.html
 * `#ws .body`). One sticky label row for the whole panel, court-coloured group bands that fold, flat
 * rows, a "What you sent" cell of a 112px package slot and four material tiles, and styled popups in
 * place of native titles.
 *
 * ⚠️ THE LABELS ARE THE SHARED `ListLabels` + `useStuckPast` (`shell/listTable`), dressed for this
 * page under `.qcw-list`; they lift only while stuck. Labels and rows read ONE grid (`--qcw-cols`).
 *
 * ⚠️ EVERY WORD A ROW SAYS COMES FROM `lib/qcRowLines` (pure, unit-tested): the stand line, the next
 * move, and the cell — whose tiles light from the package EDITION that went (§0.4).
 *
 * ⚠️ THE TRAY IS ABSOLUTE INSIDE THE NEXT-MOVE CELL and is limited to that 284px column, so it can
 * never overlap the "What you sent" cell (W8). Its contents are unchanged: the action · Edit · Close,
 * and a closed row gets Edit only.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { AgentDisc } from "../../shared/AgentDisc";
import { createPortal } from "react-dom";
import { StatusDot } from "../../StatusDot";
import { Mark } from "../QueryCard";
import { ListLabels, useStuckPast, type ListColumn } from "../../shell/listTable/ListTable";
import type { SubmissionPackage } from "../../../types";
import type { ListGroup, GroupBy } from "../../../lib/qcCalView";
import type { QcRow, QcSort } from "../../../lib/qcSummary";
import type { ComingUp } from "../../../lib/qcComingUp";
import { nextDoor } from "../../../lib/queryActions/entry";
import { nextLine, sentCell, standLine } from "../../../lib/qcRowLines";
import { STAGE_NAME, tileCourt } from "../../../lib/qcSummary";
import { QC_INKWELL } from "./qcArt";
import "./qcvList132.css";
import { stageName } from "../../../lib/stageWords";

type Tone = "you" | "quiet" | "waiting" | "closed";
const URGENCY_TONE: Record<string, Tone> = { you: "you", quiet: "quiet", waiting: "waiting", closed: "closed", rest: "waiting" };

const ICON = {
  x: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>,
  pen: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.5 2.5l3 3-7.5 7.5H3v-3z" /><path d="M9 4l3 3" /></svg>,
  clock: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></svg>,
  glass: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6" /></svg>,
  box: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><rect x="2" y="3" width="12" height="3" rx="1" /><path d="M3 6v7h10V6M6.5 9h3" /></svg>,
  pkg: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M3 8l9-4 9 4-9 4z" /><path d="M3 8v8l9 4 9-4V8" /><path d="M12 12v8" /></svg>,
};
const TONE_ICON: Record<Tone, React.ReactNode> = { you: ICON.pen, quiet: ICON.clock, waiting: ICON.glass, closed: ICON.box };

/* ── the popup: one fixed element, placed 10px above its target, clamped 8px inside the window ── */
interface Tip { el: HTMLElement; title: string; line: string }
/* exported for the header's faces (v134 §1), which show this same popup */
export function useTip(rootRef: React.RefObject<HTMLElement | null>) {
  const [tip, setTip] = useState<Tip | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number; ax: number } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "");
  const show = useCallback((el: HTMLElement) => {
    const title = el.dataset.tip ?? "", line = el.dataset.tl ?? "";
    if (!title) return;
    setTip({ el, title, line });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  /* place it once its own size is known */
  useEffect(() => {
    if (!tip || !boxRef.current) { setPos(null); return; }
    const r = tip.el.getBoundingClientRect(), b = boxRef.current;
    const w = b.offsetWidth, h = b.offsetHeight;
    const x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    setPos({ x, y: Math.max(8, r.top - h - 10), ax: r.left + r.width / 2 - x });
  }, [tip]);
  /* tied to the target for assistive technology while it shows */
  useEffect(() => {
    if (!tip) return undefined;
    tip.el.setAttribute("aria-describedby", id);
    return () => tip.el.removeAttribute("aria-describedby");
  }, [tip, id]);
  /* hides on scroll (any scroller) and on Escape */
  useEffect(() => {
    if (!tip) return undefined;
    const off = () => setTip(null);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setTip(null); };
    window.addEventListener("scroll", off, true);
    window.addEventListener("keydown", key, true);
    return () => { window.removeEventListener("scroll", off, true); window.removeEventListener("keydown", key, true); };
  }, [tip]);
  const handlers = {
    onMouseOver: (e: React.MouseEvent) => { const el = (e.target as HTMLElement).closest<HTMLElement>("[data-tip]"); if (el && rootRef.current?.contains(el)) show(el); else if (tip) hide(); },
    onMouseLeave: hide,
    onFocus: (e: React.FocusEvent) => { const el = (e.target as HTMLElement).closest<HTMLElement>("[data-tip]"); if (el) show(el); },
    onBlur: hide,
  };
  /* ⚠️ PORTALLED: `.qcv-page` is a size container (layout containment), which would make it the
     containing block for a fixed popup inside it. */
  const node = tip && typeof document !== "undefined" ? createPortal((
    <div ref={boxRef} id={id} role="tooltip" className={`qcw-tip${pos ? " on" : ""}`} data-qcv="tip"
      style={{ left: pos?.x ?? -9999, top: pos?.y ?? -9999, ["--ax" as string]: `${pos?.ax ?? 0}px` }}>
      <b>{tip.title}</b><span>{tip.line}</span>
    </div>
  ), document.body) : null;
  return { handlers, node };
}

/* ── the "What you sent" cell ── */
const SentCell132: React.FC<{ row: QcRow; pkg: SubmissionPackage | null; nowMs: number; onAdd: () => void; onPackage: () => void }> = ({ row, pkg, nowMs, onAdd, onPackage }) => {
  const m = sentCell(row, pkg, nowMs);
  return (
    <div className="qcw-mats" data-qcv="sent" data-slot={m.slot.kind} data-known={m.known ? "true" : "false"}>
      {m.slot.kind === "package" ? (
        <button type="button" className="qcw-pkg qcw-pkg--on" data-qcv="row-pkg" data-tip={m.slot.title} data-tl={m.slot.line}
          onClick={(e) => { e.stopPropagation(); onPackage(); }}>
          {ICON.pkg}<span className="qcw-pkg-word">{m.slot.name}</span>
        </button>
      ) : m.slot.kind === "add" ? (
        <button type="button" className="qcw-pkg qcw-pkg--add" data-qcv="row-add" data-tip={m.slot.title} data-tl={m.slot.line}
          onClick={(e) => { e.stopPropagation(); onAdd(); }}>
          <span className="qcw-pkg-plus" aria-hidden="true">+</span><span className="qcw-pkg-word">Add</span>
        </button>
      ) : (
        <span className="qcw-pkg qcw-pkg--none" data-qcv="row-pkg-none" aria-hidden="true" />
      )}
      <i className="qcw-sep" aria-hidden="true" />
      {m.tiles.map((t) => (
        <span key={t.kind} className={`qcw-tile${t.state === "sent" ? " on" : ""}`} data-qcv="sent-tile" data-kind={t.kind} data-state={t.state}
          tabIndex={0} role="img" aria-label={`${t.name}: ${t.line}`} data-tip={t.name} data-tl={t.line}>
          <Mark kind={t.kind} />
        </span>
      ))}
    </div>
  );
};

export const QcList132: React.FC<{
  groups: ListGroup[];
  groupBy: GroupBy;
  selectedId: string | null;
  onOpen: (id: string) => void;
  nowMs: number;
  coming?: ReadonlyMap<string, ComingUp>;
  packageOf?: (id: string) => SubmissionPackage | null;
  /** `bucket` is null where the row has no board card and the button is the panel's own primary (a year silent) */
  onAct?: (id: string, bucket: ComingUp["bucket"] | null) => void;
  onEdit?: (id: string) => void;
  onClose?: (id: string) => void;
  onAddSent?: (id: string) => void;
  onOpenPackage?: (packageId: string | null) => void;
  sort: QcSort;
  onSort?: (s: QcSort) => void;
  density?: "comfortable" | "compact";
  /** the search term: its first match in a name or agency is marked */
  find?: string;
  /** the row the keyboard holds (J/K): an inset edge, and its tray showing */
  ringId?: string | null;
}> = ({ groups, groupBy, selectedId, onOpen, nowMs, coming, packageOf, onAct, onEdit, onClose, onAddSent, onOpenPackage, sort, onSort, density = "comfortable", find = "", ringId = null }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const stuck = useStuckPast(boxRef, labelsRef, 0);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const tip = useTip(boxRef);
  const rows = groups.flatMap((g) => g.rows);
  /* §4 · the gentle reflow: when the SET changes the rows fade up 3px — never on first load, so the
     loading frame hands over without a move (W10) */
  const sig = rows.map((r) => r.id).join("|");
  const lastSig = useRef(sig);
  const [flow, setFlow] = useState(0);
  useEffect(() => { if (lastSig.current !== sig) { lastSig.current = sig; setFlow((n) => n + 1); } }, [sig]);
  const hl = (text: string): React.ReactNode => {
    const q = find.trim();
    if (!q) return text;
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? text : <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
  };

  const col = (label: string, key: QcSort | null, align?: "end"): ListColumn => ({
    label, align,
    ...(key && onSort ? { sort: { on: sort === key, reversed: false, onPress: () => onSort(key) } } : {}),
  });
  const columns: ListColumn[] = [col("Agent", "agent"), col("Where it stands", "activity"), col("What you sent", null), col("Next move", "reply", "end")];

  const toneOf = (g: ListGroup): Tone => (groupBy === "attention" || groupBy === "none" ? URGENCY_TONE[g.key] ?? "waiting" : "waiting");
  const artOf = (g: ListGroup, tone: Tone): React.ReactNode => {
    if (groupBy === "status") { const s = g.rows[0]?.status; return s ? <StatusDot status={s} overrideSize={16} /> : ICON.glass; }
    if (groupBy === "package") return ICON.box;
    if (groupBy === "attention" || groupBy === "none") return TONE_ICON[tone];
    return ICON.pen;
  };

  const renderRow = (r: QcRow) => {
    const on = r.id === selectedId;
    const next = coming?.get(r.id) ?? null;
    const nx = nextLine(r, next, nowMs);
    const move = nextDoor(r);
    const closed = r.court === "closed";
    const pkgId = r.query.sentPackageId || r.query.packageId || null;
    const pkg = pkgId ? packageOf?.(pkgId) ?? null : null;
    return (
      <div key={r.id} id={`query-row-${r.id}`} className={`qcw-row${closed ? " qcw-row--closed" : ""}${ringId === r.id ? " kf" : ""}`} data-ring={ringId === r.id || undefined}
        data-qcv="row" data-id={r.id} data-qid={r.id} data-court={tileCourt(r.status) ?? "closed"} data-last={r.lastMs} data-status={r.status} data-you={r.withYou ? "true" : "false"} data-name={r.agentName}
        role="option" aria-selected={on} tabIndex={on || (!selectedId && r === rows[0]) ? 0 : -1}
        onClick={() => onOpen(r.id)}
        onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onOpen(r.id); } }}>
        <div className="qcw-ag" data-qcv="row-agent">
          <AgentDisc initials={r.initials} standing={closed ? "closed" : "querying"} className="qcw-disc" attrs={{ "data-qcv": "row-chip" }} />
          <span className="qcw-agt">
            <b data-qcv="row-name">{hl(r.agentName)}</b>
            <small data-qcv="row-agency">{hl(r.agency)}</small>
          </span>
        </div>
        <div className="qcw-st" data-qcv="row-stand">
          <div className="qcw-ws1"><StatusDot status={r.status} overrideSize={14} /><span>{stageName(r.status, { id: r.id })}</span>{r.withYou && <em className="qcw-ym" data-qcv="your-move-tag">YOUR MOVE</em>}</div>
          <div className="qcw-sub" data-qcv="row-standline">{standLine(r, nowMs)}</div>
        </div>
        <div className="qcw-snt" data-qcv="row-sent">
          <SentCell132 row={r} pkg={pkg} nowMs={nowMs}
            onAdd={() => (onAddSent ?? onEdit)?.(r.id)}
            onPackage={() => onOpenPackage?.(pkgId)} />
        </div>
        <div className="qcw-nx" data-qcv="row-next">
          <div className="qcw-nxt" data-qcv="row-verb">{nx.phrase}</div>
          <div className={`qcw-sub${nx.hot ? " hot" : ""}`} data-qcv="row-nextline" data-hot={nx.hot || undefined}>{nx.line}</div>
          <span className="qcw-tray" data-qcv="row-tray">
            {/* THE ROW'S ONE NEXT MOVE (`nextDoor`): the panel's primary, on every open row, card or no card */}
            {move && !closed && (
              <button type="button" className="qcw-pillbtn" data-qcv="row-act" data-next={move.mode}
                onClick={(e) => { e.stopPropagation(); onAct?.(r.id, next?.bucket ?? null); }}>{move.label}</button>
            )}
            <button type="button" className="qcw-ghost" data-qcv="row-edit"
              onClick={(e) => { e.stopPropagation(); onEdit?.(r.id); }} aria-label={`Edit the query to ${r.agentName}`}><span className="qcw-gw">Edit</span>{ICON.pen}</button>
            {!closed && (
              <button type="button" className="qcw-ghost" data-qcv="row-close"
                onClick={(e) => { e.stopPropagation(); onClose?.(r.id); }} aria-label={`Close the query to ${r.agentName}`}><span className="qcw-gw">Close</span>{ICON.x}</button>
            )}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="qcv-list qcw-list" data-qcv="list" data-v="132" data-density={density} ref={boxRef} {...tip.handlers}>
      <ListLabels columns={columns} stuck={stuck} labelsRef={labelsRef} />
      {groups.map((g) => {
        const tone = toneOf(g);
        const shut = folded.has(g.key);
        const label = g.label || "All queries";
        return (
          <div key={g.key} className={`qcw-grp${shut ? " shut" : ""}`} data-qcv="grp" data-group={g.key}>
            <button type="button" className={`qcw-band qcw-band--${tone}`} data-qcv="gband" data-group={g.key} data-tone={tone}
              aria-expanded={!shut} onClick={() => setFolded((f) => { const n = new Set(f); if (n.has(g.key)) n.delete(g.key); else n.add(g.key); return n; })}>
              <span className="qcw-gart" aria-hidden="true">{artOf(g, tone)}</span>
              <b className="qcw-gt" data-qcv="gband-t">{label}</b>
              <span className="qcw-gn" data-qcv="gband-n">{g.rows.length} {g.rows.length === 1 ? "query" : "queries"}</span>
              {g.hint && <span className="qcw-gh" data-qcv="gband-h">{g.hint}</span>}
              <span className="qcw-chev" aria-hidden="true">▾</span>
            </button>
            {!shut && (
              <div role="listbox" aria-label={`${label}: ${g.rows.length} ${g.rows.length === 1 ? "query" : "queries"}`} className={`qcw-rows${flow > 0 ? " qcw-rows--in" : ""}`} key={flow}>
                {g.rows.map(renderRow)}
              </div>
            )}
          </div>
        );
      })}
      {tip.node}
    </div>
  );
};

/** The list while loading: the labels, one band and five comfortable rows, in the real classes. */
export const QcList132Skeleton: React.FC = () => (
  <div className="qcv-list qcw-list" data-qcv="list" data-v="132" data-sk="true" aria-hidden="true">
    <ListLabels columns={[{ label: "Agent" }, { label: "Where it stands" }, { label: "What you sent" }, { label: "Next move", align: "end" }]} stuck={false} />
    <div className="qcw-grp">
      <div className="qcw-band qcw-band--waiting" data-qcv="sk-gband">
        <span className="qcw-gart" />
        <b className="qcw-gt"><span className="qcv-sk qcw-skt">Loading queries</span></b>
      </div>
      <div className="qcw-rows qcv-skw">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="qcw-row qcw-row--sk" data-qcv="sk-row">
            {/* ⚠️ THE REAL ELEMENTS, THEIR TEXT PAINTED OVER: the row's height is its line boxes', so a
                placeholder with its own bars would be a different height from the row it stands for */}
            <div className="qcw-ag"><span className="qcw-disc qcw-disc--sk" /><span className="qcw-agt"><b><span className="qcv-sk qcw-skt">Agent name here</span></b><small><span className="qcv-sk qcw-skt">Agency name</span></small></span></div>
            <div className="qcw-st"><div className="qcw-ws1"><span className="qcv-sk qcw-skt">Status reached</span></div><div className="qcw-sub"><span className="qcv-sk qcw-skt">VERB 00 MON · DAY 00</span></div></div>
            <div className="qcw-snt"><div className="qcw-mats"><span className="qcw-pkg qcw-pkg--none" /><i className="qcw-sep" />{[0, 1, 2, 3].map((k) => <span key={k} className="qcw-tile" />)}</div></div>
            <div className="qcw-nx"><div className="qcw-nxt"><span className="qcv-sk qcw-skt">Next move</span></div><div className="qcw-sub"><span className="qcv-sk qcw-skt">BY 00 MON</span></div></div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/**
 * §4 · THE DEAD END: nothing matches, so the rows give way to the inkwell and one way back. A search
 * and a filter are different dead ends with different exits; the search wins where both are on.
 */
export const QcDeadEnd: React.FC<{ find: string; book: string | null; onClearFind: () => void; onClearFilters: () => void }> = ({ find, book, onClearFind, onClearFilters }) => {
  const q = find.trim();
  return (
    <div className="qcv-list qcw-list" data-qcv="list" data-v="132" data-dead="true">
      <div className="qcw-dead" data-qcv="dead" data-kind={q ? "search" : "filters"}>
        <img src={`${QC_INKWELL.src}?v=${QC_INKWELL.version}`} width={QC_INKWELL.width} height={QC_INKWELL.height} alt="" aria-hidden="true" data-qcv="dead-art" />
        <div>
          <h3 className="qcw-dead-t" data-qcv="dead-title">{q ? `No queries match \u201c${q}\u201d` : "Nothing matches those filters"}</h3>
          <p className="qcw-dead-p" data-qcv="dead-line">
            {q ? `Try the agency\u2019s name, or part of the agent\u2019s surname. It searches every query${book ? ` for ${book}` : ""}.` : "Every query is still here. Take a filter off to see them."}
          </p>
          <button type="button" className="qcw-pillbtn" data-qcv="dead-clear" onClick={q ? onClearFind : onClearFilters}>{q ? "Clear the search" : "Clear the filters"}</button>
        </div>
      </div>
    </div>
  );
};
