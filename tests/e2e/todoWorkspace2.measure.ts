/**
 * To-do workspace v2 (design-refs/todo-workspace-v2) — measured on the rendered page with the shell, signed in to the
 * harness account (tasks in it), at 1288×660, 1512×860 and 1920×1000.
 *
 * Checks (once each, every size):
 *   K1 the page's scroller cannot scroll
 *   K2 the desk's top is 4px (±1) under the page header's top; the desk's and the list's bottoms are level, 24px (±2)
 *      above the window's or at their maximums (list 778, desk 822 since To-do denser list v1; was 848.5). Below 1459 wide a task open folds the header
 *      away and the list to the rail (built): read and reported, not held to K2.
 *   K3 both foot buttons wholly inside the list card and the window, with the list scrollable behind them (below 1459 wide:
 *      the list opened over the desk)
 *   K4 the header shows the title only: no line, no button
 *   K5 the open row's right edge equals the other rows' (±1); nothing is drawn in the gap between the list and the desk
 *   K6 every row icon's disc is white and its glyph ink; at least one inbound and one "!" mark; whether any row is outbound
 *   K7 the query card preview has no pending bubble, on a send task and on a nudge
 * Locks (the rendered half; the source half is src/components/todo/ws/todoAddDrawer.test.ts):
 *   L1 "+ Add task" → "Add task": one task document with the words, today's date and the notes; the To do count +1; the
 *      open task unchanged; then the picked day under Another day. L3: each Undo removes it and reopens the drawer on the
 *      task form with the words.
 *   L2 "+ Make note" → "Make note": one document with no date and the More box as detail; no to-do count changes; the
 *      confirmation names the Corkboard. L3: Undo removes it and reopens the note form with the words.
 *   L4 "+ Add task", "+ Make note", Your tasks' "+ Add a task" and the Overview's "+ Add a task" open the drawer; the old
 *      form (`[data-tws="add"]`) never shows.
 * Every write is undone in the same run, with no navigation between a write and its Undo.
 *
 * EMULATOR ONLY: npm run e2e:emu -- tests/e2e/todoWorkspace2.measure.ts --project=measure --workers=1
 * Readings go to TW2_OUT (default the system temp folder; the repo is public).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

const DIR = process.env.TW2_OUT ?? join(tmpdir(), "todo-workspace-v2");
const TAG = process.env.TW2_TAG ?? "checks";
mkdirSync(DIR, { recursive: true });
const put = (name: string, v: unknown) => writeFileSync(`${DIR}/${TAG}-${name}.json`, JSON.stringify(v, null, 2));
const SIZES = [{ width: 1288, height: 660 }, { width: 1512, height: 860 }, { width: 1920, height: 1000 }];
const PG = '[data-tws="page"]:visible:not([data-tov="page"])';
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2"; // the harness account (tests/emulator-seed/harness.json)

type Doc = { id: string; text: string; dueDate: string | null; detail: string | null };
async function tasksNamed(text: string): Promise<Doc[]> {
  const out: Doc[] = [];
  let token = "";
  for (let i = 0; i < 20; i++) {
    const j = await (await fetch(`${EMU}/users/${UID}/tasks?pageSize=300${token ? `&pageToken=${token}` : ""}`, { headers: { Authorization: "Bearer owner" } })).json() as
      { documents?: { name: string; fields: Record<string, { stringValue?: string }> }[]; nextPageToken?: string };
    for (const d of j.documents ?? []) {
      if (d.fields.text?.stringValue !== text) continue;
      out.push({ id: d.name.split("/").pop()!, text, dueDate: d.fields.dueDate?.stringValue ?? null, detail: d.fields.detail?.stringValue ?? null });
    }
    if (!j.nextPageToken) break;
    token = j.nextPageToken;
  }
  return out;
}
const eventually = async <T,>(f: () => Promise<T>, ok: (v: T) => boolean, ms = 8000): Promise<T> => {
  const end = Date.now() + ms; let v = await f();
  while (!ok(v) && Date.now() < end) { await new Promise((r) => setTimeout(r, 250)); v = await f(); }
  return v;
};

/** the geometry and the look, read off the visible To-do page */
const readPage = (page: Page, over = false) => page.evaluate((over) => {
  const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && vis(e))!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!;
  const b = (e: Element | null | undefined) => { if (!e) return null; const r = e.getBoundingClientRect(); const q = (n: number) => Math.round(n * 10) / 10; return { top: q(r.top), bottom: q(r.bottom), left: q(r.left), right: q(r.right), h: q(r.height), w: q(r.width) }; };
  const hd = root.querySelector<HTMLElement>('[data-tws="header"]');
  const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]');
  const tray = ws?.querySelector<HTMLElement>(over ? ':scope > [data-tj="list-over"]' : ':scope > [data-tws="tray"]:not([data-tj="list-over"])');
  const desk = ws?.querySelector<HTMLElement>(':scope > [data-tws="desk-col"]');
  const list = tray?.querySelector<HTMLElement>('[data-tws="list"]');
  const foot = tray?.querySelector<HTMLElement>('[data-tw2="foot"]');
  const rows = [...(list?.querySelectorAll<HTMLElement>(".tws-ti[data-tws-row]") ?? [])].filter(vis);
  const open = rows.find((r) => r.getAttribute("aria-current") === "true");
  const others = rows.filter((r) => r !== open);
  /* what is drawn in the gap at the open row's height (the page's own ground, or something of the list or desk) */
  let gapHit: string | null = null;
  if (open && tray && desk) {
    const o = open.getBoundingClientRect(), t = tray.getBoundingClientRect(), d = desk.getBoundingClientRect();
    if (d.left - t.right > 4) {
      const el = document.elementFromPoint((t.right + d.left) / 2, o.top + o.height / 2);
      gapHit = el ? `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}${el.closest('[data-tws="tray"], [data-tws="desk-col"], .twm-slip, .tws-ti') ? " (LIST/DESK)" : ""}` : null;
    }
  }
  const icons = rows.map((r) => {
    const gi = r.querySelector<HTMLElement>(".tw2-gi"), av = gi?.querySelector<HTMLElement>(".tws-av"), svg = av?.querySelector("svg");
    const mk = gi?.querySelector<HTMLElement>(".tw2-mk");
    return { row: r.getAttribute("data-tws-row"), kind: r.getAttribute("data-kind"), bg: av ? getComputedStyle(av).backgroundColor : null, ring: av ? getComputedStyle(av).boxShadow : null,
      w: av ? Math.round(av.getBoundingClientRect().width) : null, ink: svg ? getComputedStyle(svg).color : av ? getComputedStyle(av).color : null,
      mark: mk?.getAttribute("data-tw2-mark") ?? null, alt: mk?.getAttribute("aria-label") ?? null, markW: mk ? Math.round(mk.getBoundingClientRect().width) : null };
  });
  const btns = [...(foot?.querySelectorAll<HTMLButtonElement>("button") ?? [])].map((x) => ({ text: x.textContent, ...b(x)!, bg: getComputedStyle(x).backgroundColor, radius: getComputedStyle(x).borderTopLeftRadius }));
  return {
    win: { w: innerWidth, h: innerHeight }, sc: { sh: sc.scrollHeight, ch: sc.clientHeight },
    fold: root.hasAttribute("data-tj-fold"), rail: !!ws?.hasAttribute("data-rail"), slim: !!ws?.hasAttribute("data-slim"),
    header: b(hd), headerVisible: hd ? getComputedStyle(hd).visibility : null, headerLine: !!hd?.querySelector('[data-mph="line"]'),
    headerButtons: hd ? hd.querySelectorAll("button").length : null, title: hd?.querySelector("h1")?.textContent ?? null, titleBox: b(hd?.querySelector("h1")),
    headerBorder: hd ? getComputedStyle(hd).borderBottomWidth : null,
    ws: b(ws), tray: b(tray), desk: b(desk), list: b(list), listScroll: list ? { sh: list.scrollHeight, ch: list.clientHeight } : null,
    foot: b(foot), footShadow: foot ? getComputedStyle(foot).boxShadow : null, btns,
    open: open ? { ...b(open)!, bg: getComputedStyle(open).backgroundColor } : null, otherRight: others.length ? Math.max(...others.map((r) => Math.round(r.getBoundingClientRect().right * 10) / 10)) : null,
    otherRightMin: others.length ? Math.min(...others.map((r) => Math.round(r.getBoundingClientRect().right * 10) / 10)) : null,
    slip: !!root.querySelector(".twm-slip"), gapHit, icons,
    bubble: !!root.querySelector('[data-tws="side"] [data-qc153="typing"], [data-tws="preview"] [data-qc153="typing"]'),
    card: !!root.querySelector('[data-tws="preview"]'), deskTitle: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null,
  };
}, over);

