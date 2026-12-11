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
 *   B1 arrival /todo shows the open list and a task on the desk; nothing reads "Where to start"; /todo has no navy panel;
 *              its plain header sits at Submission packages' placement; below the breakpoint (1280×800) the folded rail
 *              has no Start item                                                  (mutation: leave the Start item)
 *   B2 height  the workspace is ≤744 at both sizes; at 3425×1283 its bottom edge is above the window's; at 1280×800 it is
 *              no taller than the built rule without the cap (the base's rule, read in the same run)
 *                                                                                 (mutation: remove the cap)
 *   C1 bar     each segment's width is its pile's share of the bar (less its gaps) within 2px; pressing Nudges shows only
 *              that group and "Showing Nudges only"; Show all brings back every group  (mutation: filter the wrong pile)
 *   C2 place   the first task reads "1 of {n}", n the To do tab's count; after Next, "2 of {n}"  (mutation: count from zero)
 *   D1 fits   at 3425x1283 "Thought of something else?" is whole inside the window, 48px+ below the workspace and 32px+
 *              above the window's foot; at 1512x982 and 1280x800 it is not drawn  (mutation: always draw it)
 *   D2 task   Enter writes ONE task, dated today (read back from the emulator); Your tasks rises by one; Undo deletes it
 *              and puts the words back  (mutation: create with no date)
 *   D3 note   "Just a note" writes a task with no date and no colour; no count moves; the line names the Corkboard; Undo
 *              takes it back  (mutation: add it to Your tasks)
 *   D4 empty  an empty press writes nothing and says "Type the task first, then add it."  (mutation: create an empty task)
 *   D2–D4 write to the local emulator only (127.0.0.1:8085, the harness account) and undo in the same run, on the page.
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

/** the To-do list's page, its header and its workspace, against the page scroller's content box at scroll 0 */
async function todoFrame(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
    const sc = root.closest<HTMLElement>(".wpg-scroll")!;
    const scBox = sc.getBoundingClientRect(), cs = getComputedStyle(sc);
    const top0 = scBox.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop) - sc.scrollTop;
    const r = (el: Element | null) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round((b.top - top0) * 10) / 10, h: Math.round(b.height * 10) / 10, bottom: Math.round(b.bottom * 10) / 10 }; };
    const h1 = root.querySelector('[data-tws="header"] h1'), line = root.querySelector('[data-tws="header"] [data-mph="line"]');
    const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]');
    return {
      text: root.innerText,
      navy: root.querySelectorAll('[data-tws56="header"], .qc151, [data-tws56="ring"]').length,
      h1: r(h1), h1Font: h1 ? getComputedStyle(h1).fontSize : null, line: r(line), lineFont: line ? getComputedStyle(line).fontSize : null,
      lineText: line?.textContent ?? null,
      buttons: [...root.querySelectorAll<HTMLElement>('[data-tws="header"] button')].map((b) => ({ label: b.textContent, ...r(b)! })),
      ws: ws ? { ...r(ws)!, rectBottom: Math.round(ws.getBoundingClientRect().bottom) } : null, innerH: window.innerHeight,
      rail: !!root.querySelector('[data-twr="rail"]'), start: root.querySelectorAll('[data-twr="start"]').length,
      tray: !!root.querySelector('[data-tws="tray"]:not([data-twr="rail"])'), rows: root.querySelectorAll("[data-tws-row]").length,
      desk: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null,
    };
  });
}

