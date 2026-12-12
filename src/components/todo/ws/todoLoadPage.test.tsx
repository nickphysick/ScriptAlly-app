/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do load v1 — THE PAGE NEVER SAYS "NOTHING" BEFORE IT KNOWS. The workspace is rendered (`renderToStaticMarkup`,
 * the store mocked) with the collections in but the task list not yet computed (`tasksReady: false` — the render that
 * used to draw "Nothing to do yet"), and again once loaded with no tasks at all.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryStatus, UserPlan, type Agent, type Query, type Task } from "../../../types";

const store = { tasksReady: false as boolean | undefined, tasksReadFailed: false, tasks: [] as Task[], queries: [] as Query[], agents: [] as Agent[] };
const ISO = (d: number) => new Date(Date.now() + d * 86400000).toISOString();
vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => ({
    collectionsReady: true, tasksReady: store.tasksReady, tasksReadFailed: store.tasksReadFailed,
    tasks: store.tasks, userTasks: [], queries: store.queries, agents: store.agents, manuscripts: [{ id: "m1", userId: "u1", title: "The Marsh" }], packages: [], versions: [], activities: [], taskFlags: [],
    currentUser: { id: "u1", name: "Nick Physick", plan: UserPlan.FREE },
    entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
    addUserTask: async () => undefined, updateUserTask: async () => undefined, deleteUserTask: async () => undefined, restoreUserTask: async () => undefined,
    upsertTaskFlag: async () => undefined, dismissTask: async () => undefined, restoreTaskFlag: async () => undefined, updateUserProfile: async () => undefined,
    resolveTaskFlag: async () => undefined, reconcileStamps: async () => ({ lifted: [], stamped: [] }), updateUserPaths: async () => undefined,
  }),
}));

import { TodoWorkspace } from "./TodoWorkspace";
import { forgetTodoTask, rememberTodoTask, todoTaskScope } from "../../../lib/todoArrival";

const render = (path = "/todo") => renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><TodoWorkspace onNavigate={() => {}} /></MemoryRouter>);
afterEach(() => { store.tasksReady = false; store.tasksReadFailed = false; store.tasks = []; store.queries = []; store.agents = []; forgetTodoTask(); });
const EMPTY = [/all caught up/i, /Nothing yet/, /Nothing to do yet/, /Nothing snoozed/];

describe("while loading, no empty state", () => {
  it("the collections are in, the tasks are not: none of the empty states, and the page says it is busy", () => {
    store.tasksReady = false;
    const html = render();
    expect(html.length).toBeGreaterThan(1000);
    expect(html).toContain('data-tws="workspace"');
    for (const re of EMPTY) expect(html, String(re)).not.toMatch(re);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Loading your tasks");
  });
  /* RE-POINTED (Tasks overview v1 · Part B): the header is the plain one (no hawk), the list is open while loading, and the
     page always opens on a task's desk, so the outline is the desk's */
  /* RE-POINTED (To-do workspace v2 · A2–A3): the header is the title alone; the two buttons are at the foot of the list */
  it("the frame is drawn at once: the plain header (the title alone), the foot buttons, the tabs with no count, the desk's navy bar", () => {
    const html = render();
    expect(html).toContain('data-mph="header"');
    expect(html).not.toContain('data-tws56="art"');
    expect(html).not.toContain('data-mph="line"');
    expect(html).not.toContain('data-mph="add"');
    expect(html).toMatch(/data-tw2="add-task">\+ Add task<\/button><button type="button" class="tw2-fb" data-tw2="make-note">\+ Make note</);
    /* Tasks overview v1.1: Quick fill is on the Housekeeping band, never in the header */
    expect(html).not.toContain('data-mph="quick-fill"');
    /* RE-POINTED (Tasks overview v1 · Part B): the list is open from the start; no count anywhere until the tasks are in */
    expect(html).not.toContain('data-twr="rail"');
    expect(html).toMatch(/data-tws55-tab="todo"[^>]*>\s*To do<\/button>/);
    expect(html).not.toContain('data-twr="count"');
    expect(html).not.toContain('data-tws="todo-count"');
    expect(html).toContain('data-twl-out="desk"');
    expect(html).not.toContain('data-twl-out="run"');
  });
  it("…and with a task asked for (the visit's memory), the desk's outline and its navy bar", () => {
    rememberTodoTask(todoTaskScope("u1", "m1"), "t1");
    const html = render();
    expect(html).toMatch(/data-twl-out="desk"[\s\S]*?class="tws-wh" data-band="wait"/);
    /* RE-POINTED (To-do start v2): with a task asked for, the list itself: its tabs, with no count */
    expect(html).toMatch(/data-tws55-tab="todo"[^>]*>\s*To do<\/button>/);
    expect(html).not.toContain('data-tws="todo-count"');
    expect(html).not.toContain('data-twl-out="run"');
  });
});

describe("the header's ring while loading", () => {
  /* RE-POINTED (Tasks overview v1 · Part B): the ring is the Overview's now; on the To-do list the header's line carries the
     count, and it is blank until the tasks are in.
     RE-POINTED (To-do workspace v2 · A2): the header has no line; the count is the To do tab's alone */
  it("a list already in hand (a nudge) draws no count until the page has loaded", () => {
    store.agents = [{ id: "a1", userId: "u1", name: "William Fox", agency: "Fox Literary", status: "Active", createdAt: ISO(-200), updatedAt: ISO(-200), responseTimeWeeks: 4 } as unknown as Agent];
    store.queries = [{ id: "q1", userId: "u1", agentId: "a1", manuscriptId: "m1", status: QueryStatus.QUERIED, dateSent: ISO(-120).slice(0, 10), createdAt: ISO(-120), updatedAt: ISO(-10) } as unknown as Query];
    store.tasks = [{ id: "t1", priority: "urgent", title: "", description: "", manuscriptTitle: "", context: "", relatedRecordId: "q1", taskType: "nudge_overdue", actionLabel: "", actionPath: "" } as Task];
    store.tasksReady = true;
    const loaded = render();
    expect(loaded, "loaded: the tab counts the nudge").toMatch(/data-tws="todo-count">\d+</);
    expect(loaded, "the header has no count line").not.toContain('data-mph="line"');
    store.tasksReady = false;
    const loading = render();
    expect(loading).not.toMatch(/data-mph="line">\d/);
    expect(loading).not.toContain('data-tws="todo-count"');
  });
});

describe("loaded, and really empty", () => {
  /* RE-POINTED (Dashboard first days v1, Phase 4): with set-up left (this account has no manuscript), the loaded empty
     page is the Setting up pile and desk, in place of "Nothing to do yet" */
  it("loaded with zero tasks: the real empty state shows (the Setting up desk), and the page is not busy", () => {
    store.tasksReady = true;
    const html = render();
    expect(html).toContain('data-tsu="desk"');
    expect(html).not.toContain('aria-busy="true"');
    expect(html).not.toContain("data-twl-out");
  });
  it("a context with no tasksReady reads collectionsReady, as before", () => {
    store.tasksReady = undefined;
    expect(render()).toContain('data-tsu="desk"');
  });
});
