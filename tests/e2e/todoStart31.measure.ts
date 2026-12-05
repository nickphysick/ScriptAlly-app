/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3.1 — read off the rendered page (emulator harness account).
 *   W1  arrival at 1280×800, 1512×982 and 1920×1080: the navy header out of view, the workspace's top and bottom in the window,
 *       nothing to scroll to see it, and no frame of it anywhere else (instant); at 1459 and up the slim bar shows, the writer
 *       can scroll up to the header and is left there; back from a task is smooth (about 250ms), instant under reduced motion
 *   W2  one day count: every "{n} days" on Where to start is the one its own desk's timeline draws, task by task
 *   W3  logging a send takes its task off the list (today's and an earlier day's)
 *   W4  Then's chips; the line at the groups' gap with the spare room under it; a cell a rail group; the load outline in the
 *       loaded page's places
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoStart31.measure.ts --project=measure --workers=1
 * W3 puts each query back in the same test; the tray's prefs are put back at the end.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { KILL_MOTION_ID, openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(420_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-start-v3-1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const readings: Record<string, unknown> = {};
const seed = (cmd: string, arg: unknown): Record<string, unknown> =>
  JSON.parse(execFileSync("node", [["take", "back"].includes(cmd) ? "tests/e2e/seedStart31.mjs" : "tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!);
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});
const SIZES = [[1280, 800], [1512, 982], [1920, 1080]] as const;
const open = async (page: Page, w: number, h: number, motion = false) => {
  await openRoute(page, "/todo", { width: w, height: h });
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  if (motion) await page.evaluate((id) => { for (const e of [...document.querySelectorAll("style")]) if (e.textContent?.includes(id)) e.remove(); }, KILL_MOTION_ID);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1600); await page.mouse.move(2, 2);
};
const press = (page: Page, sel: string) => page.evaluate((s) => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const el = root.querySelector<HTMLElement>(s); if (!el) return false; el.click(); return true;
}, sel);
const view = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!, s = sc.getBoundingClientRect(), w = root.querySelector("[data-tws='workspace']")!.getBoundingClientRect();
  const head = root.querySelector<HTMLElement>("[data-tws='header'] > header")!, h = head.getBoundingClientRect(), slim = root.querySelector<HTMLElement>(".qc156-slim")!;
  return { scroll: Math.round(sc.scrollTop), range: sc.scrollHeight - sc.clientHeight, top: Math.round(w.top - s.top), under: Math.round(s.bottom - w.bottom), inWindow: w.top >= 0 && w.bottom <= innerHeight,
    /* what is left of the header is under the slim bar: seen where it shows past the bar (or the scroller's top) */
    headSeen: getComputedStyle(head).visibility === "visible" && h.bottom > (slim.hasAttribute("data-shown") ? slim.getBoundingClientRect().bottom : s.top) + 0.5, slim: slim.hasAttribute("data-shown") && getComputedStyle(slim).visibility === "visible", slimWords: slim.textContent };
});
const pinned = (v: Awaited<ReturnType<typeof view>>, what: string, w: number) => {
  expect.soft(v.headSeen, `${what}: the header is out of view`).toBe(false);
  expect.soft(v.inWindow, `${what}: top and bottom in the window`).toBe(true);
  /* RE-POINTED (v3.2, Nick 2 Dec): below 1459 too, Where to start is placed as above it (was: the fold, 12 from the top) */
  void w;
  expect.soft(v.top, `${what}: its top`).toBe(72); expect.soft(v.under, `${what}: its bottom`).toBe(12);
  expect.soft(v.slim, `${what}: the slim bar`).toBe(true);
  expect.soft(v.slimWords, what).toMatch(/^\d+ things? to do/);
};
const upTo0 = async (page: Page) => { await page.evaluate(() => { const q = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; q.closest<HTMLElement>(".wpg-scroll")!.scrollTop = 0; }); await page.waitForTimeout(500); };

