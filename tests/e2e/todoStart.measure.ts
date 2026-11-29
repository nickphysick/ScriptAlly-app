/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 (design-refs/todo-start-v2/) — read off the rendered page (emulator harness account):
 *   S1  on arrival the list measures as the rail (96px), and every group with tasks shows its disc, its word and its
 *       count (the population is the overview's own piles' groups, asserted non-empty first); each button is a ≥32px
 *       target with a label naming the group and its count;
 *   S2  every door — each rail group, each pile, a disc on the waiting line, Start, and » — leaves the list unfolded with
 *       the door's own task open, its row in the list's view; Esc returns to the overview and the rail.
 * Screenshots and readings into reports/todo-start-v2/. The only write is the tray's prefs, restored at the end.
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoStart.measure.ts --project=measure --workers=1
 * ⚠️ RUN AT ONE WORKER.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-start-v2";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const SIZES = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }, { width: 1920, height: 1080 }];
const ONLY = process.env.TS2_ONLY ? new Set(process.env.TS2_ONLY.split(",")) : null;
const want = (lock: string) => !ONLY || ONLY.has(lock);

const readings: Record<string, unknown> = {};
const note = (k: string, v: unknown) => { readings[k] = v; };
const seed = (cmd: string, arg: unknown): Record<string, unknown> => {
  const out = execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 });
  return JSON.parse(out.trim().split("\n").pop()!);
};
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const file = `${DIR}/readings.json`;
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {};
  writeFileSync(file, JSON.stringify({ ...prev, ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});

async function settle(page: Page, ms = 600) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
  await page.mouse.move(2, 2);
}
/** the page's own scroller to its end: the navy header gone under the slim bar, the workspace pinned */
async function pin(page: Page) {
  await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0);
    const sc = root?.closest<HTMLElement>(".wpg-scroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  });
  await page.waitForTimeout(400);
}
async function openStart(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  await settle(page);
  await pin(page);
}

/** the list's fold, as drawn */
const listState = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const tray = root.querySelector<HTMLElement>('[data-tws="tray"]');
  const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]');
  const open = root.querySelector<HTMLElement>('[data-tws-row][aria-current="true"]');
  const list = root.querySelector<HTMLElement>('[data-tws="list"]');
  const o = open?.getBoundingClientRect(), l = list?.getBoundingClientRect();
  return {
    trayW: tray ? Math.round(tray.getBoundingClientRect().width * 10) / 10 : null,
    rail: !!root.querySelector('[data-twr="rail"]'), run: !!root.querySelector('[data-twa="run"]'),
    wsRail: ws?.hasAttribute("data-rail") ?? false, wsSlim: ws?.hasAttribute("data-slim") ?? false,
    openKey: open?.getAttribute("data-tws-row") ?? null,
    openInView: !!(o && l && o.top >= l.top - 0.5 && o.bottom <= l.bottom + 0.5),
    deskTitle: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null,
  };
});

/** the rail's groups, and the groups the overview's piles hold (the population the rail must show) */
const railRead = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const R = (e: Element) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; };
  return {
    buttons: [...root.querySelectorAll<HTMLElement>('[data-twr="rail"] button')].map((b) => ({
      id: b.getAttribute("data-twr-group") ?? b.getAttribute("data-twr"), ...R(b), tab: b.tabIndex,
      label: b.getAttribute("aria-label"), word: b.querySelector('[data-twr="word"]')?.textContent ?? (b.textContent ?? "").trim(),
      disc: !!b.querySelector(".tws-av svg, .twr-ic svg, .tws-av"), count: b.querySelector('[data-twr="count"]')?.textContent ?? null,
      badgeBg: (() => { const e = b.querySelector<HTMLElement>('[data-twr="count"]'); return e ? getComputedStyle(e).backgroundColor : null; })(),
      on: b.hasAttribute("data-on"),
    })),
    /* every category group the overview counts: each pile's own groups (the fourth pile can hold two) */
    pileCounts: [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((p) => ({ id: p.getAttribute("data-twa-pile"), n: Number(p.querySelector('[data-twa="count"]')?.textContent) })),
  };
});

