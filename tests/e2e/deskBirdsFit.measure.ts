/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.1 — Birds-eye takes the list's place, and nothing else moves (rendered, 1440 × 900 and
 * 1280 × 800, the emulator's harness).
 *
 *   FIT-1  the Birds-eye card's left, right, top and width = the List view's list card's (±1px)
 *   FIT-2  the filter panel's box is the same in both views, and it pins the same way after a page scroll
 *   FIT-3  nothing outside the card moves on the toggle: the page header, the toolbar, the panel, the page scroll
 *   FIT-4  the band does not wrap or overflow; nothing in it is clipped
 *   FIT-5  the peek and the recap lie inside the card and the viewport
 *   FIT-6  the filter panel drives Birds-eye: its count is the List's, unfiltered and with a ring part picked
 *
 * RED FIRST: `DBW_MUTATE=fullwidth` puts back v1's full-width wrapper (the rail hidden, one column); FIT-1 and FIT-2
 * must go red. The ledger is written before the assertions, so a red run still records its numbers.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsFit.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

const DIR = "reports/desktop-birds-eye-world-v1-1";
const MUT = process.env.DBW_MUTATE ?? "";
const SHOTS = process.env.DBW_SHOTS === "1";
const CSS_MUT: Record<string, string> = {
  fullwidth: '.qc151.qc153[data-view="birds"] .qc153-cl { grid-template-columns: minmax(0, 1fr) !important; } .qc151.qc153[data-view="birds"] .qc153-cl > .qc153-railcol { display: none !important; }',
};
type Box = { l: number; r: number; t: number; w: number; h: number } | null;

