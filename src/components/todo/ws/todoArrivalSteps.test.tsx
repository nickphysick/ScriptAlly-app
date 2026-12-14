/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do arrival v1 · Phase 4, REPLACED by To-do journeys v1 · Phase 4 — A JOURNEY TASK ON THE DESK. The workspace is
 * rendered with the card journey hosted (the desktop) and not (the phone), a send task and a nudge opened as the writer
 * opens them.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { firstTaskKey, rowKeyByTitle, withListOpen } from "./listOpenForTest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryStatus, UserPlan, type Agent, type Query, type Task } from "../../../types";
import { forgetTodoTask, rememberTodoTask, todoTaskScope } from "../../../lib/todoArrival";

const DAY = 86400000;
const iso = (d: number) => new Date(Date.now() + d * DAY).toISOString();
const agent = (id: string, name: string): Agent => ({ id, userId: "u1", name, agency: `${name} Literary`, status: "Active", createdAt: iso(-200), updatedAt: iso(-200) } as unknown as Agent);
const query = (id: string, agentId: string, status: QueryStatus, extra: Partial<Query> = {}): Query => ({
  id, userId: "u1", agentId, manuscriptId: "m1", status, dateSent: iso(-120).slice(0, 10), createdAt: iso(-120), updatedAt: iso(-10), ...extra,
} as unknown as Query);
const task = (id: string, taskType: string, relatedRecordId: string): Task => ({
  id, priority: "urgent", title: "", description: "", manuscriptTitle: "", context: "", relatedRecordId, taskType, actionLabel: "", actionPath: "",
} as Task);
const seed: { tasks: Task[]; queries: Query[]; agents: Agent[]; hosted: boolean } = { tasks: [], queries: [], agents: [], hosted: true };

vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));
/* the desktop hosts the card journeys (Card journeys v1); the phone does not */
vi.mock("../../../lib/queryPanelStore", async (orig) => ({ ...(await orig<typeof import("../../../lib/queryPanelStore")>()), cardJourneyHosted: () => seed.hosted }));
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => ({
    collectionsReady: true, tasksReady: true, tasksReadFailed: false,
    tasks: seed.tasks, userTasks: [], queries: seed.queries, agents: seed.agents, manuscripts: [{ id: "m1", userId: "u1", title: "The Marsh" }], packages: [], versions: [], activities: [], taskFlags: [],
    currentUser: { id: "u1", name: "Nick Physick", plan: UserPlan.FREE },
    entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
    addUserTask: async () => undefined, updateUserTask: async () => undefined, deleteUserTask: async () => undefined, restoreUserTask: async () => undefined,
    upsertTaskFlag: async () => undefined, dismissTask: async () => undefined, restoreTaskFlag: async () => undefined, updateUserProfile: async () => undefined,
    resolveTaskFlag: async () => undefined, reconcileStamps: async () => ({ lifted: [], stamped: [] }), updateUserPaths: async () => undefined,
  }),
}));

import { TodoWorkspace } from "./TodoWorkspace";

const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/todo"]}><TodoWorkspace onNavigate={() => {}} /></MemoryRouter>);
/** open the row whose title matches, as the writer does (the visit's memory, read on mount) */
const openRow = (title: string) => {
  /* RE-POINTED (To-do start v2): the list arrives as a rail (no rows until a task is open), so the list is opened first */
  const k = rowKeyByTitle(render, todoTaskScope("u1", "m1"), title);
  expect(k, title).not.toBeNull();
  rememberTodoTask(todoTaskScope("u1", "m1"), k);
  return render();
};
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const footer = (html: string) => /data-tws="footer"[\s\S]*?<\/div>/.exec(html)?.[0] ?? "";
afterEach(() => { seed.tasks = []; seed.queries = []; seed.agents = []; seed.hosted = true; forgetTodoTask(); });

const GREG = () => {
  seed.agents = [agent("a1", "Greg Panetta"), agent("a3", "William Fox")];
  seed.queries = [
    query("q1", "a1", QueryStatus.PARTIAL_REQUESTED, { partialRequestedDate: iso(-10).slice(0, 10), materialsRequestedType: "pages", materialsRequestedQuantity: 10, requestSynopsis: true } as Partial<Query>),
    query("q3", "a3", QueryStatus.QUERIED),
  ];
  seed.tasks = [task("t1", "partial_requested", "q1"), task("t3", "nudge_overdue", "q3")];
};

