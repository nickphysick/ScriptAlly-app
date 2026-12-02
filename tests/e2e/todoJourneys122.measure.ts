/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do journeys v1.2.2 — read off the rendered page (emulator harness account), motion on.
 *   P1  1280: the nudge desk's step one fits with no scroll in ten fresh opens out of ten (each a fresh load with the
 *       hawk's picture held back until the desk has been read, the case that failed); its mode never changes once drawn
 *   P2  1280: every desk and step — the open step's top and bottom are inside the questions column
 *   P3  1280: nothing moves while the writer is typing, over the writer's own scroll, or when the step is in view;
 *       one movement of about 200ms, instant under reduced motion
 *   P4  1512 and 1920: a task opened from Where to start, from the list and from Next: the workspace is wholly in view;
 *       back on Where to start the header is in view; between tasks in view nothing moves; about 250ms, or instant
 *   P5  below 1459 the page does not move (v1.2.1's fold)
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoJourneys122.measure.ts --project=measure --workers=1
 * Nothing is saved. `TJ_ONLY` picks locks.
 */
import { expect, test, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { KILL_MOTION_ID, openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(420_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-journeys-v1-2-2";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const ONLY = process.env.TJ_ONLY ? new Set(process.env.TJ_ONLY.split(",")) : null;
const want = (l: string) => !ONLY || ONLY.has(l);
const readings: Record<string, unknown> = {};
test.afterAll(() => {
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
});
/* ⚠️ openRoute switches every transition off; this spec is about movement, so the motion goes back on */
const motionOn = (page: Page) => page.evaluate((id) => { for (const e of [...document.querySelectorAll("style")]) if (e.textContent?.includes(id)) e.remove(); }, KILL_MOTION_ID);
const start = async (page: Page, width: number, height: number) => {
  await openRoute(page, "/todo", { width, height });
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await motionOn(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
};
const unfold = (page: Page) => page.locator(`${PG} [data-twr="unfold"]`).click();
const ALL_OPEN = async (page: Page) => { for (const g of ["wait", "nudge", "quiet", "yours"]) { const shut = page.locator(`${PG} .tjl-tray[data-tjl="${g}"][data-shut] .tws-gb`); if (await shut.count()) await shut.click(); } };
const rows = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws="page"] [data-tws-row]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute("data-tws-row")!, kind: e.getAttribute("data-kind")!, title: e.getAttribute("title") ?? "" })));
/** a click that scrolls nothing itself: ⚠️ Playwright's own click brings its target into view, which would pass P2 unaided */
const press = (page: Page, sel: string) => page.evaluate((s) => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const el = root.querySelector<HTMLElement>(s);
  if (!el) return false;
  el.focus({ preventScroll: true }); el.click(); return true;
}, sel);
const viaList = async (page: Page, key: string) => {
  if (!(await page.locator(`${PG} [data-tws-row="${key}"]:visible`).count())) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(450); await ALL_OPEN(page); }
  expect(await press(page, `[data-tws-row="${key}"]`), `the row ${key}`).toBe(true);
  await page.waitForTimeout(1000);
};
const step = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const col = root.querySelector<HTMLElement>('[data-tws="questions"]')!, c = col.getBoundingClientRect();
  const on = col.querySelector<HTMLElement>('.twn2-stp[data-st="on"]');
  const s = on ?? [...col.querySelectorAll<HTMLElement>(".twn2-stp")].pop() ?? col.querySelector<HTMLElement>('[data-tj="slip"]');
  if (!s) return null;
  const r = s.getBoundingClientRect();
  return { step: s.getAttribute("data-tj-step") ?? s.getAttribute("data-twn-step") ?? "slip", asked: !!on, over: col.scrollHeight - col.clientHeight, scroll: Math.round(col.scrollTop), view: col.clientHeight, h: Math.round(r.height),
    above: Math.round((r.top - c.top) * 10) / 10, below: Math.round((c.top + col.clientHeight - r.bottom) * 10) / 10 };
});
type Step = { step: string; asked: boolean; over: number; scroll: number; view: number; h: number; above: number; below: number };
const inView = (s: Step) => s.above >= -0.6 && s.below >= -0.6;

