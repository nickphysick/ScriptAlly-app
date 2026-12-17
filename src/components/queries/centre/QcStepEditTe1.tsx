/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Thread edit v1 (design-refs/card-replies-v1, screens 7–12, 15 and 19) — A STEP EDITED IN ITS OWN BUBBLE, ON A DESKTOP.
 * It replaces the v152.2/v168 form (QcStepEdit1522, whose cross and tick sat over the bubble) on the slide-in card; the
 * phone's sheet keeps that form. The bubble is the thread's own `Bubble` (the card hands it over as `bubbleOf`), made
 * editable through its `edit` slot:
 *   · its materials are chips with a ×; "+ Add" lists the writer's materials not already on the step, "A sample…" and
 *     "Something else…" (BAKED 9). "A sample…" opens the app's one sample control inside the bubble, empty, and cannot be
 *     added without an amount; a sample chip opens it again to change the amount (BAKED 10). "Something else…" needs words.
 *   · its date is a button: the panel under the bubble has a slider between the neighbouring steps and a typed date, both
 *     kept within them; neighbours on one day say so and show no slider (BAKED 11).
 *   · "+ Add {first}'s words" opens a box in the bubble on the agent's steps (BAKED 12).
 *   · "Cancel" and "Save changes" under the bubble; Escape cancels; where a save cannot go ahead the journey's unfinished-
 *     step hint shows instead of the button (BAKED 13). "Delete this step" asks in place (BAKED 14).
 * Every save is the host's (Queries.tsx): the same writers as before, and an open request's materials through the
 * journey's "Changed what they want" (lib/qc1522Write planRequestEdit).
 *
 * ⚠️ THE ONE-OPEN RULE STAYS (QcEdit168 useHold168): another door on the card asks "Discard your changes?" under the
 *    bubble while this one has changes.
 */
import React, { useState } from "react";
import { ESC_LEVEL, useEscapeLayer } from "../../../lib/escapeStack";
import { KIND_LABEL, matLabel, type MatKind, type StepMaterial } from "../../../lib/qc152Write";
import { QueryStatus } from "../../../types";
import type { MatEnv } from "./QcEdit152";
import type { BubbleProps } from "./QcBubble152";
import { pressAtPointer, pressThen } from "./qcMotion160";
import { DiscardAsk, useHold168, useEdit168 } from "./QcEdit168";
import { SampleControl } from "../../queryActions/controls";
import type { Book, Sample } from "../../../lib/queryActions/sample";
import { sampleMaterial, sampleOfMaterial } from "../../../lib/queryActions/respondStages";
import { REPLY_KINDS, type ReplyKind } from "../../../lib/agentReply";
import { MONTHS_SHORT } from "../../../lib/dates";
import { SENT_AGAIN } from "../../../lib/requestVoice";
import { replyDateOf, replySliderOf, type StepEditProps } from "./QcStepEdit1522";
import "./qcThreadEdit.css";

