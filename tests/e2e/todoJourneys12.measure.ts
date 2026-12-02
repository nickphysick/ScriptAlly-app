/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.2 — read off the rendered page (emulator harness account). The fit itself is todoFit.measure.ts.
 *   L2  a finished step that is not the last is one line high at 1512 (its height against a one-line row's)
 *   L3  below the breakpoint an open task shows the rail, its own group highlighted, for every kind; at 1512 the list
 *   L4  the list over the desk: opens from », folds on Esc and on a click outside with the answers kept; a task chosen
 *       switches the desk and folds it; focus goes in and comes back
 *   L5  resizing across the breakpoint mid-task keeps the answers
 *   L6  Snooze and Dismiss are words in the footer at 1280 (v1.1's fix)
 *   L7  below the breakpoint the success screen covers the desk's body, not the rail; the Signed screen the page
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoJourneys12.measure.ts --project=measure --workers=1
 * ⚠️ RUN AT ONE WORKER. L7 writes and puts the history back in the same run.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(240_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1-2";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const ONLY = process.env.TJ_ONLY ? new Set(process.env.TJ_ONLY.split(",")) : null;
const want = (l: string) => !ONLY || ONLY.has(l);
const readings: Record<string, unknown> = {};
const note = (k: string, v: unknown) => { readings[k] = v; };
const seed = (cmd: string, arg: unknown): Record<string, unknown> => {
  const out = execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 });
  return JSON.parse(out.trim().split("\n").pop()!);
};
const history = (qid: string): string => execFileSync("node", ["tests/e2e/todoStartHistory.mjs", qid], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!;
const pending = new Map<string, string>();
const remember = (qid: string, before: string) => { const f = join(tmpdir(), `sa-tj12-history-${qid}.json`); writeFileSync(f, before); pending.set(qid, f); };
const restore = (qid: string): string => execFileSync("node", ["tests/e2e/todoStartHistory.mjs", qid, "restore", pending.get(qid)!], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!;
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  for (const [qid, f] of pending) { const now = history(qid), before = readFileSync(f, "utf8"); if (now !== before) note(`restored-${qid}`, { equal: restore(qid) === before }); }
  const file = `${DIR}/readings.json`;
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {};
  writeFileSync(file, JSON.stringify({ ...prev, ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});
async function settle(page: Page, ms = 500) { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(ms); await page.mouse.move(2, 2); }
async function pin(page: Page) {
  await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0); const sc = root?.closest<HTMLElement>(".wpg-scroll"); if (sc) sc.scrollTop = sc.scrollHeight; });
  await page.waitForTimeout(300);
}
/** /todo with the first task open (the rail's »), settled and pinned */
async function openDesk(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.locator(`${PG} [data-twr="unfold"]`).click();
  await expect(page.locator(`${PG} [data-tws="desk-title"]`)).toBeVisible({ timeout: 20_000 });
  await settle(page, 700); await pin(page);
}
const isRail = (page: Page) => page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count().then((n) => n > 0);
const overOpen = (page: Page) => page.locator(`${PG} [data-tj="list-over"]`).count().then((n) => n > 0);
/** open a task of a kind: its row, through the list over the desk where the list is the rail */
async function openKind(page: Page, kind: string, match?: RegExp): Promise<string | null> {
  if (await isRail(page) && !(await overOpen(page))) { await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(400); }
  const rows = page.locator(`${PG} [data-tws-row][data-kind="${kind}"]`);
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    if (match && !match.test((await r.getAttribute("title")) ?? "")) continue;
    if (!(await r.isVisible())) continue;
    const key = await r.getAttribute("data-tws-row");
    await r.scrollIntoViewIfNeeded(); await r.click(); await settle(page, 600);
    return key;
  }
  if (await overOpen(page)) await page.keyboard.press("Escape");
  return null;
}
const deskTitle = (page: Page) => page.locator(`${PG} [data-tws="desk-title"]`).innerText();

