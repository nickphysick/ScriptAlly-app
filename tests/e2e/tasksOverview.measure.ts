/**
 * Tasks overview v1 — LOCKS TO1 (design-refs/tasks-overview-v1). Measured on the rendered page at 1512×982 and 3425×1283
 * with the shell. EMULATOR ONLY:
 *   npm run e2e:emu -- tests/e2e/tasksOverview.measure.ts --project=measure --workers=1
 * Readings go to `TOV_OUT` (default the session scratchpad; the repo is public) as `<TOV_TAG>.json`.
 *
 *   A1 tabs    the tabs read Overview, To-do list, Corkboard; the side menu's Tasks lands on /todo/overview; its hover
 *              menu lists the same three; /todo renders the workspace            (mutation: land the menu item on /todo)
 *   A2 header  /todo/overview has the navy panel with its count and both buttons, and nothing drawn inside it
 *                                                                                 (mutation: render the art slot)
 *   A3 piles   the harness is non-empty; every non-empty group of the list is a section with the list's count, at most
 *              three rows, in the list's order; an empty group has none          (mutation: sort a pile differently)
 *   A4 links   a pile row lands on /todo with that task on the desk; Open lands on that pile's first task
 *                                                                                 (mutation: ignore the task in the link)
 *
 * ⚠️ THE BRIEF'S FIXTURE (3/7/1/3/30) IS NOT SEEDED: the harness account is the fixture, and A3 compares the Overview with
 * the To-do list's own groups on the same data (both counts and order), after proving the harness has tasks in them.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

/* not serial: each lock stands alone, so one red does not hide the others */
test.setTimeout(900_000);
test.use({ actionTimeout: 15_000 });

const DIR = process.env.TOV_OUT ?? "/private/tmp/claude-501/s/372691126557/scratchpad/tov";
const TAG = process.env.TOV_TAG ?? "locks";
mkdirSync(DIR, { recursive: true });
const out: Record<string, unknown> = {};
const save = () => writeFileSync(`${DIR}/${TAG}.json`, JSON.stringify(out, null, 2));

const SIZES = [{ width: 1512, height: 982 }, { width: 3425, height: 1283 }];
const OV = '[data-tov="page"]:visible';
const TODO = '[data-tws="page"]:visible:not([data-tov="page"])';

/** the To-do list's groups as its tray draws them: id, count and every row key in order (folded groups opened) */
async function listGroups(page: Page) {
  const unfold = page.locator(`${TODO} [data-twr="unfold"]`);
  if (await unfold.count()) { await unfold.first().click(); await page.waitForTimeout(600); }
  for (const id of ["wait", "nudge", "quiet", "yours", "house"]) {
    const band = page.locator(`${TODO} [data-tjl="${id}"][data-shut] .tws-gb`);
    if (await band.count()) { await band.first().click(); await page.waitForTimeout(250); }
  }
  const more = page.locator(`${TODO} [data-tjl="house"] .tws-more`);
  if (await more.count()) { await more.first().click(); await page.waitForTimeout(250); }
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0);
    return [...(root?.querySelectorAll<HTMLElement>("[data-tjl]") ?? [])].map((s) => ({
      id: s.dataset.tjl!, n: Number(s.querySelector(".tws-gb em")?.textContent ?? "NaN"),
      keys: [...s.querySelectorAll<HTMLElement>("[data-tws-row]")].map((r) => r.dataset.twsRow!),
    }));
  });
}

async function overviewPiles(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tov="page"]')].find((e) => e.getBoundingClientRect().width > 0);
    return [...(root?.querySelectorAll<HTMLElement>("[data-tov-pile]") ?? [])].map((p) => ({
      id: p.dataset.tovPile!, n: Number(p.querySelector('[data-tov="count"]')?.textContent ?? "NaN"),
      keys: [...p.querySelectorAll<HTMLElement>("[data-tov-row]")].map((r) => r.dataset.tovRow!),
      titles: [...p.querySelectorAll<HTMLElement>("[data-tov-row] .tws-tx b")].map((b) => b.textContent ?? ""),
    }));
  });
}

