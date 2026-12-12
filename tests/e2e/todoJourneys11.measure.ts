/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.1 (design-refs/todo-journeys-v1-1/) — read off the rendered page (emulator harness account).
 *   K1  the waiting label follows the sent date (Today, Yesterday, the ask day, Change)
 *   K2  reply time, redrawn: no capitals; the date and chip move with the slider; I don't know; inside its card (3 sizes)
 *   K3  the success screen: covers both columns, not the list; the new stage's ground (send, nudge, close); a hover holds
 *       it past 4.5s; Undo puts the history back and the answers stay
 *   K4  left alone, it moves on by itself after 4.5s (the history then put back by todoStartHistory.mjs)
 *   K5  Give it longer: "It comes back on", "Back on your list", no typing dots
 *   K6  Where to start: no two discs closer than 22px
 *   K7  turned down, end to end
 *   K8  Esc on the Signed screen
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoJourneys11.measure.ts --project=measure --workers=1
 * ⚠️ RUN AT ONE WORKER. Every write is put back in the same run.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(240_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1-1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const SIZES = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }, { width: 1920, height: 1080 }];
const ONLY = process.env.TJ_ONLY ? new Set(process.env.TJ_ONLY.split(",")) : null;
const want = (lock: string) => !ONLY || ONLY.has(lock);
const readings: Record<string, unknown> = {};
const note = (k: string, v: unknown) => { readings[k] = v; };
const seed = (cmd: string, arg: unknown): Record<string, unknown> => {
  const out = execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 });
  return JSON.parse(out.trim().split("\n").pop()!);
};
/* the query's stored history (todoStartHistory.mjs), read before a write and put back where no Undo is pressed */
const history = (qid: string): string => execFileSync("node", ["tests/e2e/todoStartHistory.mjs", qid], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!;
const pending = new Map<string, string>();
const remember = (qid: string, before: string) => { const f = join(tmpdir(), `sa-tj11-history-${qid}.json`); writeFileSync(f, before); pending.set(qid, f); };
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

async function settle(page: Page, ms = 600) { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(ms); await page.mouse.move(2, 2); }
async function pin(page: Page) {
  await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0); const sc = root?.closest<HTMLElement>(".wpg-scroll"); if (sc) sc.scrollTop = sc.scrollHeight; });
  await page.waitForTimeout(400);
}
async function openList(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.locator(`${PG} [data-twr="unfold"]`).click();
  /* RE-POINTED (To-do journeys v1.2 · Phase 4): below 1459px an open task shows the list as its rail, so the desk is
     waited for, not an open row */
  await expect(page.locator(`${PG} [data-tws="desk-title"]`)).toBeVisible({ timeout: 20_000 });
  await settle(page, 900);
  await pin(page);
}
async function openKind(page: Page, kind: string): Promise<boolean> {
  /* RE-POINTED (v1.2 · Phase 4): where the list is the rail, its rows are reached through the list opened over the desk */
  if (await page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count() && !(await page.locator(`${PG} [data-tj="list-over"]`).count())) {
    await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(400);
  }
  const row = page.locator(`${PG} [data-tws-row][data-kind="${kind}"]`).first();
  if (!(await row.count())) { if (await page.locator(`${PG} [data-tj="list-over"]`).count()) await page.keyboard.press("Escape"); return false; }
  await row.click(); await settle(page, 700);
  return true;
}
const openKey = (page: Page) => page.locator(`${PG} [data-tws-row][aria-current="true"]`).getAttribute("data-tws-row");
const qidOf = (key: string) => key.replace(/^task-[a-z]+-/, "");
const label = (page: Page) => page.locator(`${PG} [data-tj="timeline"] [data-twn-lab="note"]`).innerText();
/* a send desk with step 1 confirmed */
async function sendTo(page: Page) {
  await page.locator(`${PG} [data-tj="sent"]`).click();
}
const success = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const w = root.querySelector<HTMLElement>('[data-tj="success"]');
  if (!w) return null;
  const R = (e: Element | null) => { const r = e?.getBoundingClientRect(); return r ? { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) } : null; };
  return {
    box: R(w), body: R(root.querySelector('[data-tws="desk"] .tws-wbody')), tray: R(root.querySelector('[data-tws="tray"]')), bar: R(root.querySelector('[data-tws="desk"] .tws-wh')),
    ground: getComputedStyle(w).backgroundColor, stamp: w.querySelector('[data-tj="success-stamp"]')?.firstChild?.textContent ?? "",
    line: w.querySelector('[data-tj="success-line"]')?.textContent ?? "", sub: w.querySelector('[data-tj="success-sub"]')?.textContent ?? "",
    next: w.querySelector('[data-tj="success-next"]')?.textContent?.trim() ?? "", role: w.getAttribute("role"), live: w.getAttribute("aria-live"),
    lineColour: getComputedStyle(w.querySelector("h2")!).color, subColour: getComputedStyle(w.querySelector("p")!).color,
  };
});
/* WCAG contrast of two "rgb(r, g, b)" strings */
const contrast = (a: string, b: string) => {
  const L = (c: string) => { const [r, g, bl] = (c.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/* the plumage tokens (lib/stageColours) */
const GROUND: Record<string, string> = {
  partial: "rgb(235, 176, 174)", full: "rgb(185, 201, 218)", revision: "rgb(185, 201, 218)", nudge: "rgb(239, 230, 214)", closed: "rgb(236, 234, 230)", paper: "rgb(246, 242, 236)",
};
function covers(s: NonNullable<Awaited<ReturnType<typeof success>>>) {
  expect.soft(s.box && s.body && Math.abs(s.box.l - s.body.l) <= 1 && Math.abs(s.box.r - s.body.r) <= 1 && Math.abs(s.box.t - s.body.t) <= 1 && Math.abs(s.box.b - s.body.b) <= 1, `it covers both columns: ${JSON.stringify([s.box, s.body])}`).toBe(true);
  expect.soft(s.box!.l, "not the list").toBeGreaterThanOrEqual(s.tray!.r - 1);
  expect.soft(s.box!.t, "below the navy bar").toBeGreaterThanOrEqual(s.bar!.b - 1);
  expect.soft(contrast(s.lineColour, s.ground), "the line meets 4.5:1").toBeGreaterThanOrEqual(4.5);
  expect.soft(contrast(s.subColour, s.ground), "the sub-line meets 4.5:1").toBeGreaterThanOrEqual(4.5);
  expect.soft([s.role, s.live]).toEqual(["status", "polite"]);
}

/* ── K1 · the waiting label follows the sent date ───────────────────────────────────────────────────────────── */
if (want("K1")) test("K1 · the waiting label: to today, then Waited {n} days; Yesterday one fewer; the ask day; Change (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  expect(await openKind(page, "send"), "a send task").toBe(true);
  const first = (await page.locator(`${PG} [data-tj="head"] h2`).innerText()).split(" ")[0];
  const before = await label(page);
  await sendTo(page);
  await page.locator(`${PG} [data-tj-when="today"]`).click(); await settle(page, 300);
  const today = await label(page);
  await page.locator(`${PG} [data-tj-step="when"] [data-tj="change"]`).click();
  const afterChange = await label(page);
  await page.locator(`${PG} [data-tj-when="yesterday"]`).click(); await settle(page, 300);
  const yest = await label(page);
  await page.screenshot({ path: `${DIR}/shots/K1-waited.png` });
  await page.locator(`${PG} [data-tj-step="when"] [data-tj="change"]`).click();
  await page.locator(`${PG} [data-tj-when="other"]`).click();
  /* the ask day: the earliest open day (the calendar opens no day before the ask) */
  const prev = page.locator(`${PG} [data-mg="prev"]`);
  /* v3.2: the first send is now the longest-waited (958 days in the harness), so the calendar goes further back than two years */
  for (let i = 0; i < 48 && (await prev.isEnabled()); i++) await prev.click();
  await page.locator(`${PG} .mg-day:not([disabled])`).first().click(); await settle(page, 300);
  const askDay = await label(page);
  note("K1", { first, before, today, afterChange, yest, askDay });
  const n = (t: string) => Number(/(\d+)/.exec(t)?.[1] ?? NaN);
  expect.soft(before).toMatch(/^Waiting on you for \d+ days?$/);
  expect.soft(today).toMatch(/^(Waited \d+ days?|Sent the day .+ asked)$/);
  expect.soft(n(today), "to today, Waited equals the wait so far").toBe(n(before));
  expect.soft(afterChange, "Change goes back to waiting").toBe(before);
  if (n(today) > 1) expect.soft(n(yest), "Yesterday: one fewer").toBe(n(today) - 1);
  expect.soft(askDay).toBe(`Sent the day ${first} asked`);
});

/* ── K2 · reply time, redrawn ─────────────────────────────────────────────────────────────────────────── */
const rt = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const c = root.querySelector<HTMLElement>(".tjr")!;
  const card = root.querySelector('[data-tj="steps"]')!.getBoundingClientRect(), cr = c.getBoundingClientRect();
  const caps = [...c.querySelectorAll<HTMLElement>("*")].concat(c).filter((e) => { const cs = getComputedStyle(e); return cs.textTransform === "uppercase" || /small-caps|all-small-caps/.test(cs.fontVariant + " " + cs.fontVariantCaps); }).map((e) => e.className || e.tagName);
  const over = Math.max(0, ...[...c.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getBoundingClientRect().right - cr.right));
  const q = root.querySelector<HTMLElement>('[data-tws="questions"]')!;
  return {
    caps, over: Math.round(over * 10) / 10, cardOver: Math.round((cr.right - card.right) * 10) / 10, scrollLeft: q.scrollLeft, pageX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    date: c.querySelector('[data-tj="rt-date"]')?.textContent ?? "", chip: c.querySelector('[data-tj="rt-weeks"]')?.textContent ?? "",
    switch: !!c.querySelector('[data-tj="remind"]'), inert: c.querySelector(".tjr-s")?.hasAttribute("inert") ?? false, notch: c.querySelector('[data-tj="rt-notch"]')?.getAttribute("title") ?? null,
    h: Math.round(cr.height), footRoom: Math.round(root.querySelector('[data-tws="footer"]')!.getBoundingClientRect().top - root.querySelector('[data-tj="steps"]')!.getBoundingClientRect().bottom),
    qOver: q.scrollHeight - q.clientHeight,
    /* the footer: Snooze and Dismiss in words, nothing past its edge */
    foot: (() => { const f = root.querySelector<HTMLElement>('[data-tws="footer"]')!, fr = f.getBoundingClientRect();
      return { words: [...f.querySelectorAll<HTMLElement>(".tws-sb")].map((b) => b.innerText.trim()), over: Math.round(Math.max(0, ...[...f.children].map((c) => c.getBoundingClientRect().right - fr.right)) * 10) / 10 }; })(),
  };
});
if (want("K2")) for (const vp of SIZES) test(`K2 · reply time, redrawn, at ${vp.width}: no capitals, the date and chip move, I don't know, inside its card`, async ({ page }) => {
  await openList(page, vp);
  expect(await openKind(page, "send"), "a send task").toBe(true);
  await sendTo(page);
  await page.locator(`${PG} [data-tj-when="today"]`).click(); await settle(page, 400);
  const a = await rt(page);
  await page.screenshot({ path: `${DIR}/shots/K2-reply-${vp.width}.png` });
  expect.soft(a.caps, "no capitals in the control").toEqual([]);
  expect.soft(a.date).toMatch(/^[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}$/);
  expect.soft(a.notch ?? "").toMatch(/^(Their usual|Usual for a (partial|full|revision))$/);
  expect.soft(a.over, "nothing runs past the control").toBeLessThanOrEqual(0.5);
  expect.soft(a.cardOver, "the control inside its card").toBeLessThanOrEqual(0.5);
  expect.soft(a.scrollLeft, "no sideways scroll").toBe(0);
  expect.soft(a.pageX, "no page sideways scroll").toBeLessThanOrEqual(0);
  expect.soft(a.foot.words, "Snooze and Dismiss, in words").toEqual(["Snooze", "Dismiss"]);
  expect.soft(a.foot.over, "nothing past the footer's edge").toBeLessThanOrEqual(0.5);
  /* arrow keys move it a week at a time; the date and the chip follow */
  await page.locator(`${PG} .tjr input[type="range"]`).focus();
  await page.keyboard.press("ArrowRight");
  const b = await rt(page);
  expect.soft(Number(/\d+/.exec(b.chip)?.[0]), "the chip moves a week").toBe(Number(/\d+/.exec(a.chip)?.[0]) + 1);
  expect.soft(b.date, "the date moves").not.toBe(a.date);
  /* I don't know: No date yet, ?, the slider dimmed and still, no switch */
  await page.locator(`${PG} [data-tj="rt-unknown"]`).click();
  const u = await rt(page);
  await page.screenshot({ path: `${DIR}/shots/K2-unknown-${vp.width}.png` });
  expect.soft([u.date, u.chip.replace(/\s+/g, "")]).toEqual(["No date yet", "?weeks"]);
  expect.soft(u.inert, "the slider cannot be moved").toBe(true);
  expect.soft(u.switch, "no switch").toBe(false);
  await page.locator(`${PG} [data-tj="rt-unknown"]`).click();
  /* step three open: the room left above the footer */
  note(`K2.${vp.width}`, { a, b, u });
});

