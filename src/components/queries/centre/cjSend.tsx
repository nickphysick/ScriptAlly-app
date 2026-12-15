/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card journeys v1, Phase 2 — MARK SENT (design-refs/card-journeys-v1 screens 01–11, 38). Agent · What went · Sent ·
 * Reply time · Log; every step is asked. Covers the three sends (lib/queryActions/sendKind `sendKindOf`): a partial, the
 * full (asked for, or an offer's "send the full"), and a resubmission after revise and resubmit.
 *
 * ⚠️ THE SAVE IS THE CARD'S OWN SEND (lib/qc152Write `planRecord` partial_sent / full_sent / resubmitted, with what went
 *    and the version) and the reply time exactly as Record a response writes it for a send: `writerExpectedDate` +
 *    `writerExpectedSetAt`, or the Unknown stamp (`writerExpectedUnknownWrite`) — the card then shows "No date yet" — and
 *    `nudgeDate`, cleared when no reminder is wanted.
 */
import { isPickedOther } from "../../../lib/stepMaterials";
import { askedTail, CHOOSE_PAGES, TICK_WHAT_YOU_SEND } from "../../../lib/requestVoice";
import { openRequestOf } from "../../../lib/requestPictures";
import { requestAskedAt } from "../../../lib/stageDates";
import React from "react";
import { QueryStatus, type Query } from "../../../types";
import { planRecord, matLabel, UNIT, type StepMaterial } from "../../../lib/qc152Write";
import { holdsPages } from "../../../lib/qc1522Write";
import { liveCount } from "../../../lib/dashBreakdown";
import { sendKindOf, type SentKind } from "../../../lib/queryActions/sendKind";
import { STAGE_RESPONSE_WINDOWS } from "../../../lib/queryAmbient";
import { writerExpectedUnknownWrite } from "../../../lib/expectedDate";
import { dayIso } from "../../../lib/queryActions/dates";
import { addDaysMs, dm, plural, sampleWords, w3dm, whenWord } from "../../../lib/queryActions/respondStages";
import type { Sample } from "../../../lib/queryActions/sample";
import { SampleControl } from "../../queryActions/controls";
import { ICON } from "./QcLogStages";
import type { CJCount, CJCtx, CJSpec } from "./QcCardJourney";

const NOUN: Record<SentKind, { short: string; whole: string; word: string; head: string }> = {
  partial: { short: "partial", whole: "your partial", word: "Partial", head: "Your partial’s gone. Great work!" },
  full: { short: "full", whole: "your full", word: "Full", head: "Your full’s gone. Great work!" },
  rr: { short: "revision", whole: "your revision", word: "Revision", head: "Your revision’s gone. Great work!" },
};
const TARGET: Record<SentKind, QueryStatus> = { partial: QueryStatus.PARTIAL_SENT, full: QueryStatus.FULL_SENT, rr: QueryStatus.RESUBMITTED };

export interface SendState {
  k: SentKind;
  /** what was asked for (the request step's own materials, or the query's request fields) */
  asked: StepMaterial[];
  askMs: number;
  /** Asked again v1 — the request answered is a request for more (the picture's) */
  more?: boolean;
  /** Part 4 — the sample's size has been chosen (a first partial naming none starts unset: "Choose pages") */
  sizeSet?: boolean;
  /** what went: the main box (a sample, or the full / revised manuscript), the synopsis box, and the rest as whole
   *  materials — what the request named that has no box of its own (a letter, say: kept under its own kind and name), and
   *  what the writer typed into "+ Something else went too" (an "other" with its words) */
  went: { main: boolean; syn: boolean; x: StepMaterial[] };
  wentOk: boolean;
  wsamp: Sample;
  synId: string | null;
  verId: string | null;
  sentMs: number | null;
  wk: number;
  wkNone: boolean;
  replyOk: boolean;
  nudge: boolean;
}

const anyMs = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const t = typeof v === "object" && v && "toMillis" in (v as object) ? (v as { toMillis: () => number }).toMillis() : new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
};
/** the request this send answers: what was asked (its step on the feed), and when. Query stage source v1 — the WHEN is the
 *  query's recomputed request date (lib/stageDates `requestAskedAt`), never the feed row's date */
