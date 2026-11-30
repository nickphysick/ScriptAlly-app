/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 · Phase 5 — START WITHOUT A JUMP. Where to start and its first task's desk are one desk: opening
 * it changes the words, and this moves them. `leaveColumn` (before the change) takes a still of the left column and lays it
 * over the column; `arriveColumn` (after it) fades the still out and the new content in, and carries the headline from the
 * size and place it had to the ones it has. 200ms; nothing at all under reduced motion. Only the left column: the card
 * beside it is never touched.
 */
export const START_MS = 200;
/** `h` is its size: the type size of words (their box grows where they wrap), the height of the picture */
type Box = { l: number; t: number; h: number };
export interface LeftColumn { ghost: HTMLElement; col: HTMLElement; h2: Box | null; img: Box | null }

const boxIn = (col: HTMLElement, s: string): Box | null => {
  const e = col.querySelector<HTMLElement>(s);
  if (!e) return null;
  const r = e.getBoundingClientRect(), c = col.getBoundingClientRect();
  return { l: r.left - c.left, t: r.top - c.top, h: e.tagName === "IMG" ? r.height : parseFloat(getComputedStyle(e).fontSize) };
};
/* ⚠️ the column's OWN questions: React puts the new content after the still, so a plain descendant search finds the still's */
const H2 = ":scope > .tws-wq .twn2-ctx h2", IMG = ":scope > .tws-wq .twn2-ctx img";
/** the hooks the page and the locks read: a still carries none of them, except the ones its own styles need */
const HOOKS = /^data-(tws|twa|twn|tj|tjh|tsv)(-|$)/;
const STYLED = new Set(["data-tj-kind", "data-tsv-drop", "data-tws58-stage"]);

export function leaveColumn(root: HTMLElement | null): LeftColumn | null {
  const col = [...(root?.querySelectorAll<HTMLElement>('[data-tws="desk"] > .tws-wbody > .tws-wcol') ?? [])].find((e) => e.getBoundingClientRect().width > 0);
  if (!col || typeof col.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  col.querySelectorAll(":scope > .tsv-ghost").forEach((e) => e.remove());
  const ghost = col.cloneNode(true) as HTMLElement;
  ghost.classList.add("tsv-ghost");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  /* its content keeps its width, cut at the column's edge as the list unfolds: it never crosses the card */
  for (const e of [...ghost.children] as HTMLElement[]) e.style.width = `${col.offsetWidth}px`;
  for (const e of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) {
    e.removeAttribute("id");
    for (const a of [...e.attributes]) if (HOOKS.test(a.name) && !STYLED.has(a.name)) e.removeAttribute(a.name);
  }
  const out = { ghost, col, h2: boxIn(col, H2), img: boxIn(col, IMG) };
  const was = col.querySelector<HTMLElement>(":scope > .tws-wq")?.scrollTop ?? 0;
  col.appendChild(ghost);
  const q = ghost.querySelector<HTMLElement>(":scope > .tws-wq");
  if (q) q.scrollTop = was;
  /* if the change never comes, the still does not stay */
  window.setTimeout(() => ghost.remove(), START_MS * 5);
  return out;
}

export function arriveColumn({ ghost, col, h2, img }: LeftColumn): void {
  if (!col.isConnected || !ghost.isConnected) { ghost.remove(); return; }
  const t: KeyframeAnimationOptions = { duration: START_MS, easing: "ease-out" };
  const gone = () => ghost.remove();
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { ...t, fill: "forwards" }).finished.then(gone, gone);
  const desk = col.querySelector<HTMLElement>(":scope > .tws-wq")?.firstElementChild;
  const fade = (e: Element) => { e.animate([{ opacity: 0 }, { opacity: 1 }], t); };
  for (const e of desk ? [...desk.children] : []) {
    if (!e.classList.contains("twn2-ctx")) { fade(e); continue; }
    e.querySelectorAll("p").forEach(fade);
    for (const [s, was] of [["h2", h2], ["img", img]] as const) {
      const el = e.querySelector<HTMLElement>(s), now = boxIn(col, s === "h2" ? H2 : IMG);
      if (!el || !was || !now || !now.h) continue;
      /* the list is still at its old width beside it: the headline does not wrap and unwrap while that moves */
      if (s === "h2") { el.style.whiteSpace = "nowrap"; window.setTimeout(() => { el.style.whiteSpace = ""; }, START_MS * 2); }
      const from = `translate(${was.l - now.l}px, ${was.t - now.t}px) scale(${was.h / now.h})`;
      el.animate([{ transformOrigin: "0 0", transform: from }, { transformOrigin: "0 0", transform: "none" }], t);
    }
  }
  const foot = col.querySelector(":scope > .tws-wf");
  if (foot) fade(foot);
}