for (const vp of SIZES) {
  const at = `${vp.width}x${vp.height}`;
  test(`checks · ${at}`, async ({ page }) => {
    page.setDefaultTimeout(15_000);
    const got: Record<string, unknown> = {};
    for (const pile of ["wait", "nudge"] as const) {
      await openRoute(page, `/todo?pile=${pile}`, vp);
      await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
      await page.waitForTimeout(1500);
      const m = await readPage(page);
      got[pile] = m;
      /* below the breakpoint the rows are in the list opened over the desk: K6 reads them there */
      if (m.rail) {
        await page.locator(`${PG} [data-twr="unfold"]`).first().click(); await page.waitForTimeout(800);
        got[pile] = { ...m, icons: (await readPage(page, true)).icons };
        await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      }
      await page.screenshot({ path: `${DIR}/${TAG}-${at}-${pile}.png` });
      /* K7 — no pending bubble on the send task's card or the nudge's */
      expect.soft(m.card, `${pile}: the card is drawn`).toBe(true);
      expect.soft(m.bubble, `K7 ${pile}: no pending bubble`).toBe(false);
      if (pile === "nudge") continue;
      /* K1 */ expect.soft(Math.abs(m.sc.sh - m.sc.ch), "K1 the page cannot scroll").toBeLessThanOrEqual(1);
      /* K4 */ expect.soft(m.title).toBe("To-do list");
      expect.soft(m.headerLine, "K4 no line").toBe(false);
      expect.soft(m.headerButtons, "K4 no button").toBe(0);
      expect.soft(m.headerBorder, "K4 no bottom rule").toBe("0px");
      if (!m.rail && !m.fold) {
        /* K2 */
        expect.soft(Math.abs(m.desk!.top - m.header!.top - 4), `K2 desk ${m.desk!.top} vs header ${m.header!.top}`).toBeLessThanOrEqual(1);
        expect.soft(Math.abs(m.desk!.bottom - m.tray!.bottom), "K2 bottoms level").toBeLessThanOrEqual(1);
        const gap = m.win.h - m.tray!.bottom;
        if (Math.abs(m.tray!.h - 778) > 1) expect.soft(Math.abs(gap - 24), `K2 ${gap}px above the window`).toBeLessThanOrEqual(2);
        else expect.soft(m.desk!.h).toBeCloseTo(822, 0);
        expect.soft(m.header!.w, "the header is as wide as the list").toBeCloseTo(m.tray!.w, 0);
        /* K5 */
        expect.soft(m.open, "a row is open").not.toBeNull();
        if (m.open) {
          expect.soft(Math.abs(m.open.right - m.otherRight!), "K5 the open row is as wide as the others").toBeLessThanOrEqual(1);
          expect.soft(Math.abs(m.otherRight! - m.otherRightMin!), "the other rows agree").toBeLessThanOrEqual(1);
          expect.soft(m.open.bg).toBe("rgb(237, 240, 245)");
        }
        expect.soft(m.slip, "K5 no slip").toBe(false);
        expect.soft(m.gapHit ?? "", "K5 nothing in the gap").not.toContain("(LIST/DESK)");
      }
      /* K3 — below the breakpoint the list is the rail: open it over the desk */
      let f = m;
      if (m.rail) {
        await page.locator(`${PG} [data-twr="unfold"]`).first().click();
        await page.waitForTimeout(800);
        f = await readPage(page, true);
        got[`${pile}-over`] = f;
        await page.screenshot({ path: `${DIR}/${TAG}-${at}-list-over.png` });
        await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      }
      expect.soft(f.btns.map((x) => x.text), "K3 the two buttons, in order").toEqual(["+ Add task", "+ Make note"]);
      for (const x of f.btns) {
        expect.soft(x.h, `K3 ${x.text} 42 tall`).toBeCloseTo(42, 0);
        expect.soft(x.top >= f.tray!.top && x.bottom <= f.tray!.bottom + 0.5 && x.left >= f.tray!.left && x.right <= f.tray!.right + 0.5, `K3 ${x.text} inside the list card`).toBe(true);
        expect.soft(x.top >= 0 && x.bottom <= f.win.h && x.right <= f.win.w, `K3 ${x.text} inside the window`).toBe(true);
      }
      expect.soft(f.listScroll!.sh, "K3 a pile scrolls behind the foot").toBeGreaterThan(f.listScroll!.ch);
      /* K6 */
      const icons = f.icons as { bg: string | null; ink: string | null; mark: string | null; w: number | null }[];
      expect.soft(icons.length, "rows to read").toBeGreaterThan(0);
      for (const ic of icons) { expect.soft(ic.bg, "K6 white disc").toBe("rgb(255, 255, 255)"); expect.soft(ic.ink, "K6 ink glyph").toBe("rgb(28, 19, 15)"); }
    }
    /* K6's marks are read across both piles (the wait pile has the inbound, the nudge pile the "!") */
    const all = [...((got.wait as { icons: { mark: string | null }[] }).icons), ...((got.nudge as { icons: { mark: string | null }[] }).icons)];
    got.marks = { in: all.filter((x) => x.mark === "in").length, late: all.filter((x) => x.mark === "late").length, out: all.filter((x) => x.mark === "out").length };
    put(at, got);
    expect.soft((got.marks as { in: number }).in, "K6 an inbound mark").toBeGreaterThan(0);
    expect.soft((got.marks as { late: number }).late, "K6 a past-its-date mark").toBeGreaterThan(0);
  });
}

