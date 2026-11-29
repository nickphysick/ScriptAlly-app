/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.2 — THE FIT, read off the rendered page (emulator harness account), for every desk at every step:
 * send a partial, a full, a revision; a nudge; an offer; close or keep waiting; an own task. Per step it records the room
 * above the footer (the footer's top less the bottom of the last thing in the questions column; negative runs under),
 * whether the questions column scrolls, whether the page scrolls (once pinned), and the reply-time card's height.
 *   F-1280, F-1512   gated: no scroll in the questions column or the page, and ≥ 8px above the footer, every desk and step
 *   F-1920           gated: no worse than the figures in FIT_1920_BEFORE (the build before this work), where given
 *   F-1366, F-1440   recorded only
 * The population is proved first: a task of every kind, or the run has failed.
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoFit.measure.ts --project=measure --workers=1
 * Nothing is saved: no step presses Log it.
 */
import { expect, test, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1-2";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const ONLY = process.env.FIT_ONLY ? new Set(process.env.FIT_ONLY.split(",")) : null;
const SIZES: { w: number; h: number; gate: "fit" | "no-worse" | "none" }[] = [
  { w: 1280, h: 800, gate: "fit" }, { w: 1512, h: 982, gate: "fit" }, { w: 1920, h: 1080, gate: "no-worse" },
  { w: 1366, h: 768, gate: "none" }, { w: 1440, h: 900, gate: "none" },
];
/* the 1920 figures before this work (room above the footer per desk/step), read from FIT_BEFORE if set */
const BEFORE: Record<string, number> = process.env.FIT_BEFORE && existsSync(process.env.FIT_BEFORE)
  ? Object.fromEntries(Object.entries(JSON.parse(readFileSync(process.env.FIT_BEFORE, "utf8")) as Record<string, { rows: { id: string; room: number }[] }>)
    .filter(([k]) => k === "fit-1920").flatMap(([, v]) => v.rows.map((r) => [r.id, r.room]))) : {};

const readings: Record<string, unknown> = {};
const seed = (cmd: string, arg: unknown): Record<string, unknown> => {
  const out = execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 });
  return JSON.parse(out.trim().split("\n").pop()!);
};
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const file = `${DIR}/fit.json`;
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {};
  writeFileSync(file, JSON.stringify({ ...prev, ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});

async function settle(page: Page, ms = 500) { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(ms); await page.mouse.move(2, 2); }
async function pin(page: Page) {
  await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0); const sc = root?.closest<HTMLElement>(".wpg-scroll"); if (sc) sc.scrollTop = sc.scrollHeight; });
  await page.waitForTimeout(300);
}
/** the rows the list holds, by kind and title (the list open, or opened over the desk where it is the rail) */
async function rows(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws="page"] [data-tws-row]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute("data-tws-row")!, kind: e.getAttribute("data-kind")!, title: e.getAttribute("title") ?? "" })));
}
/** open a task by key: its row in the list, or — where the list is the rail — through the list opened over the desk */
async function openTask(page: Page, key: string) {
  const row = page.locator(`${PG} [data-tws-row="${key}"]`);
  if (!(await row.isVisible().catch(() => false))) {
    const open = page.locator(`${PG} [data-twr="unfold"]`);
    if (await open.isVisible().catch(() => false)) await open.click();
    await page.waitForTimeout(500);
  }
  await row.scrollIntoViewIfNeeded();
  await row.click();
  await settle(page, 700);
  await pin(page);
}
const fit = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const q = root.querySelector<HTMLElement>('[data-tws="questions"]');
  const foot = root.querySelector<HTMLElement>('[data-tws="footer"]');
  const sc = root.closest<HTMLElement>(".wpg-scroll");
  if (!q || !foot) return null;
  const last = [...q.children].filter((c) => (c as HTMLElement).offsetParent).pop() as HTMLElement | undefined;
  /* the bottom of the last thing in the column, as laid out (the column's own scroll undone) */
  const bottom = (last?.getBoundingClientRect().bottom ?? q.getBoundingClientRect().top) + q.scrollTop;
  const rt = root.querySelector<HTMLElement>('[data-tws="desk"] .tjr');
  return {
    room: Math.round(foot.getBoundingClientRect().top - bottom), qScrolls: q.scrollHeight > q.clientHeight + 1, qOver: q.scrollHeight - q.clientHeight,
    pageScrolls: sc ? sc.scrollHeight - sc.clientHeight - sc.scrollTop > 1 : false, rt: rt ? Math.round(rt.getBoundingClientRect().height) : null,
    qw: Math.round(q.getBoundingClientRect().width),
    wpW: (() => { const wp = root.querySelector<HTMLElement>('[data-tws="desk"] .tws-wp'); return wp ? Math.round(wp.getBoundingClientRect().width) : null; })(),
    rail: !!root.querySelector('[data-twr="rail"]'),
  };
});

