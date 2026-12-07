/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7.2 — no colour step at the top of the sheet. Versions is the target: from the bottom of the tab bar
 * (the top of `#app-stage-scroll`, the sheet) down to the title, Query letters paints what Versions paints.
 *
 * The fault: `.ql7p > .mph { margin-top: 28px }` (v7) collapsed through the page root `.ql5p`, which has no top padding
 * and is not a formatting-context root, so the root (and its patterned paper) started 28px down the sheet and the bare
 * sheet colour showed above it. Versions' root is a grid item, which holds its first child's margin.
 *
 *   QL72-S  the background at 8, 24, 48 and 80px under the tab bar, at the left margin, the centre and the right
 *           margin, equals Versions' at the same points (1288x650, 1440x900).
 *   QL72-E  no horizontal edge: a one-pixel column down the centre, tab bar to title, has no colour change that
 *           Versions' column does not have at the same height.
 *   QL72-T  tab bar to the top of the title within 2px of Versions'.
 *   QL72-O  Versions, Comparable titles and the Query Centre match their baseline pixel for pixel (the sheet only, the
 *           sidebar and tab bar left out; antialiasing of Δ24 or less ignored and logged as `faint`).
 *   QL72-P  below 768 the phone page matches its baseline pixel for pixel.
 *
 * QL72_BASE=<dir> holds the baseline PNGs for O and P; with QL72_CAPTURE=1 those tests write it instead (run on the
 * bundle before the fix). QL72_SHOTS=<dir>: the top 300px of Query letters and Versions. QL72_BREAK=all (or a comma
 * list of strip, title, others) breaks each lock on purpose. Nothing here writes to the database.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { openRoute } from "./measure";

const BASE = process.env.QL72_BASE ?? "";
const CAPTURE = process.env.QL72_CAPTURE === "1";
const SHOTS = process.env.QL72_SHOTS ?? "";
const BREAK = process.env.QL72_BREAK ?? "";
const MS = "seed-ms-1";
const SIZES = [{ width: 1288, height: 650 }, { width: 1440, height: 900 }];
const DEPTHS = [8, 24, 48, 80];

const BREAKS: Record<string, string> = {
  strip: "@media (min-width: 768px) { .ql5p.ql7p.ql7p { display: block !important; } }", /* the margin collapses again */
  title: ".ql7p > .mph { margin-top: 40px !important; }",
  others: "#app-stage-scroll { padding-top: 2px !important; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");


async function open(page: Page, route: string, size: { width: number; height: number }, css: string) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, route, size);
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });
  await page.waitForTimeout(800);
}

/** the sheet's box and the visible page's title top, in viewport pixels */
const sheet = (page: Page) => page.evaluate(() => {
  const s = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
  const h = [...document.querySelectorAll(".mph-h")].find((e) => (e as HTMLElement).getClientRects().length) as HTMLElement | undefined;
  return { top: s.top, left: s.left, right: s.right, title: h ? h.getBoundingClientRect().top : NaN };
});

/** rgb at the given points, and a one-pixel column, read from a screenshot */
async function read(page: Page, png: Buffer, pts: [number, number][], col: { x: number; y0: number; y1: number }) {
  return page.evaluate(async ([src, p, c]) => {
    const i = await new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.src = src as string; });
    const cv = document.createElement("canvas"); cv.width = i.width; cv.height = i.height;
    const g = cv.getContext("2d")!; g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, i.width, i.height).data;
    const at = (x: number, y: number) => { const k = (Math.round(y) * i.width + Math.round(x)) * 4; return [d[k], d[k + 1], d[k + 2]]; };
    const cc = c as { x: number; y0: number; y1: number };
    const column: number[][] = [];
    for (let y = Math.ceil(cc.y0); y < Math.floor(cc.y1); y++) column.push(at(cc.x, y));
    return { pts: (p as [number, number][]).map(([x, y]) => at(x, y)), column };
  }, [`data:image/png;base64,${png.toString("base64")}`, pts, col] as const);
}