/* ── K3 · the success screen ───────────────────────────────────────────────────────────────────────────── */
if (want("K3")) test("K3 · the success screen: send, nudge and close — both columns, the new stage's ground, a hover holds it, Undo (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  /* a send: Log it, the screen, hover past 4.5s, Undo with the answers intact */
  expect(await openKind(page, "send")).toBe(true);
  await sendTo(page);
  await page.locator(`${PG} [data-tj-when="today"]`).click();
  await page.locator(`${PG} [data-tj="reply-ok"]`).click();
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(700);
  const s = (await success(page))!;
  note("K3.send", s);
  await page.screenshot({ path: `${DIR}/shots/K3-success-send.png` });
  covers(s);
  const kind = /Your (\w+) is with/.exec(s.line)?.[1] ?? "";
  expect.soft(s.stamp).toBe("Sent");
  expect.soft(s.ground, `the ${kind} sent stage's colour`).toBe(GROUND[kind]);
  const mount0 = await page.locator(`${PG} [data-tj="success"]`).getAttribute("data-tj-mount");
  await page.locator(`${PG} [data-tj="success"]`).hover();
  await page.waitForTimeout(300);
  const paused = await page.locator(`${PG} [data-tj="success"]`).getAttribute("data-paused").catch(() => "gone");
  await page.waitForTimeout(5700);
  const mount1 = await page.locator(`${PG} [data-tj="success"]`).getAttribute("data-tj-mount", { timeout: 1000 }).catch(() => "gone");
  note("K3.hover", { mount0, paused, mount1 });
  expect.soft(await page.locator(`${PG} [data-tj="success"]`).isVisible(), "a hover holds it past 4.5 seconds").toBe(true);
  if (await page.locator(`${PG} [data-tj="success-undo"]`).isVisible()) await page.locator(`${PG} [data-tj="success-undo"]`).click();
  await page.waitForTimeout(2500);
  expect.soft(await page.locator(`${PG} [data-tj="success"]`).count()).toBe(0);
  expect.soft(await page.locator(`${PG} [data-tj="sent"][aria-pressed="true"]`).count(), "Undo returns to the desk with its answers").toBe(1);

  /* a nudge: the query-sent stage's colour; Undo leaves the history as it was */
  expect(await openKind(page, "nudge")).toBe(true);
  const nk = (await openKey(page))!;
  const before = history(qidOf(nk));
  remember(qidOf(nk), before);
  await page.locator(`${PG} [data-twn="sent"]`).click();
  await page.locator(`${PG} [data-twn-when="today"]`).click();
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(700);
  const n = (await success(page))!;
  note("K3.nudge", n);
  await page.screenshot({ path: `${DIR}/shots/K3-success-nudge.png` });
  covers(n);
  expect.soft([n.stamp, n.ground]).toEqual(["Nudged", GROUND.nudge]);
  expect.soft(n.line).toMatch(/^Your nudge is with .+\.$/);
  await page.locator(`${PG} [data-tj="success-undo"]`).click();
  await page.waitForTimeout(2500);
  expect.soft(history(qidOf(nk)), "Undo leaves the query's history as it was").toBe(before);

  /* a close: the closed grey */
  if (await openKind(page, "quiet")) {
    const ck = (await openKey(page))!;
    const cb = history(qidOf(ck));
    remember(qidOf(ck), cb);
    await page.locator(`${PG} [data-tj-pick="close"]`).click();
    await page.locator(`${PG} [data-tws="primary"]`).click();
    await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(700);
    const c = (await success(page))!;
    note("K3.close", c);
    await page.screenshot({ path: `${DIR}/shots/K3-success-closed.png` });
    covers(c);
    expect.soft([c.stamp, c.ground]).toEqual(["Closed", GROUND.closed]);
    await page.locator(`${PG} [data-tj="success-undo"]`).click();
    await page.waitForTimeout(2500);
    expect.soft(history(qidOf(ck)), "Undo puts the close back").toBe(cb);
  }
});

