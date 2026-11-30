/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do housekeeping v1 (design-refs/todo-housekeeping-v1/) — THE TWO HOUSEKEEPING DESKS' OWN PARTS, beside journeys v1's
 * shared ones (DeskHead, DeskSteps, used unchanged): the material tiles with their sample editor and free line, "{agency}
 * asks for", the line that says what differs, "Same as …", "Why does this matter?", the query card's paperclip line and
 * the agent card's "What {first} asks for". "Fill in what you sent" itself is WsBatch54; "What materials does {first} ask for?" is here.
 * Nothing here writes.
 */
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { OTHER_MAX } from "../../../lib/matOps";
import { materialIconKind } from "../../../lib/materialIcon";
import { SAMPLE_MATERIAL } from "../../../lib/sentSample";
import { capFirst, sampleName, type Book } from "../../../lib/queryActions/sample";
import { clipWords, houseAny, houseDiffs, sameWords, type HouseAnswer, type HouseAsks } from "../../../lib/todoHouse";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { SampleControl } from "../../queryActions/controls";
import { DeskHead, DeskSteps, TICK } from "./WsDeskParts";

const poss = (n: string): string => (/s$/i.test(n) ? `${n}’` : `${n}’s`);
const ARROW = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>;
export const SaveNext: React.FC<{ off: boolean; onClick: () => void }> = ({ off, onClick }) => (
  <button type="button" className="tws-go" data-tws="primary" data-tjh="save" disabled={off} onClick={onClick}>Save and next {ARROW}</button>
);

/* ── the tiles (the send desk's, WsJourneyDesks: the same classes, the same editor and free line) ──────────────────── */
export interface TileWords { group: string; add: string; ph: string; lead?: string }
export const MatTiles: React.FC<{ a: HouseAnswer; set: (a: HouseAnswer) => void; book: Book; words: TileWords; openingOnly?: boolean }> = ({ a, set, book, words, openingOnly }) => {
  const [smp, setSmp] = useState(false);
  const [els, setEls] = useState(false);
  const x = a.x ?? "";
  const tile = (k: string, on: boolean, label: string, sub: string | null, icon: React.ReactNode, toggle: () => void, extra?: React.ReactNode) => (
    <span key={k} className="tjm-tile" data-tj-tile={k} data-on={on ? "" : undefined}>
      <button type="button" className="tjm-t" role="checkbox" aria-checked={on} onClick={toggle}>
        <span className="tjm-ic" aria-hidden="true">{on ? TICK : icon}</span><b>{label}</b>{sub ? <small>{sub}</small> : null}
      </button>{extra}
    </span>
  );
  const unit = a.s.unit === "none" ? null : materialIconKind({ material: SAMPLE_MATERIAL, type: a.s.unit } as never);
  return (
    <div className="tjm" data-tj="tiles" role="group" aria-label={words.group}>
      <div className="tjm-row">
        {tile("ql", a.ql, "Query letter", null, <MaterialIcon kind="letter" />, () => set({ ...a, ql: !a.ql }))}
        {tile("syn", a.syn, "Synopsis", null, <MaterialIcon kind="synopsis" />, () => set({ ...a, syn: !a.syn }))}
        {tile("samp", a.samp, "Sample", capFirst(sampleName(a.s)), <MaterialIcon kind={unit ?? "pages"} />, () => set({ ...a, samp: !a.samp }),
          a.samp ? <button type="button" className="tjs-chg" data-tj="sample-change" aria-expanded={smp} onClick={() => setSmp(!smp)}>{smp ? "Done" : "Change"}</button> : null)}
        {x.trim() ? tile("else", true, x, "Something else", null, () => { set({ ...a, x: "" }); setEls(false); },
          <button type="button" className="tjs-chg" data-tj="else-change" aria-expanded={els} onClick={() => setEls(!els)}>{els ? "Done" : "Change"}</button>)
          : <button type="button" className="tjm-add" data-tj="else-add" aria-expanded={els} onClick={() => setEls(true)}>{words.add}</button>}
      </div>
      {smp && a.samp ? (
        <div className="tjm-pop" data-tj="sample-picker">
          {words.lead ? <p className="tjh-lead">{words.lead}</p> : null}
          <SampleControl name="tj" sample={a.s} book={book} openingOnly={openingOnly} onChange={(s) => set({ ...a, s })} />
        </div>
      ) : null}
      {els ? (
        <div className="tjm-pop tjm-else" data-tj="else">
          <span className="tjm-field">
            <input type="text" maxLength={OTHER_MAX} value={x} placeholder={words.ph} aria-label={`${words.ph} Up to ${OTHER_MAX} characters`} autoComplete="off" autoFocus
              onChange={(e) => set({ ...a, x: e.target.value })} />
            <i data-tj="else-count" data-full={x.length >= OTHER_MAX ? "" : undefined}>{x.length}/{OTHER_MAX}</i>
          </span>
          {["Author bio", "Chapter outline"].map((s) => <button key={s} type="button" className="tjm-sug" data-tj-sug={s} onClick={() => { set({ ...a, x: s }); setEls(false); }}>{s}</button>)}
          {x.trim() ? <button type="button" className="tjs-chg" data-tj="else-remove" onClick={() => { set({ ...a, x: "" }); setEls(false); }}>Remove</button> : null}
        </div>
      ) : null}
    </div>
  );
};