function requestOf(c: CJCtx, k: SentKind): { mats: StepMaterial[]; ms: number; more: boolean; pagesSent: number } {
  void k;
  const q = c.q;
  /* Asked again v1 · Part 4 rule 1 — THE DESK READS ONLY THE REQUEST IT ANSWERS (lib/threadAsk, the request picture): its
     first day and its own materials. Never the feed's latest request row, never the query's older "materials requested"
     fields: they are how June's "10 pages" reached a request that named none. A default is never shown as something the
     agent asked for (Nick, 14 Dec): a request that names nothing is an empty list here. */
  const ms = c.ask?.ms ?? requestAskedAt(q) ?? anyMs(q.lastStatusChange) ?? anyMs(q.dateSent) ?? c.nowMs;
  const more = !!(c.ask?.req?.more ?? openRequestOf(q)?.more);
  return { mats: (c.ask?.mats ?? []).map((m) => ({ ...m })), ms, more, pagesSent: c.ask?.pagesSent ?? 0 };
}
/* ── "Tick what went" starts on what the agent asked for (Nick, 14 Dec 2026; Thread truth lock v1, I8) ──────────────────
   The starting ticks are exactly the materials on the request step the desk answers: the main box if the request names
   it, the synopsis box if it names one, and every other material it names carried WHOLE (kind, name, version) on the same
   tile the "Something else" line uses — so a requested letter is saved as a letter. A request that names nothing, or only
   free text, keeps the desk's own starting ticks (the main box, and any free text). Unticked, a requested item is not
   saved; ticked again, it keeps its kind. */
const MAIN_KIND: Record<SentKind, StepMaterial["kind"]> = { partial: "sample", full: "full", rr: "full" };
/** a typed "something else" (or an older draft's bare string): an "other" with its words */
export const otherMat = (t: string): StepMaterial => ({ kind: "other", text: t });
export const asWentMat = (x: StepMaterial | string): StepMaterial => (typeof x === "string" ? otherMat(x) : x);
/** two materials are the same tile when every field they carry matches */
export const sameMat = (a: StepMaterial | string, b: StepMaterial | string): boolean => {
  const x = asWentMat(a), y = asWentMat(b);
  return x.kind === y.kind && (x.name ?? null) === (y.name ?? null) && (x.text ?? "").trim() === (y.text ?? "").trim()
    && (x.unit ?? null) === (y.unit ?? null) && (x.n ?? null) === (y.n ?? null) && (x.versionId ?? null) === (y.versionId ?? null) && (x.pages ?? null) === (y.pages ?? null);
};
/** what the request named that has no box of its own, each whole (free text with no words is no material) */
export function askedExtras(k: SentKind, asked: readonly StepMaterial[]): StepMaterial[] {
  return asked.filter((m) => m.kind !== MAIN_KIND[k] && m.kind !== "synopsis" && !(m.kind === "other" && !(m.text ?? "").trim())).map((m) => ({ ...m }));
}
/** the starting ticks for a request's materials. Part 4 rule 3 (and Nick, 14 Dec): a request for more that names nothing
 *  ("didn't say") starts with NOTHING ticked; a first request that names nothing starts on its kind's own box (a first
 *  partial's sample with its size unset, "Choose pages"; the full) */
export function startWent(k: SentKind, asked: readonly StepMaterial[], more = false): SendState["went"] {
  const named = asked.some((m) => m.kind !== "other" || isPickedOther(m));
  if (!named) return more ? { main: false, syn: false, x: [] } : { main: true, syn: false, x: [] };
  return { main: asked.some((m) => m.kind === MAIN_KIND[k]), syn: asked.some((m) => m.kind === "synopsis"), x: askedExtras(k, asked) };
}
const extraLabel = (m: StepMaterial): string => (m.kind === "other" ? (m.text ?? "").trim() : matLabel(m));

