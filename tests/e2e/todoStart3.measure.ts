/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do Where to start v3 (design-refs/todo-start-v3/) — read off the rendered page (emulator harness account).
 *   V1  the bar is the desk bar: same height, colour and place on Where to start and on a desk; no italic note, no date;
 *       "n done today" is the Done tab's own today count, and absent at none
 *   V2  the headline (words, emphasis, picture) is the first task's own desk's, for every kind on the list; larger here
 *       RE-POINTED (To-do welcome v1, ruling 4): the headline is the greeting for every kind; the desk keeps its own
 *   V3  the groups' row: one cell a rail group, the rail's counts and discs; a cell opens its group's first task; "Then" is
 *       the next two rows, and one opens its task
 *   V4  the waiting line: five ticks, Today to 120; every disc at most 120 days, at least 20px apart; the older pinned past
 *       the end (two pills, then "and n more", v3.2); the first task's label; no italic note in its header
 *   V5  Start (and Enter, and the rail's first group) keeps the query card's element, within 1px of its place in the desk
 *       on every frame; the typing dots come on it; Esc and the rail's Start are the same in reverse; the left column's
 *       still comes and goes; nothing under reduced motion
 *       RE-POINTED (To-do welcome v1, rulings 1–2): no card on Where to start, so the card arrives as the Mentor steps back
 *       (and the reverse); the desk element, the bar, the left column's still and the typing dots are as before
 *   V6  plain paper behind the card, one flat colour, on every desk kind and on Where to start
 *   V7  the fit: nothing scrolls and nothing is dropped at 1512 and 1920; as the column shortens "Then" goes first, then
 *       the line, and it never scrolls
 *   V8  (housekeeping follow-ups) the slim bar never stays over the header with the CPU slowed; the send desk's chosen
 *       amount reads on its ground, and its free line stays inside the step card
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoStart3.measure.ts --project=measure --workers=1
 * Nothing is saved but the tray's prefs, restored at the end.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { KILL_MOTION_ID, openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-start-v3";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const ONLY = process.env.TJ_ONLY ? new Set(process.env.TJ_ONLY.split(",")) : null;
const want = (l: string) => !ONLY || ONLY.has(l);
const readings: Record<string, unknown> = {};
const seed = (cmd: string, arg: unknown): Record<string, unknown> =>
  JSON.parse(execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!);
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});

const S1280 = { width: 1280, height: 800 }, S1512 = { width: 1512, height: 982 }, S1920 = { width: 1920, height: 1080 };
const open = async (page: Page, vp: { width: number; height: number }, motion = false) => {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  if (motion) await page.evaluate((id) => { for (const e of [...document.querySelectorAll("style")]) if (e.textContent?.includes(id)) e.remove(); }, KILL_MOTION_ID);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1000); await page.mouse.move(2, 2);
};
/** through the DOM: Playwright's own click scrolls its target into view */
const press = (page: Page, sel: string) => page.evaluate((s) => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const el = root.querySelector<HTMLElement>(s); if (!el) return false; el.click(); return true;
}, sel);
const listOpen = async (page: Page) => {
  if (await page.locator(`${PG} [data-twr="rail"]`).count()) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(700); }
  if (await page.locator(`${PG} [data-twr="rail"][data-twr-mode="desk"]`).count() && !(await page.locator(`${PG} [data-tj="list-over"]`).count())) { await press(page, '[data-twr="unfold"]'); await page.waitForTimeout(500); }
  if (await page.locator(`${PG} .tjl-tray[data-tjl="house"][data-shut]`).count()) { await press(page, '.tjl-tray[data-tjl="house"] .tws-gb'); await page.waitForTimeout(300); }
};
const back = async (page: Page) => { await page.keyboard.press("Escape"); await page.waitForTimeout(900); await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible(); };
const KINDS = ["send", "rr", "nudge", "offer", "quiet", "own"];

/** the desk as drawn: the bar, the headline, the two columns, the card */
const read = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const q = (s: string) => root.querySelector<HTMLElement>(s);
  const desk = q('[data-tws="desk-col"]')!.getBoundingClientRect();
  const bar = q('[data-tws="desk"] > .tws-wh, [data-tws="desk"] .tws54-band'), bs = bar ? getComputedStyle(bar) : null, br = bar?.getBoundingClientRect();
  const col = q('[data-tws="desk"] .tws-wcol'), wp = q('[data-tws="desk"] .tws-wp'), ps = wp ? getComputedStyle(wp) : null;
  const h2 = q('[data-tws="desk"] .twn2-ctx h2, [data-tws="desk"] .twn2-ctx h2'), img = q('[data-tws="desk"] .twn2-ctx img') as HTMLImageElement | null;
  const done = q('[data-tsv="done"]');
  return {
    start: !!q('[data-tws="desk"][data-tsv-open="0"]'), bar: br ? { h: br.height, top: br.top - desk.top, left: br.left - desk.left, right: desk.right - br.right, bg: bs!.backgroundColor, shadow: bs!.boxShadow } : null,
    barWords: bar?.textContent?.trim() ?? null, barEm: bar?.querySelectorAll("em, i").length ?? null, title: bar?.querySelector("h2")?.textContent ?? null, titleFont: bar?.querySelector("h2") ? getComputedStyle(bar.querySelector("h2")!).font : null,
    done: done?.textContent?.trim() ?? null,
    head: h2?.innerHTML ?? null, headText: h2?.textContent ?? null, size: h2 ? parseFloat(getComputedStyle(h2).fontSize) : null, art: img?.getAttribute("src") ?? null, emColour: h2?.querySelector("em") ? getComputedStyle(h2.querySelector("em")!).color : null,
    sub: q('[data-tws="desk"] .twn2-ctx p')?.textContent ?? null,
    greeting: q('[data-tsv="greeting"]')?.textContent ?? null, reason: q('[data-tsv="reason"]')?.textContent ?? null,
    mentor: !!q('[data-tws="desk"] .twm-paper .twm-art'), card: !!q('[data-tws="desk"] .tws-wp:not(.twm-paper) > *'),
    col: col ? { bg: getComputedStyle(col).backgroundColor, shadow: getComputedStyle(col).boxShadow } : null,
    paper: ps ? { bg: ps.backgroundColor, image: ps.backgroundImage } : null, kind: q('[data-tws-row][aria-current="true"]')?.getAttribute("data-kind") ?? null,
    key: q('[data-tws-row][aria-current="true"]')?.getAttribute("data-tws-row") ?? null,
  };
});