/** which task the To-do list has on its desk: the desk bar's title and the tray's current row, if the tray is drawn */
async function onDesk(page: Page) {
  await page.locator(`${TODO} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 }).catch(() => {});
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0);
    return {
      path: location.pathname + location.search,
      title: root?.querySelector('[data-tws="desk-title"]')?.textContent ?? null,
      start: !!root?.querySelector('[data-twa="title"]'),
      current: root?.querySelector<HTMLElement>('[data-tws-row][aria-current="true"]')?.dataset.twsRow ?? null,
    };
  });
}

for (const vp of SIZES) {
  const at = `${vp.width}x${vp.height}`;

  test(`A1 tabs and the menu · ${at}`, async ({ page }) => {
    await openRoute(page, "/dashboard", vp);
    const tasks = page.locator('button.wsr-ni[data-go="tasks"]').first();
    await tasks.hover(); await page.waitForTimeout(500);
    const menu = await page.locator('[data-shell="rail-menu"][data-section="tasks"] .rm-lbl').allTextContents();
    await tasks.click(); await page.waitForTimeout(2500);
    const landed = await page.evaluate(() => location.pathname);
    const tabs = await page.locator("nav.ws-fttabs button[data-tab]").allTextContents();
    await openRoute(page, "/todo", vp);
    const ws = await page.locator(`${TODO} [data-tws="workspace"]`).count();
    out[`A1 ${at}`] = { menu, landed, tabs, ws }; save();
    expect(tabs.map((t) => t.trim())).toEqual(["Overview", "To-do list", "Corkboard"]);
    expect(menu.map((t) => t.trim())).toEqual(["Overview", "To-do list", "Corkboard"]);
    expect(landed).toBe("/todo/overview");
    expect(ws).toBe(1);
  });

  test(`A2 the Overview's header · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo/overview", vp);
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tov="page"]')].find((e) => e.getBoundingClientRect().width > 0);
      const h = root?.querySelector<HTMLElement>('[data-tws="header"]');
      return {
        header: !!h, bg: h ? getComputedStyle(h.querySelector(".qc1531-hd") ?? h).backgroundColor : null,
        count: h?.querySelector('[data-tws54="title"]')?.textContent ?? null,
        buttons: [...(h?.querySelectorAll("button") ?? [])].map((b) => b.textContent?.trim()),
        img: h?.querySelectorAll("img, picture, .qc1531-art").length ?? null,
      };
    });
    out[`A2 ${at}`] = r; save();
    expect(r.header).toBe(true);
    expect(r.count).toMatch(/^\d+ things? to do/);
    expect(r.buttons).toEqual(expect.arrayContaining(["+ Add a task", "Quick fill"]));
    expect(r.img).toBe(0);
  });

  test(`A3 the piles · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo", vp);
    const list = await listGroups(page);
    await openRoute(page, "/todo/overview", vp);
    const piles = await overviewPiles(page);
    out[`A3 ${at}`] = { list, piles }; save();
    /* the fixture first: the harness has tasks in at least three groups, so a page drawing nothing cannot pass */
    expect(list.filter((g) => g.n > 0).length).toBeGreaterThanOrEqual(3);
    const order = ["wait", "nudge", "quiet", "yours", "house"];
    const nonEmpty = order.filter((id) => (list.find((g) => g.id === id)?.n ?? 0) > 0);
    expect(piles.map((p) => p.id)).toEqual(nonEmpty);
    for (const p of piles) {
      const g = list.find((x) => x.id === p.id)!;
      expect(p.n, p.id).toBe(g.n);
      expect(p.keys.length, p.id).toBeLessThanOrEqual(3);
      if (p.id !== "yours") expect(p.keys, p.id).toEqual(g.keys.slice(0, Math.min(3, g.n)));
    }
  });

  test(`A4 the links · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo/overview", vp);
    const piles = await overviewPiles(page);
    const wait = piles.find((p) => p.id === "wait")!;
    expect(wait.keys.length, "the harness has three agents waiting").toBeGreaterThanOrEqual(2);
    /* a row that is not the first, so "the first task" cannot pass for "that task" */
    await page.locator(`${OV} [data-tov-row="${wait.keys[1]}"]`).click();
    const row = await onDesk(page);
    await openRoute(page, "/todo/overview", vp);
    const nudge = piles.find((p) => p.id === "nudge")!;
    await page.locator(`${OV} [data-tov-pile="nudge"] [data-tov="open"]`).click();
    const open = await onDesk(page);
    out[`A4 ${at}`] = { row, want: wait.titles[1], open, wantOpen: nudge.titles[0] }; save();
    expect(row.path).toBe("/todo");
    expect(row.start).toBe(false);
    expect(row.title).toBe(wait.titles[1]);
    if (row.current) expect(row.current).toBe(wait.keys[1]);
    expect(open.path).toBe("/todo");
    expect(open.start).toBe(false);
    expect(open.title).toContain(nudge.titles[0].replace(/^Nudge /, ""));
    if (open.current) expect(open.current).toBe(nudge.keys[0]);
  });
}