/* ── L2 · one line ─────────────────────────────────────────────────────────────────────────────────── */
if (want("L2")) test("L2 · a finished step that is not the last is one line high at 1512", async ({ page }) => {
  await openDesk(page, { width: 1512, height: 982 });
  expect(await openKind(page, "send"), "a send task").toBeTruthy();
  await page.locator(`${PG} [data-tj="sent"]`).click();
  await page.locator(`${PG} [data-tj-when="today"]`).click();
  await settle(page, 400);
  const r = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    return [...root.querySelectorAll<HTMLElement>('[data-tws="desk"] .twn2-stp[data-st="done"]:not(:last-child)')].map((s) => {
      const b = s.querySelector<HTMLElement>(".twn2-tx b")!, cs = getComputedStyle(s);
      const line = parseFloat(getComputedStyle(b).lineHeight) || b.getBoundingClientRect().height;
      /* a one-line row: its padding and the taller of one line of text and its disc or button */
      const tallest = Math.max(line, ...[...s.children].filter((c) => !(c as HTMLElement).classList.contains("twn2-tx")).map((c) => (c as HTMLElement).getBoundingClientRect().height));
      return { key: s.getAttribute("data-tj-step"), h: Math.round(s.getBoundingClientRect().height), oneLine: Math.round(tallest + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)),
        titleTop: Math.round(b.getBoundingClientRect().top), summaryTop: Math.round((s.querySelector(".twn2-tx small") as HTMLElement | null)?.getBoundingClientRect().top ?? -1) };
    });
  });
  note("L2", r);
  await page.screenshot({ path: `${DIR}/shots/L2-one-line-1512.png` });
  expect(r.length, "finished steps that are not the last").toBeGreaterThanOrEqual(2);
  for (const s of r) {
    expect.soft(s.h, `${s.key}: one line high (${s.h} against ${s.oneLine})`).toBeLessThanOrEqual(s.oneLine + 1);
    expect.soft(Math.abs(s.titleTop - s.summaryTop), `${s.key}: title and summary on one line`).toBeLessThanOrEqual(4);
  }
});

/* ── L3 · the rail below the breakpoint, the list above it ─────────────────────────────────────────── */
const GROUP: Record<string, string> = { send: "wait", rr: "wait", offer: "wait", nudge: "nudge", quiet: "quiet", own: "yours" };
if (want("L3")) test("L3 · below the breakpoint an open task shows the rail with its group highlighted (1280); at 1512 the full list", async ({ page }) => {
  await openDesk(page, { width: 1280, height: 800 });
  const seen: Record<string, unknown> = {};
  for (const kind of Object.keys(GROUP)) {
    const key = await openKind(page, kind);
    /* ⚠️ the population: every kind, or the lock has failed (a missing task would pass it with nothing asserted) */
    expect(key, `L3 needs a ${kind} task`).toBeTruthy();
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
      return { rail: !!root.querySelector('[data-twr="rail"][data-twr-mode="desk"]'), on: [...root.querySelectorAll('[data-twr-group][data-on]')].map((b) => b.getAttribute("data-twr-group")),
        rows: root.querySelectorAll("[data-tws-row]").length, unfoldName: root.querySelector('[data-twr="unfold"]')?.getAttribute("aria-label") };
    });
    seen[kind] = r;
    expect.soft(r.rail, `${kind}: the rail`).toBe(true);
    expect.soft(r.on, `${kind}: its group highlighted`).toEqual([GROUP[kind]]);
    expect.soft(r.rows, `${kind}: no list rows beside the desk`).toBe(0);
    expect.soft(r.unfoldName).toBe("Open the list");
  }
  await page.screenshot({ path: `${DIR}/shots/L3-rail-1280.png` });
  note("L3.1280", seen);
  await page.setViewportSize({ width: 1512, height: 982 });
  await settle(page, 700);
  const wide = await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; return { rail: !!root.querySelector('[data-twr="rail"]'), rows: root.querySelectorAll("[data-tws-row]").length }; });
  note("L3.1512", wide);
  expect.soft(wide.rail, "at 1512 no rail").toBe(false);
  expect.soft(wide.rows, "at 1512 the full list").toBeGreaterThan(0);
});

