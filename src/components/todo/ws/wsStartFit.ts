/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 — WHAT FITS the left column: everything; without "Then"; without the line too. Read and set before
 * paint, loaded and (v3.1) while its outline shows, so "Then" is not drawn loading where it will not be drawn loaded.
 */
export function fitStart(root: HTMLElement): void {
  root.removeAttribute("data-tsv-drop");
  for (const d of ["then", "line"]) if (root.scrollHeight > root.clientHeight + 0.5) root.setAttribute("data-tsv-drop", d);
}
