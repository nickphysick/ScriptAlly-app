/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD "COMING UP" v1 (28 Nov; ref design-refs/dashboard-coming-up-v6.html) — the middle column's second card,
 * in Expected back's slot and frame: a slice of Birds-eye, 14 days back to 42 ahead, at most five rows.
 *
 * ⚠️ ONE RULE FOR THE WORDS: every caption sits on the name's line, starting 8px after the today line; the bar runs
 * beneath it on the agency's line. A caption is never placed in, beside or after its bar and never moves; too long, it
 * ends in "…" and the tooltip carries it whole.
 * ⚠️ THE BAR IS BIRDS-EYE'S (`rowSegs`, `segBg`, `hatchAt`, `markOf`, `MARK_SVG`): earlier stages faded, the current
 * one in its colour to its date, hatched past it with the "!" where the date was, the page mark where a partial or
 * full was asked for. No vertical mark at the bar's end: the bar's rounded end is the date.
 * ⚠️ No button inside the card's body but the footnote's (a row is the control; "Log a query" is a link in the empty
 * state; the footnote holds the "i" and the "N more" link).
 *
 * DASHBOARD "WITH YOU" + "EXPECTED BACK" v1 (29 Nov; ref design-refs/dashboard-with-you-expected-back-v4.html): the card
 * is Expected back — the agent's move only (lib/comingUp `expectedBack`). The head counts every match; rows are 52px,
 * matched to With you's; under the rows, a hairline and the footnote: the "i" (EbInfo), the rule in one line, and past
 * five rows "N more, from Ddd d Mon →", which opens Birds-eye.
 * v1.1: the head is the title and "See all N →" (Birds-eye); the footnote is the "i" and its sentence, no "N more".
 * Dashboard hover v1: a hovered row tints and one sheen runs along its bar from the today line to the reply date.
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Frame } from "../v2/Frame";
import { StatusDot } from "../../StatusDot";
import { STAGE_COLOURS } from "../../../lib/stageColours";
import { bandOf, edgeOf, markOf, rowSegs } from "../../../lib/birdsWorld";
import { cursorDay } from "../../../lib/deskBirds";
import { MARK_SVG, QUIET_FADE, cssOf, hatchAt, segBg } from "../../phone/birds/drawWorld";
import {
  CU_BACK, CU_BAR, CU_BAR_TOP, CU_CAP_H, CU_CAP_TOP, CU_EMPTY_HEAD, CU_EMPTY_LINE, CU_EMPTY_LINK, CU_ROW, CU_RULER, CU_TITLE,
  CU_PRE_HEAD, CU_PRE_LINE, EB_FOOT, EB_POLICY_ICON, cuDayAt, cuEmptyScale, cuRuler, cuScale, ebCapText, ebPolicyLine, type CuItem, type CuScale,
} from "../../../lib/comingUp";
import { seeAllParts } from "../../../lib/withYou";
import { EbInfo } from "./EbInfo";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import "./comingUp.css";

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
const calm = (): boolean => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
/** the arrival lasts this long, then the class comes off (so a later re-render never replays it) */
const ARRIVE_MS = 1800;

