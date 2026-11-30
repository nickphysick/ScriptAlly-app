/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Responses v16 Phase B (ref `card16`, `.qn`) — THE NEW QUERY CARD: the Queries list's row (QcRow170) stood up as a card.
 * A framed card: the band in the status's colour with the seal, the name, the agency and the materials pill; the status
 * on a label over the frame's top edge; the four steps (QcSteps170); and in the foot the next move with its reason.
 *
 * ⚠️ THE NEXT MOVE IS THE ROW'S, word for word and journey for journey (lib/nextCell172, the Query Centre's one
 *    classifier: the ref's next169 was retired for it by Query list default v1 while v16 was being built). Where the row
 *    shows no button, neither does the card. The card keeps the ref's button: navy to send or answer, outlined to nudge
 *    or close.
 * ⚠️ THE CARD'S CLICK OPENS THE QUERY (`onOpen`); the button is its own tab stop and stops there.
 * ⚠️ `preview` IS A DRAWING (Nothing back yet's example): no role, no id, no tab stop, no button of any kind.
 * ⚠️ THE COLOURS ARE lib/stageColours' (`bandBackground`, the stage's `edge`): R&R striped, every other status flat.
 */
import React, { useRef, useState } from "react";
import type { QcRow } from "../../../lib/qcSummary";
import type { DrawerMode } from "../../../lib/queryActions/drawerStore";
import { nextCell172 } from "../../../lib/nextCell172";
import { materialGroups } from "../../../lib/qc1533";
import { standWords } from "../../../lib/qc153";
import { STAGE_COLOURS, bandBackground, stageOf } from "../../../lib/stageColours";
import { MatTile, PillIcons } from "./QcMatTile";
import { QcSteps170, replayStep170 } from "./QcSteps170";
import "./qcv173.css";

const noop = () => {};

export const QcCard173: React.FC<{
  row: QcRow; nowMs: number; selected?: boolean; packageName?: string | null; preview?: boolean;
  onOpen?: (id: string) => void; onAct?: (id: string, mode?: DrawerMode) => void;
}> = ({ row: r, nowMs, selected = false, packageName = null, preview = false, onOpen = noop, onAct = noop }) => {
  const next = nextCell172(r, nowMs);
  const mode = next.you ? next.mode : null;
  const tone = mode === "sent" || mode === "offer" ? "navy" : "nudge";
  const mats = materialGroups(r.query, r.status, packageName, r.stageStartMs, nowMs);
  const ref = useRef<HTMLDivElement>(null);
  const [, setPop] = useState(false);
  const word = standWords(r);
  const ctl = preview ? {} : {
    id: `query-row-${r.id}`, role: "button" as const, tabIndex: 0, "data-qcv": "row", "data-id": r.id,
    onClick: () => onOpen(r.id),
    onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); onOpen(r.id); } },
  };
  const move = <>{next.value}<span aria-hidden="true">→</span></>;
  return (
    <div ref={ref} className={`qc173${selected ? " is-sel" : ""}`} data-qc173="card" data-status={r.status} data-court={r.court} data-preview={preview ? "" : undefined}
      style={{ "--c": bandBackground(r.status), "--e": STAGE_COLOURS[stageOf(r.status)].edge, "--qr-d": replayStep170(r) } as React.CSSProperties}
      aria-label={preview ? undefined : `${r.agentName}, ${r.agency}, ${word}`} {...ctl}>
      <span className="qc173-lab" data-qc173="label" aria-hidden="true">{word}</span>
      <div className="qc173-in">
        <div className="qc173-hd" data-qc173="band">
          <span className="qr170-seal" aria-hidden="true">{r.initials}</span>
          <span className="qc173-who"><b data-qc173="name">{r.agentName}</b><em>{r.agency}</em></span>
          {!mats ? null : preview ? <span className="pc3-tw"><span className="pc3-tile pc3-pill"><PillIcons g={mats} /></span></span>
            : <MatTile pill id={r.id} g={mats} onOpen={setPop} cardRef={ref} />}
        </div>
        <QcSteps170 row={r} nowMs={nowMs} size="card" />
        <div className="qc173-ft" data-qc173="next">
          {!mode ? <b className="qr170-wait" data-qc173="wait">{next.value}</b>
            : preview ? <span className={`qr170-act t-${tone}`}>{move}</span>
              : <button type="button" className={`qr170-act t-${tone}`} data-qc173="act" data-mode={mode} onClick={(e) => { e.stopPropagation(); onAct(r.id, mode); }}>{move}</button>}
          {next.line ? <em>{next.line}</em> : null}
        </div>
      </div>
    </div>
  );
};