type Row = { id: string; desk: string; step: string; room: number; qScrolls: boolean; qOver: number; pageScrolls: boolean; rt: number | null; qw: number; wpW?: number | null; rail?: boolean };
const DESKS = ["send-partial", "send-full", "send-revision", "nudge", "offer", "close", "own"] as const;

for (const vp of SIZES) if (!ONLY || ONLY.has(String(vp.w))) test(`fit at ${vp.w}×${vp.h}: every desk, every step`, async ({ page }) => {
  await openRoute(page, "/todo", { width: vp.w, height: vp.h });
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.locator(`${PG} [data-twr="unfold"]`).click();
  await expect(page.locator(`${PG} [data-tws="desk-title"]`)).toBeVisible({ timeout: 20_000 });
  await settle(page, 800); await pin(page);
  /* below the breakpoint the list is the rail while a task is open: read its rows through the list opened over the desk */
  const over = await page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count() > 0;
  if (over) { await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(500); }
  /* every group open, so every row is in the list (Housekeeping starts folded) */
  for (const g of ["wait", "nudge", "quiet", "yours"]) {
    const shut = page.locator(`${PG} .tjl-tray[data-tjl="${g}"][data-shut] .tws-gb`);
    if (await shut.count()) await shut.click();
  }
  const all = await rows(page);
  if (over) { await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
  const pick: Record<(typeof DESKS)[number], string | undefined> = {
    "send-partial": all.find((r) => r.kind === "send" && /your partial$/.test(r.title))?.key,
    "send-full": all.find((r) => r.kind === "send" && /your full$/.test(r.title))?.key,
    "send-revision": all.find((r) => r.kind === "rr")?.key,
    nudge: all.find((r) => r.kind === "nudge")?.key, offer: all.find((r) => r.kind === "offer")?.key,
    close: all.find((r) => r.kind === "quiet")?.key, own: all.find((r) => r.kind === "own")?.key,
  };
  /* ⚠️ the population: a task of every kind, or this run has failed */
  for (const d of DESKS) expect(pick[d], `the harness has a task for ${d}`).toBeTruthy();
  const out: Row[] = [];
  const take = async (desk: string, step: string) => {
    await settle(page, 450);
    const f = await fit(page);
    if (!f) { out.push({ id: `${desk}/${step}`, desk, step, room: NaN, qScrolls: true, qOver: NaN, pageScrolls: true, rt: null, qw: 0, wpW: null, rail: false }); return; }
    out.push({ id: `${desk}/${step}`, desk, step, ...f });
    await page.screenshot({ path: `${DIR}/shots/fit-${vp.w}-${desk}-${step}.png` });
  };
  const click = async (sel: string) => { const l = page.locator(`${PG} ${sel}`).first(); if (await l.isVisible().catch(() => false)) { await l.click(); return true; } return false; };
  for (const d of DESKS) {
    await openTask(page, pick[d]!);
    if (d.startsWith("send")) {
      await take(d, "1-open");
      await click('[data-tj="sent"]'); await take(d, "2-when");
      await click('[data-tj-when="today"]'); await take(d, "3-reply");
      await click('[data-tj="reply-ok"]'); await take(d, "4-ready");
    } else if (d === "nudge") {
      await take(d, "1-open");
      await click('[data-twn="sent"]'); await take(d, "2-when");
      await click('[data-twn-when="today"]'); await take(d, "3-ready");
    } else if (d === "offer") {
      await take(d, "1-open");
      await click('[data-tj="answer"] [data-tj-pick="yes"]'); await take(d, "2-when");
      await click('[data-tj-when="today"]'); await take(d, "3-others");
      await click('[data-tj="others"] [data-tj-pick="no"]'); await take(d, "4-ready");
    } else if (d === "close") {
      await take(d, "1-open");
      await click('[data-tj-pick="close"]'); await take(d, "2-close");
      await click('[data-tj-pick="wait"]'); await take(d, "3-longer");
      await click('[data-tj="longer-ok"]'); await take(d, "4-longer-set");
    } else {
      await take(d, "1-open");
    }
  }
  readings[`fit-${vp.w}`] = { size: `${vp.w}×${vp.h}`, rows: out };
  if (vp.gate === "fit") for (const r of out) {
    expect.soft(r.qScrolls, `${r.id} at ${vp.w}: the questions column does not scroll (over by ${r.qOver}px)`).toBe(false);
    expect.soft(r.pageScrolls, `${r.id} at ${vp.w}: the page does not scroll`).toBe(false);
    expect.soft(r.room, `${r.id} at ${vp.w}: at least 8px above the footer`).toBeGreaterThanOrEqual(8);
  }
  if (vp.gate === "no-worse") for (const r of out) if (r.id in BEFORE) expect.soft(r.room, `${r.id} at 1920: no worse than before (${BEFORE[r.id]})`).toBeGreaterThanOrEqual(BEFORE[r.id] - 1);
});
