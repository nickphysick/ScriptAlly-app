/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4 — THE LOCKS, measured on the rendered page (design-refs/desktop-birds-eye-world-v11.html),
 * at 1440 × 900 and 1280 × 800, on a seeded account (dbw14Account): 32 queries over every pile, then 3 brand new. It also
 * carries forward what still stands of v1.2 and v1.3 (deskBirdsV12's desktop half and deskBirdsV13, retired with the names).
 *
 *   V14-0 the populations · V14-1 the column · V14-2 the words · V14-3 hover · V14-4 the card · V14-5 the opening view
 *   V14-6 nothing past today · V14-7 the left edge and fades · V14-8 zoom, drag and click · V14-9 the dates bar · V14-10 contrast
 *
 * RED FIRST: DBW_MUTATE=v12pad (V14-6, the past-today bug's cause); DBW_MUTATE=lowcol (V14-1, the column under the chart).
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsV14.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { KILL_MOTION, KILL_MOTION_ID } from "./measure";
import { dbw14Account } from "./dbw14Account";
import { STAGE_COLOURS } from "../../src/lib/stageColours";

const DIR = process.env.V14_DIR ?? "reports/desktop-birds-eye-world-v1-4-1/v14";
const MUT = process.env.DBW_MUTATE ?? "";
const CSS_MUT: Record<string, [string, string]> = {
  v12pad: [".dbw-bar { padding: 0 10px 0 22px !important; }", "V14-6"],
  lowcol: [".dbw-nc { z-index: 0 !important; }", "V14-1"],
};
const A = dbw14Account();
test.beforeAll(() => A.start());
test.afterAll(() => A.stop());

type Row = { lock: string; where: string; ok: boolean; detail: string };
class Ledger {
  rows: Row[] = [];
  data: Record<string, unknown> = {};
  constructor(public part: string) {}
  check(lock: string, where: string, ok: boolean, detail: unknown = "") { this.rows.push({ lock, where, ok: !!ok, detail: (typeof detail === "string" ? detail : JSON.stringify(detail) ?? "").slice(0, 900) }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.part}${MUT ? `.mut-${MUT}` : ""}.json`, JSON.stringify({ rows: this.rows, data: this.data }, null, 1));
    const red = this.rows.filter((r) => !r.ok);
    for (const r of red.slice(0, 40)) console.log(`  ✗ ${r.lock} · ${r.where} — ${r.detail.slice(0, 500)}`);
    console.log(`  ${this.part}${MUT ? ` [mut ${MUT}]` : ""}: ${this.rows.length} readings, ${red.length} red`);
    if (MUT) { expect(red.filter((r) => r.lock === CSS_MUT[MUT][1]).length, `${MUT} must turn ${CSS_MUT[MUT][1]} red`).toBeGreaterThan(0); return; }
    expect(this.rows.length).toBeGreaterThanOrEqual(floor);
    expect(red.map((r) => `${r.lock} · ${r.where}`)).toEqual([]);
  }
}
const meta = (page: Page) => page.locator('[data-dbw="sheet"]').evaluate((s) => {
  const d = (s as HTMLElement).dataset, sc = s.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
  return { z: +d.z!, bh: +d.bh!, rh: +d.rh!, ppd: +d.ppd!, d0: +d.d0!, tx: +d.tx!, nc: +d.nc!, gut: +d.gut!, tw: +d.tw!, sl: sc.scrollLeft, cw: sc.clientWidth, sw: sc.scrollWidth };
});
const key = async (page: Page, k: string, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(260); } };
const setLeft = async (page: Page, x: number) => { await page.locator('[data-dbw="scroll"]').evaluate((s, v) => { (s as HTMLElement).scrollLeft = v; }, x); await page.waitForTimeout(220); };
const park = async (page: Page) => { await page.mouse.move(6, 6); await page.waitForTimeout(150); };
const ROW = (id: string) => `[data-dbw="row"][data-id="${id}"]`;

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) test(`desktop Birds-eye v1.4 at ${vp.width}`, async ({ page }) => {
  test.setTimeout(420_000);
  const L = new Ledger(String(vp.width)), errs: string[] = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  await A.list(page, "full", vp);
  for (let i = 0; i < 4 && (await page.locator('[data-qld="show"]').count()); i++) { await page.locator('[data-qld="show"]').first().click(); await page.waitForTimeout(200); }
  /* the List's Next cell per query, and its header's pink */
  const list = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-qc172="row"]')].map((r) => [r.dataset.id!, { pile: r.dataset.pile!, next: (r.querySelector(".qr170-n b")?.textContent ?? "").trim() }])));
  const pink = await page.evaluate(() => { const h = [...document.querySelectorAll<HTMLElement>('[data-qc169="heads"]')].find((e) => e.getBoundingClientRect().width > 0); return h ? getComputedStyle(h).backgroundColor : ""; });
  const cardBox = () => page.evaluate(() => { const v = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0); const r = (v('[data-qc151="birds-card"]') ?? v('[data-qc169="card"]'))!.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width }; });
  const listCard = await cardBox();
  await page.evaluate(() => { const p = document.querySelector<HTMLElement>('[data-qc151="page"]')?.closest<HTMLElement>(".wpg-scroll"); if (p) p.scrollTop = 0; }); await page.waitForTimeout(300);
  await page.addStyleTag({ content: `/*${KILL_MOTION_ID}*/${KILL_MOTION}` });
  Object.assign(listCard, await cardBox());
  await A.birds(page);
  if (MUT) await page.addStyleTag({ content: CSS_MUT[MUT][0] });
  await park(page);
  const birdsCard = await cardBox();
  L.data.card = { listCard, birdsCard };
  for (const k of ["l", "r", "t", "w"] as const) L.check("V14-1", `card ${k} = the List's`, Math.abs(birdsCard[k] - listCard[k]) <= 1, { birds: birdsCard[k], list: listCard[k] });

  /* V14-0 */
  const piles: Record<string, number> = {};
  for (const v of Object.values(list)) piles[v.pile] = (piles[v.pile] ?? 0) + 1;
  const ids = await page.locator('[data-dbw="row"]').evaluateAll((rs) => rs.map((r) => (r as HTMLElement).dataset.id!));
  L.data.population = { piles, rows: ids.length };
  L.check("V14-0", "at least 25 queries, the List's own", ids.length >= 25 && ids.length === Object.keys(list).length, { birds: ids.length, list: Object.keys(list).length });
  for (const k of ["offer", "req", "nudge", "close", "nodate", "window", "closed"]) L.check("V14-0", k, (piles[k] ?? 0) > 0, piles[k]);

  /* V14-5 — the opening view */
  const m0 = await meta(page), chart = m0.cw - m0.nc;
  L.data.opening = { days: +(chart / m0.ppd).toFixed(1), todayAt: +((m0.tx - m0.sl - m0.nc) / chart).toFixed(3), before: +((m0.tx - m0.sl - m0.nc) / m0.ppd / 7).toFixed(1), after: +((m0.sl + m0.cw - m0.tx) / m0.ppd / 7).toFixed(1), z: m0.z };
  L.check("V14-5", "about 12 weeks across the chart", Math.abs(chart / m0.ppd - 84) <= 2, L.data.opening);
  L.check("V14-5", "today at about 72%", Math.abs((m0.tx - m0.sl - m0.nc) / chart - 0.72) <= 0.015, L.data.opening);

  /* per zoom: the words, the marks, nothing past today, month labels */
  const words = () => page.evaluate(() => {
    const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, sr = sc.getBoundingClientRect(), nc = +document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.dataset.nc!;
    const tl = document.querySelector<HTMLElement>('[data-dbw="today-line"]')!.getBoundingClientRect(), tx = tl.left + 1;
    return [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')].map((r) => {
      const w = r.querySelector<HTMLElement>('[data-dbw="words"]');
      if (!w) return { id: r.dataset.id!, t: null as string | null, out: "", l: 0, r: 0, cs: "", z: "", under: [], clear: [], past: 0, size: "", due: r.dataset.due ?? "", closed: r.dataset.closed === "1", offScreen: false, bar: 0, ts: "" };
      const b = w.getBoundingClientRect(), c = getComputedStyle(w), bars = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].map((x) => x.getBoundingClientRect());
      const ms = [...r.querySelectorAll<HTMLElement>('[data-dbw="evmark"], [data-dbw="due-mark"]')].map((m) => { const q = m.getBoundingClientRect(); return { over: q.right > b.left && q.left < b.right, near: q.right > b.left - 4.5 && q.left < b.right + 4.5, op: +getComputedStyle(m).opacity }; });
      const offer = !!r.querySelector('[data-dbw="bar"][data-st="Offer"]'), due = r.dataset.due === "" ? null : Number(r.dataset.due);
      /* v1.4.2: an offer runs on in ink to its answer-by date (only past it is it a past-date row); a nudged query waits on
         the date its nudge gave, so one whose bar runs on ahead is not past its date */
      const offerPast = !!r.querySelector('[data-dbw="bar"][data-k="opast"]'), ahead = !!r.querySelector('[data-dbw="bar"][data-k="ahead"]');
      const pastRow = r.dataset.closed !== "1" && (offerPast || (!offer && due != null && due < 0 && !ahead));
      return { id: r.dataset.id!, inv: w.classList.contains("inv") && w.dataset.out === "in", t: w.textContent, out: w.dataset.out ?? "", l: b.left - sr.left - nc, r: sr.left + sc.clientWidth - b.right, cs: c.color, z: c.zIndex, size: c.fontSize, ts: c.textShadow, fam: c.fontFamily,
        under: ms.filter((m) => m.over).map((m) => m.op), clear: ms.filter((m) => !m.near).map((m) => m.op), due: r.dataset.due ?? "", closed: r.dataset.closed === "1", pastRow,
        past: pastRow ? Math.max(0, ...bars.map((x) => x.right - tx)) : 0,
        /* a past-date query's words right of today: only after a bar that ends at today */
        wordsPast: pastRow && b.right > tx + 0.5 ? (w.dataset.out === "after" ? "after" : "over") : "",
        bar: bars.length, offScreen: !bars.some((x) => x.right > sr.left + nc && x.left < sr.right) };
    });
  });
  const look = async (tag: string) => {
    const ws = await words();
    const n = { in: 0, before: 0, after: 0 } as Record<string, number>;
    for (const w of ws) n[w.out] = (n[w.out] ?? 0) + 1;
    const ten = ws.slice(0, 8).concat(ws.slice(-2)).map((w) => ({ id: w.id, bar: w.t, list: list[w.id]?.next }));
    L.data[`words-${tag}`] = { n, ten, m: await meta(page) };
    L.check("V14-2", `${tag}: every bar's words are the List's Next cell's first line, exactly`, ws.length === ids.length && ws.every((w) => w.t != null && w.t === list[w.id]?.next), ws.filter((w) => w.t !== list[w.id]?.next).slice(0, 4).map((w) => ({ bar: w.t, list: list[w.id]?.next })));
    L.check("V14-2", `${tag}: typewriter 15px, a halo, above the today line`, ws.every((w) => w.size === "15px" && /Special Elite/.test((w as { fam?: string }).fam ?? "") && ((w as { inv?: boolean }).inv ? w.ts === "none" : /255, 255, 255/.test(w.ts)) && w.z === "2"), ws.find((w) => !((w as { inv?: boolean }).inv ? w.ts === "none" : /255, 255, 255/.test(w.ts))));
    L.check("V14-2", `${tag}: ink inside the bar, body colour outside`, ws.every((w) => w.cs === (w.out === "in" ? ((w as { inv?: boolean }).inv ? "rgb(255, 255, 255)" : "rgb(28, 19, 15)") : "rgb(74, 79, 90)")), ws.find((w) => w.cs !== (w.out === "in" ? ((w as { inv?: boolean }).inv ? "rgb(255, 255, 255)" : "rgb(28, 19, 15)") : "rgb(74, 79, 90)")));
    const vis = ws.filter((w) => !w.offScreen);
    L.check("V14-2", `${tag}: none under the column, none off the right`, vis.every((w) => w.l >= 15.5 && (w.r >= 15.5 || w.out === "after")), vis.filter((w) => !(w.l >= 15.5 && (w.r >= 15.5 || w.out === "after"))).slice(0, 3));
    L.check("V14-2", `${tag}: every mark under the words is at .14 or less, every other at full strength`, ws.every((w) => w.under.every((o) => o <= 0.14) && (w.closed || w.clear.every((o) => o === 1))), ws.filter((w) => w.under.some((o) => o > 0.14)).slice(0, 3));
    const pr = ws.filter((w) => (w as { pastRow?: boolean }).pastRow);
    L.check("V14-6", `${tag}: no bar of a past-date query right of today`, pr.length >= 10 && pr.every((w) => w.past <= 0.5), pr.filter((w) => w.past > 0.5).slice(0, 4).map((w) => [w.id, w.past]));
    /* words may sit right of today only after a bar that ends there — or over the today line from a bar they run inside */
    L.check("V14-6", `${tag}: their words sit right of today only after their bar`, pr.every((w) => (w as { wordsPast?: string }).wordsPast !== "over"), pr.filter((w) => (w as { wordsPast?: string }).wordsPast === "over").slice(0, 3).map((w) => [w.id, w.t, w.out]));
    L.check("V14-6", `${tag}: no figure after today`, (await page.locator('[data-dbw="figure"]').count()) === 0);
    const mo = await page.evaluate(() => {
      const sr = document.querySelector('[data-dbw="scroll"]')!.getBoundingClientRect(), nc = +document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.dataset.nc!;
      const ls = [...document.querySelectorAll<HTMLElement>('[data-dbw="rm"]')].filter((m) => m.textContent && getComputedStyle(m).visibility === "visible").map((m) => { const r = m.getBoundingClientRect(); return { t: m.textContent, k: m.dataset.k, l: r.left - sr.left - nc, r: r.right - sr.left - nc }; });
      const mon = ls.filter((x) => x.k === "month").sort((a, b) => a.l - b.l);
      return { n: ls.length, cut: ls.filter((x) => x.l < 0).map((x) => x.t), hits: mon.slice(1).filter((m, i) => m.l < mon[i].r + 2).map((m) => m.t) };
    });
    L.check("V14-1", `${tag}: no ruler label is cut by the column`, mo.n > 0 && mo.cut.length === 0, mo);
    L.check("V14-9", `${tag}: no month label runs into the next`, mo.hits.length === 0, mo);
  };

  /* V14-1 — the column: its box, and that nothing of the chart is drawn over it, pixel for pixel, at four scroll positions */
  const column = async (tag: string) => {
    await park(page);
    const c = await page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, sr = sc.getBoundingClientRect();
      const cells = [...sc.querySelectorAll<HTMLElement>('[data-dbw="who"]')].map((w) => { const r = w.getBoundingClientRect(), b = w.querySelector("b")!, s = w.querySelector("small"), d = w.querySelector<HTMLElement>('[data-dbw="disc"]')!, cs = getComputedStyle(b), ss = s && getComputedStyle(s);
        return { l: +(r.left - sr.left).toFixed(2), w: +r.width.toFixed(2), disc: d.getBoundingClientRect().width, svg: !!d.querySelector("svg"), name: `${cs.fontWeight} ${cs.fontSize}`, agency: ss ? `${ss.fontStyle} ${ss.fontSize}` : "", shadow: getComputedStyle(w).boxShadow, fits: b.getBoundingClientRect().right <= r.right && b.getBoundingClientRect().bottom <= r.bottom && (!s || s.getBoundingClientRect().bottom <= r.bottom) }; });
      const h = document.querySelector<HTMLElement>('[data-dbw="agent-head"]')!, hr = h.getBoundingClientRect(), hc = getComputedStyle(h), rows = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')];
      return { cells: cells.length, l: [...new Set(cells.map((x) => x.l))], w: [...new Set(cells.map((x) => x.w))], disc: [...new Set(cells.map((x) => x.disc))], svg: cells.every((x) => x.svg), name: [...new Set(cells.map((x) => x.name))], agency: [...new Set(cells.map((x) => x.agency))], fits: cells.filter((x) => !x.fits).length, sh: cells[0].shadow,
        head: { t: h.textContent, l: hr.left - sr.left, w: hr.width, bg: hc.backgroundColor, font: `${hc.fontSize} ${hc.fontFamily}`, rule: hc.boxShadow }, hair: getComputedStyle(rows[0]).borderBottom,
        box: { x: sr.left, y: sr.top, width: hr.width, height: Math.min(sc.clientHeight, innerHeight - sr.top) }, sl: sc.scrollLeft };
    });
    /* a heading's hairline starts 16px in at scroll 0, as built: it alone is out of this comparison */
    const st = await page.addStyleTag({ content: '[data-dbw="group"]::after, [data-dbw="pile"]::after { display: none !important; } [data-dbw="today-edge"], [data-dbw="fit"], .dbw-zl { display: none !important; }' });
    const png = await page.screenshot({ clip: c.box });
    await st.evaluate((e) => (e as Element).remove());
    return { c, png, tag };
  };
  const want = birdsCard.w < 860 ? 200 : 250;
  const columnAt = async (tag: string) => {
    const at = (await meta(page)), max = at.sw - at.cw, start = at.sl, base = await column(tag);
    L.data[`column-${tag}`] = base.c;
    const c = base.c;
    L.check("V14-1", `${tag}: ${want}px wide, at the card's left, on every row`, c.w.length === 1 && c.w[0] === want && c.l.length === 1 && Math.abs(c.l[0]) <= 0.5 && c.cells === ids.length, c);
    L.check("V14-1", `${tag}: disc 32 with a glyph, name 600 16px, agency italic 14px, both inside the cell`, c.disc.join() === "32" && c.svg && c.name.join() === "600 16px" && c.agency.join() === "italic 14px" && c.fits === 0, c);
    L.check("V14-1", `${tag}: "Agent" over it, typewriter 15px on the List header's pink`, c.head.t === "Agent" && Math.abs(c.head.l) <= 0.5 && c.head.w === want && c.head.bg === pink && /^15px.*Special Elite/.test(c.head.font), { head: c.head, pink });
    L.check("V14-1", `${tag}: a hairline between rows, a 1px rule on the right`, /^1px solid/.test(c.hair) && /-1px 0px 0px 0px inset/.test(c.sh), { hair: c.hair, sh: c.sh });
    const seen: string[] = [];
    if (max > 1) for (const x of [0, Math.min(max, start > 600 ? start - 600 : start + 600), max]) {
      await setLeft(page, x);
      const n = await column(tag);
      seen.push(`${Math.round(n.c.sl)}:${n.png.equals(base.png) ? "same" : "DIFFERENT"}`);
      if (!n.png.equals(base.png)) { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/col-${tag}-${vp.width}-a.png`, base.png); writeFileSync(`${DIR}/ledger/col-${tag}-${vp.width}-b.png`, n.png); }
    }
    await setLeft(page, start);
    L.data[`columnPixels-${tag}`] = seen;
    L.check("V14-1", `${tag}: its pixels are identical at every scroll (nothing is drawn over it)`, seen.every((s) => s.endsWith("same")), seen);
  };
  await look("arrival"); await columnAt("arrival");
  /* this mutation buries the column, so the clicks after here could not reach it */
  if (MUT === "lowcol") { L.done(0); return; }
  /* a 600px sideways drag */
  {
    const b = (await page.locator('[data-dbw="scroll"]').boundingBox())!, s0 = await meta(page), c0 = await column("drag");
    /* a background point: between two rows' bars, in the last heading-free gap under a row's bar */
    const y = await page.evaluate(() => { const sr = document.querySelector('[data-dbw="scroll"]')!.getBoundingClientRect(); const r = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].find((x) => x.getBoundingClientRect().top > sr.top + 90)!.getBoundingClientRect(); return r.bottom - 4; });
    await page.mouse.move(b.x + 270, y); await page.mouse.down(); await page.mouse.move(b.x + 400, y, { steps: 4 }); await page.mouse.move(b.x + 270 + 600, y, { steps: 6 }); await page.mouse.up();
    await page.waitForTimeout(200);
    const s1 = await meta(page), c1 = await column("drag");
    L.data.drag = { from: s0.sl, to: s1.sl, l0: c0.c.l, l1: c1.c.l };
    L.check("V14-1", "a 600px drag pans the chart 600px and leaves the column where it was", Math.abs(s0.sl - s1.sl - Math.min(600, s0.sl)) <= 2 && c1.c.l.join() === c0.c.l.join(), L.data.drag);
    L.check("V14-8", "a drag opens nothing", await page.locator('[data-dbw="peek"]').isHidden());
  }
  await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(700);

  /* V14-7 — fit all */
  await key(page, "Digit0"); await page.waitForTimeout(300); await park(page);
  const fit = await page.evaluate(() => {
    const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, d = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.dataset, l = sc.getBoundingClientRect().left + Number(d.nc);
    const o = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')].map((r) => { const ps = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].filter((b) => b.getBoundingClientRect().width > 0).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left); return { dx: ps[0].getBoundingClientRect().left - l, round: parseFloat(getComputedStyle(ps[0]).borderTopLeftRadius) > 0, h: ps[0].getBoundingClientRect().height }; });
    return { n: o.length, min: +Math.min(...o.map((x) => x.dx)).toFixed(2), square: o.filter((x) => !x.round).length, h: [...new Set(o.map((x) => x.h))], sw: sc.scrollWidth, cw: sc.clientWidth, see: document.querySelector<HTMLElement>('[data-dbw="fit"]')!.hidden };
  });
  L.data.fit = fit;
  L.check("V14-7", "fit all: every start ≥ 24px right of the column, rounded, no sideways scroll", fit.min >= 23.5 && fit.square === 0 && fit.sw <= fit.cw, fit);
  L.check("V14-8", "\"See it all\" hides at fit all", fit.see, fit);
  await look("fit"); await columnAt("fit");
  await key(page, "Equal", 2); await look("middle");
  const fades = () => page.evaluate(() => { const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, sr = sc.getBoundingClientRect(); const f = (k: string) => { const e = document.querySelector<HTMLElement>(`[data-dbw="fade-${k}"]`)!, r = e.getBoundingClientRect(); return { op: +getComputedStyle(e).opacity, l: r.left - sr.left, w: r.width, t: r.top - sr.top, r: sr.left + sc.clientWidth - r.right }; }; const t = document.querySelector<HTMLElement>('[data-dbw="today-edge"]')!; return { sl: sc.scrollLeft, more: sc.scrollLeft + sc.clientWidth < sc.scrollWidth - 0.5, l: f("l"), r: f("r"), edge: { hidden: t.hidden, t: t.textContent, l: t.getBoundingClientRect().left - sr.left } }; });
  await key(page, "Equal", 3);
  for (const x of [0, 600, 1e6]) {
    await setLeft(page, x); const f = await fades(); L.data[`fades-${x}`] = f;
    L.check("V14-7", `fades at ${x}: each on only with more off that side; the left at the column's edge, below the ruler`, (f.sl > 0) === (f.l.op === 1) && f.more === (f.r.op === 1) && Math.abs(f.l.l - want) <= 0.5 && f.l.w === 28 && f.l.t === 32 && Math.abs(f.r.r) <= 0.5, f);
    if (x === 1e6) L.check("V14-7", "the \"← Today\" chip sits 10px right of the column", f.edge.hidden || (f.edge.t === "← Today" && Math.abs(f.edge.l - want - 10) <= 0.5), f.edge);
    if (x === 0) L.check("V14-7", "\"Today →\" with today off the right", !f.edge.hidden && f.edge.t === "Today →", f.edge);
  }
  await key(page, "Equal", 6);
  await setLeft(page, 1e6);
  { const f = await fades(); L.data.todayLeft = f.edge; L.check("V14-7", "zoomed close with today off the left: the chip, 10px right of the column", !f.edge.hidden && f.edge.t === "← Today" && Math.abs(f.edge.l - want - 10) <= 0.5, f.edge); }
  await columnAt("today-under");
  await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(700);
  await look("close"); await columnAt("close");
  await setLeft(page, Math.max(0, (await meta(page)).sl - 260)); await look("close-panned");
  { const ws = (await words()).filter((w) => w.out === "in" && !w.offScreen); L.data.slid = ws.map((w) => +w.l.toFixed(1)).sort((a, b) => a - b).slice(0, 6);
    L.check("V14-2", "sliding words sit 30px inside the chart (16 + 14)", ws.some((w) => Math.abs(w.l - 30) <= 0.6) && ws.every((w) => w.l >= 29.4), L.data.slid); }
  await key(page, "Minus", 4); await look("middle-after-close");

  /* V14-9 — the dates bar, cursor chip and the column */
  await key(page, "Equal", 4); await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(700);
  const sb = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
  const chip = async (x: number) => { await page.mouse.move(sb.x + x, sb.y + 160); await page.waitForTimeout(120); return page.evaluate(() => { const c = document.querySelector<HTMLElement>('[data-dbw="cursor-chip"]')!, l = document.querySelector<HTMLElement>('[data-dbw="cursor-line"]')!, r = c.getBoundingClientRect(), sr = document.querySelector('[data-dbw="scroll"]')!.getBoundingClientRect(); return { hidden: c.hidden, line: l.hidden, l: r.left - sr.left }; }); };
  const over = await chip(want / 2), on = await chip(want + 200), edge = await chip(want + 4);
  L.data.chip = { over, on, edge };
  L.check("V14-9", "the cursor date ignores the column", over.hidden && over.line && !on.hidden, { over, on });
  L.check("V14-9", "and its chip stays clear of it", edge.hidden || edge.l >= want, edge);
  await park(page);
  const ruler = await page.evaluate(() => { const r = document.querySelector<HTMLElement>('[data-dbw="ruler"]')!, cs = getComputedStyle(r); return { bg: cs.backgroundColor, bb: cs.borderBottomWidth, labels: [...new Set([...r.querySelectorAll<HTMLElement>('[data-dbw="rm"]')].map((m) => `${m.dataset.k} ${getComputedStyle(m).color}`))], ticks: [...new Set([...r.querySelectorAll<HTMLElement>(".dbw-rk:not(.m)")].map((t) => getComputedStyle(t).backgroundColor))] }; });
  L.data.ruler = { ...ruler, pink };
  L.check("V14-9", "the List header's pink, no hairline, labels in ink, ticks at 22%", ruler.bg === pink && ruler.bb === "0px" && ruler.labels.length >= 2 && ruler.labels.every((l) => l.endsWith("rgb(28, 19, 15)")) && ruler.ticks.join() === "rgba(28, 19, 15, 0.22)", ruler);

  /* V14-8 — Ctrl + scroll keeps the day under the cursor */
  for (const k of [0.45, 0.85]) {
    await key(page, "Digit0"); await page.waitForTimeout(250);
    const a = await meta(page), x = Math.round(want + (a.cw - want) * k), d = (m: typeof a) => (x + m.sl - m.nc - m.gut) / m.ppd + m.d0;
    await page.mouse.move(sb.x + x, sb.y + 160); await page.keyboard.down("Control");
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(60); }
    await page.keyboard.up("Control"); await page.waitForTimeout(400);
    const b = await meta(page);
    L.check("V14-8", `Ctrl + scroll at ${k}: zooms, and keeps the day under the cursor`, b.z > a.z * 1.2 && Math.abs(d(b) - d(a)) <= 1, { a: d(a), b: d(b), z: b.z });
  }

  /* V14-3 — hover, from a bar and from the name */
  await key(page, "Digit0"); await key(page, "Equal", 2); await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(700);
  await page.evaluate(() => document.querySelector('[data-dbw="sheet"]')!.scrollIntoView({ block: "nearest", behavior: "instant" })); await park(page);
  const pick = await page.evaluate(() => {
    const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, sr = sc.getBoundingClientRect(), nc = +document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.dataset.nc!;
    for (const r of sc.querySelectorAll<HTMLElement>('[data-dbw="row"][data-closed="0"]')) {
      const q = r.getBoundingClientRect(); if (q.top < sr.top + 100 || q.bottom > Math.min(sr.bottom, innerHeight) - 30 || !r.querySelector('[data-dbw="evmark"], [data-dbw="due-mark"]')) continue;
      for (const b of r.querySelectorAll<HTMLElement>('[data-dbw="bar"]')) { const x0 = Math.max(b.getBoundingClientRect().left, sr.left + nc + 6), x1 = Math.min(b.getBoundingClientRect().right, sr.right - 20), x = (x0 + x1) / 2, y = q.top + q.height / 2; if (x1 - x0 > 30 && (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('[data-dbw="row"]') === r) return { id: r.dataset.id!, x, y, nx: sr.left + 90 }; }
    }
    return null;
  });
  L.check("V14-3", "a row to point at", !!pick);
  if (pick) {
    const other = ids[(ids.indexOf(pick.id) + 1) % ids.length];
    const read = (id: string) => page.locator(ROW(id)).evaluate((r) => ({ bg: getComputedStyle(r).backgroundColor, op: getComputedStyle(r).opacity, nc: getComputedStyle(r.querySelector('[data-dbw="who"]')!).backgroundColor, sh: getComputedStyle(r.querySelector('[data-dbw="who"]')!).boxShadow,
      parts: [...r.querySelector('[data-dbw="track"]')!.children].map((c) => ({ k: (c as HTMLElement).dataset.dbw, top: c.getBoundingClientRect().top, op: getComputedStyle(c).opacity, f: getComputedStyle(c).filter })) }));
    const rest = await read(pick.id), rest2 = await read(other);
    for (const [how, x] of [["bar", pick.x], ["name", pick.nx]] as const) {
      await page.mouse.move(x, pick.y); await page.waitForTimeout(350);
      const h = await read(pick.id), o = await read(other);
      const moved = h.parts.filter((p) => p.k !== "hit").map((p, i) => +(p.top - rest.parts.filter((q) => q.k !== "hit")[i].top).toFixed(2));
      L.data[`hover-${how}`] = { bg: h.bg, sh: h.sh, moved, shadow: h.parts.find((p) => p.k === "shadow") };
      L.check("V14-3", `${how}: the row and its name take the blush`, h.bg === "rgb(251, 244, 241)" && h.nc === h.bg, h.bg);
      L.check("V14-3", `${how}: a 3px rust edge on the name's left`, /rgb\(162, 69, 42\) 3px 0px 0px 0px inset/.test(h.sh), h.sh);
      L.check("V14-3", `${how}: the bar lifts 2px, shadow and all`, moved.every((d) => Math.abs(d + 2) <= 0.25) && h.parts.find((p) => p.k === "shadow")?.op === "1" && h.parts.filter((p) => p.k === "bar").every((p) => p.f === "brightness(1.02) saturate(1.08)"), L.data[`hover-${how}`]);
      L.check("V14-3", `${how}: no other row changes`, JSON.stringify(o) === JSON.stringify(rest2) && o.op === "1", "");
      await park(page);
    }
    /* the lifted bar's ground: still held, and it opens */
    const g = await page.locator(ROW(pick.id)).evaluate((r) => { const e = r.querySelector<HTMLElement>('[data-dbw="hit"]')!.getBoundingClientRect(); return { b: e.bottom }; });
    await page.mouse.move(pick.x, pick.y); await page.waitForTimeout(120); await page.mouse.move(pick.x, g.b - 1); await page.waitForTimeout(150);
    L.check("V14-3", "in the lifted bar's bottom 1px it stays lifted", await page.locator(ROW(pick.id)).evaluate((r) => r.classList.contains("hov")));
    await park(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.mouse.move(pick.nx, pick.y); await page.waitForTimeout(250);
    const calm = await read(pick.id);
    L.check("V14-3", "reduced motion: the colours show, nothing moves", calm.bg === "rgb(251, 244, 241)" && calm.parts.every((p, i) => Math.abs(p.top - rest.parts[i].top) <= 0.25), calm.bg);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await park(page);
    /* the background: no hover, no card; a click on the name or a bar opens it; a drag from the name pans and opens nothing */
    const bg = await page.locator(ROW(pick.id)).evaluate((r) => ({ y: r.getBoundingClientRect().bottom - 4 }));
    await page.mouse.move(pick.x, bg.y); await page.waitForTimeout(120);
    L.check("V14-8", "the background neither hovers nor opens", !(await page.locator(ROW(pick.id)).evaluate((r) => r.classList.contains("hov"))));
    await page.mouse.click(pick.x, bg.y); await page.waitForTimeout(150);
    L.check("V14-8", "a click on the background opens nothing", await page.locator('[data-dbw="peek"]').isHidden());
    const l0 = (await meta(page)).sl;
    await page.mouse.move(pick.nx, pick.y); await page.mouse.down(); await page.mouse.move(pick.nx + 60, pick.y, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(200);
    L.check("V14-8", "a drag from the name pans and opens nothing", Math.abs(l0 - (await meta(page)).sl - 60) <= 2 && (await page.locator('[data-dbw="peek"]').isHidden()), { l0, l1: (await meta(page)).sl });
    await setLeft(page, l0);
    for (const [how, x] of [["bar", pick.x], ["name", pick.nx]] as const) {
      await page.mouse.click(x, pick.y); await page.waitForTimeout(300);
      L.check("V14-8", `a click on the ${how} opens its card`, (await page.locator('[data-dbw="peek"]').getAttribute("data-id", { timeout: 1500 }).catch(() => null)) === pick.id);
      await park(page);
      const s = await read(pick.id);
      L.check("V14-3", `${how}: the row keeps the look while its card is open`, s.bg === "rgb(251, 244, 241)" && /rgb\(162, 69, 42\) 3px/.test(s.sh), s.bg);
      if (how === "bar") await page.keyboard.press("Escape"); else await page.locator('[data-dbw="peek-close"]').click();
      await page.waitForTimeout(200);
      L.check("V14-4", how === "bar" ? "Escape closes it" : "✕ closes it", await page.locator('[data-dbw="peek"]').isHidden());
    }
  }

  /* V14-10 — contrast: the words' ink on every colour under them in a bar (hatching's two colours both), body on white */
  const under = await page.evaluate(() => {
    const out = new Set<string>();
    for (const w of document.querySelectorAll<HTMLElement>('[data-dbw="words"][data-out="in"]')) { const b = w.getBoundingClientRect(); for (const p of w.parentElement!.querySelectorAll<HTMLElement>('[data-dbw="bar"]')) { const r = p.getBoundingClientRect(); if (r.right > b.left && r.left < b.right) { const c = getComputedStyle(p); for (const m of `${c.backgroundColor} ${c.backgroundImage}`.match(/rgba?\([^)]*\)|color\(srgb [^)]*\)/g) ?? []) out.add(m); } } }
    return [...out];
  });
  const rgb = (s: string): number[] => (s.startsWith("color(") ? s.match(/[\d.]+/g)!.slice(0, 3).map((x) => Number(x) * 255) : s.startsWith("#") ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g)!.map(Number));
  const lum = (c: number[]) => c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
  const solid = under.filter((c) => !/, 0\)$/.test(c));
  const cr = solid.map((c) => [c, ratio("#1c130f", c)] as const);
  const bands = Object.entries(STAGE_COLOURS).filter(([k]) => k !== "offer").flatMap(([k, v]) => [[k, ratio("#1c130f", v.band)], [`${k} requested`, ratio("#1c130f", v.bandRequested)]] as const);
  L.data.contrast = { rendered: cr, bands, body: ratio("#4a4f5a", "#ffffff"), hatch: ratio("#1c130f", "#ffffff") };
  L.check("V14-10", "ink on every colour under the words ≥ 4.5 (an offer's navy is never under them)", cr.length >= 4 && cr.every(([, r]) => r >= 4.5), cr.filter(([, r]) => r < 4.5));
  L.check("V14-10", "ink on every band, and body on white", bands.every(([, r]) => (r as number) >= 4.5) && ratio("#4a4f5a", "#ffffff") >= 4.5, bands);

  /* V14-4 — the card, one query in each state: the sentence, the button, its journey, the link */
  const openCard = async (id: string) => {
    if (!(await page.locator('[data-dbw="sheet"]').isVisible().catch(() => false))) return false;
    await page.locator(ROW(id)).evaluate((r) => { const sc = r.closest<HTMLElement>('[data-dbw="scroll"]')!; sc.scrollTop = Math.max(0, (r as HTMLElement).offsetTop - 160); });
    await page.locator(ROW(id)).evaluate((r) => r.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(300);
    const b = (await page.locator(`${ROW(id)} [data-dbw="who"]`).boundingBox())!;
    await page.mouse.click(b.x + 120, b.y + b.height / 2); await page.waitForTimeout(300);
    return (await page.locator('[data-dbw="peek"]').getAttribute("data-id", { timeout: 1500 }).catch(() => null)) === id;
  };
  const back = async () => { await page.goto("/queries?" + Date.now()); await page.locator("[data-qc172='row'], [data-qc153='fold'], [data-dbw='row']").first().waitFor({ timeout: 40_000 }); await page.waitForTimeout(1200); if (!(await page.locator('[data-dbw="sheet"]').isVisible())) await A.birds(page); else await page.waitForTimeout(900); };
  const SAY: Record<string, [RegExp, string | null]> = {
    req: [/^(Partial|Full) requested on \d+ [A-Z]\w+( \d{4})?\. Send it by \d+ [A-Z]\w+( \d{4})?, (in (1 day|\d+ days|\d+ wks)|today|(1 day|\d+ days|\d+ wks) ago)\.$/, "Mark (partial|full) sent"],
    offer: [/^Offer received on \d+ [A-Z]\w+\. Answer the offer, and tell the others\.$/, "Answer the offer"],
    window: [/^(Queried|Partial sent|Full sent) on \d+ [A-Z]\w+\. (Expect a reply by \d+ [A-Z]\w+( \d{4})?, (in (1 day|\d+ days|\d+ wks)|today)|Reply was due \d+ [A-Z]\w+, (1 day|\d+ days) over)\.( [A-Z][^.]+\.)?$/, "Record a response"],
    nudge: [/^(Queried|Partial sent|Full sent) on \d+ [A-Z]\w+\. Their reply was due \d+ [A-Z]\w+, (\d+ days|\d+ wks) over\.$/, "Log a nudge"],
    close: [/^(Queried|Partial sent|Full sent) on \d+ [A-Z]\w+\. (Their reply was due \d+ [A-Z]\w+(, [^.]+)?\. |No reply in [^.]+\. )?Gone quiet: (nudge or close it|close it)\.$/, "Nudge or close|Close it"],
    nodate: [/^Queried on \d+ [A-Z]\w+\. No reply date set, so we can’t tell you when to nudge\.$/, "Add a reply date"],
    closed: [/^(Passed|Closed with no reply) on \d+ [A-Z]\w+, after \d+ days\.$/, null],
  };
  const cards: Record<string, unknown> = {};
  for (const [k, [re, btn]] of Object.entries(SAY)) {
    const id = ids.find((x) => list[x]?.pile === k)!;
    const ok = await openCard(id);
    L.check("V14-4", `${k}: its name opens the card`, ok, id);
    if (!ok) continue;
    const c = await page.locator('[data-dbw="peek"]').evaluate((p) => { const b = p.querySelector("[data-dbw='peek-act']"), o = p.querySelector("[data-dbw='peek-open']")!, n = p.querySelector(".dbw-ph b")!, d = p.querySelector<HTMLElement>('[data-dbw="disc"]')!, sh = document.querySelector('[data-dbw="sheet"]')!.getBoundingClientRect(), r = p.getBoundingClientRect(); const cs = getComputedStyle(n); return { k: (p as HTMLElement).dataset.k, lead: p.querySelector("[data-dbw='peek-lead']")?.textContent ?? "", bold: [...p.querySelectorAll("[data-dbw='peek-lead'] b")].map((x) => x.textContent), act: b?.textContent ?? null, mode: (b as HTMLElement | null)?.dataset.mode ?? null, open: o.textContent, openPill: o.classList.contains("dbw-cta"), disc: d.getBoundingClientRect().width, name: `${cs.fontWeight} ${cs.fontSize}`, agency: getComputedStyle(p.querySelector(".dbw-ph small")!).fontStyle, inside: r.left >= sh.left && r.right <= sh.right && r.top >= sh.top && r.bottom <= sh.bottom && r.bottom <= innerHeight, steps: p.querySelectorAll("li").length, over: p.scrollWidth - p.clientWidth }; });
    cards[k] = c;
    L.check("V14-4", `${k}: the sentence`, c.k === k && re.test(c.lead), c.lead);
    L.check("V14-4", `${k}: ${btn ? "its one key phrase is bold" : "no bold"}`, c.bold.length === (btn ? 1 : 0), c.bold);
    L.check("V14-4", `${k}: the button`, btn ? new RegExp(`^(${btn})$`).test(c.act ?? "") && !c.openPill : c.act === null && c.openPill, { act: c.act, open: c.open });
    L.check("V14-4", `${k}: disc 36, name 600 19px, agency italic, inside the card and the window, no timeline`, c.disc === 36 && c.name === "600 19px" && c.agency === "italic" && c.inside && c.steps === 0 && c.open === "Open query card" && c.over <= 0, c);
    if (k === "req" || k === "window" || k === "closed") await page.screenshot({ path: `${DIR}/card-${k}-${vp.width}.png` });
    if (btn) {
      await page.evaluate(() => { (window as unknown as { __saJourneys: unknown[] }).__saJourneys = []; });
      await page.locator('[data-dbw="peek-act"]').click(); await page.waitForTimeout(2200);
      const went = await page.evaluate(() => ({ spy: (window as unknown as { __saJourneys?: Record<string, unknown>[] }).__saJourneys ?? [], url: location.search + location.hash, composer: document.querySelector<HTMLElement>("[data-qc1522='composer']")?.dataset.j ?? (document.querySelector("[data-qc1522='composer']") ? "yes" : null), card: [...document.querySelectorAll<HTMLElement>("[data-qc152='card']")].some((e) => e.getBoundingClientRect().width > 0), dlg: [...document.querySelectorAll<HTMLElement>('[role="dialog"], aside')].filter((e) => e.getBoundingClientRect().width > 200 && !e.closest('[data-dbw="sheet"]')).map((e) => (e.innerText ?? "").replace(/\s+/g, " ").slice(0, 700)) }));
      (cards[k] as Record<string, unknown>).went = went;
      const spied = went.spy.some((s) => (s.queryId === id) && ["send", "sent", "close", "offer", "nudge", "resp"].includes(String(s.mode)) && (c.mode === "sent" ? /sen[dt]/.test(String(s.mode)) : s.mode === c.mode));
      const all = `${went.url} ${went.dlg.join(" ")}`;
      L.check("V14-4", `${k}: "${c.act}" opens its journey (${c.mode})`, c.mode === "date" ? /How \w+ works/.test(all) && /Response time/.test(all) : spied || (c.mode === "nudge" && went.card && !!went.composer), went);
      if (vp.width === 1440) await page.screenshot({ path: `${DIR}/journey-${k}.png` });
      await back();
    }
    if (k === "req" || k === "closed") {
      if (k === "req") await openCard(id);
      await page.locator('[data-dbw="peek-open"]').click(); await page.waitForTimeout(1600);
      const got = await page.evaluate(() => ({ url: location.search, card: [...document.querySelectorAll<HTMLElement>("[data-qc152='card']")].some((e) => e.getBoundingClientRect().width > 0) }));
      L.check("V14-4", `${k}: "Open query card" opens the slide-out card`, got.card && got.url.includes(id), got);
      await back();
    }
  }
  L.data.cards = cards;

  /* V14-5 — the 3-query campaign opens at fit all, and the arrival grows only the bars */
  await A.list(page, "week", vp); await A.birds(page);
  const w = await meta(page);
  L.data.week = { ...w, n: await page.locator('[data-dbw="row"]').count() };
  L.check("V14-5", "the 3-query campaign opens at fit all", w.z === 1 && w.sw <= w.cw && (await page.locator('[data-dbw="row"]').count()) === 3, L.data.week);
  await page.locator('[data-qc153="bar"] button[data-v="list"]').click(); await page.waitForTimeout(400);
  await page.evaluate((id) => { for (const s of document.querySelectorAll("style")) if (s.textContent?.includes(id)) s.remove(); localStorage.removeItem("sa.e2e.bw-nolook"); localStorage.setItem("bw3.firstLook", "done"); }, KILL_MOTION_ID);
  await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
  await page.locator('[data-dbw="sheet"][data-arrival="running"]').waitFor({ timeout: 8000 });
  const grow = await page.evaluate(() => ({ tracks: [...document.querySelectorAll<HTMLElement>('[data-dbw="track"]')].filter((t) => t.getAnimations().length > 0).length, cells: [...document.querySelectorAll<HTMLElement>('[data-dbw="who"]')].map((c) => ({ a: c.getAnimations({ subtree: true }).filter((x) => !("transitionProperty" in x)).length, op: getComputedStyle(c).opacity, clip: getComputedStyle(c).clipPath })) }));
  L.data.grow = grow;
  L.check("V14-5", "on arrival the bars grow and the column is simply there", grow.tracks === 3 && grow.cells.length === 3 && grow.cells.every((c) => c.a === 0 && c.op === "1" && c.clip === "none"), grow);
  await page.addStyleTag({ content: `/*${KILL_MOTION_ID}*/${KILL_MOTION}` });
  L.check("V14-0", "no page errors", errs.length === 0, errs.slice(0, 3));
  L.done(90);
});
