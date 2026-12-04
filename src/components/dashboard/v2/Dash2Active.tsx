/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dashboard v2 · the queries chart (Part C; refs design-refs/dashboard-v2, -v2-1, and v2.2 Part B, screens/01 and 02).
 *
 * The navy band: the count on the left ("{n} active queries" or "{n} queries sent"), the change beside it, and on the
 * right an Active / Sent toggle (session only — never stored). Under it, one of two plots in the same 270px:
 *   Active — v2.1's chart, unchanged: a small white dot per week, this week a 36px navy circle holding the total, the
 *            navy fill edge to edge; the y-scale runs to 1.35 × the highest week.
 *   Sent   — a bar per week over the SAME weeks (`dash2Weeks` → `visibleWeeks`): the queries first sent that week
 *            (`sentWeeks`, by `sentAt`), this week in rose; 0 to 1.15 × the highest week, gridlines at 25/50/75%.
 * Hovering or focusing a week draws a dashed line through it and shows that week's card; switching mode hides it.
 *
 * DASHBOARD v3 (Phase 4a; ref design-refs/dashboard-v3.html): a third view, "How it's going" — the sentence "{n} of {m}
 * agents asked to read more.", a line of counts, then three bars: Queries sent, Asked for more, Offers (a dashed empty
 * bar at zero). Facts only (`howItsGoing`, lib/dash3: the analytics rows' history rungs). Bars take the stage table's bands.
 *
 * DASHBOARD CHART: FIRST POINT v1 (ref design-refs/dashboard-first-days-v1.html, "First query in"): Active gives the
 * chart's two empty treatments a live reader. `chartEmpty` (lib/dashFirstVisit) decides, by its own rule and nothing
 * else — "first" while exactly one query has been sent and it is still open, however long ago (v1.1), "between" once
 * every query has closed:
 *   first   — in place of the line: `FIRST_POINT`'s headline and line, the four weeks from the query's, one navy point
 *             at the first week and beside it "Queried {agent}" (600) over "{agency} · {date}" (muted).
 *   between — `BETWEEN`'s headline and line over the ordinary line, its scale's top at `BETWEEN_HEADROOM` × the peak so
 *             the plateau sits under the words.
 * Sent and How it's going are untouched. THE BAND: the pill ("+N this week") sits beside the title while title, pill
 * and toggle fit on one line; when they don't (measured, `ResizeObserver` on the band row — never a breakpoint, so it
 * holds at any zoom) it drops onto its own line under the title, inside the band, and the toggle keeps the first line.
 *
 * DASHBOARD CLEAN-UP v1.1: on Between rounds the plateau sits HEAD_CLEAR (8px) under the headline block, measured: the
 * headline's bottom is read off the page (after fonts land, on resize), and the scale's top rises from BETWEEN_HEADROOM
 * only as far as that needs — the plateau is pushed down, never up. The ordinary chart and the first point are unchanged.
 * DASHBOARD CLEAN-UP v1.1: a lone axis label is the LAST label, so it is right-aligned at its week like every other last
 * label (Sent with one week drew its lone "Today" from the week's x with no transform, past the plot's right edge).
 * DASHBOARD CLEAN-UP v1: on Between rounds the "Today" axis label is measured clear of the 0 circle (8px from its ring),
 * right-aligned to the plot's edge or further left — never a fixed width. Ordinary chart and first point unchanged.
 *
 * ⚠️ EVERY FIGURE IS AN EXISTING DERIVATION (lib/dash2): Active's totals are the ledger's weekly stock and its card's
 * rows are `weekMix` folded by `weekCallout`; Sent counts each query once at its first-sent date. A query with no sent
 * date is in neither plot.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import "./dash2Active.css";
