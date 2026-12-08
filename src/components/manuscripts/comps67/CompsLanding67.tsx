/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v67, Phase 4 (design-refs/comps-v67: `landing()`) — ONE LANDING PAGE FOR DAY ONE AND HOW IT WORKS.
 *
 *   "day-one" — the manuscript has no comp: this is the whole page (no title row, tools row, Scout or way back). Its
 *               buttons are "+ Add your first comp" (filled) and "How it works" (outline), which goes down to the first
 *               section (no smooth scroll under reduced motion).
 *   "how"     — How it works once there are comps, in place of the page (`?how=1`, materials/useHowItWorks). A "Back to
 *               your comparable titles" button stays in view at the top; the hero's one button is "+ Add a comp".
 *
 * Top to bottom: the hero (words 64, picture 36; the h1 is the page's one h1 here), "What makes a good comp" (an example
 * comp joined by dashed lines to the five key checks, two left and three right), "Then put them to work" (three step cards,
 * each a number disc, a drawn picture, a heading and a line), and the closing sand band with the create button.
 *
 * ⚠️ THE FIVE CHECKS' LABELS ARE THE MATCH FUNCTION'S OWN (`KEY_LABELS67`, read from lib/compMatch at load), never typed.
 * ⚠️ EVERY PICTURE IS FIXED EXAMPLE CONTENT, DRAWN, aria-hidden — never a screenshot, never live data.
 * ⚠️ THE TYPEWRITER IS ON THE h1 AND THE h2s ONLY (R7); the number discs are the serif.
 */
import React from "react";
import { matchComp, type MatchBook, type MatchComp } from "../../../lib/compMatch";
import { Ic46 } from "../comps46/marks46";
import { I57, Ring57 } from "../comps57/marks57";
import { ADD_COMP57 } from "../comps57/compsCopy57";
import {
  ADD_FIRST67, BACK67, END_H67, GOOD_EXAMPLE67, GOOD_H67, GOOD_SUB67, GOOD_WHY67, HERO_H67, HERO_LINE67, HOW67, STEP3_ROWS67,
  STEPS67, TITLE_HAWK67, WORK_H67,
} from "./compsCopy67";

export type LandingMode67 = "day-one" | "how";

/** the five key checks' labels, from the match function (a book: genre, age category, recent, fame, shares half) */
export const KEY_LABELS67: readonly string[] = matchComp(
  { media: "book" } as MatchComp,
  { title: "", genre: "", ageCategory: "", wordCount: 0 } as MatchBook,
  2026,
).keys.map((k) => k.label);

const Tick: React.FC = () => <span className="cp67-vm" aria-hidden="true">{I57.check}</span>;

const Check: React.FC<{ i: number; right?: boolean }> = ({ i, right }) => {
  const words = <><Tick /><span><b data-cp="lp-check">{KEY_LABELS67[i]}</b><em>{GOOD_WHY67[i]}</em></span></>;
  const line = <i className="cp67-lan-l" />;
  return <li className="cp67-lan-c">{right ? <>{line}{words}</> : <>{words}{line}</>}</li>;
};

const Diagram: React.FC = () => {
  const ex = GOOD_EXAMPLE67;
  return (
    <div className="cp67-lan" data-cp="lp-diagram">
      <ul className="cp67-lan-s"><Check i={0} /><Check i={1} /></ul>
      <div className="cp67-lan-k" aria-hidden="true" data-cp="lp-example">
        <span className="ql6-li cp57-li cp67-lan-li"><Ic46 n="book" /></span>
        <b>{ex.title}</b><em>{`${ex.author} · ${ex.year}`}</em>
        <Ring57 n={ex.n} of={ex.of} size={76} probe="lp-ring" />
        <span className="cp67-lan-v"><Tick />{ex.verdict}</span>
      </div>
      <ul className="cp67-lan-s is-r"><Check i={2} right /><Check i={3} right /><Check i={4} right /></ul>
    </div>
  );
};

