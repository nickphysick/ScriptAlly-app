/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.2.1 — read off the rendered page (emulator harness account). Nothing is pinned or scrolled first.
 *   M1  1280: with a task of every kind open, the header and the slim bar are out of view, the workspace is 12px inside
 *       the scroller top and foot, and the page does not scroll
 *   M2  1280: Where to start is placed as above 1459 (v3.2), on arrival and back from a task; a task folds; a new task too;
 *       the slim bar still comes when the page is scrolled
 *   M3  1512 and 1920: the header, the slim bar and the workspace are v1.2's, task open
 *   M4  1458 folds, 1459 does not; crossing mid-task keeps the answers and the open steps
 *   M5  one smooth movement of about 200ms, the desk's content still within the workspace; instant under reduced motion
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoJourneys121.measure.ts --project=measure --workers=1
 * Nothing is saved.
 */
import { expect, test, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { KILL_MOTION_ID, openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(240_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1-2-1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const readings: Record<string, unknown> = {};
test.afterAll(() => {
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
});
const start = async (page: Page, width: number, height: number) => {
  await openRoute(page, "/todo", { width, height });
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  /* ⚠️ openRoute switches every transition off; this spec is about a movement, so the motion goes back on and is proved on */
  await page.evaluate((id) => { for (const e of [...document.querySelectorAll("style")]) if (e.textContent?.includes(id)) e.remove(); }, KILL_MOTION_ID);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (!reduced) expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws="workspace"]')].some((e) => e.offsetParent && getComputedStyle(e).transitionDuration !== "0s")), "motion is on").toBe(true);
};
const open = async (page: Page) => {
  await page.locator(`${PG} [data-twr="unfold"]`).click();
  await expect(page.locator(`${PG} [data-tws="desk-title"]`)).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(900);
};
const read = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!, t = sc.getBoundingClientRect().top;
  const box = (s: string) => { const e = root.querySelector<HTMLElement>(s)!, r = e.getBoundingClientRect(); return { top: Math.round(r.top - t), bottom: Math.round(r.bottom - t), seen: getComputedStyle(e).visibility === "visible" && r.bottom > t + 0.5 }; };
  const q = root.querySelector<HTMLElement>('[data-tws="questions"]');
  return { qOver: q ? q.scrollHeight - q.clientHeight : null, compact: root.querySelector(".twn2")?.hasAttribute("data-compact") ?? null, port: sc.clientHeight, scroll: Math.round(sc.scrollTop), range: sc.scrollHeight - sc.clientHeight, header: box("[data-tws='header'] > header"), slim: box(".qc156-slim"), ws: box(".tws-ws"),
    steps: [...root.querySelectorAll("[data-tj-step]")].map((s) => `${s.getAttribute("data-tj-step")}:${s.getAttribute("data-st")}`).join(" ") };
});
const folded = (r: Awaited<ReturnType<typeof read>>, what: string) => {
  expect.soft(r.header.seen, `${what}: the header is out of view`).toBe(false);
  expect.soft(r.slim.seen, `${what}: no slim bar`).toBe(false);
  expect.soft(r.ws, `${what}: the workspace fills the scroller, 12px in`).toMatchObject({ top: 12, bottom: r.port - 12 });
  expect.soft(r.range, `${what}: the page does not scroll`).toBeLessThanOrEqual(1);
};
const KINDS = ["send", "rr", "nudge", "offer", "quiet", "own"];

test("M1 · 1280: folded with a task of every kind open", async ({ page }) => {
  await start(page, 1280, 800);
  await open(page);
  for (const k of KINDS) {
    await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(400);
    const row = page.locator(`${PG} [data-tws-row][data-kind="${k}"]:visible`).first();
    expect(await row.count(), `M1 needs a ${k} task`).toBe(1);
    const key = await row.getAttribute("data-tws-row");
    await row.click(); await page.waitForTimeout(700);
    expect(await page.locator(`${PG} [data-tj="list-over"]`).count(), `${k}: the list folded`).toBe(0);
    expect(key).toBeTruthy();
    const r = await read(page); readings[`M1.${k}`] = r;
    folded(r, k);
  }
  await page.screenshot({ path: `${DIR}/shots/M1-own-1280.png` });
});

/* RE-POINTED (Where to start v3.2, Nick 2 Dec): below 1459 Where to start is placed as above it, the header a scroll away and
   the slim bar shown; the fold is for an open task only. Back from a task, placed again; a new task brings the header back */
const placed = (r: Awaited<ReturnType<typeof read>>, what: string) => {
  /* the header's last 42px sit under the slim bar, as at 1512 */
  expect.soft(r.header.seen && r.header.bottom > (r.slim.seen ? r.slim.bottom : 0) + 0.5, `${what}: the header is out of view`).toBe(false);
  expect.soft(r.slim.seen, `${what}: the slim bar`).toBe(true);
  expect.soft(r.ws, `${what}: 72 from the top, 12 from the bottom`).toMatchObject({ top: 72, bottom: r.port - 12 });
  expect.soft(r.range, `${what}: the header is there to scroll to`).toBeGreaterThan(100);
};
test("M2 · 1280: Where to start is placed, a task folds, and back; a new task too", async ({ page }) => {
  await start(page, 1280, 800);
  const a = await read(page); placed(a, "on arrival");
  const back = async (how: string) => {
    await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible();
    await page.waitForTimeout(900);
    const b = await read(page); readings[`M2.${how}`] = b; placed(b, how);
    expect.soft({ w: b.ws, r: b.range }, how).toEqual({ w: a.ws, r: a.range });
  };
  await open(page); folded(await read(page), "opened");
  await page.screenshot({ path: `${DIR}/shots/M2-open-1280.png` });
  await page.locator(`${PG} [data-twr="rail"]`).getByText("Start", { exact: true }).click(); await back("Start");
  await open(page); folded(await read(page), "opened again");
  await page.keyboard.press("Escape"); await back("Esc");
  await page.keyboard.press("n"); await expect(page.locator(`${PG} [data-tws="add"]`)).toBeVisible(); await page.waitForTimeout(900);
  const n = await read(page); readings["M2.new-task"] = n;
  /* nothing folded, so nothing comes back: the page stays where it was, the header a scroll away */
  placed(n, "a new task");
  await page.getByRole("button", { name: "Cancel", exact: true }).click(); await back("Cancel");
});

