/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do holding state v1 (design-refs/todo-holding-state-v1, 14 Dec) — WHICH TASK IS OPEN ON THE TO-DO LIST, AND WHEN
 * NONE IS. Pure, so the locks (todoHolding.test.ts) call what the page calls.
 *
 *   · Arriving without a task named: nothing open — the desk holds ("Select a task to get started"). A task named
 *     (the Overview, the Dashboard, a query card, search, any link) opens that task.
 *   · The four closes (the title, the "To-do list" tab while on it, the desk bar's cross, Esc): nothing open.
 *   · The Snoozed or Done tab parks the open task; To do again reopens it if it is still listed, else holds.
 *   · A change of manuscript, or leaving the Tasks section: nothing open.
 *   · Log it, Snooze, Withdraw, Dismiss: the next task opens, as built — and with no next named, the first task in the
 *     list's order (`autoOpen`), so these never end with nothing open while a task is left.
 *   · Add, Group, search, Undo: no change here (Undo reopens its own task through `pick`).
 * ⚠️ HOLDING IS A CHOICE, NOT AN ABSENCE: `key: null` alone (a save that names no next) is not holding; the page opens
 * the first task. Only `holding: true` keeps the desk empty.
 */
export type TodoTab = "todo" | "snoozed" | "done";

export interface DeskSel {
  /** the open task's key, or null */
  key: string | null;
  /** the writer is on the holding state on purpose: nothing opens by itself */
  holding: boolean;
  /** the To do task open before the Snoozed or Done tab, to reopen on the way back */
  parked: string | null;
}

export type HoldEvent =
  /** first arrival, or back into the Tasks section from outside it; `named` is the task a link asked for */
  | { k: "arrive"; named: string | null }
  /** a row, a count chip, Start at the top, ‹ ›, a link while here, an Undo that brings its task back */
  | { k: "pick"; key: string }
  /** the title, the "To-do list" tab while on it, the cross, Esc */
  | { k: "close" }
  /** a tab change; `listed` answers whether a key is still on the To do list; `empty`: the tab moved to has no rows
   *  (the list and the desk then stay as they are today) */
  | { k: "tab"; from: TodoTab; to: TodoTab; listed: (key: string) => boolean; empty?: boolean }
  | { k: "manuscript" }
  | { k: "leave" }
  /** Log it, Snooze, Withdraw, Dismiss: the built move to the next task (null: none named) */
  | { k: "moved"; next: string | null };

export const HOLDING: DeskSel = { key: null, holding: true, parked: null };

export function arrivalSel(named: string | null): DeskSel {
  return named ? { key: named, holding: false, parked: null } : HOLDING;
}

export function holdStep(s: DeskSel, e: HoldEvent): DeskSel {
  switch (e.k) {
    case "arrive": return arrivalSel(e.named);
    case "pick": return { key: e.key, holding: false, parked: null };
    case "close": return HOLDING;
    case "manuscript": return HOLDING;
    case "leave": return HOLDING;
    case "moved": return { key: e.next, holding: false, parked: null };
    case "tab": {
      if (e.from === e.to) return s;
      /* away from To do: the open task is parked (a task already parked stays parked between Snoozed and Done); an empty
         tab changes nothing on the desk */
      if (e.to !== "todo") return e.empty && !s.holding ? s : { key: null, holding: true, parked: e.from === "todo" ? s.key : s.parked };
      /* back to To do from a tab that parked nothing (it was empty): the desk is as it was */
      if (!s.holding) return s;
      const back = s.parked && e.listed(s.parked) ? s.parked : null;
      return back ? { key: back, holding: false, parked: null } : HOLDING;
    }
    default: {
      const unhandled: never = e;
      return unhandled;
    }
  }
}

/**
 * Whether the page opens a task by itself. "now": nothing is open and the writer did not choose that (a save named no
 * next); "later": the open task has gone from the list (done elsewhere, withdrawn in the drawer) and no save holds the
 * desk, so the first task opens after the built pause; null: leave the desk as it is.
 */
export function autoOpen(s: DeskSel, o: { found: boolean; first: string | null; saving: boolean }): "now" | "later" | null {
  if (s.holding || !o.first) return null;
  if (!s.key) return "now";
  if (o.found || o.saving) return null;
  return "later";
}

/** Esc closes the open task only on the To do tab, with no layer open (a drawer, menu, picker or card pushes one), no
 *  modal, and the writer not typing in a field */
export function escCloses(o: { open: boolean; tab: TodoTab; layers: number; modal: boolean; typing: boolean }): boolean {
  return o.open && o.tab === "todo" && o.layers === 0 && !o.modal && !o.typing;
}

/* ── the holding state's words and counts ─────────────────────────────────────────────────────────────────────────── */

export type HoldChipId = "wait" | "nudge" | "quiet" | "more";
export interface HoldChip { id: HoldChipId; n: number; words: string }

/** the counts, from the list's category groups (`wait`, `nudge`, `quiet`; everything else is "more"); zeros left out */
export function holdChips(groupCounts: Readonly<Record<string, number>>): HoldChip[] {
  const n = (id: string) => groupCounts[id] ?? 0;
  const wait = n("wait"), nudge = n("nudge"), quiet = n("quiet");
  const all = Object.values(groupCounts).reduce((a, b) => a + b, 0);
  const more = all - wait - nudge - quiet;
  const out: HoldChip[] = [
    { id: "wait", n: wait, words: wait === 1 ? "agent waiting" : "agents waiting" },
    { id: "nudge", n: nudge, words: nudge === 1 ? "nudge due" : "nudges due" },
    { id: "quiet", n: quiet, words: "gone quiet" },
    { id: "more", n: more, words: "more" },
  ];
  return out.filter((c) => c.n > 0);
}

/** the first task of a chip's kind in the list's order: "more" is the first that is none of the three */
export function chipTarget<T extends { key: string; group: string }>(order: readonly T[], id: HoldChipId): T | null {
  const three = ["wait", "nudge", "quiet"];
  return order.find((t) => (id === "more" ? !three.includes(t.group) : t.group === id)) ?? null;
}

export const snoozedLink = (n: number): string => (n === 1 ? "See your snoozed task" : `See your ${n} snoozed tasks`);

/** the holding state's room: under 360px the drawing goes first, then the counts; the heading and the button stay */
export function holdFit(width: number): { art: boolean; chips: boolean } {
  return { art: width >= 360, chips: width >= 300 };
}

/* ── the list's fold (To-do holding state v1.1) ──────────────────────────────────────────────────────────────────── */

/**
 * The list beside the desk. With a task open the fold is as built: the rail below the breakpoint (`narrowOpen`), else
 * the writer's remembered « strip (`slim`), else open. With NOTHING open (any holding state) the list is open at its
 * full width, whatever was remembered: there is nothing to make room for, and the « arrow is hidden (`arrow: false`).
 * The remembered choice is not changed: opening a task folds the list again.
 */
export function listFold(o: { nothingOpen: boolean; narrowOpen: boolean; slim: boolean }): { fold: "open" | "strip" | "rail"; arrow: boolean } {
  if (o.nothingOpen) return { fold: "open", arrow: false };
  return { fold: o.narrowOpen ? "rail" : o.slim ? "strip" : "open", arrow: true };
}
