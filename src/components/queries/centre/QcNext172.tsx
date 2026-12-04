/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Responses v16.1 — THE NEXT CELL, one part: the Queries list's row (QcRow170) and the query card stood up from it
 * (QcCard173). Its words are lib/nextCell172's; its look is queryListDefault.css's, one rule for both.
 * Next cell pill v1 (4 Dec): where the query is in Needs action the cell is the 28 Nov pill (Query Centre v172.5) — the
 * action on one line with an arrow, navy or light by `rowAct`'s tone — and the reason in small italics UNDER it, outside
 * the button, so only the pill is pressable. A cell with nothing to press (`preview`, or a pile with no journey) draws the
 * same pill as a span. A cell that is not the writer's (in their window, closed) is the plain words, as before.
 */
import React from "react";
import type { NextCell172 } from "../../../lib/nextCell172";
import type { DrawerMode } from "../../../lib/queryActions/drawerStore";

export const QcNext172: React.FC<{ a: NextCell172; tone?: string | null; onAct: (mode: DrawerMode) => void; preview?: boolean; probe?: string }> = ({ a, tone, onAct, preview = false, probe }) => {
  if (!a.you) return <span><b className="qr170-wait">{a.value}</b>{a.line ? <em>{a.line}</em> : null}</span>;
  /* navy where rowAct says navy; the light pill for every other tone, or none */
  const cls = `qr170-act t-${tone === "navy" ? "navy" : "nudge"}`;
  const arrow = <span aria-hidden="true">→</span>;
  return (
    <span className="qld-pc">
      {a.mode && !preview
        ? <button type="button" className={cls} data-qc173={probe} data-mode={probe ? a.mode : undefined} onClick={(e) => { e.stopPropagation(); onAct(a.mode!); }}>{a.value}{arrow}</button>
        : <span className={cls}>{a.value}{arrow}</span>}
      {a.line ? <em>{a.line}</em> : null}
    </span>
  );
};