/* the three step pictures: drawn, fixed, aria-hidden */
const P1: React.FC = () => (
  <div className="cp67-lp1">
    <span className="cp67-lp1-k"><i className="is-on"><Ic46 n="book" />Book</i><i><Ic46 n="film" />Film</i><i><Ic46 n="tv" />TV</i></span>
    <span className="cp67-lp1-f"><em>Title</em><b>The Ferry at Dusk</b></span>
    <span className="cp67-lp1-f"><em>Author</em><b>Mairead Quinn</b></span>
  </div>
);
const P2: React.FC = () => (
  <div className="cp67-lp2">
    <span className="cp67-lp2-h">{I57.mail}Hook-first</span>
    <i style={{ width: "92%" }} />
    <p>…will appeal to readers of <mark>The Ferry at Dusk</mark> and <mark>Salt Road</mark>.</p>
    <i style={{ width: "64%" }} />
  </div>
);
const P3: React.FC = () => (
  <div className="cp67-lp3">
    {STEP3_ROWS67.map(([t, a, b]) => (
      <div key={t} className="cp67-lp3-r"><b>{t}</b><span className="cp67-lp3-b"><i style={{ width: `${Math.round((a / b) * 100)}%` }} /></span><em><b>{a}</b> of {b}</em></div>
    ))}
  </div>
);
const PICTURES = [P1, P2, P3];

export const CompsLanding67: React.FC<{
  mode: LandingMode67;
  onAdd: () => void;
  /** How it works: back to the page */
  onBack?: () => void;
  backRef?: React.Ref<HTMLButtonElement>;
}> = ({ mode, onAdd, onBack, backRef }) => {
  const add = mode === "how" ? ADD_COMP57 : ADD_FIRST67;
  /* day one: "How it works" goes down to the first section */
  const toFirst = (e: React.MouseEvent<HTMLButtonElement>) => {
    const to = e.currentTarget.closest<HTMLElement>('[data-cp="landing"]')?.querySelector<HTMLElement>('[data-cp="lp-good"]');
    const still = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    to?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  };
  return (
    <div className={`cp67-lp${mode === "how" ? " is-how" : ""}`} data-cp="landing" data-mode={mode}>
      {mode === "how" ? (
        <div className="cp67-lp-back">
          <button ref={backRef} type="button" data-cp="back" onClick={onBack}>{I57.left}{BACK67}</button>
        </div>
      ) : null}
      <section className="cp67-lp-hero" aria-labelledby="cp67-lp-h">
        <div className="cp67-lp-t">
          <h1 id="cp67-lp-h" data-cp="lp-h1">{HERO_H67}</h1>
          <p data-cp="lp-line">{HERO_LINE67}</p>
          <div className="cp67-lp-a">
            <button type="button" className="cp67-lp-b is-p" data-cp="lp-add" onClick={onAdd}>{add}</button>
            {mode === "day-one" ? <button type="button" className="cp67-lp-b is-o" data-cp="lp-how" onClick={toFirst}>{HOW67}</button> : null}
          </div>
        </div>
        <div className="cp67-lp-hv"><img src={TITLE_HAWK67} alt="" width={330} height={330} data-cp="lp-art" /></div>
      </section>
      <section className="cp67-lp-g" aria-labelledby="cp67-lp-good" data-cp="lp-good">
        <h2 id="cp67-lp-good">{GOOD_H67}</h2>
        <p className="cp67-lp-sub">{GOOD_SUB67}</p>
        <Diagram />
      </section>
      <section className="cp67-lp-g" aria-labelledby="cp67-lp-work" data-cp="lp-work">
        <h2 id="cp67-lp-work">{WORK_H67}</h2>
        <ol className="cp67-lpn">
          {STEPS67.map((s, i) => {
            const Pic = PICTURES[i];
            return (
              <li key={s.h} className="cp67-lps" data-cp="lp-step">
                <span className="cp67-lpd" aria-hidden="true">{i + 1}</span>
                <div className="cp67-lpp" aria-hidden="true"><Pic /></div>
                <h3>{s.h}</h3>
                <p>{s.p}</p>
              </li>
            );
          })}
        </ol>
      </section>
      <section className="cp67-lp-end" aria-labelledby="cp67-lp-end" data-cp="lp-end">
        <h2 id="cp67-lp-end">{END_H67[mode]}</h2>
        <button type="button" className="cp67-lp-b is-p" data-cp="lp-add-end" onClick={onAdd}>{add}</button>
      </section>
    </div>
  );
};