import { createPortal } from "react-dom";
import type { Activity, Agent, Query } from "../../../types";
import {
  ADD_THE_DATES, activityIndex, breakdownFor, dash2Weeks, dateLabels, queriesSent, sentCount, UNDATED_FROM, undatedSentIds, undatedSentLine, sentThisWeek, sentWeekAria, sentWeeks, visibleWeeks, weekAria,
} from "../../../lib/dash2";
import { agentPrimary, agentSecondary } from "../../../lib/agentDisplay";
import { queriesForIds } from "../../../lib/queriesFilterParam";
import { Frame } from "./Frame";
import { StatusDot } from "../../StatusDot";
import { QueryStatus } from "../../../types";
import { goingHeading, goingSub, type HowItsGoing } from "../../../lib/dash3";
import { STAGE_COLOURS, stageInk } from "../../../lib/stageColours";
import { BETWEEN, BETWEEN_HEADROOM, FIRST_POINT, chartEmpty } from "../../../lib/dashFirstVisit";

export const PLOT_H = 270;
export const EDGE = 22;
/** Active: the scale's top is this × the highest week, so the highest point sits well below the card's band */
export const HEADROOM = 1.35;
/** Sent: the scale's top */
export const SENT_HEADROOM = 1.15;
/** Active's y-range: 30px of room at the top, 34px at the foot for the date labels */
const TOP = 30;
const BOTTOM = 34;
/** Sent's top: room for this week's count over the tallest bar */
const SENT_TOP = 44;
const TIP_W = 250;
const SENT_AGENTS = 3;
/** The first point's x: the ref's 30 — the plot's edge inset and a little more, so the week label under it stays inside */
export const FIRST_X = EDGE + 8;
/** …and its height over the baseline (the ref's 18) */
const FIRST_LIFT = 18;
/** Between rounds: the least clear space between the "Today" label and the 0 circle's visible box (clean-up v1) */
export const TODAY_CLEAR = 8;
/** Between rounds: the least clear space between the headline block's bottom and the plateau's top (clean-up v1.1) */
export const HEAD_CLEAR = 8;
/** half the line's 2.2 stroke — the plateau's reach above its own y where no dot is drawn */
const LINE_HALF = 1.1;
/** A circle's visible reach past its box: the largest spread + blur of its centred box-shadow rings, read off the page. */
export const ringOf = (el: Element): number => {
  const sh = getComputedStyle(el).boxShadow;
  if (!sh || sh === "none") return 0;
  let max = 0;
  for (const m of sh.matchAll(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+(-?[\d.]+)px/g)) {
    if (Number(m[1]) === 0 && Number(m[2]) === 0) max = Math.max(max, Number(m[3]) + Number(m[4]));
  }
  return max;
};

/** "18 active queries" · "1 active query" · "No active queries" — and, when queries are live but none has a sent date
 *  the chart can place, how many and why nothing is drawn. Moved here from OneScreenChart (first point v1.1, Phase 4),
 *  unchanged, when that component was retired. */
export const activeTitle = (n: number | null, undated = 0): string =>
  n === null ? "Active queries"
    : n === 0 && undated > 0
      ? `${undated.toLocaleString("en-GB")} active ${undated === 1 ? "query has" : "queries have"} no sent date yet.`
      : n === 0 ? "No active queries" : `${n.toLocaleString("en-GB")} active ${n === 1 ? "query" : "queries"}`;

export type ChartMode = "active" | "sent" | "going";
export const GOING_TITLE = "How it’s going";
const MODE_LABEL: Record<ChartMode, string> = { active: "Active", sent: "Sent", going: GOING_TITLE };

