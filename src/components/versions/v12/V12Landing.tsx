/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Versions v12 (7 Dec; design-refs/versions-v12, screens 09–16) — THE LANDING PAGE, in two states, one component:
 *   · day one (no versions): it IS the Versions page. "+ Create your first version" and "How it works" (which scrolls
 *     smoothly to "Tweak it."); the closing band's button is "+ Create your first version".
 *   · "How it works" (one or more versions): swapped in where the workspace was (materials/useHowItWorks). A white
 *     "Back to your versions" pill stays at the top left as the page scrolls; the main button is "+ New version";
 *     there is no "How it works" button.
 * It replaces Versions v11's day one (V11DayOne, deleted) and v2's "How it works" modal (V2Overlays, deleted in v12.1).
 *   · on the Free plan (v12.1, `canCreate={false}`): the lock card's "How it works" opens this page in "how" mode with
 *     no create button anywhere and NO closing band (its headline asks for the button); the pill returns to the lock
 *     card. No new copy and no upgrade button here: the lock card keeps its own (VV12-14).
 *
 *   the opening      "Find which / version lands.", the paragraph, the buttons; picture A (three openings)
 *   Tweak it.        picture B (chapters changed)
 *   Save it.         (picture first) picture C (a line back to Original)
 *   See what lands.  (text above, picture full width) picture D (batches by month)
 *   the close        a sand band, its headline and the main button again
 *
 * ⚠️ THE FOUR PICTURES ARE DRAWN FOR THIS PAGE from fixed example content in this file: never the writer's data, never
 *    Firestore, not screenshots of the page and not Packages' pictures. "Opens with", the chapter names and "Slower
 *    start" exist only here; the app records none of them.
 * ⚠️ EVERY PICTURE IS `inert` and `aria-hidden`, takes no pointer events and holds nothing focusable (VV12-9).
 * ⚠️ NOTHING HERE WRITES. Both buttons open the page's existing new-version panel.
 */
import React from "react";
import { V12 } from "../../../lib/versionsV12";

/** the example book every picture belongs to (VV12-9 reads it from `data-example`) */
export const LP_EXAMPLE = "The Glass Orchard";

const TICK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>;
const BACK = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>;

const Picture: React.FC<{ probe: string; children: React.ReactNode }> = ({ probe, children }) => (
  <div className="v12-lp-v" inert aria-hidden="true" data-vv12="picture" data-picture={probe}>{children}</div>
);
const Disc: React.FC<{ n: number; on?: boolean; cls?: string }> = ({ n, on, cls }) => <span className={`v12-pd${on ? " on" : ""}${cls ? ` ${cls}` : ""}`}>{n}</span>;
const InUse = () => <span className="v12-pu">{TICK}In use</span>;

/* ── A. three openings ── */
const Page: React.FC<{ n: number; name: string; opens: string; more: number; sent: number; side: "l" | "on" | "r"; tag?: boolean }> = (p) => (
  <div className={`v12-fh-p ${p.side}`}>
    {p.tag ? <span className="v12-fh-tag">Most asked for more</span> : null}
    <div className="v12-fh-h"><Disc n={p.n} on={p.side === "on"} /><b>{p.name}</b></div>
    <div className="v12-fh-o"><em>Opens with</em><span>{p.opens}</span></div>
    <div className="v12-fh-x"><u style={{ width: "100%" }} /><u style={{ width: "92%" }} /><u style={{ width: "97%" }} /><u style={{ width: "64%" }} /></div>
    <div className="v12-fh-f"><b>{p.more}</b> of {p.sent}<em>asked for more</em></div>
  </div>
);
const Openings = () => (
  <div className="v12-fh">
    <Page n={1} name="Original" opens="The prologue" more={1} sent={14} side="l" />
    <Page n={3} name="Shorter first chapter" opens="The harbour" more={3} sent={9} side="on" tag />
    <Page n={2} name="Wedding first" opens="The wedding" more={3} sent={12} side="r" />
  </div>
);

/* ── B. chapters changed ── */
const Chap: React.FC<{ k: string; name: string; cls?: string; tag?: string }> = ({ k, name, cls, tag }) => (
  <div className={`v12-ft-r${cls ? ` ${cls}` : ""}`}><i>{k}</i><span>{name}</span>{tag ? <em>{tag}</em> : null}</div>
);
const Chapters = () => (
  <div className="v12-ft">
    <div className="v12-ft-c">
      <div className="v12-ft-h"><b>{LP_EXAMPLE}</b><em>Opening chapters</em></div>
      <Chap k="" name="Prologue" cls="cut" tag="Cut" />
      <Chap k="1" name="The wedding" cls="mv" tag="Moved up" />
      <Chap k="2" name="The harbour" />
      <Chap k="3" name="The orchard" />
    </div>
    <div className="v12-ft-n">
      <b className="v12-ft-nh">What did you change?</b>
      <div className="v12-vs"><i>1</i><span>Cut the prologue</span></div>
      <div className="v12-vs"><i>2</i><span>Moved the wedding to chapter one</span></div>
    </div>
  </div>
);

/* ── C. a line back to Original ── */
const Node: React.FC<{ n: number; name: string; saved: string; on?: boolean }> = ({ n, name, saved, on }) => (
  <div className={`v12-fs-n${on ? " on" : ""}`}><Disc n={n} on={on} /><b>{name}</b><em>{saved}</em>{on ? <InUse /> : null}</div>
);
const LineBack = () => (
  <div className="v12-fs">
    <div className="v12-fs-l">
      <Node n={1} name="Original" saved="Saved 12 May" />
      <Node n={2} name="Wedding first" saved="Saved 3 Jul" />
      <Node n={3} name="Shorter first chapter" saved="Saved 2 Oct" on />
    </div>
    <div className="v12-fs-b"><span className="v12-fs-bt"><Disc n={4} /><span><b>Slower start</b><em>Also started from Wedding first</em></span></span></div>
  </div>
);

