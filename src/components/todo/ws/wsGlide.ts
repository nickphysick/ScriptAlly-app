/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.2.2 — WHAT THE DESK SCROLLS FOR THE WRITER. Two scrollers and one movement:
 *   · `useStepInView` — the questions column, so the open step is wholly in view when a step opens or the desk advances;
 *   · `placePage` — the page (1459px and up), the workspace into view when a task opens, and on the way back from one;
 *   · `holdPage` (To-do Where to start v3.1) — the page on arrival: the workspace in view at once, and kept there while the
 *     page settles round it (the tasks landing, fonts), until the writer scrolls.
 * A movement gives way to the writer's own scroll, and is instant under reduced motion. Neither ever runs on a redraw.
 */
import { useEffect } from "react";

const STEP_MS = 200;
const PAGE_MS = 250;
/** a scroll the writer made this recently is theirs: nothing starts over it */
const OWN_SCROLL_MS = 400;
/** how long after a step opens its place is kept while the desk around it settles (the fold, the compact mode) */
const SETTLE_MS = 700;
const SCROLL_KEYS = new Set(["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown", " "]);

const still = () => typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** one movement of `sc` to `to()` (read every frame, so a target that is still settling is followed); returns its stop */
export function glide(sc: HTMLElement, to: () => number, ms: number): () => void {
  const end = () => Math.max(0, Math.min(to(), sc.scrollHeight - sc.clientHeight));
  if (still()) { sc.scrollTop = end(); return () => {}; }
  const from = sc.scrollTop;
  let t0: number | null = null, raf = 0, on = true;
  const stop = () => {
    if (!on) return;
    on = false;
    cancelAnimationFrame(raf);
    sc.removeEventListener("wheel", stop); sc.removeEventListener("touchmove", stop); sc.removeEventListener("pointerdown", bar);
    window.removeEventListener("keydown", key);
  };
  const bar = (e: PointerEvent) => { if (e.target === sc) stop(); };
  const key = (e: KeyboardEvent) => { if (SCROLL_KEYS.has(e.key)) stop(); };
  const step = (now: number) => {
    if (!on) return;
    t0 ??= now;
    const p = Math.min(1, (now - t0) / ms);
    sc.scrollTop = from + (end() - from) * (1 - (1 - p) ** 3);
    if (p < 1) raf = requestAnimationFrame(step); else stop();
  };
  sc.addEventListener("wheel", stop, { passive: true }); sc.addEventListener("touchmove", stop, { passive: true }); sc.addEventListener("pointerdown", bar);
  window.addEventListener("keydown", key);
  raf = requestAnimationFrame(step);
  return stop;
}

/** where a column must be scrolled for a step to be wholly in view, or null where it already is. A step taller than the
 *  column shows its top. `top` and `bottom` are in the column's own content. */
export function stepTarget(top: number, bottom: number, scroll: number, view: number): number | null {
  if (top >= scroll - 0.5 && bottom <= scroll + view + 0.5) return null;
  if (top < scroll || bottom - top > view) return Math.max(0, top - Math.max(0, Math.min(8, view - (bottom - top))));
  return bottom - view + Math.max(0, Math.min(8, view - (bottom - top)));
}

const NOT_TEXT = new Set(["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image"]);
const typing = () => {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.tagName === "TEXTAREA" || el.isContentEditable || (el.tagName === "INPUT" && !NOT_TEXT.has((el as HTMLInputElement).type)));
};
/** the open step: the one being asked, else the last (it stays drawn open once answered), else the own task's slip */
const openStep = (col: HTMLElement): HTMLElement | null =>
  col.querySelector<HTMLElement>('.twn2-stp[data-st="on"]') ?? [...col.querySelectorAll<HTMLElement>(".twn2-stp")].pop() ?? col.querySelector<HTMLElement>('[data-tj="slip"]');

