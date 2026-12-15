/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1 · Phases 4 and 5 (design-refs/todo-journeys-v1/ screens 01–13) — SENDING A PARTIAL, A FULL OR A
 * REVISION, AND ANSWERING AN OFFER, ON THE DESK. The questions are Card journeys v1's own (cjSend `SEND_SPEC`, cjOffer
 * `OFFER_SPEC`): this desk holds the same state the journey holds and the page saves it through the journey's own save
 * (cardJourneySave `saveJourney`), so every field the journey writes is written, and Undo is its snapshot.
 * Nothing here writes.
 */
import { askedTail, CHOOSE_PAGES, TICK_WHAT_YOU_SEND } from "../../../lib/requestVoice";
import { deskAskLine, hawkLine } from "../../../lib/requestVoice";
import type { PictureRequest } from "../../../lib/requestPicture";
import { lastPagesSent } from "../../../lib/stageDates";
import React, { useState } from "react";
import { QueryStatus } from "../../../types";
import { andList } from "../../../lib/todoWs";
import { dayDiff, dm, fmt } from "../../../lib/queryActions/dates";
import { addDaysMs, sampleWords } from "../../../lib/queryActions/respondStages";
import { matLabel } from "../../../lib/qc152Write";
import { OTHER_MAX } from "../../../lib/matOps";
import { materialIconKind } from "../../../lib/materialIcon";
import { SAMPLE_MATERIAL } from "../../../lib/sentSample";
import { MaterialIcon } from "../../shared/MaterialIcon";
import { SampleControl } from "../../queryActions/controls";
import { DASH_ART, artUrl } from "../../../lib/dashArt";
import { answersOfRequest, howMuchMore } from "../../../lib/howMuchMore";
import { HmmPanel } from "../../queries/centre/QcHowMuchMore";
import type { CJCtx } from "../../queries/centre/QcCardJourney";
import { SEND_SPEC, wentWords, askedExtras, sameMat, otherMat, type SendState } from "../../queries/centre/cjSend";
import { WsReplyTime } from "./WsReplyTime";
import { type OfferState } from "../../queries/centre/cjOffer";
import { offerCameMs } from "./wsStartDays";
import type { Stage } from "../../../lib/stageColours";
import { stageOf } from "../../../lib/stageColours";
import { ChoiceRows, DayChoices, DeskHead, DeskSteps, DeskTimeline, EXIT_ICON, ROW_ICON, TICK, dayShort, dayWords, type DayWhen, type DeskStepSpec, type TlPoint, type TlSeg } from "./WsDeskParts";

export const COURIER = artUrl(DASH_ART.courier);
const dayOf = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const anyMs = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const t = typeof v === "object" && v && "toMillis" in (v as object) ? (v as { toMillis: () => number }).toMillis() : new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
};

/* ══ sending ═══════════════════════════════════════════════════════════════════════════════════════ */

export const NOUN = { partial: "partial", full: "full", rr: "revision" } as const;
const TARGET = { partial: QueryStatus.PARTIAL_SENT, full: QueryStatus.FULL_SENT, rr: QueryStatus.RESUBMITTED } as const;

/** the desk's own answers beside the journey's state: which day button, and the free "something else" line */
export interface SendUi { when: DayWhen | null; other: string | null }
export const expectOf = (s: SendState): number | null => (s.wkNone || s.sentMs == null ? null : addDaysMs(s.sentMs, s.wk * 7));
/** every step answered: what went (confirmed), when, and the reply time (confirmed) */
export const sendReady = (s: SendState) => s.wentOk && s.sentMs != null && s.replyOk;
export const sendLeft = (s: SendState) => (s.wentOk ? 0 : 1) + (s.sentMs != null ? 0 : 1) + (s.replyOk ? 0 : 1);

/** "Greg asked for 10 pages and a synopsis." — what the agent asked for, in a sentence */
export function askSentence(s: SendState, first: string, req?: PictureRequest | null): string {
  /* Asked again v1 — the request picture's line (lib/requestVoice deskAskLine): what was asked for and when */
  if (req) return deskAskLine(req, first);
  if (s.k === "rr") return `${first} asked you to revise and send it again.`;
  if (s.k === "full") return `${first}${askedTail(null, "full")}.`;
  const words = s.asked.map((m) => { const l = matLabel(m); return m.kind === "synopsis" ? "a synopsis" : m.kind === "sample" ? l.replace(/^First /, "the first ") : l.toLowerCase(); });
  return `${first} asked for ${andList(words) || "a partial"}.`;
}