/* ── D. batches by month ── */
const Blk: React.FC<{ n: number; d: string; m?: number }> = ({ n, d, m }) => (
  <span className="v12-fm-b"><b>{n} sent</b><span>{d}</span>{m ? <em>{m} asked for more</em> : null}</span>
);
/** a cell: a block, empty (""), or tinted before the version was saved (0) */
type Cell = React.ReactNode | 0;
const Row: React.FC<{ n: number; name: string; cells: Cell[]; on?: boolean }> = ({ n, name, cells, on }) => (
  <div className={`v12-fm-r${on ? " on" : ""}`}>
    <div className="v12-fm-v"><Disc n={n} on={on} /><b>{name}</b></div>
    {cells.map((c, k) => <div key={k} className={`v12-fm-c${c === 0 ? " pre" : ""}`}>{c === 0 ? null : c}</div>)}
  </div>
);
const Batches = () => (
  <div className="v12-fm">
    <div className="v12-fm-r v12-fm-h"><div className="v12-fm-v">Version</div>{["May", "Jun", "Jul", "Aug", "Sep", "Oct"].map((m) => <div key={m} className="v12-fm-c">{m}</div>)}</div>
    <Row n={1} name="Original" cells={[<Blk n={11} d="13 May – 2 Jun" m={1} />, <Blk n={3} d="11–15 Jun" />, "", "", "", ""]} />
    <Row n={2} name="Wedding first" cells={[0, 0, <Blk n={9} d="6–10 Jul" m={1} />, <Blk n={3} d="12–16 Aug" m={2} />, "", ""]} />
    <Row n={3} name="Shorter first chapter" cells={[0, 0, 0, 0, 0, <Blk n={9} d="3–9 Oct" m={3} />]} on />
  </div>
);

export interface V12LandingProps {
  /** "day-one": the page with no versions; "how": "How it works", swapped in for the workspace */
  mode: "day-one" | "how";
  onNew: () => void;
  /** "how" only: back to the workspace */
  onBack?: () => void;
  backRef?: React.Ref<HTMLButtonElement>;
  disabled?: boolean;
  /** false on the Free plan: no "+ New version" / "+ Create your first version" anywhere, and no closing band */
  canCreate?: boolean;
}

export const V12Landing: React.FC<V12LandingProps> = ({ mode, onNew, onBack, backRef, disabled, canCreate = true }) => {
  const how = mode === "how";
  const tweakRef = React.useRef<HTMLElement>(null);
  const label = how ? V12.newVersion : V12.firstVersion;
  const cta = (probe: string) => (
    <button type="button" className="v12-lp-b v12-lp-b--p" data-vv12={probe} disabled={disabled} onClick={onNew}>{label}</button>
  );
  const toTweak = () => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    tweakRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };
  return (
    <div className={`v12-lp${how ? " v12-lp--how" : ""}`} data-vv12="landing" data-mode={mode} data-example={LP_EXAMPLE}>
      {how ? (
        <div className="v12-back">
          <button ref={backRef} type="button" data-vv12="back" onClick={onBack}>{BACK}{V12.back}</button>
        </div>
      ) : null}
      <section className="v12-lp-hero" aria-labelledby="vv12-lp-h">
        <div className="v12-lp-t">
          <h2 id="vv12-lp-h" className="v12-lp-h1" data-vv12="lp-head">{V12.lpHead[0]}<br />{V12.lpHead[1]}</h2>
          <p>{V12.lpPara}</p>
          {canCreate || !how ? (
            <div className="v12-lp-a">
              {canCreate ? cta("lp-new") : null}
              {how ? null : <button type="button" className="v12-lp-b v12-lp-b--o" data-vv12="lp-how" onClick={toTweak}>{V12.how}</button>}
            </div>
          ) : null}
        </div>
        <Picture probe="openings"><Openings /></Picture>
      </section>
      <section ref={tweakRef} className="v12-lp-s" aria-labelledby="vv12-lp-tw" data-vv12="lp-tweak">
        <div className="v12-lp-t">
          <h2 id="vv12-lp-tw" className="v12-lp-h2">{V12.lpTweak}</h2>
          <p>{V12.lpTweakLine}</p>
        </div>
        <Picture probe="chapters"><Chapters /></Picture>
      </section>
      <section className="v12-lp-s flip" aria-labelledby="vv12-lp-sv">
        <Picture probe="line"><LineBack /></Picture>
        <div className="v12-lp-t">
          <h2 id="vv12-lp-sv" className="v12-lp-h2">{V12.lpSave}</h2>
          <p>{V12.lpSaveLine}</p>
        </div>
      </section>
      <section className="v12-lp-s wide" aria-labelledby="vv12-lp-sl">
        <div className="v12-lp-t">
          <h2 id="vv12-lp-sl" className="v12-lp-h2">{V12.lpLands}</h2>
          <p>{V12.lpLandsLine}</p>
        </div>
        <Picture probe="batches"><Batches /></Picture>
      </section>
      {canCreate ? (
        <section className="v12-lp-end" aria-labelledby="vv12-lp-end">
          <h2 id="vv12-lp-end" className="v12-lp-h2">{V12.lpEnd}</h2>
          {cta("lp-end-new")}
        </section>
      ) : null}
    </div>
  );
};