export function useStepInView(col: HTMLElement | null): void {
  useEffect(() => {
    if (!col) return undefined;
    let was: string | null = null, until = 0, theirs = -Infinity, opened = -Infinity, timer = 0, off = () => {};
    const target = () => {
      const s = openStep(col);
      if (!s) return null;
      const y = col.scrollTop - col.getBoundingClientRect().top - col.clientTop, r = s.getBoundingClientRect();
      return stepTarget(r.top + y, r.bottom + y, col.scrollTop, col.clientHeight);
    };
    const reveal = () => {
      timer = 0;
      if (typing() || performance.now() - theirs < OWN_SCROLL_MS || theirs > opened) return;
      const want = target();
      if (want === null) return;
      off();
      off = glide(col, () => want, STEP_MS);
    };
    const later = (ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(reveal, ms); };
    const look = () => {
      const s = openStep(col);
      const now = s ? `${s.dataset.tjStep ?? s.dataset.twnStep ?? "slip"}:${s.dataset.st ?? ""}` : "";
      if (now === was) return;
      const first = was === null;
      was = now;
      if (!now) return;
      opened = performance.now(); until = opened + SETTLE_MS;
      /* a desk that has just opened waits for its column to stop changing (the fold below 1459 grows it) */
      if (first) later(90); else reveal();
    };
    const settling = () => { if (performance.now() < until) later(90); };
    const loaded = () => { if (theirs < opened) later(30); };
    const mine = () => { theirs = performance.now(); off(); };
    const key = (e: KeyboardEvent) => { if (SCROLL_KEYS.has(e.key) && col.contains(e.target as Node)) mine(); };
    const bar = (e: PointerEvent) => { if (e.target === col) mine(); };
    look();
    const mo = new MutationObserver(look);
    mo.observe(col, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-st"] });
    const ro = new ResizeObserver(settling);
    ro.observe(col);
    for (const c of [...col.children]) ro.observe(c);
    col.addEventListener("load", loaded, true);
    col.addEventListener("wheel", mine, { passive: true }); col.addEventListener("touchmove", mine, { passive: true });
    col.addEventListener("pointerdown", bar); col.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(timer); off(); mo.disconnect(); ro.disconnect();
      col.removeEventListener("load", loaded, true);
      col.removeEventListener("wheel", mine); col.removeEventListener("touchmove", mine);
      col.removeEventListener("pointerdown", bar); col.removeEventListener("keydown", key);
    };
  }, [col]);
}

/** the page, once the change has been drawn: the workspace into view, unless it already is */
let stopPage = () => {};
export function placePage(root: HTMLElement | null): void {
  requestAnimationFrame(() => {
    const sc = root?.querySelector<HTMLElement>(".wpg-scroll");
    const ws = sc?.querySelector<HTMLElement>('[data-tws="workspace"]');
    if (!sc || !ws || !sc.clientHeight) return;
    stopPage();
    const s = sc.getBoundingClientRect(), w = ws.getBoundingClientRect();
    if (w.top >= s.top - 0.5 && w.bottom <= s.top + sc.clientHeight + 0.5) return;
    stopPage = glide(sc, () => sc.scrollHeight, PAGE_MS);
  });
}

/**
 * v3.1 — arrival: the page at its end (the workspace wholly in view) now, and again whenever its size changes, so the tasks
 * landing in it leave it where it is. `theirs` is called once when the writer scrolls; the hold is over. Returns its stop.
 * ⚠️ A page not shown yet has no height: its first real size is what places it.
 */
export function holdPage(root: HTMLElement | null, theirs: () => void): () => void {
  const sc = root?.querySelector<HTMLElement>(".wpg-scroll");
  if (!sc || typeof ResizeObserver === "undefined") return () => {};
  stopPage();
  const put = () => { if (sc.clientHeight) sc.scrollTop = sc.scrollHeight; };
  const ro = new ResizeObserver(put);
  const stop = () => {
    ro.disconnect();
    sc.removeEventListener("wheel", mine); sc.removeEventListener("touchmove", mine); sc.removeEventListener("pointerdown", bar);
    window.removeEventListener("keydown", key);
  };
  const mine = () => { stop(); theirs(); };
  const bar = (e: PointerEvent) => { if (e.target === sc) mine(); };
  const key = (e: KeyboardEvent) => { if (SCROLL_KEYS.has(e.key)) mine(); };
  put();
  ro.observe(sc);
  for (const c of [...sc.children]) ro.observe(c);
  sc.addEventListener("wheel", mine, { passive: true }); sc.addEventListener("touchmove", mine, { passive: true }); sc.addEventListener("pointerdown", bar);
  window.addEventListener("keydown", key);
  return stop;
}
