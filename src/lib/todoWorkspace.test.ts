/**
 * Locks for the To-do workspace's routes, nav and counting law (To-do workspace pack, Phase 1).
 *
 * ⚠️ THE COUNTING LAW IS THE ONE THAT MATTERS. The badge said 44 while the lists totalled 52, and
 * nothing in the app defined either number. These fixtures are what make "badge == page total ==
 * board total" an invariant rather than a coincidence someone maintains by hand.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  TODO_LISTS, TODO_OPEN_COMPOSER, TODO_OPEN_TASK_SETTINGS, TODO_ROUTES, todoPageForPath, todoRedirectFor,
} from "./todoRoutes";
import { FAMILY_SWATCH, EXTRA_SWATCH } from "./todoFamily";
import { AssembledBoard, BoardCard } from "./todoBoard";
import { todoBadgeCount, todoCounts } from "./todoCount";
import { WORKSPACE_SHELL_PATHS } from "./shellForRoute";
import { PALETTE_PAGES } from "./searchPalette";
import { workspaceSections } from "./workspaceNav";

describe("the two routes", () => {
  it("are two, in the pack's order", () => {
    /* ⚠️ THREE SINCE 9 Aug (tasks-consolidation P1) — Today is retired. The ranked order of the
       one list IS the plan, so a second page over an overlapping subset of the same tasks was
       the over-complication. The ORDER is still the assertion that matters: these three are one
       definition serving the nav, the palette and the route table alike. */
    /* ⚠️ TWO SINCE 29 Oct: the Calendar page is retired (its path redirects to /todo — calendarRetired.test.ts). */
    expect(TODO_ROUTES.map((r) => r.id)).toEqual(["overview", "list", "noteboard"]); /* Tasks overview v1 (11 Dec): the Overview first */
  });

  it("every route is a real workspace path", () => {
    for (const r of TODO_ROUTES) expect([...WORKSPACE_SHELL_PATHS], r.label).toContain(r.path);
  });

  /* ⚠️ "/todo" IS A PREFIX OF EVERY OTHER ROUTE, so a first-match scan answers "list" everywhere —
     the same class of bug as the shell's /agents vs /agents/discover. */
  it("resolves the longest path first", () => {
    expect(todoPageForPath("/todo")).toBe("list");
    expect(todoPageForPath("/todo/corkboard")).toBe("noteboard");
  });

  /* Corkboard v1: the Noteboard RENAMED. The id is an identifier and stays; the label and the path are the
     writer's. The old path is REDIRECTED (App.tsx reads `todoRedirectFor`), because the fallback below would
     land a bookmark on the LIST — the wrong page, silently — and a deep link would lose its `?q=`. */
  it("⚠️ /todo/noteboard redirects to /todo/corkboard and keeps its query string", () => {
    expect(TODO_ROUTES.find((r) => r.id === "noteboard")).toMatchObject({ label: "Corkboard", path: "/todo/corkboard" });
    expect(todoRedirectFor("/todo/noteboard")).toBe("/todo/corkboard");
    expect(todoRedirectFor("/todo/noteboard", "?q=x")).toBe("/todo/corkboard?q=x");
    expect(todoRedirectFor("/todo/noteboard/", "?q=x", "#h")).toBe("/todo/corkboard?q=x#h");
    for (const r of TODO_ROUTES) expect(todoRedirectFor(r.path), r.path).toBeNull();
    expect(TODO_ROUTES.map((r) => r.label).join(" ")).not.toMatch(/noteboard/i);
  });

  it("⚠️ THE RETIRED /todo/today LANDS ON THE LIST — no redirect code, and none needed", () => {
    /* Today is retired (tasks-consolidation P1). `todoPageForPath` already answers `list` for any
       unmatched `/todo*`, so an old link or bookmark reaches the page that ABSORBED the job
       rather than a 404 — no redirect table for anyone to maintain. The fallback was written for
       a different reason and happens to be exactly right here, which is precisely why it is
       asserted against the retired path: a behaviour relied on by accident should be pinned on
       purpose. */
    expect(todoPageForPath("/todo/today")).toBe("list");
    // and it is the FALLBACK doing the work — the route is genuinely gone from the table
    expect(TODO_ROUTES.some((r) => r.path === "/todo/today")).toBe(false);
    // any other stale To-do link lands the same way
    expect(todoPageForPath("/todo/anything-retired")).toBe("list");
    // but it does not swallow paths outside the workspace
    expect(todoPageForPath("/queries")).toBeNull();
  });

  it("an unknown /todo sub-path falls back to the list rather than nothing", () => {
    expect(todoPageForPath("/todo/nonsense")).toBe("list");
  });

  it("is null off the workspace", () => {
    expect(todoPageForPath("/queries")).toBeNull();
  });

  /* ⌘K is global by definition (audit item 9) — one lumped "To-do" entry would make the palette
     the only surface treating the workspace as a single page. */
  it("each page is indexed in the palette individually", () => {
    const paths = PALETTE_PAGES.map((p) => (p.run as { path?: string }).path);
    for (const r of TODO_ROUTES) expect(paths, r.label).toContain(r.path);
  });
});