/* ── V1 ─────────────────────────────────────────────────────────────────────────────────────────── */
if (want("V1")) for (const vp of [S1280, S1512, S1920]) test(`V1 · the bar is the desk bar at ${vp.width}`, async ({ page }) => {
  await open(page, vp);
  const a = await read(page);
  await page.screenshot({ path: `${DIR}/shots/start-${vp.width}.png` });
  expect(a.start).toBe(true); expect(a.bar, "a bar on Where to start").not.toBeNull();
  await press(page, '[data-twa="start"]'); await page.waitForTimeout(1000);
  const b = await read(page);
  expect(b.start).toBe(false); expect(b.bar, "a bar on the desk").not.toBeNull();
  await page.screenshot({ path: `${DIR}/shots/desk-${vp.width}.png` });
  /* the Done tab's own count of today, dismissals aside */
  await listOpen(page); await page.locator(`${PG} [data-tws="tray"]`).last().getByText(/^Done/).first().click(); await page.waitForTimeout(500);
  const today = await page.evaluate(() => { const l = [...document.querySelectorAll<HTMLElement>('[data-tws="list"]')].filter((e) => e.offsetParent).pop()!; let on = false, n = 0; for (const c of [...l.children]) { if (c.classList.contains("tws-dlab")) on = c.textContent === "Today"; else if (on && c.hasAttribute("data-tws-done") && !c.hasAttribute("data-muted")) n++; } return { n, rows: l.querySelectorAll("[data-tws-done]").length }; });
  readings[`V1.${vp.width}`] = { a, b, today };
  expect.soft({ ...a.bar!, shadow: 0 }, "height, colour and place").toEqual({ ...b.bar!, shadow: 0 });
  expect.soft(a.bar!.bg).toBe("rgb(42, 58, 82)"); expect.soft(a.bar!.shadow, "no stage line until a task is open").toBe("none");
  expect.soft(a.title).toBe("Where to start"); expect.soft(a.titleFont, "the bar's type").toBe(b.titleFont);
  expect.soft(a.barEm, "no italic note in the bar").toBe(0);
  expect.soft(a.done).toBe(today.n ? `${today.n} done today` : null);
  expect.soft(a.barWords).toBe(`Where to start${today.n ? `${today.n} done today` : ""}`);
});

/* ── V2 ─────────────────────────────────────────────────────────────────────────────────────────── */
if (want("V2")) test("V2 · the headline is the first task's own desk's", async ({ page }) => {
  await open(page, S1512);
  await listOpen(page);
  const rows = await page.evaluate((kinds) => kinds.map((k) => { const r = [...document.querySelectorAll<HTMLElement>(`[data-tws-row][data-kind="${k}"]`)].find((e) => e.offsetParent); return r ? { k, title: r.title, key: r.getAttribute("data-tws-row") } : null; }).filter(Boolean) as { k: string; title: string; key: string }[], KINDS.concat("fix"));
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    /* the list narrowed to this one task (the list's own find), so it is the first in the list's order */
    await listOpen(page);
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    await listOpen(page);
    await page.locator(`${PG}`).press("/").catch(() => {}); await page.keyboard.press("/"); await page.waitForTimeout(300);
    const field = page.locator(`${PG} [data-tws="tray"] input:visible`).first();
    await field.fill(r.title); await page.waitForTimeout(400);
    await press(page, '[data-twn="back"]'); await page.waitForTimeout(800);
    const a = await read(page);
    const oneCol = await page.locator(`${PG} [data-tws="desk"] .tws-wp`).count();
    if (r.k === "own") await page.screenshot({ path: `${DIR}/shots/start-own-1512.png` });
    const key = await page.locator(`${PG} [data-twa="start"]`).getAttribute("data-twa-open");
    expect(key, `${r.k}: its task is the first`).toBe(r.key);
    await press(page, '[data-twa="start"]'); await page.waitForTimeout(900);
    const b = await read(page);
    out[r.k] = { a: [a.headText, a.sub, a.size, a.art], b: [b.headText, b.sub, b.size, b.art], cols: oneCol };
    /* RE-POINTED (To-do welcome v1, ruling 4): Where to start's headline is the greeting, whatever the first task's kind;
       the paper column holds the Mentor for every kind (one column was the own task's card rule); the desk keeps its own */
    expect.soft(a.head, `${r.k}: no desk headline on Where to start`).toBeNull();
    expect.soft(a.greeting, `${r.k}: the greeting`).toMatch(/^(Morning|Afternoon|Evening)(, \S+)?\.$/);
    expect.soft([a.mentor, a.card], `${r.k}: the Mentor, no card`).toEqual([true, false]);
    if (r.k === "send" || r.k === "rr") expect.soft(a.reason).toMatch(/^\S+ asked (today|yesterday|\d+ days ago), so this is the one to start with\.$/);
    if (b.head === null) {
      /* the desk with no headline of its own (v53's hawk and questions): Where to start says what its hawk says */
      expect.soft(b.mentor, `${r.k}: the Mentor has gone from the desk`).toBe(false);
      await page.locator(`${PG} [data-tws="tray"] input:visible`).first().fill(""); await page.waitForTimeout(300);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      continue;
    }
    expect.soft(b.head, `${r.k}: the desk keeps its own headline`).toBeTruthy(); expect.soft(b.size!, `${r.k}: at the desk's size`).toBeLessThanOrEqual(24);
    expect.soft([b.mentor, b.card || r.k === "own"], `${r.k}: on the desk the card (none for your own task), no Mentor`).toEqual([false, true]);
    expect.soft(oneCol, `${r.k}: the paper column on Where to start`).toBe(1);
    await page.locator(`${PG} [data-tws="tray"] input:visible`).first().fill(""); await page.waitForTimeout(300);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  }
  readings.V2 = out;
  expect(Object.keys(out).length, "at least three kinds").toBeGreaterThanOrEqual(3);
});

