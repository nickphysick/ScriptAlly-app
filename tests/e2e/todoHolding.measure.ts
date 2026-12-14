/**
 * To-do holding state v1 (design-refs/todo-holding-state-v1) — the checks, run once each on the rendered page with the
 * shell, signed in to the harness account (tasks in it), at 1288×660 and 1512×860.
 *
 *   H1 from the side menu: the holding state shows, no row is highlighted, focus is on "Start at the top", Enter opens
 *      the first row
 *   H2 from the Overview's First up: that task is open, and the holding state never showed on the way
 *   H3 the holding state's box against the open desk's (left, top, width, height ±1); the page's scroller cannot scroll
 *   H4 each count equals its category's count in the list; "First up" names the first row
 *   H5 each of the four closes (title, tab, cross, Esc) returns to the holding state; the cross wholly inside the navy bar
 *   H6 the Snoozed and Done tabs' own words (the empty-list words need an empty list: reported when the account has tasks)
 *   H7 (1288) nothing open: the list unfolded; a row picked: folded to the rail; closed: unfolded
 *   H8 after Tick it off on your own task, the next task is open. The one write is put back in the same run, from the
 *      document as it was read before (the emulator's REST, as the harness's other writing measurements do).
 *
 * To-do holding state v1.1 (design-refs/todo-holding-state-v1-1) — on the page, list open:
 *   C1 in each holding state no element in the desk's space has a white background, a border or a shadow, apart from the
 *      count chips and the button (H3 now compares the content's centre with the open desk's, ±2)
 *   C2 no pattern mark under the heading, the chips, the button or the First up line: with the words hidden, every pixel in
 *      their boxes is the page's own colour (within 6 levels)
 *   C3 (1512) the list folded (the « strip) and a task open: closing shows the list unfolded, with no « arrow; opening folds it
 *   C4 arrival with the fold remembered: the list unfolded. The fold is the writer's saved choice: put back in the same run.
 *
 * EMULATOR ONLY: npm run e2e:emu -- tests/e2e/todoHolding.measure.ts --project=measure --workers=1
 * Readings and screenshots go to THS_OUT (default the system temp folder; the repo is public).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openRoute } from "./measure";

const DIR = process.env.THS_OUT ?? join(tmpdir(), "todo-holding-state-v1");
mkdirSync(DIR, { recursive: true });
const SIZES = [{ width: 1288, height: 660 }, { width: 1512, height: 860 }];
const PG = '[data-tws="page"]:visible:not([data-tov="page"])';
/* the same page for a DOM query (`:visible` is Playwright's): `box` keeps the first one laid out */
const PGD = '[data-tws="page"]:not([data-tov="page"])';
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, unknown> };
const UID = Object.keys(HARNESS.docs).find((k) => /^users\/[^/]+$/.test(k))!.split("/")[1];

const box = (page: Page, sel: string) => page.evaluate((sel) => {
  const e = [...document.querySelectorAll<HTMLElement>(sel)].find((x) => x.getBoundingClientRect().width > 0);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { left: Math.round(r.left * 10) / 10, top: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
}, sel);

const state = (page: Page) => page.evaluate(() => {
  const vis = (e: Element | null | undefined) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => !e.matches('[data-tov="page"]') && vis(e))!;
  const sc = root.closest<HTMLElement>(".wpg-scroll")!;
  const hold = root.querySelector<HTMLElement>('[data-tws="hold"]');
  const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]')!;
  const rows = [...root.querySelectorAll<HTMLElement>('[data-tws="tray"]:not([data-tj="list-over"]) [data-tws-row]')].filter(vis);
  const groups = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[data-tws="tray"]:not([data-tj="list-over"]) [data-tws-group]')].filter(vis)
    .map((g) => [g.dataset.twsGroup, Number(g.querySelector("em")?.textContent ?? "NaN")]));
  const first = rows[0];
  return {
    hold: vis(hold) ? hold!.dataset.twh ?? "" : null,
    holdText: vis(hold) ? hold!.innerText.replace(/\s+/g, " ").trim() : null,
    chips: [...(hold?.querySelectorAll<HTMLElement>("[data-twh-chip]") ?? [])].map((c) => ({ id: c.dataset.twhChip, n: Number(c.querySelector("b")?.textContent) })),
    firstUp: hold?.querySelector('[data-twh="first"]')?.textContent ?? null,
    firstRow: first ? { key: first.dataset.twsRow, title: first.querySelector(".tws-tx b")?.textContent ?? "", fig: first.querySelector('[data-tws="figure"] .tws-du1')?.textContent?.replace(/\s+/g, " ").trim() ?? "" } : null,
    highlighted: root.querySelectorAll('[data-tws-row][aria-current="true"]').length,
    deskTitle: [...root.querySelectorAll<HTMLElement>('[data-tws="desk-title"]')].find(vis)?.textContent ?? null,
    focus: (document.activeElement as HTMLElement | null)?.dataset?.twh ?? document.activeElement?.tagName ?? null,
    rail: ws.hasAttribute("data-rail"), groups,
    scroll: { sh: sc.scrollHeight, ch: sc.clientHeight },
  };
});

