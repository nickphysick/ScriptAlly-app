/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 — the rendered page, measured on the emulator's built bundle. Read-only: nothing here writes.
 *
 * ⚠️ v65 (7 Dec) CUT THIS FILE TO WHAT STILL HOLDS: P (no "%"), S (nothing sideways) and C (the chart, whose rules v65
 *    keeps; its plot height now follows the data). H, M and T measured MaterialsPageHeader, the 96px margins and the tab
 *    strip, none of which v65 draws; D and F moved to tests/e2e/pk65.measure.ts (D, M8). See
 *    tests/e2e/RETIRED-submission-packages-v63-v64.md.
 *
 *   npm run e2e:emu -- tests/e2e/pk63.measure.ts --project=measure --workers=1
 *
 * Fixture: the committed harness snapshot, unchanged.
 *   seed-ms-1      everyday: sent packages (one retired), queries logged with them
 *   cv25-ms        a second manuscript: three packages sent, cv25-pkg-coast never sent (the only unsent package in the
 *                  snapshot; no manuscript has packages and nothing sent, so the chart's all-unsent band is smoke-tested only)
 *   cv25-ms-empty  day one: no package at all
 *
 *   PK63-P  the page's text has no "%" (both manuscripts, both tabs of the open package)
 *   PK63-S  nothing scrolls sideways at 1280, 1100, 900 and 768
 *   PK63-C  the chart (Phase 3) — retired in v67 with the chart; Package performance is tests/e2e/pk67.measure.ts T7–T9
 *
 * PK63_SHOTS=<dir> keeps screenshots. PK63_BREAK=all (or a comma list of the BREAKS keys) breaks each lock on purpose,
 * to prove it goes red.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openRoute } from "./measure";

/* serial (stop at the first red) on a real run; with PK63_BREAK every test runs, so each planted break shows its own red */
test.describe.configure({ mode: process.env.PK63_BREAK ? "default" : "serial" });
test.setTimeout(300_000);

const SHOTS = process.env.PK63_SHOTS ?? "";
const BREAK = process.env.PK63_BREAK ?? "";
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const UNSENT = "cv25-ms"; /* the manuscript holding the one unsent package */

const BREAKS: Record<string, string> = {
  /* v67: the title h1 (the "Your packages" heading it planted on is the h1 now); the chart's four breaks went with PK63-C */
  percent: ".pk65 .pk68-top .pk68-h1::after { content: ' 50%'; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");

async function open(page: Page, route: string, ms: string, size: { width: number; height: number }, css = "", keepScroll = false) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, route, size);
  if (route.startsWith(ROUTE)) await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  else await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready);
  if (!keepScroll) await page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });
  await page.waitForTimeout(800);
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

/* ══ P — no percentages anywhere on the page ══ */
for (const [state, ms] of [["everyday", EVERYDAY], ["a second manuscript", UNSENT]] as const) {
  test(`PK63-P no "%" on the page, ${state}`, async ({ page }) => {
    await open(page, ROUTE, ms, { width: 1512, height: 900 }, broken("percent"));
    const texts: string[] = [];
    const grab = () => page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      /* innerText plus generated content, which innerText does not include */
      const gen = [...el.querySelectorAll("*")].map((n) => getComputedStyle(n, "::after").content + getComputedStyle(n, "::before").content).join(" ");
      return `${el.innerText}\n${gen}`;
    }, ROOT);
    texts.push(await grab());
    const results = page.locator(`${ROOT} [data-pk63="seg-b"][data-t="results"]`).locator("visible=true");
    if (await results.count()) { await results.first().click(); await page.waitForTimeout(500); texts.push(await grab()); }
    console.log(`[PK63-P ${state}]`, JSON.stringify({ reads: texts.length, chars: texts.map((t) => t.length) }));
    expect(texts[0].length, "the population: the page has text").toBeGreaterThan(200);
    for (const t of texts) expect(t, "a percentage on the page").not.toMatch(/%/);
  });
}


/* ══ S — nothing scrolls sideways (ported from pk62.measure P8). ⚠️ Below 768 the app shows the phone page
   (PackagesRoute → PackagesPhone), not this one: the desktop page's narrowest real width is 768. ══ */
const sideways = (page: Page) => page.evaluate(() => {
  const sc = document.querySelector<HTMLElement>(".wpg-scroll");
  return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, scroller: sc ? sc.scrollWidth - sc.clientWidth : null };
});
for (const w of [1280, 1100, 900, 768]) {
  test(`PK63-S nothing scrolls sideways at ${w}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1280, height: 900 });
    if (w < 1280) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.reload();
      await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(1500);
    }
    const s1 = await sideways(page);
    const results = page.locator(`${ROOT} [data-pk63="seg-b"][data-t="results"]`).locator("visible=true");
    if (await results.count()) { await results.first().click(); await page.waitForTimeout(400); }
    const s2 = await sideways(page);
    const stacked = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const l = el.querySelector('[data-pk62="list"]')!.getBoundingClientRect(), o = el.querySelector('[data-pk62="open"]')!.getBoundingClientRect();
      return { listAbove: l.bottom <= o.top + 1, side: l.right <= o.left + 1 };
    }, ROOT);
    console.log(`[PK63-S ${w}]`, JSON.stringify({ s1, s2, stacked }));
    for (const s of [s1, s2]) {
      expect(s.doc, `the document at ${w}`).toBeLessThanOrEqual(0);
      if (s.scroller != null) expect(s.scroller, `the page scroller at ${w}`).toBeLessThanOrEqual(0);
    }
    /* Query letters' workspace: side by side at 1100 and up, the list above the open package below */
    expect(w >= 1100 ? stacked.side : stacked.listAbove, `the list and the open package at ${w}`).toBe(true);
    await shot(page, `s-${w}`);
  });
}

/* ══ C — retired in v67 (8 Dec): the chart is gone. Package performance (a table) is measured in tests/e2e/pk67.measure.ts
   (T7 the rows, fills and figures; T8 the three sorts and unsent last; T9 a name opens its package, ?tab=tracking). ══ */
