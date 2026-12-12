/**
 * To-do denser list v1 (design-refs/todo-denser-list-v1) — measured on the rendered page with the shell, signed in to the
 * harness account (tasks in it), at 1288×660 and 1512×860.
 *
 *   D1 the list card has no breakdown bar and no "Group:" row; nothing on the page can put the list into "Showing … only"
 *   D2 the Group icon sits between search and the fold arrow, opens the built Group menu under it, and a new choice
 *      regroups the list; its name and tooltip are "Group: {current choice}" (the choice is put back after)
 *   D3 every group header band is 30px (±1), open and shut; 8px (±1) between group cards; the first card 10px under the tabs
 *   D4 the title is 22px; the page header 38px tall (±1); the desk's top 4px (±1) under the header's top
 *   D5 the page's scroller cannot scroll; both foot buttons wholly in view
 *   D6 the rows wholly in view in the list (same groups open as on arrival), reported
 * Below 1459px wide a task is always open, the built fold hides the header and the list is the rail: D3, D5 and D6 are read
 * in the list opened over the desk, and D4's heights are not readable there (the title's size is).
 *
 * TDL_TAG=before runs it against the base build for D6 alone (nothing else is held).
 * EMULATOR ONLY: npm run e2e:emu -- tests/e2e/todoDenserList.measure.ts --project=measure --workers=1
 * Readings go to TDL_OUT (default the system temp folder; the repo is public).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

const DIR = process.env.TDL_OUT ?? join(tmpdir(), "todo-denser-list-v1");
const TAG = process.env.TDL_TAG ?? "after";
const BEFORE = TAG === "before";
mkdirSync(DIR, { recursive: true });
const put = (name: string, v: unknown) => writeFileSync(`${DIR}/${TAG}-${name}.json`, JSON.stringify(v, null, 2));
const SIZES = [{ width: 1288, height: 660 }, { width: 1512, height: 860 }];
const PG = '[data-tws="page"]:visible:not([data-tov="page"])';

const read = (page: Page, over: boolean) => page.evaluate((over) => {
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const q = (n: number) => Math.round(n * 10) / 10;
  const b = (e: Element | null | undefined) => { if (!e) return null; const r = e.getBoundingClientRect(); return { top: q(r.top), bottom: q(r.bottom), left: q(r.left), right: q(r.right), h: q(r.height), w: q(r.width) }; };
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && vis(e))!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!;
  const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]');
  const tray = ws?.querySelector<HTMLElement>(over ? ':scope > [data-tj="list-over"]' : ':scope > [data-tws="tray"]:not([data-tj="list-over"])') ?? null;
  const desk = ws?.querySelector<HTMLElement>(':scope > [data-tws="desk-col"]');
  const hd = root.querySelector<HTMLElement>('[data-tws="header"]');
  const h1 = hd?.querySelector("h1");
  const list = tray?.querySelector<HTMLElement>('[data-tws="list"]');
  const foot = tray?.querySelector<HTMLElement>('[data-tw2="foot"]');
  const head = tray?.querySelector<HTMLElement>('[data-tws55="head"]');
  const lr = list?.getBoundingClientRect(), fr = foot?.getBoundingClientRect();
  const floor = Math.min(lr ? lr.bottom : innerHeight, fr ? fr.top : innerHeight, innerHeight);
  const rows = [...(list?.querySelectorAll<HTMLElement>(".tws-ti[data-tws-row]") ?? [])].filter(vis);
  const inView = rows.filter((r) => { const x = r.getBoundingClientRect(); return lr && x.top >= lr.top - 0.5 && x.bottom <= floor + 0.5; }).length;
  const cards = [...(list?.querySelectorAll<HTMLElement>("section.tjl-tray[data-tjl]") ?? [])].filter(vis);
  const icons = [...(head?.querySelectorAll<HTMLElement>(".tws55-icons > *") ?? [])].map((e) => { const x = e.matches(".tws-gic") ? e.querySelector("button")! : e; return x.getAttribute("data-tws55") ?? x.getAttribute("data-tws") ?? x.className; });
  const gi = head?.querySelector<HTMLElement>('[data-tws="group-ic"]');
  return {
    win: { w: innerWidth, h: innerHeight }, sc: { sh: sc.scrollHeight, ch: sc.clientHeight },
    fold: root.hasAttribute("data-tj-fold"), rail: !!ws?.hasAttribute("data-rail"),
    pbar: !!root.querySelector('[data-tws="pbar"], .tws-pseg'), groupRow: !!root.querySelector('[data-tws="group-row"], .tws-sgrow'),
    showing: !!root.querySelector('[data-tws="showing"]'),
    header: b(hd), headerShown: hd ? getComputedStyle(hd).visibility === "visible" && vis(hd) : false,
    titleSize: h1 ? getComputedStyle(h1).fontSize : null, titleFont: h1 ? getComputedStyle(h1).fontFamily : null,
    desk: b(desk), tray: b(tray), head: b(head), list: b(list), foot: b(foot),
    btns: [...(foot?.querySelectorAll<HTMLButtonElement>("button") ?? [])].map((x) => ({ text: x.textContent, ...b(x)! })),
    rows: rows.length, inView, open: cards.filter((c) => !c.hasAttribute("data-shut")).map((c) => c.dataset.tjl),
    cards: cards.map((c) => ({ id: c.dataset.tjl, shut: c.hasAttribute("data-shut"), ...b(c)!, band: b(c.querySelector(".tws-gb"))!.h,
      radius: getComputedStyle(c).borderTopLeftRadius })),
    icons, group: gi ? { ...b(gi)!, label: gi.getAttribute("aria-label"), title: gi.getAttribute("title") } : null,
    search: b(head?.querySelector('[data-tws55="search-btn"]')), collapse: b(head?.querySelector('[data-tws="collapse"]')),
    headCut: head ? head.scrollWidth > head.clientWidth + 0.5 : null,
  };
}, over);

for (const vp of SIZES) {
  const at = `${vp.width}x${vp.height}`;
  test(`denser list · ${at}`, async ({ page }) => {
    page.setDefaultTimeout(15_000);
    await openRoute(page, "/todo", vp);
    await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(1500);
    const m = await read(page, false);
    let over = false;
    if (m.rail) { await page.locator(`${PG} [data-twr="unfold"]`).first().click(); await page.waitForTimeout(800); over = true; }
    const l = over ? await read(page, true) : m;
    await page.screenshot({ path: `${DIR}/${TAG}-${at}.png` });
    const got: Record<string, unknown> = { page: m, list: l };
    if (BEFORE) { put(at, got); return; }

    /* D1 */
    expect.soft(l.pbar, "D1 no breakdown bar").toBe(false);
    expect.soft(l.groupRow, "D1 no Group: row").toBe(false);
    expect.soft(l.showing, "D1 no Showing line").toBe(false);
    /* D2 */
    expect.soft(l.icons, "D2 search, Group, then the fold arrow").toEqual(["search-btn", "group-ic", "collapse"]);
    expect.soft(l.group?.w, "D2 the size of the search icon").toBeCloseTo(l.search!.w, 0);
    expect.soft(l.group?.h).toBeCloseTo(l.search!.h, 0);
    expect.soft(l.headCut, "D2 nothing cut off on the tabs row").toBe(false);
    const label0 = l.group?.label ?? "";
    expect.soft(label0, "D2 its name names the choice").toMatch(/^Group: \S/);
    expect.soft(l.group?.title).toBe(label0);
    const sel = over ? `${PG} [data-tj="list-over"]` : `${PG} [data-tws="tray"]:not([data-tj="list-over"])`;
    await page.locator(`${sel} [data-tws="group-ic"]`).click();
    const menu = page.locator(`${sel} [data-tws55="menu"]`);
    await menu.waitFor({ state: "visible" });
    const mb = (await menu.boundingBox())!;
    expect.soft(mb.y, "D2 the menu hangs under the icon").toBeGreaterThanOrEqual(l.group!.bottom - 1);
    expect.soft(mb.x <= l.group!.right && mb.x + mb.width >= l.group!.left, "D2 the menu is anchored at the icon").toBe(true);
    const checked0 = await menu.locator('[role="radio"][aria-checked="true"]').getAttribute("data-tws55-group");
    const opts = await menu.locator('[role="radio"]').evaluateAll((xs) => xs.map((x) => x.getAttribute("data-tws55-group")));
    const other = opts.find((o) => o !== checked0)!;
    await menu.locator(`[data-tws55-group="${other}"]`).click();
    await page.waitForTimeout(600);
    const g2 = await read(page, over);
    got.regroup = { from: checked0, to: other, before: l.cards.map((c) => c.id), after: g2.cards.map((c) => c.id), label: g2.group?.label };
    expect.soft(g2.cards.map((c) => c.id).join(), "D2 a new choice regroups the list").not.toBe(l.cards.map((c) => c.id).join());
    expect.soft(g2.group?.label, "D2 the name follows the choice").not.toBe(label0);
    /* put the choice back */
    if (!(await menu.isVisible())) await page.locator(`${sel} [data-tws="group-ic"]`).click();
    await menu.locator(`[data-tws55-group="${checked0}"]`).click();
    await page.waitForTimeout(600);
    if (await menu.isVisible()) await page.keyboard.press("Escape");
    expect.soft((await read(page, over)).group?.label, "the choice is put back").toBe(label0);
    /* D3 */
    for (const c of l.cards) expect.soft(Math.abs(c.band - 30), `D3 ${c.id} band ${c.band} (${c.shut ? "shut" : "open"})`).toBeLessThanOrEqual(1);
    const gaps = l.cards.slice(1).map((c, i) => Math.round((c.top - l.cards[i].bottom) * 10) / 10);
    got.gaps = gaps;
    for (const g of gaps) expect.soft(Math.abs(g - 8), `D3 gap ${g}`).toBeLessThanOrEqual(1);
    if (l.cards[0]) got.firstUnderTabs = Math.round((l.cards[0].top - l.head!.bottom) * 10) / 10;
    for (const c of l.cards) expect.soft(c.radius, "D3 the card's corners").toBe("10px");
    /* a shut band is 30 too: shut the first open card, read, open it again */
    const firstOpen = l.cards.find((c) => !c.shut);
    if (firstOpen) {
      await page.locator(`${sel} [data-tjl="${firstOpen.id}"] .tws-gb`).click(); await page.waitForTimeout(300);
      const s = await read(page, over);
      const shutBand = s.cards.find((c) => c.id === firstOpen.id)!;
      got.shutBand = shutBand.band;
      expect.soft(shutBand.shut && Math.abs(shutBand.band - 30) <= 1, `D3 shut band ${shutBand.band}`).toBe(true);
      await page.locator(`${sel} [data-tjl="${firstOpen.id}"] .tws-gb`).click(); await page.waitForTimeout(300);
    }
    /* D4 */
    expect.soft(m.titleSize, "D4 the title is 22px").toBe("22px");
    if (!m.fold && !m.rail) {
      expect.soft(Math.abs(m.header!.h - 38), `D4 header ${m.header!.h}`).toBeLessThanOrEqual(1);
      expect.soft(Math.abs(m.desk!.top - m.header!.top - 4), `D4 desk ${m.desk!.top} vs header ${m.header!.top}`).toBeLessThanOrEqual(1);
      expect.soft(Math.abs(m.desk!.bottom - m.tray!.bottom), "the bottoms are level").toBeLessThanOrEqual(1);
    }
    /* D5 */
    expect.soft(Math.abs(m.sc.sh - m.sc.ch), "D5 the page cannot scroll").toBeLessThanOrEqual(1);
    expect.soft(l.btns.length).toBe(2);
    for (const x of l.btns) expect.soft(x.top >= 0 && x.bottom <= l.win.h && x.right <= l.win.w && x.left >= 0, `D5 ${x.text} in view`).toBe(true);
    put(at, got);
  });
}

/* the tightest width at which the tabs row still holds on one line: the list opened over the desk is the narrowest list */
test("D2 · the tabs row at 768", async ({ page }) => {
  if (BEFORE) return;
  const vp = { width: 768, height: 900 };
  await openRoute(page, "/todo", vp);
  await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1200);
  let m = await read(page, false);
  if (m.rail) { await page.locator(`${PG} [data-twr="unfold"]`).first().click(); await page.waitForTimeout(800); m = await read(page, true); }
  const tabs = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tj="list-over"] .tws55-tab, [data-tws="tray"] .tws55-tab')].filter((e) => e.getBoundingClientRect().width > 0)
    .map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top) }; }));
  put("768", { head: m.head, icons: m.icons, cut: m.headCut, group: m.group, collapse: m.collapse, search: m.search, tabs, tray: m.tray });
  expect.soft(m.icons).toEqual(["search-btn", "group-ic", "collapse"]);
  expect.soft(m.headCut, "nothing cut off").toBe(false);
  expect.soft(m.collapse!.right <= m.head!.right + 0.5 && Math.abs(m.collapse!.top - m.group!.top) <= 1, "one line, inside the row").toBe(true);
});