/* ── K4 · left alone, it moves on ───────────────────────────────────────────────────────────────────────── */
if (want("K4")) test("K4 · left alone, the success screen leaves after 4.5 seconds for the next task (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  expect(await openKind(page, "nudge")).toBe(true);
  const key = (await openKey(page))!;
  remember(qidOf(key), history(qidOf(key)));
  await page.locator(`${PG} [data-twn="sent"]`).click();
  await page.locator(`${PG} [data-twn-when="today"]`).click();
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.mouse.move(2, 2);
  const next = (await success(page))!.next;
  await page.waitForTimeout(3500);
  const at35 = await page.locator(`${PG} [data-tj="success"]`).count();
  await page.waitForTimeout(2500);
  const gone = await page.locator(`${PG} [data-tj="success"]`).count();
  const open = await openKey(page).catch(() => null);
  note("K4", { key, next, at35, gone, open });
  const after = restore(qidOf(key));
  expect(after, "the history put back").toBe(readFileSync(pending.get(qidOf(key))!, "utf8"));
  pending.delete(qidOf(key));
  expect.soft(at35, "still there at 3.5 seconds").toBe(1);
  expect.soft(gone, "gone after 4.5 seconds").toBe(0);
  expect.soft(open, "on to the next task").not.toBe(key);
});