/* ── W1 ─────────────────────────────────────────────────────────────────────────────────────────── */
for (const [w, h] of SIZES) test(`W1 · arrival at ${w}×${h}`, async ({ page }) => {
  /* every frame from the first one with a workspace: where it was, in the window */
  await page.addInitScript(() => {
    const out: number[] = []; (window as unknown as { __w1: number[] }).__w1 = out;
    const f = () => { const ws = [...document.querySelectorAll<HTMLElement>('[data-tws="workspace"]')].find((e) => e.getBoundingClientRect().height > 100);
      if (ws) { const sc = ws.closest<HTMLElement>(".wpg-scroll"); if (sc) out.push(Math.round(ws.getBoundingClientRect().top - sc.getBoundingClientRect().top)); } requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  await open(page, w, h, true);
  const a = await view(page); await page.screenshot({ path: `${DIR}/shots/arrival-${w}.png` });
  /* a fresh load with the motion as it ships */
  await page.goto("/todo"); await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 }); await page.waitForTimeout(1600);
  const frames = await page.evaluate(() => (window as unknown as { __w1: number[] }).__w1);
  const b = await view(page);
  readings[`W1.${w}`] = { a, b, frames: frames.length, tops: [...new Set(frames)] };
  pinned(a, "arrival", w); pinned(b, "a second load", w);
  expect(frames.length, "frames read").toBeGreaterThan(20);
  expect.soft([...new Set(frames)], "never anywhere else on the way: instant").toEqual([72]);
  {
    expect(a.range, "the page has the header to scroll to").toBeGreaterThan(100);
    await page.mouse.move(w / 2, h / 2); await page.mouse.wheel(0, -900); await page.waitForTimeout(400); await upTo0(page); await page.waitForTimeout(1500);
    const u = await view(page); readings[`W1.${w}.up`] = u;
    expect.soft(u.headSeen, "the writer can scroll up to the header").toBe(true); expect.soft(u.scroll, "and is left there").toBe(0);
  }
});
test("W1 · arriving from another page, and from a load the writer scrolled during", async ({ page }) => {
  await openRoute(page, "/dashboard", { width: 1512, height: 982 }); await page.waitForTimeout(1500);
  await page.evaluate(() => { history.pushState({}, "", "/todo"); window.dispatchEvent(new PopStateEvent("popstate")); });
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 }); await page.waitForTimeout(1600);
  const a = await view(page); pinned(a, "from the dashboard", 1512);
  await upTo0(page);
  await page.evaluate(() => { history.pushState({}, "", "/dashboard"); window.dispatchEvent(new PopStateEvent("popstate")); }); await page.waitForTimeout(1000);
  await page.evaluate(() => { history.pushState({}, "", "/todo"); window.dispatchEvent(new PopStateEvent("popstate")); }); await page.waitForTimeout(1600);
  const b = await view(page); pinned(b, "back again in the same visit", 1512);
  await page.goto("/todo?load=slow"); await expect(page.locator(`${PG} [data-twl-out="run"][data-on]`)).toBeVisible({ timeout: 30_000 });
  const c = await view(page);
  expect.soft(c.headSeen, "pinned while it loads").toBe(false); expect.soft(c.slimWords ?? "", "the bar says nothing until the tasks are in").not.toMatch(/\d/);
  await page.mouse.move(700, 500); await page.mouse.wheel(0, -900); await page.waitForTimeout(300); await upTo0(page);
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(1600);
  const d = await view(page); readings["W1.routes"] = { a, b, c, d };
  expect.soft(d.scroll, "the tasks landing do not take the page back from the writer").toBe(0);
});
for (const reduced of [false, true]) test(`W1 · back from a task${reduced ? ", reduced motion" : ""}`, async ({ page }) => {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [w, h] of [[1512, 982], [1920, 1080]] as const) {
    await open(page, w, h, true);
    await press(page, '[data-twa="start"]'); await page.waitForTimeout(1000); await upTo0(page);
    const ys = await page.evaluate(async () => {
      const r = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!, s = r.closest<HTMLElement>(".wpg-scroll")!;
      const out: [number, number][] = []; let t0 = 0; window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise<void>((d) => { const g = (n: number) => { t0 ||= n; out.push([Math.round(n - t0), Math.round(s.scrollTop)]); if (n - t0 < 900) requestAnimationFrame(g); else d(); }; requestAnimationFrame(g); });
      return out;
    });
    const v = await view(page); readings[`W1.back.${w}.${reduced}`] = { ys, v };
    expect(await page.locator(`${PG} [data-twa="run"]`).count(), "Where to start").toBe(1);
    pinned(v, `${w} back`, w);
    const z = ys[ys.length - 1][1], mid = ys.filter(([, y]) => y > 1 && y < z - 1);
    if (reduced) expect.soft(mid.length, "instant").toBe(0);
    else { expect.soft(mid.length, "frames in between").toBeGreaterThanOrEqual(3); expect.soft(ys.find(([, y]) => y >= z - 1)![0], "about 250ms").toBeLessThanOrEqual(360); }
  }
});

