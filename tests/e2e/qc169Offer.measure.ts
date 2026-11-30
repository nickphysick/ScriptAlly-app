/**
 * Query card v169, Part D — captures of every desktop surface that draws an Offer, over seedQc169 (an Offer, a told Offer
 * and a Signed). QC169_SHOTS the folder. It writes nothing but its own self-cleaning fixture.
 */
import { test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { openRoute, liftMotionSuppression } from "./measure";

const DIR = process.env.QC169_SHOTS ?? "reports/query-card-v169/offer";
const VP = { width: 1440, height: 900 };
test.setTimeout(900_000);
test.beforeAll(() => { mkdirSync(DIR, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });
test("offer surfaces", async ({ page }) => {
  await openQc169(page, VP);
  const shot = async (n: string) => { await page.waitForTimeout(600); await page.screenshot({ path: `${DIR}/${n}.png` }); };
  const soft = async (n: string, f: () => Promise<unknown>) => { try { await f(); await shot(n); } catch (e) { console.log(`${n}: ${String(e).split("\n")[0]}`); await page.keyboard.press("Escape").catch(() => {}); } };
  await soft("list", () => page.evaluate(() => document.getElementById("query-row-q169-offer")?.scrollIntoView({ block: "center" })));
  await soft("birdseye", async () => { await page.evaluate(() => window.scrollTo(0, 0)); await page.getByRole("radio", { name: /Birds-eye/ }).or(page.getByRole("button", { name: /Birds-eye/ })).or(page.getByRole("tab", { name: /Birds-eye/ })).first().click({ timeout: 8000 }); await page.waitForTimeout(2500); });
  for (const [n, path] of [["responses", "/queries/responses"], ["dashboard", "/dashboard"], ["todo", "/todo"], ["analytics", "/queries/analytics"], ["agents", "/agents"], ["corkboard", "/todo/corkboard"]] as const) {
    await soft(n, async () => { await openRoute(page, path, VP); await liftMotionSuppression(page); await page.waitForTimeout(2500); });
    if (n === "todo") await soft("todo-desk", async () => { await page.locator("button", { hasText: "Start with Marcus" }).first().click({ timeout: 8000 }); await page.waitForTimeout(2500); });
    if (n === "responses") await soft("responses-offer", () => page.evaluate(() => document.querySelector("[data-qc173='card'][data-status='Offer']")?.scrollIntoView({ block: "center" })));
    if (n === "responses") await soft("responses-card", async () => { await page.locator("[data-qc173='card'][data-status='Offer']").first().click({ timeout: 8000 }); await page.waitForTimeout(3200); });
  }
  await soft("search", async () => { await openRoute(page, "/dashboard", VP); await page.keyboard.press("Meta+k"); await page.waitForTimeout(600); await page.keyboard.type("Ellery"); await page.waitForTimeout(1500); });
  await soft("agent-card", async () => { await openRoute(page, "/agents", VP); await page.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>("[data-agent-id], [data-cl262='row'], tr, [role='button']")].find((x) => /Ellery & Finch/.test(x.textContent ?? "") && (x.textContent ?? "").length < 300); e?.click(); }); await page.waitForTimeout(2500); });
  await soft("agent-card-history", async () => { await page.locator("[data-acv2='card'] [role='tab']", { hasText: /History/ }).first().click({ timeout: 5000 }); await page.waitForTimeout(800); });
});
test("copies of the card", async ({ page }) => {
  await openQc169(page, VP);
  await openCard169(page, "q169-full");
  await page.waitForTimeout(800);
  await page.locator(`${CARD} [data-qc152='reply-btn']`).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DIR}/journey-1.png` });
  for (let i = 0; i < 10 && !(await page.locator("[data-cj='preview']:visible").count()); i++) {
    const today = page.locator("button:has-text('Today'):visible").first();
    if (await today.count()) await today.click({ timeout: 2000 }).catch(() => {});
    const on = page.locator("button:has-text('Carry on'):visible, button:has-text('I sent exactly that'):visible, button:has-text('Skip'):visible").last();
    await on.click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${DIR}/journey-preview.png` });
  await page.goto("/");
  await page.waitForTimeout(1500);
  const pile = page.locator(".mk-qc-pile--desk").first();
  if (await pile.count()) { await pile.scrollIntoViewIfNeeded(); await page.waitForTimeout(Number(process.env.QC169_LAND ?? 26000)); const b = await pile.boundingBox(); if (b) await page.screenshot({ path: `${DIR}/landing-card.png`, clip: { x: Math.max(0, b.x - 40), y: Math.max(0, b.y - 20), width: Math.min(700, b.width + 80), height: Math.min(860, b.height + 40) } }); }
  await page.screenshot({ path: `${DIR}/landing-page.png` });
});