/* ── "{agency} asks for" ──────────────────────────────────────────────────────────────────────────────────────────── */
const DASH = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8" /></svg>;
export const AsksCard: React.FC<{ agency: string; first: string; asks: HouseAsks | null; onChange: () => void }> = ({ agency, first, asks, onChange }) => {
  if (!asks) return <div className="tjh-asks" data-tjh="asks" data-none=""><b>{poss(agency)} asks aren’t saved.</b> Nothing is filled in, so tick what went.</div>;
  const item = (k: string, on: boolean, label: string, amt?: string) => (
    <span key={k} className="tjh-ask" data-tjh-ask={k} data-on={on ? "" : undefined}>{on ? TICK : DASH}<b>{label}</b>{on && amt ? <em>{amt}</em> : null}</span>
  );
  return (
    <div className="tjh-asks" data-tjh="asks">
      <div className="tjh-ah"><b>{agency} asks for</b><button type="button" className="tjh-lk" data-tjh="asks-change" onClick={onChange}>Not right? Change it</button></div>
      <div className="tjh-ai">
        {item("ql", asks.ql, "Query letter")}{item("syn", asks.syn, "Synopsis")}
        {item("samp", asks.asksSample, "Sample", asks.sample ? sampleName(asks.sample) : undefined)}
        {asks.other.map((x) => item(`x:${x}`, true, x))}
      </div>
      <small>From their guidelines.</small>
    </div>
  );
};

export const DiffLine: React.FC<{ first: string; asks: HouseAsks | null; a: HouseAnswer }> = ({ first, asks, a }) => {
  const d = houseDiffs(asks, a);
  return d.length ? (
    <p className="tjh-dif" data-tjh="diff"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 5v3.5M8 11h0" /></svg>
      <span>Different from what {first} asks for: {d.join(", ")}. That’s fine if it’s what went.</span></p>
  ) : null;
};

export const SameAs: React.FC<{ label: string; a: HouseAnswer; off: boolean; onClick: () => void }> = ({ label, a, off, onClick }) => (
  <div className="tjh-same" data-tjh="same"><button type="button" className="sp-btn sp-btn--line tjh-sm" data-tjh="same-go" disabled={off} onClick={onClick}>{label}</button><span>{sameWords(a)}. Saves and moves on.</span></div>
);

/* ── "Why does this matter?": closed until asked for, at the foot of the questions column, over it when open ───────── */
export const WhyTip: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEscapeLayer(on, () => setOn(false), ESC_LEVEL.page);
  useEffect(() => {
    if (!on) return undefined;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node | null)) setOn(false); };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [on]);
  return (
    <div className="tjh-why" ref={ref} data-tjh="why">
      {on ? <div className="tjh-tip" role="note" data-tjh="tip"><b>Why this matters</b><p>{children}</p><p className="q">It isn’t urgent. Do a few now and the rest another day.</p></div> : null}
      <button type="button" className="tjh-whyb" data-tjh="why-go" aria-expanded={on} onClick={() => setOn(!on)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z" /></svg>Why does this matter?
      </button>
    </div>
  );
};

