/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD FIRST DAYS v1 — THE LOCKS (ref design-refs/dashboard-first-days-v1.html). Each was proven red before green
 * with the break named in reports/dashboard-first-days-v1/REPORT.md ("Locks").
 *
 *   L1 the Dashboard and the To-do list show the same set-up rows in the same order (both pages rendered from one account)
 *   L2 the Tasks badge never counts set-up (the badge's whole chain reads no set-up)
 *   L3 Hide takes set-up off both pages
 *   L4 no "Example" tag before the first query
 *   L5 the copy appears verbatim
 *   L6 (Dashboard chart: first point v1, re-pointed v1.1) every set-up button label is "{label} →" (shared/SetUpGoLabel): the
 *      space a no-break space outside the arrow's span, never at an element's edge; the arrow nudges on hover and focus,
 *      and not under reduced motion
 *   (the tour cannot start: fv2PartD.test.tsx)
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { ManuscriptStatus, QueryStatus, UserPlan, type Agent, type Manuscript, type Query, type User } from "../../../types";

const fx: { queries: Query[]; todoPrefs: unknown } = { queries: [], todoPrefs: undefined };
const ms = { id: "ms-1", userId: "u1", title: "The Lantern Keepers", status: ManuscriptStatus.READY_TO_QUERY, comps: [], createdDate: "2026-12-01T10:00:00.000Z" } as unknown as Manuscript;
const agent = { id: "a1", userId: "u1", name: "Rosalind Achebe", agency: "Achebe & Lowe", dateAdded: "2026-12-01T10:00:00.000Z", responseTimeDays: 42 } as unknown as Agent;
const query = { id: "q1", userId: "u1", status: QueryStatus.QUERIED, agentId: "a1", manuscriptId: "ms-1", dateSent: "2026-12-01" } as unknown as Query;
const user = () => ({ id: "u1", name: "Anna Whitlock", plan: UserPlan.FREE, queryingStage: "starting", todoPrefs: fx.todoPrefs, notifyPrefs: { nudges: true } } as unknown as User);

vi.mock("../../../lib/firebase", () => ({ db: {}, auth: {}, OperationType: { GET: "GET", WRITE: "WRITE", DELETE: "DELETE" }, handleFirestoreError: () => {} }));
vi.mock("firebase/firestore", () => ({
  collection: () => ({}), onSnapshot: () => () => {}, orderBy: () => ({}), query: () => ({}), doc: () => ({}), setDoc: async () => undefined,
  deleteField: () => ({}), getDocs: async () => ({ docs: [] }), where: () => ({}), deleteDoc: async () => undefined, writeBatch: () => ({ set() {}, update() {}, delete() {}, commit: async () => undefined }),
}));
vi.mock("../../../lib/db", () => ({
  useScriptAllyDb: () => ({
    collectionsReady: true, tasksReady: true,
    tasks: [], userTasks: [], queries: fx.queries, agents: [agent], manuscripts: [ms], packages: [], versions: [], activities: [], taskFlags: [],
    currentUser: user(),
    entitlement: { basis: "founding", pro: true, prompts: false, trialEndsMs: null },
    addUserTask: async () => undefined, updateUserTask: async () => undefined, deleteUserTask: async () => undefined, restoreUserTask: async () => undefined,
    upsertTaskFlag: async () => undefined, dismissTask: async () => undefined, restoreTaskFlag: async () => undefined, updateUserProfile: async () => undefined,
    updateUserPaths: async () => undefined, resolveTaskFlag: async () => undefined, reconcileStamps: async () => ({ lifted: [], stamped: [] }),
  }),
  DbProvider: ({ children }: { children?: React.ReactNode }) => children as React.ReactElement,
}));

import { TodoWorkspace } from "./TodoWorkspace";
import { Dash58, foundingWelcome } from "../../dashboard/v58/Dash58";
import { setUpPathOf, setUpRows } from "../../../lib/setUp";
import { thingsTitleWithSetUp } from "./WsHeader56";

const todo = () => renderToStaticMarkup(<MemoryRouter initialEntries={["/todo"]}><TodoWorkspace onNavigate={() => {}} /></MemoryRouter>);
const dash = () => renderToStaticMarkup(
  <MemoryRouter initialEntries={["/dashboard"]}>
    <Dash58 loading={false} queries={fx.queries} agents={[agent]} manuscripts={[ms]} versions={[]} tasks={[]} userTasks={[]} activities={[]} taskFlags={[]}
      currentUser={user()} activeManuscript={ms} onNavigate={() => {}} onPrefs={() => {}} now={new Date(2026, 11, 2, 12)} />
  </MemoryRouter>,
);
const keysOf = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);
const DASH_ROW = /data-fd1="su-(?:focus|row)"[^>]*?data-key="([a-z]+)"/g;
const TODO_ROW = /data-tsu="row" data-key="([a-z]+)"/g;
const START_ROW = /data-fd1="step" data-key="([a-z]+)" data-state="(?:cur|todo)"/g;
const derived = () => setUpRows({ path: setUpPathOf(user(), ms), manuscripts: [ms], agentCount: 1, scopedQueryCount: fx.queries.length, versions: [], activeManuscript: ms })
  .filter((r) => !r.done).map((r) => r.key);

