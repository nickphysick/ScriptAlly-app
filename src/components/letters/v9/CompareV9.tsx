/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v9, Phase 2 (design-refs/query-letters-v9 `compare()`, the "cols" format) — "HOW YOUR LETTERS COMPARE":
 * a card 32px under the workspace, built from the Dashboard's parts as the open letter is (the white frame `.sp-rc`, the
 * inner bordered panel `.sp-rc-in`, a banded head in the blue-grey band with the heading in typewriter). Under the band
 * one plain sentence (`compareLead`), then the live letters side by side, one column each, a hairline between columns.
 *
 * Each column: the letter's disc and name (with "In use" beside the name for the letter in use); "{m} of {n} asked for
 * more" and a slim bar in the four groups (ResultsV7 `ResultSeg`, the stage colours), or "Not sent yet" over a dashed
 * line; "What it includes", numbered; "Comps it mentions", as chips. No box, no status marks, no "Early days" line.
 *
 * Many letters: never wider than the page. Four columns at once at 880px and wider (the card's own width), three from
 * 640, two from 420, one below (CSS container queries; `perView` says the same in numbers). With more than fit, the band
 * shows "{a}–{b} of {total}" and two round arrows; each press moves one full set and lands on a column's left edge.
 * Trackpad, touch and arrow keys move the strip too (scroll snap), with no scrollbar drawn.
 *
 * ⚠️ NOTHING HERE EDITS. The name is the only control: it selects that letter on "The letter" tab (`onOpen`).
 * ⚠️ The strip's position survives re-renders (it is the strip's own scrollLeft) and resets on a fresh visit (`active`).
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CompTitle } from "../../../types";
import { RESULT_GROUPS, resultBarLabel, type ResultGroup } from "../../../lib/queryLetters";
import { compareCount, compareLead, stepTo, type CompareItem } from "../../../lib/queryLettersV9";
import { I6, LetterDisc6, UsePill } from "../v6/LettersV6";
import { ResultSeg } from "../v7/ResultsV7";
import "./qlv9.css";

export const COMPARE_HEADING = "How your letters compare";
export const NOTHING_NOTED_SHORT = "Nothing noted yet";
export const NO_COMPS_SHORT = "No comps";

export interface CompareColumn extends CompareItem {
  inUse: boolean;
  groups: Record<ResultGroup, number>;
  includes: readonly string[];
  comps: readonly Pick<CompTitle, "id" | "title" | "media">[];
}

const left = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>;
const right = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>;

interface Nav { fits: boolean; a: number; b: number; atStart: boolean; atEnd: boolean }