describe("the app sidebar's TASKS section", () => {
  /* ⚠️ THE SECTION EXISTS; ITS POSITION MOVED (sidebar-IA fix, 6 Aug — Nick's call — then
     `bdf0d83`, 10 Aug). The one-row-under-Workspace fold is still superseded: To-do left
     WORKSPACE for its own TASKS section, with all its routes as rows in the same section grammar
     as Queries/Agents/Materials, and the rows ARE `TODO_ROUTES` — one definition for the sidebar,
     the ⌘K palette and both breadcrumbs. (The fold's real cost was Calendar: reachable from
     nowhere in-page, its "gap" was the nav row this restores.)

     ⚠️ WHAT CHANGED IS ONLY WHERE IT SITS. "The nav runs in the work's order" moved Tasks BELOW
     Materials and brought Account up beneath it. `a7b5d54` erased that before it was ever seen,
     which is why this lock went on passing: the source had been reverted under it, so lock and
     code agreed about an order neither had been asked for. The order is asserted in FULL, here
     and in workspaceTasksNav.test.tsx, so the two cannot drift apart again. */
  const nav = workspaceSections({ todo: 7 });
  const tasks = nav.find((s) => s.id === "tasks")!;

  /* sidebar metrics pass: ACCOUNT left the nav (Settings is the foot's gear again), so Tasks is last. */
  it("sits below MATERIALS, last of the work sections — and no To-do row survives under Workspace", () => {
    /* shell nav v3 (13 Nov): five sections, Tasks last */
    expect(nav.map((s) => s.id)).toEqual(["workspace", "queries", "agents", "materials", "tasks"]);
    expect(nav.find((s) => s.id === "workspace")!.children!.map((c) => c.id)).toEqual(["dash"]);
  });

  it("its two rows ARE the routes, in order, with the list as the default", () => {
    expect(tasks.children!.map((c) => c.label)).toEqual(["Tasks overview", "To-do list", "Corkboard"]);
    expect(tasks.children!.map((c) => c.path)).toEqual(TODO_ROUTES.map((r) => r.path));
    expect(tasks.def).toBe("overview"); /* Tasks overview v1: the Tasks item lands on the Overview */
    expect(tasks.children![1].path).toBe("/todo");
  });

  it("the count and the urgency dot ride the To-do list row — and ONLY that row", () => {
    const secs = workspaceSections({ todo: 42 });
    const rows = secs.find((s) => s.id === "tasks")!.children!;
    const list = rows.find((r) => r.id === "list")!;
    expect(list.count).toBe(42);
    expect(list.urgent).toBe(true);
    for (const r of rows.filter((x) => x !== list)) {
      expect(r.count, r.label).toBeUndefined();
      expect(r.urgent, r.label).toBeUndefined();
    }
  });

  it("a zero count is omitted rather than rendered as 0", () => {
    const r = workspaceSections({ todo: 0 }).find((s) => s.id === "tasks")!.children!.find((c) => c.id === "list")!;
    expect(r.count).toBeUndefined();
  });

  /* The two ROUTES still exist and are still individually reachable — one definition serves
     the nav, the palette and the route table alike. */
  it("both To-do routes remain real, and remain in the palette", () => {
    expect(TODO_ROUTES).toHaveLength(3);
    for (const r of TODO_ROUTES) expect([...WORKSPACE_SHELL_PATHS], r.label).toContain(r.path);
  });
});

/* ── the counting law (audit item 1) ── */

const card = (over: Partial<BoardCard>): BoardCard => ({
  key: "k", stream: "do", title: "t", who: "", subtitle: "", due: "", warn: false, snoozes: 0,
  hk: false, initials: "•", record: "", committed: false, done: false, ...over,
});

const board = (over: Partial<AssembledBoard>): AssembledBoard => ({
  do: [], hk: [], nt: [], cleared: [], ...over,
} as AssembledBoard);

describe("THE COUNTING LAW — actionable, notes excluded", () => {
  /* ⚠️ THE FIXTURE FROM THE AUDIT: badge 44 vs lists 3 + 41 + 2 + 6 = 52. The 6 notes are the
     difference, and excluding them is the whole rule — they are dateless and nothing chases them,
     so they must not inflate a number meaning "things waiting on you". */
  it("excludes notes from the actionable total", () => {
    const b = board({
      do: Array.from({ length: 3 }, (_, i) => card({ key: `u${i}` })),
      nt: [
        ...Array.from({ length: 2 }, (_, i) => card({ key: `t${i}`, stream: "nt", nature: "task" })),
        ...Array.from({ length: 6 }, (_, i) => card({ key: `n${i}`, stream: "nt", nature: "note" })),
      ],
    });
    const c = todoCounts(b, 41, 0);
    expect(c.notes, "the notes are still counted for their own LIST row").toBe(6);
    expect(c.actionable).toBe(3 + 41 + 2);
    expect(c.actionable).not.toBe(3 + 41 + 2 + 6);
  });

  /* ⚠️ A LINKED REMINDER IS ROUTED INTO THE URGENT LANE by the assembler, so it is ALREADY inside
     `urgent`. Adding userTasks.length on top would inflate the badge by exactly the items the
     writer is most likely to notice. */
  it("does not double-count a user task already routed to urgent", () => {
    const b = board({
      do: [card({ key: "a" }), card({ key: "b", nature: "task" })],
      nt: [card({ key: "c", stream: "nt", nature: "task" })],
    });
    expect(todoCounts(b, 0, 0).actionable).toBe(3);
  });

  it("the badge is the actionable figure and nothing else", () => {
    const c = todoCounts(board({ do: [card({})], nt: [card({ stream: "nt", nature: "note" })] }), 2, 5);
    expect(todoBadgeCount(c)).toBe(c.actionable);
    expect(todoBadgeCount(c)).toBe(3);
  });

  it("snoozed is reported for its LIST row but is not actionable", () => {
    const c = todoCounts(board({}), 0, 9);
    expect(c.snoozed).toBe(9);
    expect(c.actionable).toBe(0);
  });

  it("an empty board is zero, not NaN", () => {
    expect(todoCounts(board({}), 0, 0).actionable).toBe(0);
  });
});

