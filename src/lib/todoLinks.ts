/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tasks overview v1 (11 Dec) — HOW ANOTHER PAGE OPENS THE TO-DO LIST ON A GIVEN DESK.
 *
 *   · a task: the built one-shot key (`TODO_OPEN_TASK_KEY`, the Corkboard's and the search palette's way in), holding the
 *     task's key or its own task's id; the list reads it once its tasks are in and opens that task. A key that names
 *     nothing on the list opens nothing, and the list opens on its first task as it does on any arrival.
 *   · a pile: `?pile={id}` — there was no built way in for a pile; the list opens that pile's first task, then takes the
 *     parameter off the address.
 *   · "+ Add a task": the built `sa.todoCompose` key (the list opens its composer).
 *   · "Quick fill": the batch's own key, and `sa.todoQuickFill` so the list opens it as Quick fill does there (the table).
 */
import { TODO_OPEN_TASK_KEY } from "./corkboard";
import type { WsGroupId } from "./todoWs";

export const TODO_PATH = "/todo";
export const TODO_OVERVIEW_PATH = "/todo/overview";
export const PILE_PARAM = "pile";
export const TODO_COMPOSE_KEY = "sa.todoCompose";
export const TODO_QUICK_FILL_KEY = "sa.todoQuickFill";
/** the "Fill in what you sent" batch's key on the list (TodoWorkspace's Quick fill opens it) */
export const QUICK_FILL_TASK = "materials-batch";

const PILES: readonly WsGroupId[] = ["wait", "nudge", "quiet", "yours", "house"];
/** a `?pile=` value the list knows, else null */
export const pileOf = (v: string | null): WsGroupId | null => (v && (PILES as readonly string[]).includes(v) ? (v as WsGroupId) : null);

const put = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private mode: the list opens on its first task */ } };

/** where the list should open, and the one-shot keys that carry it */
export type TodoLink = { task: string } | { pile: WsGroupId } | { compose: true } | { quickFill: true };

/** the address to go to for a link, with its keys set first */
export function todoLinkTo(link: TodoLink): string {
  if ("task" in link) { put(TODO_OPEN_TASK_KEY, link.task); return TODO_PATH; }
  if ("pile" in link) return `${TODO_PATH}?${PILE_PARAM}=${encodeURIComponent(link.pile)}`;
  if ("compose" in link) { put(TODO_COMPOSE_KEY, "1"); return TODO_PATH; }
  put(TODO_OPEN_TASK_KEY, QUICK_FILL_TASK); put(TODO_QUICK_FILL_KEY, "1");
  return TODO_PATH;
}
