/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tasks overview v1 · Part B (11 Dec): Where to start left the To-do list, and with it this file's render smoke, its load
 * outline and its column fit; the pure parts below are what the Tasks overview's greeting, First up and timeline still read.
 *
 * To-do arrival v1 · Phase 2 — "WHERE TO START", ON THE PAGE. The workspace is rendered (`renderToStaticMarkup`, the store
 * mocked with two requests and a nudge) and the run-through's pure parts (lib/todoArrival) are called as the page calls
 * them: the hawk's line, the piles, Start, the waiting line's axis, labels and bracket.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryStatus, UserPlan, type Agent, type Query, type Task } from "../../../types";
import {
  forgetTodoTask, greetingFor, hawkHead, headNumber, lineDays, pileSub, runPiles, startLabel, type LinePoint, type Pile,
} from "../../../lib/todoArrival";
import { LINE_TICKS, cappedLine, needLine, startWords } from "../../../lib/todoStart3";
import { byWaited, type WsTask } from "../../../lib/todoWs";

const DAY = 86400000;
const iso = (d: number) => new Date(Date.now() + d * DAY).toISOString();
const agent = (id: string, name: string): Agent => ({ id, userId: "u1", name, agency: `${name} Literary`, status: "Active", createdAt: iso(-200), updatedAt: iso(-200) } as unknown as Agent);
const query = (id: string, agentId: string, status: QueryStatus, extra: Partial<Query> = {}): Query => ({
  id, userId: "u1", agentId, manuscriptId: "m1", status, dateSent: iso(-120).slice(0, 10), createdAt: iso(-120), updatedAt: iso(-10), ...extra,
} as unknown as Query);
const task = (id: string, taskType: string, relatedRecordId: string): Task => ({
  id, priority: "urgent", title: "", description: "", manuscriptTitle: "", context: "", relatedRecordId, taskType, actionLabel: "", actionPath: "",
} as Task);
const AGENTS = [agent("a1", "Greg Panetta"), agent("a2", "Jonathan Marsh"), agent("a3", "William Fox")];
const QUERIES = [
  query("q1", "a1", QueryStatus.PARTIAL_REQUESTED, { partialRequestedDate: iso(-2).slice(0, 10) } as Partial<Query>),
  query("q2", "a2", QueryStatus.FULL_REQUESTED, { fullRequestedDate: iso(-4).slice(0, 10) } as Partial<Query>),
  query("q3", "a3", QueryStatus.QUERIED),
];
const seed: { tasks: Task[]; queries: Query[]; agents: Agent[]; userTasks: unknown[] } = { tasks: [], queries: [], agents: [], userTasks: [] };

vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => ({
    collectionsReady: true, tasksReady: true, tasksReadFailed: false,
    tasks: seed.tasks, userTasks: seed.userTasks, queries: seed.queries, agents: seed.agents, manuscripts: [{ id: "m1", userId: "u1", title: "The Marsh" }], packages: [], versions: [], activities: [], taskFlags: [],
    currentUser: { id: "u1", name: "Nick Physick", plan: UserPlan.FREE },
    entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
    addUserTask: async () => undefined, updateUserTask: async () => undefined, deleteUserTask: async () => undefined, restoreUserTask: async () => undefined,
    upsertTaskFlag: async () => undefined, dismissTask: async () => undefined, restoreTaskFlag: async () => undefined, updateUserProfile: async () => undefined,
    resolveTaskFlag: async () => undefined, reconcileStamps: async () => ({ lifted: [], stamped: [] }), updateUserPaths: async () => undefined,
  }),
}));

import { TodoWorkspace } from "./TodoWorkspace";

const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/todo"]}><TodoWorkspace onNavigate={() => {}} /></MemoryRouter>);
const populated = () => { seed.agents = AGENTS; seed.queries = QUERIES; seed.tasks = [task("t1", "partial_requested", "q1"), task("t2", "full_requested", "q2"), task("t3", "nudge_overdue", "q3")]; return render(); };
afterEach(() => { seed.tasks = []; seed.queries = []; seed.agents = []; forgetTodoTask(); });
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
const desk = (html: string) => html.slice(html.indexOf('data-tws="desk-col"'));

