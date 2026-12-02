/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.1 · Phase 2 (design-refs/todo-journeys-v1-1/ screens 01–03, 07) — REPLY TIME, REDRAWN, for the To-do
 * desk: one paper card; the date first ("Reply expected by Sat 23 Jan", or "It comes back on …"), the weeks in a chip,
 * the slider with week marks and a rust notch at the starting value, then "Remind me then", "I don't know" and "That's
 * right". No capitals anywhere in it.
 *
 * ⚠️ THE SLIDER IS THE APP'S ONE `WeekSlider` (components/forms), not a copy: this card hides its own label row and end
 *    words and draws the date, chip, marks and notch around it (todoJourneys.css, scoped to `.tjr`). WeekSlider's own
 *    look is unchanged everywhere else (Record a response, Log a query, the agent card, the phone): restyling it there
 *    would reach the phone, which this work may not touch. Behaviour, range, start value and what is saved are the
 *    callers', unchanged.
 */
import React from "react";
import { fmt } from "../../../lib/queryActions/dates";
import { WeekSlider } from "../../forms/WeekSlider";
import { TICK } from "./WsDeskParts";

const MARKS_26 = [1, 4, 8, 12, 16, 20, 26];
const MARKS_12 = [1, 2, 4, 6, 8, 10, 12];
/** a value's place along the native track (the 22px handle travels the width less itself) */
const along = (n: number, min: number, max: number) => `calc(11px + (100% - 22px) * ${((n - min) / Math.max(1, max - min)).toFixed(4)})`;

export const WsReplyTime: React.FC<{
  data: string;
  label: string;
  hero: string;
  weeks: number;
  unknown?: boolean;
  min: number;
  max: number;
  /** the starting value, marked by the rust notch, and what it means */
  start: { weeks: number; title: string } | null;
  date: Date | null;
  onWeeks: (n: number) => void;
  /** "I don't know" / "Set a time"; absent: no such choice */
  onUnknown?: () => void;
  /** "Remind me then"; absent: no switch */
  remind?: { on: boolean; toggle: () => void };
  ok: boolean;
  onOk: () => void;
}> = ({ data, label, hero, weeks, unknown = false, min, max, start, date, onWeeks, onUnknown, remind, ok, onOk }) => {
  const marks = (max > 12 ? MARKS_26 : MARKS_12).filter((m) => m >= min && m <= max);
  return (
    <div className="tjr" data-tj={data} data-unknown={unknown ? "" : undefined}>
      <div className="tjr-h">
        <div className="tjr-d"><span>{hero}</span><b data-tj="rt-date">{unknown || !date ? "No date yet" : fmt(date)}</b></div>
        <div className="tjr-w" data-tj="rt-weeks"><b>{unknown ? "?" : weeks}</b><span>{!unknown && weeks === 1 ? "week" : "weeks"}</span></div>
      </div>
      <div className="tjr-s" inert={unknown || undefined}>
        <WeekSlider label={label} hideLabel value={unknown ? null : weeks} min={min} max={max} onChange={onWeeks}
          readout={(n) => `${n} ${n === 1 ? "week" : "weeks"}`} unknownLabel="No date yet" />
        {start && start.weeks >= min && start.weeks <= max
          ? <i className="tjr-n" data-tj="rt-notch" title={start.title} style={{ left: along(start.weeks, min, max) }} /> : null}
        <div className="tjr-m" aria-hidden="true">{marks.map((m) => <span key={m} style={{ left: along(m, min, max) }}>{m}</span>)}</div>
      </div>
      <div className="tjr-f">
        {remind && !unknown ? (
          <label className="tjr-sw"><input type="checkbox" role="switch" checked={remind.on} data-tj="remind" onChange={remind.toggle} /><i aria-hidden="true" />Remind me then</label>
        ) : null}
        {onUnknown ? <button type="button" className="tjs-chg tjr-unk" data-tj="rt-unknown" onClick={onUnknown}>{unknown ? "Set a time" : "I don’t know"}</button> : null}
        <span />
        <button type="button" className={ok ? "sp-btn sp-btn--line tjm-ok" : "sp-btn sp-btn--line tjm-ok tdx-own"} data-tj={`${data}-ok`} aria-pressed={ok} onClick={onOk}>{ok ? <>{TICK}Set</> : "That’s right"}</button>
      </div>
    </div>
  );
};