/** "Waited {n} days" (from the ask to the day it went); "Sent the day {First} asked" when it went that day */
export const waitedWords = (n: number, first: string): string => (n <= 0 ? `Sent the day ${first} asked` : `Waited ${n} ${n === 1 ? "day" : "days"}`);

/** the timeline: Queried → {First} asked → Today; "You sent it" on the day; a dashed run to "Reply expected" */
function sendShape(s: SendState, c: CJCtx, today: Date) {
  const reqStage: Stage = s.k === "partial" ? "partial" : "full";
  const askDay = dayOf(s.askMs);
  const qMs = anyMs(c.q.dateSent);
  const waited = Math.max(0, dayDiff(today, askDay));
  const sent = s.wentOk && s.sentMs != null ? dayOf(s.sentMs) : null;
  const e = s.replyOk ? expectOf(s) : null;
  const points: TlPoint[] = [
    { key: "queried", x: 0, glyph: { k: "status", status: QueryStatus.QUERIED }, label: "Queried", date: qMs != null ? dm(new Date(qMs)) : "", row: "dn", align: "lft" },
    { key: "asked", x: 40, glyph: { k: "status", status: s.k === "partial" ? QueryStatus.PARTIAL_REQUESTED : s.k === "full" ? QueryStatus.FULL_REQUESTED : QueryStatus.REVISE_RESUBMIT }, label: `${c.first} asked`, date: dm(askDay), row: "dn" },
  ];
  const segs: TlSeg[] = [
    /* To-do desks v1 · 1.1 — "{First} asked" at 40 (the one-line labels collided at 26) */
    { key: "queried", from: 0, to: 40, kind: "solid", stage: "queried" },
    { key: "waiting", from: 40, to: 60, kind: "hatch", stage: reqStage },
  ];
  if (sent) points.push({ key: "sent", x: 60, glyph: { k: "status", status: TARGET[s.k] }, label: "You sent it", date: dayShort(sent, today), row: "dn", fresh: true });
  if (sent && e != null) {
    segs.push({ key: "reply", from: 60, to: 96, kind: "dash" });
    points.push({ key: "reply", x: 96, glyph: { k: "ring" }, label: "Reply expected", date: dm(new Date(e)), row: "up", align: "end", fresh: true });
  }
  return {
    title: `${c.first}’s ${sent ? "updated timeline" : "timeline"}`, points, segs,
    /* To-do journeys v1.1 · Phase 1 — THE WAITING LABEL FOLLOWS THE SENT DATE: to today until the writer says when it went,
       then from the ask to that day (a picked day, a changed one, and Change all re-read it) */
    today: sent ? null : { x: 60 }, note: { x: 43, text: sent ? waitedWords(dayDiff(sent, askDay), c.first) : <>Waiting on you for {waited} {waited === 1 ? "day" : "days"}</> },
  };
}

/** the desk's headline: what Where to start (v3) writes for the same task */
export const sendHead = (f: string, k: SendState["k"], req?: Pick<PictureRequest, "more"> | null) => ({ art: COURIER,
  /* Asked again v1 — a request for more: "{A} wants to read more." (lib/requestVoice hawkLine) */
  head: req?.more ? <>{hawkLine(req, f)!.replace(/more\.$/, "")}<em>more</em>.</> : <>{f} is waiting for your <em>{NOUN[k]}</em>.</> });
export const offerHead = (f: string) => ({ head: <>{f} has <em>offered</em> to represent you.</> });