export const CompareV9: React.FC<{ cols: readonly CompareColumn[]; active: boolean; onOpen: (id: string) => void }> = ({ cols, active, onOpen }) => {
  const stripRef = useRef<HTMLDivElement>(null);
  const [nav, setNav] = useState<Nav>({ fits: true, a: 1, b: cols.length, atStart: true, atEnd: true });
  const total = cols.length;

  const measure = useCallback(() => {
    const s = stripRef.current;
    const first = s?.firstElementChild as HTMLElement | null;
    if (!s || !first) return;
    const w = first.getBoundingClientRect().width;
    if (!w) return;
    const per = Math.max(1, Math.round(s.clientWidth / w));
    const a = Math.min(total, Math.round(s.scrollLeft / w) + 1);
    const b = Math.min(total, a + per - 1);
    const next: Nav = { fits: total <= per, a, b, atStart: s.scrollLeft < 4, atEnd: s.scrollLeft + s.clientWidth > s.scrollWidth - 4 };
    setNav((p) => (p.fits === next.fits && p.a === next.a && p.b === next.b && p.atStart === next.atStart && p.atEnd === next.atEnd ? p : next));
  }, [total]);

  useLayoutEffect(() => { measure(); }, [measure, cols]);
  useEffect(() => {
    const s = stripRef.current;
    if (!s || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => measure());
    ro.observe(s);
    s.addEventListener("scroll", measure, { passive: true });
    return () => { ro.disconnect(); s.removeEventListener("scroll", measure); };
  }, [measure]);
  /* a fresh visit starts at the first column */
  useEffect(() => { if (!active && stripRef.current) stripRef.current.scrollLeft = 0; }, [active]);

  const go = (dir: 1 | -1) => {
    const s = stripRef.current;
    const first = s?.firstElementChild as HTMLElement | null;
    if (!s || !first) return;
    const w = first.getBoundingClientRect().width;
    const per = Math.max(1, Math.round(s.clientWidth / w));
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    s.scrollTo({ left: stepTo(s.scrollLeft, w, per, total, dir), behavior: reduce ? "auto" : "smooth" });
  };

  const lead = compareLead(cols);
  return (
    <section className="ql9-cmp sp-rc" data-ql9="cmp" aria-label={COMPARE_HEADING} data-n={total}>
      <div className="ql9-cmp-in sp-rc-in">
        <div className="ql9-band" data-ql9="band">
          <h3 className="ql6-h">{COMPARE_HEADING}</h3>
          {nav.fits ? null : (
            <span className="ql9-nav" data-ql9="nav">
              <span data-ql9="count">{compareCount(nav.a, nav.b, total)}</span>
              <button type="button" className="ql9-go" data-ql9="prev" aria-label="Earlier letters" disabled={nav.atStart} onClick={() => go(-1)}>{left}</button>
              <button type="button" className="ql9-go" data-ql9="next" aria-label="More letters" disabled={nav.atEnd} onClick={() => go(1)}>{right}</button>
            </span>
          )}
        </div>
        <p className="ql9-lead" data-ql9="lead">{lead.before}{lead.name ? <b>{lead.name}</b> : null}{lead.after}</p>
        <div ref={stripRef} className="ql9-strip" data-ql9="strip" tabIndex={0} aria-label="Your letters, side by side"
          style={{ "--n": total } as React.CSSProperties}>
          {cols.map((c) => (
            <div key={c.id} className="ql9-col" data-ql9="col" data-id={c.id} data-sent={c.sent} data-more={c.more}>
              <button type="button" className="ql9-name" data-ql9="name" onClick={() => onOpen(c.id)}>
                <LetterDisc6 inUse={c.inUse} />
                <span className="ql9-name-w"><span className="ql9-name-t">{c.name}</span>{c.inUse ? <UsePill /> : null}</span>
              </button>
              <div className="ql9-res">
                {c.sent ? (<>
                  <p className="ql9-fig" data-ql9="fig"><b>{c.more}</b> of <b>{c.sent}</b> asked for more</p>
                  <div className="ql7-sbar" role="img" aria-label={resultBarLabel(c.groups)} data-ql9="bar">
                    {RESULT_GROUPS.map((k) => (c.groups[k] ? <ResultSeg key={k} k={k} n={c.groups[k]} probe={{ "data-ql9": "seg" }} /> : null))}
                  </div>
                </>) : (<>
                  <p className="ql9-fig" data-ql9="fig">Not sent yet</p>
                  <div className="ql9-unsent" data-ql9="unsent" aria-hidden="true" />
                </>)}
              </div>
              <h4 className="ql9-h4">What it includes</h4>
              {c.includes.length ? (
                <ol className="ql6-parts" data-ql9="parts">{c.includes.map((it, i) => <li key={`${i}:${it}`}><span>{it}</span></li>)}</ol>
              ) : <p className="ql6-none" data-ql9="parts-none">{NOTHING_NOTED_SHORT}</p>}
              <h4 className="ql9-h4">Comps it mentions</h4>
              {c.comps.length ? (
                <div className="ql6-chs" data-ql9="chips">
                  {c.comps.map((m) => <span key={m.id ?? m.title} className="ql6-ch ql9-ch">{m.media === "tv" ? I6.tv : I6.book}<span>{m.title}</span></span>)}
                </div>
              ) : <p className="ql6-none" data-ql9="comps-none">{NO_COMPS_SHORT}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