/* ── V3 ─────────────────────────────────────────────────────────────────────────────────────────── */
if (want("V3")) test("V3 · the groups' row and Then", async ({ page }) => {
  await open(page, S1512);
  const r = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const cells = [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")], box = root.querySelector<HTMLElement>('[data-tsv="groups"]')!;
    return {
      cells: cells.map((c) => ({ id: c.getAttribute("data-twa-pile"), n: c.querySelector('[data-twa="count"]')?.textContent, open: c.getAttribute("data-twa-open"), line: c.querySelector('[data-tsv="oldest"]')?.textContent, disc: c.querySelector(".tws-av")?.innerHTML, bg: getComputedStyle(c).backgroundColor, h: Math.round(c.getBoundingClientRect().height), cut: [...c.querySelectorAll<HTMLElement>(".tsv-gt > b")].some((e) => e.scrollWidth > e.clientWidth + 1) })),
      rail: [...root.querySelectorAll<HTMLElement>("[data-twr-group]")].map((c) => ({ id: c.getAttribute("data-twr-group"), n: c.querySelector('[data-twr="count"]')?.textContent, open: c.getAttribute("data-twr-open"), disc: c.querySelector(".tws-av")?.innerHTML })),
      rows: new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top))).size, radius: getComputedStyle(box).borderRadius,
      then: [...root.querySelectorAll<HTMLElement>("[data-tsv-then]")].map((t) => ({ key: t.getAttribute("data-tsv-then")!, title: t.title, text: t.textContent, disc: !!t.querySelector(".tws-av svg"), chip: t.querySelector('[data-tws="figure"]')?.textContent?.trim() ?? null })),
      first: root.querySelector('[data-twa="start"]')?.getAttribute("data-twa-open"),
    };
  });
  readings.V3 = r;
  expect(r.rail.length, "groups to compare").toBeGreaterThanOrEqual(3);
  expect.soft(r.cells.map((c) => [c.id, c.n, c.open, c.disc])).toEqual(r.rail.map((c) => [c.id, c.n, c.open, c.disc]));
  expect.soft(r.rows, "one row").toBe(1);
  /* and at 1280, where five groups leave 118px a cell: every name whole, every count and disc at one height */
  await page.setViewportSize(S1280); await page.waitForTimeout(700);
  const n = await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; const c = [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")]; return { over: c.map((e) => { const b = e.querySelector<HTMLElement>(".tsv-gt > b")!; return Math.round(Math.max(b.scrollWidth - b.clientWidth, b.getBoundingClientRect().right - e.getBoundingClientRect().right)); }), tops: [...new Set(c.map((e) => Math.round(e.querySelector(".tws-av")!.getBoundingClientRect().top)))] }; });
  (readings.V3 as Record<string, unknown>).narrow = n;
  expect.soft(n.over.filter((o) => o > 0), "no name past its cell").toEqual([]); expect.soft(n.tops.length, "the discs at one height").toBe(1);
  await page.setViewportSize(S1512); await page.waitForTimeout(700);
  /* RE-POINTED (To-do welcome v1, ruling 5): titles only — no "Oldest" line, no "None of it is urgent" */
  for (const c of r.cells) { expect.soft(c.line, `${c.id}: no line under the title`).toBeUndefined(); expect.soft(c.bg, "no tint").toBe("rgba(0, 0, 0, 0)"); expect.soft(c.cut, `${c.id}: its name is not cut`).toBe(false); }
  await listOpen(page);
  const order = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute("data-tws-row")!, chip: e.querySelector('[data-tws="figure"]')?.textContent?.trim() ?? null })));
  expect(order.length).toBeGreaterThan(2);
  expect.soft(order[0].key).toBe(r.first); expect.soft(r.then.map((t) => [t.key, t.chip])).toEqual(order.slice(1, 3).map((o) => [o.key, o.chip]));
  await back(page);
  await press(page, `[data-tsv-then="${r.then[1].key}"]`); await page.waitForTimeout(900);
  expect.soft((await read(page)).key, "Then opens its task").toBe(r.then[1].key);
  await back(page);
  const c = r.cells[1]; await press(page, `[data-twa-pile="${c.id}"]`); await page.waitForTimeout(900);
  expect.soft((await read(page)).key, "a cell opens its group's first").toBe(c.open);
});