export const WsSendDesk: React.FC<{ c: CJCtx; agency: string; s: SendState; ui: SendUi; set: (p: Partial<SendState>) => void; setUi: (p: Partial<SendUi>) => void; today: Date }> = ({ c, agency, s, ui, set, setUi, today }) => {
  const f = c.first;
  const [calOpen, setCalOpen] = useState(false);
  const [smpOpen, setSmpOpen] = useState(false);
  const [elseOpen, setElseOpen] = useState(false);
  const went = wentWords(s, null);
  const e = expectOf(s);
  const w = s.went;
  /* the tiles: what was asked (ticked to start), then the free "something else" line */
  const askedSyn = s.asked.some((m) => m.kind === "synopsis");
  /* what the request named with no box of its own (a letter, free text): each whole, on the same tile (I8) */
  const askedX = askedExtras(s.k, s.asked);
  const mainLabel = s.k === "partial" ? "Sample" : s.k === "rr" ? "Revised manuscript" : "Full manuscript";
  const mainIcon = s.k === "partial" ? materialIconKind({ material: SAMPLE_MATERIAL, type: s.wsamp.unit } as never) ?? "pages" : null;
  const setOther = (text: string | null) => {
    const x = w.x.filter((y) => !(ui.other != null && sameMat(y, otherMat(ui.other))));
    const t = (text ?? "").slice(0, OTHER_MAX);
    set({ went: { ...w, x: t.trim() ? [...x, otherMat(t)] : x } });
    setUi({ other: t.trim() ? t : null });
  };
  const tile = (k: string, on: boolean, label: string, sub: React.ReactNode, icon: React.ReactNode, toggle: () => void, extra?: React.ReactNode) => (
    <span key={k} className="tjm-tile" data-tj-tile={k} data-on={on ? "" : undefined}>
      <button type="button" className="tjm-t" role="checkbox" aria-checked={on} onClick={toggle} disabled={s.wentOk}>
        <span className="tjm-ic" aria-hidden="true">{on ? TICK : icon}</span><b>{label}</b>{sub ? <small>{sub}</small> : null}
      </button>{extra}
    </span>
  );
  /* Asked again v1.2 — a request for more: the same panel as "How much more", worded "Once sent, {A} will have …", read
     back from the request step's own materials and what had gone before it (lib/howMuchMore `answersOfRequest`) */
  const moreAns = s.more && c.ask?.sent ? answersOfRequest(s.asked, c.ask.sent) : null;
  const morePanel = moreAns && c.ask?.sent ? (() => {
    const r = howMuchMore({ first: f, sent: c.ask.sent, wordCount: c.wordCount, ...moreAns });
    return r.state === "ok" || r.state === "aboutWhole" || r.state === "keeps" || r.state === "hasFull" ? <HmmPanel r={{ ...r, sub: r.state === "aboutWhole" ? null : r.sub }} first={f} once data="desk-panel" /> : null;
  })() : null;
  const tiles = (
    <div className="tjm" data-tj="tiles" role="group" aria-label="What went">
      <div className="tjm-row">
        {tile("main", w.main, mainLabel, s.k === "partial" ? (s.sizeSet === false ? CHOOSE_PAGES : sampleWords(s.wsamp)) : null, mainIcon ? <MaterialIcon kind={mainIcon} /> : <span className="tjm-doc" />,
          () => set({ went: { ...w, main: !w.main } }),
          s.k === "partial" && w.main && !s.wentOk ? <button type="button" className="tjs-chg" data-tj="sample-change" aria-expanded={smpOpen} onClick={() => setSmpOpen(!smpOpen)}>{smpOpen ? "Done" : "Change"}</button> : null)}
        {askedSyn ? tile("syn", w.syn, "Synopsis", null, <MaterialIcon kind="synopsis" />, () => set({ went: { ...w, syn: !w.syn } })) : null}
        {askedX.map((x, i) => { const on = w.x.some((y) => sameMat(y, x)); const label = x.kind === "other" ? (x.text ?? "").trim() : matLabel(x); return tile(`x:${i}:${label}`, on, label, null, <span className="tjm-doc" />, () => set({ went: { ...w, x: on ? w.x.filter((y) => !sameMat(y, x)) : [...w.x, x] } })); })}
        {ui.other ? tile("else", true, ui.other, "Something else", <span className="tjm-doc" />, () => setOther(null),
          !s.wentOk ? <button type="button" className="tjs-chg" data-tj="else-change" aria-expanded={elseOpen} onClick={() => setElseOpen(!elseOpen)}>{elseOpen ? "Done" : "Change"}</button> : null)
          : !s.wentOk ? <button type="button" className="tjm-add" data-tj="else-add" aria-expanded={elseOpen} onClick={() => setElseOpen(true)}>+ Something else went too</button> : null}
      </div>
      {smpOpen && s.k === "partial" && w.main && !s.wentOk ? <div className="tjm-pop" data-tj="sample-picker"><SampleControl name="tj" sample={s.wsamp} book={c.book} onChange={(x) => set({ wsamp: x, sizeSet: true })} /></div> : null}
      {elseOpen && !s.wentOk ? (
        <div className="tjm-pop tjm-else" data-tj="else">
          <span className="tjm-field">
            <input type="text" maxLength={OTHER_MAX} value={ui.other ?? ""} placeholder="What else went?" aria-label={`What else went? Up to ${OTHER_MAX} characters`} autoComplete="off" autoFocus
              onChange={(ev) => setOther(ev.target.value)} />
            <i data-tj="else-count" data-full={(ui.other ?? "").length >= OTHER_MAX ? "" : undefined}>{(ui.other ?? "").length}/{OTHER_MAX}</i>
          </span>
          {["Author bio", "Chapter outline"].map((x) => <button key={x} type="button" className="tjm-sug" data-tj-sug={x} onClick={() => { setOther(x); setElseOpen(false); }}>{x}</button>)}
          {ui.other ? <button type="button" className="tjs-chg" data-tj="else-remove" onClick={() => { setOther(null); setElseOpen(false); }}>Remove</button> : null}
        </div>
      ) : null}
    </div>
  );
  const sentBtn = (
    <button type="button" className={s.wentOk ? "sp-btn sp-btn--fill twn2-sent" : "sp-btn sp-btn--line twn2-sent tdx-own"} data-tj="sent" aria-pressed={s.wentOk} disabled={!s.wentOk && (!went.length || (s.k === "partial" && w.main && s.sizeSet === false))}
      onClick={() => { if (s.wentOk) { set({ wentOk: false, sentMs: null, replyOk: false }); setUi({ when: null }); } else { set({ wentOk: true }); setSmpOpen(false); setElseOpen(false); } }}>
      {s.wentOk ? <>{TICK}Sent</> : "I’ve sent it"}
    </button>
  );
  const from = c.weeks ? `It starts at ${agency || f}’s usual ${c.weeks} ${c.weeks === 1 ? "week" : "weeks"}. Change it if ${f} said otherwise.`
    : `${f} has no reply time saved, so this starts at ${s.wk} ${s.wk === 1 ? "week" : "weeks"}.`;
  const sentDay = s.sentMs != null ? dayOf(s.sentMs) : null;
  /* the starting value the notch marks: the journey's own (the agent's weeks, else the stage's window), unchanged */
  const startWk = SEND_SPEC.init(c).wk;
  const savedRt = !!c.weeks;
  return (
    <div className="tjd" data-tj="desk" data-tj-kind="send">
      <DeskHead {...sendHead(f, s.k, c.ask?.req)} sub="Send it yourself, then log it below." />
      <DeskTimeline shape={sendShape(s, c, today)} updKey={`${sentDay ? sentDay.getTime() : ""}${s.replyOk ? `r${s.wkNone ? "u" : s.wk}` : ""}`} />
      <DeskSteps label="The steps" steps={[
        /* Part 4 rule 3 — a request for more that names nothing ("didn't say"): nothing is ticked, the label says so */
        { key: "went", title: s.more && !s.asked.length && !s.wentOk ? TICK_WHAT_YOU_SEND : "Tick what went", state: s.wentOk ? "done" : "on", right: sentBtn,
          onChange: () => { set({ wentOk: false, sentMs: null, replyOk: false }); setUi({ when: null }); },
          small: s.wentOk ? <>You sent <b>{andList(went.map((x) => x.toLowerCase()))}</b>.</> : <>{askSentence(s, f, c.ask?.req)} Send it from your own email, then tick what went.</>,
          body: s.wentOk ? null : <>{morePanel}{tiles}</> },
        { key: "when", title: "When did you send it?", state: !s.wentOk ? "off" : s.sentMs != null ? "done" : "on",
          small: sentDay ? <>You sent it <b>{dayWords(sentDay, today)}</b>.</> : null,
          onChange: () => { set({ sentMs: null, replyOk: false }); setUi({ when: null }); },
          body: <DayChoices name="When did you send it?" today={today} min={dayOf(s.askMs)} when={ui.when} picked={sentDay} open={calOpen} setOpen={setCalOpen}
            footnote={`The day it went. Not before ${f} asked, on ${dm(dayOf(s.askMs))}.`}
            onPick={(k, d) => { setUi({ when: k }); set({ sentMs: d.getTime() }); }} /> },
        /* To-do desks v1.1 · ruling 1 — a saved reply time: answered from the start, folded ("By {date}, about {n} weeks"),
           counted for nothing; Change opens it at the saved time. With none saved it is a step to answer, as before. */
        { key: "reply", title: `When might ${f} reply?`, state: savedRt ? (s.replyOk ? "done" : "on") : s.sentMs == null || !s.wentOk ? "off" : s.replyOk ? "done" : "on",
          small: savedRt && s.replyOk && !s.wkNone ? <>By <b>{dm(new Date(e ?? addDaysMs((sentDay ?? today).getTime(), s.wk * 7)))}</b>, about {s.wk} {s.wk === 1 ? "week" : "weeks"}.</>
            : s.replyOk ? (e == null ? <>No reply date yet, so no reminder.</> : <>Reply expected by <b>{fmt(new Date(e))}</b>.{s.nudge ? " I’ll remind you to nudge then." : " No reminder."}</>) : from,
          onChange: () => set({ replyOk: false }),
          /* To-do journeys v1.1 · Phase 2 — the reply time, redrawn (WsReplyTime), the journey's own state unchanged */
          body: <WsReplyTime data="reply" label="Reply time" hero="Reply expected by" weeks={s.wk} unknown={s.wkNone} min={1} max={26}
            start={{ weeks: startWk, title: c.weeks ? "Their usual" : `Usual for a ${NOUN[s.k]}` }} date={e != null ? new Date(e) : null}
            onWeeks={(n) => set({ wk: n, wkNone: false, replyOk: false })} onUnknown={() => set({ wkNone: !s.wkNone, replyOk: false })}
            remind={{ on: s.nudge, toggle: () => set({ nudge: !s.nudge }) }} ok={s.replyOk} onOk={() => set({ replyOk: true })} /> },
      ]} />
    </div>
  );
};