/* ── K5 · Give it longer, said truthfully ──────────────────────────────────────────────────────────────── */
if (want("K5")) test("K5 · Give it longer: it comes back on, Back on your list, no typing dots (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, "quiet"))) { note("K5", "no gone-quiet task"); test.skip(true); return; }
  await page.locator(`${PG} [data-tj-pick="wait"]`).click();
  await settle(page, 300);
  const pre = await page.evaluate(() => ({ dots: !!document.querySelector('[data-tws="preview"] [data-qc1522="draft"], [data-tws="preview"] .qc153-typing, [data-tws="preview"] [data-typing]'),
    hero: document.querySelector('[data-tj="longer"] .tjr-d span')?.textContent ?? "" }));
  await page.locator(`${PG} [data-tj="longer-ok"]`).click(); await settle(page, 900);
  const r = await page.evaluate(() => ({
    sum: document.querySelector('[data-tj-step="longer"] [data-tj="step-line"]')?.textContent ?? "",
    point: document.querySelector('[data-twn-lab="next"]')?.textContent ?? "",
    preview: (document.querySelector('[data-tws="preview"]') as HTMLElement | null)?.innerText ?? "",
  }));
  note("K5", { pre, r });
  await page.screenshot({ path: `${DIR}/shots/K5-longer.png` });
  expect.soft(pre.hero).toBe("It comes back on");
  expect.soft(r.sum).toMatch(/^It comes back on [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}\.$/);
  expect.soft(r.point).toMatch(/^Back on your list\d{1,2} [A-Z][a-z]{2}$/);
  expect.soft(r.sum + r.point, "never reminder").not.toMatch(/remind/i);
});