/* ── P1 ── */
if (want("P1")) test("P1 · 1280: the nudge desk's step one fits in ten fresh opens out of ten", async ({ page }) => {
  const out: unknown[] = [];
  await openRoute(page, "/todo", { width: 1280, height: 800 });
  let held = 0;
  for (let i = 0; i < 10; i++) {
    let free: () => void = () => {};
    const gate = new Promise<void>((r) => { free = r; });
    await page.route(/mentor\.webp/, async (r) => { held++; await gate; await r.continue().catch(() => {}); });
    await page.reload();
    await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
    await motionOn(page); await page.waitForTimeout(900);
    await page.evaluate(() => { const w = window as unknown as { __m: string[] }; w.__m = []; let last = ""; const f = () => { const d = document.querySelector<HTMLElement>('[data-twn="desk"]'); if (d) { const s = d.hasAttribute("data-compact") ? "compact" : "full"; if (s !== last) { last = s; w.__m.push(s); } } requestAnimationFrame(f); }; f(); });
    /* odd: from Where to start; even: from the list, another desk open first */
    if (i % 2) await page.locator(`${PG} [data-twr-group="nudge"]`).click();
    else { await unfold(page); await page.waitForTimeout(700); const n = (await (async () => { await unfold(page); await page.waitForTimeout(450); return rows(page); })()).find((r) => r.kind === "nudge"); expect(n, "a nudge").toBeTruthy(); await press(page, `[data-tws-row="${n!.key}"]`); }
    await page.waitForTimeout(600);
    expect(await page.locator(`${PG} [data-twn="desk"]`).count(), `open ${i + 1}: the nudge desk`).toBe(1);
    free(); await page.waitForTimeout(900);
    await page.unroute(/mentor\.webp/);
    const r = await page.evaluate(() => { const d = [...document.querySelectorAll<HTMLElement>('[data-twn="desk"]')].find((e) => e.offsetParent)!; const q = d.closest<HTMLElement>(".tws-wq")!, im = d.querySelector("img")!;
      return { over: q.scrollHeight - q.clientHeight, scroll: q.scrollTop, img: im.complete && im.naturalWidth > 0, imgBox: [im.clientWidth, im.clientHeight], modes: (window as unknown as { __m: string[] }).__m, desk: d.offsetHeight }; });
    out.push(r);
    expect(r.img, `open ${i + 1}: the picture came`).toBe(true);
    expect.soft(r.over, `open ${i + 1}: no scroll`).toBeLessThanOrEqual(0);
    expect.soft(r.modes.length, `open ${i + 1}: the mode does not change (${r.modes.join(" → ")})`).toBe(1);
  }
  readings.P1 = out;
  expect(held, "the picture was held back").toBeGreaterThanOrEqual(10);
});