/* ── the locks, at 1512×860 (the list a column, the header in view) ── */
const VP = { width: 1512, height: 860 };
const drawer = (page: Page) => page.locator('[data-hdr="tw2-add"]');
const count = async (page: Page) => Number((await page.locator(`${PG} [data-tws="todo-count"]`).first().textContent()) ?? "NaN");
const said = (page: Page) => page.locator('[data-tw2="said"]');

test("L1 + L3 · Add task, today and a picked day, each undone", async ({ page }) => {
  page.setDefaultTimeout(15_000);
  const out: Record<string, unknown> = {};
  await openRoute(page, "/todo?pile=wait", VP);
  await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1200);
  const desk0 = await page.locator(`${PG} [data-tws="desk-title"]`).first().textContent();
  const n0 = await count(page);
  const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  const WORDS = `TW2 L1 task ${Date.now()}`;
  expect(await tasksNamed(WORDS), "population: none before").toEqual([]);

  await page.locator(`${PG} [data-tw2="add-task"]`).first().click();
  await expect(drawer(page)).toBeVisible();
  await expect(page.locator('[data-tw2d="title"]')).toHaveText("Add a task");
  out.focus = await page.evaluate(() => document.activeElement?.getAttribute("data-tw2d"));
  expect.soft(out.focus, "focus is in the text field").toBe("text");
  await expect(page.locator('[data-tw2d="go"]')).toBeDisabled();
  await expect(page.locator('[data-tw2d="today"]')).toHaveAttribute("aria-checked", "true");
  await page.locator('[data-tw2d="text"]').fill(WORDS);
  await page.locator('[data-tw2d="more"]').fill("the notes");
  await page.screenshot({ path: `${DIR}/${TAG}-drawer-task.png` });
  await page.locator('[data-tw2d="go"]').click();
  await expect(drawer(page)).toBeHidden();
  const docs = await eventually(() => tasksNamed(WORDS), (d) => d.length > 0);
  out.l1 = docs;
  expect(docs, "L1 one task document").toHaveLength(1);
  expect.soft(docs[0].dueDate, "L1 today").toBe(today);
  expect.soft(docs[0].detail, "L1 the notes").toBe("the notes");
  await expect.poll(() => count(page), { timeout: 8000 }).toBe(n0 + 1);
  await expect(said(page)).toContainText(`${WORDS} is in Your tasks, for today.`);
  await expect(page.locator(`${PG} [data-tws-group="yours"]`).first()).toBeVisible();
  expect.soft(await page.locator(`${PG} [data-tws="desk-title"]`).first().textContent(), "L1 the open task is unchanged").toBe(desk0);
  out.said = await said(page).boundingBox();
  await page.screenshot({ path: `${DIR}/${TAG}-confirmed-task.png` });
  /* L3 — Undo */
  await said(page).locator('[data-tw2="undo"]').click();
  await expect(drawer(page)).toBeVisible();
  await expect(page.locator('[data-tw2d="title"]')).toHaveText("Add a task");
  await expect(page.locator('[data-tw2d="text"]')).toHaveValue(WORDS);
  expect(await eventually(() => tasksNamed(WORDS), (d) => d.length === 0), "L3 the task is gone").toEqual([]);
  await expect.poll(() => count(page), { timeout: 8000 }).toBe(n0);

  /* the picked day: Another day, then the strip's third day */
  await page.locator('[data-tw2d="another"]').click();
  await expect(page.locator('[data-tw2d="picker"]')).toBeVisible();
  const chips = page.locator('[data-tw2d="picker"] .tws-dchip2');
  await chips.nth(2).click();
  const picked = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  await page.screenshot({ path: `${DIR}/${TAG}-drawer-another-day.png` });
  await page.locator('[data-tw2d="text"]').press("Enter");
  await expect(drawer(page)).toBeHidden();
  const docs2 = await eventually(() => tasksNamed(WORDS), (d) => d.length > 0);
  out.l1day = docs2;
  expect(docs2).toHaveLength(1);
  expect.soft(docs2[0].dueDate, "L1 the picked day").toBe(picked);
  out.saidDay = await said(page).textContent();
  await said(page).locator('[data-tw2="undo"]').click();
  await expect(drawer(page)).toBeVisible();
  expect(await eventually(() => tasksNamed(WORDS), (d) => d.length === 0), "L3 the dated task is gone").toEqual([]);
  /* closing without adding keeps the words; Esc closes and focus returns */
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await page.locator(`${PG} [data-tw2="add-task"]`).first().click();
  await expect(page.locator('[data-tw2d="text"]')).toHaveValue(WORDS);
  await page.locator('[data-tw2d="text"]').fill("");
  await page.locator('[data-tw2d="close"]').click();
  await expect(drawer(page)).toBeHidden();
  out.focusBack = await page.evaluate(() => document.activeElement?.getAttribute("data-tw2"));
  expect.soft(out.focusBack, "focus back on the button that opened it").toBe("add-task");
  put("L1", out);
});

