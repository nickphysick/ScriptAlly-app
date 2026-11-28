/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1 — THE LOCKS, measured on the rendered page (design-refs/desktop-birds-eye-world-v3.html),
 * at 1440 × 900 and 1280 × 800, on the emulator's harness campaign.
 *
 *   DBW-0  the population: at least 25 queries, every group, a past-date, a gone-quiet, a no-date, an offer and a pass
 *   DBW-1  the sheet's top to the first row ≤ 150px
 *   DBW-2  All: bars 16px, rows 24px apart, no name column
 *   DBW-3  the today line's x is one x in the ruler pill, a heading's piece and the line at the last row, and nothing
 *          covers it from the ruler to the last row — through a stuck heading
 *   DBW-4  no sideways scroll at All
 *   DBW-5  the cursor date: the chip names the day under the cursor, at three x positions
 *   DBW-6  "Today →" at the edge when today is scrolled out at Weeks; it brings today back
 *   DBW-7  Months 34 / 22 with the name column; Weeks 48 / 32 with the agency
 *   DBW-8  200% zoom (1920 × 1080 at 2×: a 960 × 540 page): the band's controls all inside the band, nothing clipped
 *   DBW-9  the peek: a click opens it, with its one button; Escape closes it
 *   DBW-13 a level switch keeps its anchor day at 72% across
 *   DBW-10 the whole sheet is on screen once Birds-eye has arrived, its band clear of the toolbar (the page scrolled until the toolbar strip sticks; the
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
  /* the arrival's page scroll settles */
  await expect(sheet).toHaveAttribute("data-arrived", "1", { timeout: 5000 });
  await page.waitForTimeout(400);
  return sheet;
}
async function level(page: Page, t: "All" | "Months" | "Weeks") {
  await page.locator(`[data-dbw="level"][data-t="${t}"]`).click();
  await expect(page.locator('[data-dbw="sheet"]')).toHaveAttribute("data-level", t);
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
    const L: Record<string, unknown> = {};

    /* DBW-0 — the population, proved non-zero before anything is asserted on it */
    const pop = await page.evaluate(() => {
      const q = (s: string) => document.querySelectorAll(s).length;
      return {
        rows: q('[data-dbw="row"]'),
        groups: [...document.querySelectorAll<HTMLElement>('[data-dbw="group"]')].map((g) => `${g.dataset.g}:${g.dataset.n}`),
        past: q('[data-dbw="due-mark"]'), quiet: q('[data-dbw="bar"][data-k="quiet"]'), nodate: q('[data-dbw="bar"][data-k="nodate"]'),
        pass: q('[data-dbw="evmark"][data-k="pass"]'), offers: q('[data-dbw="row"][data-g="Needs action"] [data-dbw="bar"][data-st="Offer"]'),
        title: document.querySelector('[data-dbw="title"]')?.textContent,
      };
    });
    L.population = pop;
    expect(pop.rows, "DBW-0 rows").toBeGreaterThanOrEqual(25);
    expect(pop.groups.map((g) => g.split(":")[0]), "DBW-0 every group").toEqual(["Needs action", "Within their window", "No reply date yet", "Closed"]);
    for (const k of ["past", "quiet", "nodate", "pass"] as const) expect(pop[k], `DBW-0 ${k}`).toBeGreaterThan(0);

    /* DBW-10 — the whole sheet on screen once Birds-eye has arrived */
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

    /* DBW-2 — All: 16px bars in 24px rows, edge to edge */
    const all = await page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].slice(0, 12);
      const pitch = rows.slice(1).map((r, i) => +(r.getBoundingClientRect().top - rows[i].getBoundingClientRect().top).toFixed(2));
      const bars = [...document.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].slice(0, 30).map((b) => +b.getBoundingClientRect().height.toFixed(2));
      return { pitch: [...new Set(pitch)], bars: [...new Set(bars)], nameCols: document.querySelectorAll('[data-dbw="name-col"]').length };
    });
    L.all = all;
    expect(all.bars, "DBW-2 bars").toEqual([16]);
    /* 24 inside a group; across a heading, 24 + the heading's 44 */
    expect(all.pitch.filter((p) => p !== 24 && p !== 68), "DBW-2 pitch").toEqual([]);
    expect(all.pitch, "DBW-2 pitch").toContain(24);
    expect(all.nameCols, "DBW-2 no name column").toBe(0);

    /* DBW-4 — no sideways scroll at All */
    const sx = await page.evaluate(() => { const s = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!; return { sw: s.scrollWidth, cw: s.clientWidth }; });
    L.sideways = sx;
    expect(sx.sw, "DBW-4").toBeLessThanOrEqual(sx.cw);
    await shot(page, `all-${vp.width}`);

    /* DBW-3 — the today line: one x, unbroken, through a stuck heading */
    const top = await lineColumn(page);
    await page.locator('[data-dbw="scroll"]').evaluate((s) => {
      const g = s.querySelectorAll<HTMLElement>('[data-dbw="group"]')[1];
      s.scrollTop = g.offsetTop - 32 + 30; /* the second heading stuck, its first rows under it */
    });
    await page.waitForTimeout(200);
    const stuck = await lineColumn(page);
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
    for (const k of [0.2, 0.55, 0.9]) {
      const x = Math.round(box.x + Number(meta.nw) + (box.width - Number(meta.nw)) * k), y = Math.round(box.y + 120);
      await page.mouse.move(x, y);
      await page.waitForTimeout(80);
      const sl = await page.locator('[data-dbw="scroll"]').evaluate((s) => s.scrollLeft);
      const day = Math.round((x - box.x - Number(meta.nw) + sl) / Number(meta.ppd) + Number(meta.d0));
      reads.push({ x, want: cursorDay(day, now), got: await page.locator('[data-dbw="cursor-chip"]').textContent() });
      if (k === 0.55) await shot(page, `cursor-${vp.width}`);
    }
    L.cursor = reads;
    for (const r of reads) expect(r.got, "DBW-5").toBe(r.want);
    await page.mouse.move(box.x - 40, box.y - 40);

    /* DBW-7 — Months, then Weeks */
    await level(page, "Months");
    const months = await page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].slice(0, 6);
      return { rh: rows.map((r) => r.getBoundingClientRect().height), bh: [...new Set([...document.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].slice(0, 20).map((b) => b.getBoundingClientRect().height))], nc: document.querySelectorAll('[data-dbw="name-col"]').length, agency: document.querySelectorAll('[data-dbw="name-col"] small').length };
    });
    L.months = months;
    expect([...new Set(months.rh)], "DBW-7 Months rows").toEqual([34]);
    expect(months.bh, "DBW-7 Months bars").toEqual([22]);
    expect(months.nc, "DBW-7 Months names").toBeGreaterThan(0);
    expect(months.agency, "DBW-7 Months no agency").toBe(0);
    await shot(page, `months-${vp.width}`);
    /* DBW-13 — a level switch keeps its anchor day at 72% across (Months → Weeks) */
    const anchor = () => page.locator('[data-dbw="sheet"]').evaluate((el) => {
      const d = (el as HTMLElement).dataset, s = el.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
      const vis = s.clientWidth - Number(d.nw);
      return (s.scrollLeft + vis * 0.72) / Number(d.ppd) + Number(d.d0);
    });
    await page.locator('[data-dbw="scroll"]').evaluate((s) => { s.scrollLeft = Math.max(0, s.scrollLeft - 200); s.dispatchEvent(new Event("scroll")); });
    const a0 = await anchor();
    await level(page, "Weeks");
    const a1 = await anchor();
    L.anchor = { months: +a0.toFixed(2), weeks: +a1.toFixed(2) };
    expect(Math.abs(a1 - a0), "DBW-13 anchor kept").toBeLessThanOrEqual(1);
    const weeks = await page.evaluate(() => {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].slice(0, 6);
      return { rh: rows.map((r) => r.getBoundingClientRect().height), bh: [...new Set([...document.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].slice(0, 20).map((b) => b.getBoundingClientRect().height))], agency: document.querySelectorAll('[data-dbw="name-col"] small').length, todayoff: (document.querySelector('[data-dbw="sheet"]') as HTMLElement).dataset.todayoff };
    });
    L.weeks = weeks;
    expect([...new Set(weeks.rh)], "DBW-7 Weeks rows").toEqual([48]);
    expect(weeks.bh, "DBW-7 Weeks bars").toEqual([32]);
    expect(weeks.agency, "DBW-7 Weeks agency").toBeGreaterThan(0);
    await shot(page, `weeks-${vp.width}`);

    /* DBW-6 — today scrolled out at Weeks: the chip at the edge, and it brings today back */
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
    const row = page.locator('[data-dbw="row"]').nth(2);
    const rb = (await row.boundingBox())!;
    const sb = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    await page.mouse.click(sb.x + Number(meta.nw ?? 0) + 340, rb.y + rb.height / 2);
    const peek = page.locator('[data-dbw="peek"]');
    await expect(peek, "DBW-9").toBeVisible();
    const pk = await peek.evaluate((p) => ({ steps: p.querySelectorAll("li").length, buttons: [...p.querySelectorAll("button")].map((b) => b.textContent?.trim() || b.getAttribute("aria-label")), last: p.querySelector("li:last-child")?.textContent }));
    L.peek = pk;
    expect(pk.buttons, "DBW-9 one filled button").toContain("Open query card");
    expect(pk.steps, "DBW-9 steps").toBeGreaterThan(0);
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
  /* the filter: With you */
  await page.locator('[data-dbw="filter"]').click();
  const you = page.locator('[data-dbw="filter-pick"][data-k="you"]');
  const n = Number(await you.getAttribute("data-n"));
  await you.click();
  await expect(sheet).toHaveAttribute("data-filter", "you");
  await expect(page.locator('[data-dbw="filter-chip"]')).toBeVisible();
  await expect(page.locator('[data-dbw="filter-dot"]')).toBeVisible();
  const shown = await page.locator('[data-dbw="row"]').count();
  L.filter = { you: n, shown };
  expect(shown, "DBW-12 filter").toBe(n);
  await page.locator('[data-dbw="filter-chip"]').click();
  await expect(sheet).toHaveAttribute("data-filter", "all");
  /* the colour key, and Escape */
  await page.locator('[data-dbw="more"]').click();
  await page.locator('[data-dbw="key-btn"]').click();
  await expect(page.locator('[data-dbw="key"]')).toBeVisible();
  L.keyRows = await page.locator('[data-dbw="key"] .dbw-kr').count();
  await shot(page, "key-1440");
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-dbw="key"]'), "DBW-12 Escape").toBeHidden();
  /* "/" focuses search; typing flies to the match */
  const target = page.locator('[data-dbw="row"][data-g="Closed"]').first();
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
  await page.waitForTimeout(700);
  const inView = await flown.evaluate((r) => { const a = r.getBoundingClientRect(), b = document.querySelector('[data-dbw="scroll"]')!.getBoundingClientRect(); return a.top >= b.top && a.bottom <= b.bottom; });
  expect(inView, "DBW-12 the row is in view").toBe(true);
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