/* ── L4 · the list over the desk ───────────────────────────────────────────────────────────────────── */
const listRead = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const over = root.querySelector<HTMLElement>('[data-tj="list-over"]'), ws = root.querySelector<HTMLElement>('[data-tws="workspace"]')!, desk = root.querySelector<HTMLElement>('[data-tws="desk"]');
  return { open: !!over, l: over ? Math.round(over.getBoundingClientRect().left - ws.getBoundingClientRect().left) : null, w: over ? Math.round(over.getBoundingClientRect().width) : null,
    deskL: desk ? Math.round(desk.getBoundingClientRect().left) : null, scrim: !!root.querySelector('[data-tj="scrim"]'), focusIn: !!over && over.contains(document.activeElement),
    focus: document.activeElement?.getAttribute("data-twr") ?? document.activeElement?.getAttribute("data-twr-group") ?? null };
});
if (want("L4")) test("L4 · the list over the desk (1280): », Esc, outside click with answers kept, a task chosen, focus", async ({ page }) => {
  await openDesk(page, { width: 1280, height: 800 });
  expect(await openKind(page, "send"), "a send task").toBeTruthy();
  await page.locator(`${PG} [data-tj="sent"]`).click();
  const deskL0 = (await listRead(page)).deskL;
  /* » opens it over the desk, at the list's width, the desk dimmed and not pushed; focus inside */
  await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(400);
  const a = await listRead(page);
  await page.screenshot({ path: `${DIR}/shots/L4-list-over-1280.png` });
  expect.soft(a.open, "» opens the list").toBe(true);
  expect.soft(a.l, "anchored to the workspace's left edge").toBe(0);
  expect.soft(a.w ?? 0, "at the list's normal width").toBeGreaterThanOrEqual(340);
  expect.soft(a.scrim, "the desk dimmed").toBe(true);
  expect.soft(a.deskL, "the desk not pushed").toBe(deskL0);
  expect.soft(a.focusIn, "focus moves into the list").toBe(true);
  /* Esc folds it, focus back on », the answer kept */
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  const b = await listRead(page);
  expect.soft(b.open, "Esc folds it").toBe(false);
  expect.soft(b.focus, "focus back on »").toBe("unfold");
  expect.soft(await page.locator(`${PG} [data-tj="sent"][aria-pressed="true"]`).count(), "the answers kept (Esc)").toBe(1);
  /* a click outside folds it, answers kept */
  await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(400);
  await page.mouse.click(1150, 500); await page.waitForTimeout(300);
  expect.soft((await listRead(page)).open, "a click outside folds it").toBe(false);
  expect.soft(await page.locator(`${PG} [data-tj="sent"][aria-pressed="true"]`).count(), "the answers kept (outside click)").toBe(1);
  /* a group button opens it at that group */
  await page.locator(`${PG} [data-twr-group="nudge"]`).click(); await page.waitForTimeout(500);
  expect.soft((await listRead(page)).open, "a group opens it").toBe(true);
  /* choosing a task switches the desk and folds the list back */
  const t0 = await deskTitle(page);
  const other = page.locator(`${PG} [data-tj="list-over"] [data-tws-row][data-kind="nudge"]`).first();
  await other.click(); await settle(page, 500);
  expect.soft((await listRead(page)).open, "choosing a task folds it").toBe(false);
  expect.soft(await deskTitle(page), "the desk switched").not.toBe(t0);
  /* Esc with the list folded does what it did: back to Where to start */
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  expect.soft(await page.locator(`${PG} [data-twa="run"]`).count(), "Esc with the list folded: Where to start, as before").toBe(1);
});

/* ── L5 · across the breakpoint mid-task ───────────────────────────────────────────────────────────── */
if (want("L5")) test("L5 · resizing across the breakpoint mid-task keeps the answers and reopens no finished step", async ({ page }) => {
  await openDesk(page, { width: 1512, height: 982 });
  expect(await openKind(page, "send"), "a send task").toBeTruthy();
  await page.locator(`${PG} [data-tj="sent"]`).click();
  await page.locator(`${PG} [data-tj-when="today"]`).click();
  const state = () => page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    return { steps: [...root.querySelectorAll("[data-tj-step]")].map((s) => `${s.getAttribute("data-tj-step")}:${s.getAttribute("data-st")}`).join(" "), rail: !!root.querySelector('[data-twr="rail"]'),
      date: root.querySelector('[data-tj="rt-date"]')?.textContent ?? null };
  });
  const s0 = await state();
  await page.setViewportSize({ width: 1280, height: 800 }); await settle(page, 700);
  const s1 = await state();
  await page.setViewportSize({ width: 1512, height: 982 }); await settle(page, 700);
  const s2 = await state();
  note("L5", { s0, s1, s2 });
  expect.soft(s1.rail, "narrowed: the rail").toBe(true);
  expect.soft(s2.rail, "widened: the list").toBe(false);
  expect.soft(s1.steps, "narrowing keeps the answers").toBe(s0.steps);
  expect.soft(s2.steps, "widening keeps the answers").toBe(s0.steps);
  expect.soft([s1.date, s2.date]).toEqual([s0.date, s0.date]);
});

