/**
 * Query card v169, Part D — captures of every desktop surface that draws an Offer, over seedQc169 (an Offer, a told Offer
 * and a Signed). QC169_SHOTS the folder. It writes nothing but its own self-cleaning fixture.
 */
import { test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openQc169, seed169 } from "./qc169Lib";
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