/** C1: every element in the desk column that paints a ground, a border or a shadow, but the chips and the button */
const painted = (page: Page) => page.evaluate(() => {
  const col = [...document.querySelectorAll<HTMLElement>('[data-tws="desk-col"]')].find((e) => e.getBoundingClientRect().width > 0)!;
  const out: string[] = [];
  for (const e of [col, ...col.querySelectorAll<HTMLElement>("*")]) {
    if (e.closest(".twh-chip, .twh-go, .tws-btn")) continue;
    const c = getComputedStyle(e);
    const bg = c.backgroundColor !== "rgba(0, 0, 0, 0)" && c.backgroundColor !== "transparent";
    const bd = ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(c.getPropertyValue(`border-${k.toLowerCase()}-width`)) > 0 && c.getPropertyValue(`border-${k.toLowerCase()}-style`) !== "none");
    const sh = c.boxShadow !== "none";
    if (bg || bd || sh) out.push(`${e.tagName.toLowerCase()}.${e.className}${bg ? " bg " + c.backgroundColor : ""}${bd ? " border" : ""}${sh ? " shadow" : ""}`);
  }
  return out;
});
/** C2 and H3: the content's box (the union of the holding column's children) and the desk column's */
const holdGeom = (page: Page) => page.evaluate(() => {
  const hold = [...document.querySelectorAll<HTMLElement>('[data-tws="hold"]')].find((e) => e.getBoundingClientRect().width > 0)!;
  const rs = [...hold.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
  const l = Math.min(...rs.map((r) => r.left)), r = Math.max(...rs.map((r) => r.right)), t = Math.min(...rs.map((r) => r.top)), b = Math.max(...rs.map((r) => r.bottom));
  const q = (n: number) => Math.round(n * 10) / 10;
  return { cx: q((l + r) / 2), cy: q((t + b) / 2), parts: [...hold.querySelectorAll<HTMLElement>(".twh-h, .twh-chips, .twh-go, .twh-first, .twh-p")].map((e) => { const x = e.getBoundingClientRect(); return { k: e.className, x: x.left, y: x.top, w: x.width, h: x.height }; }) };
});
/** C2: hide the words, screenshot each part's box, and read its pixels against the page colour */
async function patchClean(page: Page) {
  const g = await holdGeom(page);
  /* hiding the words blurs the focused button: it is focused again after */
  const had = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset?.twh ?? null);
  await page.addStyleTag({ content: '[data-tws="hold"] > *, [data-tws="hold"] > * * { visibility: hidden !important; }' });
  await page.waitForTimeout(150);
  const out: { k: string; worst: number }[] = [];
  for (const p of g.parts) {
    const png = await page.screenshot({ clip: { x: p.x, y: p.y, width: Math.max(1, p.w), height: Math.max(1, p.h) } });
    const worst = await page.evaluate(async (b64) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const x = c.getContext("2d")!; x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      const [r0, g0, b0] = getComputedStyle(document.documentElement).getPropertyValue("--ws-page-rgb").split(",").map(Number);
      let w = 0;
      for (let i = 0; i < d.length; i += 4) w = Math.max(w, Math.abs(d[i] - r0), Math.abs(d[i + 1] - g0), Math.abs(d[i + 2] - b0));
      return w;
    }, png.toString("base64"));
    out.push({ k: p.k, worst });
  }
  await page.evaluate(() => document.querySelectorAll("style").forEach((s) => { if (s.textContent?.includes('[data-tws="hold"] > *, [data-tws="hold"] > * * { visibility')) s.remove(); }));
  if (had) await page.evaluate((k) => [...document.querySelectorAll<HTMLElement>(`[data-twh="${k}"]`)].find((e) => e.getBoundingClientRect().width > 0)?.focus({ preventScroll: true }), had);
  return out;
}

