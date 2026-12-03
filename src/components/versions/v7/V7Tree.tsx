/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v7 — the family tree (design-refs/versions-v7 `treeHtml`, screens 01–03), straight on the page: no heading,
 * no sheet. The layout is lib/versionsV7's `treeLayout`; every figure is lib/versionsV2's `versionFacts`.
 *
 * ⚠️ EVERY CARD HAS THE SAME FOUR ROWS AND THE SAME HEIGHT (TREE_CARD_H), and nothing sits outside its box: the band
 *    (disc + name, two lines at most), "{more} of {sent} asked for more" / "Not sent yet", the bands funnel with its four
 *    counts, and the footer ("{n} changes" / "Where you started"; the In use pill on the version in use). The card never
 *    shows the changes themselves, the saved date or the word count: those are the hover popover's and the sheet's.
 * ⚠️ EVERY FUNNEL IS DRAWN TO ONE SCALE: the most-sent live version's sent (`scaleMax`, the page's).
 * ⚠️ THE CARD'S SELECT BUTTON LIES OVER THE CARD; the changes link and the In use pill are buttons above it, never inside
 *    it (as Query letters v5's card: no nested interactive content).
 * ⚠️ CARD WIDTH = min(276, share of the box), never under 216; below that the TREE BOX scrolls sideways, never the page.
 *    The box is measured (ResizeObserver), so the tree re-lays on resize.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import type { V2Version } from "../../../lib/bookVersions";
import type { VersionsModel } from "../../../lib/versionsV2";
import { factsCounts } from "../../../lib/versionsV6";
import { TREE_GAP, cardWidth, changesWord, connectorPath, pathToRoot, treeLayout, treeMove, type TreeLayout } from "../../../lib/versionsV7";
import { I, Postmark } from "../../letters/v5/LettersV5";
import { Disc, VFunnel } from "./V7Parts";

/** Every card's height, and the gap between rows. */
export const TREE_CARD_H = 278;
export const TREE_ROW_GAP = 24;
/** The box's own padding (room for the lift, the ring and a postmark), left/right and top. */
const BOX_PAD_X = 6;

export const layoutOf = (m: VersionsModel): TreeLayout =>
  treeLayout(m.versions.map((v) => ({ id: v.id, num: v.num, parentId: v.parentId, archived: v.archived })));

export interface V7TreeProps {
  m: VersionsModel;
  layout: TreeLayout;
  sel: string | null;
  scaleMax: number;
  stamp: { id: string; word: string; n: number } | null;
  usePopOpen: boolean;
  onSelect: (id: string, how: "card" | "key" | "link" | "line") => void;
  onUsePop: (anchor: HTMLElement) => void;
}

/** What changed, on hover (the QlPop look, 320 wide): below its anchor, above it when there is no room. */
const ChangesPop: React.FC<{ anchor: HTMLElement; from: string; to: string; changes: readonly string[] }> = ({ anchor, from, to, changes }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const r = anchor.getBoundingClientRect();
    const h = ref.current?.offsetHeight ?? 0;
    const w = 320;
    let top = r.bottom + 10;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
    setPos({ left: Math.min(window.innerWidth - w - 16, Math.max(16, r.left + r.width / 2 - w / 2)), top });
  }, [anchor, changes]);
  return createPortal(
    <div ref={ref} className="ql5-pop ql5s v7-hp" role="tooltip" data-vv7="changes-pop" style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}>
      <p>From {from} to <b>{to}</b></p>
      <ul className="v7-fl-c">{changes.length ? changes.map((c, i) => <li key={i}>{c}</li>) : <li className="none">No changes noted yet</li>}</ul>
    </div>,
    document.body,
  );
};