describe("the five LISTS (audit item 4)", () => {
  it("are five, with Snoozed among them", () => {
    expect(TODO_LISTS.map((l) => l.id)).toEqual(["urgent", "housekeeping", "yours", "notes", "snoozed"]);
  });

  /* ⚠️ DISMISSED IS DELIBERATELY ABSENT — it lives in the Task settings ledger, and the page
     search's include-toggle is what reaches both (audit items 4 and 9). */
  it("Dismissed is not a list", () => {
    expect(TODO_LISTS.map((l) => l.label)).not.toContain("Dismissed");
  });

  /* ⚠️ SUPERSEDED (board fixes II, P4): the swatches were `--td-sw-*` tokens carrying a semantic
     that never matched the band families — Urgent wore SAGE beside pink urgent bands. The one
     source is now src/lib/todoFamily.ts; the rows must read it VERBATIM, and the dead tokens must
     stay dead (a reintroduced copy is how the map shipped wrong twice). */
  it("every swatch is the family map's own value — one source, read verbatim", () => {
    expect(TODO_LISTS.find((l) => l.id === "urgent")!.swatch).toBe(FAMILY_SWATCH.urgent);
    expect(TODO_LISTS.find((l) => l.id === "housekeeping")!.swatch).toBe(FAMILY_SWATCH.housekeeping);
    expect(TODO_LISTS.find((l) => l.id === "yours")!.swatch).toBe(FAMILY_SWATCH.yours);
    expect(TODO_LISTS.find((l) => l.id === "notes")!.swatch).toBe(EXTRA_SWATCH.notes);
    expect(TODO_LISTS.find((l) => l.id === "snoozed")!.swatch).toBe(EXTRA_SWATCH.snoozed);
  });

  it("the retired --td-sw tokens are EXTINCT in index.css", () => {
    const css = readFileSync(resolve(__dirname, "../index.css"), "utf8");
    expect(css).not.toMatch(/--td-sw-[a-z]+:\s*#/);
  });
});

describe("the window contracts are named once", () => {
  /* A literal typed in two places is a listener that silently never fires. */
  it("task settings keeps its EXISTING name", () => {
    expect(TODO_OPEN_TASK_SETTINGS).toBe("sa:open-task-settings");
  });

  it("no component re-types either literal", () => {
    for (const f of [
      "../components/shell/AccountMenu.tsx",
      "../components/todo/ToDoPage.tsx",
      "../components/shell/WorkspaceShell.tsx",
    ]) {
      const src = readFileSync(resolve(__dirname, f), "utf8");
      expect(src, f).not.toContain('"sa:open-task-settings"');
      expect(src, f).not.toContain('"sa:open-todo-composer"');
    }
  });

  /* ⚠️ RETARGETED (Query Centre v11, 19 Sep): the top bar's `+ New` was removed app-wide, and it was
     this contract's ONLY announcer — checked, not assumed: `TodoCalendarPage` (retired 29 Oct) imported the
     constant and never dispatched it. So the To-do page's listener currently has nobody to hear from. That
     is recorded as a follow-up for Nick rather than fixed in a Query Centre pass; the page's own
     "Add a task" opens the composer directly and is unaffected. What this still guards: the name is
     stated once, the page still listens under that name, and the shell — which no longer draws the
     control — does not go on carrying a stale announcer for it. */
  it("the composer contract exists, the page listens, and the shell no longer announces it", () => {
    expect(TODO_OPEN_COMPOSER).toBe("sa:open-todo-composer");
    const shell = readFileSync(resolve(__dirname, "../components/shell/WorkspaceShell.tsx"), "utf8");
    expect(shell).not.toContain("TODO_OPEN_COMPOSER");
    const page = readFileSync(resolve(__dirname, "../components/todo/ToDoPage.tsx"), "utf8");
    expect(page).toContain("window.addEventListener(TODO_OPEN_COMPOSER");
    // audit item 7 — one verb per control: the announced create makes a TASK.
    expect(page).toMatch(/setComposerMode\("task"\)/);
  });
});