/* ── K6 · Where to start: no overlapping discs ─────────────────────────────────────────────────────────── */
if (want("K6")) for (const vp of SIZES) test(`K6 · the waiting line's discs are at least 22px apart, each its own target, at ${vp.width}`, async ({ page }) => {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  await settle(page); await pin(page);
  const { d, lineW } = await page.evaluate(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-tws="page"] [data-twa-dot]')].filter((e) => e.getBoundingClientRect().width > 0);
    return { lineW: (els[0]?.offsetParent?.querySelector<HTMLElement>(".tsv-axis")?.clientWidth ?? 0) + 28,
      d: els.map((e) => { const r = e.getBoundingClientRect(); return { key: e.getAttribute("data-twa-dot"), cx: r.left + r.width / 2, title: e.getAttribute("title") }; }).sort((a, b) => a.cx - b.cx) };
  });
  /* RE-POINTED (Where to start v3): the line is capped, so it is read along its own axis; on a short screen it steps aside
     (todoStart3.measure.ts V7), and then there is nothing to read */
  if (vp.width < 1459 && await page.locator(`${PG} [data-tsv-drop="line"]`).count()) { note(`K6.${vp.width}`, "the line has stepped aside"); return; }
  const gaps = d.slice(1).map((p, i) => Math.round((p.cx - d[i].cx) * 10) / 10);
  /* 22px; or, where the line cannot hold every disc 22px apart, the widest even gap that fits (lib/todoArrival) */
  const floor = Math.min(22, (lineW - 28) / Math.max(1, d.length - 1));
  note(`K6.${vp.width}`, { n: d.length, lineW, floor: Math.round(floor * 10) / 10, gaps });
  expect(d.length, "discs on the line").toBeGreaterThan(1);
  for (const g of gaps) expect.soft(g, `at least ${Math.round(floor * 10) / 10}px apart (22, or the widest that fits)`).toBeGreaterThanOrEqual(floor - 0.5);
  expect.soft(new Set(d.map((p) => p.title)).size, "each its own tooltip").toBe(d.length);
  /* each its own click target: the centre of each disc is that disc */
  const hits = await page.evaluate((pts) => pts.map((p) => { const el = [...document.querySelectorAll<HTMLElement>(`[data-twa-dot="${p.key}"]`)].find((e) => e.getBoundingClientRect().width > 0)!; const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("[data-twa-dot]")?.getAttribute("data-twa-dot") === p.key; }), d);
  expect.soft(hits.every(Boolean), "each disc its own click target").toBe(true);
  await page.screenshot({ path: `${DIR}/shots/K6-line-${vp.width}.png` });
});