test("L2 + L3 · Make note, undone", async ({ page }) => {
  page.setDefaultTimeout(15_000);
  const out: Record<string, unknown> = {};
  await openRoute(page, "/todo?pile=wait", VP);
  await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1200);
  const n0 = await count(page);
  const WORDS = `TW2 L2 note ${Date.now()}`;
  expect(await tasksNamed(WORDS), "population: none before").toEqual([]);
  await page.locator(`${PG} [data-tw2="make-note"]`).first().click();
  await expect(drawer(page)).toBeVisible();
  await expect(page.locator('[data-tw2d="title"]')).toHaveText("Make a note");
  await expect(page.locator('[data-tw2d="note-line"]')).toHaveText("A note has no date and is never overdue. It is pinned to your Corkboard, not added to your to-do list.");
  await page.locator('[data-tw2d="text"]').fill(WORDS);
  await page.locator('[data-tw2d="more"]').fill("more words");
  /* the swap keeps both boxes */
  await page.locator('[data-tw2d="swap"]').click();
  await expect(page.locator('[data-tw2d="title"]')).toHaveText("Add a task");
  await expect(page.locator('[data-tw2d="text"]')).toHaveValue(WORDS);
  await expect(page.locator('[data-tw2d="more"]')).toHaveValue("more words");
  await page.locator('[data-tw2d="swap"]').click();
  await page.screenshot({ path: `${DIR}/${TAG}-drawer-note.png` });
  await page.locator('[data-tw2d="go"]').click();
  await expect(drawer(page)).toBeHidden();
  const docs = await eventually(() => tasksNamed(WORDS), (d) => d.length > 0);
  out.l2 = docs;
  expect(docs, "L2 one note").toHaveLength(1);
  expect.soft(docs[0].dueDate, "L2 no date").toBeNull();
  expect.soft(docs[0].detail, "L2 the More box").toBe("more words");
  await expect(said(page)).toContainText(`${WORDS} is pinned to your Corkboard.`);
  out.pinned = await page.evaluate(() => !!document.querySelector('[data-sib="noteboard"][data-tws-pinned]'));
  await page.waitForTimeout(600);
  expect.soft(await count(page), "L2 no to-do count changes").toBe(n0);
  await page.screenshot({ path: `${DIR}/${TAG}-confirmed-note.png` });
  await said(page).locator('[data-tw2="undo"]').click();
  await expect(drawer(page)).toBeVisible();
  await expect(page.locator('[data-tw2d="title"]')).toHaveText("Make a note");
  await expect(page.locator('[data-tw2d="text"]')).toHaveValue(WORDS);
  expect(await eventually(() => tasksNamed(WORDS), (d) => d.length === 0), "L3 the note is gone").toEqual([]);
  await page.locator('[data-tw2d="text"]').fill("");
  await page.keyboard.press("Escape");
  put("L2", out);
});

