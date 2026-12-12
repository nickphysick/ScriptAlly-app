/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MSV32 — Manuscript v32, The book as tiles (design-refs/materials-four-tabs-v10), on the emulator harness at 1100, 1288
 * and 1680.
 *   npm run e2e:emu -- tests/e2e/manuscriptV32.measure.ts --project=measure --workers=1
 *
 *   T  tile order and spans (12 columns, 20px gaps): Identity 8 + Status 4, Logline 12, Elevator pitch 8 + Book details 4
 *      from 1280; every tile the full row below 1280, in the same order
 *   L  the Identity and Status tiles end level; the Logline tile spans the full width; the details tile is no taller than
 *      its content; nothing overflows its tile (every width, 1100 included)
 *   C  Copy and Edit on the logline and the pitch: Copy puts the text on the clipboard and says Copied; Edit opens the
 *      details drawer, and Escape closes it (no save, so nothing to undo)
 *   E  the empty states (cv25-ms-empty: no logline, no pitch, no queries) show their links
 * The book is vv7-ms, its logline and pitch set with ms29Fixture and put back in afterAll (no harness book has a pitch).
 * Readings go to reports/manuscript-v32/readings.json, screenshots to reports/manuscript-v32/shots/.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(600_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const DIR = resolve(REPO, "reports/manuscript-v32");
mkdirSync(`${DIR}/shots`, { recursive: true });
const WIDTHS = [1100, 1288, 1680];
const HEIGHT = 900;
const out: Record<string, unknown> = {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
const near = (a: number | null | undefined, b: number | null | undefined, tol = 0.5) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= tol;

const BOOK = "vv7-ms", EMPTY = "cv25-ms-empty";
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
const fx = (...a: string[]) => execFileSync("node", ["tests/e2e/ms29Fixture.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
const KEYS = ["logline", "elevatorPitch"];
const FIELDS = {
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea before his sister finds out he took them.",
  elevatorPitch: "It’s a road trip with an urn. Murphy steals his father’s ashes on the morning of the funeral to scatter them where the old man actually wanted, and has one day, one ferry and one very determined sister between him and Holyhead.",
};
let was: Record<string, unknown> = {};
test.beforeAll(() => {
  console.log(emu("seed"));
  was = JSON.parse(fx("--get", BOOK));
  fx("--set", BOOK, JSON.stringify(FIELDS));
});
test.afterAll(() => {
  fx("--set", BOOK, JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, k in was ? was[k] : "__delete__"]))));
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MSV32] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

const PAGE = '[data-ms30="page"]';
async function open(page: Page, ms: string, width: number) {
  await page.addInitScript((m) => {
    try { localStorage.setItem("scriptally_active_manuscript_id", m as string); sessionStorage.setItem("sa.guide.autoOpened", "1"); } catch { /* */ }
  }, ms);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, "/manuscripts", { width, height: HEIGHT });
  await page.locator(`${PAGE}:visible [data-ms32="tiles"]`).first().waitFor({ state: "visible", timeout: 60_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1200);
}
/** the tiles' boxes (window px), the grid's, and every overflow found inside a tile */
const readTiles = (page: Page) => page.evaluate(() => {
  const pg = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
  const sc = pg.closest<HTMLElement>(".wpg-scroll"); if (sc) sc.scrollTop = 0;
  const q = (n: number) => Math.round(n * 10) / 10;
  const grid = pg.querySelector<HTMLElement>('[data-ms32="tiles"]')!;
  const g = grid.getBoundingClientRect();
  const tiles = [...grid.children].map((el) => {
    const e = el as HTMLElement, r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    /* the tile's own content bottom: the lowest child box */
    const kids = [...e.children].map((c) => c.getBoundingClientRect()).filter((b) => b.height > 0);
    const over: string[] = [];
    for (const d of e.querySelectorAll<HTMLElement>("*")) {
      const b = d.getBoundingClientRect(); if (b.width === 0 || b.height === 0) continue;
      if (b.left < r.left - 0.5 || b.right > r.right + 0.5 || b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5) over.push(`${d.tagName.toLowerCase()}.${(d.className || "").toString().split(" ")[0]}`);
    }
    if (e.scrollWidth > e.clientWidth + 1) over.push("scrollWidth");
    return {
      key: e.getAttribute("data-ms32"), l: q(r.left), r: q(r.right), t: q(r.top), b: q(r.bottom), w: q(r.width), h: q(r.height),
      contentB: kids.length ? q(Math.max(...kids.map((k) => k.bottom))) : null, padB: parseFloat(cs.paddingBottom), alignSelf: cs.alignSelf,
      bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, pad: cs.padding, shadow: cs.boxShadow, over,
    };
  });
  return { grid: { l: q(g.left), r: q(g.right), w: q(g.width), gap: getComputedStyle(grid).columnGap, cols: getComputedStyle(grid).gridTemplateColumns.split(" ").length }, tiles };
});

for (const w of WIDTHS) {
  test(`MSV32 the tiles @${w}`, async ({ page }) => {
    const k = `@${w}`;
    await open(page, BOOK, w);
    const R = await readTiles(page);
    out[`tiles${k}`] = R;
    const T = Object.fromEntries(R.tiles.map((t) => [t.key, t]));
    const { grid } = R;
    check(`T five tiles in order ${k}`, JSON.stringify(R.tiles.map((t) => t.key)) === JSON.stringify(["identity", "status", "logline", "pitch", "details"]), R.tiles.map((t) => t.key));
    check(`T 12 columns, 20px gaps ${k}`, grid.cols === 12 && grid.gap === "20px", grid);
    const col = (grid.w - 11 * 20) / 12, span = (n: number) => n * col + (n - 1) * 20;
    if (w >= 1280) {
      check(`T Identity 8 columns, from the grid's left ${k}`, near(T.identity.w, span(8), 1) && near(T.identity.l, grid.l), [T.identity.w, span(8)]);
      check(`T Status 4 columns, to the grid's right, beside Identity ${k}`, near(T.status.w, span(4), 1) && near(T.status.r, grid.r) && near(T.status.t, T.identity.t), [T.status.w, span(4)]);
      check(`T Elevator pitch 8 columns, Book details 4, one row ${k}`, near(T.pitch.w, span(8), 1) && near(T.details.w, span(4), 1) && near(T.pitch.t, T.details.t) && near(T.details.r, grid.r), [T.pitch.w, T.details.w]);
      check(`L Identity and Status end level ${k}`, near(T.identity.b, T.status.b), [T.identity.b, T.status.b]);
    } else {
      check(`T below 1280 every tile the full row, stacked in order ${k}`, R.tiles.every((t, i) => near(t.l, grid.l) && near(t.r, grid.r) && (i === 0 || t.t >= R.tiles[i - 1].b + 19.5)), R.tiles.map((t) => [t.key, t.l, t.r, t.t, t.b]));
    }
    check(`L the Logline tile spans the full width ${k}`, near(T.logline.l, grid.l) && near(T.logline.r, grid.r), [T.logline.l, T.logline.r, grid]);
    check(`L the details tile is no taller than its content ${k}`, T.details.alignSelf === "start" && T.details.contentB !== null && near(T.details.b - T.details.padB, T.details.contentB, 1), T.details);
    check(`L nothing overflows its tile ${k}`, R.tiles.every((t) => t.over.length === 0), R.tiles.filter((t) => t.over.length).map((t) => [t.key, t.over.slice(0, 6)]));
    check(`T the tiles: white (Identity sand, no shadow), radius 20, 26/28, the ring ${k}`,
      R.tiles.every((t) => t.radius === "20px" && t.pad === "26px 28px") && T.identity.bg === "rgb(239, 230, 216)" && T.identity.shadow === "none"
        && ["status", "logline", "pitch", "details"].every((x) => T[x].bg === "rgb(255, 255, 255)" && /rgba\(28, 19, 15, 0\.07\) 0px 0px 0px 1px/.test(T[x].shadow)), R.tiles.map((t) => [t.key, t.bg, t.radius, t.pad, t.shadow]));

    /* the faces and the quiet buttons */
    const f = await page.evaluate(() => {
      const pg = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const cs = (s: string) => { const e = pg.querySelector<HTMLElement>(s); if (!e) return null; const c = getComputedStyle(e); return { font: `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily.split(",")[0].replace(/"/g, "")}`, color: c.color, h: Math.round(e.getBoundingClientRect().height), w: Math.round(e.getBoundingClientRect().width), pad: c.padding, radius: c.borderTopLeftRadius, bg: c.backgroundColor }; };
      return { title: cs('[data-ms32="title"]'), by: cs('[data-ms32="by"]'), n: cs('[data-ms32="queries-n"]'), cover: cs('[data-ms32="cover"]'), q: cs('[data-ms32="logline-text"]'), art: cs('[data-ms32="logline-art"]'),
        rd: cs('[data-ms32="pitch-text"]'), mt: cs('[data-ms32="pitch-foot"]'), b: cs('[data-ms32="logline"] .ms32-b'), statusLine: pg.querySelector<HTMLElement>('[data-ms32="status"]')?.innerText.replace(/\s+/g, " ").trim() };
    });
    out[`faces${k}`] = f;
    check(`T faces: title 40 typewriter, by 19 italic, count 56 typewriter, cover 110, logline 27 italic, drawing 130, pitch 19, foot 14 ${k}`,
      /^normal 400 40px Special Elite/.test(f.title?.font ?? "") && /^italic 400 19px/.test(f.by?.font ?? "") && /^normal 400 56px Special Elite/.test(f.n?.font ?? "") && f.cover?.w === 110
        && /^italic 400 27px/.test(f.q?.font ?? "") && f.art?.w === 130 && /19px/.test(f.rd?.font ?? "") && /14px/.test(f.mt?.font ?? "") && f.mt?.color === "rgb(107, 96, 88)", f);
    check(`T the quiet buttons: 32 high, 0 10, radius 8, no fill, serif 600 14, #5b4f47 ${k}`,
      f.b?.h === 32 && f.b.pad === "0px 10px" && f.b.radius === "8px" && f.b.bg === "rgba(0, 0, 0, 0)" && /^normal 600 14px Source Serif 4/.test(f.b.font) && f.b.color === "rgb(91, 79, 71)", f.b);
    check(`T Status: the status, the count, queries sent since…, See them ${k}`, /^Querying \d+ quer(y|ies) sent since \d{1,2} [A-Z][a-z]+ \d{4} See them$/.test(f.statusLine ?? ""), f.statusLine);

    /* the whole view */
    const h = await page.evaluate(() => { const el = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((e) => e.getBoundingClientRect().width > 0)!; const sc = el.closest<HTMLElement>(".wpg-scroll"); return sc ? Math.ceil(sc.scrollHeight + sc.getBoundingClientRect().top + 8) : 0; });
    await page.setViewportSize({ width: w, height: Math.min(Math.max(h, HEIGHT), 9000) });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${DIR}/shots/book-${w}.png` });
    await page.setViewportSize({ width: w, height: HEIGHT });

    if (w === 1288) {
      /* C — Copy and Edit on the logline and the pitch */
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      const v = page.locator(`${PAGE}:visible`).first();
      for (const [tile, key] of [["logline", "logline"], ["pitch", "elevatorPitch"]] as const) {
        const cp = v.locator(`[data-ms32="${tile}"] [data-ms30="copy"]`);
        await cp.click();
        /* the label turns after the clipboard write resolves: wait for it (up to the 1.8s it holds) */
        await expect(cp).toHaveText(/Copied/, { timeout: 1500 }).catch(() => {});
        const said = await cp.innerText().then((t) => t.trim());
        const clip = await page.evaluate(() => navigator.clipboard.readText());
        check(`C Copy on the ${tile} copies its text and says Copied`, said === "Copied" && clip === FIELDS[key], { said, clip });
        await cp.hover(); await page.waitForTimeout(250);
        const hov = await cp.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color }));
        check(`C the ${tile}'s Copy on hover: ink on a 6% tint`, hov.bg === "rgba(28, 19, 15, 0.06)" && hov.color === "rgb(28, 19, 15)", hov);
        await v.locator(`[data-ms32="${tile}"] [data-ms30="edit"]`).click();
        const opened = await page.locator('[data-hdr="ms-edit"].is-in').first().waitFor({ state: "visible", timeout: 10_000 }).then(() => true, () => false);
        const focused = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("name") ?? (document.activeElement as HTMLElement | null)?.id ?? document.activeElement?.tagName ?? null);
        check(`C Edit on the ${tile} opens the details drawer`, opened, { opened, focused });
        if (tile === "logline") await page.screenshot({ path: `${DIR}/shots/edit-logline-1288.png` });
        await page.keyboard.press("Escape");
        check(`C Escape closes the drawer (${tile})`, await expect(page.locator('[data-hdr="ms-edit"].is-in')).toHaveCount(0, { timeout: 10_000 }).then(() => true, () => false), "");
      }
      /* the focus ring on Copy by keyboard */
      await v.locator('[data-ms32="logline"] [data-ms30="copy"]').focus();
      await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab");
      const ring = await page.evaluate(() => { const e = document.activeElement as HTMLElement; const c = getComputedStyle(e); return { probe: e.getAttribute("data-ms30"), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` }; });
      check("C Copy shows the app's focus ring by keyboard", ring.probe === "copy" && ring.outline === "solid 2px rgb(42, 58, 82)", ring);
    }
  });
}

test("MSV32 the empty states @1288 and 1100", async ({ page }) => {
  for (const w of [1288, 1100]) {
    const k = `@${w}`;
    await open(page, EMPTY, w);
    const e = await page.evaluate(() => {
      const pg = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
      const t = (s: string) => pg.querySelector<HTMLElement>(s)?.innerText.replace(/\s+/g, " ").trim() ?? null;
      return { logline: t('[data-ms32="logline"]'), pitch: t('[data-ms32="pitch"]'), status: t('[data-ms32="status"]'), copies: pg.querySelectorAll('[data-ms30="copy"]').length,
        links: [...pg.querySelectorAll<HTMLElement>('[data-ms30="add"], [data-ms32="queries-link"]')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.innerText.trim()) };
    });
    out[`empty${k}`] = e;
    check(`E no logline: Add your logline ${k}`, e.logline === "Logline Add your logline", e.logline);
    check(`E no pitch: Add your elevator pitch ${k}`, e.pitch === "Elevator pitch Add your elevator pitch", e.pitch);
    check(`E no queries: No queries sent yet, Log a query ${k}`, /^\S.* No queries sent yet Log a query$/.test(e.status ?? ""), e.status);
    check(`E the three links show, no Copy ${k}`, JSON.stringify(e.links) === JSON.stringify(["Log a query", "Add your logline", "Add your elevator pitch"]) && e.copies === 0, e);
    const R = await readTiles(page);
    check(`E nothing overflows its tile ${k}`, R.tiles.every((t) => t.over.length === 0), R.tiles.filter((t) => t.over.length).map((t) => [t.key, t.over.slice(0, 6)]));
    if (w === 1288) {
      check("E Identity and Status still end level", near(R.tiles[0].b, R.tiles[1].b), [R.tiles[0].b, R.tiles[1].b]);
      for (const [probe, name] of [["logline", "no-logline"], ["pitch", "no-pitch"], ["status", "no-queries"]] as const) {
        await page.locator(`${PAGE}:visible [data-ms32="${probe}"]`).first().screenshot({ path: `${DIR}/shots/empty-${name}-1288.png` });
      }
      const h = await page.evaluate(() => { const el = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((x) => x.getBoundingClientRect().width > 0)!; const sc = el.closest<HTMLElement>(".wpg-scroll"); return sc ? Math.ceil(sc.scrollHeight + sc.getBoundingClientRect().top + 8) : 0; });
      await page.setViewportSize({ width: w, height: Math.min(Math.max(h, HEIGHT), 9000) });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${DIR}/shots/empty-book-1288.png` });
      await page.setViewportSize({ width: w, height: HEIGHT });
    }
  }
});

test("ledger", () => {
  check("ledger: every lock read", rows.length >= 40, rows.length);
  expect(rows.filter((r) => !r.ok).map((r) => `${r.lock} — ${r.detail}`)).toEqual([]);
});