describe("the run-through's parts (pure)", () => {
  it("greeting by local time", () => {
    const at = (h: number, m = 0) => new Date(2026, 10, 28, h, m);
    expect(greetingFor(at(11, 59))).toBe("Morning");
    expect(greetingFor(at(12))).toBe("Afternoon");
    expect(greetingFor(at(17, 59))).toBe("Afternoon");
    expect(greetingFor(at(18))).toBe("Evening");
    expect(headNumber(3)).toBe("Three");
    expect(headNumber(10)).toBe("Ten");
    expect(headNumber(11)).toBe("11");
  });
  const T = (key: string, group: WsTask["group"], kind: WsTask["kind"] = "own", extra: Partial<WsTask> = {}) => ({ key, group, kind, title: key, first: "", agentName: "", agency: "", ...extra } as WsTask);
  it("piles: groups with tasks, in the tray's order, housekeeping last; past four, the fourth is Everything else", () => {
    const secs = [
      { id: "wait", tasks: [T("w1", "wait", "send")] }, { id: "nudge", tasks: [T("n1", "nudge", "nudge")] }, { id: "quiet", tasks: [T("q1", "quiet", "quiet")] },
      { id: "house", tasks: [T("h1", "house", "fix")] }, { id: "yours", tasks: [T("y1", "yours")] },
    ];
    const p = runPiles(secs);
    expect(p.map((x) => x.id)).toEqual(["wait", "nudge", "quiet", "rest"]);
    expect(p[3].name).toBe("Everything else");
    expect(p[3].tasks.map((t) => t.key)).toEqual(["y1", "h1"]);
    expect(p[3].sub).toBe("Your tasks and housekeeping, together.");
    const q = runPiles([{ id: "wait", tasks: [] }, { id: "house", tasks: [T("h1", "house", "fix")] }, { id: "yours", tasks: [T("y1", "yours")] }]);
    expect(q.map((x) => x.id)).toEqual(["yours", "house"]);
    expect(q[1].quiet).toBe(true);
    expect(pileSub("house", [])).toBe("Gaps in your records. None of it is urgent.");
  });
  it("Start names the first task's agent, or none", () => {
    expect(startLabel(T("y1", "yours"))).toBe("Start");
    expect(startLabel(T("w1", "wait", "send", { agentName: "Greg Panetta", first: "Greg" }))).toBe("Start with Greg");
  });
  /* To-do welcome v1: `reason` is the sub-line without its greeting (toMatchObject: the sub-line is still whole) */
  it("the headline and sub-line for each group that can lead (To-do start v2 · Phase 2)", () => {
    const now = new Date(2026, 10, 28, 9);
    const pile = (id: Pile["id"], tasks: WsTask[]): Pile[] => [{ id, name: "", sub: "", tasks, quiet: false, groups: [] }];
    expect(hawkHead(pile("quiet", [T("q1", "quiet", "quiet"), T("q2", "quiet", "quiet")]), "Nick", now)).toMatchObject({ head: "Two queries have gone quiet.", sub: "Morning, Nick. Each one needs a decision from you: a nudge, or closing it." });
    expect(hawkHead(pile("yours", [T("y1", "yours")]), "Nick", now)).toMatchObject({ head: "One of your own tasks to do.", sub: "Morning, Nick. Nothing from agents needs you today." });
    expect(hawkHead(pile("yours", [T("y1", "yours")]), "", now)).toEqual({ head: "One of your own tasks to do.", sub: "Morning. Nothing from agents needs you today.", reason: "Nothing from agents needs you today." });
    expect(hawkHead(pile("rest", [T("y1", "yours")]), "Nick", now)).toEqual({ head: "One task on your list.", sub: "Morning, Nick.", reason: null });
    expect(hawkHead(pile("house", [T("h1", "house", "fix"), T("h2", "house", "fix")]), "Nick", now)).toMatchObject({ head: "Nothing urgent today.", sub: "Morning, Nick. Two records to tidy when you have time." });
    const twelve = Array.from({ length: 12 }, (_, i) => T(`q${i}`, "quiet", "quiet"));
    expect(hawkHead(pile("quiet", twelve), "Nick", now).head).toBe("12 queries have gone quiet.");
  });
});

