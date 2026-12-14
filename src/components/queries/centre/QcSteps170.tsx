/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Responses v16 Phase A — WHERE IT STANDS, AS THE FOUR STEPS: each step's mark over its name and the day it was first
 * reached, the current step filled in its status band with the in/out badge (or the sleeping z z z). One part, three
 * sizes:
 *
 *   row      the Queries list (QcRow170): its DOM and classes are the row's own, byte for byte (qcRow170Dom.test.tsx);
 *            its CSS is qcv169.css
 *   card     the query card (QcCard173)
 *   compact  the Rejection collection (RspCollection): 28px nodes
 *
 * `closed` is Got-as-far-as: the furthest step is the current one, named as the step, badged with A_END.
 * ⚠️ The hover replay reads `--k` (a step's turn) from here and `--qr-d` from the row or card: `replayStep170`.
 * ⚠️ The sizes other than `row` carry `data-size`, and qcv173.css draws nothing without it.
 */
import { STAGE_ASKED } from "../../../lib/stageWords";
import React from "react";
import { QueryStatus } from "../../../types";
import type { QcRow } from "../../../lib/qcSummary";
import { shortDate } from "../../../lib/qc151";
import { slipTrack } from "../../../lib/qc153";
import { isQuietCard } from "../../../lib/qc154";
import { STAGE_COLOURS, stageOf, statusBand, statusEdge, statusRing } from "../../../lib/stageColours";
import { StatusDot } from "../../StatusDot";
import { A_IN, A_OUT, A_END } from "./QcSlip153";

const ZZZ = <span className="qr170-zz"><i>z</i><i>z</i><i>z</i></span>;
const NAME: Record<string, string> = { "Queried": "Queried", "Partial Requested": STAGE_ASKED[QueryStatus.PARTIAL_REQUESTED], "Partial Sent": "Partial sent", "Full Requested": STAGE_ASKED[QueryStatus.FULL_REQUESTED], "Full Sent": "Full sent", "Revise & Resubmit": "R&R", "Resubmitted": "Resubmitted", "Offer": "Offer" };
const LEVEL: Record<string, number> = { "Queried": 0, "Partial Requested": 1, "Partial Sent": 1, "Full Requested": 2, "Full Sent": 2, "Revise & Resubmit": 2, "Resubmitted": 2, "Offer": 3, "Signed": 3 };
const STEP_ST = [QueryStatus.QUERIED, QueryStatus.PARTIAL_SENT, QueryStatus.FULL_SENT, QueryStatus.OFFER];
const STEP_NAME = ["Queried", "Partial", "Full", "Offer"];
/** the four steps, each with the day it was first reached (the Queried step's is the day it was sent) */
function steps(r: QcRow, nowMs: number) {
  const t = slipTrack(r);
  const first: (number | null)[] = [r.sentMs, null, null, null];
  const last: (string | null)[] = [null, null, null, null];
  r.history.spans.forEach((x) => { const l = LEVEL[x.status as string]; if (l == null || !Number.isFinite(x.startMs)) return; if (first[l] == null || (x.startMs as number) < (first[l] as number)) first[l] = x.startMs as number; last[l] = x.status as string; });
  return t.nodes.map((n, i) => ({ n, name: STEP_NAME[i], date: n === "fut" || n === "skip" ? null : first[i] != null ? shortDate(first[i] as number, nowMs) : null,
    status: (n === "cur" && !t.ended ? r.status : last[i] ?? STEP_ST[i]) as QueryStatus }));
}

/** the replay's step (`--qr-d`): the steps reached, in at most 0.6s however many there are */
export const replayStep170 = (r: QcRow): string => {
  const turns = slipTrack(r).nodes.filter((n) => n === "reached" || n === "cur").length;
  return `${(0.6 / Math.max(1, turns - 1)).toFixed(3)}s`;
};

export const QcSteps170: React.FC<{ row: QcRow; nowMs: number; closed?: boolean; size?: "row" | "card" | "compact" }> = ({ row: r, nowMs, closed = false, size = "row" }) => {
  const stage = stageOf(r.status);
  const t = slipTrack(r);
  const word = NAME[r.status] ?? r.status;
  const quiet = !closed && isQuietCard(r, nowMs);
  const dir = closed ? "end" : t.dir;
  const all = steps(r, nowMs);
  let turn = 0;
  const inRow = size === "row";
  const curWord = (name: string) => (inRow ? <><span className="w-l">{word}</span><span className="w-s">{name}</span></> : closed ? name : word);
  return (
    <span className="qr170-steps" data-size={inRow ? undefined : size} aria-label={closed ? `Got as far as: ${STEP_NAME[t.cur]}` : `Where it stands: ${word}`}>
      {all.map((x, i) => (
        <span key={i} className={`qr170-sp is-${x.n}`} style={{ ...(x.n === "cur" ? { "--c": statusBand(r.status), "--e": statusEdge(r.status), "--r": statusRing(r.status) } : {}), ...(x.n === "reached" || x.n === "cur" ? { "--k": turn++ } : {}) } as React.CSSProperties}>
          <span className="qr170-sn"><StatusDot status={x.status} overrideSize={x.n === "cur" ? 18 : 15} tone="inherit" reached={i === 3 ? x.n === "cur" : true} decorative />
            {x.n === "cur" ? <b className={`qr170-arw d-${quiet ? "quiet" : dir}`} aria-hidden="true">{quiet ? ZZZ : dir === "in" ? A_IN : dir === "out" ? A_OUT : A_END}</b> : null}</span>
          <b>{x.n === "cur" ? curWord(x.name) : x.name}</b>
          <em>{x.date ?? (x.n === "fut" ? "" : "–")}</em>
        </span>
      ))}
    </span>
  );
};