/** the card preview's draft while the desk is answered: the send's step and its fields, as the save leaves them */
export function sendDraft(s: SendState) {
  const target = TARGET[s.k];
  const at = s.sentMs ?? Date.now();
  const d = new Date(at);
  const e = expectOf(s);
  return {
    status: target,
    ghost: { id: "__ghost", type: target, resultingStatus: target, createdAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString() },
    future: { writerExpectedDate: e != null ? new Date(e).toISOString() : undefined, nudgeDate: e != null && s.nudge ? new Date(e).toISOString() : undefined, expectedSendDate: undefined, sendReminderDate: undefined },
    sent: wentWords(s, null),
  };
}
/** v1.1 · Phase 3 — the success screen's words once logged: "Sent" on the day it went */
export function sendSuccess(s: SendState, first: string): { stamp: string; on: Date | null; line: string; sub: string } {
  const e = expectOf(s);
  return { stamp: "Sent", on: s.sentMs != null ? dayOf(s.sentMs) : null, line: `Your ${NOUN[s.k]} is with ${first}.`,
    sub: e != null ? `${first}’s reply is expected by ${dm(new Date(e))}.` : "There’s no reply date yet." };
}

/* ══ answering an offer ════════════════════════════════════════════════════════════════════════════ */

export interface OfferUi { when: DayWhen | null; /** To-do desks v1 · 2.3 — "Still deciding": the desk's own hold */ later?: boolean }
/** "Still deciding" comes back the day before the answer is due (or in a week where none is set) */
export function offerHold(c: CJCtx, today: Date): { days: number; until: Date } {
  const by = deadlineOf(c);
  const until = by ? new Date(by.getFullYear(), by.getMonth(), by.getDate() - 1) : new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const days = Math.max(1, Math.round((until.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86_400_000));
  return { days, until };
}
const asksOthers = (s: OfferState, c: CJCtx) => s.ans === "yes" && c.othersN > 0;
export const offerReady = (s: OfferState, c: CJCtx) => s.ans != null && s.whenMs != null && (!asksOthers(s, c) || s.others != null);
export const offerLeft = (s: OfferState, c: CJCtx) => (s.ans ? 0 : 1) + (s.whenMs != null ? 0 : 1) + (s.ans === "no" ? 0 : c.othersN > 0 && s.others == null ? 1 : 0);
export const deadlineOf = (c: CJCtx): Date | null => { const v = anyMs((c.q as { offerResponseDeadline?: unknown }).offerResponseDeadline); return v != null ? dayOf(v) : null; };

function offerShape(s: OfferState, c: CJCtx, today: Date) {
  const offered = dayOf(offerCameMs(c));
  const qMs = anyMs(c.q.dateSent);
  const by = deadlineOf(c);
  /* the last pages sent before the offer. Query stage source v1 — from the query's recomputed sent dates (lib/stageDates
     `lastPagesSent`), never the top-level feed */
  const last = lastPagesSent(c.q);
  const answered = s.ans && s.whenMs != null ? dayOf(s.whenMs) : null;
  const points: TlPoint[] = [{ key: "queried", x: 0, glyph: { k: "status", status: QueryStatus.QUERIED }, label: "Queried", date: qMs != null ? dm(new Date(qMs)) : "", row: "dn", align: "lft" }];
  const segs: TlSeg[] = [];
  /* To-do desks v1 · 2.3 — the offer's line: what was sent, the offer (the nib on navy), Today, then hatched in the navy tint
     on to "Answer by" (the mock's 22 / 44 / 66 / 92) */
  const OX = 44;
  if (last) {
    points.push({ key: "reached", x: 22, glyph: { k: "status", status: last.status }, label: last.status === QueryStatus.PARTIAL_SENT ? "Partial sent" : last.status === QueryStatus.RESUBMITTED ? "Revision sent" : "Full sent", date: dm(new Date(last.ms)), row: "dn" });
    segs.push({ key: "q", from: 0, to: 22, kind: "solid", stage: "queried" }, { key: "r", from: 22, to: OX, kind: "solid", stage: stageOf(last.status) });
  } else segs.push({ key: "q", from: 0, to: OX, kind: "solid", stage: "queried" });
  points.push({ key: "offer", x: OX, glyph: { k: "status", status: QueryStatus.OFFER }, label: `${c.first} offered`, date: dm(offered), row: "dn" });
  if (answered) {
    segs.push({ key: "answer", from: OX, to: 72, kind: "dash" });
    points.push({ key: "answer", x: 72, glyph: { k: "status", status: s.ans === "yes" ? QueryStatus.SIGNED : QueryStatus.WITHDRAWN }, label: s.ans === "yes" ? "You accepted" : "You turned it down", date: dayShort(answered, today), row: "dn", fresh: true });
  } else if (by) {
    segs.push({ key: "wait", from: OX, to: 66, kind: "solid", stage: "offer" }, { key: "by", from: 66, to: 92, kind: "hatch", stage: "offer" });
    points.push({ key: "by", x: 92, glyph: { k: "ring" }, label: "Answer by", date: dm(by), row: "dn" });
  } else segs.push({ key: "wait", from: OX, to: 80, kind: "solid", stage: "offer" });
  return { title: `${c.first}’s ${answered ? "updated timeline" : "timeline"}`, points, segs, today: answered ? null : { x: by ? 66 : 80 }, note: null };
}

export const WsOfferDesk: React.FC<{ c: CJCtx; s: OfferState; ui: OfferUi; set: (p: Partial<OfferState>) => void; setUi: (p: Partial<OfferUi>) => void; today: Date }> = ({ c, s, ui, set, setUi, today }) => {
  const f = c.first;
  const [calOpen, setCalOpen] = useState(false);
  const offered = dayOf(offerCameMs(c));
  const by = deadlineOf(c);
  const n = c.othersN;
  const when = s.whenMs != null ? dayOf(s.whenMs) : null;
  const later = !!ui.later;
  const hold = offerHold(c, today);
  /* To-do desks v1 · 2.3 — three tiles; "Still deciding" is the hold (no second step), the others ask when you answered */
  const steps: DeskStepSpec[] = [
    { key: "answer", title: `What did you tell ${f}?`, state: s.ans || later ? "done" : "on",
      small: s.ans === "yes" ? <>I accepted.</> : s.ans === "no" ? <>I turned it down.</> : later ? <>Still deciding. It comes back on <b>{dm(hold.until)}</b>.</>
        : <>{f} offered on {dm(offered)}{by ? ` and asked for an answer by ${dm(by)}` : ""}.</>,
      onChange: () => { set({ ans: null, whenMs: null, others: null }); setUi({ when: null, later: false }); },
      body: <ChoiceRows name={`What did you tell ${f}?`} cols={3} data="answer" value={later ? "later" : s.ans} onPick={(k) => {
        if (k === "later") { set({ ans: null, whenMs: null, others: null }); setUi({ when: null, later: true }); return; }
        setUi({ later: false }); set({ ans: k as "yes" | "no", others: null });
      }} opts={[
        { k: "yes", title: "I accepted", sub: "", icon: ROW_ICON.yes },
        { k: "no", title: "I turned it down", sub: "", icon: EXIT_ICON.close },
        { k: "later", title: "Still deciding", sub: `It comes back before ${dm(by ?? hold.until)}`, icon: ROW_ICON.later },
      ]} /> },
  ];
  if (!later) steps.push(
    { key: "when", title: "When did you answer?", state: !s.ans ? "off" : when ? "done" : "on",
      small: when ? <>You answered <b>{dayWords(when, today)}</b>.</> : null,
      onChange: () => { set({ whenMs: null }); setUi({ when: null }); },
      body: <DayChoices name="When did you answer?" today={today} min={offered} when={ui.when} picked={when} open={calOpen} setOpen={setCalOpen}
        footnote={`The day you answered. Not before the offer, on ${dm(offered)}.`} onPick={(k, d) => { setUi({ when: k }); set({ whenMs: d.getTime() }); }} /> },
  );
  if (asksOthers(s, c)) steps.push({ key: "others", title: "Let the other agents know?", state: !when ? "off" : s.others ? "done" : "on",
    small: s.others ? (s.others === "task" ? <>It goes on your to-do list for <b>today</b>.</> : <>Their queries stay open.</>) : <>{n === 1 ? "One of your queries is" : `${cap(numberWord(n))} of your queries are`} still with other agents.</>,
    body: <ChoiceRows name="Let the other agents know?" cols={2} data="others" value={s.others} onPick={(k) => set({ others: k as "task" | "no" })} opts={[
      { k: "task", title: "Put it on my to-do list", sub: `One task, with ${n === 2 ? "both" : `all ${n}`} agents listed.`, icon: ROW_ICON.list },
      { k: "no", title: "Not now", sub: "Their queries stay open.", icon: ROW_ICON.later },
    ]} /> });
  return (
    <div className="tjd" data-tj="desk" data-tj-kind="offer">
      <DeskHead {...offerHead(f)} sub={`Tell ${f} your answer yourself, then log it below.`} />
      <DeskTimeline shape={offerShape(s, c, today)} updKey={`${s.ans ?? ""}${when ? when.getTime() : ""}`} />
      <DeskSteps label="The steps" steps={steps} />
    </div>
  );
};
const numberWord = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export function offerDraft(s: OfferState) {
  if (!s.ans) return {};
  const status = s.ans === "yes" ? QueryStatus.SIGNED : QueryStatus.WITHDRAWN;
  const d = new Date(s.whenMs ?? Date.now());
  return { status, ghost: { id: "__ghost", type: status, resultingStatus: status, createdAt: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString() } };
}

/** the full-screen moment's last line, and the declined corner card's */
export function offerWords(s: OfferState, c: CJCtx, liveAfter: number): { others: string; declined: { stamp: string; on: Date | null; line: string; sub: string } } {
  const n = c.othersN;
  return {
    others: asksOthers(s, c) && s.others === "task" ? `Telling the other ${n === 1 ? "agent" : `${n} agents`} is on your to-do list for today.`
      : n > 0 ? `Your other ${n} ${n === 1 ? "query is" : "queries are"} still open.` : "",
    declined: { stamp: "Logged", on: s.whenMs != null ? dayOf(s.whenMs) : null, line: `You turned ${c.first}’s offer down.`,
      sub: `${c.first}’s query is closed. ${liveAfter} ${liveAfter === 1 ? "query is" : "queries are"} still with agents.` },
  };
}
