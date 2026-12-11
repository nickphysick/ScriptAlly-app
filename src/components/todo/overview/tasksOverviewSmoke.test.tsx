/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tasks overview v1 — THE PAGE RENDERS (`/todo/overview`). A source-string test cannot see a page that throws on render
 * (its first build did: a pile grid read before it was assigned); this renders it with the db mocked, on day one and with
 * one task of your own, and asserts one string of chrome each time. It asserts almost nothing about appearance on purpose.
 */
import { describe, expect, it, vi, afterEach } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { UserPlan } from "../../../types";

const seed: { userTasks: unknown[] } = { userTasks: [] };
vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => ({
    collectionsReady: true,
    tasks: [], userTasks: seed.userTasks, queries: [], agents: [], manuscripts: [], packages: [], versions: [], activities: [], taskFlags: [],
    currentUser: { id: "u1", name: "Nick Physick", plan: UserPlan.FREE },
    entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
    addUserTask: async () => undefined, updateUserTask: async () => undefined, deleteUserTask: async () => undefined, restoreUserTask: async () => undefined,
    upsertTaskFlag: async () => undefined, dismissTask: async () => undefined, restoreTaskFlag: async () => undefined, updateUserProfile: async () => undefined,
    resolveTaskFlag: async () => undefined, reconcileStamps: async () => ({ lifted: [], stamped: [] }),
  }),
}));

import { TasksOverview } from "./TasksOverview";

const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/todo/overview"]}><TasksOverview /></MemoryRouter>);
const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
afterEach(() => { seed.userTasks = []; });

describe("the Tasks overview renders", () => {
  it("day one: the page root and no pile", () => {
    const html = render();
    expect(html).toContain('data-tov="page"');
    expect(html).not.toContain("data-tov-pile");
  });
  it("with a task of your own: its pile, its row and the add field", () => {
    seed.userTasks = [{ id: "t1", userId: "u1", text: "Tighten the synopsis", done: false, dueDate: today, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
    const html = render();
    expect(html).toContain('data-tov-pile="yours"');
    expect(html).toContain("Tighten the synopsis");
    expect(html).toContain('placeholder="What do you need to do?"');
  });
});