/* ── P2 ── */
const DESKS: { id: string; find: (r: { kind: string; title: string }) => boolean; steps: [string, string | null][] }[] = [
  ...(["partial", "full", "revision"] as const).map((k) => ({ id: `send-${k}`, find: (r: { kind: string; title: string }) => (k === "revision" ? r.kind === "rr" : r.kind === "send" && new RegExp(`your ${k}$`).test(r.title)),
    steps: [["1-open", null], ["2-when", '[data-tj="sent"]'], ["3-reply", '[data-tj-when="today"]'], ["4-ready", '[data-tj="reply-ok"]']] as [string, string | null][] })),
  { id: "nudge", find: (r) => r.kind === "nudge", steps: [["1-open", null], ["2-when", '[data-twn="sent"]'], ["3-ready", '[data-twn-when="today"]']] },
  { id: "offer", find: (r) => r.kind === "offer", steps: [["1-open", null], ["2-when", '[data-tj="answer"] [data-tj-pick="yes"]'], ["3-others", '[data-tj-when="today"]'], ["4-ready", '[data-tj="others"] [data-tj-pick="no"]']] },
  { id: "close", find: (r) => r.kind === "quiet", steps: [["1-open", null], ["2-close", '[data-tj-pick="close"]'], ["3-longer", '[data-tj-pick="wait"]'], ["4-longer-set", '[data-tj="longer-ok"]']] },
  { id: "own", find: (r) => r.kind === "own", steps: [["1-open", null]] },
];
if (want("P2")) test("P2 · 1280: every desk and step, the open step is wholly in view", async ({ page }) => {
  await start(page, 1280, 800);
  await unfold(page); await page.waitForTimeout(900);
  await unfold(page); await page.waitForTimeout(450); await ALL_OPEN(page);
  const all = await rows(page);
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  const out: Record<string, unknown>[] = [];
  for (const d of DESKS) {
    const t = all.find(d.find);
    expect(t, `the harness has a task for ${d.id}`).toBeTruthy();
    await viaList(page, t!.key);
    for (const [name, sel] of d.steps) {
      if (sel) { expect(await press(page, sel), `${d.id}/${name}: ${sel}`).toBe(true); await page.waitForTimeout(700); }
      const s = await step(page);
      expect(s, `${d.id}/${name}: a step`).toBeTruthy();
      out.push({ id: `${d.id}/${name}`, ...s!, inView: inView(s!) });
      expect.soft(inView(s!), `${d.id}/${name}: "${s!.step}" wholly in view (above ${s!.above}, below ${s!.below})`).toBe(true);
      await page.screenshot({ path: `${DIR}/shots/P2-1280-${d.id}-${name}.png` });
    }
  }
  expect(out.length, "24 desks and steps").toBe(24);
  /* ⚠️ a run where nothing had to move proves nothing */
  expect(out.filter((o) => (o.scroll as number) > 0).length, "some steps had to be brought into view").toBeGreaterThan(0);
  readings.P2 = out;
});

