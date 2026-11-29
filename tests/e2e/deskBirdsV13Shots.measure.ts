/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.3 — THE BEFORE / AFTER SCREENS, the same steps on any build (v1.2's included: it reads no
 * v1.3 hook), so the two sets compare like for like. At 1440 × 900 on the emulator's harness campaign:
 *   bug-middle        a middle zoom straight from fit all
 *   bug-middle-after  a middle zoom after a close zoom (v1.2's inline padding outlived it)
 *   fit-left-edge     fit all, the card's left 420px
 *   edge-zoomed       a middle zoom panned 600px: the card's left 420px
 *   hover             a bar pointed at, at a middle zoom
 *   dates-bar         the band, the dates bar and the cursor chip
 * `DBW_SHOT_DIR` names the folder (default reports/desktop-birds-eye-world-v1-3/after).
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsV13Shots.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openRoute } from "./measure";

const DIR = process.env.DBW_SHOT_DIR ?? "reports/desktop-birds-eye-world-v1-3/after";
const HOVER_ID = process.env.DBW_HOVER_ID ?? "seed-query-20";
const bh = (page: Page) => page.locator('[data-dbw="sheet"]').evaluate((s) => Number((s as HTMLElement).dataset.bh));
async function zoomToBar(page: Page, h: number) {
  await page.locator('[data-dbw="hawk"]').focus(); await page.locator('[data-dbw="hawk"]').evaluate((b) => (b as HTMLElement).blur());
  for (let i = 0; i < 12 && (await bh(page)) < h; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(220); }
  await page.waitForTimeout(350);
}
const sheetBox = async (page: Page) => (await page.locator('[data-dbw="sheet"]').boundingBox())!;

test("desktop Birds-eye v1.3 screens", async ({ page }) => {
  test.setTimeout(180_000);
  mkdirSync(DIR, { recursive: true });
  await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.setItem("qh.qc.view150", "list"); } catch { /* */ } });
  await openRoute(page, "/queries", { width: 1440, height: 900 });
  await expect(page.locator('[data-qc169="card"]').first()).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
  await expect(page.locator('[data-dbw="sheet"]')).toHaveAttribute("data-tw", /\d/, { timeout: 15_000 });
  await page.waitForTimeout(1200);
  const sheet = page.locator('[data-dbw="sheet"]');
  await sheet.evaluate((s) => s.scrollIntoView({ block: "end", behavior: "instant" }));
  await page.waitForTimeout(200);
  const left = async (name: string) => { const b = await sheetBox(page); await page.screenshot({ path: `${DIR}/${name}.png`, clip: { x: b.x, y: b.y, width: 420, height: Math.min(560, b.height) } }); };

  await left("fit-left-edge");
  await zoomToBar(page, 26);
  await sheet.screenshot({ path: `${DIR}/bug-middle.png` });
  await zoomToBar(page, 40);
  await page.locator('[data-dbw="scroll"]').evaluate((s) => { (s as HTMLElement).scrollLeft = Math.max(0, (s as HTMLElement).scrollLeft - 400); });
  await page.waitForTimeout(250);
  await page.keyboard.press("Minus"); await page.waitForTimeout(300); await page.keyboard.press("Minus"); await page.waitForTimeout(400);
  /* back to today (at 72% across), so both builds show the same stretch */
  await page.locator('[data-dbw="scroll"]').evaluate((s) => { const e = s as HTMLElement, d = (e.closest('[data-dbw="sheet"]') as HTMLElement).dataset; e.scrollLeft = Math.max(0, Number(d.tx) - e.clientWidth * 0.72); e.scrollTop = 0; });
  await page.waitForTimeout(300);
  await sheet.screenshot({ path: `${DIR}/bug-middle-after.png` });
  await page.locator('[data-dbw="scroll"]').evaluate((s) => { (s as HTMLElement).scrollLeft = 600; });
  await page.waitForTimeout(300);
  await left("edge-zoomed");

  /* a bar pointed at: the same row on both builds, scrolled on screen */
  const pt = await page.locator(`[data-dbw="row"][data-id="${HOVER_ID}"]`).evaluate((r) => {
    const sc = r.closest<HTMLElement>('[data-dbw="scroll"]')!; sc.scrollTop = Math.max(0, (r as HTMLElement).offsetTop - 160);
    const b = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"]')].sort((x, y) => parseFloat(y.style.width) - parseFloat(x.style.width))[0];
    sc.scrollLeft = Math.max(0, parseFloat(b.style.left) - 200);
    const br = b.getBoundingClientRect();
    return { x: br.left + Math.min(br.width / 2, 120), y: br.top + br.height / 2 };
  });
  await page.waitForTimeout(250);
  await page.mouse.move(pt.x, pt.y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${DIR}/hover.png`, clip: { x: pt.x - 260, y: pt.y - 90, width: 620, height: 180 } });

  /* the band, the dates bar and the cursor chip */
  const sb = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
  await page.mouse.move(sb.x + sb.width * 0.45, sb.y + 200);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${DIR}/dates-bar.png`, clip: { x: sb.x, y: sb.y - 56, width: Math.min(sb.width, 980), height: 56 + 32 + 140 } });
});
