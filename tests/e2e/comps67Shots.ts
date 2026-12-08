/**
 * Comparable titles v67 — R12's subject: Query letters, Versions and Submission packages, shot the same way before
 * (Step 0, reports/comps-v67/step0/) and after the build, so "must not move by a pixel" is a pixel comparison and not a
 * reading of the code. A copy of v61's shooter (comps61Shots.ts, which Versions v12 cut down to Query letters) with the
 * three pages; v61's own file is left as it is for its own lock.
 *
 * Each page is shot at the top of its scroller and at the foot, at the four widths, on the v46 fixture's manuscript,
 * with the explainer cards open (their closed state cleared) and motion killed (openRoute).
 * ⚠️ THE RAIL IS NOT THE PAGE: two runs of the same build differ by ~40 px in the rail's icons, so `sheetDiff` compares
 *    from the sheet's left edge (the rail is 80 wide at every width measured) and leaves the rail out.
 * ⚠️ NOR IS THE BETA BANNER (42 high, the shell's): one v61 run saw its text row differ with the page identical; the
 *    comparison starts under it.
 */
import type { Page } from "@playwright/test";
import { KEY, MS } from "./comps46Lib";
import { COLLAPSE_KEY } from "./shellV3Lib";
import { openRoute } from "./measure";

export const SHOT_SIZES = [1680, 1440, 1288, 1100].map((width) => ({ width, height: 900 }));
export const SHOT_PAGES = [
  { name: "letters", route: "/materials/letters", root: '[data-ql="page"]' },
  { name: "versions", route: "/manuscripts/versions", root: '[data-vv2="page"]' },
  { name: "packages", route: "/manuscripts/packages", root: '[data-pk62="page"]' },
] as const;

export async function prepShots(page: Page) {
  await page.addInitScript(([k, v, ck]) => {
    try {
      localStorage.setItem(k, v); localStorage.setItem(ck, "0");
      for (const g of ["contacts", "queries", "manuscripts", "comps"]) localStorage.setItem(`sa.guide.${g}`, "1");
      for (const x of Object.keys(localStorage)) if (/^sa\.explainer\./.test(x)) localStorage.removeItem(x);
    } catch { /* */ }
  }, [KEY, MS, COLLAPSE_KEY]);
}

/** open one page and return its two shots (top, foot) as PNG buffers; null when its root never shows */
export async function shootPage(page: Page, p: (typeof SHOT_PAGES)[number], vp: { width: number; height: number }, before?: () => Promise<void>) {
  await openRoute(page, p.route, vp);
  const ok = await page.locator(`${p.root}:visible`).first().waitFor({ timeout: 30_000 }).then(() => true, () => false);
  if (!ok) return null;
  await page.evaluate(async () => { await document.fonts.ready; });
  /* the persistent cache paints the last state first: wait until the page's text has held for 2 s */
  await page.waitForFunction((sel) => {
    const w = window as any; const r = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.offsetHeight > 0);
    if (!r) return false; const t = r.innerText, now = Date.now();
    if (t !== w.__shSig) { w.__shSig = t; w.__shAt = now; return false; }
    return now - w.__shAt > 2000;
  }, p.root, { timeout: 30_000, polling: 250 }).catch(() => undefined);
  const scroll = (to: "top" | "foot") => page.evaluate(([sel, where]) => {
    const r = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.offsetHeight > 0);
    /* the nearest ancestor that scrolls (the workspace's scroller at most widths; another at 1100) */
    let sc: HTMLElement | null = r?.parentElement ?? null;
    while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    (sc ?? document.scrollingElement as HTMLElement).scrollTop = where === "top" ? 0 : 1e7;
  }, [p.root, to] as const);
  if (before) await before(); /* P3's red-before proof: its mutation, applied to the page it shoots */
  await scroll("top"); await page.waitForTimeout(400);
  const top = await page.screenshot();
  await scroll("foot"); await page.waitForTimeout(400);
  const foot = await page.screenshot();
  await scroll("top");
  return { top, foot };
}

/** pixels that differ between two shots, right of the rail (x ≥ `from`) and under the beta banner (y ≥ `top`), with their box */
export function sheetDiff(PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } }, a: Buffer, b: Buffer, from = 80, top = 42) {
  const x = PNG.sync.read(a), y = PNG.sync.read(b);
  if (x.width !== y.width || x.height !== y.height) return { n: -1, box: null as number[] | null };
  let n = 0; const box = [1e9, 1e9, -1, -1];
  for (let j = top; j < x.height; j++) for (let i = from; i < x.width; i++) {
    const k = (j * x.width + i) * 4;
    if (x.data[k] !== y.data[k] || x.data[k + 1] !== y.data[k + 1] || x.data[k + 2] !== y.data[k + 2]) {
      n++; box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j);
    }
  }
  return { n, box: n ? box : null };
}