/** what went, as materials on the send's step */
export function wentMats(s: SendState, synName: string | null): StepMaterial[] {
  const m: StepMaterial[] = [];
  /* v1.2 (ruling 16 Dec) — a sample further in keeps where it starts (the query's v54 shape), so what went reads back */
  const wfrom = s.wsamp.sect && s.wsamp.from > 1 ? { from: s.wsamp.from, fromUnit: s.wsamp.fu ?? (s.wsamp.unit === "words" ? "word" as const : s.wsamp.unit === "pages" ? "page" as const : "chapter" as const) } : {};
  if (s.went.main) m.push(s.k === "partial" ? { kind: "sample", unit: s.wsamp.unit === "words" ? "words" : s.wsamp.unit === "pages" ? "pages" : "chapters", n: s.wsamp.amt, ...wfrom, versionId: s.verId } : { kind: "full", versionId: s.verId });
  /* the synopsis as asked: its name, unless the writer picked one of theirs */
  const askedSyn = s.asked.find((y) => y.kind === "synopsis");
  if (s.went.syn) m.push({ kind: "synopsis", name: synName ?? askedSyn?.name ?? undefined, ...(askedSyn?.pages != null ? { pages: askedSyn.pages } : {}) });
  for (const raw of s.went.x) { const x = asWentMat(raw); m.push(x.kind === "other" ? { kind: "other", text: (x.text ?? "").slice(0, 80) } : { ...x }); }
  return m;
}
export function wentWords(s: SendState, synName: string | null): string[] {
  const l: string[] = [];
  if (s.went.main) l.push(s.k === "partial" ? sampleWords(s.wsamp) : s.k === "rr" ? "Revised manuscript" : "Full manuscript");
  if (s.went.syn) l.push(synName || "Synopsis");
  for (const x of s.went.x) l.push(extraLabel(asWentMat(x)));
  return l;
}
const expectOf = (s: SendState): number | null => (s.wkNone || s.sentMs == null ? null : addDaysMs(s.sentMs, s.wk * 7));
const nudgeOf = (s: SendState): number | null => { const e = expectOf(s); return s.nudge && e != null ? e : null; };
const synNameOf = (s: SendState, c: CJCtx) => c.synopses.find((x) => x.id === s.synId)?.name ?? null;
const verNameOf = (s: SendState, c: CJCtx) => c.versions.find((x) => x.id === s.verId)?.name ?? null;

/** the counts on the review: existing functions only (lib/qc1522Write `holdsPages`, lib/dashBreakdown `liveCount`) */
function sendCounts(c: CJCtx, after: Query): CJCount[] {
  const was = c.book_queries;
  const now = was.map((x) => (x.id === after.id ? after : x));
  const pages = (l: readonly Query[]) => l.filter((x) => holdsPages(x.status)).length;
  return [
    { k: "pages", n: pages(now), d: pages(now) - pages(was), label: "with your pages" },
    { k: "active", n: liveCount(now), d: liveCount(now) - liveCount(was), label: "active queries" },
  ];
}

