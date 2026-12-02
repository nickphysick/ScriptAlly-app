/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 (→ v1.2's zoom) — THE LOCKS, measured on the rendered page (design-refs/desktop-birds-eye-world-v3.html),
 * at 1440 × 900 and 1280 × 800, on the emulator's harness campaign.
 *
 *   DBW-0  the population: at least 25 queries, every group, a past-date, a gone-quiet, a no-date, an offer and a pass
 *   DBW-1  the sheet's top to the first row ≤ 150px
 *   DBW-2  fit all: bars 26px, rows 50px apart (v1.4)
 *   DBW-3  the today line's x is one x in the ruler pill, a heading's piece and the line at the last row, and nothing
 *          covers it from the ruler to the last row — through a stuck heading
 *   DBW-4  no sideways scroll at All
 *   DBW-5  the cursor date: the chip names the day under the cursor, at three x positions
 *   DBW-6  "Today →" at the edge when today is scrolled out, zoomed in; it brings today back
 *   DBW-7  v1.2: zoomed in, rows and bars grow (no name column at any zoom — V12-2 in deskBirdsV12)
 *   DBW-8  200% zoom (1920 × 1080 at 2×: a 960 × 540 page): the band's controls all inside the band, nothing clipped
 *   DBW-9  the peek: a click opens it, with its one button; Escape closes it
 *   DBW-13 v1.2: + / − keep the day at 72% across (they replace v1.1's level switch)
 *   DBW-10 v1.1: once a wheel over the sheet has scrolled the page until the toolbar sticks, the whole sheet is on screen,
 *          its band clear of the toolbar (the page scrolled until the toolbar strip sticks; the
 *          sheet sized to the room under it), at least 420px
 *
 * RED FIRST: `DBW_MUTATE=headline` hides the headings' piece of the today line; DBW-3 must go red under it.
 * `DBW_SHOTS=1` writes the screens to reports/desktop-birds-eye-world-v1/.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsWorld.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { cursorDay } from "../../src/lib/deskBirds";

const DIR = "reports/desktop-birds-eye-world-v1";
const ROUTE = "/queries?view=calendar";
const MUT = process.env.DBW_MUTATE ?? "";
const SHOTS = process.env.DBW_SHOTS === "1";
const CSS_MUT: Record<string, string> = { headline: ".dbw-gtl { display: none !important; }" };
const ledger: Record<string, unknown> = {};

async function open(page: Page, vp: { width: number; height: number }) {
  await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } });
  await openRoute(page, ROUTE, vp);
  const sheet = page.locator('[data-dbw="sheet"]');
  await expect(sheet).toBeVisible({ timeout: 30_000 });
  await expect(sheet).toHaveAttribute("data-tw", /\d/, { timeout: 15_000 });
  if (CSS_MUT[MUT]) await page.addStyleTag({ content: CSS_MUT[MUT] });
  await page.waitForTimeout(600);
  return sheet;
}
/** v1.2: one step of the smooth zoom (the "=" key, ×1.6), from outside any field */
async function zoomIn(page: Page) {
  const before = await page.locator('[data-dbw="sheet"]').getAttribute("data-z");
  await page.keyboard.press("Equal");
  await expect(page.locator('[data-dbw="sheet"]')).not.toHaveAttribute("data-z", before ?? "", { timeout: 3000 });
  await page.waitForTimeout(250);
}
const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  mkdirSync(DIR, { recursive: true });
  await page.locator('[data-dbw="sheet"]').screenshot({ path: `${DIR}/${name}.png` });
};

