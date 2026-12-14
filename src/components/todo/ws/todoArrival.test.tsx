/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do arrival v1 · Phase 1 — NO TASK IS OPEN UNTIL THE WRITER CHOOSES. The workspace is rendered
 * (`renderToStaticMarkup`, the store mocked) on arrival, with a remembered task, with only housekeeping and with nothing,
 * and the pure decision (`deskMode`, `selectedTask`, the visit's memory) is called as the page calls it.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { UserPlan, type UserTask } from "../../../types";
import { deskMode, forgetTodoTask, rememberTodoTask, rememberedTodoTask, selectedTask, todoTaskScope } from "../../../lib/todoArrival";

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = ymd(new Date());
const own = (id: string, text: string): UserTask => ({ id, userId: "u1", text, done: false, dueDate: today, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as UserTask);
const store = { userTasks: [] as UserTask[] };
vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => ({
    collectionsReady: true, tasksReady: true, tasksReadFailed: false,
    tasks: [], userTasks: store.userTasks, queries: [], agents: [], manuscripts: [], packages: [], versions: [], activities: [], taskFlags: [],
    currentUser: { id: "u1", name: "Nick Physick", plan: UserPlan.FREE },
    entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
    addUserTask: async () => undefined, updateUserTask: async () => undefined, deleteUserTask: async () => undefined, restoreUserTask: async () => undefined,
    upsertTaskFlag: async () => undefined, dismissTask: async () => undefined, restoreTaskFlag: async () => undefined, updateUserProfile: async () => undefined,
    resolveTaskFlag: async () => undefined, reconcileStamps: async () => ({ lifted: [], stamped: [] }), updateUserPaths: async () => undefined,
  }),
}));

import { TodoWorkspace } from "./TodoWorkspace";

const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/todo"]}><TodoWorkspace onNavigate={() => {}} /></MemoryRouter>);
const wsSrc = readFileSync(join(__dirname, "TodoWorkspace.tsx"), "utf8");
/* the scope the page uses: the account, and the active book (none here) */
const SCOPE = todoTaskScope("u1", null);
afterEach(() => { store.userTasks = []; forgetTodoTask(); });

/* RE-POINTED (Tasks overview v1 · Part B, 11 Dec): ARRIVAL OPENS THE FIRST TASK. "Where to start" is gone; the list is open
   and, with nothing asked for, the first task in the list's order is put on the desk by a layout effect (before paint). A
   static render runs no effect, so it shows the frame that effect fills: the open list and the desk's outline. */