/* ── V4 ─────────────────────────────────────────────────────────────────────────────────────────── */
if (want("V4")) for (const vp of [S1512, S1920]) test(`V4 · the waiting line at ${vp.width}`, async ({ page }) => {
  await open(page, vp);
  const r = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const track = root.querySelector<HTMLElement>('[data-tsv="track"]')!, t = track.getBoundingClientRect(), axis = root.querySelector<HTMLElement>(".tsv-axis")!.getBoundingClientRect();
    const head = root.querySelector<HTMLElement>('[data-tsv="line-head"]')!;
    const days = (e: Element) => Number(/, (\d+) days?$/.exec(e.getAttribute("title") ?? "")?.[1]);
    return {
      head: head.textContent, headEm: head.querySelectorAll("em, i, span").length, headStyle: getComputedStyle(head).fontStyle, band: getComputedStyle(head).backgroundColor, width: t.width,
      ticks: [...root.querySelectorAll('[data-tsv="tick"]')].map((e) => ({ w: e.textContent, x: e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2 - axis.left })), axis: axis.width,
      dots: [...root.querySelectorAll<HTMLElement>("[data-twa-dot]")].map((e) => ({ key: e.getAttribute("data-twa-dot"), d: days(e), x: e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2 - axis.left })),
      pills: [...root.querySelectorAll<HTMLElement>("[data-tsv-pill]")].map((e) => ({ key: e.getAttribute("data-tsv-pill"), d: days(e), text: e.textContent, colour: getComputedStyle(e.querySelector("i")!).color, l: e.getBoundingClientRect().left - axis.right, over: e.getBoundingClientRect().right - t.right })),
      more: root.querySelector('[data-tsv="more"]')?.textContent ?? null, label: root.querySelector('[data-tsv="label"]')?.textContent?.replace(/\s+/g, " ").trim() ?? null,
      labels: root.querySelectorAll('[data-tsv="label"]').length, rust: getComputedStyle(root.querySelector('[data-tws="page"]') ?? root).getPropertyValue("--sp-rust").trim(), first: root.querySelector('[data-twa="start"]')!.getAttribute("data-twa-open"), name: /Start with (\S+)/.exec(root.querySelector('[data-twa="start"]')!.textContent ?? "")?.[1] ?? null,
    };
  });
  await page.locator(`${PG} [data-twa="line"]`).screenshot({ path: `${DIR}/shots/line-${vp.width}.png` });
  /* what the list says: every row outside Housekeeping with a count back in time */
  await listOpen(page);
  const rows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].filter((e) => e.offsetParent && !["fix", "batch"].includes(e.getAttribute("data-kind")!) && !e.closest('[data-tjl="house"]'))
    .map((e) => ({ key: e.getAttribute("data-tws-row")!, nudge: e.getAttribute("data-kind") === "nudge", f: e.querySelector('[data-tws="figure"]')?.getAttribute("aria-label") ?? "" }))
    .filter((x) => !/left$/.test(x.f)).map((x) => ({ key: x.key, nudge: x.nudge, f: !!x.f, d: x.f.startsWith("Today") ? 0 : Number(x.f.split(" ")[0]) })));
  readings[`V4.${vp.width}`] = { ...r, rows: rows.length };
  /* RE-POINTED (v3.1): a count is its desk's (todoStart31 W2 reads every one of them), so the list says WHO is on the line, not how
     long: every row with a count back in time, a nudge only where its desk draws one; and the line's own numbers say which side */
  const past = [...r.pills].sort((a, b) => b.d - a.d), on = r.dots, beyond = r.pills.length + Number(/\d+/.exec(r.more ?? "0")![0]);
  expect(on.length, "tasks on the line").toBeGreaterThan(2); expect(past.length, "tasks past its end").toBeGreaterThan(0);
  expect.soft(r.head).toBe("Here’s when each item landed on your list"); expect.soft(r.headEm, "no note after it").toBe(0); expect.soft(r.headStyle).toBe("normal");
  expect.soft(r.ticks.map((t) => t.w)).toEqual(["Today", "30 days", "60 days", "90 days", "120 days"]);
  r.ticks.forEach((t, i) => expect.soft(Math.abs(t.x - (r.axis * i) / 4), `${t.w} in its place`).toBeLessThanOrEqual(1));
  expect.soft(r.dots.filter((d) => !(d.d <= 120)), "up to 120 days").toEqual([]); expect.soft(new Set(r.dots.map((d) => d.key)).size, "one disc a task").toBe(r.dots.length);
  const list = new Map(rows.map((x) => [x.key, x]));
  expect.soft([...r.dots, ...r.pills].filter((d) => !list.has(d.key!)).map((d) => d.key), "each one a row of the list").toEqual([]);
  expect.soft(r.dots.length + beyond, "every row but a nudge with no expected date").toBeGreaterThanOrEqual(rows.filter((x) => x.f && !x.nudge).length); expect.soft(r.dots.length + beyond).toBeLessThanOrEqual(rows.length);
  const floor = Math.min(20, r.axis / Math.max(1, r.dots.length - 1));
  const xs = r.dots.map((d) => d.x).sort((a, b) => a - b);
  xs.slice(1).forEach((x, i) => expect.soft(x - xs[i], "apart").toBeGreaterThanOrEqual(floor - 0.5));
  expect.soft(xs[0]).toBeGreaterThanOrEqual(-0.5); expect.soft(xs[xs.length - 1]).toBeLessThanOrEqual(r.axis + 0.5);
  expect.soft(r.pills.map((p) => p.d), "the oldest first").toEqual(past.map((p) => p.d)); expect.soft(r.pills.filter((p) => !(p.d > 120))).toEqual([]);
  /* RE-POINTED (v3.2, Nick 2 Dec): two pills, then "and {n} more" (was: past two, the oldest alone and a count) */
  expect.soft(r.pills.length, "two pills at most, then a count").toBe(Math.min(2, beyond));
  for (const p of r.pills) { expect.soft(p.text).toMatch(/\S.* \d+ days$/); expect.soft(p.colour, "the app's rust").toBe(r.rust === "#7a3f31" ? "rgb(122, 63, 49)" : r.rust); expect.soft(p.l, "past the line's end").toBeGreaterThanOrEqual(0); expect.soft(p.over).toBeLessThanOrEqual(0); }
  const f = on.find((x) => x.key === r.first);
  expect.soft(r.labels).toBe(f ? 1 : 0); if (f) expect.soft(r.label).toBe(`${r.name ?? ""} ${f.d}d`.trim());
  /* the first task on the line: the list narrowed to one that is (the harness's own first is past its end) */
  if (vp !== S1512) return;
  const pick = await page.evaluate((keys) => [...document.querySelectorAll<HTMLElement>('[data-tws-row][data-kind="nudge"]')].filter((e) => e.offsetParent && keys.includes(e.getAttribute("data-tws-row")!)).map((e) => ({ key: e.getAttribute("data-tws-row")!, title: e.title }))[0] ?? null, on.map((x) => x.key));
  expect(pick, "a nudge on the line").toBeTruthy();
  await page.keyboard.press("/"); await page.waitForTimeout(300);
  await page.locator(`${PG} [data-tws="tray"] input:visible`).first().fill(pick!.title); await page.waitForTimeout(400);
  await press(page, '[data-twn="back"]'); await page.waitForTimeout(800);
  const first = await page.locator(`${PG} [data-twa="start"]`).getAttribute("data-twa-open");
  const label = (await page.locator(`${PG} [data-tsv="label"]`).allTextContents()).map((t) => t.replace(/\s+/g, " ").trim());
  const d = rows.find((x) => x.key === first)!.d; readings["V4.label"] = { pick, first, label };
  expect.soft(label, "labelled with its name and days").toEqual([`${pick!.title.replace(/^Nudge /, "")} ${d}d`]);
});