/* ── P3 ── the send desk at 1280: "when" answered opens the reply step, below the column's foot */
const toWhen = async (page: Page) => {
  await start(page, 1280, 800); await unfold(page); await page.waitForTimeout(900);
  await unfold(page); await page.waitForTimeout(450); await ALL_OPEN(page);
  const t = (await rows(page)).find((r) => r.kind === "send" && /your partial$/.test(r.title));
  expect(t, "a partial to send").toBeTruthy();
  await press(page, `[data-tws-row="${t!.key}"]`); await page.waitForTimeout(1000);
  expect(await press(page, '[data-tj="sent"]')).toBe(true); await page.waitForTimeout(700);
};
if (want("P3")) {
  for (const reduced of [false, true]) test(`P3 · the movement${reduced ? ", reduced motion" : ""}`, async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await toWhen(page);
    const before = (await step(page))!;
    const f = await page.evaluate(async () => {
      const col = [...document.querySelectorAll<HTMLElement>('[data-tws="questions"]')].find((e) => e.offsetParent)!;
      const out: [number, number][] = []; let t0 = 0;
      col.querySelector<HTMLElement>('[data-tj-when="today"]')!.click();
      await new Promise<void>((d) => { const g = (n: number) => { t0 ||= n; out.push([Math.round(n - t0), Math.round(col.scrollTop * 10) / 10]); if (n - t0 < 800) requestAnimationFrame(g); else d(); }; requestAnimationFrame(g); });
      return out;
    });
    readings[`P3.${reduced ? "reduced" : "motion"}`] = { before, frames: f };
    const a = before.scroll, z = f[f.length - 1][1];
    expect(Math.abs(z - a), "it had to move").toBeGreaterThan(4);
    const mid = f.filter(([, y]) => Math.abs(y - a) > 0.6 && Math.abs(y - z) > 0.6);
    if (reduced) expect.soft(mid.length, "instant").toBe(0);
    else {
      expect.soft(mid.length, "frames in between").toBeGreaterThanOrEqual(3);
      const last = f.find(([, y]) => Math.abs(y - z) <= 0.6)![0];
      expect.soft(last, "about 200ms").toBeLessThanOrEqual(320);
    }
  });
  test("P3 · typing: nothing moves", async ({ page }) => {
    await toWhen(page);
    const a = (await step(page))!;
    await page.evaluate(() => {
      const col = [...document.querySelectorAll<HTMLElement>('[data-tws="questions"]')].find((e) => e.offsetParent)!;
      const i = document.createElement("input"); i.type = "text"; i.style.position = "absolute"; i.style.top = "0"; i.style.width = "20px"; col.parentElement!.appendChild(i); i.focus({ preventScroll: true });
      col.querySelector<HTMLElement>('[data-tj-when="today"]')!.click();
    });
    await page.waitForTimeout(900);
    const b = (await step(page))!;
    expect(b.step, "the desk advanced").not.toBe(a.step);
    expect(await page.evaluate(() => document.activeElement?.tagName), "still in the field").toBe("INPUT");
    readings["P3.typing"] = { a, b };
    expect.soft(b.scroll, "nothing moved").toBe(a.scroll);
  });
  test("P3 · the writer's own scroll is not fought", async ({ page }) => {
    await toWhen(page);
    await page.evaluate(() => {
      const col = [...document.querySelectorAll<HTMLElement>('[data-tws="questions"]')].find((e) => e.offsetParent)!;
      col.querySelector<HTMLElement>('[data-tj-when="today"]')!.click();
    });
    await page.waitForTimeout(60);
    /* mid-movement the writer scrolls back up */
    const box = (await page.locator(`${PG} [data-tws="questions"]`).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 60); await page.mouse.wheel(0, -600);
    await page.waitForTimeout(1200);
    const b = (await step(page))!;
    readings["P3.own"] = b;
    expect(b.step).toBe("reply");
    expect.soft(b.scroll, "where the writer put it").toBe(0);
    /* just after a scroll of their own, a step opening does not move it either */
    await press(page, '[data-tj="change"]'); await page.waitForTimeout(900);
    await page.mouse.wheel(0, -600); await page.waitForTimeout(80);
    const c = (await step(page))!;
    await page.evaluate(() => { [...document.querySelectorAll<HTMLElement>('[data-tws="questions"]')].find((e) => e.offsetParent)!.querySelector<HTMLElement>('[data-tj-when="today"]')!.click(); });
    await page.waitForTimeout(900);
    const d = (await step(page))!;
    readings["P3.ownAfter"] = { c, d };
    expect(d.step, "the desk advanced").not.toBe(c.step);
    expect.soft(d.scroll, "nothing moved").toBe(c.scroll);
  });
  test("P3 · in view already: nothing moves (1920)", async ({ page }) => {
    await start(page, 1920, 1080); await unfold(page); await page.waitForTimeout(1200); await ALL_OPEN(page);
    const t = (await rows(page)).find((r) => r.kind === "send" && /your partial$/.test(r.title)); expect(t).toBeTruthy();
    await viaList(page, t!.key);
    for (const s of ['[data-tj="sent"]', '[data-tj-when="today"]', '[data-tj="reply-ok"]']) { expect(await press(page, s)).toBe(true); await page.waitForTimeout(600); expect.soft((await step(page))!.scroll, s).toBe(0); }
    expect.soft((await step(page))!.over, "and it could not: the column has no scroll here").toBeLessThanOrEqual(0);
    /* the column made short enough to scroll, with the open step still in view at its top: a step opening moves nothing */
    await page.evaluate(() => { const q = [...document.querySelectorAll<HTMLElement>('[data-tws="questions"]')].find((e) => e.offsetParent)!; const p = document.createElement("div"); p.style.cssText = "height:900px;flex:none"; q.appendChild(p); });
    await press(page, '[data-tj="change"]'); await page.waitForTimeout(900);
    const z = (await step(page))!;
    expect(z.over, "the column can scroll now").toBeGreaterThan(50);
    expect.soft(z.scroll, "in view already: not moved").toBe(0);
  });
}