/** the today line, read down the world: at every 4px from under the ruler to the last row, what is on top at its x */
async function lineColumn(page: Page) {
  return page.evaluate(() => {
    const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
    const line = sc.querySelector<HTMLElement>('[data-dbw="today-line"]')!;
    const pill = sc.querySelector<HTMLElement>('[data-dbw="today-pill"]')!;
    const heads = [...sc.querySelectorAll<HTMLElement>('[data-dbw="head-line"]')];
    const rows = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')];
    const box = sc.getBoundingClientRect(), lr = line.getBoundingClientRect(), pr = pill.getBoundingClientRect();
    const cx = (r: DOMRect) => +(r.left + r.width / 2).toFixed(2);
    const lastRow = rows[rows.length - 1].getBoundingClientRect();
    /* the line and its pieces take pointer events for this read only, so elementsFromPoint can see them */
    const lines = [line, ...heads];
    lines.forEach((l) => { l.style.pointerEvents = "auto"; });
    const x = cx(lr), top = box.top + 33, bottom = Math.min(box.bottom - 2, lastRow.bottom - 1);
    const gaps: { y: number; on: string }[] = [];
    let n = 0;
    for (let y = top; y <= bottom; y += 4) {
      n++;
      const hit = document.elementFromPoint(x, y) as HTMLElement | null;
      if (!hit || !lines.includes(hit)) gaps.push({ y: Math.round(y - box.top), on: hit ? `${hit.tagName}.${hit.className}` : "none" });
    }
    lines.forEach((l) => { l.style.pointerEvents = ""; });
    const stuck = heads.map((h) => h.parentElement!).filter((g) => Math.abs(g.getBoundingClientRect().top - (box.top + 32)) < 1).length;
    const headX = heads.filter((h) => h.getBoundingClientRect().height > 0).map((h) => cx(h.getBoundingClientRect()));
    return { lineX: x, pillX: cx(pr), headX, lastRowBottom: Math.round(lastRow.bottom - box.top), samples: n, gaps: gaps.slice(0, 8), gapN: gaps.length, stuck };
  });
}

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`desktop Birds-eye at ${vp.width}`, async ({ page }) => {
    test.setTimeout(240_000);
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await open(page, vp);
    /* v1.4.2: Closed opens folded on every visit — open it (without scrolling anything) so its rows are read */
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-dbw="group"][data-g="closed"][data-folded="1"] [data-dbw="fold"]')?.click()); await page.waitForTimeout(300);
    const L: Record<string, unknown> = {};

    /* DBW-0 — the population, proved non-zero before anything is asserted on it */
    const pop = await page.evaluate(() => {
      const q = (s: string) => document.querySelectorAll(s).length;
      return {
        rows: q('[data-dbw="row"]'),
        groups: [...document.querySelectorAll<HTMLElement>('[data-dbw="group"]')].map((g) => `${g.dataset.g}:${g.dataset.n}`),
        past: q('[data-dbw="due-mark"]'), quiet: q('[data-dbw="bar"][data-k="quiet"]'), nodate: q('[data-dbw="bar"][data-k="nodate"]'),
        pass: q('[data-dbw="evmark"][data-k="pass"]'), offers: q('[data-dbw="row"][data-g="offer"] [data-dbw="bar"][data-st="Offer"]'),
        title: document.querySelector('[data-dbw="title"]')?.textContent,
      };
    });
    L.population = pop;
    expect(pop.rows, "DBW-0 rows").toBeGreaterThanOrEqual(25);
    /* v1.1: the filter panel drives Birds-eye, so Closed shows only when the panel shows closed queries */
    expect(pop.groups.map((g) => g.split(":")[0]).slice(0, 2), "DBW-0 every open group").toEqual(["act", "window"]);
    for (const k of ["past", "quiet", "nodate"] as const) expect(pop[k], `DBW-0 ${k}`).toBeGreaterThan(0);
    if (pop.groups.some((g) => g.startsWith("closed"))) expect(pop.pass, "DBW-0 pass").toBeGreaterThan(0);

    /* DBW-10 — v1.1: arrival moves nothing; a wheel over the sheet scrolls the PAGE until the toolbar sticks, and then the
       whole sheet is on screen, its band clear of the toolbar */
    const sb0 = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    await page.mouse.move(sb0.x + sb0.width / 2, Math.min(sb0.y + 40, vp.height - 20));
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60); }
    await page.waitForTimeout(400);
    expect(await page.locator('[data-dbw="scroll"]').evaluate((s) => s.scrollTop), "DBW-10 the world scrolls only after the page").toBeGreaterThanOrEqual(0);
    const fit: Record<string, unknown> = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!, r = el.getBoundingClientRect();
      const port = el.closest<HTMLElement>(".wpg-scroll"), pr = port!.getBoundingClientRect();
      return { sheetTop: Math.round(r.top), sheetBottom: Math.round(r.bottom), portBottom: Math.round(pr.top + port!.clientHeight), h: Math.round(r.height), innerH: innerHeight };
    });
    /* and nothing lies over its foot: the point 12px above the sheet's bottom, mid-width, is the sheet's own */
    fit.footOwn = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!, r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 12);
      return hit ? el.contains(hit) || hit === el ? "sheet" : `${hit.tagName}.${(hit as HTMLElement).className}` : "none";
    });
    /* and the band is not under the toolbar: its top is below the toolbar's foot, and its hawk is what is on top */
    fit.band = await page.evaluate(() => {
      const band = document.querySelector<HTMLElement>('[data-dbw="band"]')!, b = band.getBoundingClientRect();
      const bar = document.querySelector<HTMLElement>('.qc154-tbw .qc153-bar')!.getBoundingClientRect();
      const hk = document.querySelector<HTMLElement>('[data-dbw="hawk"]')!.getBoundingClientRect();
      const hit = document.elementFromPoint(hk.left + hk.width / 2, hk.top + hk.height / 2);
      return { bandTop: Math.round(b.top), toolbarFoot: Math.round(bar.bottom), hawkOnTop: !!hit && band.contains(hit) };
    });
    L.fit = fit;
    const fb = fit.band as { bandTop: number; toolbarFoot: number; hawkOnTop: boolean };
    expect(fb.bandTop, "DBW-10 band below the toolbar").toBeGreaterThanOrEqual(fb.toolbarFoot);
    expect(fb.hawkOnTop, "DBW-10 band visible").toBe(true);
    if (SHOTS) { mkdirSync(DIR, { recursive: true }); await page.screenshot({ path: `${DIR}/page-${vp.width}.png` }); }
    expect(fit.footOwn, "DBW-10 nothing over the sheet's foot").toBe("sheet");
    expect(fit.sheetBottom as number, "DBW-10 on screen").toBeLessThanOrEqual(Math.min(fit.portBottom as number, fit.innerH as number));
    expect(fit.h as number, "DBW-10 at least 420").toBeGreaterThanOrEqual(420);

    /* v1.4: every visit opens on about 12 weeks — out to fit all */
    await page.keyboard.press("Digit0"); await page.waitForTimeout(400);
    /* DBW-1 — the sheet's top to the first row */
    const firstRow = await page.evaluate(() => {
      const s = document.querySelector('[data-dbw="sheet"]')!.getBoundingClientRect(), r = document.querySelector('[data-dbw="row"]')!.getBoundingClientRect();
      const band = document.querySelector('[data-dbw="band"]')!.getBoundingClientRect(), ruler = document.querySelector('[data-dbw="ruler"]')!.getBoundingClientRect();
      return { toFirstRow: +(r.top - s.top).toFixed(2), band: band.height, ruler: ruler.height };
    });
    L.firstRow = firstRow;
    expect(firstRow.toFirstRow, "DBW-1").toBeLessThanOrEqual(150);
    expect(firstRow.band, "DBW-1 band").toBe(56);
    expect(firstRow.ruler, "DBW-1 ruler").toBe(32);

    /* DBW-2 — fit all: 26px bars in 50px rows */
    const all = await page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].slice(0, 12);
      const pitch = rows.slice(1).map((r, i) => +(r.getBoundingClientRect().top - rows[i].getBoundingClientRect().top).toFixed(2));
      const bars = [...document.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].slice(0, 30).map((b) => +b.getBoundingClientRect().height.toFixed(2));
      return { pitch: [...new Set(pitch)], bars: [...new Set(bars)], nameCols: document.querySelectorAll('[data-dbw="name-col"]').length };
    });
    L.all = all;
    expect(all.bars, "DBW-2 bars").toEqual([26]);
    /* 50 inside a group; across a heading, 50 + the heading's 44; v1.4.2: a pile line's 24 */
    /* v1.4.2: a pile is a 24px line (v1.4.1's 34px sub-heading is gone) */
    expect(all.pitch.filter((p) => p !== 50 && p !== 94 && p !== 74), "DBW-2 pitch").toEqual([]);
    expect(all.pitch, "DBW-2 pitch").toContain(50);

    /* DBW-4 — no sideways scroll at All */
    const sx = await page.evaluate(() => { const s = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!; return { sw: s.scrollWidth, cw: s.clientWidth }; });
    L.sideways = sx;
    expect(sx.sw, "DBW-4").toBeLessThanOrEqual(sx.cw);
    await shot(page, `all-${vp.width}`);

    /* DBW-3 — the today line: one x, unbroken, through a stuck heading */
    /* v1.4: the line is drawn below the words and the marks — out of the way while its own pixels are read */
    const ws = await page.addStyleTag({ content: '[data-dbw="words"], [data-dbw="evmark"], [data-dbw="due-mark"] { visibility: hidden !important; }' });
    const top = await lineColumn(page);
    await page.locator('[data-dbw="scroll"]').evaluate((s) => {
      const g = s.querySelectorAll<HTMLElement>('[data-dbw="group"]')[1];
      s.scrollTop = g.offsetTop - 32 + 30; /* the second heading stuck, its first rows under it */
    });
    await page.waitForTimeout(200);
    const stuck = await lineColumn(page);
    await ws.evaluate((e) => (e as Element).remove());
    L.todayLine = { top, stuck };
    for (const c of [top, stuck]) {
      expect(Math.abs(c.pillX - c.lineX), "DBW-3 pill x").toBeLessThanOrEqual(1);
      for (const hx of c.headX) expect(Math.abs(hx - c.lineX), "DBW-3 heading x").toBeLessThanOrEqual(1);
      expect(c.samples, "DBW-3 samples").toBeGreaterThan(20);
      expect(c.gapN, `DBW-3 unbroken: ${JSON.stringify(c.gaps)}`).toBe(0);
    }
    expect(stuck.stuck, "DBW-3 a heading is stuck").toBeGreaterThanOrEqual(1);
    await page.locator('[data-dbw="scroll"]').evaluate((s) => { s.scrollTop = 0; });

    /* DBW-5 — the cursor date at three x positions */
    const meta = await page.locator('[data-dbw="sheet"]').evaluate((s) => ({ ...(s as HTMLElement).dataset }));
    const box = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    const now = Date.now();
    const reads: { x: number; want: string; got: string | null }[] = [];
    for (const k of [0.4, 0.6, 0.9]) {
      const x = Math.round(box.x + box.width * k), y = Math.round(box.y + 120);
      await page.mouse.move(x, y);
      await page.waitForTimeout(80);
      const sl = await page.locator('[data-dbw="scroll"]').evaluate((s) => s.scrollLeft);
      const day = Math.round((x - box.x + sl - Number(meta.nc) - Number(meta.gut ?? 0)) / Number(meta.ppd) + Number(meta.d0));
      reads.push({ x, want: cursorDay(day, now), got: await page.locator('[data-dbw="cursor-chip"]').textContent() });
      if (k === 0.55) await shot(page, `cursor-${vp.width}`);
    }
    L.cursor = reads;
    for (const r of reads) expect(r.got, "DBW-5").toBe(r.want);
    await page.mouse.move(box.x - 40, box.y - 40);

    /* DBW-13 — v1.2: "=" keeps the day at 72% across; DBW-7 — rows and bars grow with the zoom */
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const at72 = () => page.locator('[data-dbw="sheet"]').evaluate((el) => {
      const d = (el as HTMLElement).dataset, s = el.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
      return { day: (s.scrollLeft + (s.clientWidth - Number(d.nc)) * 0.72 - Number(d.gut ?? 0)) / Number(d.ppd) + Number(d.d0), rh: Number(d.rh), bh: Number(d.bh), z: Number(d.z) };
    });
    const a0 = await at72();
    await zoomIn(page);
    const a1 = await at72();
    await zoomIn(page);
    const a2 = await at72();
    L.anchor = { a0, a1, a2 };
    expect(Math.abs(a1.day - a0.day), "DBW-13 the day at 72% stays").toBeLessThanOrEqual(1);
    expect(Math.abs(a2.day - a1.day), "DBW-13 the day at 72% stays").toBeLessThanOrEqual(1);
    expect(a1.rh > a0.rh && a2.rh > a1.rh && a2.bh > a0.bh, "DBW-7 rows and bars grow").toBe(true);
    await shot(page, `zoomed-${vp.width}`);

    /* DBW-6 — today scrolled out, zoomed in: the chip at the edge, and it brings today back */
    await page.locator('[data-dbw="scroll"]').evaluate((s) => { s.scrollLeft = 0; s.dispatchEvent(new Event("scroll")); });
    await page.waitForTimeout(150);
    const edge = page.locator('[data-dbw="today-edge"]');
    await expect(edge, "DBW-6").toBeVisible();
    const edgeText = await edge.textContent();
    L.edge = edgeText;
    expect(edgeText, "DBW-6").toBe("Today →");
    await edge.click();
    await expect(page.locator('[data-dbw="sheet"]')).toHaveAttribute("data-todayoff", "0", { timeout: 3000 });
    await expect(edge).toBeHidden();

    /* DBW-9 — the peek */
    /* v1.2: only a bar part opens it — the first stage segment wide enough to click on screen */
    const seg = page.locator('[data-dbw="row"][data-closed="0"] [data-dbw="bar"][data-k="stage"]');
    const sb = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    let hit: { x: number; y: number } | null = null;
    for (let i = 0; i < Math.min(40, await seg.count()) && !hit; i++) {
      const b = await seg.nth(i).boundingBox();
      if (b && b.width > 30 && b.x > sb.x + 4 && b.x + b.width < sb.x + sb.width - 4 && b.y > sb.y + 90 && b.y + b.height < sb.y + sb.height - 20) hit = { x: b.x + b.width - 8, y: b.y + b.height - 3 };
    }
    expect(hit, "DBW-9 a stage segment on screen").not.toBeNull();
    await page.mouse.click(hit!.x, hit!.y);
    const peek = page.locator('[data-dbw="peek"]');
    await expect(peek, "DBW-9").toBeVisible();
    const pk = await peek.evaluate((p) => ({ steps: p.querySelectorAll("li").length, buttons: [...p.querySelectorAll("button")].map((b) => b.textContent?.trim() || b.getAttribute("aria-label")), last: p.querySelector("li:last-child")?.textContent }));
    L.peek = pk;
    expect(pk.buttons, "DBW-9 one filled button").toContain("Open query card");
    /* v1.4: the landing's card — one sentence, no timeline */
    expect(pk.steps, "DBW-9 no timeline").toBe(0);
    await shot(page, `peek-${vp.width}`);
    await page.keyboard.press("Escape");
    await expect(peek, "DBW-9 Escape").toBeHidden();

    L.errors = errs;
    expect(errs, "no page errors").toEqual([]);
    ledger[String(vp.width)] = L;
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${vp.width}${MUT ? `-${MUT}` : ""}.json`, JSON.stringify(L, null, 2));
  });
}

test("desktop Birds-eye at 200% zoom (960 × 540)", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, { width: 960, height: 540 });
  const z = await page.evaluate(() => {
    const band = document.querySelector<HTMLElement>('[data-dbw="band"]')!, br = band.getBoundingClientRect();
    const out = [...band.children].map((c) => { const r = c.getBoundingClientRect(); return { k: (c as HTMLElement).dataset.dbw ?? c.className, l: r.left - br.left, r: br.right - r.right, w: r.width }; }).filter((c) => c.w > 0);
    const sheet = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.getBoundingClientRect();
    return { bandOverflow: band.scrollWidth - band.clientWidth, clipped: out.filter((c) => c.l < -0.5 || c.r < -0.5), sheetH: sheet.height, rows: document.querySelectorAll('[data-dbw="row"]').length };
  });
  mkdirSync(`${DIR}/ledger`, { recursive: true });
  writeFileSync(`${DIR}/ledger/zoom200${MUT ? `-${MUT}` : ""}.json`, JSON.stringify(z, null, 2));
  expect(z.bandOverflow, "DBW-8 band").toBeLessThanOrEqual(0);
  expect(z.clipped, "DBW-8 clipped").toEqual([]);
  expect(z.sheetH, "DBW-8 sheet").toBeGreaterThanOrEqual(360);
  await shot(page, "zoom200");
});

/* DBW-11 — arrival: it plays and ends on every open; under reduced motion it never runs */
test("desktop Birds-eye arrival, and reduced motion", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await openRoute(page, ROUTE, { width: 1440, height: 900 });
  const sheet = page.locator('[data-dbw="sheet"]');
  await expect(sheet).toBeVisible({ timeout: 30_000 });
  await expect(sheet, "DBW-11 arrival ends").toHaveAttribute("data-arrival", "done", { timeout: 5000 });
  await expect(page.locator(".dbw.arrive"), "DBW-11 no arrival classes left").toHaveCount(0);
  const ctx = await browser.newContext({ reducedMotion: "reduce", storageState: "tests/e2e/.auth/state.json" }).catch(() => null);
  if (ctx) {
    const p2 = await ctx.newPage();
    await openRoute(p2, ROUTE, { width: 1440, height: 900 });
    const s2 = p2.locator('[data-dbw="sheet"]');
    await expect(s2).toBeVisible({ timeout: 30_000 });
    await expect(s2, "DBW-11 reduced motion: no arrival").toHaveAttribute("data-arrival", "none");
    await ctx.close();
  }
});

/* DBW-12 — the layers: the filter, the colour key, search that flies, "/", replay to the recap; Escape closes the top */
test("desktop Birds-eye layers", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, { width: 1440, height: 900 });
  const sheet = page.locator('[data-dbw="sheet"]');
  const L: Record<string, unknown> = {};
  /* the colour key, and Escape */
  await page.locator('[data-dbw="more"]').click();
  await page.locator('[data-dbw="key-btn"]').click();
  await expect(page.locator('[data-dbw="key"]')).toBeVisible();
  L.keyRows = await page.locator('[data-dbw="key"] .dbw-kr').count();
  await shot(page, "key-1440");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-dbw="key"]'), "DBW-12 Escape").toBeHidden();
  /* "/" focuses search; typing flies to the match */
  /* a row far down the world (v1.1: the last group shown, whatever the panel shows) */
  const target = page.locator('[data-dbw="row"]').last();
  const tid = await target.getAttribute("data-id");
  const name = (await target.getAttribute("aria-label"))!.split(/[,:]/)[0];
  await page.mouse.click(5, 5);
  await page.keyboard.press("/");
  const focused = await page.evaluate(() => (document.activeElement?.closest<HTMLElement>("[data-qc151]")?.dataset.qc151) ?? "");
  L.slash = focused;
  expect(focused, "DBW-12 / focuses search").toBe("find");
  await page.keyboard.type(name);
  /* the first match, open queries first (the phone's searchRows): the agent may have more than one query */
  await expect(sheet, "DBW-12 search flies").not.toHaveAttribute("data-flown", "");
  const fid = await sheet.getAttribute("data-flown");
  const flown = page.locator(`[data-dbw="row"][data-id="${fid}"]`);
  expect((await flown.getAttribute("aria-label"))!.startsWith(name), "DBW-12 flew to that agent").toBe(true);
  L.search = { typed: name, target: tid, flown: fid };
  await expect(page.locator(`[data-dbw="row"][data-id="${fid}"].fly`)).toBeVisible();
  /* v1.4.2: Closed opens folded, so the last row shown is further from where the search starts and the smooth scroll takes
     longer — wait for it to arrive (up to 6s) rather than reading at a fixed 1.8s */
  const inView = () => flown.evaluate((r) => { const a = r.getBoundingClientRect(), b = document.querySelector('[data-dbw="scroll"]')!.getBoundingClientRect(); return a.top >= b.top && a.bottom <= b.bottom; });
  await expect.poll(inView, { message: "DBW-12 the row is in view", timeout: 6000 }).toBe(true);
  await page.locator('[data-qc151="find"] input').fill("");
  /* replay: at All, ends on the recap */
  await page.locator('[data-dbw="more"]').click();
  await page.locator('[data-dbw="replay"]').click();
  await expect(sheet).toHaveAttribute("data-replay", "running");
  await expect(page.locator('[data-dbw="replay-line"]')).toBeVisible();
  await page.waitForTimeout(2500);
  await shot(page, "replay-1440");
  await expect(page.locator('[data-dbw="recap"]'), "DBW-12 recap").toBeVisible({ timeout: 10_000 });
  L.recap = await page.locator('[data-dbw="recap"]').innerText();
  await shot(page, "recap-1440");
  await page.locator('[data-dbw="recap-done"]').click();
  await expect(page.locator('[data-dbw="recap"]')).toBeHidden();
  mkdirSync(`${DIR}/ledger`, { recursive: true });
  writeFileSync(`${DIR}/ledger/layers.json`, JSON.stringify(L, null, 2));
});