/** v3 Phase 4a: the third view — counts and bars, no adjectives */
export const Going: React.FC<{ g: HowItsGoing }> = ({ g }) => {
  const pc = (n: number) => (g.sent > 0 ? Math.max(0, Math.min(100, (n / g.sent) * 100)) : 0);
  const bar = (key: string, status: QueryStatus, label: string, n: number, fill: string, ink?: string) => (
    <div className="d3-frow" data-d3="going-row" data-key={key} data-n={n}>
      <span className="d3-flab"><StatusDot status={status} overrideSize={18} decorative />{label}</span>
      <span className="d3-trk">
        {n > 0 ? <span className="d3-fill" style={{ width: `${pc(n)}%`, background: fill, color: ink }}>{n.toLocaleString("en-GB")}</span>
          : <span className="d3-none">0</span>}
      </span>
    </div>
  );
  return (
    <div className="d3-going" data-d3="going" style={{ minHeight: PLOT_H }}>
      <p className="d3-gsay" data-d3="going-say">{goingHeading(g)}</p>
      <p className="d3-gsub" data-d3="going-sub">{goingSub(g)}</p>
      {bar("sent", QueryStatus.QUERIED, "Queries sent", g.sent, STAGE_COLOURS.queried.band)}
      {bar("asked", QueryStatus.FULL_REQUESTED, "Asked for more", g.asked, STAGE_COLOURS.full.band)}
      {bar("offers", QueryStatus.OFFER, "Offers", g.offers, STAGE_COLOURS.offer.band, stageInk("offer"))}
    </div>
  );
};