/* ── V5 ─────────────────────────────────────────────────────────────────────────────────────────── */
/** watch the paper column on every frame, in the desk's own terms (the card's top right corner), while `act` runs.
 *  RE-POINTED (To-do welcome v1): no card on Where to start — the Mentor stands there, and the two swap (wsWelcomeSwap) */
const watch = async (page: Page, act: () => Promise<void>, ms = 1000) => {
  await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const card = () => root.querySelector<HTMLElement>('[data-tws="desk"] [data-tws="preview-card"]');
    const w = window as unknown as { __v5: { t0: number; frames: { t: number; x: number | null; y: number | null; card: boolean; mentor: boolean; paperGhost: boolean; ghost: boolean; bar: string }[]; on: boolean } };
    w.__v5 = { t0: performance.now(), frames: [], on: true };
    const f = (now: number) => {
      if (!w.__v5.on) return;
      const c = card(), d = root.querySelector('[data-tws="desk-col"]')!.getBoundingClientRect(), r = c?.getBoundingClientRect();
      w.__v5.frames.push({ t: now - w.__v5.t0, x: r ? d.right - r.right : null, y: r ? r.top - d.top : null, card: !!c, mentor: !!root.querySelector('[data-tws="desk"] .twm-paper .twm-art'),
        paperGhost: !!root.querySelector(".twm-ghost"), ghost: !!root.querySelector(".tsv-ghost"), bar: root.querySelector('[data-tws="desk"] > .tws-wh h2')?.textContent ?? "" });
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await page.waitForTimeout(120);
  await act();
  await page.waitForTimeout(ms);
  return page.evaluate(() => {
    const w = window as unknown as { __v5: { frames: { t: number; x: number | null; y: number | null; card: boolean; mentor: boolean; paperGhost: boolean; ghost: boolean; bar: string }[]; on: boolean } };
    w.__v5.on = false;
    const F = w.__v5.frames, end = F[F.length - 1], rest = F.filter((f) => f.t > F[0].t + 700 && f.x != null);
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    return { frames: F.length, card: end.card, mentor: end.mentor, swap: F.filter((f) => f.paperGhost).length, paperGhostLeft: !!root.querySelector(".twm-ghost"), ghosts: F.filter((f) => f.ghost).length, ghostLeft: !!root.querySelector(".tsv-ghost"),
      both: F.filter((f) => f.card && f.mentor).length, settle: rest.length ? Math.max(...rest.map((f) => Math.max(Math.abs(f.x! - rest[0].x!), Math.abs(f.y! - rest[0].y!)))) : null,
      bars: [...new Set(F.map((f) => f.bar))], typing: root.querySelectorAll('[data-tws="preview-card"] [data-qc153="typing"], [data-tws="preview-card"] .qc153-typing').length };
  });
};
if (want("V5")) for (const vp of [S1280, S1512, S1920]) test(`V5 · Start without a jump at ${vp.width}`, async ({ page }) => {
  await open(page, vp, true);
  const out: Record<string, Awaited<ReturnType<typeof watch>>> = {};
  const ways: [string, () => Promise<void>][] = [
    ["start", async () => { await press(page, '[data-twa="start"]'); }], ["esc", () => page.keyboard.press("Escape")],
    ["enter", async () => { await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await page.keyboard.press("Enter"); }],
    ["back", async () => { if (vp.width < 1459) await press(page, '[data-twr="start"]'); else await press(page, '[data-twn="back"]'); }],
    ["group", async () => { await press(page, "[data-twr-group]"); }], ["esc2", () => page.keyboard.press("Escape")],
  ];
  for (const [k, act] of ways) { out[k] = await watch(page, act); if (k === "start") await page.screenshot({ path: `${DIR}/shots/after-start-${vp.width}.png` }); }
  readings[`V5.${vp.width}`] = out;
  for (const [k, o] of Object.entries(out)) {
    const opened = ["start", "enter", "group"].includes(k);
    expect(o.frames, `${k}: frames watched`).toBeGreaterThan(10);
    expect.soft([o.card, o.mentor], `${k}: ${opened ? "the card, not the Mentor" : "the Mentor, not the card"}`).toEqual(opened ? [true, false] : [false, true]);
    expect.soft(o.both, `${k}: never both mounted`).toBe(0);
    expect.soft(o.swap, `${k}: the Mentor and the card swap`).toBeGreaterThan(0); expect.soft(o.paperGhostLeft, `${k}: and the still goes`).toBe(false);
    if (opened) expect.soft(o.settle, `${k}: the card comes to rest in its place`).toBeLessThanOrEqual(1);
    expect.soft(o.ghosts, `${k}: the left column cross-fades`).toBeGreaterThan(0); expect.soft(o.ghostLeft, `${k}: and the still goes`).toBe(false);
    expect.soft(o.bars.length, `${k}: the bar's words change in place`).toBe(2);
    expect.soft(o.typing > 0, `${k}: the typing dots`).toBe(opened);
  }
});
if (want("V5")) test("V5 · reduced motion: instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, S1512, true);
  const o = await watch(page, async () => { await press(page, '[data-twa="start"]'); });
  readings["V5.reduced"] = o;
  expect(o.frames).toBeGreaterThan(10); expect.soft(o.ghosts).toBe(0); expect.soft(o.swap, "no still: they simply swap").toBe(0); expect.soft([o.card, o.mentor]).toEqual([true, false]); expect.soft(o.both).toBe(0);
});