const DAY = 86_400_000;
const sod = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const WD3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dm = (ms: number) => { const x = new Date(ms); return `${x.getDate()} ${MONTHS_SHORT[x.getMonth()]}`; };
const wdm = (ms: number) => { const x = new Date(ms); return `${WD3[x.getDay()]} ${x.getDate()} ${MONTHS_SHORT[x.getMonth()]} ${x.getFullYear()}`; };
const isoDay = (ms: number) => { const x = new Date(ms); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const daysBetween = (a: number, b: number) => Math.round((sod(b) - sod(a)) / DAY);
const KIND_WORDS: Record<ReplyKind, string> = { chaser: "Chaser", holding: "Holding reply", note: "Note" };
/** the journey's unfinished-step hints (QcRespondStages askBlock) */
export const TE1_HINT = { sample: "Say how much of the sample", other: "Say what else they asked for" } as const;
const NO_SAMPLE: Sample = { unit: "pages", amt: 0, from: 1, sect: false, fu: null };

export type EditSlots = NonNullable<BubbleProps["edit"]>;
export interface StepEditTe1Props extends StepEditProps {
  /** the book the sample control converts by */
  book: Book;
  /** the thread's own bubble for this step, handed over by the card, drawn with the edit slots */
  bubbleOf?: (edit: EditSlots, chips: React.ReactNode) => React.ReactNode;
}

type Panel = null | "date" | "add" | { sample: number | null; s: Sample } | { other: string };
type Draft = { d: number; mats: StepMaterial[]; words: string; how: string | null; pkgId: string | null; rk?: ReplyKind; rn?: number | null; again?: boolean };

export const QcStepEditTe1: React.FC<StepEditTe1Props> = (p) => {
  const key = `step:${p.id}`;
  const seed = useEdit168().seedOf(key) as Draft | undefined;
  const [d, setD] = useState(seed?.d ?? sod(p.ms));
  const [mats, setMats] = useState<StepMaterial[]>(seed?.mats ?? p.mats);
  const [words, setWords] = useState(seed?.words ?? p.words);
  const [wordsOpen, setWordsOpen] = useState(!!(seed?.words ?? p.words));
  const [how, setHow] = useState<string | null>(seed ? seed.how : p.how?.value ?? null);
  const [pkgId, setPkgId] = useState<string | null>(seed ? seed.pkgId : p.pkg?.value ?? null);
  const [rk, setRk] = useState<ReplyKind | undefined>(seed?.rk ?? p.reply?.kind);
  const [rn, setRn] = useState<number | null>(seed && "rn" in seed ? seed.rn ?? null : p.reply ? replySliderOf(p.ms, p.reply.dateMs, p.reply.withYou) : null);
  const [again, setAgain] = useState(!!seed?.again);
  const [panel, setPanel] = useState<Panel>(null);
  const [del, setDel] = useState(false);
  const [dirty, setDirty] = useState(!!seed);
  const touch = () => setDirty(true);
  const draft: Draft = { d, mats, words, how, pkgId, ...(p.reply ? { rk, rn } : {}), again };
  const ed = useHold168(key, dirty, draft, p.onCancel, p.onReopen);
  const asking = ed.asking && ed.open === key;
  useEscapeLayer(true, () => {
    if (asking) { ed.keep(); return; }
    if (del) { setDel(false); return; }
    if (panel) { setPanel(null); return; }
    p.onCancel();
  }, ESC_LEVEL.pageModal);

  const note = p.kind === "reply";
  const hasMats = p.kind !== "nudge" && p.kind !== "told" && !note;
  const today = sod(p.nowMs);
  /* the neighbours: the days it may not cross (never after today) */
  const lo = p.floorMs != null ? sod(p.floorMs) : null;
  const hi = Math.min(p.ceilMs != null ? sod(p.ceilMs) : today, today);
  const clampDay = (ms: number) => Math.min(hi, Math.max(lo ?? -Infinity, sod(ms)));
  const setDay = (ms: number) => { setD(clampDay(ms)); touch(); };

  /* ── what blocks a save: a picker left open with nothing in it ── */
  const block = panel && typeof panel === "object" && "sample" in panel && !(panel.s.amt > 0) ? TE1_HINT.sample
    : panel && typeof panel === "object" && "other" in panel && !panel.other.trim() ? TE1_HINT.other : null;
  const save = () => {
    if (block) return;
    /* a picker with a value in it is the writer's intent: it goes in with the save */
    let m = mats;
    if (panel && typeof panel === "object" && "sample" in panel) m = putSample(m, panel.sample, panel.s);
    if (panel && typeof panel === "object" && "other" in panel) m = [...m, otherMat(panel.other)];
    if (!dirty && m === mats) { p.onCancel(); return; }
    void p.onSave({ dayMs: d, mats: m, words: words.trim(), ...(p.how ? { how } : {}), ...(p.pkg ? { pkgId } : {}),
      ...(p.reply && rk ? { reply: { kind: rk, date: replyDateOf(d, rn, p.reply.withYou) } } : {}), ...(p.sendStep && again ? { again: true } : {}) });
  };

  /* ── the materials: chips with a ×, a sample chip opens its amount; "+ Add" lists what is not on it yet ── */
  const vName = (vid: string) => p.env.versions.find((v) => v.id === vid)?.name ?? null;
  const label = (m: StepMaterial) => matLabel(m, { free: p.env.free, versionName: vName, originalId: p.env.versions[0]?.id ?? null });
  const otherMat = (t: string): StepMaterial => ({ kind: "other", name: t.trim().slice(0, 80), text: t.trim().slice(0, 80) });
  const putSample = (list: StepMaterial[], at: number | null, s: Sample): StepMaterial[] => {
    const v = list[at ?? -1]?.versionId ?? (p.request || p.env.free ? null : p.env.inUseVersionId);
    const next: StepMaterial = { ...sampleMaterial(s), ...(v ? { versionId: v } : {}) };
    return at == null ? [...list, next] : list.map((x, i) => (i === at ? next : x));
  };
  const have = new Set(mats.map((m) => m.kind));
  const addKinds: MatKind[] = (p.request ? ["full", "synopsis"] : ["letter", "synopsis", "full"]).filter((k) => !have.has(k as MatKind)) as MatKind[];
  const addOne = (k: MatKind) => {
    const n: StepMaterial = k === "full" ? { kind: k, ...(p.request || p.env.free || !p.env.inUseVersionId ? {} : { versionId: p.env.inUseVersionId }) } : { kind: k };
    setMats([...mats, n]); touch(); setPanel(null);
  };
  const chips = hasMats ? (
    <span className="te1-chips" data-te1="chips">
      {mats.map((m, i) => (
        <span key={i} className="te1-chip" data-te1="chip" data-kind={m.kind}>
          {m.kind === "sample"
            ? <button type="button" className="te1-cl" data-te1="chip-sample" title="Change the amount" onClick={() => setPanel({ sample: i, s: sampleOfMaterial(m) })}>{label(m)}</button>
            : <span className="te1-cl">{label(m)}</span>}
          <button type="button" className="te1-cx" data-te1="chip-x" aria-label={`Remove ${label(m)}`} onClick={() => { setMats(mats.filter((_, k) => k !== i)); touch(); if (panel && typeof panel === "object" && "sample" in panel && panel.sample === i) setPanel(null); }}>×</button>
        </span>
      ))}
      <button type="button" className={`te1-add${panel === "add" ? " on" : ""}`} data-te1="add" aria-expanded={panel === "add"} onClick={() => setPanel(panel === "add" ? null : "add")}>+ Add</button>
    </span>
  ) : null;
  const sampleOpen = panel && typeof panel === "object" && "sample" in panel ? panel : null;
  const otherOpen = panel && typeof panel === "object" && "other" in panel ? panel : null;
  const body = (
    <div className="te1-body" data-te1="body">
      {panel === "add" ? (
        <div className="te1-addl" data-te1="add-list" role="group" aria-label="Add to this step">
          {addKinds.map((k) => <button key={k} type="button" className="te1-dash" data-te1="add-kind" data-k={k} onClick={() => addOne(k)}>{KIND_LABEL[k]}</button>)}
          {have.has("sample") ? null : <button type="button" className="te1-dash" data-te1="add-kind" data-k="sample" onClick={() => setPanel({ sample: null, s: NO_SAMPLE })}>A sample…</button>}
          <button type="button" className="te1-dash" data-te1="add-kind" data-k="other" onClick={() => setPanel({ other: "" })}>Something else…</button>
        </div>
      ) : null}
      {sampleOpen ? (
        <div className="te1-pick" data-te1="sample-picker">
          <SampleControl name="te1" sample={sampleOpen.s} book={p.book} noAmountYet onChange={(s) => setPanel({ sample: sampleOpen.sample, s })} />
          <div className="te1-pf">
            <button type="button" className="te1-lk" data-te1="pick-back" onClick={() => setPanel(sampleOpen.sample == null ? "add" : null)}>Back</button>
            <button type="button" className="te1-btn" data-te1="sample-add" disabled={!(sampleOpen.s.amt > 0)}
              onClick={() => { setMats(putSample(mats, sampleOpen.sample, sampleOpen.s)); touch(); setPanel(null); }}>{sampleOpen.sample == null ? "Add it" : "Update it"}</button>
          </div>
        </div>
      ) : null}
      {otherOpen ? (
        <div className="te1-pick" data-te1="other-picker">
          <input className="te1-in" data-te1="other-text" autoFocus maxLength={80} value={otherOpen.other} placeholder="What else?" aria-label="What else?"
            onChange={(e) => setPanel({ other: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter" && otherOpen.other.trim()) { e.preventDefault(); setMats([...mats, otherMat(otherOpen.other)]); touch(); setPanel(null); } }} />
          <div className="te1-pf">
            <button type="button" className="te1-lk" data-te1="pick-back" onClick={() => setPanel("add")}>Back</button>
            <button type="button" className="te1-btn" data-te1="other-add" disabled={!otherOpen.other.trim()} onClick={() => { setMats([...mats, otherMat(otherOpen.other)]); touch(); setPanel(null); }}>Add it</button>
          </div>
        </div>
      ) : null}
      {p.how ? (
        <div className="te1-seg" role="radiogroup" aria-label="How it went" data-te1="how">
          {p.how.options.map((o) => <button key={o.v} type="button" role="radio" aria-checked={how === o.v} className={how === o.v ? "on" : undefined} data-v={o.v} onClick={() => { setHow(o.v); touch(); }}>{o.label}</button>)}
        </div>
      ) : null}
      {p.pkg ? (
        <div className="te1-seg" role="radiogroup" aria-label="The package it went as" data-te1="pkg">
          {[...p.pkg.options, { id: "", name: "No package" }].map((o) => <button key={o.id || "none"} type="button" role="radio" aria-checked={(pkgId ?? "") === o.id} className={(pkgId ?? "") === o.id ? "on" : undefined} data-v={o.id} onClick={() => { setPkgId(o.id || null); touch(); }}>{o.name}</button>)}
        </div>
      ) : null}
      {p.sendStep ? (
        <label className="te1-chk" data-te1="sent-again"><input type="checkbox" checked={again} onChange={(e) => { setAgain(e.target.checked); if (e.target.checked) setD(today); else setD(sod(p.ms)); touch(); }} /> {SENT_AGAIN.label}</label>
      ) : null}
      {note && rk ? (
        <div className="te1-seg" role="radiogroup" aria-label="What kind of reply" data-te1="reply-kind">
          {REPLY_KINDS.map((k) => <button key={k} type="button" role="radio" aria-checked={rk === k} className={rk === k ? "on" : undefined} data-v={k} onClick={() => { setRk(k); touch(); }}>{KIND_WORDS[k]}</button>)}
        </div>
      ) : null}
      {p.side === "them" ? (wordsOpen ? (
        <textarea className="te1-ta" data-te1="words" rows={3} maxLength={500} autoFocus={!p.words} value={words} placeholder={note ? `What did ${p.first} say?` : `Paste ${p.first}’s reply.`} aria-label={`${p.first}’s words`}
          onChange={(e) => { setWords(e.target.value); touch(); }} />
      ) : (
        <button type="button" className="te1-lk" data-te1="add-words" onClick={() => setWordsOpen(true)}>+ Add {p.first}’s words</button>
      )) : null}
    </div>
  );

  /* ── the date: a button in the bubble's corner; its panel under the bubble ── */
  const stamp = (
    <button type="button" className={`te1-date${panel === "date" ? " on" : ""}`} data-te1="date" aria-expanded={panel === "date"} onClick={() => setPanel(panel === "date" ? null : "date")}>
      {note ? `· ${dm(d)}` : dm(d)} <span aria-hidden="true">▾</span>
    </button>
  );
  const sameDay = lo != null && lo === hi;
  const sMin = lo ?? Math.min(d, hi) - 60 * DAY;
  const datePanel = panel === "date" ? (
    <div className="te1-panel" data-te1="date-panel">
      <div className="te1-ph">{p.side === "them" ? `When did ${p.first} ${note ? "send it" : "reply"}?` : "When was this?"}</div>
      {sameDay ? (
        <p className="te1-same" data-te1="same-day">The steps either side are on the same day, so this one is too.</p>
      ) : <>
        <div className="te1-big" data-te1="date-read"><b>{wdm(d)}</b>{lo != null ? <span>{daysBetween(lo, d) === 0 ? "The same day as the step before" : `${daysBetween(lo, d)} ${daysBetween(lo, d) === 1 ? "day" : "days"} after the step before`}</span> : null}</div>
        <input type="range" className="te1-sl" data-te1="date-slider" min={0} max={Math.max(0, daysBetween(sMin, hi))} step={1} value={daysBetween(sMin, d)}
          aria-label="The step’s date" aria-valuetext={wdm(d)} onChange={(e) => setDay(sMin + Number(e.target.value) * DAY + DAY / 2)} />
        <div className="te1-ends"><span>{lo != null ? `${dm(lo)}, the step before` : dm(sMin)}</span><span>{p.ceilMs != null && sod(p.ceilMs) <= today ? `${dm(hi)}, the next step` : "Today"}</span></div>
        <label className="te1-or">Or enter a date <input type="date" className="te1-in" data-te1="date-typed" min={isoDay(sMin)} max={isoDay(hi)} value={isoDay(d)}
          onChange={(e) => { const t = Date.parse(`${e.target.value}T12:00:00`); if (Number.isFinite(t)) setDay(t); }} /></label>
      </>}
      {note && p.reply ? (
        <div className="te1-rd" data-te1="reply-date">
          <span>{p.reply.withYou ? "Send it by" : "Reply time"}</span>
          <input type="range" className="te1-sl" min={p.reply.withYou ? 0 : 1} max={p.reply.withYou ? 30 : 26} value={rn ?? (p.reply.withYou ? 0 : 1)} aria-label={p.reply.withYou ? "Send it by" : "Reply time"}
            onChange={(e) => { setRn(Number(e.target.value)); touch(); }} />
          <button type="button" className="te1-lk" onClick={() => { setRn(rn == null ? (p.reply!.withYou ? 0 : 1) : null); touch(); }}>{rn == null ? "Give a date" : "No date"}</button>
        </div>
      ) : null}
    </div>
  ) : null;

  /* ── the actions under the bubble ── */
  const under = (
    <div className="te1-under" data-te1="under">
      {datePanel}
      {asking ? <DiscardAsk onKeep={ed.keep} onDiscard={ed.discard} />
        : del ? (
          <div className="te1-del" data-te1="delete-ask" role="group" aria-label="Delete this step?">
            <span>{p.deleteText}</span><span className="te1-sp" />
            <button type="button" className="te1-lk" data-te1="keep-it" onClick={() => setDel(false)}>Keep it</button>
            <button type="button" className="te1-btn rust" data-te1="delete-yes" disabled={p.busy}
              onPointerDown={(e) => pressAtPointer(e.currentTarget.closest<HTMLElement>(".spanel"))}
              onClick={(e) => { const fr = e.currentTarget.closest<HTMLElement>(".spanel"); pressThen(fr, () => void p.onDelete()); }}>Yes, delete it</button>
          </div>
        ) : (
          <div className="te1-acts" data-te1="actions">
            {/* the query itself has no delete here (BAKED 14): deleting it is the band’s ⋯ */ p.status === QueryStatus.QUERIED && !p.kind ? null : <button type="button" className="te1-lk rust" data-te1="delete" onClick={() => { setPanel(null); setDel(true); }}>Delete this step</button>}
            <span className="te1-sp" />
            <button type="button" className="te1-lk" data-te1="cancel" onClick={p.onCancel}>Cancel</button>
            {block ? <span className="laq-hint te1-hint" data-te1="hint">{block}</span>
              : <button type="button" className="te1-btn" data-te1="save" disabled={p.busy} onClick={save}>Save changes</button>}
          </div>
        )}
    </div>
  );
  const slots: EditSlots = { stamp, body, under };
  if (p.bubbleOf) return <>{p.bubbleOf(slots, chips)}</>;
  /* no thread bubble handed over (never on the slide-in card): the same parts in a plain row */
  return (
    <div className={`qc152-m ${p.side} te1-ed`} data-qc152="msg" data-te1="edit" data-activity={p.id}>
      <div className="te1-col"><div className="qc152-bx" data-qc152="bubble"><b data-qc152="msg-title">{p.title}</b> {stamp}{chips}{body}</div>{under}</div>
    </div>
  );
};
