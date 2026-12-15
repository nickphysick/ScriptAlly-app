/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Asked again v1.2 (design-refs/how-much-more-v1) — "HOW MUCH MORE": the control under "{Agent} asked for more", on the
 * desktop. One shared component; the response journey (QcRespondStages) draws it on its "What did {First} ask for?" step
 * when the reply is a request for more, and every desktop door (the To-do desk, the Query Centre card, the top bar)
 * reaches that one journey. The phone keeps its own entry screens.
 *
 *   How much more · [The next | Up to] · a typed whole number · a unit menu (pages, words, chapters)
 *   Common pills · the tinted panel (one line, the line of the manuscript, its key, "Plus: …")
 *   "+ {Agent} asked for something else too" → "{Agent} also asked for": Author bio, Synopsis, Something else
 *
 * ⚠️ NOTHING HERE DECIDES: every word, total and saved material comes from lib/howMuchMore. This draws it.
 * ⚠️ BUILT FROM THE SAMPLE PICKER'S PARTS: its number field (`TypedWhole`: typed, committed on blur or Enter, ↑ ↓ step by
 *    the unit's step through the picker's `bump`), its unit bounds (`unitSpec` min), and the app's own menu (`MenuField`),
 *    never a native <select> (the journey's rule).
 * ⚠️ TWO NAVIES ON THE LINE: already sent is the journey's navy (#2a3a52, `--laq-sel`), this request a lighter tint of it;
 *    the rest is the sand track (#efe5d8). Colour never carries the meaning alone: the key names both runs.
 */
import React, { useEffect, useRef, useState } from "react";
import { TypedWhole } from "../../queryActions/controls";
import { bump, bookOf, unitSpec } from "../../../lib/queryActions/sample";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { MenuField, PopCtx, useOutsideClose, type PopApi } from "./QcEdit152";
import {
  againOf, HMM_COMMON, HMM_DEFAULT, HMM_UNITS, switchMode, type HmmInput, type HmmMode, type HmmResult, type HmmUnit, type SentSoFar,
} from "../../../lib/howMuchMore";
import "./qcHowMuchMore.css";

/** what the writer has entered */
export interface HmmAnswers { mode: HmmMode; unit: HmmUnit; n: number; bio: boolean; syn: boolean; other: boolean; otherText: string; open: boolean }
export const hmmFresh = (): HmmAnswers => ({ mode: "next", unit: "pages", n: HMM_DEFAULT.next.pages, bio: false, syn: false, other: false, otherText: "", open: false });
export const hmmInput = (a: HmmAnswers, first: string, sent: SentSoFar, wordCount: number | null | undefined): HmmInput =>
  ({ first, sent, wordCount, mode: a.mode, unit: a.unit, n: a.n, bio: a.bio, syn: a.syn, other: a.other, otherText: a.otherText });

const n0 = (n: number) => n.toLocaleString("en-GB");
const sing = (u: HmmUnit) => u.replace(/s$/, "");
/** "Up to" counts pages and chapters by the one it reaches: the unit reads "page" / "chapter" and sits before the number */
const unitBefore = (a: Pick<HmmAnswers, "mode" | "unit">) => a.mode === "upto" && a.unit !== "words";
const unitWord = (a: Pick<HmmAnswers, "mode">, u: HmmUnit) => (a.mode === "upto" && u !== "words" ? sing(u) : u);
const pillWord = (a: Pick<HmmAnswers, "mode" | "unit">, q: number) =>
  unitBefore(a) ? `${sing(a.unit)} ${n0(q)}` : `${n0(q)} ${q === 1 ? sing(a.unit) : a.unit}`;

/** the tinted panel: the control's, and the To-do desk's ("Once sent, {A} will have …") */
export const HmmPanel: React.FC<{ r: HmmResult; first: string; once?: boolean; data?: string }> = ({ r, first, once, data = "panel" }) => {
  const lead = `${first} will have`;
  const big = once && r.big.startsWith(lead) ? `Once sent, ${r.big}` : r.big;
  const pct = (x: number) => (r.line ? `${(x / r.line.total) * 100}%` : "0");
  const plus = r.state === "less" || r.state === "resend" || r.state === "none" ? [] : r.plus;
  return (
    <div className={`hmm-res${r.state === "less" ? " is-bad" : ""}`} data-hmm={data} data-state={r.state} aria-live="polite">
      <p className="hmm-big" data-hmm="big">{big}</p>
      {r.sub ? <p className="hmm-sub" data-hmm="sub">{r.sub}</p> : null}
      {r.line ? (
        <div className="hmm-bar" data-hmm="line" aria-hidden="true">
          <i className="s" style={{ width: pct(r.line.sent) }} />
          <i className="a" style={{ width: pct(Math.max(0, r.line.end - r.line.sent)) }} />
        </div>
      ) : null}
      {r.key ? (
        <div className="hmm-key" data-hmm="key">
          <span><i aria-hidden="true" />Already sent: <b>{r.key.sent}</b></span>
          {r.key.ask ? <span><i className="a" aria-hidden="true" />This request: <b>{r.key.ask}</b></span> : null}
        </div>
      ) : null}
      {plus.length ? <p className="hmm-plus" data-hmm="plus">Plus: {plus.map((x, i) => <React.Fragment key={x}>{i ? ", " : ""}<b>{x}</b></React.Fragment>)}</p> : null}
    </div>
  );
};

export const QcHowMuchMore: React.FC<{
  first: string;
  sent: SentSoFar;
  wordCount: number | null | undefined;
  value: HmmAnswers;
  result: HmmResult;
  onChange: (a: HmmAnswers) => void;
}> = ({ first, sent, wordCount, value: a, result: r, onChange }) => {
  const set = (p: Partial<HmmAnswers>) => onChange({ ...a, ...p });
  const book = bookOf(wordCount);
  const min = unitSpec(a.unit, book).min;
  const again = againOf(sent);

  /* the app's own menu (QcEdit152 MenuField), its popover drawn in the journey's box; Escape closes it before the
     journey's leave check */
  const wrap = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { setRoot((wrap.current?.closest(".laq") as HTMLElement | null) ?? wrap.current); }, []);
  const api: PopApi = { root, open, setOpen };
  useOutsideClose(api);
  useEscapeLayer(!!open, () => setOpen(null), ESC_LEVEL.drawerPopup);

  const num = (
    <TypedWhole key={`${a.mode}:${a.unit}`} value={a.n} show={a.n ? n0(a.n) : ""} cls="hmm-n" data="number" allowEmpty
      label={a.mode === "upto" ? "Up to" : "How many"}
      onSet={(n) => set({ n: n > 0 ? Math.max(min, n) : 0 })}
      onStep={(d) => set({ n: bump({ unit: a.unit, amt: a.n || min, from: 1, sect: false, fu: null }, d, { ...book, pages: Number.MAX_SAFE_INTEGER, words: Number.MAX_SAFE_INTEGER, chapters: Number.MAX_SAFE_INTEGER }).amt })} />
  );
  const unitMenu = (
    <span className="hmm-u" data-hmm="unit" data-unit={a.unit}>
      <MenuField id="hmm-unit" value={a.unit} label={unitWord(a, a.unit)} onPick={(k) => { const u = k as HmmUnit; if (u !== a.unit) set({ unit: u, n: HMM_DEFAULT[a.mode][u] }); }}
        options={HMM_UNITS.map((u) => ({ key: u, label: unitWord(a, u) }))} />
    </span>
  );
  const pill = (k: "bio" | "syn" | "other", label: string, small: string | null) => (
    <button key={k} type="button" className={`laq-chip hmm-pill${a[k] ? " is-on" : ""}`} aria-pressed={a[k]} data-hmm="also" data-k={k}
      onClick={() => set({ [k]: !a[k] } as Partial<HmmAnswers>)}>{label}{small ? <small> {small}</small> : null}</button>
  );
  const alsoOpen = a.open || a.bio || a.syn || a.other;

  return (
    <PopCtx.Provider value={api}>
      <div className="hmm" ref={wrap} data-hmm="control">
        {sent.full ? null : (
          <>
            <div className="hmm-lab">How much more</div>
            <div className="hmm-row">
              <span className="hmm-seg" role="radiogroup" aria-label="How much more" data-hmm="mode">
                {([["next", "The next"], ["upto", "Up to"]] as const).map(([k, l]) => (
                  <button key={k} type="button" role="radio" aria-checked={a.mode === k} className={a.mode === k ? "on" : ""} data-k={k}
                    onClick={() => { if (k !== a.mode) set({ mode: k, n: switchMode(a, k, sent) }); }}>{l}</button>
                ))}
              </span>
              {unitBefore(a) ? <>{unitMenu}{num}</> : <>{num}{unitMenu}</>}
            </div>
            <div className="hmm-quick" data-hmm="common">
              <span>Common</span>
              {HMM_COMMON[a.mode][a.unit].map((q) => (
                <button key={q} type="button" className={`laq-chip${a.n === q ? " is-on" : ""}`} aria-pressed={a.n === q} data-hmm="pill" data-q={q} onClick={() => set({ n: q })}>{pillWord(a, q)}</button>
              ))}
            </div>
          </>
        )}
        <HmmPanel r={r} first={first} />
        {alsoOpen ? (
          <>
            <div className="hmm-lab">{first} also asked for</div>
            <div className="hmm-pills" role="group" aria-label={`${first} also asked for`}>
              {pill("bio", "Author bio", again.bio ? "again" : null)}
              {pill("syn", "Synopsis", again.syn ? "again" : null)}
              {pill("other", "Something else", null)}
            </div>
            {a.other ? (
              <input className="rar-in hmm-t" data-hmm="other-tx" value={a.otherText} autoFocus autoComplete="off"
                placeholder="What was it? For example, a series outline" aria-label="What was it?" onChange={(e) => set({ otherText: e.target.value })} />
            ) : null}
          </>
        ) : (
          <button type="button" className="hmm-more" data-hmm="also-open" onClick={() => set({ open: true })}>+ {first} asked for something else too</button>
        )}
      </div>
    </PopCtx.Provider>
  );
};