/* ── V6 ─────────────────────────────────────────────────────────────────────────────────────────── */
if (want("V6")) test("V6 · plain paper behind the card, everywhere", async ({ page }) => {
  await open(page, S1512);
  const out: Record<string, unknown> = {};
  const s = await read(page); out.start = s.paper;
  for (const k of KINDS.concat("batch", "fix")) {
    await listOpen(page);
    const key = await page.evaluate((kind) => [...document.querySelectorAll<HTMLElement>(`[data-tws-row][data-kind="${kind}"]`)].find((e) => e.offsetParent)?.getAttribute("data-tws-row") ?? null, k);
    if (!key) continue;
    await press(page, `[data-tws-row="${key}"]`); await page.waitForTimeout(800);
    const r = await read(page);
    if (r.paper) { out[k] = r.paper; expect.soft(r.paper, k).toEqual({ bg: "rgb(244, 240, 232)", image: "none" }); expect.soft(r.col?.shadow, `${k}: the stepped shadow stays`).toContain("14px 0px 26px -16px"); }
    if (k === "send") expect.soft(r.bar!.shadow, "the stage line under the bar stays").toContain("-4px");
  }
  readings.V6 = out;
  expect.soft(s.paper, "Where to start").toEqual({ bg: "rgb(244, 240, 232)", image: "none" }); expect.soft(s.col?.shadow).toContain("14px 0px 26px -16px");
  expect(Object.keys(out).length, "Where to start and at least four kinds").toBeGreaterThanOrEqual(5);
});

