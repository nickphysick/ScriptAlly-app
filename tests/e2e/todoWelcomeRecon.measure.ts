/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do welcome v1 · Step 0.4/0.5 — read-only recon of the page as dev draws it: is the list a column or the rail, where
 * the paper column sits, the tray and the workspace boxes and the gap between them, every shadow between them, and the
 * header ring's "need you" figure. Writes nothing to the database.
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoWelcomeRecon.measure.ts --project=measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-welcome-v1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const out: Record<string, unknown> = {};

const read = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const box = (e: Element | null) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const st = (e: Element | null) => { if (!e) return null; const s = getComputedStyle(e); return { bg: s.backgroundColor, shadow: s.boxShadow, radius: s.borderRadius, border: `${s.borderLeftWidth} ${s.borderRightWidth}`, pad: s.padding }; };
  const ws = root.querySelector('[data-tws="workspace"]'), tray = root.querySelector('[data-tws="workspace"] > [data-tws="tray"]'), deskCol = root.querySelector('[data-tws="desk-col"]');
  const desk = root.querySelector('[data-tws="desk"]'), wp = root.querySelector('[data-tws="desk"] .tws-wp'), wcol = root.querySelector('[data-tws="desk"] .tws-wcol');
  const cur = root.querySelector('.tjl-tray .tws-ti[aria-current="true"], [data-tws="tray"] .tws-ti[aria-current="true"]');
  const ring = root.querySelector('[data-tws="header"]');
  return {
    vw: innerWidth, fold: tray?.getAttribute("data-twr") ?? (tray?.hasAttribute("data-slim") ? "strip" : tray ? "open" : null),
    ws: { ...box(ws), ...st(ws), cols: ws ? getComputedStyle(ws).gridTemplateColumns : null, gap: ws ? getComputedStyle(ws).columnGap : null },
    tray: { ...box(tray), ...st(tray) }, deskCol: { ...box(deskCol), ...st(deskCol) }, desk: { ...box(desk), ...st(desk) },
    wcol: { ...box(wcol), ...st(wcol) }, wp: wp ? { ...box(wp), ...st(wp) } : null, cur: cur ? { ...box(cur), ...st(cur) } : null,
    gapPx: tray && deskCol ? Math.round(deskCol.getBoundingClientRect().left - tray.getBoundingClientRect().right) : null,
    ringText: ring?.textContent?.replace(/\s+/g, " ").trim().slice(0, 300) ?? null,
    start: !!root.querySelector('[data-tws="desk"][data-tsv-open="0"]'),
  };
});

for (const [w, h] of [[1512, 982], [1440, 900]] as const) test(`recon at ${w}×${h}`, async ({ page }) => {
  await openRoute(page, "/todo", { width: w, height: h });
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1800); await page.mouse.move(2, 2);
  const none = await read(page); await page.screenshot({ path: `${DIR}/shots/before-start-${w}.png` });
  await page.locator(`${PG} [data-twa="start"]`).click(); await page.waitForTimeout(1500);
  const open = await read(page); await page.screenshot({ path: `${DIR}/shots/before-task-${w}.png` });
  /* the list, opened as a column where it can be (» on the rail at and above 1459; below it, » opens it over the desk) */
  const ex = page.locator(`${PG} [data-twr="unfold"], ${PG} [data-tws="expand"]`).first();
  if (await ex.count()) { await ex.click(); await page.waitForTimeout(1200); }
  const list = await read(page); await page.screenshot({ path: `${DIR}/shots/before-list-${w}.png` });
  out[`${w}`] = { none, open, list };
});
test.afterAll(() => writeFileSync(`${DIR}/recon.json`, JSON.stringify(out, null, 1)));