export const V7Tree: React.FC<V7TreeProps> = ({ m, layout: t, sel, scaleMax, stamp, usePopOpen, onSelect, onUsePop }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(1336);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const set = () => setAvail(Math.max(0, el.clientWidth - 2 * BOX_PAD_X));
    set();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { width: TW, scroll } = cardWidth(avail, t.cols);
  const TR = TREE_CARD_H + TREE_ROW_GAP;
  const byId = useMemo(() => new Map(m.versions.map((v) => [v.id, v])), [m.versions]);
  const on = useMemo(() => (sel ? pathToRoot(t, sel) : new Set<string>()), [t, sel]);
  const X = (id: string) => t.pos.get(id)!.col * (TW + TREE_GAP);
  const Y = (id: string) => t.pos.get(id)!.row * TR;
  const W = t.cols * TW + Math.max(0, t.cols - 1) * TREE_GAP;
  const H = t.rows * TR - TREE_ROW_GAP;
  const multi = m.live.length > 1;

  /* ── what changed, on hover / focus ── */
  const [hov, setHov] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const timer = useRef<number | null>(null);
  const clear = () => { if (timer.current) { window.clearTimeout(timer.current); timer.current = null; } };
  const show = useCallback((id: string) => {
    clear();
    const a = boxRef.current?.querySelector<HTMLElement>(`[data-vv7="changes"][data-id="${CSS.escape(id)}"]`) ?? null;
    if (!a) return;
    setHov(id); setAnchor(a);
  }, []);
  const hideNow = useCallback(() => { clear(); setHov(null); setAnchor(null); }, []);
  const hideSoon = () => { clear(); timer.current = window.setTimeout(hideNow, 140); };
  useEffect(() => () => clear(), []);
  useEscapeLayer(!!hov, hideNow, ESC_LEVEL.page);
  useEffect(() => {
    if (!hov) return undefined;
    window.addEventListener("scroll", hideNow, true);
    return () => window.removeEventListener("scroll", hideNow, true);
  }, [hov, hideNow]);
  /* a re-lay moves the anchor: close rather than point at nothing */
  useEffect(() => { hideNow(); }, [TW, hideNow]);

  const focusCard = (id: string) => requestAnimationFrame(() => boxRef.current?.querySelector<HTMLElement>(`[data-vv7="card-hit"][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
  const onKey = (id: string, e: React.KeyboardEvent) => {
    if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
    e.preventDefault();
    const to = treeMove(t, id, e.key);
    if (!to) return;
    onSelect(to, "key");
    focusCard(to);
  };

  /* ── connectors: grey under, the open version's path to Original navy on top, a 24px hit stroke over each ── */
  const edges = t.order.flatMap((id) => {
    const p = t.parent.get(id);
    if (!p) return [];
    const d = connectorPath(X(p) + TW, Y(p) + TREE_CARD_H / 2, X(id), Y(id) + TREE_CARD_H / 2);
    return [{ id, p, d, hot: on.has(id) && on.has(p) }];
  });
  const parentName = (v: V2Version): string => {
    const stored = v.parentId ? byId.get(v.parentId) : null;
    const tp = t.parent.get(v.id);
    /* the stored parent by name; an archived one says so (ruling 7, 3 Dec) */
    if (stored) return stored.archived ? `${stored.name} (archived)` : stored.name;
    return tp ? byId.get(tp)?.name ?? "" : "";
  };
  const hv = hov ? byId.get(hov) ?? null : null;

  return (
    <div className={`v7-trw${scroll ? " is-scroll" : ""}`} ref={boxRef} data-vv7="tree-box" data-scroll={scroll ? "true" : "false"} data-card-w={TW}>
      <div className="v7-tree" data-vv7="tree" style={{ width: W, height: H }}>
        <svg className="v7-lines" width={W} height={H} aria-hidden="true">
          {edges.filter((e) => !e.hot).map((e) => <path key={e.id} className={`v7-ln${hov === e.id ? " hov" : ""}`} d={e.d} data-vv7="line" data-id={e.id} data-from={e.p} />)}
          {edges.filter((e) => e.hot).map((e) => <path key={e.id} className={`v7-ln on${hov === e.id ? " hov" : ""}`} d={e.d} data-vv7="line" data-id={e.id} data-from={e.p} data-on="true" />)}
          {edges.map((e) => (
            <path key={`h-${e.id}`} className="v7-hit" d={e.d} data-vv7="line-hit" data-id={e.id}
              onMouseEnter={() => show(e.id)} onMouseLeave={hideSoon} onClick={() => onSelect(e.id, "line")} />
          ))}
        </svg>
        {t.order.map((id) => {
          const v = byId.get(id)!;
          const f = m.facts.get(id)!;
          const c = factsCounts(f);
          const use = id === m.inUse;
          const selected = id === sel;
          const root = !t.parent.get(id);
          return (
            <div key={id} className={`v7-card${use ? " use" : ""}${selected ? " is-sel" : ""}`} data-vv7="card" data-id={id}
              data-selected={selected ? "true" : undefined} data-in-use={use ? "true" : undefined}
              style={{ left: X(id), top: Y(id), width: TW, height: TREE_CARD_H }}>
              <button type="button" className="v7-card-hit" data-vv7="card-hit" data-id={id} aria-pressed={selected} aria-label={`Open ${v.name}`}
                onClick={() => onSelect(id, "card")} onKeyDown={(e) => onKey(id, e)} />
              <span className="v7-band" data-vv7="card-band">
                <Disc v={v} on={false} />
                <span className="v7-name" data-vv7="card-name">{v.name}</span>
              </span>
              <span className="v7-body">
                <span className="v7-fig" data-vv7="card-fig">{c.sent ? <><b>{c.more}</b> of <b>{c.sent}</b> asked for more</> : "Not sent yet"}</span>
                <span className={`v7-face${c.sent ? "" : " is-ghost"}`}>
                  <VFunnel c={c} W={240} H={40} base={scaleMax} gap="#fff" gapW={3} ghost={!c.sent} probe="card-funnel" />
                  <span className="v7-fz" data-vv7="card-counts">
                    <span><b>{c.sent}</b>sent</span><span><b>{c.replied}</b>replied</span><span><b>{c.more}</b>more</span><span><b>{c.full}</b>full</span>
                  </span>
                </span>
                <span className="v7-foot" data-vv7="card-foot">
                  {root
                    ? <span data-vv7="where">Where you started</span>
                    : <button type="button" className="v7-chl" data-vv7="changes" data-id={id}
                        aria-label={`${changesWord(v.changes.length)} from ${parentName(v)} to ${v.name}`}
                        onMouseEnter={() => show(id)} onMouseLeave={hideSoon} onFocus={() => show(id)} onBlur={hideNow}
                        onClick={() => onSelect(id, "link")}>{changesWord(v.changes.length)}</button>}
                  {use ? (multi
                    ? <button type="button" className="v7-use is-live" data-vv7="in-use" aria-haspopup="dialog" aria-expanded={usePopOpen}
                        title="Change which version new queries use" onClick={(e) => onUsePop(e.currentTarget)}>{I.tick}In use{I.chev}</button>
                    : <span className="v7-use" data-vv7="in-use">{I.tick}In use</span>) : null}
                </span>
              </span>
              {stamp && stamp.id === id ? <Postmark key={stamp.n} word={stamp.word} /> : null}
            </div>
          );
        })}
      </div>
      {hv && anchor ? <ChangesPop anchor={anchor} from={parentName(hv)} to={hv.name} changes={hv.changes} /> : null}
    </div>
  );
};