/* ── "Fill in what you sent", one query: the step card and everything round it (WsBatch54 saves) ───────────────────── */
export const fillHead = (first: string) => ({ head: <>What <em>materials</em> did you send to {first}?</> });
export const asksHead = (first: string) => ({ head: <>What <em>materials</em> does {first} ask for?</> });
export const FillBody: React.FC<{
  id: string; first: string; agency: string; asks: HouseAsks | null; a: HouseAnswer; set: (a: HouseAnswer) => void; book: Book; busy: boolean;
  last: { first: string; a: HouseAnswer } | null; onSame: () => void; onChangeAsks: () => void; data: Record<string, unknown>;
}> = ({ id, first, agency, asks, a, set, book, busy, last, onSame, onChangeAsks, data }) => (
  <div className="tjd" data-tj="desk" data-tj-kind="fill" {...data}>
    <DeskHead {...fillHead(first)} sub={asks ? `Filled in from what ${first} asks for. Check it against what you actually sent.` : "Tick what you sent."} />
    <AsksCard agency={agency} first={first} asks={asks} onChange={onChangeAsks} />
    <DeskSteps label="What you sent" solo steps={[{ key: `fill:${id}`, title: "What you sent", state: "on", body: <>
      <MatTiles key={id} a={a} set={set} book={book} words={{ group: `What went to ${first}`, add: "+ Something else went too", ph: "What else went?" }} />
      <DiffLine first={first} asks={asks} a={a} />
      {last ? <SameAs label={`Same as ${poss(last.first)}`} a={last.a} off={busy} onClick={onSame} /> : null}
    </> }]} />
    <WhyTip key={`why:${id}`}>It’s how QueryHawk can tell you which letter, synopsis and sample are getting requests. A query with nothing recorded is left out of those figures.</WhyTip>
  </div>
);

/* ── "What materials does {first} ask for?" ───────────────────────────────────────────────────────────────────────── */
const GLOBE = <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M3 10h14M10 3c2.4 2.6 2.4 11.4 0 14M10 3c-2.4 2.6-2.4 11.4 0 14" /></svg>;
export const WsAsksDesk: React.FC<{ k: string; first: string; agency: string; site: string | null; a: HouseAnswer; set: (a: HouseAnswer) => void; book: Book; busy: boolean;
  last: { first: string; a: HouseAnswer } | null; onSame: () => void }> = ({ k, first, agency, site, a, set, book, busy, last, onSame }) => (
  <div className="tjd" data-tj="desk" data-tj-kind="asks">
    <DeskHead {...asksHead(first)} sub={`Check ${poss(agency)} guidelines, then tick what they ask for.`} />
    {site ? <p className="tjh-site" data-tjh="site">{GLOBE}<span>Not sure? <b>{agency}</b> lists it on their site.</span><a className="tjh-lk" data-tjh="site-go" href={site} target="_blank" rel="noopener noreferrer">Open their site ↗</a></p> : null}
    <DeskSteps label="What they ask for" solo steps={[{ key: `asks:${k}`, title: "What they ask for", small: "Tick everything on their list.", state: "on", body: <>
      <MatTiles key={k} a={a} set={set} book={book} openingOnly words={{ group: `What ${first} asks for`, add: "+ Something else", ph: "What else do they ask for?", lead: "They ask for the first …" }} />
      {last ? <SameAs label={`Same as ${last.first}`} a={last.a} off={busy} onClick={onSame} /> : null}
    </> }]} />
    <WhyTip key={`why:${k}`}>It’s what QueryHawk fills in for you when you log a query to {first}, so you check it instead of starting from nothing.</WhyTip>
  </div>
);

/* ── on the cards beside the desk ─────────────────────────────────────────────────────────────────────────────────────
   ⚠️ THE CARDS ARE THEIR OWN COMPONENTS AND STAY AS THEY ARE. What the desk adds to them is drawn into a host of its own,
      placed in the card once the card has drawn the place it belongs (and put back if the card redraws without it). */