/* To-do journeys v1 · Phase 4 REPLACES arrival v1's "steps ahead" (a door to the Mark sent journey): on the desktop
   the send is asked on the desk, the journey's own questions in place, and saved through the journey's own save. */
describe("a send task on the desktop: asked on the desk", () => {
  it("the headline names the thing asked for; the three steps; the tiles ticked from what was asked; Log it disabled, three steps to go", () => {
    GREG();
    const html = openRow("Send Greg your partial");
    expect(html).toContain('data-tj-kind="send"');
    expect(html).toMatch(/<h2>Greg is waiting for your <em>partial<\/em>\.<\/h2><p>Send it yourself, then log it below\.<\/p>/);
    const steps = [...html.matchAll(/data-st="(on|done|off)" data-tj-step="([^"]+)"/g)].map((m) => `${m[2]}:${m[1]}`);
    expect(steps).toEqual(["went:on", "when:off", "reply:off"]);
    const t = text(html);
    expect(t).toContain("Tick what went");
    /* RE-POINTED (Asked again v1 · Part 4 rule 1, Nick 14 Dec "a default is never shown as something the agent asked
       for"): the query's older "materials requested" fields are not the request; with no thread read, the desk names the
       request's kind only. Before: "Greg asked for 10 pages and a synopsis." */
    expect(t).toContain("Greg asked for a partial. Send it from your own email, then tick what went.");
    expect(t).not.toContain("10 pages");
    expect(t).toContain("When did you send it?");
    expect(t).toContain("When might Greg reply?");
    expect(html).toMatch(/data-tj-tile="main"[^>]*><button[^>]*aria-checked="true"/);
    /* RE-POINTED with the line above: a first partial naming nothing starts on the sample, its size unset ("Choose
       pages"); the query's old synopsis flag names nothing, so there is no synopsis tile. Before: it started ticked. */
    expect(html).not.toContain('data-tj-tile="syn"');
    expect(t).toContain("Sample Choose pages");
    expect(t).toContain("+ Something else went too");
    const f = footer(html);
    expect(f).toMatch(/data-tj="left">Three steps to go</);
    expect(f).toMatch(/data-log="" disabled="">Log it</);
    expect(f).toContain("Snooze");
    /* RE-POINTED (To-do desks v1 · 1.2): a send's footer is Withdraw it and Snooze, as plain words with their icon */
    expect(f).toContain("<span>Withdraw it</span>");
    expect(f).toContain("<span>Snooze</span>");
    expect(f).not.toContain("Dismiss");
    expect(html, "no door to the journey").not.toContain(">Mark sent<");
  });
  it("a nudge keeps its own desk: Log it disabled, two steps to go", () => {
    GREG();
    const html = openRow("Nudge William");
    expect(footer(html)).toMatch(/data-tj="left">Two steps to go</);
    expect(footer(html)).toMatch(/data-log="" disabled="">Log it</);
  });
  it("the phone (the journey not hosted) keeps its inline flow", () => {
    GREG(); seed.hosted = false;
    const html = openRow("Send Greg your partial");
    expect(html).not.toContain('data-tj-kind="send"');
    expect(html).toContain('data-tws="rail"');
  });
});

describe("the ask, in a sentence (pure)", () => {
  it("what the agent asked for, from the journey's own state", async () => {
    const { askSentence } = await import("./WsJourneyDesks");
    const base = { went: { main: true, syn: false, x: [] }, wentOk: false, wsamp: { unit: "pages", amt: 10, from: 1, sect: false, fu: null }, synId: null, verId: null,
      sentMs: null, wk: 8, wkNone: false, replyOk: false, nudge: true, askMs: 0 } as never as import("../../queries/centre/cjSend").SendState;
    expect(askSentence({ ...base, k: "partial", asked: [{ kind: "sample", unit: "pages", n: 10 }, { kind: "synopsis" }] }, "Greg")).toBe("Greg asked for 10 pages and a synopsis.");
    expect(askSentence({ ...base, k: "partial", asked: [{ kind: "sample", unit: "chapters", n: 3 }] }, "Clara")).toBe("Clara asked for the first 3 chapters.");
    expect(askSentence({ ...base, k: "full", asked: [{ kind: "full" }] }, "Jonathan")).toBe("Jonathan asked for the full manuscript.");
    expect(askSentence({ ...base, k: "rr", asked: [{ kind: "full" }] }, "Daniel")).toBe("Daniel asked you to revise and send it again.");
  });
});