/* ── L6 · the footer's words at 1280 ───────────────────────────────────────────────────────────────── */
if (want("L6")) test("L6 · Snooze and Dismiss are words in the footer at 1280, nothing past its edge", async ({ page }) => {
  await openDesk(page, { width: 1280, height: 800 });
  for (const kind of ["send", "nudge", "offer", "quiet"]) {
    expect(await openKind(page, kind), `L6 needs a ${kind} task`).toBeTruthy();
    const f = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
      const foot = root.querySelector<HTMLElement>('[data-tws="footer"]')!, fr = foot.getBoundingClientRect();
      return { words: [...foot.querySelectorAll<HTMLElement>(".tws-sb")].map((b) => b.innerText.trim()), over: Math.round(Math.max(0, ...[...foot.children].map((c) => c.getBoundingClientRect().right - fr.right))) };
    });
    note(`L6.${kind}`, f);
    /* RE-POINTED (To-do nudge or close v1 · Phase 3): the nudge and gone-quiet desks have no Dismiss — Snooze alone */
    expect.soft(f.words, `${kind}: Snooze and Dismiss, in words`).toEqual(kind === "nudge" || kind === "quiet" ? ["Snooze"] : ["Snooze", "Dismiss"]);
    expect.soft(f.over, `${kind}: nothing past the footer's edge`).toBe(0);
  }
});

/* ── L7 · the success and Signed screens below the breakpoint ──────────────────────────────────────── */
if (want("L7")) test("L7 · at 1280 the success screen covers the desk's body (not the rail); the Signed screen the page", async ({ page }) => {
  await openDesk(page, { width: 1280, height: 800 });
  const key = await openKind(page, "nudge");
  expect(key, "a nudge").toBeTruthy();
  const qid = key!.replace(/^task-[a-z]+-/, "");
  remember(qid, history(qid));
  await page.locator(`${PG} [data-twn="sent"]`).click();
  await page.locator(`${PG} [data-twn-when="today"]`).click();
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600);
  const s = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const R = (e: Element | null) => { const r = e?.getBoundingClientRect(); return r ? { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) } : null; };
    return { w: R(root.querySelector('[data-tj="success"]')), body: R(root.querySelector('[data-tws="desk"] .tws-wbody')), rail: R(root.querySelector('[data-twr="rail"]')) };
  });
  note("L7.success", s);
  await page.screenshot({ path: `${DIR}/shots/L7-success-1280.png` });
  expect.soft(JSON.stringify(s.w), "it covers the desk's body").toBe(JSON.stringify(s.body));
  expect.soft(s.w!.l, "not the rail").toBeGreaterThanOrEqual(s.rail!.r - 1);
  await page.locator(`${PG} [data-tj="success-undo"]`).click();
  await page.waitForTimeout(2500);
  expect.soft(history(qid), "Undo puts the history back").toBe(readFileSync(pending.get(qid)!, "utf8"));
  /* the Signed screen: the page below the top bar */
  const ok = await openKind(page, "offer");
  if (!ok) { note("L7.signed", "no offer"); return; }
  const oq = ok.replace(/^task-[a-z]+-/, "");
  remember(oq, history(oq));
  await page.locator(`${PG} [data-tj="answer"] [data-tj-pick="yes"]`).click();
  await page.locator(`${PG} [data-tj-when="today"]`).click();
  if (await page.locator(`${PG} [data-tj="others"]`).count()) await page.locator(`${PG} [data-tj="others"] [data-tj-pick="no"]`).click();
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator('[data-tj="signed"]')).toBeVisible({ timeout: 10_000 });
  const g = await page.evaluate(() => {
    const f = document.querySelector('[data-tj="signed"]')!.getBoundingClientRect();
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="root"]')].find((e) => e.getBoundingClientRect().height > 0)!.getBoundingClientRect();
    return Math.abs(f.top - root.top) < 1 && Math.abs(f.left - root.left) < 1 && Math.abs(f.right - root.right) < 1 && Math.abs(f.bottom - window.innerHeight) < 1;
  });
  await page.screenshot({ path: `${DIR}/shots/L7-signed-1280.png` });
  note("L7.signed", g);
  expect.soft(g, "the Signed screen covers the page below the top bar").toBe(true);
  await page.locator('[data-tj="signed-undo"]').click();
  await page.waitForTimeout(2500);
  expect.soft(history(oq), "Undo puts the offer back").toBe(readFileSync(pending.get(oq)!, "utf8"));
});