function useCardHost(find: (side: HTMLElement) => { parent: HTMLElement; before: Node | null } | null, cls: string, key: string): { host: HTMLElement | null; anchor: React.RefObject<HTMLSpanElement | null> } {
  const anchor = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const findRef = useRef(find);
  findRef.current = find;
  useEffect(() => {
    const side = anchor.current?.parentElement;
    if (!side) return undefined;
    const el = document.createElement("div");
    el.className = cls;
    let shown = false;
    const put = () => {
      const at = findRef.current(side);
      if (!at) { if (shown) { shown = false; setHost(null); } el.remove(); return; }
      if (el.parentElement !== at.parent || el.nextSibling !== at.before) {
        at.parent.insertBefore(el, at.before);
        let sc: HTMLElement | null = el.parentElement;
        while (sc && sc !== side && !(sc.scrollHeight > sc.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
        if (sc && sc !== side) window.setTimeout(() => { const r = el.getBoundingClientRect(), s = sc!.getBoundingClientRect(); const over = r.bottom - s.bottom + 12, up = s.top - r.top + 12; if (over > 0) sc!.scrollTop += over; else if (up > 0 && sc!.scrollTop > 0) sc!.scrollTop -= up; }, 60);
      }
      if (!shown) { shown = true; setHost(el); }
    };
    put();
    const mo = new MutationObserver(put);
    mo.observe(side, { childList: true, subtree: true });
    return () => { mo.disconnect(); el.remove(); setHost(null); };
  }, [key, cls]);
  return { host, anchor };
}

const CLIP = <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.5 7.2L7.3 11.4a2.3 2.3 0 0 1-3.2-3.2l4.6-4.6a1.6 1.6 0 0 1 2.2 2.2L6.5 10.2a.8.8 0 0 1-1.1-1.1l3.8-3.8" /></svg>;
/** the query card's line under "You sent {first} your query" */
export const CardClip: React.FC<{ a: HouseAnswer; k: string }> = ({ a, k }) => {
  const { host, anchor } = useCardHost((side) => {
    const m = side.querySelector<HTMLElement>('[data-qc152="msg"][data-status="Queried"]');
    if (!m?.parentElement) return null;
    let next = m.nextSibling;
    if (next instanceof HTMLElement && next.classList.contains("tjh-clip")) next = next.nextSibling;
    return { parent: m.parentElement, before: next };
  }, "tjh-clip", k);
  const words = clipWords(a);
  return <><span ref={anchor} hidden />{host ? createPortal(<span data-tjh="clip" key={words}>{CLIP}{words ? <b>{words}</b> : <><i className="tjh-bar" /><em>nothing recorded</em></>}</span>, host) : null}</>;
};

/** the agent card's "What {first} asks for", filling in as the tiles change */
export const SendThem: React.FC<{ a: HouseAnswer; k: string; first: string }> = ({ a, k, first }) => {
  const { host, anchor } = useCardHost((side) => {
    const foot = side.querySelector<HTMLElement>('[data-acv2="profile-foot"]');
    if (!foot?.parentElement) return null;
    const how = foot.parentElement.querySelector<HTMLElement>(':scope > [data-cl262="sec"][data-k="how"]');
    let next: Node | null = how ? how.nextSibling : foot;
    if (next instanceof HTMLElement && next.classList.contains("tjh-send")) next = next.nextSibling;
    return { parent: foot.parentElement, before: next };
  }, "tjh-send", k);
  const row = (key: string, label: string, v: string) => <div className="tjh-row" key={key} data-tjh-row={key}><span>{label}</span>{v ? <b key={v}>{v}</b> : <i className="tjh-bar" />}</div>;
  return <><span ref={anchor} hidden />{host ? createPortal(
    <div className="tjh-st" data-tjh="send-them" data-has={houseAny(a) ? "" : undefined}><h4>What {first} asks for</h4>
      {row("ql", "Query letter", a.ql ? "Yes" : "")}{row("syn", "Synopsis", a.syn ? "Yes" : "")}{row("samp", "Sample", a.samp ? capFirst(sampleName(a.s)) : "")}{row("also", "Also", (a.x ?? "").trim())}
    </div>, host) : null}</>;
};
