/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do welcome v1 · Phase 2 (design-refs/todo-welcome-v1/, the mock's `.wel` and `.cardwrap`) — THE MENTOR STEPS BACK AND
 * THE CARD COMES IN. While nothing is open the paper column holds the Mentor alone; once a task is open it holds the
 * task's preview card, mounted only then. Crossing between the two, `leavePaper` (before the change) takes a still of the
 * paper column's content and lays it, unhooked and inert, over the same place in the desk column (`[data-tws="desk-col"]`,
 * which is never remounted: a task other than the first has its own desk element); `arrivePaper` (after it) plays both:
 *   · to a task: the Mentor fades and settles back (opacity 0, 14px down, scale .97, 350ms) while the card comes in from
 *     the lower right (from 60px across and 22px down, turned 6°, to its resting angle; 450ms, cubic-bezier(.2,.8,.2,1));
 *   · back to Where to start: the reverse — the card goes out to the lower right, the Mentor rises into place.
 * Nothing at all under reduced motion: the two simply swap. The still is placed from the column's RIGHT edge, which stays
 * put while the list folds or unfolds beside it.
 */
export const MENTOR_MS = 350;
export const CARD_MS = 450;
const EASE = "cubic-bezier(.2,.8,.2,1)";
/** the card's own resting turn (todoWs57.css's preview tilt) is on an element inside the column, so 6° in all is 4.4° more */
const CARD_FROM = "translate(60px, 22px) rotate(4.4deg)";
const MENTOR_OFF = "translateY(14px) scale(.97)";

export interface LeftPaper { ghost: HTMLElement; host: HTMLElement; was: "mentor" | "card" }

const paperIn = (root: HTMLElement | null): HTMLElement | null =>
  [...(root?.querySelectorAll<HTMLElement>('[data-tws="desk-col"] > [data-tws="desk"] .tws-wp') ?? [])].find((e) => e.getBoundingClientRect().width > 0) ?? null;

export function leavePaper(root: HTMLElement | null): LeftPaper | null {
  const wp = paperIn(root), host = root?.querySelector<HTMLElement>('[data-tws="desk-col"]') ?? null;
  if (!wp || !host || typeof wp.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  host.querySelectorAll(":scope > .twm-ghost").forEach((e) => e.remove());
  const r = wp.getBoundingClientRect(), h = host.getBoundingClientRect();
  const ghost = wp.cloneNode(true) as HTMLElement;
  ghost.className = `${wp.className} twm-ghost`;
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  for (const e of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) {
    e.removeAttribute("id");
    for (const a of [...e.attributes]) if (/^data-(tws|twa|twm|tj|tsv)(-|$)/.test(a.name)) e.removeAttribute(a.name);
  }
  Object.assign(ghost.style, { position: "absolute", zIndex: "3", pointerEvents: "none", background: "transparent", boxShadow: "none",
    top: `${r.top - h.top}px`, right: `${h.right - r.right}px`, width: `${r.width}px`, height: `${r.height}px` });
  host.appendChild(ghost);
  /* if the change never comes, the still does not stay */
  window.setTimeout(() => ghost.remove(), CARD_MS * 3);
  return { ghost, host, was: wp.classList.contains("twm-paper") ? "mentor" : "card" };
}

export function arrivePaper({ ghost, host, was }: LeftPaper, root: HTMLElement | null): void {
  const wp = paperIn(root);
  const nowMentor = !!wp?.classList.contains("twm-paper");
  /* nothing crossed (a task to a task, or the column is gone): no swap to play */
  if (!ghost.isConnected || !host.isConnected || !wp || nowMentor === (was === "mentor")) { ghost.remove(); return; }
  const gone = () => ghost.remove();
  const art = (e: HTMLElement) => e.querySelector<HTMLElement>(":scope > .twm-art");
  const card = (e: HTMLElement) => e.firstElementChild as HTMLElement | null;
  if (was === "mentor") {
    const m = art(ghost), c = card(wp);
    (m ?? ghost).animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: MENTOR_OFF }], { duration: MENTOR_MS, easing: "ease", fill: "forwards" }).finished.then(gone, gone);
    c?.animate([{ opacity: 0.3, transform: CARD_FROM }, { opacity: 1, transform: "none" }], { duration: CARD_MS, easing: EASE });
  } else {
    const c = card(ghost), m = art(wp);
    (c ?? ghost).animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: CARD_FROM }], { duration: CARD_MS, easing: EASE, fill: "forwards" }).finished.then(gone, gone);
    m?.animate([{ opacity: 0, transform: MENTOR_OFF }, { opacity: 1, transform: "none" }], { duration: MENTOR_MS, easing: "ease" });
  }
}