/* ── V7 ─────────────────────────────────────────────────────────────────────────────────────────── */
const fit = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const run = root.querySelector<HTMLElement>('[data-twa="run"]')!, wq = run.parentElement!, wp = root.querySelector<HTMLElement>('[data-tws="desk"] .tws-wp');
  const seen = (s: string) => { const e = root.querySelector<HTMLElement>(s); return !!e && e.getBoundingClientRect().height > 0; };
  const last = [...run.children].filter((e) => e.getBoundingClientRect().height > 0), b = last[last.length - 1].getBoundingClientRect().bottom;
  const h2 = run.querySelector("h2")!;
  const gaps = last.slice(1).map((e, i) => Math.round(e.getBoundingClientRect().top - last[i].getBoundingClientRect().bottom));
  const always = ['[data-tsv="greeting"]', '[data-tsv="need"]', '[data-tsv="first-row"] .tws-av', '[data-tsv="first-title"]', '[data-twa="start"]'].filter((s) => !seen(s));
  return { drop: run.getAttribute("data-tsv-drop"), then: seen('[data-tsv="then"]'), line: seen('[data-twa="line"]'), reason: seen('[data-tsv="reason"]'), hasReason: !!run.querySelector('[data-tsv="reason"]'), groups: seen('[data-tsv="groups"]'), always, over: run.scrollHeight - run.clientHeight, wqOver: wq.scrollHeight - wq.clientHeight, colOver: wp ? wp.scrollHeight - wp.clientHeight : 0,
    cut: Math.round(b - run.getBoundingClientRect().bottom), room: Math.round(run.clientHeight - (b - run.getBoundingClientRect().top)), gaps, h: run.clientHeight, w: run.clientWidth, headLines: Math.round(h2.getBoundingClientRect().height / parseFloat(getComputedStyle(h2).lineHeight)), sideways: run.scrollWidth - run.clientWidth };
});
/* what has stepped aside at each height on the harness (To-do welcome v1, measured 5 Dec): at 1280 wide, First up's title
   and reason wrap beside Start, so "Then" goes first even at 800 */
const SHORT_ASIDE: Record<string, string | null> = {
  "1512x982": null, "1920x1080": null, "1280x1000": null,
  "1280x900": "then", "1280x820": "then", "1280x800": "then",
  "1280x780": "line", "1280x740": "line", "1280x700": "line", "1280x660": "line",
  "1280x620": "reason",
  "1280x580": "groups", "1280x560": "groups",
};
if (want("V7")) test("V7 · the fit, and what steps aside", async ({ page }) => {
  const out: Record<string, Awaited<ReturnType<typeof fit>>> = {};
  for (const vp of [S1512, S1920, S1280]) { await open(page, vp); out[`${vp.width}x${vp.height}`] = await fit(page); }
  for (const h of [1000, 900, 820, 780, 740, 700, 660, 620, 580, 560]) { await page.setViewportSize({ width: 1280, height: h }); await page.waitForTimeout(500); out[`1280x${h}`] = await fit(page); }
  readings.V7 = out;
  for (const k of ["1512x982", "1920x1080"]) expect.soft([out[k].drop, out[k].then, out[k].line], `${k}: everything shows`).toEqual([null, true, true]);
  /* To-do welcome v1 (Nick, 5 Dec): nothing is ever cut and nothing scrolls, at every height down to 1280×560. Below the
     height where everything fits, what steps aside goes in one order — "Then", the line, First up's reason, the groups row —
     each keeping the ones before; the greeting, the count line and First up's glyph, title and Start always show. */
  const ORDER = ["then", "line", "reason", "groups"] as const;
  /* what has stepped aside at each height, read on the harness's data (the list, the first task and its reason) */
  const ASIDE = SHORT_ASIDE;
  for (const [k, f] of Object.entries(out)) {
    expect.soft([f.over <= 0, f.wqOver <= 0, f.colOver <= 0, f.cut <= 0, f.sideways <= 0], `${k}: nothing scrolls, nothing cut (${JSON.stringify(f)})`).toEqual([true, true, true, true, true]);
    expect.soft(f.always, `${k}: the greeting, the count line, First up's glyph, title and Start always show`).toEqual([]);
    const n = f.drop ? ORDER.indexOf(f.drop as (typeof ORDER)[number]) + 1 : 0;
    expect.soft(n > 0 || f.drop === null, `${k}: a named step (${f.drop})`).toBe(true);
    /* each step keeps the ones before it, and nothing else is gone */
    expect.soft([f.then, f.line, f.hasReason ? f.reason : n < 3, f.groups], `${k}: ${f.drop ?? "nothing"} has stepped aside, in order`).toEqual(ORDER.map((_, i) => i >= n));
    if (k in ASIDE) expect.soft(f.drop, `${k}: what has stepped aside`).toBe(ASIDE[k]);
  }
  expect(Object.keys(ASIDE).every((k) => k in out), "every named height was read").toBe(true);
  expect(new Set(Object.values(out).map((f) => f.drop)).size, "every step seen").toBe(5);
  /* and at the base: with "Then" back it would not have fitted */
  await page.setViewportSize({ width: 1280, height: 1000 }); await page.waitForTimeout(500);
  expect.soft((await fit(page)).drop, "it comes back as the room does").toBe(out["1280x1000"].drop);
});