for (const vp of [...SIZES, { width: 1280, height: 800 }]) {
  const at = `${vp.width}x${vp.height}`;
  test(`B1 arrival · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo", vp);
    await page.locator(`${TODO} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 }).catch(() => {});
    const f = await todoFrame(page);
    let railStart: number | null = null;
    if (vp.width < 1459) {
      /* below the breakpoint, a task open folds the list to the rail (built): the rail carries no Start item */
      railStart = f.rail ? f.start : -1;
    }
    out[`B1 ${at}`] = { ...f, text: undefined, railStart }; save();
    expect(f.text).not.toContain("Where to start");
    expect(f.navy, "no navy panel on /todo").toBe(0);
    expect(f.desk, "a task on the desk").toBeTruthy();
    expect(f.lineText).toMatch(/^\d+ things? to /);
    if (vp.width >= 1459) {
      expect(f.tray, "the list is open").toBe(true);
      expect(f.rows).toBeGreaterThan(0);
      expect(f.start).toBe(0);
      /* the plain header at Submission packages' placement (1px) */
      expect(Math.abs(f.h1!.top - 58), `h1 top ${f.h1!.top}`).toBeLessThanOrEqual(1);
      expect(f.h1Font).toBe("30px");
      expect(Math.abs(f.line!.top - 98.5), `line top ${f.line!.top}`).toBeLessThanOrEqual(1);
      expect(f.lineFont).toBe("15px");
      for (const b of f.buttons) {
        expect(b.h, b.label ?? "").toBe(38);
        expect(Math.abs(b.top + b.h / 2 - 88.8), `${b.label} centre`).toBeLessThanOrEqual(1);
      }
      expect(f.buttons.map((b) => b.label)).toEqual(["Quick fill", "+ Add a task"]);
    } else {
      expect(railStart, "the folded rail is drawn, with no Start item").toBe(0);
    }
  });

  test(`B2 height · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo", vp);
    await page.locator(`${TODO} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 }).catch(() => {});
    const f = await todoFrame(page);
    /* the built rule without the cap, read in the same run: the base's height */
    await page.addStyleTag({ content: ".tws .tws-ws { max-height: none !important; }" });
    await page.waitForTimeout(300);
    const uncapped = (await todoFrame(page)).ws!.h;
    out[`B2 ${at}`] = { ws: f.ws, uncapped, innerH: f.innerH }; save();
    expect(f.ws!.h).toBeLessThanOrEqual(744);
    expect(f.ws!.h).toBeLessThanOrEqual(uncapped + 0.5);
    if (vp.width === 3425) {
      expect(uncapped, "the cap is what holds it: the built rule alone is taller").toBeGreaterThan(744);
      expect(f.ws!.rectBottom).toBeLessThan(f.innerH);
    }
  });
}