afterEach(() => { fx.queries = []; fx.todoPrefs = undefined; });

describe("FD1-L1 · one derivation, the same rows in the same order on both pages", () => {
  it("once querying: With you's set-up rows are the Setting up pile's, in order", () => {
    fx.queries = [query];
    const d = keysOf(dash(), DASH_ROW), t = keysOf(todo(), TODO_ROW);
    expect(d.length, "a population: steps are left on this account").toBeGreaterThan(1);
    expect(t).toEqual(d);
    expect(d).toEqual(derived());
  });
  it("before the first query: the start card's undone steps are the pile's, in order", () => {
    const d = keysOf(dash(), START_ROW), t = keysOf(todo(), TODO_ROW);
    expect(d.length).toBeGreaterThan(1);
    expect(t).toEqual(d);
    expect(d).toEqual(derived());
  });
  it("both pages call setUpRows, and neither assembles the rows another way", () => {
    for (const f of ["../../dashboard/v58/Dash58.tsx", "./wsShared.tsx"]) { /* Tasks overview v1: the To-do list and the Overview share wsShared's useSetUpLeft */
      const src = readFileSync(resolve(__dirname, f), "utf8");
      expect(src.match(/\bsetUpRows\(/g)?.length, f).toBe(1);
      expect(src, f).not.toMatch(/\b(gettingStartedRows|gsOrder|gsRowDone)\(/);
    }
  });
});

describe("FD1-L2 · the Tasks badge never counts set-up", () => {
  /* the badge: ShellSidebar's boardFigures(...).cards → WorkspaceShell's boardCount → SidebarRail; todoBadgeCount is the
     older alias in lib/todoCount */
  const chain = ["../../shell/ShellSidebar.tsx", "../../shell/WorkspaceShell.tsx", "../../shell/SidebarRail.tsx", "../../../lib/todoColumns.ts", "../../../lib/todoCount.ts"];
  it("nothing on the badge's chain reads set-up", () => {
    for (const f of chain) {
      const src = readFileSync(resolve(__dirname, f), "utf8");
      expect(src, f).not.toMatch(/lib\/setUp|\bsetUp(Rows|Left|Shown|DoneCount)\b|gettingStartedRows|SetUpPile/);
    }
  });
  it("the To-do list's own tasks never hold a step: the steps are counted beside `all`, never inside it", () => {
    const src = readFileSync(resolve(__dirname, "./TodoWorkspace.tsx"), "utf8");
    expect(src).toContain("todo={loaded ? all.length + suLeft.length : null}");
    expect(src).not.toMatch(/const all = [^\n]*su(All|Rows|Left)/);
  });
});

describe("FD1-L3 · Hide takes set-up off both pages", () => {
  it("shown, then hidden: gone from With you and from the To-do list", () => {
    fx.queries = [query];
    expect(dash()).toContain('data-fd1="su-foot"');
    expect(todo()).toContain('data-tsu="pile"');
    fx.todoPrefs = { dash: { gsHidden: { "ms-1": true } } };
    const d = dash(), t = todo();
    expect(d).toContain('data-gs="none"');
    expect(d).not.toContain('data-fd1="su-foot"');
    expect(t).not.toContain('data-tsu="pile"');
    expect(t).not.toContain('data-tsu="desk"');
  });
});

describe("FD1-L4 · no Example tag before the first query", () => {
  it("the pre-query Dashboard and To-do list carry no Example", () => {
    const d = dash(), t = todo();
    expect(d).toContain('data-fd1="start"');
    expect(d).not.toMatch(/>\s*Example\s*</);
    expect(t).not.toMatch(/>\s*Example\s*</);
  });
});

describe("FD1-L5 · the copy, verbatim", () => {
  const amp = (s: string) => s.replace(/'/g, "&#x27;").replace(/&(?!#x27;)/g, "&amp;");
  /* the words as read: tags stripped, so a name in bold inside its sentence still matches */
  const text = (html: string) => html.replace(/<[^>]+>/g, "");
  it("before the first query (the Dashboard)", () => {
    const h = text(dash());
    for (const s of [
      "Let's get you set up", "Good start, Anna.", "Next: log your first query.", "Rosalind Achebe is on your contact list.", "Any order you like. Each one ticks off when it's done.",
      "Nothing for you to do yet.", "Once you're querying, we'll put whatever needs you here: a nudge to send, pages an agent has asked for, a query to close.",
      "No queries out yet.", "When you start sending, this is where we'll keep a tally of every query you have out with agents.",
      "No replies to wait for yet.", "Once you've logged a query, we'll show here when you can expect to hear back from each agent.",
      "Your activity", "You added The Lantern Keepers", "You joined QueryHawk", "Queries, replies, requests and passes will land here, newest first.",
    ]) expect(h, s).toContain(amp(s));
    /* the founding welcome: its words, and only until the second step is done (this account has its agent, so 2 of 5) */
    expect(foundingWelcome("Anna")).toBe("You're one of the first writers here, Anna. Thanks for coming early.");
    expect(h).not.toContain(amp("You're one of the first writers here"));
  });
  it("once querying (With you) and on the To-do list", () => {
    fx.queries = [query];
    const d = dash(), t = todo();
    expect(d).toMatch(/>\d of 5 set up</);
    expect(d).toContain(">Setting up<");
    /* no real task on this account: the header counts the steps alone; with real tasks it counts both, as "to do" */
    /* RE-POINTED (To-do workspace v2 · A2): the header has no line; the To do tab counts the steps */
    expect(t).not.toContain('data-mph="line"');
    expect(t).toMatch(/data-tws="todo-count">2</);
    expect(thingsTitleWithSetUp(2, 3)).toBe("5 things to do");
    expect(thingsTitleWithSetUp(0, 1)).toBe("1 thing to set up");
    expect(t, "no need-you ring with only set-up left").not.toContain('data-tws56="ring"');
    expect(t).toMatch(/>\d of 5 done</);
    expect(t).toContain(amp("Once that's in:"));
    expect(t).toContain(">Hide setting up<");
    fx.queries = [];
    expect(todo()).toMatch(/data-tws="todo-count">\d+</); /* RE-POINTED (To-do workspace v2 · A2): the tab, not a header line */
  });
});

describe("FD1-L6 · every set-up button label is \"{label} →\", with a space no element can swallow", () => {
  /* a space that opens or closes an element can collapse (With you's "Add materials→", an inline-block span's leading
     space). v1.1: the arrow is SetUpGoLabel's own span so it can move, and its space is U+00A0 at the end of the label */
  const edge = /\s<\/[a-z0-9]+>→|>\s+→/;
  const ARROW = '<span class="su-ar" aria-hidden="true">→</span>';
  const arrows = (html: string) => html.split(ARROW).length - 1;
  const spaced = (html: string) => html.split(ARROW).slice(0, -1).filter((before) => /[^\s>]\u00a0$/.test(before)).length;
  it("the start card, With you's set-up focus and rows, and the To-do pile and desk", () => {
    const pre = dash(), preTodo = todo();
    fx.queries = [query];
    const d = dash(), t = todo();
    for (const [where, h] of [["start card", pre], ["With you", d], ["To-do (pre-query)", preTodo], ["To-do", t]] as const) {
      expect(arrows(h), `${where}: a population`).toBeGreaterThan(0);
      expect(spaced(h), `${where}: every set-up arrow has its no-break space before it`).toBe(arrows(h));
      expect(h, where).not.toMatch(edge);
    }
    /* the focus button, the one that read "Add materials→": an account whose agent is complete has no real task, so
       set-up is With you's focus card */
    const whole = { ...agent, responseTimeWeeks: 8, materialsWanted: ["Query Letter"], mswlNotes: "Literary fiction.", genres: ["Literary"], submissionStatus: "Open", email: "a@b.test", website: "https://b.test" } as unknown as Agent;
    const f = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Dash58 loading={false} queries={fx.queries} agents={[whole]} manuscripts={[ms]} versions={[]} tasks={[]} userTasks={[]} activities={[]} taskFlags={[]}
          currentUser={user()} activeManuscript={ms} onNavigate={() => {}} onPrefs={() => {}} now={new Date(2026, 11, 2, 12)} />
      </MemoryRouter>,
    );
    expect(f, "a population: the set-up focus card").toContain('data-fd1="su-focus"');
    expect(f).not.toMatch(edge);
    expect(f).toMatch(/data-fd1="su-go"[^>]*>[^<]+\u00a0<span class="su-ar" aria-hidden="true">→<\/span><\/button>/);
  });
  it("the nudge: the arrow steps 4px right on the button's hover and keyboard focus, and not under reduced motion", () => {
    const css = readFileSync(resolve(__dirname, "../../shared/setUpGoLabel.css"), "utf8");
    expect(css).toMatch(/\.su-ar \{ display: inline-block; transition: transform 200ms ease; \}/);
    expect(css).toMatch(/:is\(button, a, \[role="button"\]\):is\(:hover, :focus-visible\) \.su-ar \{ transform: translateX\(4px\); \}/);
    const reduced = css.slice(css.indexOf("prefers-reduced-motion: reduce"));
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(reduced).toMatch(/\.su-ar \{ transition: none; \}/);
    expect(reduced).toMatch(/:focus-visible\) \.su-ar \{ transform: none; \}/);
  });
});