const rgb = (c: number[]) => `rgb(${c.join(",")})`;
const far = (a: number[], b: number[]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
const step = (col: number[][], y: number) => (y + 1 < col.length ? far(col[y], col[y + 1]) : 0);

/** pixels that differ inside the sheet (from x0, y0 on). `px` counts any difference over Δ24 (the three channels summed,
 *  as QL71-M2): text antialiasing differs by Δ1–3 between two runs of the same bundle, and a moved page is thousands of
 *  pixels at Δ>100. `faint` counts the rest, logged and not failed. */
async function pxDiff(page: Page, a: Buffer, b: Buffer, fromY = 0, fromX = 0) {
  return page.evaluate(async ([x, y, y0, x0]) => {
    const load = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [ia, ib] = await Promise.all([load(x as string), load(y as string)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { size: false, px: -1, of: 0, at: [] as string[] };
    const px = (i: HTMLImageElement) => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const da = px(ia), db = px(ib);
    let n = 0, faint = 0, of = 0; const at: string[] = [];
    for (let i = (y0 as number) * ia.width * 4; i < da.length; i += 4) {
      if ((i / 4) % ia.width < (x0 as number)) continue;
      of++;
      const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      if (d > 24) { n++; if (at.length < 8) at.push(`${(i / 4) % ia.width},${Math.floor(i / 4 / ia.width)} Δ${d}`); } else if (d > 0) faint++;
    }
    return { size: true, px: n, faint, of, at };
  }, [`data:image/png;base64,${a.toString("base64")}`, `data:image/png;base64,${b.toString("base64")}`, fromY, fromX] as const);
}

/* ══ S, E, T — Query letters against Versions, under the tab bar ══ */
for (const size of SIZES) {
  test(`QL72-S/E/T the top of the sheet matches Versions at ${size.width}x${size.height}`, async ({ page }) => {
    const take = async (route: string, css: string) => {
      await open(page, route, size, css);
      const s = await sheet(page);
      const png = await page.screenshot();
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/top-${route.split("/").pop()}-${size.width}x${size.height}.png`, await page.screenshot({ clip: { x: 0, y: 0, width: size.width, height: 300 } })); }
      return { s, png };
    };
    const v = await take("/manuscripts/versions", "");
    const l = await take("/materials/letters", broken("strip", "title"));
    const xs = { left: v.s.left + 24, centre: Math.round((v.s.left + v.s.right) / 2), right: v.s.right - 24 };
    const pts: [number, number][] = [];
    for (const d of DEPTHS) for (const x of Object.values(xs)) pts.push([x, v.s.top + d]);
    const y1 = Math.min(v.s.title, l.s.title);
    const col = { x: xs.centre, y0: v.s.top, y1 };
    const rv = await read(page, v.png, pts, col);
    const rl = await read(page, l.png, pts, col);

    /* S — the samples */
    const table = DEPTHS.map((d, i) => ({ depth: d, ...Object.fromEntries(Object.keys(xs).flatMap((k, j) => [[`letters-${k}`, rgb(rl.pts[i * 3 + j])], [`versions-${k}`, rgb(rv.pts[i * 3 + j])]])) }));
    console.log(`[QL72-S ${size.width}]`, JSON.stringify({ sheetTop: v.s.top, lettersSheetTop: l.s.top, xs, table }));
    const worst = Math.max(...rl.pts.map((c, i) => far(c, rv.pts[i])));
    expect.soft(l.s.top).toBe(v.s.top);
    expect.soft(worst, "the background under the tab bar differs from Versions'").toBeLessThanOrEqual(2);

    /* E — no edge Versions does not also have */
    const extra: string[] = [];
    for (let y = 0; y < rl.column.length; y++) if (step(rl.column, y) > step(rv.column, y) + 3) extra.push(`${Math.round(col.y0) + y}: ${rgb(rl.column[y])}→${rgb(rl.column[y + 1])} (versions ${rgb(rv.column[y])}→${rgb(rv.column[y + 1])})`);
    console.log(`[QL72-E ${size.width}]`, JSON.stringify({ rows: rl.column.length, extra }));
    expect.soft(rl.column.length).toBeGreaterThan(20);
    expect.soft(extra, "a colour edge on Query letters that Versions does not have").toEqual([]);

    /* T — tab bar to title */
    const tv = v.s.title - v.s.top, tl = l.s.title - l.s.top;
    console.log(`[QL72-T ${size.width}]`, JSON.stringify({ versions: tv, letters: tl }));
    expect.soft(Number.isFinite(tv) && Number.isFinite(tl)).toBe(true);
    expect.soft(Math.abs(tl - tv), "tab bar to title, against Versions").toBeLessThanOrEqual(2);
  });
}

/* ══ O — the other pages are untouched ══ */
for (const size of SIZES) {
  for (const [name, route] of [["versions", "/manuscripts/versions"], ["comps", "/manuscripts/comps"], ["qc", "/queries"]] as const) {
    test(`QL72-O ${name} matches its baseline at ${size.width}x${size.height}`, async ({ page }) => {
      test.skip(!BASE, "QL72_BASE only");
      await open(page, route, size, broken("others"));
      await page.waitForTimeout(1700);
      const sh = await sheet(page);
      const top = Math.ceil(sh.top);
      const now = await page.screenshot();
      const f = `${BASE}/${name}-${size.width}.png`;
      if (CAPTURE) { mkdirSync(BASE, { recursive: true }); writeFileSync(f, now); return; }
      const diff = await pxDiff(page, readFileSync(f), now, top, Math.ceil(sh.left));
      console.log(`[QL72-O ${name} ${size.width}]`, JSON.stringify(diff));
      if (SHOTS && diff.px) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/o-${name}-${size.width}-now.png`, now); }
      expect(diff.size).toBe(true);
      expect(diff.of).toBeGreaterThan(300_000);
      expect(diff.px).toBe(0);
    });
  }
}

/* ══ P — the phone page is untouched ══ */
test("QL72-P the phone page matches its baseline (390x844)", async ({ page }) => {
  test.skip(!BASE, "QL72_BASE only");
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, "/materials/letters", SIZES[1]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/materials/letters");
  if (broken("others")) await page.addStyleTag({ content: broken("others") + " .ql7p { padding-top: 2px !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(3000);
  const now = await page.screenshot();
  const f = `${BASE}/phone-390.png`;
  if (CAPTURE) { mkdirSync(BASE, { recursive: true }); writeFileSync(f, now); return; }
  expect(existsSync(f)).toBe(true);
  const diff = await pxDiff(page, readFileSync(f), now);
  console.log("[QL72-P]", JSON.stringify(diff));
  expect(diff.size).toBe(true);
  expect(diff.of).toBeGreaterThan(300_000);
  expect(diff.px).toBe(0);
});