/* ── P4 / P5 ── */
const view = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!, s = sc.getBoundingClientRect(), w = root.querySelector(".tws-ws")!.getBoundingClientRect(), h = root.querySelector("[data-tws='header'] > header")!.getBoundingClientRect();
  const bar = root.querySelector('[data-tws="desk"] .tws-wh')?.getBoundingClientRect();
  return { scroll: Math.round(sc.scrollTop), range: sc.scrollHeight - sc.clientHeight, top: Math.round(w.top - s.top), under: Math.round(s.top + sc.clientHeight - w.bottom), head: Math.round(h.top - s.top), headIn: h.top >= s.top - 1 && h.bottom <= s.bottom, bar: bar ? Math.round(bar.top - w.top) : null,
    left: Math.round(Math.max(0, w.bottom - (s.top + sc.clientHeight))), task: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null };
});
const isIn = (v: Awaited<ReturnType<typeof view>>, what: string) => {
  expect.soft(v.task, `${what}: a task is open`).toBeTruthy();
  expect.soft(v.top, `${what}: the workspace's top is in the window`).toBeGreaterThanOrEqual(0);
  expect.soft(v.under, `${what}: its bottom is in the window`).toBeGreaterThanOrEqual(0);
  expect.soft(v.left, `${what}: nothing left to scroll to see it`).toBe(0);
  expect.soft(v.headIn, `${what}: the header has scrolled away`).toBe(false);
};
if (want("P4")) for (const [w, h] of [[1512, 982], [1920, 1080]] as const) {
  test(`P4 · ${w}: the workspace into view, and it stays there`, async ({ page }) => {
    await start(page, w, h);
    const a = await view(page);
    /* RE-POINTED (Where to start v3.1): the workspace is in view on arrival, and back on Where to start */
    expect(a.headIn, "pinned on arrival").toBe(false); expect(a.scroll).toBe(a.range);
    const back = async (how: string) => { await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible(); await page.waitForTimeout(700); const b = await view(page); readings[`P4.${w}.back.${how}`] = b;
      expect.soft(b.headIn, `${how}: the header stays away`).toBe(false); expect.soft([b.head, b.top, b.under], `${how}: where it was`).toEqual([a.head, a.top, a.under]); };
    const go = async (how: string) => { await page.waitForTimeout(900); const v = await view(page); readings[`P4.${w}.${how}`] = v; isIn(v, `${w} ${how}`); return v; };
    const top = async () => { await page.evaluate(() => { const r = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; r.closest<HTMLElement>(".wpg-scroll")!.scrollTop = 0; }); await page.waitForTimeout(400); expect((await view(page)).scroll, "back at the top to begin").toBe(0); };
    /* from Where to start */
    await press(page, '[data-twr="unfold"]'); await go("from-start");
    await page.screenshot({ path: `${DIR}/shots/P4-${w}-from-start.png` });
    await page.keyboard.press("Escape"); await back("Esc");
    await page.screenshot({ path: `${DIR}/shots/P4-${w}-back.png` });
    await press(page, '[data-twr-group="nudge"]'); await go("from-start-nudges");
    /* from the list, the page scrolled back up first */
    await ALL_OPEN(page); await top();
    const rs = await rows(page); const cur = (await view(page)).task;
    await press(page, `[data-tws-row="${rs.find((r) => r.kind === "offer")!.key}"]`);
    const l = await go("from-list"); expect(l.task, "another task").not.toBe(cur);
    /* Next */
    await top();
    await press(page, '[data-tws="desk"] [aria-label="Next task (J)"]');
    const n = await go("from-next"); expect(n.task, "another task").not.toBe(l.task);
    /* already in view: a task to the next moves nothing, on any frame */
    const ys = await page.evaluate(async () => { const r = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; const s = r.closest<HTMLElement>(".wpg-scroll")!; const out: number[] = [s.scrollTop]; r.querySelector<HTMLElement>('[aria-label="Next task (J)"]')!.click(); for (let i = 0; i < 30; i++) { await new Promise((d) => requestAnimationFrame(d)); out.push(s.scrollTop); } return [...new Set(out)]; });
    expect((await view(page)).task, "another task").not.toBe(n.task);
    expect.soft(ys.length, `between tasks the page does not move (${ys.join(", ")})`).toBe(1);
    /* a redraw with the task open: the writer scrolled up, an answer is given, and the page stays where it was put */
    await press(page, `[data-tws-row="${rs.find((r) => r.kind === "send")!.key}"]`); await page.waitForTimeout(700); await top();
    expect(await press(page, '[data-tj="sent"]'), "an answer given").toBe(true); await page.waitForTimeout(700);
    expect.soft((await view(page)).scroll, "a redraw does not move the page").toBe(0);
    /* Start, from the list's header if it is there; else Esc */
    await page.keyboard.press("Escape"); await back("Esc-again");
  });
  for (const reduced of [false, true]) test(`P4 · ${w}: the movement${reduced ? ", reduced motion" : ""}`, async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await start(page, w, h);
    const run = (how: "in" | "up") => page.evaluate(async (how) => {
      const r = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!, s = r.closest<HTMLElement>(".wpg-scroll")!;
      const a = s.scrollTop; const out: [number, number][] = []; let t0 = 0;
      if (how === "in") r.querySelector<HTMLElement>('[data-twr="unfold"]')!.click(); else window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise<void>((d) => { const g = (n: number) => { t0 ||= n; out.push([Math.round(n - t0), Math.round(s.scrollTop * 10) / 10]); if (n - t0 < 900) requestAnimationFrame(g); else d(); }; requestAnimationFrame(g); });
      return { a, out };
    }, how);
    for (const how of ["in", "up"] as const) {
      /* RE-POINTED (v3.1): both ways bring the workspace in; the page is put at its top first */
      await page.evaluate(() => { const q = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; q.closest<HTMLElement>(".wpg-scroll")!.scrollTop = 0; }); await page.waitForTimeout(500);
      const { a, out } = await run(how); readings[`P4.${w}.${how}.${reduced ? "reduced" : "motion"}`] = out;
      const z = out[out.length - 1][1];
      expect(Math.abs(z - a), `${how}: it moved`).toBeGreaterThan(100);
      const mid = out.filter(([, y]) => Math.abs(y - a) > 1 && Math.abs(y - z) > 1);
      if (reduced) expect.soft(mid.length, `${how}: instant`).toBe(0);
      else {
        expect.soft(mid.length, `${how}: frames in between`).toBeGreaterThanOrEqual(3);
        expect.soft(out.find(([, y]) => Math.abs(y - z) <= 1)![0], `${how}: about 250ms`).toBeLessThanOrEqual(360);
        for (let i = 1; i < out.length; i++) expect.soft((out[i][1] - out[i - 1][1]) * Math.sign(z - a), `${how} frame ${i}: never backwards`).toBeGreaterThanOrEqual(-0.6);
      }
    }
  });
}
/* RE-POINTED (Where to start v3.2, Nick 2 Dec): below 1459 Where to start is placed (the page at its end) and a task folds, so
   opening takes the page to its top as the header folds away; what is kept is that nothing glides the page there */
if (want("P5")) test("P5 · 1280 and 1458: opening folds; the page is never glided", async ({ page }) => {
  for (const [w, h] of [[1280, 800], [1458, 900]] as const) {
    await start(page, w, h);
    const ys = await page.evaluate(async () => {
      const r = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!, s = r.closest<HTMLElement>(".wpg-scroll")!; const out = new Set<number>();
      r.querySelector<HTMLElement>('[data-twr="unfold"]')!.click(); for (let i = 0; i < 40; i++) { await new Promise((d) => requestAnimationFrame(d)); out.add(Math.round(s.scrollTop)); }
      return [...out];
    });
    const v = await view(page); readings[`P5.${w}`] = { ys, v };
    expect(v.task, `${w}: a task is open`).toBeTruthy();
    expect.soft(v.scroll, `${w}: the page at its top, the header folded`).toBe(0);
    expect.soft(v.top, `${w}: the workspace 12px in`).toBe(12);
    expect.soft(ys.every((y, i) => i === 0 || y <= ys[i - 1]), `${w}: only ever up, as the fold takes the header (${ys})`).toBe(true);
  }
});