/** Birds-eye's bar for one row, clipped to the window (the ref's `bar`, over Birds-eye's own segments) */
function cuBar(it: CuItem, s: CuScale, quietDays: number): React.ReactNode[] {
  const { r } = it, out: React.ReactNode[] = [], y = CU_BAR_TOP, th = CU_BAR, rad = th / 2, cy = y + th / 2, X = s.X;
  rowSegs(r, quietDays).forEach((g, i) => {
    const a = X(g.a), b = X(g.b);
    if (b - a < 1) return;
    /* a bar that starts before the window is not rounded there (the row fades in from the left edge instead) */
    const first = g.first && g.a >= -CU_BACK, k = `${i}`, e = edgeOf(g.st);
    if (g.k === "stage") {
      const gap = g.last ? 0 : 2, w = Math.max(3, b - a - gap), rr = g.last && !g.cont;
      out.push(<i key={k} className="cu-bar" data-cu="bar" data-k="stage" data-st={g.st} data-cur={g.last ? 1 : 0}
        style={{ left: px(a), width: px(w), top: px(y), height: px(th), ...cssOf(segBg(g)), borderRadius: `${first ? px(rad) : 0} ${rr ? px(rad) : 0} ${rr ? px(rad) : 0} ${first ? px(rad) : 0}` }} />);
    } else if (g.k === "ahead") {
      out.push(<i key={k} className="cu-bar" data-cu="bar" data-k="ahead" data-st={g.st}
        style={{ left: px(a), width: px(Math.max(2, b - a)), top: px(y), height: px(th), background: bandOf(g.st), boxShadow: `inset 0 1px 0 ${e},inset 0 -1px 0 ${e},inset -1px 0 0 ${e}`, borderRadius: `0 ${px(rad)} ${px(rad)} 0` }} />);
    } else {
      const quiet = g.k === "quiet";
      out.push(<i key={k} className="cu-bar" data-cu="bar" data-k={g.k} data-st={g.st}
        style={{ left: px(a), width: px(Math.max(2, b - a)), top: px(y), height: px(th), background: hatchAt(g.st, a), boxShadow: `inset 0 1px 0 ${e},inset 0 -1px 0 ${e}${!quiet && !g.cont ? `,inset -1px 0 0 ${e}` : ""}`, borderRadius: quiet || !g.cont ? `0 ${px(rad)} ${px(rad)} 0` : 0, ...(quiet ? { WebkitMaskImage: QUIET_FADE, maskImage: QUIET_FADE } : {}) }} />);
      if (g.mark) out.push(<i key={`${k}!`} className="cu-ovd" data-cu="due-mark" style={{ left: px(Math.max(9, a)), top: px(cy) }}>!</i>);
    }
  });
  /* the page mark where a partial or full was asked for (inside the window, clear of its left edge) */
  r.ev.forEach((ev, i) => {
    const m = markOf(ev.status);
    if (!m || m === "pass" || ev.d <= -CU_BACK + 2) return;
    out.push(<i key={`m${i}`} className="cu-mk" data-cu="evmark" data-k={m} style={{ left: px(X(ev.d)), top: px(cy) }} dangerouslySetInnerHTML={{ __html: MARK_SVG[m] }} />);
  });
  return out;
}

/** the tooltip's anchor: the pointer, or (keyboard focus) the row's own corner. The tooltip is placed from it after it has
 *  been measured (`placeTip`), so it always sits wholly inside the window. */
interface Tip { id: string; x: number; y: number; more: string | null }
/** Expected back v2 — keep the tooltip inside the window: right of and below the anchor; flipped left / above when it
 *  would cross the window's edge; never closer than 8px to any edge */
export const TIP_EDGE = 8;
export function placeTip(x: number, y: number, w: number, h: number, vw: number, vh: number): { left: number; top: number } {
  let left = x + 14, top = y + 18;
  if (left + w > vw - TIP_EDGE) left = Math.max(TIP_EDGE, Math.min(vw - TIP_EDGE - w, x - 14 - w));
  if (top + h > vh - TIP_EDGE) top = Math.max(TIP_EDGE, y - 12 - h);
  return { left: Math.max(TIP_EDGE, left), top: Math.max(TIP_EDGE, top) };
}