/* ── V8 ─────────────────────────────────────────────────────────────────────────────────────────── */
if (want("V8")) test("V8 · the slim bar, with the CPU slowed (1280)", async ({ page }) => {
  await open(page, S1280, true);
  const cdp = await page.context().newCDPSession(page);
  const slim = () => page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; const s = root.querySelector<HTMLElement>(".qc156-slim")!, h = root.querySelector<HTMLElement>("[data-tws='header'] > header")!; return { shown: s.hasAttribute("data-shown"), seen: getComputedStyle(s).visibility === "visible" && getComputedStyle(s).opacity !== "0", header: getComputedStyle(h).visibility === "visible", off: root.hasAttribute("data-tj-slimoff") }; });
  const out: unknown[] = [];
  for (const rate of [1, 6, 6, 6]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    /* RE-POINTED (v3.2, Nick 2 Dec): Where to start is placed, not folded; a task folds, and back from it the bar is let go
       once the header has returned (the page held at its end, so the bar shows) */
    await page.locator(`${PG} [data-twa="start"]`).click(); await page.waitForTimeout(1200);
    expect((await slim()).off, "the bar is held off while the page is folded").toBe(true);
    await page.keyboard.press("Escape"); await page.waitForTimeout(1800);
    await expect.poll(async () => (await slim()).off, { timeout: 15_000 }).toBe(false);
    await page.waitForTimeout(600);
    const r = await slim(); out.push({ rate, ...r });
    expect.soft(r.shown, `×${rate}: back on Where to start, the bar`).toBe(true);
  }
  /* the read waits for the header's own move: one that starts late, as a busy machine starts it, is still waited for (read 240ms in, the header is still
     off the page, the bar is shown over it, and nothing asks again) */
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.addStyleTag({ content: "@media all { .tws.tws56 > .qc151.tws56-hdw.tws56-hdw.tws56-hdw { transition: transform 1s linear 0.7s, visibility 0s !important; } }" });
  await page.waitForTimeout(3000);
  /* v3.2: the header's return is from a task back to Where to start */
  await page.locator(`${PG} [data-twa="start"]`).click(); await page.waitForTimeout(3000);
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  const mid = await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; return root.querySelector("[data-tws='header'] > header")!.getBoundingClientRect().bottom - root.closest(".wpg-scroll")!.getBoundingClientRect().top; });
  expect(mid, "the slower move is on its way, the header still off the page").toBeLessThan(0);
  await page.waitForTimeout(2600);
  const slow = await slim(); out.push({ mid, slow }); readings["V8.slim"] = out;
  expect.soft(slow.off, "and the bar is let go once it has ended").toBe(false);
  expect.soft(slow.shown, "a slower move: the bar once it has ended, over the page held at its end").toBe(true);
});
if (want("V8")) test("V8 · the send desk's amount and free line (1512)", async ({ page }) => {
  await open(page, S1512);
  await listOpen(page);
  const keys = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tws-row][data-kind="send"]')].filter((e) => e.offsetParent && /your partial$/.test(e.title)).map((e) => e.getAttribute("data-tws-row")!));
  expect(keys.length, "a partial to send").toBeGreaterThan(0);
  await press(page, `[data-tws-row="${keys[0]}"]`); await page.waitForTimeout(800);
  await press(page, '[data-tj="sample-change"]'); await page.waitForTimeout(400);
  const chips = await page.evaluate(() => { const p = document.querySelector<HTMLElement>('[data-tj="sample-picker"]')!; return [...p.querySelectorAll<HTMLElement>('.qad-chip.on')].map((e) => ({ w: e.textContent, bg: getComputedStyle(e).backgroundColor, c: getComputedStyle(e).color })); });
  await page.screenshot({ path: `${DIR}/shots/send-sample-1512.png` });
  await press(page, '[data-tj="sample-change"]'); await press(page, '[data-tj="else-add"]'); await page.waitForTimeout(300);
  const input = page.locator(`${PG} [data-tj="else"] input`); await input.fill("A longer thing that went as well"); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; const card = root.querySelector('[data-tj="steps"]')!.getBoundingClientRect(), row = root.querySelector<HTMLElement>('[data-tj="else"]')!, rr = row.getBoundingClientRect(); const kids = [...row.children].map((e) => e.getBoundingClientRect().right); return { kids: kids.length, over: Math.round(Math.max(...kids) - Math.min(card.right, rr.right)), cs: getComputedStyle(row).flexWrap }; });
  await page.screenshot({ path: `${DIR}/shots/send-else-1512.png` });
  readings["V8.send"] = { chips, r };
  expect(chips.length, "a chosen amount").toBeGreaterThan(0);
  for (const c of chips) { expect.soft(c.bg, `“${c.w}” is on navy`).toBe("rgb(42, 58, 82)"); expect.soft(c.c).toBe("rgb(255, 255, 255)"); }
  expect(r.kids, "the line, its suggestions and Remove").toBeGreaterThanOrEqual(4); expect.soft(r.over, "inside the step card").toBeLessThanOrEqual(0);
});

/* ── the report's screenshots (1512, the workspace pinned as the ref's picture of dev has it) ─────────────────────────── */
if (want("SHOTS")) test("SHOTS · against the four screens", async ({ page }) => {
  await open(page, S1512);
  const pin = async () => { await page.evaluate(() => { const r = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!; const s = r.closest<HTMLElement>(".wpg-scroll")!; s.scrollTop = s.scrollHeight; }); await page.waitForTimeout(600); };
  await pin(); await page.screenshot({ path: `${DIR}/shots/01-where-to-start.png` });
  await page.locator(`${PG} [data-twa="line"]`).screenshot({ path: `${DIR}/shots/02-waiting-line.png` });
  await page.locator(`${PG} [data-tsv="groups"]`).screenshot({ path: `${DIR}/shots/03-groups-row.png` });
  await press(page, '[data-twa="start"]'); await page.waitForTimeout(1000);
  await page.screenshot({ path: `${DIR}/shots/04-after-start-the-desk.png` });
  for (const f of ["01-where-to-start", "02-waiting-line", "03-groups-row", "04-after-start-the-desk"]) expect(existsSync(`${DIR}/shots/${f}.png`)).toBe(true);
});