/* ── W2 ─────────────────────────────────────────────────────────────────────────────────────────── */
interface Shown { key: string; days: number; where: string; title: string }
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayBack = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getDate()} ${MON[d.getMonth()]}`; };
test("W2 · every count on Where to start is its own desk's", async ({ page }) => {
  await open(page, 1920, 1080);
  const shown = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const out: { key: string; days: number; where: string; title: string }[] = [];
    for (const e of root.querySelectorAll<HTMLElement>("[data-twa-dot], [data-tsv-pill]")) { const m = /^(.*), (\d+) days?$/.exec(e.title); if (m) out.push({ key: (e.getAttribute("data-twa-dot") ?? e.getAttribute("data-tsv-pill"))!, days: Number(m[2]), where: e.hasAttribute("data-twa-dot") ? "line" : "pill", title: m[1] }); }
    for (const e of root.querySelectorAll<HTMLElement>("[data-tsv-then]")) { const c = e.querySelector<HTMLElement>('[data-tws="figure"]'); const l = c?.getAttribute("aria-label") ?? ""; const m = /^(\d+) days?\b/.exec(l); if (m && !/left$/.test(l)) out.push({ key: e.getAttribute("data-tsv-then")!, days: Number(m[1]), where: "then", title: e.title }); }
    /* RE-POINTED (To-do welcome v1): the second line's count is the reason under First up */
    const sub = root.querySelector('[data-tsv="reason"]')?.textContent ?? "", sm = /(\d+) days ago/.exec(sub);
    if (sm) out.push({ key: root.querySelector('[data-twa="start"]')!.getAttribute("data-twa-open")!, days: Number(sm[1]), where: "sub", title: sub });
    /* RE-POINTED (To-do welcome v1, ruling 5): a cell shows its title only — no "Oldest" left to check against a desk */
    const oldest = [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((e) => ({ g: e.getAttribute("data-twa-pile")!, text: e.textContent ?? "" }));
    const more = root.querySelector('[data-tsv="more"]')?.textContent ?? null;
    return { out, oldest, more };
  });
  /* every task's desk, read: what its timeline says */
  await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(800);
  const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute("data-tws-row")!, kind: e.getAttribute("data-kind")!, title: e.title, list: e.querySelector('[data-tws="figure"]')?.getAttribute("aria-label") ?? "", group: e.closest("[data-tjl]")?.getAttribute("data-tjl") ?? "" })));
  type Desk = { note: string; labs: Record<string, string> };
  const read = async (key: string): Promise<Desk> => {
    await press(page, `[data-tws-row="${key}"]`); await page.waitForTimeout(260);
    return page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
      return { note: root.querySelector('[data-tws="desk"] [data-twn-lab="note"]')?.textContent ?? "",
        labs: Object.fromEntries([...root.querySelectorAll('[data-tws="desk"] [data-twn-lab]')].map((e) => [e.getAttribute("data-twn-lab")!, e.textContent ?? ""])) }; });
  };
  /** does the desk's timeline say `n` days? (a date on it carries no year, so a date is checked as the day `n` days back) */
  const says = (kind: string, d: Desk, n: number): string | null => {
    const lab = (k: string, what: string) => (d.labs[k]?.includes(dayBack(n)) ? null : `${what} “${d.labs[k] ?? "none"}”, not ${dayBack(n)}`);
    switch (kind) {
      case "send": case "rr": return new RegExp(`^Waiting on you for ${n} days?$`).test(d.note) ? lab("asked", "asked") : `the note says “${d.note}”`;
      /* v3.2: a nudge not past an expected date counts from what it chases (the timeline's first point) */
      case "nudge": return d.labs.due ? lab("due", "weeks up") : lab("start", "sent");
      case "offer": return lab("offer", "offered");
      case "quiet": return d.labs.nudged ? lab("nudged", "nudged") : lab("queried", "queried");
      /* RE-POINTED (To-do welcome v1): since To-do desks v1 an own task opens on WsOwnDesk (no slip): its count is days past
         "You wanted it by" (wsStartDays `deskCount`), and that point on its timeline is the date n days back */
      case "own": return lab("due", "wanted by");
      default: return "no timeline";
    }
  };
  const desks = new Map<string, Desk>(), wrong: string[] = [], kinds: Record<string, number> = {};
  let moved = 0;
  for (const s of shown.out as Shown[]) {
    const r = rows.find((x) => x.key === s.key); expect(r, `${s.key} is on the list`).toBeTruthy();
    if (r!.kind === "other") continue;
    if (!desks.has(s.key)) desks.set(s.key, await read(s.key));
    kinds[r!.kind] = (kinds[r!.kind] ?? 0) + 1;
    if ((r!.list.startsWith("Today") ? 0 : Number(/^\d+/.exec(r!.list)?.[0])) !== s.days) moved++;
    const no = says(r!.kind, desks.get(s.key)!, s.days); if (no) wrong.push(`${s.where} ${r!.kind} “${s.title}” ${s.days}: ${no}`);
  }
  /* the groups' oldest: who is on the list, and that task's desk */
  const oldest: string[] = [];
  for (const o of shown.oldest) {
    const m = /^Oldest: (.*), (\d+) days?$/.exec(o.text); if (!m) continue;
    const n = Number(m[2]); oldest.push(o.text);
    const mine = rows.filter((x) => x.group === o.g);
    let ok = false;
    for (const r of mine.filter((x) => x.title.includes(m[1]))) { if (!desks.has(r.key)) desks.set(r.key, await read(r.key)); if (!says(r.kind, desks.get(r.key)!, n) ) ok = true; }
    if (!ok) wrong.push(`oldest ${o.g}: ${o.text}`);
  }
  readings.W2 = { shown: shown.out, oldest: shown.oldest, more: shown.more, kinds, moved, wrong };
  expect(desks.size, "tasks whose desk was read").toBeGreaterThan(15);
  for (const k of ["send", "nudge", "quiet", "own"]) expect(kinds[k] ?? 0, `${k}s read`).toBeGreaterThan(0);
  expect(new Set((shown.out as Shown[]).map((s) => s.where)).size, "the second line, Then, the line and the pills").toBe(4);
  expect(oldest.length, "no group shows an oldest any more (To-do welcome v1)").toBe(0);
  expect(shown.oldest.length, "the cells were read").toBeGreaterThanOrEqual(3);
  /* RE-POINTED (v3.2, Nick 2 Dec): one count everywhere, so the list's figure is the same one (was: some differ) */
  expect.soft(moved, "the list's own figure is the same").toBe(0);
  expect.soft(wrong, "counts that are not the desk's").toEqual([]);
});

/* ── W3 ─────────────────────────────────────────────────────────────────────────────────────────── */
test("W3 · logging a send takes its task off the list", async ({ page }) => {
  await open(page, 1512, 982);
  const out: unknown[] = [];
  for (const [kind, when] of [["partial", "today"], ["full", "yesterday"]] as const) {
    if (await page.locator(`${PG} [data-twr="rail"]`).count()) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(800); }
    const key = await page.evaluate((k) => [...document.querySelectorAll<HTMLElement>('[data-tws-row][data-kind="send"]')].find((e) => e.offsetParent && new RegExp(`your ${k}$`).test(e.title))?.getAttribute("data-tws-row") ?? null, kind);
    expect(key, `a ${kind} to send`).toBeTruthy();
    const id = key!.replace(/^task-(partial|full)-/, "");
    const was = seed("take", id); expect(was.doc, "the query, to put back").toBeTruthy();
    try {
    const n0 = await page.locator(`${PG} [data-tws-row][data-kind="send"]`).count();
    await press(page, `[data-tws-row="${key}"]`); await page.waitForTimeout(900);
    for (const s of ['[data-tj="sent"]', `[data-tj-when="${when}"]`]) { expect(await press(page, s), s).toBe(true); await page.waitForTimeout(500); }
    /* RE-POINTED (To-do welcome v1): since To-do desks v1.1 (ruling 1) a saved reply time arrives answered and folded, with
       no "That’s right" to press; only an agent with none saved asks for it */
    const reply = page.locator(`${PG} [data-tj-step="reply"]`);
    if (await reply.getAttribute("data-st") !== "done") { expect(await press(page, '[data-tj="reply-ok"]'), "reply-ok").toBe(true); await page.waitForTimeout(500); }
    await expect(reply, "the reply step is answered").toHaveAttribute("data-st", "done");
    await page.locator(`${PG} [data-tws="primary"]`).click();
    await expect(page.locator(`${PG} [data-tj="success"]`)).toBeVisible({ timeout: 20_000 });
    await page.mouse.move(900, 500); await page.mouse.move(905, 505); await page.waitForTimeout(700);
    /* on: the next task, so the logged one is no longer held */
    await page.locator(`${PG} [data-tj="success-next"]`).click(); await page.waitForTimeout(1500);
    const gone = (await page.locator(`${PG} [data-tws-row="${key}"]`).count()) === 0, n1 = await page.locator(`${PG} [data-tws-row][data-kind="send"]`).count();
    out.push({ kind, when, key, n0, n1, gone });
    expect.soft(gone, `${kind}, ${when}: the task is gone`).toBe(true); expect.soft(n1, `${kind}: one fewer send`).toBe(n0 - 1);
    const q = seed("query", [id])[id] as { status: string };
    expect.soft(q.status, "and the query says so").toBe(kind === "partial" ? "Partial Sent" : "Full Sent");
    } finally { seed("back", was); }
    await expect.poll(async () => page.locator(`${PG} [data-tws-row="${key}"]`).count(), { timeout: 20_000, message: "put back, the task is back" }).toBe(1);
  }
  readings.W3 = out;
});

/* ── W4 ─────────────────────────────────────────────────────────────────────────────────────────── */
/* RE-POINTED (To-do welcome v1): the greeting block for the headline's picture, First up's Start for the button */
const PARTS = { bar: ".tws-wh", hello: '.tsv-hi', button: '.tsv-fu > :is(.tws-go, [data-twl="sbtn"])', then: ".tsv-then", row1: ".tsv-then .tws-ti", groups: ".tsv-grp", line: ".tsv-line", band: ".tsv-line .twn-band", col: ".tws-wcol", card: ".tws-wp" };
const parts = (page: Page) => page.evaluate((P) => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const d = root.querySelector<HTMLElement>('[data-tws="desk-col"]')!, o = d.getBoundingClientRect();
  return Object.fromEntries(Object.entries(P).map(([k, s]) => { const r = d.querySelector<HTMLElement>(s as string)?.getBoundingClientRect(); return [k, r ? [r.left - o.left, r.top - o.top, r.width, r.height].map(Math.round) : null]; }));
}, PARTS) as Promise<Record<string, number[] | null>>;
for (const [w, h] of SIZES) test(`W4 · the line, the chips, the cells and the outline at ${w}`, async ({ page }) => {
  await open(page, w, h);
  const loaded = await parts(page);
  const r = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const run = root.querySelector<HTMLElement>('[data-twa="run"]')!, b = (s: string) => root.querySelector<HTMLElement>(s)?.getBoundingClientRect() ?? null;
    const g = b('[data-tsv="groups"]')!, l = b('[data-twa="line"]'), t = b('[data-tsv="then"]');
    return { gap: l ? Math.round(l.top - g.bottom) : null, above: t && t.height ? Math.round(g.top - t.bottom) : null, spare: l ? Math.round(run.getBoundingClientRect().bottom - l.bottom) : null, drop: run.getAttribute("data-tsv-drop"),
      chips: [...root.querySelectorAll<HTMLElement>("[data-tsv-then]")].map((e) => { const c = e.querySelector<HTMLElement>(".tjl-chip"), cs = c ? getComputedStyle(c) : null; return cs ? [c!.textContent, cs.height, cs.borderRadius, cs.backgroundColor].join("|") : null; }),
      cells: [...root.querySelectorAll("[data-twa-pile]")].map((e) => e.getAttribute("data-twa-pile")), rail: [...root.querySelectorAll("[data-twr-group]")].map((e) => e.getAttribute("data-twr-group")) };
  });
  await page.goto("/todo?load=slow"); await expect(page.locator(`${PG} [data-twl-out="run"][data-on]`)).toBeVisible({ timeout: 30_000 }); await page.waitForTimeout(400);
  const loading = await parts(page); await page.screenshot({ path: `${DIR}/shots/outline-${w}.png` });
  readings[`W4.${w}`] = { r, loaded, loading };
  expect(r.gap, "the line shows").not.toBeNull();
  expect.soft(r.gap, "the line at the column's gap").toBe(22);
  if (r.above != null) expect.soft(r.above, "which is the groups' own").toBe(22);
  if (w > 1280) expect.soft(r.spare, "spare room below it").toBeGreaterThan(40);
  expect(r.chips.length).toBe(2);
  for (const c of r.chips) expect.soft(c, "a Then row's chip").toMatch(/^(\d+ days?|Today)\|26px\|13px\|rgb\(244, 240, 232\)$/);
  expect.soft(r.cells, "a cell a rail group").toEqual(r.rail); expect(r.cells.length, "Gone quiet has tasks here").toBe(5);
  for (const k of Object.keys(PARTS)) expect(loading[k], `the outline draws the ${k}`).not.toBeNull();
  const near = (k: string, i: number[], by: number) => { if (loaded[k] && loaded[k]![3] > 0) expect.soft(i.map((n) => Math.abs(loading[k]![n] - loaded[k]![n]) <= by), `${k}: ${loading[k]} loading, ${loaded[k]} loaded`).toEqual(i.map(() => true)); };
  near("bar", [0, 1, 2, 3], 0); near("col", [0, 1, 2, 3], 1); near("card", [0, 1, 2, 3], 1);
  near("button", [0, 1, 3], 14); near("then", [0, 1, 2], 14); near("row1", [0, 1, 2, 3], 14); near("groups", [0, 1, 2], 16); near("line", [0, 2], 1);
});
