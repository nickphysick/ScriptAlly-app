/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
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
import { START_DROPS } from "./wsStartFit";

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
import { RunOutline } from "./WsLoading";

const render = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/todo"]}><TodoWorkspace onNavigate={() => {}} /></MemoryRouter>);
const populated = () => { seed.agents = AGENTS; seed.queries = QUERIES; seed.tasks = [task("t1", "partial_requested", "q1"), task("t2", "full_requested", "q2"), task("t3", "nudge_overdue", "q3")]; return render(); };
afterEach(() => { seed.tasks = []; seed.queries = []; seed.agents = []; forgetTodoTask(); });
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ");
const desk = (html: string) => html.slice(html.indexOf('data-tws="desk-col"'));

describe("Where to start renders, populated (smoke)", () => {
/* RE-POINTED (Where to start v3): the overview is the first task's desk, one step earlier.
   RE-POINTED (To-do welcome v1, Nick 5 Dec): a greeting and a plan — the greeting is the headline, then the header ring's
   count; "First up" carries the reason (no greeting in it); the groups show their titles only; the line's new heading. */
  it("the bar, the greeting, the count, First up with its reason and Start, Then, a cell per group", () => {
    const d = desk(populated());
    expect(d).toContain('data-twa="title">Where to start</h2>');
    expect(d, "no date in the bar").not.toMatch(/<div class="tws-wh"[^>]*>(?:(?!<\/div>).)*<em/);
    expect(d).toContain(`data-tsv="greeting">${greetingFor(new Date())}, Nick.</h2>`);
    expect(d, "the ring's figure: two waiting and one nudge").toContain('data-tsv="need">3 things need you today.</p>');
    const who = /Start with (Greg|Jonathan)/.exec(text(d))![1];
    const reason = /data-tsv="reason">([^<]*)</.exec(d)![1];
    expect(reason).toMatch(new RegExp(`^${who} asked \\d+ days ago, so this is the one to start with\\.$`));
    expect(reason, "no greeting in the reason").not.toMatch(/Morning|Afternoon|Evening|Nick/);
    expect(d, "no desk headline on Where to start").not.toContain('data-tj="head"');
    expect(text(d)).not.toContain("or choose a group on the left");
    expect([...d.matchAll(/data-twa-pile="([^"]+)"/g)].map((m) => m[1])).toEqual(["wait", "nudge"]);
    expect([...d.matchAll(/data-tsv-then="/g)]).toHaveLength(2);
    expect(text(d)).not.toContain("Oldest");
    expect(text(d)).not.toContain("None of it is urgent");
    expect(d).not.toContain('data-tsv="oldest"');
    expect(d, "nothing in italics after the line's heading").toMatch(/data-tsv="line-head">Here’s when each item landed on your list<\/h5>/);
  });
  it("it stands in the desk's own frame: the desk, its bar and its two columns; no task's title and no footer", () => {
    const d = desk(populated());
    expect(d).toMatch(/class="tws-wsx tws-in" data-tws="desk"[^>]*data-tsv-open="0"/);
    expect(d).toContain('class="tws-wh"');
    expect(d).not.toContain('data-tws="desk-title"');
    expect(d).not.toContain('data-tws="footer"');
    expect(d).not.toContain("twa-piles");
  });
  /* To-do welcome v1 · Phase 2 (rulings 1 and 2): the paper column holds the Mentor alone — no card, no words, once */
  it("the paper column holds the Mentor, decorative, once, and no preview card", () => {
    const d = desk(populated());
    const paper = /<div class="tws-wp twm-paper"[^>]*>([\s\S]*?)<\/div><\/div>/.exec(d)!;
    expect(paper, "the paper column").toBeTruthy();
    expect(paper[1]).toMatch(/^<div class="twm-art" data-twm="mentor" aria-hidden="true"><img src="\/images\/todo\/mentor.webp" alt="" width="260" height="438"\/>$/);
    expect(d.match(/mentor\.webp/g), "drawn once on the page's desk").toHaveLength(1);
    expect(d, "no preview card on Where to start").not.toMatch(/tws-pvslot|data-tws="side" data-future/);
  });
  it("the hawk never says it will watch or keep an eye out", () => {
    const lib = readFileSync(join(__dirname, "..", "..", "..", "lib", "todoArrival.ts"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    expect(lib).not.toMatch(/\bwatch|keep an eye|keep track|I'll check|I’ll check/i);
  });
  /* To-do start v2 · Phase 2: the headline's other lead cases, on the rendered workspace (the e2e harness has one) */
  it("done today: the app's own count, from today; none, nothing", () => {
    expect(desk(populated())).not.toContain("done today");
    const mk = (id: string, at: string) => ({ id, userId: "u1", text: id, done: true, completedAt: at, createdAt: iso(-9), updatedAt: at });
    seed.userTasks = [mk("a", new Date().toISOString()), mk("b", new Date().toISOString()), mk("c", iso(-3))];
    expect(text(desk(populated()))).toMatch(/ 2 done today /);
    seed.userTasks = [];
  });
  it("your own tasks first: its headline and sub-line", () => {
    seed.agents = AGENTS; seed.queries = []; seed.tasks = [];
    seed.userTasks = [{ id: "u9", userId: "u1", text: "Print the pages", done: false, dueDate: new Date().toISOString().slice(0, 10), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
    const t = text(desk(render()));
    /* RE-POINTED (v3): the headline is the own-task desk's. RE-POINTED (To-do welcome v1): the greeting is the headline;
       nothing needs the writer from an agent, so the ring's figure is 0 and the greeting stands alone, no count line */
    const d = desk(render());
    expect(d).toMatch(/data-tsv="greeting">(Morning|Afternoon|Evening), Nick\.<\/h2>/);
    expect(d, "no count line at 0").not.toContain('data-tsv="need"');
    expect(t).not.toMatch(/One of your own tasks\./);
    expect(/data-tsv="reason">([^<]*)</.exec(d)?.[1]).toBe("Nothing from agents needs you today.");
    seed.userTasks = [];
  });
  it("a nudge first: its own line", () => {
    seed.agents = AGENTS; seed.queries = QUERIES; seed.tasks = [task("t3", "nudge_overdue", "q3")];
    /* RE-POINTED (To-do welcome v1): no desk headline; the count is the ring's, and the reason is under First up */
    const d = desk(render());
    expect(text(d)).not.toMatch(/William’s reply is overdue/);
    expect(d).toContain('data-tsv="need">1 thing needs you today.</p>');
    expect(/data-tsv="reason">([^<]*)</.exec(d)?.[1]).toBe("William’s is the oldest, so start with William.");
  });
});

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

/* RE-POINTED (v3.1): the outline is v3's shape, on Where to start's own classes.
   RE-POINTED (To-do welcome v1): the greeting block and First up in place of the headline and the button; no card */
describe("the load outline is in v3's shape", () => {
  it("the bar, the greeting block, First up, two rows, the groups' row, the line, and the bare paper beside them", () => {
    const h = renderToStaticMarkup(<RunOutline on />);
    expect(h, "no card on the paper while loading").not.toContain("twl-card");
    const at = ["tws-wh", "tsv-wq", "tsv-hi", "tsv-first", "tsv-fu", "tsv-then", "tws-ti", "tsv-grp", "tsv-line", "tws-wp"].map((c) => h.search(new RegExp(`class="[^"]*\\b${c}\\b`)));
    expect(at.every((n) => n >= 0), at.join()).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(h.match(/data-twl="row"/g)).toHaveLength(2);
    expect(h.match(/data-twl="cell"/g)).toHaveLength(4);
    expect(h).not.toMatch(/twa-|>[A-Za-z]/);
  });
});

/* To-do welcome v1 (Nick, 5 Dec): nothing is ever clipped and nothing scrolls — what steps aside, in one order, each step
   keeping the ones before it; the greeting, the count line and First up's glyph, title and Start are never named */
describe("Where to start: what steps aside when the column is short", () => {
  const css = readFileSync(join(__dirname, "todoStart3.css"), "utf8");
  const hides = (sel: string) => START_DROPS.filter((d) => {
    const rule = [...css.matchAll(/([^{}]+)\{\s*display:\s*none;\s*\}/g)].find((m) => m[1].includes(sel) && m[1].includes("data-tsv-drop"));
    return !!rule && rule[1].includes(`[data-tsv-drop="${d}"]`);
  });
  it("the order is Then, the line, the reason, the groups", () => expect([...START_DROPS]).toEqual(["then", "line", "reason", "groups"]));
  it("each step hides its own part and keeps every one before it", () => {
    expect(hides(".tsv-then")).toEqual(["then", "line", "reason", "groups"]);
    expect(hides(".tsv-line")).toEqual(["line", "reason", "groups"]);
    expect(hides(".tsv-fu > small")).toEqual(["reason", "groups"]);
    expect(hides(".tsv-grp")).toEqual(["groups"]);
  });
  it("nothing always shown is ever hidden by a step", () => {
    for (const m of css.matchAll(/([^{}]*data-tsv-drop[^{}]*)\{([^}]*)\}/g)) if (/display:\s*none/.test(m[2])) expect(m[1]).not.toMatch(/tsv-hi|\[data-tsv="(greeting|need|first-title)"\]|tws-go|tsv-fav|tsv-ft|tsv-first\b(?! )/);
  });
});