/* ── K7 · turned down, end to end ──────────────────────────────────────────────────────────────────────── */
if (want("K7")) test("K7 · an offer turned down: the answer, when, Log your answer, the success screen, Undo (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, "offer"))) { note("K7", "no offer"); test.skip(true); return; }
  const key = (await openKey(page))!;
  const before = history(qidOf(key));
  remember(qidOf(key), before);
  const P = `${PG} [data-tj-kind="offer"]`;
  await page.locator(`${P} [data-tj="answer"] [data-tj-pick="no"]`).click();
  await page.locator(`${P} [data-tj-when="today"]`).click();
  await settle(page, 600);
  expect.soft(await page.locator(`${P} [data-tj="others"]`).count(), "no question about the others after a no").toBe(0);
  await page.screenshot({ path: `${DIR}/shots/K7-declined-ready.png` });
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(700);
  const s = (await success(page))!;
  note("K7", s);
  await page.screenshot({ path: `${DIR}/shots/K7-success-declined.png` });
  covers(s);
  expect.soft(await page.locator('[data-tj="signed"]').count(), "not the full-screen moment").toBe(0);
  expect.soft([s.stamp, s.ground]).toEqual(["Logged", GROUND.closed]);
  expect.soft(s.line).toMatch(/^You turned .+’s offer down\.$/);
  expect.soft(s.sub).toMatch(/^.+’s query is closed\. \d+ (query is|queries are) still with agents\.$/);
  await page.locator(`${PG} [data-tj="success-undo"]`).click();
  await page.waitForTimeout(2500);
  expect.soft(history(qidOf(key)), "Undo leaves the offer's history as it was").toBe(before);
  expect.soft(await page.locator(P).count(), "the offer is back on the desk").toBe(1);
});

/* ── K8 · Esc on the Signed screen ─────────────────────────────────────────────────────────────────────── */
if (want("K8")) test("K8 · Esc on the Signed screen does what Back to my list does (1512)", async ({ page }) => {
  await openList(page, SIZES[1]);
  if (!(await openKind(page, "offer"))) { note("K8", "no offer"); test.skip(true); return; }
  const key = (await openKey(page))!;
  remember(qidOf(key), history(qidOf(key)));
  const P = `${PG} [data-tj-kind="offer"]`;
  await page.locator(`${P} [data-tj="answer"] [data-tj-pick="yes"]`).click();
  await page.locator(`${P} [data-tj-when="today"]`).click();
  if (await page.locator(`${P} [data-tj="others"]`).count()) await page.locator(`${P} [data-tj="others"] [data-tj-pick="no"]`).click();
  await page.locator(`${PG} [data-tws="primary"]`).click();
  await expect(page.locator('[data-tj="signed"]')).toBeVisible({ timeout: 10_000 });
  expect.soft(await page.locator(`${PG} [data-tj="success"]`).count(), "yes keeps the Signed moment, not the success screen").toBe(0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);
  const gone = await page.locator('[data-tj="signed"]').count();
  const open = await openKey(page).catch(() => null);
  note("K8", { key, gone, open });
  const after = restore(qidOf(key));
  expect(after, "the history put back").toBe(readFileSync(pending.get(qidOf(key))!, "utf8"));
  pending.delete(qidOf(key));
  expect.soft(gone, "Esc closes it").toBe(0);
  expect.soft(open, "and goes on, as Back to my list does").not.toBe(key);
});