for (const vp of SIZES) {
  test(`S1 · the rail on arrival at ${vp.width}`, async ({ page }) => {
    test.skip(!want("S1"));
    await openStart(page, vp);
    const st = await listState(page);
    const r = await railRead(page);
    note(`S1-${vp.width}`, { st, r });
    await page.screenshot({ path: `${DIR}/shots/rail-${vp.width}.png` });
    expect(st.rail, "the rail is drawn").toBe(true);
    expect(st.wsRail).toBe(true);
    expect(Math.abs(st.trayW! - 96), `the list measures as the rail (${st.trayW}px)`).toBeLessThanOrEqual(1);
    const groups = r.buttons.filter((b) => b.id && !["unfold", "start"].includes(b.id));
    expect(groups.length, "a population of groups to check").toBeGreaterThan(0);
    /* the overview's piles' total = the rail's counts' total (every task in a group with tasks is on a rail button) */
    const pileTotal = r.pileCounts.reduce((s, p) => s + p.n, 0);
    const railTotal = groups.reduce((s, b) => s + Number(b.count), 0);
    expect(railTotal, "the rail counts every task the piles count").toBe(pileTotal);
    for (const b of groups) {
      expect(b.disc, `${b.id}: its glyph disc`).toBe(true);
      expect((b.word ?? "").trim().length, `${b.id}: its word`).toBeGreaterThan(0);
      expect(Number(b.count), `${b.id}: its count`).toBeGreaterThan(0);
      expect(b.label ?? "", `${b.id}: label names the count`).toContain(String(b.count));
    }
    for (const b of r.buttons) {
      expect(b.h, `${b.id}: a 32px target`).toBeGreaterThanOrEqual(32);
      expect(b.tab, `${b.id}: reachable by Tab`).toBe(0);
    }
    expect(r.buttons.find((b) => b.id === "start")?.on, "Start is the current one").toBe(true);
    expect(r.buttons.find((b) => b.id === "unfold")?.label).toBe("Open the list");
  });
}

test("S2 · every door unfolds the list with its own task open; Esc folds it back (1512)", async ({ page }) => {
  test.skip(!want("S2"));
  const vp = SIZES[1];
  await openStart(page, vp);
  const doors: string[] = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const sel = [...root.querySelectorAll<HTMLElement>('[data-twr-group]')].map((e) => `[data-twr-group="${e.getAttribute("data-twr-group")}"]`);
    sel.push(...[...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((e) => `[data-twa-pile="${e.getAttribute("data-twa-pile")}"]`));
    const dot = root.querySelector<HTMLElement>("[data-twa-dot]");
    if (dot) sel.push(`[data-twa-dot="${dot.getAttribute("data-twa-dot")}"]`);
    sel.push('[data-twa="start"]', '[data-twr="unfold"]');
    return sel;
  });
  expect(doors.length, "doors to try").toBeGreaterThanOrEqual(4);
  const out: Record<string, unknown>[] = [];
  for (const d of doors) {
    const el = page.locator(`${PG} ${d}`).first();
    const key = (await el.getAttribute("data-twr-open")) ?? (await el.getAttribute("data-twa-open")) ?? (await el.getAttribute("data-twa-dot"));
    await el.click();
    await page.waitForTimeout(700);
    const opened = await listState(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const back = await listState(page);
    out.push({ door: d, key, opened, back });
    expect(key, `${d}: names its task`).toBeTruthy();
    expect(opened.rail, `${d}: the rail is gone`).toBe(false);
    expect(opened.trayW!, `${d}: the list unfolded (${opened.trayW}px)`).toBeGreaterThan(300);
    expect(opened.openKey, `${d}: its own task is open`).toBe(key);
    expect(opened.openInView, `${d}: its row is in the list's view`).toBe(true);
    expect(back.run, `${d}: Esc returns to Where to start`).toBe(true);
    expect(back.rail, `${d}: Esc folds the list back to the rail`).toBe(true);
    expect(Math.abs(back.trayW! - 96)).toBeLessThanOrEqual(1);
  }
  note("S2-1512", out);
  /* the way-back row does the same as Esc */
  await page.locator(`${PG} [data-twa="start"]`).click();
  await page.waitForTimeout(700);
  await page.locator(`${PG} [data-twn="back"]`).click();
  await page.waitForTimeout(500);
  const viaRow = await listState(page);
  note("S2-wayback", viaRow);
  expect(viaRow.rail, "the way-back row folds the list back to the rail").toBe(true);
});
