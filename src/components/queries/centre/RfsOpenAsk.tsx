/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reply first screen v1 (design-refs/reply-first-screen-v1) — THE OPEN REQUEST, AS THE CARD HAS IT, for the first screen
 * of Record a response on the desktop, when the journey is opened for a known query with an open, unsent request.
 *
 * ⚠️ NOTHING IS DRAWN OR WORDED TWICE. The bubble is the thread's own settled request bubble (QcBubble152 `Bubble`) over
 *    the card's own view (qcCardView `buildCardView`, the card's step log through `useQueryLog`) and thread (lib/qcThread152
 *    `buildThread`): its seal, title, chips (a sample with its amount), glyph and date. The link's words are the card
 *    footer's own button (lib/qcFoot1522 `footer1522`), and the task the full replaces is the To-do's own title
 *    (lib/requestVoice `sendTaskTitle`). Read-only: no pencil, and its chips are not buttons.
 */
import React, { useMemo } from "react";
import { QueryStatus, type Agent, type Manuscript, type Query, type SubmissionPackage } from "../../../types";
import { StatusDot } from "../../StatusDot";
import type { QcRow } from "../../../lib/qcSummary";
import { buildCardView } from "./qcCardView";
import { buildThread, type ThreadItem } from "../../../lib/qcThread152";
import { lifeVars, roles169 } from "../../../lib/qcard169";
import { footer1522 } from "../../../lib/qcFoot1522";
import { openRequestOf } from "../../../lib/requestPictures";
import { sendTaskTitle } from "../../../lib/requestVoice";
import { useQueryLog } from "../../todo/ws/WsPreview";
import { Bubble, chipIcon } from "./QcBubble152";

/** what the first screen shows of the open request */
export interface OpenAsk {
  /** the card's settled request bubble, read-only */
  node: React.ReactNode;
  /** its chips' words, as the card writes them ("30 pages", "Synopsis") */
  mats: string[];
  /** the day it was asked (the stored request date) */
  askedMs: number;
  /** the To-do task a full request replaces ("Send Rhea your partial") */
  taskTitle: string;
  /** the card's send button ("Mark partial sent") */
  sendLabel: string;
}

type Msg = Extract<ThreadItem, { t: "msg" }>;

export function useOpenAsk(o: {
  on: boolean; uid: string | null; q: Query | null; row: QcRow | null; agent: Agent | null; ms: Manuscript | null; packages: readonly SubmissionPackage[];
  queries: readonly Query[]; manuscripts: readonly Manuscript[]; nowMs: number; quietWeeks: number; free: boolean;
}): OpenAsk | null {
  const log = useQueryLog(o.on ? o.uid : null, o.on ? o.q?.id ?? null : null);
  return useMemo(() => {
    if (!o.on || !o.q || !o.row || !log.length) return null;
    /* open and unsent, with the day it was asked (a revise and resubmit stores none) */
    const req = openRequestOf(o.q as never);
    if (!req || req.more || req.askedMs == null || req.kind === "rr") return null;
    const view = buildCardView({ row: o.row, q: o.q, ag: o.agent, ms: o.ms, events: log, packages: o.packages, queries: o.queries, manuscripts: o.manuscripts, nowMs: o.nowMs, quietWeeks: o.quietWeeks, desk: true, free: o.free });
    const d = view.v152;
    if (!d) return null;
    const first = view.first || "the agent";
    const thread = buildThread(d.steps, { first, nowMs: o.nowMs, state: d.state, replyMs: d.replyMs, agentWeeks: d.agentWeeks, stampFrom: 14 });
    const m = [...thread].reverse().find((x): x is Msg => x.t === "msg" && x.side === "them" && !x.kind && x.status === req.status) ?? null;
    if (!m) return null;
    const label = footer1522({ ...d.foot, state: d.state, status: o.q.status, first, nowMs: o.nowMs }).button;
    if (!label || label.act !== "sent") return null;
    const role = roles169(thread).get(m.key) ?? null;
    const node = (
      <div className="qc152 k169 rfs1-ask" data-qc164="" data-rfs1="ask">
        <div className="qc152-th">
          <Bubble wordsFirst side="them" status={m.status} kind={null} title={m.title} date={m.date} dated={m.dated} stamp={m.stamp} fullDate={null}
            q169={{ role, live: false, quote: null, vars: lifeVars(m.status, "them", null) }}
            tint={m.tint} grey={m.grey} initials={o.row.initials} via={m.via} quote={null} follows={null} nth={null} sub={null}
            chips={m.chips.length ? <span className="qc152-chs k169-chs" data-qc152="chips">{m.chips.map((c, i) => (
              <span key={i} className="qc152-ch k169-ch" data-qc152="chip">{c.icon === "full" ? <StatusDot status={QueryStatus.FULL_SENT} overrideSize={13} decorative /> : chipIcon(c.icon, 13)}{c.label}</span>
            ))}</span> : null}
            outer={{ "data-qc152": "msg", "data-side": "them", "data-status": m.status ?? undefined }} />
        </div>
      </div>
    );
    return { node, mats: m.chips.map((c) => c.label), askedMs: req.askedMs, taskTitle: sendTaskTitle(req, req.kind, first), sendLabel: label.label };
  }, [o.on, o.q, o.row, o.agent, o.ms, o.packages, o.queries, o.manuscripts, o.nowMs, o.quietWeeks, o.free, log]);
}
