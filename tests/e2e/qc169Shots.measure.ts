/**
 * Query card v169 — captures of the rendered card at every stage and tab, and every edge case, at 1440 × 900 and 2×
 * (QC169_SHOTS the folder, QC169_KEYS a subset). It writes nothing but its own self-cleaning fixture.
 */
import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openQc169, openCard169, CARD, seed169 } from "./qc169Lib";

const DIR = process.env.QC169_SHOTS ?? "reports/query-card-v169/captures";
const STAGES = ["queried", "partial", "full", "offer", "closed"];
const EDGES = ["psent", "fsent", "rr", "resub", "signed", "nudges", "withdrew", "told", "undated", "long", "nomats", "quiet"];
test.setTimeout(900_000);
test.use({ deviceScaleFactor: Number(process.env.QC169_DPR ?? 1) });
test.beforeAll(() => { mkdirSync(DIR, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });
test("shots", async ({ page }) => {
  await openQc169(page, { width: Number(process.env.QC169_W ?? 1440), height: 900 });
  const keys = (process.env.QC169_KEYS ?? [...STAGES, ...EDGES].join()).split(",");
  for (const k of keys) {
    expect(await openCard169(page, `q169-${k}`), k).toBe(true);
    await page.waitForTimeout(2900);
    const box = (await page.locator("[data-qp='panel']").first().boundingBox())!;
    const shot = (n: string) => page.screenshot({ path: `${DIR}/${k}-${n}.png`, clip: box });
    await shot("1-tracking");
    const th = page.locator(`${CARD} [data-qc152='body']`);
    if (await th.evaluate((e) => e.scrollHeight > e.clientHeight + 4)) { await th.evaluate((e) => { e.scrollTop = Math.max(0, e.scrollTop - 130); }); await page.waitForTimeout(150); await shot("1b-tracking-earlier-reply"); }
    if (EDGES.includes(k) && process.env.QC169_ALLTABS !== "1") continue;
    for (const [i, t] of [[2, "agent"], [3, "materials"], [4, "notes"]] as const) {
      await page.locator(`${CARD} [data-qc152='tab'][data-tab='${t}']`).click();
      await page.mouse.move(2, 2);
      await page.waitForTimeout(350);
      await shot(`${i}-${t}`);
      if (await th.evaluate((e) => e.scrollHeight > e.clientHeight + 4)) { await th.evaluate((e) => { e.scrollTop = e.scrollHeight; }); await page.waitForTimeout(150); await shot(`${i}b-${t}-scrolled`); }
    }
  }
});