const shot = (page: Page, name: string, at: string) => page.screenshot({ path: `${DIR}/${name}-${at}.png` });
const waitHold = (page: Page, kind = "none") => page.locator(`${PG} [data-tws="hold"][data-twh="${kind}"]`).waitFor({ state: "visible", timeout: 20_000 });
const waitDesk = (page: Page) => page.locator(`${PG} [data-tws="desk-title"]`).first().waitFor({ state: "visible", timeout: 20_000 });
const openFirstRow = async (page: Page) => { await page.locator(`${PG} [data-tws="tray"] [data-tws-row]`).first().click(); await waitDesk(page); };

for (const vp of SIZES) {
  const at = `${vp.width}x${vp.height}`;
  test(`holding state · ${at}`, async ({ page }) => {
    test.setTimeout(240_000);
    page.setDefaultTimeout(15_000);
    const out: Record<string, unknown> = { at };

    /* H1 — from the side menu (out of the Tasks section first) */
    await openRoute(page, "/dashboard", vp);
    await page.locator('[data-shell="rail"]').getByRole("button", { name: "Tasks", exact: true }).first().click();
    await page.waitForTimeout(800);
    /* the rail may open its menu of the section's pages: the To-do list from it */
    const menuItem = page.locator('[data-shell="rail-menu"] :is(a, button)').filter({ hasText: /To-do list/ });
    if (await menuItem.count()) { await menuItem.first().click(); await page.waitForTimeout(800); }
    const via = new URL(page.url()).pathname;
    if (via !== "/todo") { await page.locator('[data-shell="tab-siblings"] [data-sib="list"], [data-tab="list"]').first().click(); }
    await waitHold(page);
    await page.waitForTimeout(400);
    const h1 = await state(page);
    await shot(page, "01-arrived", at);
    const c1: Record<string, string[]> = { none: await painted(page) };
    const c2: Record<string, unknown> = { none: await patchClean(page) };
    const centreHold = await holdGeom(page);
    await page.keyboard.press("Enter");
    await waitDesk(page);
    const h1b = await state(page);
    out.H1 = { sideMenuLandsOn: via, hold: h1.hold, highlighted: h1.highlighted, focus: h1.focus, enterOpens: h1b.deskTitle, firstRow: h1.firstRow?.title };
    expect(h1.hold).toBe("none");
    expect(h1.highlighted).toBe(0);
    expect(h1.focus).toBe("start");
    expect(h1b.hold).toBeNull();

    /* H3 — the boxes: the open desk now, the holding state after a close */
    const deskOpen = await box(page, `${PGD} [data-tws="desk-col"]`);
    await shot(page, "03-task-open-cross", at);
    const cross = await box(page, `${PGD} [data-tws="close-task"]`), bar = await box(page, `${PGD} .tws-wh`);
    await page.locator(`${PG} [data-tws="close-task"]`).click();
    await waitHold(page);
    const deskHold = await box(page, `${PGD} [data-tws="desk-col"]`);
    const s3 = await state(page);
    const openC = deskOpen ? { cx: Math.round((deskOpen.left + deskOpen.w / 2) * 10) / 10, cy: Math.round((deskOpen.top + deskOpen.h / 2) * 10) / 10 } : null;
    out.H3 = { deskOpen, deskHold, contentCentre: { cx: centreHold.cx, cy: centreHold.cy }, openDeskCentre: openC,
      off: openC ? { dx: Math.round((centreHold.cx - openC.cx) * 10) / 10, dy: Math.round((centreHold.cy - openC.cy) * 10) / 10 } : null, scroll: s3.scroll, railWhenOpen: h1b.rail };
    if (!h1b.rail && openC) { expect(Math.abs(centreHold.cx - openC.cx)).toBeLessThanOrEqual(2); expect(Math.abs(centreHold.cy - openC.cy)).toBeLessThanOrEqual(2); }
    expect(s3.scroll.sh).toBeLessThanOrEqual(s3.scroll.ch + 1);

    /* H4 — the counts and First up */
    const want: Record<string, number> = {};
    for (const [id, n] of Object.entries(s3.groups)) {
      const k = id === "wait" || id === "nudge" || id === "quiet" ? id : "more";
      want[k] = (want[k] ?? 0) + n;
    }
    out.H4 = { chips: s3.chips, groups: s3.groups, firstUp: s3.firstUp, firstRow: s3.firstRow };
    for (const c of s3.chips) expect(c.n, `chip ${c.id}`).toBe(want[c.id!]);
    expect(s3.firstUp).toContain(s3.firstRow!.title);

    /* H5 — the four closes */
    const closes: Record<string, string | null> = {};
    out.H5cross = { cross, bar, inside: !!cross && !!bar && cross.left >= bar.left && cross.left + cross.w <= bar.left + bar.w && cross.top >= bar.top && cross.top + cross.h <= bar.top + bar.h };
    closes.cross = s3.hold;
    await openFirstRow(page);
    /* below 1459px the built fold hides the header while a task is open: the title is not there to click */
    const h1el = page.locator(`${PG} [data-tws="header"] h1`);
    if (await h1el.isVisible() && (await h1el.boundingBox())!.width > 0 && await h1el.evaluate((e) => getComputedStyle(e.closest("header")!).visibility === "visible")) {
      await h1el.click();
      closes.title = (await waitHold(page).then(() => state(page))).hold;
    } else { closes.title = "hidden under the fold"; await page.keyboard.press("Escape"); await waitHold(page); }
    await openFirstRow(page);
    await page.locator('[data-shell="tab"]').first().click();
    closes.tab = (await waitHold(page).then(() => state(page))).hold;
    await openFirstRow(page);
    await page.locator(`${PG} [data-tws="desk-title"]`).first().click();
    await page.keyboard.press("Escape");
    closes.esc = (await waitHold(page).then(() => state(page))).hold;
    out.H5 = closes;
    for (const [k, v] of Object.entries(closes)) if (!(k === "title" && v === "hidden under the fold")) expect(v, k).toBe("none");
    expect((out.H5cross as { inside: boolean }).inside).toBe(true);

    /* H7 — the fold at 1288 */
    if (vp.width < 1459) {
      const a = (await state(page)).rail;
      await openFirstRow(page);
      const b = (await state(page)).rail;
      await page.keyboard.press("Escape");
      await waitHold(page);
      const c = (await state(page)).rail;
      out.H7 = { nothingOpen: a, picked: b, closed: c };
      expect([a, b, c]).toEqual([false, true, false]);
    }

    /* H6 — Snoozed and Done */
    await page.locator(`${PG} [data-tws55-tab="snoozed"]`).click();
    await page.waitForTimeout(400);
    const sz = await state(page);
    await shot(page, "04-snoozed-tab", at);
    c1.snoozed = await painted(page); c2.snoozed = await patchClean(page);
    await page.locator(`${PG} [data-tws55-tab="done"]`).click();
    await page.waitForTimeout(400);
    const dn = await state(page);
    await shot(page, "05-done-tab", at);
    c1.done = await painted(page); c2.done = await patchClean(page);
    out.C1 = c1; out.C2 = c2;
    for (const [k, v] of Object.entries(c1)) expect(v, `C1 ${k}`).toEqual([]);
    for (const [k, v] of Object.entries(c2)) for (const p of v as { k: string; worst: number }[]) expect(p.worst, `C2 ${k} ${p.k}`).toBeLessThanOrEqual(6);
    await page.locator(`${PG} [data-tws55-tab="todo"]`).click();
    await waitHold(page);
    out.H6 = { snoozed: sz.holdText, done: dn.holdText, empty: "not run: the harness account's To do list is not empty" };

    /* H2 — from the Overview's First up (out of the section, so the list holds, then in through the Overview) */
    await page.locator('[data-shell="rail"]').getByRole("button", { name: "Dashboard", exact: true }).first().click();
    await page.waitForTimeout(600);
    await page.goto("/todo/overview");
    await page.locator('[data-tov="start"] [data-twa="start"]').first().waitFor({ state: "visible", timeout: 30_000 });
    const named = await page.locator('[data-tov="start"] [data-twa="start"]').first().getAttribute("data-twa-open");
    const namedTitle = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-tov="start"] [data-tsv="first-title"]')].find((e) => e.getBoundingClientRect().width > 0)?.firstChild?.textContent?.trim() ?? null);
    await page.evaluate(() => {
      (window as unknown as { __holdSeen: boolean }).__holdSeen = false;
      const mo = new MutationObserver(() => {
        const h = [...document.querySelectorAll('[data-tws="hold"]')].some((e) => e.getBoundingClientRect().width > 0);
        if (h) (window as unknown as { __holdSeen: boolean }).__holdSeen = true;
      });
      mo.observe(document.body, { subtree: true, childList: true, attributes: true });
      (window as unknown as { __mo: MutationObserver }).__mo = mo;
    });
    await page.locator('[data-tov="start"] [data-twa="start"]').first().click();
    await waitDesk(page);
    await page.waitForTimeout(600);
    const h2 = await state(page);
    const seen = await page.evaluate(() => (window as unknown as { __holdSeen: boolean }).__holdSeen);
    const openKey = await page.evaluate(() => document.querySelector('[data-tws-row][aria-current="true"]')?.getAttribute("data-tws-row") ?? null);
    /* below 1459px the open task's list is the rail, which highlights no row: the desk's title is read against First up's */
    out.H2 = { named, namedTitle, open: openKey, title: h2.deskTitle, holdSeenOnTheWay: seen };
    expect(seen).toBe(false);
    expect(h2.hold).toBeNull();
    if (openKey) expect(openKey).toBe(named);
    else expect(h2.deskTitle).toBe(namedTitle);

    /* H8 — Tick it off on your own task: the next task opens; the write is put back */
    /* close the task First up opened, so the list is unfolded at every size */
    await page.keyboard.press("Escape");
    await waitHold(page);
    const ownRow = page.locator(`${PG} [data-tws="tray"] [data-tws-row][data-kind="own"]`).first();
    if (await ownRow.count()) {
      const title = await ownRow.locator(".tws-tx b").textContent();
      const list = await (await fetch(`${EMU}/users/${UID}/tasks?pageSize=300`, { headers: { Authorization: "Bearer owner" } })).json() as { documents?: { name: string; fields: Record<string, { stringValue?: string; booleanValue?: boolean }> }[] };
      const doc = (list.documents ?? []).find((d) => d.fields.text?.stringValue === title && !d.fields.done?.booleanValue);
      if (doc) {
        const path = doc.name.split("/documents/")[1];
        try {
          await ownRow.click();
          await waitDesk(page);
          await page.locator(`${PG} [data-tdx="own-done"]`).click();
          await page.locator(`${PG} [data-tws="primary"]`).click();
          /* the built finish: the success card, then on (its Next; it pauses under the pointer, so it is pressed) */
          await page.locator(`${PG} [data-tj="success-next"]`).first().click({ timeout: 10_000 });
          await page.waitForTimeout(1200);
          const h8 = await state(page);
          out.H8 = { ticked: title, after: { hold: h8.hold, desk: h8.deskTitle, highlighted: h8.highlighted } };
          expect(h8.hold).toBeNull();
          expect(h8.deskTitle).not.toBeNull();
        } finally {
          const r = await fetch(`${EMU}/${path}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields: doc.fields }) });
          (out as Record<string, unknown>).H8restore = r.status;
        }
      } else out.H8 = { skipped: `no open own-task document found for "${title}"` };
    } else out.H8 = { skipped: "no own task on the list" };

    /* C3 and C4 — the remembered fold (the « strip, the wide page's: below 1459 an open task is the rail, H7) */
    if (vp.width >= 1459) {
      const slimOf = () => page.evaluate(() => { const w = [...document.querySelectorAll<HTMLElement>('[data-tws="workspace"]')].find((e) => e.getBoundingClientRect().width > 0)!; return { slim: w.hasAttribute("data-slim"), rail: w.hasAttribute("data-rail"), arrow: !!w.querySelector('[data-tws="collapse"]') }; });
      await page.keyboard.press("Escape").catch(() => {});
      await openFirstRow(page);
      await page.locator(`${PG} [data-tws="collapse"]`).click();
      await page.waitForTimeout(500);
      const folded = await slimOf();
      await page.keyboard.press("Escape");
      await waitHold(page);
      const closed = await slimOf();
      await openFirstRow(page);
      const reopened = await slimOf();
      out.C3 = { foldedOpen: folded, closed, reopened };
      expect(folded.slim).toBe(true);
      expect(closed).toEqual({ slim: false, rail: false, arrow: false });
      expect(reopened.slim).toBe(true);
      /* C4: arrival with the fold remembered */
      try {
        await page.goto("/todo");
        await waitHold(page);
        await page.waitForTimeout(500);
        out.C4 = await slimOf();
        expect(out.C4).toEqual({ slim: false, rail: false, arrow: false });
      } finally {
        /* put the writer's choice back: open a task (the strip shows) and unfold it */
        await openFirstRow(page);
        const strip = page.locator(`${PG} [data-tws="workspace"][data-slim] [data-twr="unfold"]`);
        if (await strip.count()) await strip.first().click();
        await page.waitForTimeout(800);
        out.C4restore = await slimOf();
      }
    }

    writeFileSync(`${DIR}/readings-${at}.json`, JSON.stringify(out, null, 2));
  });
}
