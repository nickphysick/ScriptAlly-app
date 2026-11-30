/** Query card v169 — opening the Query Centre and a fixture card (seedQc169.mjs), shared by its measure and its shots */
import { type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { liftMotionSuppression, openRoute } from "./measure";

export const CARD = "[data-qp='panel'] [data-qc152='card']";
const PAGE = ".qc151.qc153";
export const seed169 = (a = "") => execSync(`node tests/e2e/seedQc169.mjs ${a}`, { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" });
const prefs = () => {
  try {
    sessionStorage.removeItem("qh.qc.filters"); sessionStorage.setItem("qh.qc.view150", "list");
    localStorage.setItem("qh.qc.view.v2", JSON.stringify({ v: 1, group: "none", sort: { key: "due", reversed: false }, density: "comfortable" }));
    localStorage.setItem("sa.guide.queries", "1"); localStorage.setItem("sa.guide.queries-explainer", "1");
  } catch { /* private mode */ }
};
export async function openQc169(page: Page, vp = { width: 1440, height: 900 }) {
  await page.setViewportSize(vp);
  page.setDefaultTimeout(30_000);
  await page.addInitScript(prefs);
  await openRoute(page, "/queries", vp);
  await liftMotionSuppression(page);
  await page.locator(`${PAGE} [data-qcv='row'], ${PAGE} [data-qc154='card']`).first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(800);
  await page.mouse.move(2, 2);
}
/** open a query's card through its own address (`?q=`), from whichever view is showing */
export async function openCard169(page: Page, id: string): Promise<boolean> {
  let ok = false;
  for (let n = 0; n < 2 && !ok; n++) {
    await page.evaluate((i) => { const el = document.getElementById(`query-row-${i}`); el?.scrollIntoView({ block: "center" }); el?.click(); }, id);
    ok = await page.locator(`${CARD}[data-id='${id}']`).waitFor({ timeout: 8_000 }).then(() => true, () => false);
  }
  await page.mouse.move(2, 2);
  return ok;
}
