/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.2 · Phase 4.1 — WHERE THE BREAKPOINT GOES. With the list open (three columns), the send desk at step
 * three: the reply-time card's height at each width from 1440 to 1512. The breakpoint is the lowest width at which the
 * card is no taller than at 1512; below it an open task shows the rail. Recorded, not gated.
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoFitBreakpoint.measure.ts --project=measure --workers=1
 */
import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1-2";
mkdirSync(DIR, { recursive: true });
const PG = '[data-tws="page"]:visible';
const WIDTHS = (process.env.BP_WIDTHS ?? "1440,1450,1460,1470,1480,1490,1500,1505,1510,1512").split(",").map(Number);

test("the reply-time card's height from 1440 to 1512, the list open", async ({ page }) => {
  const out: { w: number; rt: number | null; qw: number | null; rail: boolean }[] = [];
  for (const w of WIDTHS) {
    await openRoute(page, "/todo", { width: w, height: 982 });
    await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
    await page.locator(`${PG} [data-twr="unfold"]`).click();
    await page.waitForTimeout(800);
    const row = page.locator(`${PG} [data-tws-row][data-kind="send"]`).first();
    await row.click(); await page.waitForTimeout(600);
    await page.locator(`${PG} [data-tj="sent"]`).click();
    await page.locator(`${PG} [data-tj-when="today"]`).click();
    await page.waitForTimeout(500);
    out.push(await page.evaluate((w) => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
      const rt = root.querySelector<HTMLElement>('[data-tws="desk"] .tjr'), q = root.querySelector<HTMLElement>('[data-tws="questions"]');
      return { w, rt: rt ? Math.round(rt.getBoundingClientRect().height) : null, qw: q ? Math.round(q.getBoundingClientRect().width) : null, rail: !!root.querySelector('[data-twr="rail"]') };
    }, w));
  }
  const file = `${DIR}/fit.json`;
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {};
  writeFileSync(file, JSON.stringify({ ...prev, breakpoint: out }, null, 1));
  console.log(JSON.stringify(out));
});