for (const vp of SIZES) {
  const at = `${vp.width}x${vp.height}`;
  test(`C1 the breakdown bar · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo", vp);
    await page.locator(`${TODO} [data-tws="pbar"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    const bar = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
      const b = root.querySelector<HTMLElement>('[data-tws="pbar"]')!;
      const segs = [...b.querySelectorAll<HTMLElement>("[data-pile]")].map((x) => ({ id: x.dataset.pile!, w: x.getBoundingClientRect().width, h: x.getBoundingClientRect().height, label: x.getAttribute("aria-label"), n: Number(/, (\d+)$/.exec(x.getAttribute("aria-label") ?? "")?.[1]) }));
      return { w: b.getBoundingClientRect().width, gap: parseFloat(getComputedStyle(b).columnGap) || 0, segs,
        groups: [...root.querySelectorAll<HTMLElement>("[data-tjl]")].map((x) => x.dataset.tjl) };
    });
    const total = bar.segs.reduce((a, x) => a + x.n, 0), room = bar.w - bar.gap * (bar.segs.length - 1);
    const off = bar.segs.map((x) => ({ id: x.id, want: Math.round((room * x.n / total) * 10) / 10, got: Math.round(x.w * 10) / 10 }));
    await page.locator(`${TODO} [data-tws="pbar"] [data-pile="nudge"]`).click();
    await page.waitForTimeout(400);
    const filtered = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
      return { groups: [...root.querySelectorAll<HTMLElement>("[data-tjl]")].map((x) => x.dataset.tjl), showing: root.querySelector('[data-tws="showing"]')?.textContent ?? null,
        on: [...root.querySelectorAll<HTMLElement>('[data-tws="pbar"] [data-on]')].map((x) => x.dataset.pile), dim: getComputedStyle(root.querySelector('[data-tws="pbar"] [data-pile="wait"]')!).opacity };
    });
    await page.locator(`${TODO} [data-tws="show-all"]`).click();
    await page.waitForTimeout(400);
    const back = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
      return { groups: [...root.querySelectorAll<HTMLElement>("[data-tjl]")].map((x) => x.dataset.tjl), showing: !!root.querySelector('[data-tws="showing"]') };
    });
    out[`C1 ${at}`] = { bar, off, filtered, back }; save();
    expect(bar.segs.length, "a segment per pile with anything in it").toBe(5);
    for (const x of bar.segs) expect(x.h).toBe(12);
    for (const o of off) expect(Math.abs(o.got - o.want), `${o.id}: ${o.got} vs ${o.want}`).toBeLessThanOrEqual(2);
    expect(bar.segs.map((x) => x.label)).toEqual(expect.arrayContaining([expect.stringMatching(/^Show only Nudges, \d+$/)]));
    expect(filtered.groups).toEqual(["nudge"]);
    expect(filtered.showing).toBe("Showing Nudges only · Show all");
    expect(filtered.on).toEqual(["nudge"]);
    expect(Number(filtered.dim)).toBeLessThan(1);
    expect(back.groups.length).toBe(5);
    expect(back.showing).toBe(false);
  });

  test(`C2 the place in the queue · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo", vp);
    const pos = page.locator(`${TODO} [data-tws="pos"]`).first();
    await pos.waitFor({ state: "visible", timeout: 30_000 });
    const n = await page.locator(`${TODO} [data-tws="todo-count"]`).first().textContent();
    const first = (await pos.textContent())?.replace(/\s+/g, " ").trim();
    await page.locator(`${TODO} button[aria-label="Next task (J)"]`).first().click();
    await page.waitForTimeout(500);
    const second = (await page.locator(`${TODO} [data-tws="pos"]`).first().textContent())?.replace(/\s+/g, " ").trim();
    const done = await page.locator(`${TODO} [data-tws="done-count"]`).first().textContent().catch(() => null);
    const line = await page.locator(`${TODO} [data-tws="header"] [data-mph="line"]`).first().textContent();
    out[`C2 ${at}`] = { n, first, second, done, line }; save();
    expect(first).toBe(`1 of ${n}`);
    expect(second).toBe(`2 of ${n}`);
  });
}

/* ── Part D ── */
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2"; // the harness account (tests/emulator-seed/harness.json)
type TaskDoc = { id: string; fields: Record<string, { stringValue?: string; booleanValue?: boolean }> };
async function tasksNow(): Promise<TaskDoc[]> {
  const all: TaskDoc[] = [];
  let token = "";
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${EMU}/users/${UID}/tasks?pageSize=300${token ? `&pageToken=${token}` : ""}`, { headers: { Authorization: "Bearer owner" }, signal: AbortSignal.timeout(15_000) });
    const j = await r.json() as { documents?: { name: string; fields: TaskDoc["fields"] }[]; nextPageToken?: string };
    for (const d of j.documents ?? []) all.push({ id: d.name.split("/").pop()!, fields: d.fields ?? {} });
    if (!j.nextPageToken) break;
    token = j.nextPageToken;
  }
  return all;
}
const named = (docs: TaskDoc[], text: string) => docs.filter((d) => d.fields.text?.stringValue === text);
const localYmd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const THOUGHT = '[data-tws="thought"]';
async function counts(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
    return { todo: root.querySelector('[data-tws="todo-count"]')?.textContent ?? null,
      yours: root.querySelector('[data-tws-group="yours"] .tws-gb em')?.textContent ?? null };
  });
}
async function openThought(page: Page) {
  await openRoute(page, "/todo", { width: 3425, height: 1283 });
  await page.locator(THOUGHT).waitFor({ state: "visible", timeout: 30_000 });
  await page.locator(`${TODO} [data-tws="todo-count"]`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(600);
}

for (const vp of [{ width: 3425, height: 1283 }, { width: 1512, height: 982 }, { width: 1280, height: 800 }]) {
  const at = `${vp.width}x${vp.height}`;
  test(`D1 the add card fits whole or is not drawn · ${at}`, async ({ page }) => {
    await openRoute(page, "/todo", vp);
    await page.locator(`${TODO} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && e.getBoundingClientRect().width > 0)!;
      const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]')!.getBoundingClientRect();
      const card = document.querySelector<HTMLElement>('[data-tws="thought"]');
      const c = card?.getBoundingClientRect();
      return { win: innerHeight, winW: innerWidth, wsBottom: ws.bottom, wsLeft: ws.left, wsW: ws.width, card: c ? { top: c.top, bottom: c.bottom, left: c.left, w: c.width, h: c.height } : null,
        heading: card?.querySelector("h3")?.textContent ?? null, headFace: card ? getComputedStyle(card.querySelector("h3")!).fontFamily : null, sub: card?.querySelector("p")?.textContent ?? null,
        ph: card?.querySelector("input")?.getAttribute("placeholder") ?? null, go: card?.querySelector('[data-tws="thought-go"]')?.textContent ?? null };
    });
    out[`D1 ${at}`] = r; save();
    if (vp.width === 3425) {
      expect(r.card, "drawn at 3425x1283").not.toBeNull();
      expect(r.card!.top - r.wsBottom).toBeGreaterThanOrEqual(48);
      expect(r.win - r.card!.bottom).toBeGreaterThanOrEqual(32);
      expect(r.card!.top).toBeGreaterThanOrEqual(0);
      expect(Math.abs(r.card!.left - r.wsLeft)).toBeLessThanOrEqual(1);
      expect(r.heading).toBe("Thought of something else?");
      expect(r.headFace, "the typewriter face").toMatch(/Special Elite/);
      expect(r.sub).toBe("Add it to your list now.");
      expect(r.ph).toBe("What do you need to do?");
      expect(r.go).toBe("Add to my list");
    } else {
      expect(r.card, `not drawn at ${at}`).toBeNull();
    }
  });
}

test("D2 a task: one write, dated today, Your tasks +1, Undo", async ({ page }) => {
  await openThought(page);
  const words = `TOV D2 task ${Date.now()}`;
  const before = await counts(page);
  const docsBefore = named(await tasksNow(), words).length;
  const field = page.locator(`${THOUGHT} [data-tws="thought-input"]`);
  await field.fill(words);
  const shown = { kinds: await page.locator(`${THOUGHT} [data-kind]`).allTextContents(), date: await page.locator(`${THOUGHT} [data-tws="thought-date"]`).textContent(),
    goBg: await page.locator(`${THOUGHT} [data-tws="thought-go"]`).evaluate((b) => getComputedStyle(b).backgroundColor) };
  await field.press("Enter");
  await expect(page.locator(`${THOUGHT} [data-tws="thought-undo"]`)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  const docs = named(await tasksNow(), words);
  const after = await counts(page);
  const line = await page.locator(`${THOUGHT} [data-tws="thought-said"]`).textContent();
  const focused = await field.evaluate((e) => document.activeElement === e);
  const left = await field.inputValue();
  await page.locator(`${THOUGHT} [data-tws="thought-undo"]`).click();
  await expect(page.locator(`${THOUGHT} [data-tws="thought-said"]`)).toHaveText("Taken back off your list.", { timeout: 15_000 });
  await page.waitForTimeout(1200);
  const docsBack = named(await tasksNow(), words).length;
  const restored = await field.inputValue();
  const back = await counts(page);
  await field.press("Escape");
  out["D2"] = { words, before, after, back, shown, docs: docs.map((d) => ({ id: d.id, due: d.fields.dueDate?.stringValue ?? null, colour: d.fields.colour ?? null })), docsBefore, docsBack, line, focused, left, restored };
  save();
  expect(shown.kinds).toEqual(["A task", "Just a note"]);
  expect(shown.date?.trim()).toBe("Today");
  expect(docsBefore).toBe(0);
  expect(docs.length, "one write").toBe(1);
  expect(docs[0].fields.dueDate?.stringValue, "dated today").toBe(localYmd());
  expect(docs[0].fields.colour, "no colour").toBeUndefined();
  expect(Number(after.yours)).toBe(Number(before.yours) + 1);
  expect(line).toBe(`${words} is in Your tasks, for today.Undo`);
  expect(focused).toBe(true);
  expect(left).toBe("");
  expect(docsBack, "Undo deleted it").toBe(0);
  expect(restored).toBe(words);
  expect(back.yours).toBe(before.yours);
});

test("D3 a note: no date, no colour, no count moves, the Corkboard", async ({ page }) => {
  await openThought(page);
  const words = `TOV D3 note ${Date.now()}`;
  const before = await counts(page);
  const field = page.locator(`${THOUGHT} [data-tws="thought-input"]`);
  await field.fill(words);
  await page.locator(`${THOUGHT} [data-kind="note"]`).click();
  const noteFace = { date: await page.locator(`${THOUGHT} [data-tws="thought-date"]`).count(), go: await page.locator(`${THOUGHT} [data-tws="thought-go"]`).textContent() };
  await field.press("Enter");
  await expect(page.locator(`${THOUGHT} [data-tws="thought-undo"]`)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  const docs = named(await tasksNow(), words);
  const after = await counts(page);
  const line = await page.locator(`${THOUGHT} [data-tws="thought-said"]`).textContent();
  const reset = { kind: await page.locator(`${THOUGHT} [data-kind="task"]`).count() };
  await page.locator(`${THOUGHT} [data-tws="thought-undo"]`).click();
  await expect(page.locator(`${THOUGHT} [data-tws="thought-said"]`)).toHaveText("Taken back off your Corkboard.", { timeout: 15_000 });
  await page.waitForTimeout(1200);
  const docsBack = named(await tasksNow(), words).length;
  const restoredKind = await page.locator(`${THOUGHT} [data-kind="note"]`).getAttribute("aria-pressed");
  await field.press("Escape");
  out["D3"] = { words, before, after, noteFace, docs: docs.map((d) => ({ id: d.id, fields: Object.keys(d.fields) })), line, reset, docsBack, restoredKind };
  save();
  expect(noteFace.date, "no date button for a note").toBe(0);
  expect(noteFace.go).toBe("Keep as a note");
  expect(docs.length).toBe(1);
  expect(docs[0].fields.dueDate, "a note has no date").toBeUndefined();
  expect(docs[0].fields.colour, "a note has no colour").toBeUndefined();
  expect(after).toEqual(before);
  expect(line).toBe(`${words} is pinned to your Corkboard.Undo`);
  expect(docsBack).toBe(0);
  expect(restoredKind).toBe("true");
});

test("D4 an empty press writes nothing", async ({ page }) => {
  await openThought(page);
  const n0 = (await tasksNow()).length;
  const before = await counts(page);
  await page.locator(`${THOUGHT} [data-tws="thought-go"]`).click();
  await page.waitForTimeout(1200);
  const line = await page.locator(`${THOUGHT} [data-tws="thought-said"]`).textContent().catch(() => null);
  const edge = await page.locator(`${THOUGHT} [data-tws="thought-input"]`).evaluate((e) => getComputedStyle(e).boxShadow);
  const n1 = (await tasksNow()).length;
  const after = await counts(page);
  out["D4"] = { n0, n1, before, after, line, edge }; save();
  expect(n1, "nothing written").toBe(n0);
  expect(after).toEqual(before);
  expect(line).toBe("Type the task first, then add it.");
  expect(edge).toContain("164, 80, 47");
});
