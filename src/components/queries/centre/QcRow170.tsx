/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query Centre v172 — the list's row: the agent's seal and name; where it stands as the four steps, each with the day
 * it was reached; how it was sent (the method's icon and word); the materials as an icon pill; and the next move as a
 * button in the app's own words with the reason under it (lib/next169).
 */
import React, { useRef, useState } from "react";
import type { QcRow } from "../../../lib/qcSummary";
import { rowAct } from "../../../lib/qc1512";
import { next169 } from "../../../lib/next169";
import { materialGroups } from "../../../lib/qc1533";
import { stageOf } from "../../../lib/stageColours";
import { MatTile } from "./QcMatTile";
import { QcSteps170, replayStep170 } from "./QcSteps170";
import { sendMethodLabel } from "../../../lib/agentDisplay";
/* how it was sent: the app's own words, with a line drawing each */
const SVG = (d: string) => <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d.split("|").map((x, i) => <path key={i} d={x} />)}</svg>;
export const METHOD_ICON: Record<string, React.ReactNode> = {
  email: SVG("M3 5.5h14v9H3z|M3.5 6l6.5 5 6.5-5"),
  "online form": SVG("M4.5 3h11v14h-11z|M7 7h6|M7 10h6|M7 13h3"),
  "query manager": SVG("M3 4h14v12H3z|M3 7.5h14|M6 10.5h4|M6 13h7"),
  post: SVG("M3.5 5h13v10h-13z|M12.5 7h2v2.5h-2z|M5.5 11h5|M5.5 13h3"),
};
import type { DrawerMode } from "../../../lib/queryActions/drawerStore";

export const QcRow170: React.FC<{ row: QcRow; nowMs: number; selected: boolean; packageName: string | null; onOpen: (id: string) => void; onAct: (id: string, mode?: DrawerMode) => void }> = ({ row: r, nowMs, selected, packageName, onOpen, onAct }) => {
  const a = next169(r, nowMs);
  const act = rowAct(r, nowMs);
  const mats = materialGroups(r.query, r.status, packageName, r.stageStartMs, nowMs);
  const [, setPop] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const stage = stageOf(r.status);
  const closed = stage === "closed";
  const tone = !act ? "none" : act.tone;
  const seal = <span className="qr170-seal" aria-hidden="true">{r.initials}</span>;
  return (
    <div ref={ref} className={`qr170${selected ? " is-sel" : ""}${closed ? " is-closed" : ""}`} id={`query-row-${r.id}`} role="button" tabIndex={0} data-qcv="row" data-qc172="row" data-id={r.id} data-status={r.status} data-furthest={r.furthest} data-court={r.court} data-ss={r.stageStartMs == null ? "none" : undefined}
      style={{ "--qr-d": replayStep170(r) } as React.CSSProperties}
      onClick={() => onOpen(r.id)} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); onOpen(r.id); } }}
      aria-label={`${r.agentName}, ${r.agency}`}>
      {seal}
      <span className="qr170-who"><b>{r.agentName}</b><span><i>{r.agency}</i></span></span>
      <QcSteps170 row={r} nowMs={nowMs} />
      <span className="qr170-sm" title={sendMethodLabel(r.query.sendMethod) || undefined}>{(() => { const m = String(r.query.sendMethod ?? "").toLowerCase().trim(); const l = sendMethodLabel(r.query.sendMethod); return l ? <>{METHOD_ICON[m] ?? METHOD_ICON["online form"]}<span>{l}</span></> : <span className="is-none">–</span>; })()}</span>
      <span className="qr170-m">{mats ? <MatTile pill id={r.id} g={mats} onOpen={setPop} cardRef={ref} /> : null}</span>
      <span className="qr170-n">
        {act && tone !== "plain" ? (
          <button type="button" className={`qr170-act t-${tone}`} onClick={(e) => { e.stopPropagation(); onAct(r.id, a.value === "Consider closing" ? "close" : act.mode); }}>{a.value}<span aria-hidden="true">→</span></button>
        ) : <b className="qr170-wait">{a.value}</b>}
        {a.line ? <em>{a.line}</em> : null}
      </span>
    </div>
  );
};