test("L4 · every add opens the drawer, never the old form", async ({ page }) => {
  page.setDefaultTimeout(15_000);
  const out: Record<string, unknown> = {};
  await openRoute(page, "/todo?pile=wait", VP);
  await page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1200);
  const entries: [string, string, string][] = [
    ["foot: + Add task", `${PG} [data-tw2="add-task"]`, "Add a task"],
    ["foot: + Make note", `${PG} [data-tw2="make-note"]`, "Make a note"],
    ["Your tasks: + Add a task", `${PG} [data-tws-group="yours"] ~ .tws-addt, ${PG} [data-tjl="yours"] .tws-addt`, "Add a task"],
  ];
  for (const [name, sel, title] of entries) {
    const n = await page.locator(sel).count();
    out[name] = n;
    expect(n, `${name}: present`).toBeGreaterThan(0);
    await page.locator(sel).first().click();
    await expect(drawer(page), name).toBeVisible();
    await expect(page.locator('[data-tw2d="title"]'), name).toHaveText(title);
    expect.soft(await page.locator('[data-tws="add"]').count(), `${name}: no old form`).toBe(0);
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toBeHidden();
  }
  /* the Overview's "+ Add a task" */
  await openRoute(page, "/todo/overview", VP);
  const ov = page.locator('[data-tov="page"] [data-tws54="add"]').first();
  await ov.waitFor({ state: "visible", timeout: 30_000 });
  await ov.click();
  await expect(drawer(page), "Overview: the drawer on the To-do list").toBeVisible({ timeout: 15_000 });
  await expect(page.locator('[data-tw2d="title"]')).toHaveText("Add a task");
  out.overviewUrl = page.url();
  expect.soft(await page.locator('[data-tws="add"]').count(), "Overview: no old form").toBe(0);
  await page.screenshot({ path: `${DIR}/${TAG}-from-overview.png` });
  await page.keyboard.press("Escape");
  put("L4", out);
});