describe("arrival (the page)", () => {
  /* RE-POINTED (To-do holding state v1, 14 Dec): ARRIVING WITH NO TASK NAMED HOLDS THE DESK — "Select a task to get
     started", no row highlighted, Start at the top (lib/todoHolding; its own lock is src/lib/todoHolding.test.ts) */
  it("with tasks: the list is open, nothing says Where to start, and the desk holds with no row highlighted", () => {
    store.userTasks = [own("t1", "Tighten the synopsis"), own("t2", "Print the pages")];
    const html = render();
    expect(html).not.toContain("Where to start");
    expect(html).toContain('data-tws-row="t1"');
    expect(html, "the list is open, not the rail").not.toContain('data-twr="rail"');
    expect(html, "the holding state").toContain('data-tws="hold" data-twh="none"');
    expect(html).toContain("Select a task to get started");
    expect(html).toContain("First up: <b>Tighten the synopsis</b>");
    expect(html, "no row highlighted").not.toContain('aria-current="true"');
    expect(html).not.toContain("You’re all caught up.");
  });
  it("the effect opens the first task only when the writer did not choose to hold (source)", () => {
    expect(wsSrc).toContain("const a = autoOpen({ key: selKey, holding, parked }, { found: !!sel, first: firstT?.key ?? null, saving: !!fillHold || !!askHold });");
    expect(wsSrc).toContain('if (a === "now") { openFromStart(firstT.key); return undefined; }');
    expect(wsSrc).toContain("const firstT = order[0] ?? seq[0] ?? all.find(needsYou) ?? null;");
    expect(wsSrc).toMatch(/useLayoutEffect\(\(\) => \{\s*if \(location\.pathname !== TODO_PATH \|\| !loaded \|\| suOpen \|\| deskMode/);
  });
  it("coming back in the same visit reopens the task that was open", () => {
    store.userTasks = [own("t1", "Tighten the synopsis"), own("t2", "Print the pages")];
    rememberTodoTask(SCOPE, "t2");
    const html = render();
    /* RE-POINTED (To-do desks v1 · 2.5): your own task's bar reads "Your task"; the task is the headline */
    expect(html).toContain('data-tws="desk-title">Your task<');
    expect(html).toContain("<em>Print</em> the pages");
    expect(html).toContain("Tick it off") /* RE-POINTED (To-do desks v1 · 2.5): your own task's button reads "Tick it off" */;
    /* RE-POINTED (To-do nudge desk v1): "Where to start" is also the tray's way-back row; the desk is what is asserted */
    expect(html).not.toContain('data-twa="run"');
  });
  it("coming back after that task was finished: no desk for it (the first task takes the desk once no save holds it)", () => {
    store.userTasks = [own("t1", "Tighten the synopsis")];
    rememberTodoTask(SCOPE, "t9-finished");
    const html = render();
    expect(html).not.toContain("Where to start");
    expect(html).not.toContain('data-tws="desk-title"');
    expect(wsSrc).toContain("const t = window.setTimeout(() => openFromStart(firstT.key), GONE_MS);");
  });
  it("another account's (or book's) memory is not read", () => {
    store.userTasks = [own("t1", "Tighten the synopsis")];
    rememberTodoTask(todoTaskScope("u2", null), "t1");
    expect(render()).not.toContain('data-tws="desk-title"');
  });
  /* RE-POINTED (Dashboard first days v1, Phase 4): this account has no manuscript yet, so set-up is left — the Setting
     up pile and its desk replace "Nothing to do yet" */
  it("zero tasks: the Setting up pile and desk, and no run-through", () => {
    const html = render();
    expect(html).toContain('data-tsu="pile"');
    expect(html).toContain('data-tsu="desk"');
    expect(html).not.toContain("Nothing to do yet");
    expect(html).not.toContain("Where to start");
    expect(html, "no way-back row with nothing on the list").not.toContain('data-twn="back"');
  });
});

describe("the decision (pure)", () => {
  const T = (key: string, group: "wait" | "house" | "yours") => ({ key, group });
  it("deskMode: loading draws the outline; nothing → empty; only housekeeping → caught up; anything that needs you → run", () => {
    expect(deskMode({ loaded: false, all: [T("a", "wait")], selected: false })).toBe("outline");
    expect(deskMode({ loaded: true, all: [], selected: false })).toBe("empty");
    expect(deskMode({ loaded: true, all: [T("h1", "house"), T("h2", "house")], selected: false })).toBe("caught-up");
    expect(deskMode({ loaded: true, all: [T("h1", "house"), T("a", "wait")], selected: false })).toBe("run");
    expect(deskMode({ loaded: true, all: [T("a", "wait")], selected: true })).toBe("task");
  });
  it("selectedTask never falls back to the first task", () => {
    const order = [T("a", "wait"), T("b", "wait")];
    expect(selectedTask(order, order, null)).toBeNull();
    expect(selectedTask(order, order, "gone")).toBeNull();
    expect(selectedTask(order, order, "b")?.key).toBe("b");
  });
  it("the visit's memory is scoped and forgettable", () => {
    rememberTodoTask("u1|m1", "k");
    expect(rememberedTodoTask("u1|m1")).toBe("k");
    expect(rememberedTodoTask("u1|m2"), "a manuscript switch reads nothing").toBeNull();
    forgetTodoTask();
    expect(rememberedTodoTask("u1|m1")).toBeNull();
  });
});

describe("the page wires it (source)", () => {
  const src = readFileSync(join(__dirname, "TodoWorkspace.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  it("the order[0] fallback is gone; the selection is selectedTask's", () => {
    expect(src).not.toMatch(/\?\?\s*order\[0\]\s*\?\?\s*null/);
    expect(src).toContain("const sel = fillHold && fillHold.task.key === selKey ? fillHold.task : askHold && askHold.key === selKey ? askHold : selectedTask(order, all, selKey);");
  });
  it("the memory is memory: never localStorage, never sessionStorage", () => {
    const lib = readFileSync(join(__dirname, "..", "..", "..", "lib", "todoArrival.ts"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    expect(lib).not.toMatch(/localStorage|sessionStorage/);
  });
  it("the arrival key still opens its task (the one-shot key is read once the tasks are in)", () => {
    expect(src).toMatch(/if \(id\) \{\s*const t = all\.find\(\(x\) => x\.userTask\?\.id === id \|\| x\.key === id\);\s*if \(t\) \{ openFromStart\(t\.key\);/);
    expect(src).toMatch(/if \(location\.pathname !== "\/todo" \|\| !loaded\) return;/);
  });
});
