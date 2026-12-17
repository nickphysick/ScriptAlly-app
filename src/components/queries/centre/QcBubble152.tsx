/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query Centre v152.1 §2.2 (design-refs/query-centre-v152-1/thread-edge-cases.html, thread-colours-3.html) — ONE BUBBLE,
 * drawn the same in the thread, the record form's draft (§2.9) and Fix a mistake, so the three cannot disagree.
 *
 * ⚠️ THE COLOUR RULE: your bubbles are paper (#f6f3ee) and always paper; the agent's are tinted by what the reply was
 *    (lib/qcThread152 tintOf), with a 1px inset edge. The glyph is ink on nothing — a StatusDot at 18px in a 26px box,
 *    no disc behind it; a pass and your closes are grey. No navy anywhere inside.
 * ⚠️ QUERY CARD THREAD v1 (design-refs/query-card-thread-v1, the desktop slide-in card only, `q169`): no airmail edge and
 *    no postmark on any step; no disc behind a glyph on either side — the glyph sits after the date in the corner.
 * ⚠️ THE NUDGE'S "!" IS DRAWN HERE AND IN THE RECORD FORM ONLY, never on a row, pill, tag or Birds-eye bar (§2.4): it is not
 *    a status, so StatusDot stays the only status glyph.
 */
import { MaterialIcon } from "../../shared/MaterialIcon";
import type { ThreadChip } from "../../../lib/qcThread152";
import React from "react";
import { StatusDot } from "../../StatusDot";
import { QueryStatus } from "../../../types";
/* Controls: entry v1 — the note between steps (every `reply` step, on every card that draws a thread) */
import "./qcv168oc.css";
import { ReplyMark } from "./ReplyMark";
import type { Role169 } from "../../../lib/qcard169";
import { lifeColours } from "../../../lib/stageColours";

/** §2.4 the nudge's glyph: a ring with "!" (nudge-icons.html, option A) */
export const NUDGE_MARK = (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="#1c130f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-qc152="nudge-mark">
    <circle cx="10" cy="10" r="7" /><path d="M10 6.2v4.6" /><circle cx="10" cy="13.6" r="1" fill="#1c130f" stroke="none" />
  </svg>
);
const HOLD = <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="#1c130f" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M7 10h6" strokeLinecap="round" /></svg>;

/** the glyph for a step: a StatusDot for a status, the "!" for a nudge, the offer's for telling others about one */
export function StepGlyph({ status, kind, size = 18 }: { status: QueryStatus | null; kind: "nudge" | "reply" | "told" | null; size?: number }) {
  if (kind === "nudge") return NUDGE_MARK;
  /* follow-up 4 — the ref's speech bubble, its own mark (never a StatusDot: the entry has no status) */
  if (kind === "reply") return <ReplyMark />;
  if (kind === "told") return <StatusDot status={QueryStatus.OFFER} overrideSize={18} decorative />;
  return status ? <StatusDot status={status} overrideSize={size} decorative /> : HOLD;
}

/* §2.2 the full manuscript's own small mark (stacked pages) — it keeps it (Material icons v1) */
const ICO_P = <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M5 2.5h7v10H5z" /><path d="M3.5 4.5v10h7" /></svg>;
/** Material icons v1 — a chip's icon is its STORED item's (`ThreadChip.icon`), never read off the label; free text has none */
export const chipIcon = (icon: ThreadChip["icon"], size = 14): React.ReactNode =>
  icon == null ? null : icon === "full" ? ICO_P : <MaterialIcon kind={icon} size={size} />;

/* v53 (D9): how a writer's step went, after the stamp — the envelope for email, the agent card's form for an online form
   or QueryManager (AgentCardParts255 IC255.form), and a small parcel for post (the app had no post mark) */
export const VIA_ICON: Record<"email" | "form" | "post", React.ReactNode> = {
  email: <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="2" y="3.5" width="12" height="9" rx="1.5" /><path d="m2.5 4.5 5.5 4 5.5-4" /></svg>,
  form: <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></svg>,
  post: <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 5.5 8 2.5l5.5 3v6L8 14.5l-5.5-3z" /><path d="M2.5 5.5 8 8.5l5.5-3M8 8.5v6" /></svg>,
};

/** Query card thread v1 — the confirmation's tick: navy, on nothing (no green anywhere) */
const TICK_OK = <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="#2a3a52" aria-hidden="true"><circle cx="8" cy="8" r="6.4" strokeWidth="1.3" /><path d="M5 8.3l2.1 2.1L11 6.2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
/** Thread lifecycle v2 (L5) — the settled send's "As asked": a 13px tick in the line's own muted colour */
const TICK_AS = <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="6.4" strokeWidth="1.3" /><path d="M5 8.3l2.1 2.1L11 6.2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** Query card v169 — the offer card's picture: ONE swappable asset (the illustrator's art replaces the file; bump the ?v=) */
export const OFFER_HAWK = "/images/offer-hawk.png?v=1";

export interface BubbleProps {
  side: "me" | "them";
  status: QueryStatus | null;
  kind: "nudge" | "reply" | "told" | null;
  title: string;
  date: string;
  dated: boolean;
  tint: { fill: string; edge: string } | null;
  grey: boolean;
  initials: string;
  /** the chip row: rendered by the caller (the thread's chips are buttons with tips; a draft's are plain) */
  chips?: React.ReactNode;
  via?: string | null;
  /** v152.2 §5 a line under the bubble ("Form rejection · open to more work") */
  sub?: string | null;
  quote?: string | null;
  follows?: string | null;
  nth?: string | null;
  /** §2.9 the record and edit forms' preview: a dashed edge and "· draft" after the title */
  draft?: boolean;
  /** v53 (D9): the corner stamp ("2 Apr"); none when the step is undated */
  stamp?: string | null;
  /** v53 (D9): how the writer's step went, shown as a small icon after the stamp */
  viaIcon?: "email" | "form" | "post" | null;
  /** v53 (D8): a mark beside the bubble (the To-do's "Checking"), or a stamp over its corner ("Logged") */
  mark?: React.ReactNode;
  /** the outer element's extra props (data-*, class, style) */
  outer?: Record<string, unknown>;
  /** after the bubble's contents (the thread's ✎ Edit) */
  after?: React.ReactNode;
  className?: string;
  /** Query card v164 — the agent's words under the title, before what went (the slide-in card passes it) */
  wordsFirst?: boolean;
  /** Controls: entry v1 — the small note between steps: its date line ("Send by Fri 4 Dec"), right under the title and
   *  before their words (design-refs/controls-entry-v1 `.oc-sub`) */
  noteSub?: string | null;
  /** Query card v169 (the slide-in card on a desktop only), and thread v1 — the step's role (lib/qcard169 roles169). In
   *  focus or past: the agent's seal beside the bubble with the inbound marker, the glyph at 13px after the date in the
   *  corner, no disc. Offer and pass: v169's seal in the bubble. Absent: the bubble's DOM is exactly what it was. */
  q169?: { role: Role169; vars: Record<string, string>; quote?: { went: string | null; date: string | null } | null;
    /** Thread lifecycle v2 (L1) — the one live step: the step roles169 puts in focus, or the offer or pass when it is the
     *  newest step. Every other step with a role is settled. */
    live?: boolean } | null;
  /** Query card thread v1 — the full date the corner's date gives on hover ("Thursday 25 June 2026") */
  fullDate?: string | null;
  /** Query card thread v1 (B7) — a send that matches the request it answers (lib/sendMatch): "Matches what they asked
   *  for" under its chips. Never anything when it does not match. */
  confirm?: boolean;
  /** Thread edit v1 (BAKED 7) — THE SAME BUBBLE, MADE EDITABLE (QcStepEditTe1): its date is a button (`stamp`), the
   *  editing body sits under its rows (`body`), and the panels and actions sit under the bubble (`under`). Absent: the
   *  bubble's DOM is exactly what it was. */
  edit?: { stamp: React.ReactNode; body: React.ReactNode; under: React.ReactNode } | null;
}

export const Bubble: React.FC<BubbleProps> = (b0) => {
  /* Controls: entry v1 — THE AGENT'S REPLY THAT MOVES NOTHING IS A SMALL NOTE BETWEEN STEPS, never a full bubble (every
     kind, the holding-reply pack's rows too): `oc oc-note` (qcv168oc.css, the ref's rules) and its date line under the
     title as `.oc-sub`, before their words. Every renderer of a thread step gets it here. */
  const note = b0.kind === "reply";
  const b: BubbleProps = note ? { ...b0, noteSub: b0.noteSub ?? b0.sub ?? null, sub: null, className: ["oc oc-note", b0.className].filter(Boolean).join(" ") } : b0;
  const q = b.q169 ?? null;
  /* Query card thread v1 — a step with a role is the thread bubble (`k169-t`); a holding reply keeps its note. Thread
     lifecycle v2 (L2–L7): the offer and the pass are thread bubbles too (v169's seal-in-the-bubble designs are gone), and
     every one is live (`k169-live`, the one latest step) or settled (`k169-set`) */
  const t1 = !!q?.role;
  const live = t1 && !!q?.live;
  const look = t1 ? lifeColours(b.status, b.side, b.kind).look : null;
  const style = b.tint || q ? ({ ...(b.tint ? { ["--bt" as string]: b.tint.fill, ["--be" as string]: b.tint.edge } : {}), ...(q?.vars ?? {}) } as React.CSSProperties) : undefined;
  const icon = b.side === "me" && b.viaIcon ? <i className="qc152-via" data-qc152="via-icon" data-via={b.viaIcon}>{VIA_ICON[b.viaIcon]}</i> : null;
  /* the stamp sits in the bubble's bottom-right corner; a hidden copy at the end of the last line keeps its room, so the
     two share the line when there is space and the stamp drops below it when there is not. Thread v1: how it went, the
     date, then the step's glyph at 13px on nothing (no disc), in that order; hovering the date gives the full date. */
  /* Thread v1.1 (C1, supersedes v1's B3/B4): in a thread bubble the glyph (18px, bare) sits at the right OVER the date
     (how it went, then the date), one column centred on the bubble's height; the title and chips wrap beside it, so
     these bubbles keep no room on their last line (`.qc152-tsp` is gone from them) */
  const mg = <span className={`k169-mg${b.grey ? " grey" : ""}`} data-qc152="glyph">{StepGlyph({ status: b.status, kind: b.kind, size: 18 })}</span>;
  const ed = b.edit ?? null;
  const ts = ed ? (t1 ? <>{mg}<span className="k169-md">{ed.stamp}</span></> : ed.stamp)
    : t1 ? <>{mg}<span className="k169-md">{icon}{b.stamp ? <span className="k169-dt" title={b.fullDate ?? undefined}>{b.stamp}</span> : null}</span></> : b.stamp ? <>{b.stamp}{icon}</> : null;
  const room = ts && !t1 && !ed ? <span className="qc152-tsp" aria-hidden="true">{ts}</span> : null;
  /* the via WORDS stay only where they are not a method (a close's reason, an offer deadline) */
  const viaText = b.via && !(b.side === "me" && b.viaIcon) ? b.via : null;
  /* v164 (`wordsFirst`, the slide-in card only) — their words sit under the title, before what went; the stamp's room goes
     on whichever line is last */
  const ok = t1 && !!b.confirm;
  /* L6 — the offer's headline and picture are the live offer's only; settled, it is one line like any other step */
  const offerLive = live && q?.role === "offer";
  const tail = ok ? "ok" : b.sub ? "sub" : b.noteSub && !b.quote && !b.chips && !viaText ? "note" : b.wordsFirst ? (b.chips || viaText ? "r2" : b.quote ? "quote" : "r1") : b.quote ? "quote" : b.chips || viaText ? "r2" : "r1";
  const quote = b.quote ? <div className="qc152-qt" data-qc152="quote">“{b.quote}”{tail === "quote" ? room : null}</div> : null;
  const roleCls = t1 ? ` k169-t ${q!.role === "now" || q!.role === "nudge" ? "k169-now" : q!.role === "past" ? "k169-was" : ""} ${live ? "k169-live" : "k169-set"} k169-lk-${look} k169-${q!.role}` : "";
  return (
    <div {...(b.outer as React.HTMLAttributes<HTMLDivElement>)} className={`qc152-m ${b.side}${b.draft ? " drf" : ""}${b.className ? ` ${b.className}` : ""}${roleCls.replace(/ +/g, " ")}`} data-k169-role={q?.role ?? undefined} data-k169-life={t1 ? (live ? "live" : "settled") : undefined}>
      {/* thread v1: the agent's seal beside the bubble, the inbound marker on it */}
      {b.side === "them" ? <span className="qc152-av" data-k169={t1 ? "seal" : undefined} aria-hidden="true">{b.initials}{t1 ? <i className="k169-ab in" data-k169="marker" data-dir="in" aria-hidden="true" /> : null}</span> : null}
      {ed ? <div className="te1-col" data-te1="col">{box(ed)}{ed.under}</div> : box(null)}
    </div>
  );
  function box(ed: BubbleProps["edit"]) {
    return (
      <div className={`qc152-bx${b.tint ? " tinted" : ""}`} data-qc152="bubble" style={style}>
        {/* v169.1 — the writer's newest nudge quotes the query it follows; no nudge on this card draws "Following up" */}
        {q?.role === "nudge" && q.quote ? (
          <span className="k169-nq" data-k169="quote">
            <span className="k169-nqi" aria-hidden="true"><StatusDot status={QueryStatus.QUERIED} overrideSize={13} tone="inherit" decorative /></span>
            <span className="k169-nqt"><b>Your query</b>{q.quote.went ? ` · ${q.quote.went}` : ""}</span>
            {q.quote.date ? <span className="k169-nqd" data-k169="quote-date">{q.quote.date}</span> : null}
          </span>
        ) : null}
        {b.follows && !q ? (
          <div className="qc152-fq" data-qc152="follows"><i /><b>Following up</b><span>{b.follows}</span></div>
        ) : null}
        <div className="qc152-bw">
          {t1 ? null : <span className={`qc152-g0${b.grey ? " grey" : ""}`} data-qc152="glyph">{StepGlyph({ status: b.status, kind: b.kind })}</span>}
          <div className="qc152-qx">
            <div className="qc152-r1">
              {offerLive ? <b data-qc152="msg-title">Congratulations!<span className="k169-ot2">{b.title}</span></b> : <b data-qc152="msg-title">{b.title}</b>}
              {b.nth ? <span className="qc152-nth" data-qc152="nth">{b.nth}</span> : null}
              {b.draft ? <span className="qc152-drt" data-qc152="draft-mark">· draft</span> : null}
              {tail === "r1" ? room : null}
            </div>
            {b.noteSub ? <div className="oc-sub" data-qc152="note-sub">{b.noteSub}{tail === "note" ? room : null}</div> : null}
            {b.wordsFirst ? quote : null}
            {b.chips || viaText ? <div className="qc152-r2">{b.chips}{viaText ? <em data-qc152="via">{viaText}</em> : null}{tail === "r2" ? room : null}</div> : null}
            {b.wordsFirst ? null : quote}
            {b.sub ? <div className="qc1522-sb" data-qc1522="sub">{b.sub}{tail === "sub" ? room : null}</div> : null}
            {ok && live ? <div className="qc152-r2 k169-okr"><span className="k169-ok" data-k169="matches">{TICK_OK}Matches what they asked for</span>{room}</div> : null}
            {ok && !live ? <div className="k169-as" data-k169="as-asked">{TICK_AS}As asked</div> : null}
            {ed ? ed.body : null}
          </div>
        </div>
        {/* L6 — the live offer's picture sits to the left of the tile */}
        {offerLive ? <img className="k169-hawk" data-k169="hawk" src={OFFER_HAWK} width={100} height={100} alt="" aria-hidden="true" draggable={false} /> : null}
        {ts ? <span className={`qc152-ts${t1 ? " k169-meta" : ""}`} data-qc152="msg-date" data-k169={live && look !== "pass" ? "tile" : undefined}>{ts}</span> : null}
        {b.mark}
        {ed ? null : b.after}
      </div>
    );
  }
};
