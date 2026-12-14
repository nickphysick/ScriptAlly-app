/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do holding state v1 — THE RULE THAT DECIDES WHAT IS OPEN (lib/todoHolding), as the page calls it: an event through
 * `holdStep`, then the page's own `autoOpen` (the first task opens by itself only when the writer did not choose to hold),
 * then the list's highlight, which is `selectedTask` (a row is highlighted only when it is the selected task).
 */
import { describe, expect, it } from "vitest";
import { HOLDING, arrivalSel, autoOpen, chipTarget, escCloses, holdChips, holdStep, listFold, snoozedLink, type DeskSel, type HoldEvent } from "./todoHolding";
import { selectedTask } from "./todoArrival";

type T = { key: string; group: string };
const LIST: T[] = [
  { key: "a", group: "wait" }, { key: "b", group: "wait" }, { key: "n1", group: "nudge" },
  { key: "q1", group: "quiet" }, { key: "h1", group: "house" }, { key: "y1", group: "yours" },
];

/** one event, then what the page does by itself (a "later" open is the built pause after a task has gone) */
function run(s: DeskSel, e: HoldEvent, list: readonly T[] = LIST, saving = false): DeskSel {
  const n = holdStep(s, e);
  const a = autoOpen(n, { found: !!selectedTask(list, list, n.key), first: list[0]?.key ?? null, saving });
  return a && list[0] ? holdStep(n, { k: "pick", key: list[0].key }) : n;
}
const highlighted = (s: DeskSel, list: readonly T[] = LIST) => list.filter((t) => selectedTask(list, list, s.key)?.key === t.key).map((t) => t.key);
const open = (key: string): DeskSel => ({ key, holding: false, parked: null });
const listed = (list: readonly T[]) => (k: string) => list.some((t) => t.key === k);