/* v1.2.2 RE-POINTED (Nick's ruling): at 1459 and up opening a task now brings the workspace into view, so what M3 read
   after scrolling by hand is what it reads on opening; scrolled back by hand, the header is still v1.2's */
for (const [w, h, port] of [[1512, 982, 868], [1920, 1080, 966]] as const) test(`M3 · ${w}: the header and the workspace are v1.2's, a task open`, async ({ page }) => {
  await start(page, w, h); await open(page);
  const p = await read(page); readings[`M3.${w}`] = p;
  expect.soft(p.port).toBe(port);
  expect.soft(p.range).toBe(223);
  expect.soft(p.scroll, "opening a task brings the workspace into view").toBe(223);
  expect.soft(p.slim.seen, "the slim bar").toBe(true);
  expect.soft(p.ws).toMatchObject({ top: 72, bottom: port - 12 });
  await page.evaluate(() => { const q = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; q.closest<HTMLElement>(".wpg-scroll")!.scrollTop = 0; });
  await page.waitForTimeout(600);
  const r = await read(page);
  expect.soft(r.header).toEqual({ top: 38, bottom: 265, seen: true });
  expect.soft(r.ws).toMatchObject({ top: 295, bottom: 295 + port - 84 });
});

test("M4 · across 1459 mid-task: folds and unfolds, answers kept", async ({ page }) => {
  await start(page, 1459, 900); await open(page);
  await page.locator(`${PG} [data-tws-row][data-kind="send"]:visible`).first().click(); await page.waitForTimeout(600);
  await page.locator(`${PG} [data-tj="sent"]`).click();
  await page.locator(`${PG} [data-tj-when="today"]`).click(); await page.waitForTimeout(500);
  const a = await read(page);
  expect(a.steps, "answers given").toContain(":done");
  expect.soft(a.ws.bottom - a.ws.top, "1459 is not folded").toBe(a.port - 84);
  await page.setViewportSize({ width: 1458, height: 900 }); await page.waitForTimeout(800);
  const b = await read(page); folded(b, "1458"); expect.soft(b.steps, "narrowing keeps the answers").toBe(a.steps);
  await page.setViewportSize({ width: 1459, height: 900 }); await page.waitForTimeout(800);
  const c = await read(page);
  expect.soft(c.ws.bottom - c.ws.top, "1459 again: not folded").toBe(c.port - 84);
  expect.soft(c.range, "1459 again: the header is back in the page").toBe(a.range);
  expect.soft(c.steps, "widening keeps the answers").toBe(a.steps);
});

for (const reduced of [false, true]) test(`M5 · the movement${reduced ? ", reduced motion" : ""}`, async ({ page }) => {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, 1280, 800);
  /* RE-POINTED (v3.2): Where to start is placed, not folded, so the fold's movement is the one into a task from it */
  await page.waitForTimeout(600);
  const frames = await page.evaluate(async () => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const ws = root.querySelector<HTMLElement>(".tws-ws")!, t0: { v: number } = { v: 0 };
    const out: { t: number; top: number; wh: number | null }[] = [];
    root.querySelector<HTMLElement>('[data-twa="start"]')!.click();
    await new Promise<void>((done) => { const f = (n: number) => { if (!t0.v) t0.v = n; const w = ws.getBoundingClientRect(), b = root.querySelector('[data-tws="desk"] .tws-wh');
      out.push({ t: Math.round(n - t0.v), top: Math.round(w.top * 10) / 10, wh: b ? Math.round((b.getBoundingClientRect().top - w.top) * 10) / 10 : null });
      if (n - t0.v < 800) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    return out;
  });
  readings[`M5.${reduced ? "reduced" : "motion"}`] = frames;
  const end = frames[frames.length - 1].top, from = frames[0].top;
  const mid = frames.filter((f) => f.top < from - 2 && f.top > end + 2);
  for (let i = 1; i < frames.length; i++) expect.soft(frames[i].top, `frame ${i}: never back down`).toBeLessThanOrEqual(frames[i - 1].top + 0.6);
  expect.soft(end, "it ends 12px under the scroller's top").toBeCloseTo(106 + 12, 0);
  const wh = frames.map((f) => f.wh).filter((x): x is number => x !== null);
  expect(wh.length, "the desk bar was read").toBeGreaterThan(3);
  expect.soft(Math.max(...wh) - Math.min(...wh), "the desk's bar never moves within the workspace").toBeLessThanOrEqual(1);
  if (reduced) expect.soft(mid.length, "no frame in between").toBe(0);
  else {
    expect.soft(mid.length, "frames in between").toBeGreaterThanOrEqual(3);
    expect.soft(mid[mid.length - 1].t - mid[0].t, "about 200ms").toBeLessThanOrEqual(260);
  }
});