/** the boxes that must not move, and the list's (or Birds-eye's) card */
async function boxes(page: Page) {
  return page.evaluate(() => {
    const vis = (s: string) => [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0) ?? null;
    const b = (s: string): Box => { const e = vis(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: +r.left.toFixed(2), r: +r.right.toFixed(2), t: +r.top.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    const port = vis('[data-qc151="page"]')?.closest<HTMLElement>(".wpg-scroll");
    return {
      scrollTop: port ? Math.round(port.scrollTop) : null,
      page: b('[data-qc151="page"]'),
      header: b('[data-qc1531="header"]'),
      toolbar: b('[data-qc153="bar"]'),
      panel: b('[data-qc153="rail-column"]'),
      listCol: b('[data-qc153="list-column"]'),
      listCard: b('[data-qc169="card"]'),
      birdsCard: b('[data-qc151="birds-card"]'),
      sheet: b('[data-dbw="sheet"]'),
    };
  });
}
async function scrollPage(page: Page, y: number) {
  await page.evaluate((v) => { const p = document.querySelector<HTMLElement>('[data-qc151="page"]')?.closest<HTMLElement>(".wpg-scroll"); if (p) p.scrollTop = v; }, y);
  await page.waitForTimeout(300);
}
const near = (a: number | undefined, b: number | undefined) => a != null && b != null && Math.abs(a - b) <= 1;

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`Birds-eye in the list's place at ${vp.width}`, async ({ page }) => {
    test.setTimeout(180_000);
    /* "since you last looked" a fortnight ago, so the band carries its pill (FIT-4 measures it at its widest) */
    await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); localStorage.setItem("bw3.lastOpened", String(Date.now() - 14 * 86_400_000)); sessionStorage.setItem("qh.qc.view150", "list"); } catch { /* */ } });
    await openRoute(page, "/queries", vp);
    await expect(page.locator('[data-qc169="card"]').first()).toBeVisible({ timeout: 30_000 });
    if (CSS_MUT[MUT]) await page.addStyleTag({ content: CSS_MUT[MUT] });
    await page.waitForTimeout(500);
    const L: Record<string, unknown> = {};
    const shot = async (n: string) => { if (SHOTS) { mkdirSync(DIR, { recursive: true }); await page.screenshot({ path: `${DIR}/${n}-${vp.width}${MUT ? `-${MUT}` : ""}.png` }); } };

    /* List view, at rest and scrolled (the panel's pin) */
    L.list = await boxes(page);
    await shot("list");
    /* pinned: scrolled to where the toolbar sticks (the List's toolbar top less its stuck top, 190), a scroll both views
       can reach (Birds-eye's page is shorter than a long list) */
    const pinAt = Math.round((L.list as Awaited<ReturnType<typeof boxes>>).toolbar!.t - 190) + 2;
    L.pinAt = pinAt;
    await scrollPage(page, pinAt);
    L.listScrolled = await boxes(page);
    await scrollPage(page, 0);

    /* the toggle */
    await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
    await expect(page.locator('[data-dbw="sheet"]')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1200);
    L.birds = await boxes(page);
    await shot("birds");
    const band = await page.evaluate(() => {
      const b = document.querySelector<HTMLElement>('[data-dbw="band"]')!, br = b.getBoundingClientRect();
      const kids = [...b.children].map((c) => ({ k: (c as HTMLElement).dataset.dbw ?? c.className, r: c.getBoundingClientRect() })).filter((c) => c.r.width > 0);
      return { h: br.height, overflow: b.scrollWidth - b.clientWidth, clipped: kids.filter((c) => c.r.left < br.left - 0.5 || c.r.right > br.right + 0.5).map((c) => c.k), rows: new Set(kids.map((c) => Math.round(c.r.top + c.r.height / 2))).size, since: !!b.querySelector('[data-dbw="since"]'), filter: !!b.querySelector('[data-dbw="filter"]') };
    });
    L.band = band;
    await scrollPage(page, pinAt);
    L.birdsScrolled = await boxes(page);
    await scrollPage(page, 0);

    /* the peek and the recap inside the card and the viewport */
    const inside = async (sel: string) => page.evaluate((s) => {
      const e = document.querySelector<HTMLElement>(s)!.getBoundingClientRect(), c = document.querySelector<HTMLElement>('[data-qc151="birds-card"]')!.getBoundingClientRect();
      return { box: [Math.round(e.left), Math.round(e.top), Math.round(e.right), Math.round(e.bottom)], card: [Math.round(c.left), Math.round(c.top), Math.round(c.right), Math.round(c.bottom)], inCard: e.left >= c.left - 0.5 && e.right <= c.right + 0.5 && e.top >= c.top - 0.5 && e.bottom <= c.bottom + 0.5, inView: e.left >= 0 && e.top >= 0 && e.right <= innerWidth && e.bottom <= innerHeight };
    }, sel);
    const sc = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    /* v1.2: only a bar part opens the peek — near the right end of the furthest-right bar part on screen, in an open row */
    const pt = await page.evaluate((v) => {
      for (const r of [...document.querySelectorAll<HTMLElement>('[data-dbw="row"][data-closed="0"]')]) {
        const parts = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].map((b) => b.getBoundingClientRect()).filter((b) => b.width > 8 && b.right < v.x + v.width - 4 && b.top > v.y + 80 && b.bottom < Math.min(v.y + v.height, innerHeight) - 10);
        const b = parts.sort((p, q) => q.right - p.right)[0];
        if (b) return { x: b.right - Math.min(14, b.width / 2), y: b.top + b.height / 2 };
      }
      return null;
    }, sc);
    await page.mouse.click(pt!.x, pt!.y);
    await expect(page.locator('[data-dbw="peek"]')).toBeVisible();
    L.peek = await inside('[data-dbw="peek"]');
    await shot("peek");
    await page.keyboard.press("Escape");
    await page.locator('[data-dbw="more"]').click();
    await page.locator('[data-dbw="replay"]').click();
    await expect(page.locator('[data-dbw="recap"]')).toBeVisible({ timeout: 15_000 });
    L.recap = await inside('[data-dbw="recap"]');
    await shot("recap");

    /* FIT-6: the panel's filter drives Birds-eye (the List's count, then Birds-eye's, with nothing picked and with a part) */
    await page.locator('[data-dbw="recap-done"]').click();
    const listN = async () => {
      await page.locator('[data-qc153="bar"] button[data-v="list"]').click(); await page.waitForTimeout(800);
      const t = (await page.locator('[data-qc153="count"]').innerText()).replace(/\s+/g, " ");
      const m = /(\d+) of (\d+)/.exec(t) ?? /(\d+) in all/.exec(t) ?? /(\d+) quer/.exec(t);
      return { t, n: m ? Number(m[1]) : NaN };
    };
    const birdsN = async () => {
      await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
      await expect(page.locator('[data-dbw="sheet"]')).toBeVisible(); await page.waitForTimeout(800);
      return Number(await page.locator('[data-dbw="sheet"]').getAttribute("data-n"));
    };
    const f0 = { list: await listN(), birds: await birdsN() };
    const part = page.locator('.qs172-rb:not([disabled])').filter({ hasNot: page.locator('[data-k="act"]') }).nth(1);
    /* (a hidden panel, as under DBW_MUTATE=fullwidth, records nothing here, so the edge locks below still report) */
    const partK = (await part.isVisible()) ? await part.getAttribute("data-k") : null;
    if (partK) { await part.click(); await page.waitForTimeout(500); }
    const f1 = partK ? { part: partK, birds: await birdsN(), list: await listN() } : { part: null, birds: NaN, list: { t: "panel not visible", n: NaN } };
    L.filter = { f0, f1 };

    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/fit-${vp.width}${MUT ? `-${MUT}` : ""}.json`, JSON.stringify(L, null, 2));

    const li = L.list as Awaited<ReturnType<typeof boxes>>, bi = L.birds as Awaited<ReturnType<typeof boxes>>;
    const ls = L.listScrolled as Awaited<ReturnType<typeof boxes>>, bs = L.birdsScrolled as Awaited<ReturnType<typeof boxes>>;
    /* FIT-1 */
    for (const k of ["l", "r", "t", "w"] as const) expect(near(bi.birdsCard?.[k], li.listCard?.[k]), `FIT-1 card ${k}: birds ${bi.birdsCard?.[k]} list ${li.listCard?.[k]}`).toBe(true);
    /* FIT-2 */
    for (const k of ["l", "r", "t", "w"] as const) {
      expect(near(bi.panel?.[k], li.panel?.[k]), `FIT-2 panel ${k}`).toBe(true);
      expect(near(bs.panel?.[k], ls.panel?.[k]), `FIT-2 panel pinned ${k}`).toBe(true);
    }
    /* FIT-3 */
    expect(bi.scrollTop, "FIT-3 the page did not scroll").toBe(li.scrollTop);
    for (const part of ["header", "toolbar", "listCol"] as const) for (const k of ["l", "r", "t", "w"] as const) expect(near(bi[part]?.[k], li[part]?.[k]), `FIT-3 ${part} ${k}`).toBe(true);
    /* FIT-4 */
    expect(band.overflow, "FIT-4 band overflow").toBeLessThanOrEqual(0);
    expect(band.clipped, "FIT-4 band clipped").toEqual([]);
    expect(band.rows, "FIT-4 one line").toBe(1);
    expect(band.filter, "the band's filter is gone").toBe(false);
    /* FIT-5 */
    /* FIT-6 */
    expect(f0.birds, `FIT-6 unfiltered: list "${f0.list.t}"`).toBe(f0.list.n);
    expect(f1.birds, `FIT-6 ${partK}: list "${f1.list.t}"`).toBe(f1.list.n);
    expect(f1.birds, "FIT-6 the part narrows").toBeLessThan(f0.birds);
    for (const k of ["peek", "recap"] as const) { const x = L[k] as { inCard: boolean; inView: boolean }; expect(x.inCard, `FIT-5 ${k} in the card`).toBe(true); expect(x.inView, `FIT-5 ${k} in view`).toBe(true); }
  });
}