export const SEND_SPEC: CJSpec<SendState> = {
  kind: "send",
  init: (c) => {
    const k = sendKindOf(c.q);
    const r = requestOf(c, k);
    const samp = r.mats.find((m) => m.kind === "sample");
    /* Part 4 rule 2 — "the next 50 pages": a request for more in pages starts after the pages already sent */
    /* v1.2 — a request saved by "How much more" says where it starts (`from`): a range starts there, "up to" from the
       opening; an older request for more in pages (no `from`) still starts after the pages already sent */
    const next = typeof samp?.from === "number" && samp.from >= 1 ? samp.from
      : r.more && samp?.unit === "pages" && samp.n && r.pagesSent > 0 ? r.pagesSent + 1 : 1;
    const askedMain = r.mats.find((m) => m.kind === MAIN_KIND[k]);
    const askedSyn = r.mats.find((m) => m.kind === "synopsis");
    /* the sample as asked: with no stored size, the unit's own default — the size "What {First} asked for" names (matLabel) */
    const unit = samp?.unit === "words" ? "words" : samp?.unit === "pages" ? "pages" : "chapters";
    const wunit = samp ? unit : "pages";
    const wsamp: Sample = { unit: wunit, amt: samp?.n ?? UNIT[wunit].def, from: next, sect: next > 1, fu: next > 1 ? (samp?.fromUnit ?? (wunit === "words" ? "word" : wunit === "pages" ? "page" : "chapter")) : null };
    /* the version the request names, where it names one; else the current one */
    const verId = askedMain?.versionId ?? c.versions.find((v) => v.current)?.id ?? c.versions[0]?.id ?? null;
    /* the synopsis the request names, where it is one of the writer's; a named one that is not starts on none (saved by
       its asked name); an unnamed one starts on the first */
    const synId = askedSyn?.name ? (c.synopses.find((x) => x.name === askedSyn.name)?.id ?? null) : (c.synopses[0]?.id ?? null);
    return {
      k, asked: r.mats, askMs: r.ms, more: r.more,
      /* a first partial that names no size: the sample is ticked, its size unset until the writer chooses it */
      sizeSet: !(k === "partial" && !samp?.n),
      went: startWent(k, r.mats, r.more), wentOk: false, wsamp,
      synId, verId,
      sentMs: null, wk: c.weeks && c.weeks >= 1 && c.weeks <= 26 ? c.weeks : (k === "partial" ? STAGE_RESPONSE_WINDOWS.partial : STAGE_RESPONSE_WINDOWS.full),
      wkNone: false, replyOk: false, nudge: true,
    };
  },
  stages: () => ["agent", "went", "sent", "reply", "log"],
  done: (s, k) => (k === "went" ? s.wentOk : k === "sent" ? s.sentMs != null : k === "reply" ? s.replyOk : false),
  value: (s, k, c) => {
    if (k === "went") return plural(wentWords(s, synNameOf(s, c)).length, "piece");
    if (k === "sent") return s.sentMs != null ? whenWord(s.sentMs, c.nowMs) : "";
    if (k === "reply") return s.wkNone ? "Unknown" : plural(s.wk, "week");
    return "";
  },
  head: (s) => [NOUN[s.k].head, "Let’s log the details."],
  tone: (s, c) => (s.wentOk ? TARGET[s.k] : c.q.status),
  body: (k, api) => {
    const { s, c, parts, set, answer } = api;
    const first = c.first;
    if (k === "went") {
      const ver = c.versions.length ? <>
        <div className="laq-gh laq-verh"><b>Which version is it from?</b></div>
        {parts.opts("ver", c.versions, s.verId, (id) => set({ verId: id }))}
      </> : null;
      const verName = verNameOf(s, c);
      const w = s.went;
      const mainTitle = s.k === "partial" ? "A sample" : s.k === "rr" ? "The revised manuscript" : "The full manuscript";
      const sized = s.sizeSet !== false;
      const mainSub = w.main ? (s.k === "partial" ? (sized ? `${sampleWords(s.wsamp)}${verName ? ` · ${verName}` : ""}` : CHOOSE_PAGES) : verName) : (s.k === "partial" ? "Pages, chapters or words" : null);
      const sample = <div className="laq-qsamp" data-cj="sample-control"><SampleControl name="cj" sample={s.wsamp} book={c.book} onChange={(x) => set({ wsamp: x, sizeSet: true })} /></div>;
      const asked = s.asked.map((m) => matLabel(m));
      return (
        <>
          <h2 className="laq-qh" data-cj="q">What did you send {first}?</h2>
          <div className="laq-asks" data-cj="asked-card">
            <div className="laq-ah"><b>What {first} asked for</b><span>From this reply</span></div>
            {/* Part 4 rule 3 — "didn't say": nothing named, so nothing to send "exactly"; the writer ticks what went */}
            {asked.length ? <>
              <ul>{asked.map((t, i) => <li key={`${t}${i}`}><span className="laq-mk" aria-hidden="true" /><b>{t}</b></li>)}</ul>
              <p className="laq-af"><button type="button" className="laq-btn is-xs" data-cj="went-ask"
                onClick={() => answer({ went: startWent(s.k, s.asked, s.more), wentOk: true })}>I sent exactly that {ICON.arrow}</button></p>
            </> : <p className="laq-af" data-cj="tick-what">{s.more ? TICK_WHAT_YOU_SEND : `${first}${askedTail(null, s.k)}.`}</p>}
          </div>
          <div className="laq-gen" data-cj="went">
            {parts.tile("main", w.main, mainTitle, mainSub, s.k === "partial" ? <>{sample}{ver}</> : ver, () => set({ went: { ...w, main: !w.main } }))}
            {parts.tile("syn", w.syn, "Synopsis", w.syn ? synNameOf(s, c) : null, c.synopses.length ? parts.opts("syn", c.synopses, s.synId, (id) => set({ synId: id })) : null, () => set({ went: { ...w, syn: !w.syn } }))}
            {askedExtras(s.k, s.asked).map((x, i) => { const on = w.x.some((y) => sameMat(y, x)); return parts.tile(`x:${i}:${extraLabel(x)}`, on, extraLabel(x), null, null, () => set({ went: { ...w, x: on ? w.x.filter((y) => !sameMat(y, x)) : [...w.x, x] } })); })}
          </div>
        </>
      );
    }
    if (k === "sent") return (
      <>
        <h2 className="laq-qh" data-cj="q">When did it go to {first}?</h2>
        <p className="laq-qs" data-cj="sub">{first} asked on {dm(s.askMs)}.</p>
        {parts.dates({ data: "sent-at", cur: s.sentMs, minMs: s.askMs, onPick: (ms) => answer({ sentMs: ms }) })}
      </>
    );
    if (k === "reply") {
      const e = expectOf(s);
      return (
        <>
          <h2 className="laq-qh" data-cj="q">When might {first} reply?</h2>
          {parts.slider({ k: "wk", label: "Reply time", value: s.wk, none: s.wkNone, noneLabel: "Unknown",
            onChange: (n) => set({ wk: n, wkNone: false }), onNone: () => set({ wkNone: !s.wkNone }),
            note: e == null ? "No reply date, so there’s nothing to remind you about." : <>Reply expected by <b>{w3dm(e)}</b>.</> })}
          {e != null ? <div className="rar-sl">{parts.check({ data: "nudge", on: s.nudge, label: <>Remind me to nudge on {w3dm(e)}</>, onClick: () => set({ nudge: !s.nudge }) })}</div> : null}
        </>
      );
    }
    return null;
  },
  carry: (k, api) => {
    const { s, c, answer } = api;
    /* at least one tick (Part 4 rule 3), and a ticked sample has a size (a first partial naming none starts unset) */
    if (k === "went") return { ok: wentWords(s, synNameOf(s, c)).length > 0 && !(s.k === "partial" && s.went.main && s.sizeSet === false), run: () => answer({ wentOk: true }) };
    if (k === "reply") return { ok: true, run: () => answer({ replyOk: true }) };
    return null;
  },
  check: {
    title: () => "Ready to mark it sent?",
    button: "Mark sent",
    extras: (api) => {
      const { s, c, parts } = api;
      const verName = s.went.main ? verNameOf(s, c) : null;
      const nd = nudgeOf(s);
      return (
        <>
          <div className="rvw-h" data-cj="tiles-h"><b>What went</b><span>sent {s.sentMs != null ? whenWord(s.sentMs, c.nowMs).toLowerCase() : ""}{verName ? `, from ${verName}` : ""}</span></div>
          {parts.tiles(wentWords(s, synNameOf(s, c)))}
          {nd != null ? parts.todo(`Nudge ${c.first} if there’s no reply`, w3dm(nd), "nudge") : null}
        </>
      );
    },
  },
  finish: (s, c) => {
    const n = NOUN[s.k], e = expectOf(s), nd = nudgeOf(s);
    const line: [string, string | null, string] = nd != null ? ["We’ll remind you to nudge on ", w3dm(nd), "."]
      : e != null ? ["A reply is expected by ", w3dm(e), "."] : ["There’s no reply date yet.", null, ""];
    return { head: [`Logged. ${n.word} sent!`, `Over to ${c.first}.`], slot: `celebration · ${n.short} sent`, big: `Your ${n.short} is with ${c.first}.`, line, stamp: "Logged", stampMs: s.sentMs ?? c.nowMs };
  },
  write: {
    plans: (pc, s, c) => {
      const kind = s.k === "partial" ? "partial_sent" : s.k === "full" ? "full_sent" : "resubmitted";
      const plan = planRecord(pc, kind, s.sentMs ?? pc.nowMs, wentMats(s, synNameOf(s, c)));
      const e = expectOf(s), nd = nudgeOf(s);
      if (e != null) { plan.query.writerExpectedDate = dayIso(new Date(e)); plan.query.writerExpectedSetAt = new Date(pc.nowMs).toISOString(); }
      else Object.assign(plan.query, writerExpectedUnknownWrite(new Date(pc.nowMs)));
      plan.query.nudgeDate = nd != null ? dayIso(new Date(nd)) : undefined;
      return [plan];
    },
    counts: (c, after) => sendCounts(c, after),
  },
};
