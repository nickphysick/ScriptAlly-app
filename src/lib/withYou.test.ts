/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * WY1 — Dashboard "With you" + "Expected back" v1, Phase 1: one job per card. One query of each kind, through the
 * page's own derivation (Dash58: assembleBoardColumns → todoRows → dashList → withoutContradictions → withYouItems;
 * buildQcRows → expectedBack). The tasks are made as lib/db.tsx makes them (taskType + relatedRecordId); the rendered
 * page, with the app's own task engine, is measured in tests/e2e/dashWithYou.measure.ts.
 */
import { describe, it, expect } from "vitest";
import { QueryStatus, type Agent, type Manuscript, type Query, type Task } from "../types";
import { assembleBoardColumns } from "./todoColumns";
import { todoRows } from "./dashTodo";
import { dashList } from "./dashList";
import { withoutContradictions } from "./dash3";
import { buildQcRows } from "./qcSummary";
import { expectedBack } from "./comingUp";
import { withYouIds, withYouItems, wyWhen } from "./withYou";
import { localYMD } from "./shellSidebar";

const NOW = new Date(2026, 10, 28, 15);
const ms = NOW.getTime();
const iso = (d: number) => { const t = new Date(ms); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t.toISOString(); };

/** [id, status, fields (days from today), the task db.tsx raises for it] */
const KINDS: [string, QueryStatus, Record<string, number>, string | null][] = [
  ["q-preq", QueryStatus.PARTIAL_REQUESTED, { dateSent: -40, partialRequestedDate: -11, expectedSendDate: 3 }, "partial_requested"],
  ["q-freq", QueryStatus.FULL_REQUESTED, { dateSent: -56, fullRequestedDate: -5, expectedSendDate: 16 }, "full_requested"],
  ["q-rr", QueryStatus.REVISE_RESUBMIT, { dateSent: -80, expectedSendDate: 20 }, "revise_resubmit"],
  ["q-past", QueryStatus.QUERIED, { dateSent: -63, writerExpectedDate: -7 }, "nudge_overdue"],
  ["q-quiet", QueryStatus.QUERIED, { dateSent: -150, writerExpectedDate: -90 }, "no_response_close"],
  /* a nudge the writer booked arrives before the reply date: With you's, so never Expected back's */
  ["q-booked", QueryStatus.QUERIED, { dateSent: -20, writerExpectedDate: 12 }, "nudge_overdue"],
  ["q-offer", QueryStatus.OFFER, { dateSent: -70, offerResponseDeadline: 9 }, "offer_received"],
  ["q-reply", QueryStatus.QUERIED, { dateSent: -24, writerExpectedDate: 10 }, null],
  ["q-psent", QueryStatus.PARTIAL_SENT, { dateSent: -30, partialSentDate: -4, writerExpectedDate: 0 }, null],
  ["q-far", QueryStatus.QUERIED, { dateSent: -5, writerExpectedDate: 60 }, null],
  ["q-nodate", QueryStatus.QUERIED, { dateSent: -10 }, null],
  ["q-closed", QueryStatus.REJECTED, { dateSent: -40 }, null],
];

const manuscripts = [{ id: "m1", title: "The Salt Orchard", status: "Querying" }] as unknown as Manuscript[];
const agents = KINDS.map(([id], i) => ({ id: `${id}-ag`, name: `Agent ${String.fromCharCode(65 + i)} ${id}`, agency: `Agency ${i}` })) as unknown as Agent[];
const queries = KINDS.map(([id, status, f]) => {
  const q: Record<string, unknown> = { id, agentId: `${id}-ag`, manuscriptId: "m1", status, sendMethod: "Email" };
  for (const [k, d] of Object.entries(f)) q[k] = iso(d);
  if (f.writerExpectedDate != null) q.writerExpectedSetAt = iso(f.dateSent + 1);
  q.lastStatusChange = iso(Math.max(...Object.entries(f).filter(([k]) => !["writerExpectedDate", "expectedSendDate", "offerResponseDeadline"].includes(k)).map(([, d]) => d)));
  return q;
}) as unknown as Query[];
const tasks = KINDS.filter(([, , , t]) => t).map(([id, , , taskType]) => ({
  id: `task-${taskType}-${id}`, priority: "urgent", title: "t", description: "d", manuscriptTitle: "The Salt Orchard", context: "",
  relatedRecordId: id, taskType, actionLabel: "Open", actionPath: "queries",
})) as unknown as Task[];

