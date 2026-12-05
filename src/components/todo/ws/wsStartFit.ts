/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 — WHAT FITS the left column: everything; without "Then"; without the line too. Read and set before
 * paint, loaded and (v3.1) while its outline shows, so "Then" is not drawn loading where it will not be drawn loaded.
 *
 * To-do welcome v1 (Nick, 5 Dec: "Nothing is ever clipped and nothing scrolls"): below that, First up's reason line, then
 * the groups row. Each step keeps the ones before it (todoStart3.css). The greeting, the count line and First up's glyph,
 * title and Start never step aside.
 */
export const START_DROPS = ["then", "line", "reason", "groups"] as const;
export type StartDrop = (typeof START_DROPS)[number];

export function fitStart(root: HTMLElement): void {
  root.removeAttribute("data-tsv-drop");
  for (const d of START_DROPS) {
    if (root.scrollHeight <= root.clientHeight + 0.5) break;
    root.setAttribute("data-tsv-drop", d);
  }
}
