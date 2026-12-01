/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4 — THE BEFORE / AFTER SCREENS, the same steps on any build (it reads no v1.4 hook): the
 * "full" campaign at arrival, at fit all, at a close zoom, hovered, with the card open; the "week" campaign at arrival.
 * DBW_SHOT_DIR names the folder. Run: npm run e2e:emu -- tests/e2e/deskBirdsV14Shots.measure.ts --project measure
 */
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dbw14Account } from "./dbw14Account";

const DIR = process.env.DBW_SHOT_DIR ?? "reports/desktop-birds-eye-world-v1-4/after";
const A = dbw14Account();
test.beforeAll(() => A.start());
test.afterAll(() => A.stop());
for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) test(`v1.4 screens at ${vp.width}`, async ({ page }) => {
  test.setTimeout(240_000);
  mkdirSync(DIR, { recursive: true });
  const shot = (n: string) => page.screenshot({ path: `${DIR}/${n}-${vp.width}.png` });
  await A.list(page, "full", vp); await shot("list");
  await A.birds(page);
  const n = await page.locator('[data-dbw="row"]').count();
  expect(n).toBeGreaterThanOrEqual(25);
  await shot("arrival");
  await page.keyboard.press("Digit0"); await page.waitForTimeout(500); await shot("fit");
  for (let i = 0; i < 4; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(250); }
  await shot("close");
  await page.keyboard.press("Digit0"); await page.waitForTimeout(400);
  for (let i = 0; i < 2; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(250); }
  await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(600);
  const at = await page.evaluate(() => {
    const s = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!.getBoundingClientRect();
    for (const b of document.querySelectorAll<HTMLElement>('[data-dbw="bar"]')) { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width > 60 && y > s.top + 80 && y < innerHeight - 30 && x > s.left + 290 && x < s.right - 60) return { x, y }; }
    return null;
  });
  expect(at).not.toBeNull();
  await page.mouse.move(at!.x, at!.y); await page.waitForTimeout(400); await shot("hover");
  await page.mouse.click(at!.x, at!.y); await page.waitForTimeout(400); await shot("card");
  await A.list(page, "week", vp); await A.birds(page); await shot("week-arrival");
});