/** the two cards, as Dash58 derives them */
function cards(qs: Query[] = queries, ts: Task[] = tasks) {
  const cols = assembleBoardColumns({ tasks: ts, userTasks: [], queries: qs, agents, manuscripts, taskFlags: [], activities: [], now: ms, today: localYMD(ms) }).cols;
  const cs = [...cols.todo, ...cols.today];
  const rows = todoRows({ cards: cs, data: { queries: qs, agents, manuscripts, userTasks: [], activities: [] } });
  const plan = withoutContradictions(dashList({
    rows, cards: cs, queries: qs, scopedQueries: qs, agents, activities: [], allActivities: [], userTasks: [], manuscript: manuscripts[0],
    user: null, now: NOW, drop: [], start: null,
  } as unknown as Parameters<typeof dashList>[0]), qs);
  const you = withYouItems(plan);
  const back = expectedBack(buildQcRows(qs, agents, [], ms), ms, withYouIds(you));
  return { you, ids: withYouIds(you), back };
}

describe("WY1 · one job per card", () => {
  it("no query appears in both With you and Expected back", () => {
    const { ids, back } = cards();
    const both = back.items.map((x) => x.r.id).filter((id) => ids.has(id));
    expect(both).toEqual([]);
  });
  it("With you keeps every task: the send-bys, the R&R, the past-date nudge, the close, the booked nudge, the offer", () => {
    const { ids } = cards();
    expect([...ids].sort()).toEqual(["q-booked", "q-freq", "q-offer", "q-past", "q-preq", "q-quiet", "q-rr"]);
  });
  it("Expected back holds only replies still inside their window, soonest first: today to 42 days ahead", () => {
    const { back } = cards();
    expect(back.items.map((x) => [x.r.id, x.d, x.verb, x.when])).toEqual([["q-psent", 0, "Reply due", "today"], ["q-reply", 10, "Reply due", "in 10 days"]]);
    expect(back.total).toBe(2);
    expect(back.more).toBeNull();
    expect(back.items.every((x) => !x.r.sendBy && !x.r.you && x.d >= 0)).toBe(true);
  });
  it("past five: the header counts all, five rows show, and the more line names the sixth's date", () => {
    const extra = [11, 14, 18, 25, 32, 38].map((d, i) => ({ ...queries.find((q) => q.id === "q-reply")!, id: `q-x${i}`, agentId: "q-reply-ag", writerExpectedDate: iso(d) })) as Query[];
    const { back } = cards([...queries, ...extra]);
    expect(back.total).toBe(8);
    expect(back.items.map((x) => x.d)).toEqual([0, 10, 11, 14, 18]);
    expect(back.more).toEqual({ n: 3, d: 25 });
  });
  it("the coming-up fallback is Expected back's: a plan of only dated events gives With you nothing; housekeeping stays", () => {
    const { you, back } = cards(queries.filter((q) => q.id === "q-reply"), []);
    expect(you.length).toBeGreaterThan(0);
    expect(you.every((it) => it.group === "house")).toBe(true);
    expect(back.items.map((x) => x.r.id)).toEqual(["q-reply"]);
    const coming = { groups: [{ key: "coming" as const, label: "Coming up", items: [you[0]] }], items: [you[0]], thenLabel: "Also" as const, all: { label: "To-do list", tab: "todo" } };
    expect(withYouItems(coming)).toEqual([]);
  });
  it("a row's timing", () => {
    expect([wyWhen(3), wyWhen(16), wyWhen(-7), wyWhen(0), wyWhen(1), wyWhen(null)]).toEqual([
      ["in ", "3 days", ""], ["in ", "2 weeks", ""], ["", "7 days", " ago"], ["", "today", ""], ["", "tomorrow", ""], ["no date", "", ""],
    ]);
  });
});