export const Dash2Active: React.FC<{
  loading: boolean;
  queries: readonly Query[];
  activities: readonly Activity[];
  agents?: readonly Agent[];
  activeCount: number | null;
  undatedCount: number;
  now: Date;
  /** v3: the third view's figures; absent → no third button */
  going?: HowItsGoing | null;
  /** v2.3 · Phase 1: "Add the dates" — the Queries page showing only these (the undated) queries */
  onAddDates?: (ids: string[]) => void;
}> = ({ loading, queries, activities, agents = [], activeCount, undatedCount, now, going = null, onAddDates }) => {
  /* ⚠️ DECLARED FIRST (v3): the plot's measuring effect re-runs on it — the plot unmounts under "How it's going" */
  const [mode, setMode] = useState<ChartMode>("active");
  const plotRef = useRef<HTMLDivElement | null>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = plotRef.current;
    if (!el) return undefined;
    const read = () => { const v = el.clientWidth; if (v > 0) setW(v); };
    read();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [loading, mode]);

  const all = useMemo(() => (loading ? [] : dash2Weeks(queries, now)), [loading, queries, now]);
  /* the chart's empty treatments: chartEmpty's own rule (v1.1: one query sent and still open → first, however old).
     ⚠️ READ BEFORE `max` below, which takes Between's headroom. */
  const fv = useMemo(
    () => (loading ? null : chartEmpty({ queries, agents, activeCount, undatedCount })),
    [loading, queries, agents, activeCount, undatedCount],
  );
  const first = fv?.kind === "first" ? fv : null;
  const between = fv?.kind === "between";
  const weeks = useMemo(() => visibleWeeks(all, w, EDGE), [all, w]);
  const offset = all.length - weeks.length;
  const index = useMemo(() => activityIndex(activities), [activities]);
  const sent = useMemo(() => (loading ? [] : sentWeeks(queries, weeks, now)), [loading, queries, weeks, now]);
  const [hover, setHover] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  /* the card's own height, measured once it is drawn, so it centres on its anchor whatever its rows */
  const [tipH, setTipH] = useState(200);
  const tipRef = (el: HTMLDivElement | null) => { if (el) { const h = el.offsetHeight; if (h > 0 && Math.abs(h - tipH) > 1) setTipH(h); } };

  /* DASHBOARD CLEAN-UP v1.1 — Between rounds: the lowest y the plateau's top may reach, px from the plot's top (the
     headline block's measured bottom + HEAD_CLEAR + the plateau's own reach above its line: a dot and its ring). null
     until measured, and always null off Between rounds. ⚠️ DECLARED ABOVE `max`, WHICH READS IT DURING RENDER. */
  const headRef = useRef<HTMLDivElement | null>(null);
  const [headB, setHeadB] = useState<number | null>(null);

  const H = PLOT_H;
  const bot = H - BOTTOM;
  /* the headroom that puts the peak's top at headB: peak/max·(bot − TOP) ≤ bot − headB */
  const betweenFit = headB === null ? 0 : (bot - TOP) / Math.max(1, bot - headB);
  const xs = weeks.map((_, i) => (weeks.length === 1 ? w - EDGE : EDGE + (i * (w - 2 * EDGE)) / (weeks.length - 1)));
  /* Active */
  const max = Math.max(1, ...weeks.map((p) => p.total)) * (between ? Math.max(BETWEEN_HEADROOM, betweenFit) : HEADROOM);
  const ys = weeks.map((p) => bot - (p.total / max) * (bot - TOP));
  const pts: [number, number][] = xs.map((x, i) => [x, ys[i]]);
  const line = pts.length ? [[0, ys[0]] as [number, number], ...pts, [w, ys[ys.length - 1]] as [number, number]] : [];
  const lineD = line.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const fillD = line.length ? `${lineD} L${w},${H} L0,${H} Z` : "";
  const labels = dateLabels(weeks);
  /* Sent */
  const sMax = Math.max(1, ...sent.map((s) => s.n)) * SENT_HEADROOM;
  const sY = (n: number) => bot - (n / sMax) * (bot - SENT_TOP);
  const step = weeks.length > 1 ? (w - 2 * EDGE) / (weeks.length - 1) : w - 2 * EDGE;
  const barW = Math.min(26, 0.62 * step);
  const colW = weeks.length > 1 ? step : Math.max(barW, 40);

  const hk = hover !== null && weeks[hover] ? hover : null;
  const bd = useMemo(() => {
    if (hk === null || mode !== "active") return null;
    const gi = hk + offset;
    return breakdownFor(queries, index, all[gi].atMs, gi > 0 ? all[gi - 1].atMs : null, now);
  }, [hk, mode, offset, queries, index, all, now]);
  const agentById = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);
  const qById = useMemo(() => new Map(queries.map((q) => [q.id, q])), [queries]);
  const sentRows = hk !== null && mode === "sent" && sent[hk]
    ? sent[hk].ids.map((id) => { const a = agentById.get(qById.get(id)?.agentId ?? ""); const sec = agentSecondary(a); return sec ? `${agentPrimary(a)} · ${sec}` : agentPrimary(a); })
    : [];

  const show = (i: number, el: HTMLElement) => { setHover(i); setAnchor(el.getBoundingClientRect()); };
  const hide = () => { setHover(null); setAnchor(null); };
  const pick = (m: ChartMode) => { hide(); setMode(m); };

  /* the card: beside its anchor, flipped left near the right edge, held on screen */
  const tipPos = (() => {
    if (!anchor || typeof window === "undefined") return null;
    const vw = window.innerWidth, vh = window.innerHeight;
    const ax = mode === "sent" ? anchor.left + anchor.width / 2 + barW / 2 : anchor.right;
    let left = ax + 14;
    if (left + TIP_W > vw - 8) left = (mode === "sent" ? anchor.left + anchor.width / 2 - barW / 2 : anchor.left) - 14 - TIP_W;
    left = Math.max(8, Math.min(left, vw - TIP_W - 8));
    const cy = mode === "sent" && hk !== null ? anchor.top + sY(sent[hk]?.n ?? 0) : anchor.top + anchor.height / 2;
    const top = Math.max(8, Math.min(cy - tipH / 2, vh - tipH - 8));
    return { left, top };
  })();

  const fresh = loading ? 0 : sentThisWeek(queries, now);
  const title = mode === "going" ? GOING_TITLE : mode === "sent" ? (loading ? "Queries sent" : sentCount(queriesSent(queries, now))) : activeTitle(activeCount, undatedCount);
  /* v2.3 · Phase 1 — counted as sent, but no week to draw them in: said once, under the Sent weeks */
  const undated = useMemo(() => (loading ? [] : undatedSentIds(queries)), [loading, queries]);
  const change = mode !== "going" && fresh > 0 ? (mode === "sent" ? `${fresh} this week` : `+${fresh} this week`) : null;

  /* the band: does title + pill + toggle fit on one line? Measured from the items' own widths (the title never wraps,
     so its scrollWidth is its text however the row squeezes it), never a breakpoint. */
  const titleRef = useRef<HTMLSpanElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const togRef = useRef<HTMLSpanElement | null>(null);
  const [under, setUnder] = useState(false);
  useLayoutEffect(() => {
    const t = titleRef.current;
    const row = t?.closest<HTMLElement>(".os-bandrow") ?? null;
    if (!t || !row) return undefined;
    const h2 = t.closest<HTMLElement>("h2") ?? t;
    const fit = () => {
      const p = pillRef.current;
      if (!p) { setUnder(false); return; }
      const meta = togRef.current?.closest<HTMLElement>(".d2-meta") ?? togRef.current;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const need = h2.scrollWidth + p.scrollWidth + (meta?.offsetWidth ?? 0) + 2 * gap;
      setUnder(need > row.clientWidth);
    };
    fit();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    ro?.observe(row); ro?.observe(h2); if (pillRef.current) ro?.observe(pillRef.current);
    let live = true;
    void document.fonts?.ready.then(() => { if (live) fit(); });
    return () => { live = false; ro?.disconnect(); };
  }, [title, change, mode, loading]);

  /* DASHBOARD CLEAN-UP v1 — Between rounds: the "Today" label stays on the axis line, right-aligned to the plot's
     right edge, and never under or touching the 0 circle. The circle stays put; when the two would meet, the label's
     right edge moves left to TODAY_CLEAR px short of the circle's visible box (its rect plus its box-shadow ring).
     MEASURED — the label's own box and the circle's own size and ring, re-read on resize and once fonts land — never a
     fixed width, so it holds at any zoom. The ordinary chart and the first point are untouched (null → as before). */
  const todayRef = useRef<HTMLSpanElement | null>(null);
  const nowRef = useRef<HTMLButtonElement | null>(null);
  const [todayRight, setTodayRight] = useState<number | null>(null);
  /* …and when the moved label would come within TODAY_CLEAR of the label before it, that one gives way (hidden, still
     measured, so it comes back when there is room) — the axis already drops labels rather than crowd them */
  const [yieldPrev, setYieldPrev] = useState(false);
  const clearToday = between && mode === "active" && !loading;
  const nowY = ys.length ? ys[ys.length - 1] : 0;
  useLayoutEffect(() => {
    if (!clearToday) { setTodayRight(null); setYieldPrev(false); return undefined; }
    const plot = plotRef.current;
    const read = () => {
      const sp = todayRef.current;
      if (!plot || !sp || w <= 0) return;
      let right = w;
      const btn = nowRef.current;
      if (btn) {
        const ring = ringOf(btn);
        /* the circle is placed by `left`/`top` at its centre (translate(-50%, -50%)), so its offsets ARE its centre */
        const cx = btn.offsetLeft, cy = btn.offsetTop;
        const halfW = btn.offsetWidth / 2 + ring, halfH = btn.offsetHeight / 2 + ring;
        const p = plot.getBoundingClientRect(), b = sp.getBoundingClientRect();
        const top = b.top - p.top, bottom = b.bottom - p.top;
        const clearBelow = top >= cy + halfH + TODAY_CLEAR, clearAbove = bottom <= cy - halfH - TODAY_CLEAR;
        if (!clearBelow && !clearAbove) right = Math.min(right, cx - halfW - TODAY_CLEAR);
      }
      setTodayRight((r) => (r !== null && Math.abs(r - right) < 0.5 ? r : right));
      const prev = sp.previousElementSibling;
      if (prev) {
        const pr = prev.getBoundingClientRect(), pl = plot.getBoundingClientRect();
        setYieldPrev(pr.right - pl.left + TODAY_CLEAR > right - sp.getBoundingClientRect().width);
      } else setYieldPrev(false);
    };
    read();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null;
    if (plot) ro?.observe(plot);
    if (todayRef.current) ro?.observe(todayRef.current);
    if (nowRef.current) ro?.observe(nowRef.current);
    let live = true;
    void document.fonts?.ready.then(() => { if (live) read(); });
    return () => { live = false; ro?.disconnect(); };
  }, [clearToday, w, weeks.length, nowY]);

  /* DASHBOARD CLEAN-UP v1.1 — Between rounds: measure the headline block (its own box, once fonts land and on every
     resize of it or the plot) and the plateau's reach (a dot's size and its box-shadow ring), never a fixed width */
  useLayoutEffect(() => {
    if (!between || mode !== "active" || loading) { setHeadB(null); return undefined; }
    const head = headRef.current, plot = plotRef.current;
    const readHead = () => {
      if (!head || !plot) return;
      const p = plot.getBoundingClientRect(), h = head.getBoundingClientRect();
      const dot = plot.querySelector<HTMLElement>("button.d2-dot");
      const reach = Math.max(LINE_HALF, dot ? dot.offsetHeight / 2 + ringOf(dot) : 0);
      const y = h.bottom - p.top + HEAD_CLEAR + reach;
      setHeadB((v) => (v !== null && Math.abs(v - y) < 0.5 ? v : y));
    };
    readHead();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(readHead) : null;
    if (head) ro?.observe(head);
    if (plot) ro?.observe(plot);
    let live = true;
    void document.fonts?.ready.then(() => { if (live) readHead(); });
    return () => { live = false; ro?.disconnect(); };
  }, [between, mode, loading, w]);

  return (
    <Frame tone="navy" label="Active queries" probe="active" loading={loading} className="d22-chart"
      data={{ mode, pill: change ? (under ? "under" : "beside") : undefined }}
      title={<span ref={titleRef} data-d2="chart-count">{title}</span>}
      after={change ? <>{under && <i className="d22-brk" aria-hidden="true" />}<span ref={pillRef} className="d2-bpill" data-d2="this-week">{change}</span></> : null}
      meta={
        <span ref={togRef} className="d22-tog" role="tablist" aria-label="Chart" data-d2="chart-toggle">
          {(going ? (["active", "sent", "going"] as const) : (["active", "sent"] as const)).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} aria-controls="d22-plot" data-m={m} onClick={() => pick(m)}>
              {MODE_LABEL[m]}
            </button>
          ))}
        </span>
      }>
      {mode === "going" && going ? <Going g={going} /> : (
      <div className="d2-aq" data-d2="aq">
        <div className={`d2-plot${mode === "sent" ? " is-sent" : ""}`} id="d22-plot" role="tabpanel" ref={plotRef} data-d2="plot" data-mode={mode} style={{ height: H }}>
          {fv && mode === "active" && (
            /* the empty treatment's headline, top left of the plot (fv1's own head) */
            <div ref={between ? headRef : undefined} className="fv1-chead d2-fvhead" data-d2="chart-head" data-kind={fv.kind}>
              <p className="fv1-chttl">{first ? FIRST_POINT.title : BETWEEN.title}</p>
              <p className="fv1-chp">{first ? FIRST_POINT.line : BETWEEN.line(fv.kind === "between" ? fv.n : 0)}</p>
            </div>
          )}
          {first && mode === "active" && (
            /* the first point, in place of the line: the baseline, one navy point at the query's week, its label */
            <div className="d2-fp" data-d2="first">
              <i className="d2-fpbase" aria-hidden="true" style={{ top: bot }} />
              <i className="d2-fppt" data-d2="first-point" aria-hidden="true" style={{ left: FIRST_X, top: bot - FIRST_LIFT }} />
              <div className="d2-fplab" data-d2="first-label" style={{ left: FIRST_X + 14, top: bot - FIRST_LIFT }}>
                <b>{first.who}</b><span>{first.sub}</span>
              </div>
              {w > 0 && (
                <div className="d2-axis" aria-hidden="true">
                  {first.weeks.map((l, k) => (
                    <span key={k} data-d2="first-axis"
                      style={{ left: k === first.weeks.length - 1 ? w - EDGE : FIRST_X + (k * (w - EDGE - FIRST_X)) / (first.weeks.length - 1), transform: k === first.weeks.length - 1 ? "translateX(-100%)" : "translateX(-50%)" }}>{l}</span>
                  ))}
                </div>
              )}
            </div>
          )}
          {w > 0 && weeks.length > 0 && mode === "active" && !first && (
            <>
              <svg className="d2-plotsvg" width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true">
                <defs>
                  <linearGradient id="d2-fill" x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
                    <stop offset="0" stopColor="rgb(42, 58, 82)" stopOpacity="0.92" />
                    <stop offset="1" stopColor="rgb(42, 58, 82)" stopOpacity="0.5" />
                  </linearGradient>
                </defs>
                <path d={fillD} fill="url(#d2-fill)" data-d2="fill" />
                <path d={lineD} fill="none" stroke="#1c130f" strokeWidth="2.2" strokeLinejoin="round" />
              </svg>
              {hk !== null && <i className="d2-vline" data-d2="vline" style={{ left: xs[hk] }} />}
              {weeks.map((p, i) => (
                <button key={p.start.getTime()} type="button" ref={p.now ? nowRef : undefined}
                  className={p.now ? "d2-wk is-now" : "d2-dot"} data-d2="week" data-i={i + offset} data-total={p.total} data-at={p.atMs}
                  style={{ left: xs[i], top: ys[i] }}
                  aria-label={weekAria(p.label, p.total)} aria-describedby={hk === i ? "d2-wtip" : undefined}
                  onMouseEnter={(e) => show(i, e.currentTarget)} onMouseLeave={hide}
                  onFocus={(e) => show(i, e.currentTarget)} onBlur={hide}>
                  {p.now ? p.total : null}
                </button>
              ))}
            </>
          )}
          {w > 0 && weeks.length > 0 && mode === "sent" && (
            <>
              {[0.25, 0.5, 0.75].map((f) => <i key={f} className="d22-grid" aria-hidden="true" style={{ top: bot - f * (bot - SENT_TOP) }} />)}
              {hk !== null && <i className="d2-vline d22-svline" data-d2="vline" style={{ left: xs[hk] }} />}
              {weeks.map((p, i) => {
                const s = sent[i] ?? { n: 0, cumulative: 0, ids: [] };
                const h = s.n > 0 ? bot - sY(s.n) : 3;
                return (
                  <button key={p.start.getTime()} type="button" className={`d22-col${p.now ? " is-now" : ""}${hk === i ? " is-on" : ""}`}
                    data-d2="sweek" data-i={i + offset} data-n={s.n} data-cum={s.cumulative}
                    style={{ left: xs[i] - colW / 2, width: colW }}
                    aria-label={sentWeekAria(p.label, s.n)} aria-describedby={hk === i ? "d2-wtip" : undefined}
                    onMouseEnter={(e) => show(i, e.currentTarget)} onMouseLeave={hide}
                    onFocus={(e) => show(i, e.currentTarget)} onBlur={hide}>
                    <span className={`d22-bar${s.n === 0 ? " is-zero" : ""}`} data-d2="sbar" style={{ width: barW, height: h, top: bot - h }} />
                    {s.n > 0 && <span className="d22-bn" data-d2="sbar-n" style={{ top: sY(s.n) - 6 }}>{s.n}</span>}
                  </button>
                );
              })}
            </>
          )}
          {w > 0 && weeks.length > 0 && !(first && mode === "active") && (
            <div className="d2-axis" aria-hidden="true">
              {labels.map((l, k) => (
                l.text === "Today" && clearToday && todayRight !== null
                  ? <span key={l.i} ref={todayRef} data-d2="axis" data-clear="1" className="is-today" style={{ left: todayRight, transform: "translateX(-100%)" }}>{l.text}</span>
                  : <span key={l.i} ref={l.text === "Today" ? todayRef : undefined} data-d2="axis" className={l.text === "Today" ? "is-today" : undefined}
                    data-yield={clearToday && yieldPrev && k === labels.length - 2 ? "1" : undefined}
                    style={{ left: xs[l.i], transform: k === labels.length - 1 ? "translateX(-100%)" : k === 0 ? "none" : "translateX(-50%)",
                      ...(clearToday && yieldPrev && k === labels.length - 2 ? { visibility: "hidden" as const } : null) }}>{l.text}</span>
              ))}
            </div>
          )}
        </div>
        {mode === "sent" && undated.length > 0 && (
          <p className="d23-undated" data-d2="undated" data-n={undated.length}>
            {undatedSentLine(undated.length)}{" "}
            <a href={queriesForIds(undated, UNDATED_FROM)} data-d2="add-dates" onClick={(e) => { e.preventDefault(); onAddDates?.(undated); }}>{ADD_THE_DATES}</a>
          </p>
        )}
      </div>
      )}
      {hk !== null && mode === "active" && bd && tipPos && typeof document !== "undefined" && createPortal(
        <div ref={tipRef} className="d2-wtip" id="d2-wtip" role="status" data-d2="wtip" data-i={hk + offset} style={{ left: tipPos.left, top: tipPos.top }}>
          <small>Week of</small>
          <span className="d2-wdt" data-d2="wtip-date">{weeks[hk].label}</span>
          <div className="d2-wbig"><b data-d2="wtip-total">{bd.total}</b><span>active queries</span><em data-d2="wtip-change">{bd.change}</em></div>
          <div className="d2-wbar" aria-hidden="true">
            {bd.rows.filter((r) => r.n > 0).map((r) => <i key={r.key} style={{ flex: r.n, background: r.color }} />)}
          </div>
          <ul>
            {bd.rows.filter((r) => r.n > 0).map((r) => (
              <li key={r.key} data-d2="wtip-row" data-key={r.key} data-n={r.n}><i style={{ background: r.color }} />{r.label}<b>{r.n}</b></li>
            ))}
          </ul>
        </div>,
        document.body,
      )}
      {hk !== null && mode === "sent" && sent[hk] && tipPos && typeof document !== "undefined" && createPortal(
        <div ref={tipRef} className="d2-wtip d22-stip" id="d2-wtip" role="status" data-d2="stip" data-i={hk + offset} style={{ left: tipPos.left, top: tipPos.top }}>
          <small>Week of</small>
          <span className="d2-wdt" data-d2="wtip-date">{weeks[hk].label}</span>
          {sent[hk].n === 0 ? <p className="d22-snone" data-d2="stip-none">None sent this week.</p> : (
            <>
              <div className="d2-wbig"><b data-d2="stip-n">{sent[hk].n}</b><span>{sent[hk].n === 1 ? "query sent" : "queries sent"}</span></div>
              <ul>
                {sentRows.slice(0, SENT_AGENTS).map((r, k) => <li key={k} data-d2="stip-row"><i style={{ background: "#2a3a52" }} />{r}</li>)}
                {sentRows.length > SENT_AGENTS && <li className="d22-smore" data-d2="stip-more">and {sentRows.length - SENT_AGENTS} more</li>}
              </ul>
            </>
          )}
          <p className="d22-scum" data-d2="stip-cum">{sent[hk].cumulative} sent in all</p>
        </div>,
        document.body,
      )}
    </Frame>
  );
};
