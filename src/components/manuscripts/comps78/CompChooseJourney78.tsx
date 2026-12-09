/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Comparable titles v78, Phase 4 (design-refs/comps-v78: `openP()`, `drawP()`, `.cj.sn`, `.cp-*`) — CHOOSE ITS COMPS AS A
 * JOURNEY, for a SENT letter with NOTHING recorded (the notice's "Choose its comps") only. The other three uses of the old
 * dialog (an unsent letter, a recorded letter, one comp across letters) keep `comps25/CompLetterPicker` exactly as it is.
 *
 *   Comps → Details (only when a picked comp is not ready) → Save → Comps recorded.
 *
 * The same frame as Add a comp (SidePanel + FlowHead + `.laq-*`), with a slimmer navy head for this journey only — a local
 * class (`.cj78-sn`, the reference's `.cj.sn`: 20 heading, 40 mentor, 24 step circles, tighter padding); `FlowHead` and
 * qcLogStages.css are not changed.
 *
 * ⚠️ NOTHING IS WRITTEN UNTIL SAVE. A comp added with "Add one that's not here" and the details typed in step 2 are the
 *    journey's own draft; Save hands the page one plan (`recordComps78`): one comps write, then the letter's record.
 * ⚠️ `pickTip` NEVER BLOCKS; `MAX_LETTER_COMPS` DOES (the pick past it is refused, and says so).
 * ⚠️ A COMP IS LETTER-READY BY `ready()` (lib/compUsage) and nothing else: a book needs a publisher and a year, a film or TV
 *    comp a year. Step 2 asks for exactly what that rule is missing.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { CompMedia, CompTitle } from "../../../types";
import { MAX_COMPS } from "../../../lib/comps";
import { MAX_LETTER_COMPS, compKey } from "../../../lib/compUsage";
import { andList as andListOf, pickTip } from "../../../lib/compsShelf";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { FlowHead } from "../../shared/FlowHead";
import { ICON, useReducedMotion } from "../../queries/centre/QcLogStages";
import { FIELD_COPY, MEDIA, TypeIcon, yearError } from "../CompForm";
import { byLine57 } from "../comps57/CompCard57";
import { FULL_LINE57 } from "../comps57/compsCopy57";
import { Disc57, I57 } from "../comps57/marks57";
import { MENTOR78 } from "./CompAddJourney78";
import {
  CHOOSE_STEPS78, IF_KNOWN78, KIND_WORDS78, NEED_TITLE78, NO_PICK78, ONCE78, YEAR_LABEL78, chooseHead78, chosenHead78, queriesN78,
  tooMany78, willNone78, willRef78,
} from "./compsCopy78";
import type { Fill78, Pick78, RecordPlan78 } from "./recordComps78";
import { kindOf } from "../../../lib/compsLibrary";
import "../../queries/centre/qcLogStages.css";
import "./comps78.css";

type Step = "comps" | "details" | "save";
const STEPS: Step[] = ["comps", "details", "save"];
type Need = "pub" | "yr";
interface Entry { id: string; title: string; author?: string; year?: number; media: CompMedia; publisher?: string; url?: string; isNew: boolean }

export interface ChooseLetter78 { letterId: string; name: string; queries: number }
/** ⚠️ A STRING DISCRIMINANT: strictNullChecks is off in this repo, so a boolean one does not narrow */
export type ChooseSave78 = { status: "saved"; titles: string[] } | { status: "refused"; error: string };

export interface CompChooseJourneyProps {
  letter: ChooseLetter78;
  comps: readonly CompTitle[];
  now: number;
  /** the page's save: one plan through `recordComps78`, the toast with Undo */
  onSave: (plan: RecordPlan78) => Promise<ChooseSave78>;
  /** another sent letter still waiting once this one is saved (`model.unrecorded`, oldest first), or none */
  nextLetter: { letterId: string; name: string } | null;
  onNext: (letterId: string) => void;
  onClose: () => void;
  leaveRef?: React.MutableRefObject<(() => void) | null>;
}

const needsOf = (e: Entry): Need[] => [
  ...(e.media === "book" && !e.publisher?.trim() ? ["pub" as const] : []),
  ...(!e.year ? ["yr" as const] : []),
];
const needWords = (n: Need[]): string => (n.length > 1 ? "publisher and year" : n[0] === "pub" ? "publisher" : "year");

export const CompChooseJourney78: React.FC<CompChooseJourneyProps> = (p) => {
  const L = p.letter;
  const [step, setStep] = useState<Step>("comps");
  const [dir, setDir] = useState<"in" | "back" | "still">("in");
  const [picks, setPicks] = useState<string[]>([]);
  const [none, setNone] = useState(false);
  const [news, setNews] = useState<Entry[]>([]);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newKind, setNewKind] = useState<CompMedia>("book");
  const [fills, setFills] = useState<Record<string, { pub: string; yr: string }>>({});
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [done, setDone] = useState<{ titles: string[]; none: boolean } | null>(null);
  const reduce = useReducedMotion();
  const sbRef = useRef<HTMLDivElement>(null);
  const focusSel = useRef<string | null>(null);

  const olds: Entry[] = useMemo(() => p.comps.map((c, i) => ({
    id: compKey(c, i), title: c.title, author: c.author, year: c.year, media: c.media ?? "book", publisher: c.publisher, url: c.coverUrl, isNew: false,
  })), [p.comps]);
  const all = useMemo(() => [...news, ...olds], [news, olds]);
  const byId = useMemo(() => new Map(all.map((e) => [e.id, e])), [all]);
  const picked = picks.map((id) => byId.get(id)).filter((e): e is Entry => !!e);
  const missing = picked.filter((e) => needsOf(e).length > 0);

  /* ── moving ── */
  const go = (s: Step, d?: "in" | "back") => { setErr(""); setLeaveAsk(false); setDir(d ?? (STEPS.indexOf(s) < STEPS.indexOf(step) ? "back" : "in")); setStep(s); if (sbRef.current) sbRef.current.scrollTop = 0; };
  const stay = (sel?: string) => { setDir("still"); focusSel.current = sel ?? null; };
  const toggle = (id: string) => {
    setErr(""); stay(`[data-cp="choose-row"][data-id="${id}"]`);
    if (picks.includes(id)) { setPicks(picks.filter((x) => x !== id)); return; }
    if (picks.length >= MAX_LETTER_COMPS) { setErr(tooMany78(MAX_LETTER_COMPS)); return; }
    setPicks([...picks, id]); setNone(false);
  };
  const toggleNone = () => { setErr(""); stay('[data-cp="choose-none"]'); const on = !none; setNone(on); if (on) setPicks([]); };
  const addNew = () => {
    const t = newTitle.trim();
    stay("#cj78-nt");
    if (!t) { setErr(NEED_TITLE78); return; }
    if (p.comps.length + news.length >= MAX_COMPS) { setErr(FULL_LINE57); return; }
    if (picks.length >= MAX_LETTER_COMPS) { setErr(tooMany78(MAX_LETTER_COMPS)); return; }
    const id = `new78-${news.length + 1}-${Date.now() % 100000}`;
    setNews([{ id, title: t, media: newKind, isNew: true }, ...news]);
    setPicks([...picks, id]); setNone(false); setAdding(false); setNewTitle(""); setNewKind("book"); setQ(""); setErr("");
    focusSel.current = `[data-cp="choose-row"][data-id="${id}"]`;
    if (sbRef.current) sbRef.current.scrollTop = 0;
  };
  /** an entry with step 2's answers laid over it (what saving would write) */
  const withFill = (e: Entry): Entry => {
    const f = fills[e.id];
    if (!f) return e;
    const y = f.yr.trim();
    return { ...e, publisher: e.publisher?.trim() ? e.publisher : f.pub.trim() || e.publisher, year: e.year ?? (/^\d{4}$/.test(y) ? +y : undefined) };
  };
  const next = () => {
    setErr("");
    if (step === "comps") {
      if (!picks.length && !none) { stay(); setErr(NO_PICK78); return; }
      setAdding(false);
      go(missing.length ? "details" : "save", "in");
      return;
    }
    if (step === "details") {
      for (const e of missing) {
        const f = fills[e.id] ?? { pub: "", yr: "" };
        for (const k of needsOf(e)) {
          const v = k === "pub" ? f.pub.trim() : f.yr.trim();
          const bad = !v ? `${e.title} needs its ${k === "pub" ? "publisher" : "year"}.` : k === "yr" ? yearError(v) : null;
          if (bad) { stay(`[data-cp="choose-fill"][data-id="${e.id}"][data-k="${k}"]`); setErr(bad); return; }
        }
      }
      go("save", "in");
    }
  };
  const back = () => {
    if (step === "save") go(missing.length ? "details" : "comps", "back");
    else if (step === "details") go("comps", "back");
  };
  const drop = (id: string) => {
    const rest = picks.filter((x) => x !== id);
    setPicks(rest);
    const still = rest.map((x) => byId.get(x)).filter((e): e is Entry => !!e && needsOf(e).length > 0);
    if (!still.length) go("comps", "back"); else stay();
  };

  /* ── saving ── */
  const save = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const plan: RecordPlan78 = {
      letterId: L.letterId,
      picks: picked.map((e): Pick78 => (e.isNew ? { kind: "new", tmp: e.id, title: e.title, media: e.media } : { kind: "old", key: e.id })),
      fills: Object.fromEntries(missing.map((e) => {
        const f = fills[e.id] ?? { pub: "", yr: "" };
        const out: Fill78 = {};
        const n = needsOf(e);
        if (n.includes("pub")) out.publisher = f.pub.trim();
        if (n.includes("yr")) out.year = +f.yr.trim();
        return [e.id, out];
      })),
    };
    const r = await p.onSave(none ? { ...plan, picks: [], fills: {} } : plan);
    setBusy(false);
    if (r.status === "refused") { setErr(r.error); return; }
    setDone({ titles: r.titles, none: none || r.titles.length === 0 });
  };

  /* ── focus as each screen arrives, and back on the control just pressed ── */
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const root = sbRef.current;
      const sel = focusSel.current;
      focusSel.current = null;
      const el = sel ? root?.querySelector<HTMLElement>(sel) ?? null
        : dir === "still" ? null : root?.querySelector<HTMLElement>("input, button");
      el?.focus({ preventScroll: !!sel });
    });
    return () => cancelAnimationFrame(id);
  });

  /* ── leaving ── */
  const typed = !done && (picks.length > 0 || none || news.length > 0 || Object.values(fills).some((f) => f.pub.trim() || f.yr.trim()) || !!newTitle.trim());
  const leave = () => { if (typed) setLeaveAsk(true); else p.onClose(); };
  if (p.leaveRef) p.leaveRef.current = leave;
  useEscapeLayer(true, () => {
    if (leaveAsk) { setLeaveAsk(false); return; }
    if (adding) { setAdding(false); setNewTitle(""); stay('[data-cp="choose-add-open"]'); return; }
    leave();
  }, ESC_LEVEL.journey);

  /* ── the head and the track ── */
  const ci = done ? STEPS.length : STEPS.indexOf(step);
  const vals: Record<Step, string> = { comps: none ? "None" : picks.length ? `${picks.length} ${picks.length === 1 ? "comp" : "comps"}` : "", details: "", save: "" };
  const track = (
    <ol className="laq-trk" data-cp="choose-track" aria-label="Choosing its comps, step by step">
      {STEPS.map((k, i) => {
        const label = CHOOSE_STEPS78[i];
        const d = !!done || i < ci;
        const now = !done && i === ci;
        const btn = d && !done && !(k === "details" && !missing.length);
        const cls = `laq-s${d ? " is-d" : now ? " is-n" : ""}`;
        const inner = <><span className="laq-nd" aria-hidden="true">{d ? I57.check : i + 1}</span><span className="laq-l">{label}{d && vals[k] ? <b>{vals[k]}</b> : null}</span></>;
        return (
          <li key={k} className={`laq-si${d ? " is-done" : ""}`}>
            {btn
              ? <button type="button" className={cls} data-cp="choose-step" data-k={k} data-state="done" aria-label={`${label}${vals[k] ? `: ${vals[k]}` : ""}. Change it`} onClick={() => go(k)}>{inner}</button>
              : <span className={cls} data-cp="choose-step" data-k={k} data-state={now ? "now" : d ? "done" : "todo"} aria-current={now ? "step" : undefined}>{inner}</span>}
          </li>
        );
      })}
    </ol>
  );
  const top = (
    <div className="laq-top" data-laq="top">
      <FlowHead title={done ? chosenHead78(L.name) : chooseHead78(L.name)} titleKey={done ? "done" : "open"}
        mark={<img className="flh-m" src={MENTOR78} alt="" width={40} height={40} />}
        onClose={() => (done ? p.onClose() : leave())} data={{ "data-cp": "choose-head" }} closeData={{ "data-cp": "choose-close" }} />
      {track}
    </div>
  );

  /* ── step 1: which comps ── */
  const ql = q.trim().toLowerCase();
  const shownRows = all.filter((e) => !ql || `${e.title} ${e.author ?? ""}`.toLowerCase().includes(ql));
  const row = (e: Entry) => {
    const on = picks.includes(e.id);
    const n = needsOf(e);
    const who = [e.author?.trim(), e.isNew ? "" : e.year ? String(e.year) : ""].filter(Boolean).join(" · ");
    return (
      <button key={e.id} type="button" className={`cj78-r${on ? " is-on" : ""}`} aria-pressed={on} data-cp="choose-row" data-id={e.id} data-new={e.isNew ? "1" : "0"}
        data-needs={n.join(",")} onClick={() => toggle(e.id)}>
        <Disc57 url={e.url} kind={kindOf({ media: e.media })} />
        <span className="laq-tx">
          <b>{e.title}</b>
          <span>{who || (e.isNew ? "Just added" : "")}{n.length ? <>{who || e.isNew ? " · " : ""}<em data-cp="choose-row-needs">{`needs its ${needWords(n)}`}</em></> : null}</span>
        </span>
        <span className="laq-ck" aria-hidden="true">{I57.check}</span>
      </button>
    );
  };
  const step1 = () => (
    <>
      <h2 className="laq-qh">Which comps did it mention?</h2>
      <p className="laq-qs">{`Pick every title ${L.name} names.`}</p>
      {all.length > 8 ? (
        <label className="laq-srch" data-cp="choose-find">
          {ICON.search}
          <input type="text" aria-label="Find a comp" placeholder="Find a comp" autoComplete="off" value={q} data-cp="choose-q" onChange={(e) => { setQ(e.target.value); stay(); }} />
        </label>
      ) : null}
      <div className="cj78-l" data-cp="choose-list">
        {shownRows.map(row)}
        {ql && !shownRows.length ? <p className="cj78-0" data-cp="choose-nomatch">No comp on your list matches that.</p> : null}
        {adding ? (
          <div className="cj78-ab" data-cp="choose-add">
            <label className="laq-fl"><span>Title</span>
              <input id="cj78-nt" type="text" placeholder="e.g. The Tidewater Line" autoComplete="off" value={newTitle} data-cp="choose-add-title"
                onChange={(e) => { setNewTitle(e.target.value); stay(); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addNew(); } }} />
            </label>
            <div className="cj78-ch" role="group" aria-label="What is it?">
              {MEDIA.map((o) => (
                <button key={o.value} type="button" className={`laq-chip${newKind === o.value ? " is-on" : ""}`} aria-pressed={newKind === o.value} data-cp="choose-add-kind" data-v={o.value}
                  onClick={() => { setNewKind(o.value); stay(`[data-cp="choose-add-kind"][data-v="${o.value}"]`); }}>{KIND_WORDS78[o.value].label}</button>
              ))}
            </div>
            <div className="cj78-abf">
              <button type="button" className="laq-lnk" data-cp="choose-add-cancel" onClick={() => { setAdding(false); setNewTitle(""); setErr(""); stay('[data-cp="choose-add-open"]'); }}>Cancel</button>
              <button type="button" className="laq-btn is-xs" data-cp="choose-add-ok" onClick={addNew}>Add and pick it</button>
            </div>
          </div>
        ) : (
          <button type="button" className="cj78-r cj78-new" data-cp="choose-add-open" onClick={() => { setAdding(true); stay("#cj78-nt"); }}>
            <span className="ql6-li cp57-li cj78-plus" aria-hidden="true">{I57.plus}</span>
            <span className="laq-tx"><b>Add one that’s not here</b><span>It goes on your list too</span></span>
          </button>
        )}
        <button type="button" className={`cj78-r cj78-none${none ? " is-on" : ""}`} aria-pressed={none} data-cp="choose-none" onClick={toggleNone}>
          <span className="laq-tx"><b>It didn’t mention any</b></span>
          <span className="laq-ck" aria-hidden="true">{I57.check}</span>
        </button>
      </div>
    </>
  );

  /* ── step 2: anything missing ── */
  const setFill = (id: string, k: "pub" | "yr", v: string) => { setFills((o) => ({ ...o, [id]: { pub: "", yr: "", ...o[id], [k]: v } })); stay(); };
  const step2 = () => (
    <>
      <h2 className="laq-qh">Anything missing?</h2>
      <p className="laq-qs">A letter can only name a comp once it has these.</p>
      {missing.map((e) => {
        const n = needsOf(e);
        const f = fills[e.id] ?? { pub: "", yr: "" };
        const copy = FIELD_COPY[e.media];
        return (
          <div key={e.id} className="cj78-m" data-cp="choose-missing" data-id={e.id}>
            <div className="cj78-mh">
              <span className="ql6-li cp57-li" aria-hidden="true"><TypeIcon media={e.media} /></span>
              <b>{e.title}</b>
              <button type="button" className="laq-lnk" data-cp="choose-drop" onClick={() => drop(e.id)}>Leave it out</button>
            </div>
            <div className={n.length > 1 ? "cj78-2" : undefined}>
              {n.map((k) => (
                <label key={k} className="laq-fl">
                  <span>{k === "pub" ? copy.pub : YEAR_LABEL78}</span>
                  <input type="text" autoComplete="off" value={k === "pub" ? f.pub : f.yr} placeholder={k === "pub" ? copy.pubEg : "e.g. 2023"}
                    inputMode={k === "yr" ? "numeric" : undefined} maxLength={k === "yr" ? 4 : undefined}
                    data-cp="choose-fill" data-id={e.id} data-k={k}
                    onChange={(ev) => setFill(e.id, k, k === "yr" ? ev.target.value.replace(/\D/g, "").slice(0, 4) : ev.target.value)}
                    onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); next(); } }} />
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );

  /* ── step 3: does this look right ── */
  const step3 = () => {
    const s = none ? willNone78(L.queries, L.name) : willRef78(L.queries, L.name);
    return (
      <>
        <h2 className="laq-qh">Does this look right?</h2>
        <p className="laq-qs">Here’s what saving will do.</p>
        <div className="cj78-sum" data-cp="choose-summary">
          <p data-cp="choose-summary-line">{s.lead}<b>{s.n}</b>{s.mid}<b>{s.name}</b>{s.rest}</p>
          {none ? null : picked.map(withFill).map((e) => (
            <div key={e.id} className="cj78-sr" data-cp="choose-summary-row" data-id={e.id}>
              <span className="ql6-li cp57-li" aria-hidden="true"><TypeIcon media={e.media} /></span>
              <b>{e.title}</b>
              <span>{byLine57(e.author, e.year)}</span>
            </div>
          ))}
        </div>
        <p className="cj78-chg"><button type="button" className="laq-lnk" data-cp="choose-change" onClick={() => go("comps", "back")}>Change the comps</button></p>
        <p className="laq-info" data-cp="choose-once">{ONCE78}</p>
      </>
    );
  };

  /* ── the tip: live, above the footer, never blocking ── */
  const tip = step === "comps" && !done ? pickTip(picked.map((e) => ({ title: e.title, year: e.year })), p.now) : [];

  /* ── recorded ── */
  if (done) {
    return (
      <div className="laq cj78 cj78-sn" data-cp="choose-journey" data-step="done">
        <div className="laq-in">
          {top}
          <div ref={sbRef} className="laq-sb laq-yayb" data-cp="choose-body">
            <div className="laq-yay" data-cp="choose-done">
              <span className="cj78-tick" aria-hidden="true">{I57.check}</span>
              <h2 className="laq-yh" data-cp="choose-done-head">{done.none ? "Recorded." : "All added."}</h2>
              <p className="laq-yl" data-cp="choose-done-line">
                {done.none
                  ? <>Queries including the letter <b>{`‘${L.name}’`}</b> are recorded as referencing no comparable titles.</>
                  : <>Queries including the letter <b>{`‘${L.name}’`}</b> now reference <b>{andListOf(done.titles)}</b> as comparable titles.</>}
              </p>
            </div>
          </div>
          <div className="laq-cf cj78-f" data-cp="choose-foot">
            {p.nextLetter ? (
              <>
                <button type="button" className="laq-lnk" data-cp="choose-done-btn" onClick={p.onClose}>Done</button>
                <span className="laq-sp" />
                <button type="button" className="laq-btn" data-cp="choose-next" autoFocus onClick={() => p.onNext(p.nextLetter!.letterId)}>{`Next: ${p.nextLetter.name}`}</button>
              </>
            ) : (
              <>
                <span className="laq-sp" />
                <button type="button" className="laq-btn" data-cp="choose-done-btn" autoFocus onClick={p.onClose}>Done</button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const body = step === "comps" ? step1() : step === "details" ? step2() : step3();
  const foot = (
    <>
      <button type="button" className="laq-lnk" data-cp={step === "comps" ? "choose-cancel" : "choose-back"} onClick={step === "comps" ? leave : back}>{step === "comps" ? "Cancel" : "Back"}</button>
      <span className="cj78-err" role="alert" data-cp="choose-err">{err}</span>
      <span className="laq-sp" />
      {step === "comps" ? <span className="cj78-n" data-cp="choose-count">{none ? "None" : picks.length ? `${picks.length} picked` : ""}</span> : null}
      {step === "save"
        ? <button type="button" className="laq-btn" data-cp="choose-save" disabled={busy} aria-busy={busy || undefined} onClick={() => void save()}>Save</button>
        : <button type="button" className="laq-btn" data-cp="choose-next-step" onClick={next}>Continue</button>}
    </>
  );
  const leaveFoot = (
    <>
      <span className="laq-lv" role="alertdialog" aria-label="Leave without saving?"><b>Leave without saving?</b> Nothing has been recorded yet.</span>
      <span className="laq-sp" />
      <button type="button" className="laq-lnk" data-cp="choose-leave-keep" autoFocus onClick={() => setLeaveAsk(false)}>Keep going</button>
      <button type="button" className="laq-btn" data-cp="choose-leave-go" onClick={p.onClose}>Leave</button>
    </>
  );
  return (
    <div className="laq cj78 cj78-sn" data-cp="choose-journey" data-step={step} data-letter={L.letterId}>
      <div className="laq-in">
        {top}
        <div ref={sbRef} key={step} className={`laq-sb${reduce || dir === "still" ? "" : ` is-${dir}`}`} data-cp="choose-body">{body}</div>
        {tip.length ? (
          <div className="cj78-tip" role="status" data-cp="choose-tip">{tip.map((t) => <p key={t.strong}><b>{t.strong}</b>{t.rest}</p>)}</div>
        ) : null}
        <div className={`laq-cf cj78-f${leaveAsk ? " is-leave" : ""}`} data-cp="choose-foot">{leaveAsk ? leaveFoot : foot}</div>
      </div>
    </div>
  );
};

