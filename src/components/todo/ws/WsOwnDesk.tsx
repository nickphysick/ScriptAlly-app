/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do desks v1 · 2.5 (design-refs/todo-desks-v1/ screens own-1, own-2) — YOUR OWN TASK on the desk: no query, so no card
 * and one column. The headline is the task itself (its first word the emphasis), the slim line runs from the day it was
 * added, to the day you wanted it by (where one is set), to Today; one step, "Is it done?" (It's done); the footer's
 * Tick it off marks it done (the page's own write). Nothing here writes.
 */
import React from "react";
import type { UserTask } from "../../../types";
import { dm } from "../../../lib/queryActions/dates";
import { DeskHead, DeskSteps, DeskTimeline, type TlPoint, type TlSeg } from "./WsDeskParts";

const dayOf = (v: string | null | undefined): Date | null => {
  if (!v) return null;
  const t = new Date(v.length === 10 ? `${v}T12:00:00` : v);
  return Number.isFinite(t.getTime()) ? new Date(t.getFullYear(), t.getMonth(), t.getDate()) : null;
};
const days = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
/** "Three months past its date", "12 days past its date" — how long since the day you wanted it by */
export function pastWords(n: number): string {
  const words = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
  if (n >= 60) { const m = Math.floor(n / 30); return `${words[m] ?? m} months past its date`; }
  if (n >= 14) { const w = Math.floor(n / 7); return `${words[w] ?? w} weeks past its date`; }
  return n === 1 ? "A day past its date" : `${n} days past its date`;
}

/** the headline: the task's own words, the first one the emphasis, closed with a full stop */
export function ownHead(text: string): React.ReactNode {
  const t = text.trim() || "Your task";
  const [first, ...rest] = t.split(/\s+/);
  const end = /[.!?…]$/.test(t) ? "" : ".";
  return <><em>{first}</em>{rest.length ? ` ${rest.join(" ")}` : ""}{end}</>;
}

export function ownShape(task: Pick<UserTask, "createdAt" | "dueDate">, today: Date) {
  const added = dayOf(task.createdAt) ?? today;
  const due = dayOf(task.dueDate);
  const points: TlPoint[] = [{ key: "added", x: 0, glyph: { k: "ring" }, label: "Added", date: dm(added), row: "dn", align: "lft" }];
  const segs: TlSeg[] = [];
  let note: { x: number; text: React.ReactNode } | null = null;
  let todayX = 80;
  if (due && days(due, today) > 0) {
    /* past its date: Added — wanted by — (hatched) — Today */
    points.push({ key: "due", x: 40, glyph: { k: "ring" }, label: "You wanted it by", date: dm(due), row: "dn" });
    segs.push({ key: "before", from: 0, to: 40, kind: "solid", stage: "queried" }, { key: "after", from: 40, to: 80, kind: "hatch", stage: "queried" });
    note = { x: 60, text: <>{pastWords(days(due, today))}</> };
  } else if (due) {
    /* still to come: Added — Today — (dashed) — wanted by */
    todayX = 50;
    segs.push({ key: "before", from: 0, to: 50, kind: "solid", stage: "queried" }, { key: "ahead", from: 50, to: 92, kind: "dash" });
    points.push({ key: "due", x: 92, glyph: { k: "ring" }, label: "You wanted it by", date: dm(due), row: "dn", align: "end" });
  } else {
    segs.push({ key: "before", from: 0, to: 80, kind: "solid", stage: "queried" });
  }
  return { title: "Your task’s timeline", points, segs, today: { x: todayX }, note };
}

export const WsOwnDesk: React.FC<{ task: UserTask; today: Date; done: boolean; setDone: (d: boolean) => void }> = ({ task, today, done, setDone }) => (
  <div className="tjd" data-tj="desk" data-tj-kind="own">
    <DeskHead head={ownHead(task.text)} sub="Your own task. Tick it off when it’s done." />
    <DeskTimeline shape={ownShape(task, today)} updKey="" />
    <DeskSteps label="The step" steps={[{
      key: "done", title: "Is it done?", state: done ? "done" : "on",
      small: done ? <>It’s done.</> : <>Nothing else to record.</>,
      onChange: () => setDone(false),
      right: done ? undefined : <button type="button" className="sp-btn sp-btn--line tdx-own" data-tdx="own-done" onClick={() => setDone(true)}>It’s done</button>,
    }]} />
  </div>
);