/* Where to start v3 — the pure half (lib/todoStart3); the rendered locks are tests/e2e/todoStart3.measure.ts. RETIRED with
   v2's line and tiles: the axis to the oldest (`lineAxis`), the labels and the bracket (`lineLabels`), the date. */
describe("Where to start v3 (pure)", () => {
  /** v3.1: the day count is handed in; these cases are about the words */
  const D = (at: Date) => (t: WsTask) => lineDays(t, at.getTime());
  const T = (key: string, group: WsTask["group"], kind: WsTask["kind"] = "own", extra: Partial<WsTask> = {}) => ({ key, group, kind, title: key, first: "", agentName: "", agency: "", item: { card: {} }, ...extra } as unknown as WsTask);
  const P = (key: string, days: number): LinePoint => ({ task: T(key, "nudge", "nudge"), days, group: "nudge" });
  /* RE-POINTED (v3.2, Nick 2 Dec): two pills, then "and {n} more" (was: past two, the oldest alone and a count) */
  it("the line is capped at 120 days; the older are past its end, the oldest first: two pills, then a count", () => {
    expect(LINE_TICKS).toEqual([0, 30, 60, 90, 120]);
    const on = [P("a", 0), P("b", 120)];
    expect(cappedLine(on)).toEqual({ on, pills: [], more: 0 });
    expect(cappedLine([...on, P("c", 121)])).toEqual({ on, pills: [P("c", 121)], more: 0 });
    expect(cappedLine([...on, P("c", 121), P("d", 799)])).toEqual({ on, pills: [P("d", 799), P("c", 121)], more: 0 });
    expect(cappedLine([...on, P("c", 121), P("d", 799), P("e", 300)])).toEqual({ on, pills: [P("d", 799), P("e", 300)], more: 1 });
  });
  /* RE-POINTED (To-do welcome v1): startSub split in two (`startWords`): the greeting, and the reason without it */
  it("the reason is given of the first task only where it is the list's own first; else there is none", () => {
    const now = new Date(2026, 10, 28, 9), own = T("y", "yours"), n = T("n", "nudge", "nudge", { agentName: "Ann Lee", first: "Ann", dueDays: -4 } as Partial<WsTask>);
    expect(startWords(own, [{ id: "yours", tasks: [own] }], "Nick", now, D(now))).toEqual({ greeting: "Morning, Nick.", reason: "Nothing from agents needs you today." });
    expect(startWords(own, [{ id: "nudge", tasks: [n] }, { id: "yours", tasks: [own] }], "Nick", now, D(now))).toEqual({ greeting: "Morning, Nick.", reason: null });
    expect(startWords(n, [{ id: "nudge", tasks: [n] }, { id: "yours", tasks: [own] }], "", now, D(now))).toEqual({ greeting: "Morning.", reason: "Ann’s is the oldest, so start with Ann." });
  });
  it("the count line: plural, singular, and none at 0", () => {
    expect(needLine(10)).toBe("10 things need you today.");
    expect(needLine(1)).toBe("1 thing needs you today.");
    expect(needLine(0)).toBeNull();
  });
  /* RE-POINTED (v3.2): the group's first is the list's first in that group (longest-waited first, `byWaited`).
     To-do welcome v1: no "Oldest" line any more (groupOldest deleted); the order stays locked */
  it("a group runs longest-waited first, on the one count", () => {
    const now = Date.now();
    const n = (key: string, days: number) => T(key, "nudge", "nudge", { agentName: key, first: key, dueDays: -days } as Partial<WsTask>);
    const g = [n("Greg", 4), n("William", 799), n("Ann", 1)].sort(byWaited(D(new Date(now))));
    expect(g.map((t) => t.key)).toEqual(["William", "Greg", "Ann"]);
  });
});
