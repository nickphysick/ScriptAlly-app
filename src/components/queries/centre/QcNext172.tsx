/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Responses v16.1 — THE NEXT CELL, one part: the Queries list's row (QcRow170) and the query card stood up from it
 * (QcCard173). Its words are lib/nextCell172's; its look is queryListDefault.css's `.qld-nx` (a navy outline only where
 * the query is in Needs action), one rule for both. The row's DOM is unchanged (qcRow170Dom.test.tsx).
 * `preview`: drawn, with nothing to press.
 */
import React from "react";
import type { NextCell172 } from "../../../lib/nextCell172";
import type { DrawerMode } from "../../../lib/queryActions/drawerStore";

export const QcNext172: React.FC<{ a: NextCell172; onAct: (mode: DrawerMode) => void; preview?: boolean; probe?: string }> = ({ a, onAct, preview = false, probe }) => (
  a.mode && a.you && !preview ? (
    <button type="button" className="qld-nx" data-qc173={probe} data-mode={probe ? a.mode : undefined} onClick={(e) => { e.stopPropagation(); onAct(a.mode!); }}><b>{a.value}</b>{a.line ? <em>{a.line}</em> : null}</button>
  ) : <span className={a.you ? "qld-nx" : undefined}><b className={a.you ? undefined : "qr170-wait"}>{a.value}</b>{a.line ? <em>{a.line}</em> : null}</span>
);
