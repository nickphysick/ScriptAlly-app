/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 · Phase 1 — FOR THE RENDERED-PAGE SPECS. On arrival the list is a rail (no rows are drawn until a task
 * is open), so a spec that reads rows first opens a task, as the writer would, through the visit's memory.
 *   · `firstTaskKey`: the tray's first row if the tray is drawn, else the task Start opens (`data-twa-open`), else the
 *     rail's » (`data-twr-open`) — all three are the first task in the tray's order (order[0]).
 *   · `rowKeyByTitle`: the list opened on the first task, then the row whose title matches.
 */
import { rememberTodoTask } from "../../../lib/todoArrival";

export function firstTaskKey(html: string): string | null {
  return /data-tws-row="([^"]+)"/.exec(html)?.[1] ?? /data-twa-open="([^"]+)"/.exec(html)?.[1] ?? /data-twr-open="([^"]+)"/.exec(html)?.[1] ?? null;
}

/** render with the first task open (the list drawn), and return that html */
export function withListOpen(render: () => string, scope: string): string {
  const k = firstTaskKey(render());
  if (k) rememberTodoTask(scope, k);
  return render();
}

/** the key of the row titled `title`, read off the list once it is drawn */
export function rowKeyByTitle(render: () => string, scope: string, title: string): string | null {
  const html = withListOpen(render, scope);
  return [...html.matchAll(/data-tws-row="([^"]+)"[^>]*title="([^"]+)"/g)].find((m) => m[2] === title)?.[1] ?? null;
}