export const ComingUp: React.FC<{
  loading: boolean;
  items: readonly CuItem[];
  /** every query matching Expected back's rule (the head's count) */
  total: number;
  nowMs: number;
  quietDays: number;
  /** the Dashboard is the page on screen and loaded: each time this turns true the bars grow out of the today line */
  active: boolean;
  onOpen: (queryId: string) => void;
  onBirds: () => void;
  onLog: () => void;
  /** Dashboard first days v1: before the first query — the card says in words what it will hold; no link, no ruler */
  pre?: boolean;
}> = ({ loading, items, total, nowMs, quietDays, active, onOpen, onBirds, onLog, pre = false }) => {
  /* the slice is laid out from the body's measured width (a callback ref: the body can mount after the first render) */
  const [W, setW] = useState(0);
  const ro = useRef<ResizeObserver | null>(null);
  const measure = useCallback((el: HTMLDivElement | null) => {
    ro.current?.disconnect(); ro.current = null;
    if (!el) return;
    const set = () => setW(Math.round(el.clientWidth));
    set();
    if (typeof ResizeObserver !== "undefined") { ro.current = new ResizeObserver(set); ro.current.observe(el); }
  }, []);
  useEffect(() => () => ro.current?.disconnect(), []);

  const [arr, setArr] = useState(false);
  useEffect(() => {
    if (!active || calm()) return undefined;
    setArr(true);
    const t = window.setTimeout(() => setArr(false), ARRIVE_MS);
    return () => window.clearTimeout(t);
  }, [active]);

  const [hover, setHover] = useState<number | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const s = W > 0 ? cuScale(W) : null;
  const ruler = s ? cuRuler(s, nowMs) : null;
  const empty = !loading && items.length === 0;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!s) return;
    const box = e.currentTarget.getBoundingClientRect(), x = e.clientX - box.left - s.NW;
    setHover(x < 0 || x > s.TW ? null : Math.max(-CU_BACK, Math.min(42, cuDayAt(s, x))));
    const row = (e.target as Element).closest?.<HTMLElement>("[data-cu=\"row\"]");
    if (!row) { setTip(null); return; }
    const cap = row.querySelector<HTMLElement>("[data-cu=\"caption\"]");
    const cut = !!cap && cap.scrollWidth > cap.clientWidth + 1;
    setTip({ id: row.dataset.id ?? "", x: e.clientX, y: e.clientY, more: cut ? cap!.textContent : null });
  };
  const onLeave = () => { setHover(null); setTip(null); };
  /* v2 — the keyboard opens it too: focusing a row shows its tooltip under the row's name column */
  const onFocusRow = (e: React.FocusEvent<HTMLDivElement>) => {
    const row = e.currentTarget, box = row.getBoundingClientRect();
    setTip({ id: row.dataset.id ?? "", x: box.left + (s ? s.NW : 0), y: box.bottom - 18, more: null });
  };
  /* …and it hides on blur, Escape (the app's one Escape handler, as a page's own pop-up) and any scroll */
  useEscapeLayer(!!tip, () => setTip(null), ESC_LEVEL.page);
  useEffect(() => {
    if (!tip) return undefined;
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => { window.removeEventListener("scroll", hide, { capture: true }); window.removeEventListener("resize", hide); };
  }, [!!tip]); // eslint-disable-line react-hooks/exhaustive-deps
  const tipRef = useRef<HTMLDivElement | null>(null);
  const tipItem = tip ? items.find((it) => it.r.id === tip.id) ?? null : null;
  /* placed after it is measured, before the paint: never clipped, never past the window (set here, not in the JSX, so
     React's own render never puts it back where it was) */
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el || !tip) return;
    const { left, top } = placeTip(tip.x, tip.y, el.offsetWidth, el.offsetHeight, window.innerWidth, window.innerHeight);
    el.style.left = px(left); el.style.top = px(top);
  });
  const hx = s && hover != null ? s.X(hover) : null;

  const rulerRow = s && ruler ? (
    <div className="cu-rrow">
      <span className="cu-rpad" style={{ width: px(s.NW) }} />
      <div className="cu-rt" data-cu="ruler" style={{ width: px(s.TW), height: px(CU_RULER) }}>
        {ruler.ticks.map((t) => <span key={`k${t.d}`} className="cu-rk" style={{ left: px(t.x) }} />)}
        {ruler.labels.map((l) => (
          <span key={`l${l.d}`} className="cu-rm" data-cu="rm" style={{ left: px(l.x), opacity: hx != null && Math.abs(l.x - hx) < 58 ? 0 : 1 }}>{l.month ? <b>{l.text}</b> : l.text}</span>
        ))}
        <span className="cu-pill" data-cu="today-pill" style={{ left: px(ruler.pill), opacity: hx != null && hover !== 0 && Math.abs(hx - s.tx) < 70 ? 0 : 1 }}>Today</span>
        {hx != null ? <span className="cu-chip" data-cu="cursor-chip" style={{ left: px(Math.max(34, Math.min(s.TW - 34, hx))) }}>{cursorDay(hover!, nowMs)}</span> : null}
      </div>
    </div>
  ) : null;

  return (
    <Frame tone="sand" bandStyle={{ background: STAGE_COLOURS.queried.band }} title={CU_TITLE} label={CU_TITLE} probe="coming-up" loading={loading} className="cu1"
      /* v1.1 — title left, "See all N →" right (it opens Birds-eye, as "Birds-eye view →" did); no separate count */
      meta={!loading && total > 0 ? <button type="button" className="d2-link cu-be" data-cu="birds" data-n={total} onClick={onBirds}>{seeAllParts(total)[0]}<span className="d2-ar">{seeAllParts(total)[1]}</span></button> : null}>
      <div className="cu-body" data-cu="body" data-n={items.length} data-empty={empty ? 1 : 0}>
        <div ref={measure} className="cu-in">
          {loading ? <div className="cu-wait" style={{ height: px(CU_RULER + CU_ROW * 2) }} /> : empty && pre ? (
            <div className="fd1-w fd1-cu" data-cu="pre">
              <p className="fd1-wh" data-cu="pre-head">{CU_PRE_HEAD}</p>
              <p data-cu="pre-line">{CU_PRE_LINE}</p>
            </div>
          ) : empty ? (
            /* Dashboard "With you" + "Expected back" v1, Phase 3 (ref v4): the words, the link, then the empty ruler with
               the Today pill across the whole body, a week back to six weeks ahead */
            <>
              <p className="cu-eh" data-cu="empty-head">{CU_EMPTY_HEAD}</p>
              <p className="cu-el" data-cu="empty-line">{CU_EMPTY_LINE}</p>
              <button type="button" className="d2-link cu-log" data-cu="log" onClick={onLog}>{CU_EMPTY_LINK}</button>
              {W > 0 ? (() => {
                const es = cuEmptyScale(W), er = cuRuler(es, nowMs);
                return (
                  <div className="cu-er" data-cu="empty-ruler">
                    <div className="cu-rt" data-cu="ruler" style={{ width: px(es.TW), height: px(CU_RULER) }}>
                      {er.ticks.map((t) => <span key={`k${t.d}`} className="cu-rk" style={{ left: px(t.x) }} />)}
                      {er.labels.map((l) => <span key={`l${l.d}`} className="cu-rm" data-cu="rm" style={{ left: px(l.x) }}>{l.month ? <b>{l.text}</b> : l.text}</span>)}
                      <span className="cu-pill" data-cu="today-pill" style={{ left: px(er.pill) }}>Today</span>
                    </div>
                  </div>
                );
              })() : null}
            </>
          ) : (
            <div className={`cu-sl${arr ? " arr" : ""}`} data-cu="slice" data-nw={s?.NW} data-tw={s?.TW} data-tx={s ? Math.round(s.tx * 100) / 100 : undefined}
              onPointerMove={onMove} onPointerLeave={onLeave}>
              {rulerRow}
              {s ? <span className="cu-fz" data-cu="future" style={{ left: px(s.NW + s.tx), width: px(s.TW - s.tx), top: px(CU_RULER), bottom: 0 }} /> : null}
              {items.map((it, i) => (
                <div key={it.r.id} className="cu-row" data-cu="row" data-id={it.r.id} data-d={it.d} role="button" tabIndex={0}
                  aria-label={`${it.tip[0]}. ${ebCapText(it.cap)}.`} style={{ height: px(CU_ROW) }}
                  onClick={() => onOpen(it.r.id)} onFocus={onFocusRow} onBlur={() => setTip(null)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(it.r.id); } }}>
                  <span className="cu-who" style={s ? { width: px(s.NW) } : undefined}>
                    <span className="cu-sg" data-cu="glyph"><StatusDot status={it.r.status} overrideSize={15} decorative /></span>
                    <span className="cu-two"><b data-cu="name">{it.r.name}</b>{it.r.agency ? <i data-cu="agency">{it.r.agency}</i> : null}</span>
                  </span>
                  {s ? (
                    <div className="cu-tr" data-cu="track" style={{ width: px(s.TW), height: px(CU_ROW), ["--tx" as string]: px(s.tx), animationDelay: `${i * 60}ms` } as React.CSSProperties}>
                      <div className={`cu-bars${it.r.ev[0].d < -CU_BACK ? " fade" : ""}`} data-cu="bars" data-fade={it.r.ev[0].d < -CU_BACK ? 1 : 0}>{cuBar(it, s, quietDays)}</div>
                      {/* Dashboard hover v1 (ref "Sheen only"): one light band sweeps the time still to go — the today line to
                          the reply date — once per hover. Only on a date ahead (never a hatched, past-date bar); under the
                          caption, the "!" and the page marks (comingUp.css z-order) */}
                      {it.d > 0 ? <i className="cu-sheen" data-cu="sheen" aria-hidden="true"
                        style={{ left: px(s.tx), width: px(s.X(it.d) - s.tx), top: px(CU_BAR_TOP), height: px(CU_BAR), borderRadius: `0 ${px(CU_BAR / 2)} ${px(CU_BAR / 2)} 0` }} /> : null}
                      <span className="cu-cap" data-cu="caption" style={{ left: px(s.c0), top: px(CU_CAP_TOP), height: px(CU_CAP_H), maxWidth: px(Math.max(0, s.TW - s.c0)) }}>
                        {it.cap[0]}<b>{it.cap[1]}</b>
                      </span>
                    </div>
                  ) : null}
                </div>
              ))}
              {s && hx != null ? <i className="cu-hl" data-cu="cursor-line" style={{ left: px(s.NW + hx), top: px(CU_RULER) }} /> : null}
              {s ? <span className="cu-tline" data-cu="today-line" style={{ left: px(s.NW + s.tx), top: px(CU_RULER) }} /> : null}
            </div>
          )}
          {!loading && !empty ? (
            <p className="cu-foot" data-cu="foot">
              <EbInfo />
              <span className="cu-ft" data-cu="foot-text">{EB_FOOT}</span>
            </p>
          ) : null}
        </div>
      </div>
      {tip && tipItem && typeof document !== "undefined" ? (() => {
        /* Expected back v2 (ref): who and where it stands, then a hairline and the agent's reply policy, from their card */
        const pl = ebPolicyLine(tipItem.pol, tipItem.d, nowMs);
        return createPortal(
          <div ref={tipRef} className="cu-tip" data-cu="tip" data-id={tipItem.r.id} data-pol={tipItem.pol} role="tooltip">
            <b data-cu="tip-name">{tipItem.r.name}</b>{tipItem.r.agency ? <>, <i className="cu-tip-ag" data-cu="tip-agency">{tipItem.r.agency}</i></> : null}<br />
            <span data-cu="tip-line">{tipItem.tip[1]}</span>
            {tip.more ? <span className="cu-tip-more">{tip.more}</span> : null}
            <div className={`cu-pol is-${tipItem.pol}`} data-cu="tip-pol" data-pol={tipItem.pol}>
              <i className="cu-pol-ic" data-cu="tip-icon" aria-hidden="true">{EB_POLICY_ICON[tipItem.pol]}</i>
              <span><b data-cu="tip-pol-title">{pl.title}</b>{pl.sub ? <small data-cu="tip-pol-sub">{pl.sub}</small> : null}</span>
            </div>
          </div>, document.body);
      })() : null}
    </Frame>
  );
};
