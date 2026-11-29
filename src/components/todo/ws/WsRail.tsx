/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 · Phase 1 (design-refs/todo-start-v2/, screens/01) — THE LIST AS A RAIL. While "Where to start" shows,
 * the list folds to a 96px rail and the overview takes the rest of the workspace. The rail is the third state of the
 * list's one fold (open · the « strip · the rail), drawn by the workspace on the same `.tws-ws` grid column and its
 * transition; this draws only its contents:
 *   · » "Open the list" (unfolds, and opens the first task in the list);
 *   · "Start", the current one (the way-back row's grid icon);
 *   · one button per category group with tasks: the group's glyph disc (its first row's), its count in a badge, one word.
 * Choosing a group opens its first task, as its pile does. A pile or a disc hovered on the overview lights its group here. Every word is here (`RAIL_GROUPS`), so the locks read it.
 */
import React from "react";
import type { WsGroupId, WsTask } from "../../../lib/todoWs";

/** the rail's groups, in the piles' order (Housekeeping last), each with its one word */
export const RAIL_GROUPS: readonly { id: WsGroupId; word: string; name: string }[] = [
  { id: "wait", word: "Waiting", name: "Agents are waiting" },
  { id: "nudge", word: "Nudges", name: "Nudges" },
  { id: "quiet", word: "Quiet", name: "Gone quiet" },
  { id: "yours", word: "Tasks", name: "Your tasks" },
  { id: "house", word: "Tidy", name: "Housekeeping" },
];

/** the groups the rail shows: only those with tasks, in RAIL_GROUPS' order */
export function railGroups(sections: readonly { id: string; tasks: WsTask[] }[]): { id: WsGroupId; word: string; name: string; tasks: WsTask[] }[] {
  const byId = new Map(sections.map((s) => [s.id, s.tasks]));
  return RAIL_GROUPS.map((g) => ({ ...g, tasks: byId.get(g.id) ?? [] })).filter((g) => g.tasks.length > 0);
}

const tasksWord = (n: number) => (n === 1 ? "1 task" : `${n} tasks`);

export interface RailProps {
  sections: readonly { id: string; tasks: WsTask[] }[];
  /** the row's own glyph, as the tray draws it, with `cls` added to its `.tws-av` */
  glyph: (t: WsTask, cls: string) => React.ReactNode;
  /** » : unfold and open the first task in the list (its key, so the locks know which row should open) */
  onUnfold: () => void;
  firstKey?: string | null;
  /** a group: open its first task */
  onOpen: (key: string) => void;
  expandIcon: React.ReactNode;
  startIcon: React.ReactNode;
  /** the group a pile or a disc on "Where to start" is lighting (arrival v1's lighting, now that no rows show) */
  lit?: string | null;
  /**
   * To-do journeys v1.2 · Phase 4 — THE SAME RAIL WHILE A TASK IS OPEN (below the breakpoint): » and a group open the
   * list over the desk (the opener is passed, for focus to come back to it); Start goes back to Where to start; the open
   * task's group is highlighted. Absent: the rail as Where to start draws it, unchanged.
   */
  desk?: { current: WsGroupId | null; expanded: boolean; onUnfold: (opener: HTMLElement) => void; onGroup: (id: WsGroupId, opener: HTMLElement) => void; onStart: () => void };
}

export const WsRail: React.FC<RailProps> = ({ sections, glyph, onUnfold, firstKey, onOpen, expandIcon, startIcon, lit, desk }) => (
  <aside className="tws-tray twr-rail" data-tws="tray" data-twr="rail" data-twr-mode={desk ? "desk" : "start"} aria-label="Your tasks">
    <button type="button" className="twr-b twr-ex" data-twr="unfold" data-twr-open={desk ? undefined : firstKey ?? undefined} aria-label="Open the list" title="Open the list"
      aria-expanded={desk ? desk.expanded : undefined} onClick={(e) => (desk ? desk.onUnfold(e.currentTarget) : onUnfold())}>{expandIcon}</button>
    <button type="button" className="twr-b" data-twr="start" data-on={desk ? undefined : ""} aria-current={desk ? undefined : "page"} aria-label="Where to start"
      onClick={desk ? desk.onStart : undefined}>
      <span className="twr-ic" aria-hidden="true">{startIcon}</span>Start
    </button>
    <hr className="twr-hr" aria-hidden="true" />
    {railGroups(sections).map((g) => (
      <button key={g.id} type="button" className="twr-b" data-twr-group={g.id} data-twr-open={desk ? undefined : g.tasks[0].key} data-quiet={g.id === "house" ? "" : undefined}
        data-lit={lit === g.id ? "" : undefined} data-on={desk && desk.current === g.id ? "" : undefined} aria-current={desk && desk.current === g.id ? "true" : undefined}
        aria-label={`${g.name}, ${tasksWord(g.tasks.length)}`} onClick={(e) => (desk ? desk.onGroup(g.id, e.currentTarget) : onOpen(g.tasks[0].key))}>
        <span className="twr-disc" aria-hidden="true">{glyph(g.tasks[0], "twr-av")}<em data-twr="count">{g.tasks.length}</em></span>
        <span data-twr="word">{g.word}</span>
      </button>
    ))}
  </aside>
);
