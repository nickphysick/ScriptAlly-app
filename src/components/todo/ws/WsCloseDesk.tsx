/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1 · Phase 6 (design-refs/todo-journeys-v1/ screens 14–18) — CLOSE OR KEEP WAITING, for a query gone
 * quiet. A decision, not a record: one card, no step numbers, three choices.
 *   · Close it — the Gone quiet flow's own close, as no reply, dated today (wsFlows `quietFlow`, `saveClose`).
 *   · Give it longer — the flow's own "Keep waiting": the task is held until that day (`snoozeFor`, the snooze writer,
 *     with its own Undo). ⚠️ No save sets a fresh reminder on the query without logging a nudge; the hold is the path
 *     the app has (lib/taskDue's "hold" source names it "give it longer"). Named for a ruling in the report.
 *   · {First} replied — Record a response, as built (the flow's own door).
 * Nothing here writes: the answers are the flow's (`act`, `why`, `weeks`).
 */
import React from "react";
import { QueryStatus, type Query } from "../../../types";
import { addDays, dm, fmt } from "../../../lib/queryActions/dates";
import type { QuietFacts, WsTask } from "../../../lib/todoWs";
import { WsReplyTime } from "./WsReplyTime";
import { stageOf } from "../../../lib/stageColours";
import { ChoiceRows, DeskHead, DeskSteps, DeskTimeline, OtherWay, ROW_ICON, type DeskStepSpec, type OtherWayOpt, type TlPoint, type TlSeg } from "./WsDeskParts";
import { policyLine } from "../../../lib/replyPolicyLine";

export type CloseAct = "close" | "wait" | "replied";
export interface CloseAnswers { act: CloseAct | null; weeks: number; wkOk: boolean }

const anyMs = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const t = typeof v === "object" && v && "toMillis" in (v as object) ? (v as { toMillis: () => number }).toMillis() : new Date(v as string).getTime();
  return Number.isFinite(t) ? t : null;
};
export const closeReady = (a: CloseAnswers) => a.act === "close" || (a.act === "wait" && a.wkOk) || a.act === "replied";
export const closeLeft = (a: CloseAnswers) => (!a.act ? 1 : a.act === "wait" && !a.wkOk ? 1 : 0);
export const closeVerb = (a: CloseAnswers) => (a.act === "wait" ? "Set the reminder" : a.act === "replied" ? "Record the reply" : "Close the query");

function closeShape(t: WsTask, q: Query, f: QuietFacts, a: CloseAnswers, today: Date) {
  const st = stageOf(q.status);
  const sentMs = anyMs(q.dateSent);
  const sent = sentMs != null ? new Date(sentMs) : null;
  const up = sent && f.windowWeeks ? addDays(sent, f.windowWeeks * 7) : null;
  const points: TlPoint[] = [{ key: "queried", x: 0, glyph: { k: "status", status: q.status === QueryStatus.PARTIAL_SENT || q.status === QueryStatus.FULL_SENT ? q.status : QueryStatus.QUERIED },
    label: q.status === QueryStatus.PARTIAL_SENT ? "Partial sent" : q.status === QueryStatus.FULL_SENT ? "Full sent" : "Queried", date: sent ? dm(sent) : "", row: "dn", align: "lft" }];
  const segs: TlSeg[] = [{ key: "sent", from: 0, to: up ? 30 : 56, kind: "solid", stage: st }];
  /* nudge or close v1 · Phase 2 — the agent's policy under the reply date, and nowhere else on the desk */
  if (up && f.windowWeeks) points.push({ key: "up", x: 30, glyph: { k: "ring" }, label: `${f.windowWeeks} weeks up`, date: dm(up), row: "dn", policy: policyLine(f.policy ?? null, q.status) });
  segs.push({ key: "late", from: up ? 30 : 56, to: 82, kind: "hatch", stage: st });
  if (f.nudgedOn) points.push({ key: "nudged", x: 56, glyph: { k: "nudge" }, label: "You nudged", date: dm(f.nudgedOn), row: "dn" });
  const closed = a.act === "close";
  const longer = a.act === "wait" && a.wkOk;
  if (closed) points.push({ key: "closed", x: 82, glyph: { k: "status", status: QueryStatus.NO_RESPONSE }, label: "Closed", date: "Today", row: "dn", fresh: true });
  if (longer) {
    segs.push({ key: "longer", from: 82, to: 97, kind: "dash" });
    /* v1.1 · Phase 4: nothing is added to the query; the task comes back to the list on that day */
    points.push({ key: "next", x: 97, glyph: { k: "ring" }, label: "Back on your list", date: dm(addDays(today, a.weeks * 7)), row: "up", align: "end", fresh: true });
  }
  return {
    title: `${t.first}’s ${closed || longer ? "updated timeline" : "timeline"}`, points, segs,
    today: closed ? null : { x: 82 }, note: { x: f.nudgedOn ? 69 : 66, text: <>Nothing since</> },
  };
}

/**
 * the desk's headline: what Where to start (v3) writes for the same task. To-do nudge or close v1 · Phase 2 — by the
 * policy as saved: no reply means no; they reply (so it is overdue); not saved (no reply yet).
 */
export const closeHead = (f: string, facts: Pick<QuietFacts, "policy">) => ({
  head: facts.policy === true ? <>No reply from {f}, and <em>no reply means no</em>.</>
    : facts.policy === false ? <>{f}’s reply is <em>overdue</em>.</>
    : <>No reply from {f} <em>yet</em>.</>,
});
export const CLOSE_SUB = "Close it, or give it longer.";

export const WsCloseDesk: React.FC<{ t: WsTask; q: Query; facts: QuietFacts; a: CloseAnswers; set: (p: Partial<CloseAnswers>) => void; today: Date; maxWeeks: number;
  /** Phase 3 — the other way out under the headline ("Or: Nudge {first} instead"); none where the page offers none */
  ways?: OtherWayOpt[] }> = ({ t, q, facts, a, set, today, maxWeeks, ways }) => {
  const f = t.first;
  const next = addDays(today, a.weeks * 7);
  const steps: DeskStepSpec[] = [{
    key: "what", title: "What do you want to do?", state: a.act ? (a.act === "wait" ? "done" : "on") : "on",
    small: a.act === "wait" ? <>You’re giving it longer.</> : null,
    onChange: () => set({ act: null, wkOk: false }),
    body: <ChoiceRows name="What do you want to do?" cols={3} data="what" value={a.act} onPick={(k) => set({ act: k as CloseAct, wkOk: false })} opts={[
      { k: "close", title: "Close it", sub: "Marked as no reply. A reply later reopens it.", icon: ROW_ICON.shut },
      ...(maxWeeks >= 1 ? [{ k: "wait", title: "Give it longer", sub: "Set another reminder.", icon: ROW_ICON.later }] : []),
      { k: "replied", title: `${f} replied`, sub: "That’s a reply, so it’s recorded as one.", icon: ROW_ICON.reply },
    ]} />,
  }];
  if (a.act === "wait") steps.push({
    key: "longer", title: "How much longer?", state: a.wkOk ? "done" : "on",
    small: a.wkOk ? <>It comes back on <b>{fmt(next)}</b>.</> : null,
    /* v1.1 · Phases 2 and 4 — the same control, saying what this does: the task comes back on that day (the hold) */
    body: <WsReplyTime data="longer" label="Give it another" hero="It comes back on" weeks={a.weeks} min={1} max={Math.min(12, maxWeeks)}
      start={{ weeks: 4, title: "Four weeks" }} date={next} onWeeks={(n) => set({ weeks: n, wkOk: false })} ok={a.wkOk} onOk={() => set({ wkOk: true })} />,
  });
  return (
    <div className="tjd" data-tj="desk" data-tj-kind="close">
      <DeskHead {...closeHead(f, facts)} sub={CLOSE_SUB} alt={ways?.length ? <OtherWay ways={ways} /> : null} />
      <DeskTimeline shape={closeShape(t, q, facts, a, today)} updKey={`${a.act ?? ""}${a.wkOk ? `w${a.weeks}` : ""}`} />
      <DeskSteps label="The decision" solo={steps.length === 1} steps={steps} />
    </div>
  );
};

/** v1.1 · Phase 3 — the success screen's words once done */
export function closeSuccess(a: CloseAnswers, first: string, stillOut: number, today: Date): { stamp: string; on: Date; line: string; sub: string } {
  return a.act === "wait"
    ? { stamp: "Set", on: today, line: `You’re giving ${first} longer.`, sub: `This comes back to your list on ${dm(addDays(today, a.weeks * 7))}.` }
    : { stamp: "Closed", on: today, line: `${first}’s query is closed.`, sub: `It’s marked as no reply. ${stillOut} ${stillOut === 1 ? "query is" : "queries are"} still with agents.` };
}