describe("To-do holding state v1 — the selection rule", () => {
  it("1. no task named on arrival: nothing open; a task named: that task open", () => {
    const none = run(open("q1"), { k: "arrive", named: null });
    expect(none).toEqual(HOLDING);
    expect(highlighted(none)).toEqual([]);
    expect(arrivalSel(null)).toEqual(HOLDING);
    const named = run(HOLDING, { k: "arrive", named: "n1" });
    expect(named.key).toBe("n1");
    expect(highlighted(named)).toEqual(["n1"]);
  });

  it("2. each of the four closes (title, tab, cross, Esc) ends with nothing open and no row highlighted", () => {
    for (const _how of ["title", "tab", "cross", "esc"]) {
      const s = run(open("b"), { k: "close" });
      expect(s.key).toBeNull();
      expect(s.holding).toBe(true);
      expect(highlighted(s)).toEqual([]);
      /* and nothing opens by itself afterwards */
      expect(autoOpen(s, { found: false, first: "a", saving: false })).toBeNull();
    }
    expect(escCloses({ open: true, tab: "todo", layers: 0, modal: false, typing: false })).toBe(true);
  });

  it("3. Esc with the add drawer open, or while typing in the list's search: the task stays open", () => {
    /* the drawer (shell/HalfDrawer) pushes an Escape layer: the stack hears the key, the page does not */
    expect(escCloses({ open: true, tab: "todo", layers: 1, modal: false, typing: false })).toBe(false);
    expect(escCloses({ open: true, tab: "todo", layers: 0, modal: false, typing: true })).toBe(false);
    expect(escCloses({ open: true, tab: "todo", layers: 0, modal: true, typing: false })).toBe(false);
    /* nothing to close, or another tab */
    expect(escCloses({ open: false, tab: "todo", layers: 0, modal: false, typing: false })).toBe(false);
    expect(escCloses({ open: true, tab: "snoozed", layers: 0, modal: false, typing: false })).toBe(false);
  });

  it("4. to Snoozed and back: the earlier task is open again if still listed; nothing open if it has gone", () => {
    const away = run(open("n1"), { k: "tab", from: "todo", to: "snoozed", listed: listed(LIST) });
    expect(away).toEqual({ key: null, holding: true, parked: "n1" });
    /* Snoozed → Done keeps it parked */
    const done = run(away, { k: "tab", from: "snoozed", to: "done", listed: listed(LIST) });
    expect(done.parked).toBe("n1");
    expect(run(done, { k: "tab", from: "done", to: "todo", listed: listed(LIST) })).toEqual(open("n1"));
    const gone = LIST.filter((t) => t.key !== "n1");
    const back = run(away, { k: "tab", from: "snoozed", to: "todo", listed: listed(gone) }, gone);
    expect(back).toEqual(HOLDING);
    expect(highlighted(back, gone)).toEqual([]);
    /* an empty tab changes nothing on the desk, there or back */
    const empty = run(open("b"), { k: "tab", from: "todo", to: "snoozed", listed: listed(LIST), empty: true });
    expect(empty).toEqual(open("b"));
    expect(run(empty, { k: "tab", from: "snoozed", to: "todo", listed: listed(LIST) })).toEqual(open("b"));
  });

  it("5. log, snooze, withdraw, add, Group, search, Undo: never nothing open while a next task exists", () => {
    /* Log it / Snooze / Dismiss: the built move on, to the next named */
    expect(run(open("a"), { k: "moved", next: "b" }).key).toBe("b");
    /* …or none named (the last of the open groups): the first task opens by itself */
    const rest = LIST.filter((t) => t.key !== "y1");
    expect(run(open("y1"), { k: "moved", next: null }, rest).key).toBe("a");
    /* Withdraw (in the query drawer): the task leaves the list under the open desk; the first opens after the pause */
    const withdrawn = LIST.filter((t) => t.key !== "q1");
    const w = holdStep(open("q1"), { k: "pick", key: "q1" });
    expect(autoOpen(w, { found: false, first: "a", saving: false })).toBe("later");
    expect(autoOpen(w, { found: false, first: "a", saving: true })).toBeNull();
    expect(run(w, { k: "pick", key: "q1" }, withdrawn).key).toBe("a");
    /* Add, Group, search: no event here; the open task is found in the whole list even when a search hides its row */
    const s = open("h1");
    expect(selectedTask([], LIST, s.key)?.key).toBe("h1");
    expect(autoOpen(s, { found: true, first: "a", saving: false })).toBeNull();
    /* Undo: its own task back */
    expect(run(open("b"), { k: "pick", key: "a" }).key).toBe("a");
    /* the only way to nothing open is a choice */
    for (const e of [{ k: "moved", next: null }, { k: "pick", key: "zz" }] as HoldEvent[]) expect(run(open("a"), e).key).not.toBeNull();
  });

  it("6. a change of manuscript, or leaving the Tasks section: nothing open", () => {
    expect(run(open("a"), { k: "manuscript" })).toEqual(HOLDING);
    expect(run(open("a"), { k: "leave" })).toEqual(HOLDING);
  });

  it("v1.1 · a remembered fold does not apply while nothing is open; opening a task folds the list again", () => {
    /* the writer folded the list to the « strip last time (`slim`); just arrived, nothing open */
    expect(listFold({ nothingOpen: true, narrowOpen: false, slim: true })).toEqual({ fold: "open", arrow: false });
    /* a task opened: the remembered strip, as built; below the breakpoint, the rail */
    expect(listFold({ nothingOpen: false, narrowOpen: false, slim: true })).toEqual({ fold: "strip", arrow: true });
    expect(listFold({ nothingOpen: false, narrowOpen: true, slim: false })).toEqual({ fold: "rail", arrow: true });
    /* closed again: open, the arrow hidden */
    expect(listFold({ nothingOpen: true, narrowOpen: false, slim: true }).fold).toBe("open");
    expect(listFold({ nothingOpen: false, narrowOpen: false, slim: false })).toEqual({ fold: "open", arrow: true });
  });

  it("the counts: the category groups', zeros left out, singulars, and where each chip goes", () => {
    expect(holdChips({ wait: 3, nudge: 7, quiet: 1, house: 4, yours: 30 }).map((c) => `${c.n} ${c.words}`))
      .toEqual(["3 agents waiting", "7 nudges due", "1 gone quiet", "34 more"]);
    expect(holdChips({ wait: 1, nudge: 1, quiet: 0, yours: 0 }).map((c) => `${c.n} ${c.words}`)).toEqual(["1 agent waiting", "1 nudge due"]);
    expect(chipTarget(LIST, "nudge")?.key).toBe("n1");
    expect(chipTarget(LIST, "more")?.key).toBe("h1");
    expect(snoozedLink(1)).toBe("See your snoozed task");
    expect(snoozedLink(2)).toBe("See your 2 snoozed tasks");
  });
});
