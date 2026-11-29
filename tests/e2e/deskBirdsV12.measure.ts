/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.2 — THE LOCKS, measured on the rendered page (design-refs/desktop-birds-eye-world-v6.html),
 * at 1440 × 900 and 1280 × 800 on the emulator's harness campaign, then the phone's wording at 390.
 *
 *   V12-0  the population: ≥ 25 queries, every open group, a past-date, a gone-quiet, a no-date, an offer; a pass with
 *          the panel's Closed part picked
 *   V12-1  the card's edges = the List view's list card's (±1px)
 *   V12-2  no name column at any zoom: each row's first child is its track, flush with the scroller's left edge
 *   V12-3  fit all: bars 16, rows 24, no sideways scroll
 *   V12-4  zoomed to a bar ≥ 21px: every visible row shows its name, inside or just beside its bar
 *   V12-5  zoomed to a bar ≥ 40px: two lines (the agency), stage labels shown, none clipped mid-word
 *   V12-6  panned 300px sideways: every visible name inside the card's visible area
 *   V12-7  a mark under a name's box has opacity ≤ 0.2; a mark clear of it has 1
 *   V12-8  a click on a stage segment opens the peek; a click on the row background opens nothing and closes it; a drag
 *          from a bar pans and opens nothing; the cursor is pointer on bar parts, grab on the background
 *   V12-9  Ctrl + scroll at a point keeps the day under the cursor within ±1 day
 *   V12-10 "See it all" only zoomed in, bottom centre, and it returns to fit all
 *   V12-11 the final wording on desktop, and none of the old words in Birds-eye
 *   V12-12 the phone: the new heading, no old words
 *
 * RED FIRST: `DBW_MUTATE=namecol` puts a 250px sticky name column back in every row (a pseudo-element, so it survives
 * every render); V12-2 must go red under it.
 * `DBW_SHOTS=1` writes the screens to reports/desktop-birds-eye-world-v1-2/.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsV12.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

const DIR = "reports/desktop-birds-eye-world-v1-2";
const MUT = process.env.DBW_MUTATE ?? "";
const SHOTS = process.env.DBW_SHOTS === "1";
const CSS_MUT: Record<string, string> = {
  namecol: '.dbw-row::before { content: ""; flex: none; width: 250px; position: sticky; left: 0; z-index: 6; background: #fff; border-right: 1px solid #ece7df; }',
};
const OLD = [/No reply date yet/, /\bReply by\b/, /\bdays? past\b/, /\bwks past\b/, /\bOffer in\b/, /Waiting, reply by/, /Still to send/,
  /Waiting, no reply date(?! set)/, /No reply date given/, /A pass came in/, /A nudge might help/];

type Row = { lock: string; where: string; ok: boolean; detail: string };
class Ledger {
  rows: Row[] = [];
  data: Record<string, unknown> = {};
  constructor(public part: string) {}
  check(lock: string, where: string, ok: boolean, detail: unknown = "") { this.rows.push({ lock, where, ok: !!ok, detail: (typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 900) }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.part}${MUT ? `.mut-${MUT}` : ""}.json`, JSON.stringify({ rows: this.rows, data: this.data }, null, 1));
    const red = this.rows.filter((r) => !r.ok);
    for (const r of red.slice(0, 40)) console.log(`  ✗ ${r.lock} · ${r.where} — ${r.detail.slice(0, 400)}`);
    console.log(`  ${this.part}${MUT ? ` [mut ${MUT}]` : " [green]"}: ${this.rows.length} readings, ${red.length} red`);
    if (MUT) {
      const own = red.filter((r) => r.lock === "V12-2").length;
      console.log(`  MUTATION ${MUT} → V12-2: ${own} red (${red.length - own} elsewhere)`);
      expect(own, `mutation ${MUT} must turn V12-2 red`).toBeGreaterThan(0);
      return;
    }
    expect(this.rows.length, "fewer readings than the locks need").toBeGreaterThanOrEqual(floor);
    expect(red.map((r) => `${r.lock} · ${r.where} — ${r.detail.slice(0, 400)}`)).toEqual([]);
  }
}

const shot = async (page: Page, name: string, whole = false) => {
  if (!SHOTS) return;
  mkdirSync(DIR, { recursive: true });
  if (whole) await page.screenshot({ path: `${DIR}/${name}${MUT ? `-${MUT}` : ""}.png` });
  else await page.locator('[data-dbw="sheet"]').screenshot({ path: `${DIR}/${name}${MUT ? `-${MUT}` : ""}.png` });
};
const meta = (page: Page) => page.locator('[data-dbw="sheet"]').evaluate((s) => {
  const d = (s as HTMLElement).dataset, sc = s.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
  return { z: +d.z!, zmax: +d.zmax!, rh: +d.rh!, bh: +d.bh!, ppd: +d.ppd!, d0: +d.d0!, gut: +(d.gut ?? 0), tx: +d.tx!, tw: +d.tw!, sl: sc.scrollLeft, st: sc.scrollTop, cw: sc.clientWidth, sw: sc.scrollWidth };
});
/** press "=" (zoom in ×1.6) until the bars are at least `bh` tall */
async function zoomToBar(page: Page, bh: number) {
  await page.locator('[data-dbw="hawk"]').focus(); await page.locator('[data-dbw="hawk"]').evaluate((b) => (b as HTMLElement).blur());
  for (let i = 0; i < 12 && (await meta(page)).bh < bh; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(220); }
  await page.waitForTimeout(250);
  return meta(page);
}
async function fitAll(page: Page) { await page.keyboard.press("Digit0"); await page.waitForTimeout(300); }

/** every visible row's name, read against its bar and the card's visible area */
const readNames = (page: Page) => page.evaluate(() => {
  const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, b = sc.getBoundingClientRect();
  const vis = { l: b.left, r: b.left + sc.clientWidth, t: b.top + 32, bt: b.top + sc.clientHeight };
  const rows = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')].filter((r) => { const rr = r.getBoundingClientRect(); return rr.top >= vis.t && rr.bottom <= vis.bt; });
  return rows.map((r) => {
    const n = r.querySelector<HTMLElement>('[data-dbw="name"]'), tr = r.querySelector<HTMLElement>('[data-dbw="track"]')!.getBoundingClientRect();
    if (!n) return { id: r.dataset.id!, name: false as const };
    const nr = n.getBoundingClientRect(), a = tr.left + Number(n.dataset.a), z = tr.left + Number(n.dataset.b);
    const out = n.dataset.out ?? "";
    const beside = out === "in" ? nr.left >= a - 0.5 && nr.right <= z + 0.5
      : out === "before" ? nr.right <= a + 0.5 && a - nr.right <= 20
      : nr.left >= z - 0.5 && nr.left - Math.max(z, vis.l) <= 20;
    return { id: r.dataset.id!, name: true as const, out, beside, inCard: nr.left >= vis.l - 0.5 && nr.right <= vis.r + 0.5, two: n.classList.contains("two"), agency: !!n.querySelector("small"), l: Math.round(nr.left - vis.l), w: Math.round(nr.width) };
  });
});

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`desktop Birds-eye v1.2 at ${vp.width}`, async ({ page }) => {
    test.setTimeout(300_000);
    const L = new Ledger(String(vp.width));
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.setItem("qh.qc.view150", "list"); } catch { /* */ } });
    await openRoute(page, "/queries", vp);
    await expect(page.locator('[data-qc169="card"]').first()).toBeVisible({ timeout: 30_000 });
    if (CSS_MUT[MUT]) await page.addStyleTag({ content: CSS_MUT[MUT] });
    await page.waitForTimeout(500);
    /* the List's list card, or Birds-eye's card (the fit spec's boxes): the visible one */
    const cardBox = () => page.evaluate(() => {
      const vis = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0) ?? null;
      const c = vis('[data-qc151="birds-card"]') ?? vis('[data-qc169="card"]');
      const r = c!.getBoundingClientRect(); return { l: +r.left.toFixed(2), r: +r.right.toFixed(2), t: +r.top.toFixed(2), w: +r.width.toFixed(2) };
    });
    const list = await cardBox();
    await shot(page, `list-${vp.width}`, true);
    await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
    const sheet = page.locator('[data-dbw="sheet"]');
    await expect(sheet).toBeVisible({ timeout: 15_000 });
    await expect(sheet).toHaveAttribute("data-tw", /\d/, { timeout: 15_000 });
    await page.waitForTimeout(1200);

    /* V12-1 — the card's edges are the list card's */
    const birds = await cardBox();
    L.data.card = { list, birds };
    for (const k of ["l", "r", "t", "w"] as const) L.check("V12-1", `card ${k}`, Math.abs(birds[k] - list[k]) <= 1, `birds ${birds[k]} list ${list[k]}`);
    await shot(page, `birds-${vp.width}`, true);

    /* V12-0 — the population, proved non-zero first */
    const pop = await page.evaluate(() => {
      const q = (s: string) => document.querySelectorAll(s).length;
      return {
        rows: q('[data-dbw="row"]'), groups: [...document.querySelectorAll<HTMLElement>('[data-dbw="group"]')].map((g) => `${g.dataset.g}:${g.dataset.n}`),
        past: q('[data-dbw="due-mark"]'), quiet: q('[data-dbw="bar"][data-k="quiet"]'), nodate: q('[data-dbw="bar"][data-k="nodate"]'),
        offer: q('[data-dbw="bar"][data-st="Offer"]'), n: Number(document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.dataset.n),
      };
    });
    L.data.population = pop;
    L.check("V12-0", "at least 25 queries", pop.rows >= 25, pop.rows);
    L.check("V12-0", "every open group", ["Needs action", "Within their window", "No reply date yet"].every((g) => pop.groups.some((x) => x.startsWith(`${g}:`))), pop.groups);
    for (const k of ["past", "quiet", "nodate", "offer"] as const) L.check("V12-0", k, pop[k] > 0, pop[k]);

    /* V12-2 / V12-3 — fit all: no name column, 16 / 24, no sideways scroll */
    const flush = () => page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, l = sc.getBoundingClientRect().left;
      const rows = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')].slice(0, 40);
      const off = rows.map((r) => { const t = r.querySelector<HTMLElement>('[data-dbw="track"]')!; return { first: r.firstElementChild === t, dx: +(t.getBoundingClientRect().left + sc.scrollLeft - l).toFixed(2) }; });
      return { cols: document.querySelectorAll('[data-dbw="name-col"]').length, bad: off.filter((o) => !o.first || Math.abs(o.dx) > 0.5).slice(0, 4), n: off.length };
    });
    const fitRead = async (tag: string) => {
      const f = await page.evaluate(() => {
        const rows = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].slice(0, 14);
        const pitch = rows.slice(1).map((r, i) => +(r.getBoundingClientRect().top - rows[i].getBoundingClientRect().top).toFixed(2));
        const bars = [...document.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].slice(0, 30).map((b) => +b.getBoundingClientRect().height.toFixed(2));
        const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
        return { pitch: [...new Set(pitch)], bars: [...new Set(bars)], sw: sc.scrollWidth, cw: sc.clientWidth, names: document.querySelectorAll('[data-dbw="name"]').length };
      });
      L.data[`fit-${tag}`] = f;
      L.check("V12-3", `${tag}: bars 16`, f.bars.length === 1 && f.bars[0] === 16, f.bars);
      L.check("V12-3", `${tag}: rows 24 apart (68 across a heading)`, f.pitch.includes(24) && f.pitch.every((p) => p === 24 || p === 68), f.pitch);
      L.check("V12-3", `${tag}: no sideways scroll`, f.sw <= f.cw, f);
    };
    const nc = async (tag: string) => { const f = await flush(); L.data[`flush-${tag}`] = f; L.check("V12-2", `no name column (${tag})`, f.cols === 0 && f.bad.length === 0 && f.n > 0, f); };
    await fitRead("arrival");
    await nc("fit");
    await shot(page, `fit-${vp.width}`);
    L.check("V12-10", "\"See it all\" hidden at fit", await page.locator('[data-dbw="fit"]').isHidden());

    /* V12-11 (desktop) — the heading, at fit */
    const heads = await page.locator('[data-dbw="group"] [data-dbw="fold"]').allInnerTexts();
    L.data.heads = heads;
    L.check("V12-11", "heading \"No reply date set\"", heads.some((h) => /^No reply date set\b/.test(h.trim())), heads);

    /* V12-9 — Ctrl + scroll at a point keeps the day under it (±1 day), twice */
    const sbox = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    const zooms: unknown[] = [];
    for (const k of [0.4, 0.8]) {
      const m0 = await meta(page), x = Math.round(sbox.x + sbox.width * k), y = Math.round(sbox.y + 160);
      const day0 = (x - sbox.x + m0.sl - m0.gut) / m0.ppd + m0.d0;
      await page.mouse.move(x, y);
      await page.keyboard.down("Control");
      for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(60); }
      await page.keyboard.up("Control");
      await page.waitForTimeout(400);
      const m1 = await meta(page), day1 = (x - sbox.x + m1.sl - m1.gut) / m1.ppd + m1.d0;
      zooms.push({ k, z0: m0.z, z1: m1.z, day0: +day0.toFixed(2), day1: +day1.toFixed(2) });
      L.check("V12-9", `Ctrl + scroll at ${Math.round(k * 100)}% zooms in`, m1.z > m0.z * 1.2, { z0: m0.z, z1: m1.z });
      L.check("V12-9", `the day under the cursor stays (${Math.round(k * 100)}%)`, Math.abs(day1 - day0) <= 1, { day0, day1 });
    }
    L.data.ctrlScroll = zooms;
    /* V12-10 — zoomed: "See it all" at the card's bottom centre */
    const fitBtn = page.locator('[data-dbw="fit"]');
    L.check("V12-10", "\"See it all\" shows zoomed in", await fitBtn.isVisible());
    const fb = await page.evaluate(() => {
      const b = document.querySelector<HTMLElement>('[data-dbw="fit"]')!.getBoundingClientRect(), s = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.getBoundingClientRect();
      return { dx: +((b.left + b.width / 2) - (s.left + s.width / 2)).toFixed(2), bottom: +(s.bottom - b.bottom).toFixed(2), text: document.querySelector('[data-dbw="fit"]')!.textContent };
    });
    L.data.seeItAll = fb;
    L.check("V12-10", "\"See it all\" at the bottom centre", Math.abs(fb.dx) <= 1 && fb.bottom > 0 && fb.bottom < 40 && fb.text === "See it all", fb);
    await fitBtn.click();
    await page.waitForTimeout(400);
    L.check("V12-10", "\"See it all\" returns to fit all", (await meta(page)).z === 1 && (await fitBtn.isHidden()), await meta(page));
    await fitRead("after See it all");

    /* V12-4 — one line: zoom until the bars carry names (≥ 21px, < 40) */
    const one = await zoomToBar(page, 21);
    L.data.oneLine = one;
    L.check("V12-4", "a one-line zoom reached", one.bh >= 21 && one.bh < 40, one);
    await nc("one line");
    const n1 = await readNames(page);
    L.data.names1 = n1.slice(0, 50);
    L.check("V12-4", "visible rows read", n1.length >= 6, n1.length);
    L.check("V12-4", "every visible row shows its name", n1.every((n) => n.name), n1.filter((n) => !n.name));
    L.check("V12-4", "each inside or just beside its bar", n1.every((n) => n.name && n.beside), n1.filter((n) => !(n.name && n.beside)).slice(0, 5));
    L.check("V12-4", "one line (no agency)", n1.every((n) => n.name && !n.two && !n.agency), n1.filter((n) => n.name && (n.two || n.agency)).slice(0, 3));
    /* the figures show from zoom 1.15 — read their words here (V12-11) */
    const figs = await page.locator('[data-dbw="figure"]').allTextContents();
    L.data.figures = [...new Set(figs)];
    await shot(page, `one-line-${vp.width}`);

    /* V12-5 — two lines (≥ 40px) */
    const two = await zoomToBar(page, 40);
    L.data.twoLine = two;
    L.check("V12-5", "a two-line zoom reached", two.bh >= 40, two);
    await nc("two lines");
    const n2 = await readNames(page);
    L.check("V12-5", "every visible row shows its name, two lines (the agency)", n2.length > 0 && n2.every((n) => n.name && n.two), n2.filter((n) => !(n.name && n.two)).slice(0, 3));
    L.check("V12-5", "rows with an agency show it", n2.some((n) => n.name && n.agency), n2.length);
    const labels = () => page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, v = sc.getBoundingClientRect();
      const bars = [...sc.querySelectorAll<HTMLElement>('.dbw-bar.two')].filter((b) => { const r = b.getBoundingClientRect(); return r.right > v.left && r.left < v.left + sc.clientWidth && r.top >= v.top + 32 && r.bottom <= v.top + sc.clientHeight; });
      const shown: string[] = [], clipped: string[] = [];
      for (const b of bars) {
        const br = b.getBoundingClientRect(), tight = b.classList.contains("tight");
        for (const t of b.querySelectorAll<HTMLElement>("b, small")) {
          const cs = getComputedStyle(t), hidden = tight || cs.visibility === "hidden" || cs.color === "rgba(0, 0, 0, 0)";
          if (hidden) continue;
          const tr = t.getBoundingClientRect(), inBar = tr.left >= br.left - 0.5 && tr.right <= br.right + 0.5;
          const onScreen = tr.left >= v.left - 0.5 && tr.right <= v.left + sc.clientWidth + 0.5;
          (inBar && onScreen ? shown : clipped).push(t.textContent ?? "");
        }
      }
      return { bars: bars.length, shown, clipped };
    });
    /* v1.3: fit all now reaches back to every start (the harness's oldest query is 2.6 years old), so the first 40px zoom
       is wider in time: zoom on, still two lines, until an "ahead" line fits whole; then bring the widest labelled stage
       piece of a row on screen to the card's left (at the arrival scroll only past-date hatching may be in view) */
    for (let i = 0; i < 6; i++) {
      const m = await meta(page);
      if ((await page.locator('[data-dbw="bar"][data-k="ahead"] small').count()) > 0 || m.z >= m.zmax - 1e-3) break;
      await page.keyboard.press("Equal"); await page.waitForTimeout(250);
    }
    await page.locator('[data-dbw="scroll"]').evaluate((s) => {
      const sc = s as HTMLElement, v = sc.getBoundingClientRect();
      const ps = [...sc.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"].two')].filter((b) => b.querySelector(".dbw-pw") && (() => { const r = b.getBoundingClientRect(); return r.top >= v.top + 32 && r.bottom <= v.top + sc.clientHeight; })());
      const w = ps.sort((x, y) => parseFloat(y.style.width) - parseFloat(x.style.width))[0];
      if (w) sc.scrollLeft = Math.max(0, parseFloat(w.style.left) - 120);
    });
    await page.waitForTimeout(250);
    L.data.twoLineLabels = await meta(page);
    const lb = await labels();
    L.data.labels = { bars: lb.bars, shown: lb.shown.slice(0, 30), clipped: lb.clipped };
    L.check("V12-5", "stage labels shown", lb.shown.length > 0, lb.bars);
    L.check("V12-5", "no stage label clipped mid-word", lb.clipped.length === 0, lb.clipped);
    const ahead = await page.locator('[data-dbw="bar"][data-k="ahead"] small').allTextContents();
    L.data.ahead = [...new Set(ahead)].slice(0, 20);
    await shot(page, `two-line-${vp.width}`);

    /* V12-6 — pan 300px sideways: every visible name stays inside the card's visible area (and V12-5 again) */
    const pan = await page.locator('[data-dbw="scroll"]').evaluate((s) => { const a = s.scrollLeft; s.scrollLeft = Math.max(0, a - 300 >= 0 ? a - 300 : a + 300); s.dispatchEvent(new Event("scroll")); return { from: a, to: s.scrollLeft }; });
    await page.waitForTimeout(300);
    const n3 = await readNames(page);
    L.data.pan = { ...pan, names: n3.slice(0, 40) };
    L.check("V12-6", "the pan moved 300px", Math.abs(Math.abs(pan.to - pan.from) - 300) <= 1, pan);
    L.check("V12-6", "every visible name inside the card's visible area", n3.length > 0 && n3.every((n) => n.name && n.inCard), n3.filter((n) => !(n.name && n.inCard)).slice(0, 5));
    const lb2 = await labels();
    L.check("V12-5", "after the pan, no stage label clipped mid-word", lb2.clipped.length === 0, lb2.clipped);

    /* V12-7 — a mark under a name fades (≤ 0.2); a mark clear of it is 1 */
    const marks = () => page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
      const out: { under: boolean; over: boolean; op: number; closed: boolean }[] = [];
      for (const r of sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')) {
        const n = r.querySelector<HTMLElement>('[data-dbw="name"]');
        if (!n) continue;
        const nr = n.getBoundingClientRect();
        for (const m of r.querySelectorAll<HTMLElement>('[data-dbw="evmark"], [data-dbw="due-mark"]')) {
          const mr = m.getBoundingClientRect();
          const over = mr.right > nr.left - 4 && mr.left < nr.right + 4 && mr.bottom > nr.top && mr.top < nr.bottom;
          out.push({ under: m.classList.contains("under"), over, op: +getComputedStyle(m).opacity, closed: r.dataset.closed === "1" });
        }
      }
      return out;
    });
    let mk = await marks();
    if (!mk.some((m) => m.under)) {
      /* slide a name onto a mark: put the visible area's left edge just before a mark that sits inside its bar */
      await page.locator('[data-dbw="scroll"]').evaluate((s) => {
        for (const r of s.querySelectorAll<HTMLElement>('[data-dbw="row"]')) {
          const n = r.querySelector<HTMLElement>('[data-dbw="name"]'); if (!n) continue;
          const a = Number(n.dataset.a), b = Number(n.dataset.b), w = n.offsetWidth;
          const m = [...r.querySelectorAll<HTMLElement>('[data-dbw="evmark"], [data-dbw="due-mark"]')].map((x) => Number(x.dataset.x)).find((x) => x - w / 2 - 12 > a && x + w / 2 + 10 < b);
          if (m == null) continue;
          s.scrollLeft = m - w / 2 - 12; s.scrollTop = Math.max(0, r.offsetTop - 140); s.dispatchEvent(new Event("scroll")); return;
        }
      });
      await page.waitForTimeout(450);
      mk = await marks();
    }
    const under = mk.filter((m) => m.under), clear = mk.filter((m) => !m.under && !m.closed);
    L.data.marks = { total: mk.length, under: under.length, clear: clear.length, underOps: [...new Set(under.map((m) => m.op))], clearOps: [...new Set(clear.map((m) => m.op))] };
    L.check("V12-7", "a mark sits under a name", under.length > 0, L.data.marks);
    L.check("V12-7", "every mark under a name: opacity ≤ 0.2, and it is under the name's box", under.every((m) => m.op <= 0.2 && m.over), under.filter((m) => !(m.op <= 0.2 && m.over)));
    L.check("V12-7", "every mark clear of a name (open rows): opacity 1, and clear of the box", clear.length > 0 && clear.every((m) => m.op === 1 && !m.over), clear.filter((m) => !(m.op === 1 && !m.over)).slice(0, 4));
    await shot(page, `faded-mark-${vp.width}`);

    /* V12-8 — bar-only opening, background drag */
    /* the whole sheet on screen first: a peek with no room scrolls the page (v1.1's wholeOnScreen), which would leave the
       points read below stale for the drag */
    await page.locator('[data-dbw="sheet"]').evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(200);
    /* v1.3: a stage piece wider than 60px and narrower than the card, of a row in view, centred first (the longer axis
       moves what the earlier steps leave on screen) */
    await page.locator('[data-dbw="scroll"]').evaluate((s) => {
      const sc = s as HTMLElement, v = sc.getBoundingClientRect();
      for (const r of sc.querySelectorAll<HTMLElement>('[data-dbw="row"][data-closed="0"]')) {
        const rr = r.getBoundingClientRect();
        if (rr.top < v.top + 90 || rr.bottom > v.top + sc.clientHeight - 30) continue;
        const b = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"]')].find((x) => { const w = parseFloat(x.style.width); return w > 90 && w < sc.clientWidth - 500; });
        /* centred, with room to drag the world 96px further right (the drag below pans that way) */
        if (b) { sc.scrollLeft = Math.min(sc.scrollWidth - sc.clientWidth - 150, Math.max(0, parseFloat(b.style.left) + parseFloat(b.style.width) / 2 - sc.clientWidth / 2)); return; }
      }
    });
    await page.waitForTimeout(250);
    const target = await page.locator('[data-dbw="scroll"]').evaluate((s) => {
      const v = s.getBoundingClientRect();
      for (const r of s.querySelectorAll<HTMLElement>('[data-dbw="row"][data-closed="0"]')) {
        const rr = r.getBoundingClientRect();
        if (rr.top < v.top + 90 || rr.bottom > v.top + s.clientHeight - 30) continue;
        const seg = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"]')].map((b) => b.getBoundingClientRect()).find((b) => b.width > 60 && b.left > v.left + 10 && b.right < v.left + s.clientWidth - 10);
        if (!seg) continue;
        /* a point on the stage segment that is the segment itself (not the name over it) */
        let sx = -1;
        for (let x = seg.left + 4; x < seg.right - 4; x += 6) { const h = document.elementFromPoint(x, seg.top + seg.height - 4) as HTMLElement | null; if (h?.closest<HTMLElement>('[data-dbw="bar"]')?.dataset.k === "stage") { sx = x; break; } }
        /* and a point in the same row that is background */
        let bx = -1;
        for (let x = v.left + 6; x < v.left + s.clientWidth - 6; x += 6) { const h = document.elementFromPoint(x, rr.top + 2) as HTMLElement | null; if (h && h.closest('[data-dbw="track"]') && !h.closest('[data-dbw="bar"], [data-dbw="ndt"], [data-dbw="evmark"], [data-dbw="due-mark"], [data-dbw="name"]')) { bx = x; break; } }
        if (sx > 0 && bx > 0) return { id: r.dataset.id!, sx, sy: seg.top + seg.height - 4, bx, by: rr.top + 2, cx: seg.left + seg.width / 2, cy: seg.top + seg.height / 2 };
      }
      return null;
    });
    L.data.clickTarget = target;
    L.check("V12-8", "a row with a stage segment and a background point on screen", !!target);
    if (target) {
      const peek = page.locator('[data-dbw="peek"]');
      const cur = await page.evaluate((t) => ({
        bar: getComputedStyle(document.elementFromPoint(t.sx, t.sy)!).cursor, bg: getComputedStyle(document.elementFromPoint(t.bx, t.by)!).cursor,
        name: (() => { const n = document.querySelector<HTMLElement>(`[data-dbw="row"][data-id="${CSS.escape(t.id)}"] [data-dbw="name"]`); return n ? getComputedStyle(n).cursor : ""; })(),
      }), target);
      L.data.cursor = cur;
      L.check("V12-8", "pointer on a bar part", cur.bar === "pointer" && cur.name === "pointer", cur);
      L.check("V12-8", "grab on the background", cur.bg === "grab", cur);
      await page.mouse.click(target.bx, target.by);
      await page.waitForTimeout(250);
      L.check("V12-8", "a click on the row background opens nothing", await peek.isHidden());
      const under = await page.evaluate(([x, y]) => { const h = document.elementFromPoint(x, y) as HTMLElement | null; return h ? `${h.tagName}.${h.className}[${h.dataset.dbw ?? ""}]` : null; }, [target.sx, target.sy]);
      await page.evaluate(() => { const w = window as unknown as { __pk: string[] }; w.__pk = []; const t0 = performance.now(); const log = (m: string) => w.__pk.push(`${Math.round(performance.now() - t0)} ${m}`);
        for (const ev of ["pointerdown", "pointerup", "click"]) document.addEventListener(ev, (e) => log(`${ev} ${(e.target as HTMLElement).className} sy=${Math.round(scrollY)}`), true);
        const mo = new MutationObserver(() => log(`peek=${!!document.querySelector('[data-dbw="peek"]')}`)); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 1500); });
      await page.mouse.click(target.sx, target.sy);
      await expect(peek).toBeVisible({ timeout: 3000 }).catch(() => {});
      L.data.peekTrace = await page.evaluate(() => [...new Set((window as unknown as { __pk: string[] }).__pk)].slice(0, 30));
      const pid = (await peek.count()) ? await peek.getAttribute("data-id", { timeout: 1000 }) : null;
      L.check("V12-8", "a click on a stage segment opens the peek", pid === target.id, { pid, want: target.id, under });
      L.check("V12-8", "the peek keeps \"Open query card\"", pid != null && (await page.locator('[data-dbw="peek-open"]').textContent({ timeout: 1000 })) === "Open query card");
      await shot(page, `peek-${vp.width}`);
      await page.mouse.click(target.bx, target.by);
      await page.waitForTimeout(250);
      L.check("V12-8", "a click on the background closes the open peek", await peek.isHidden());
      /* a drag from the bar: pans both ways, opens nothing */
      const s0 = await meta(page);
      await page.mouse.move(target.sx, target.sy);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) { await page.mouse.move(target.sx - i * 12, target.sy - i * 4); await page.waitForTimeout(25); }
      const dragging = await page.locator('[data-dbw="scroll"]').evaluate((s) => ({ drag: s.classList.contains("drag"), cursor: getComputedStyle(s).cursor }));
      await shot(page, `mid-drag-${vp.width}`);
      await page.mouse.up();
      await page.waitForTimeout(250);
      const s1 = await meta(page);
      L.data.drag = { dx: s0.sl - s1.sl, dy: s0.st - s1.st, dragging };
      L.check("V12-8", "a drag from a bar pans sideways", Math.abs((s1.sl - s0.sl) - 96) <= 2, L.data.drag);
      L.check("V12-8", "and down", s0.st < 1 || Math.abs((s1.st - s0.st) - 32) <= 2 || s1.st > s0.st, L.data.drag);
      L.check("V12-8", "grabbing while dragging", dragging.drag && dragging.cursor === "grabbing", dragging);
      L.check("V12-8", "a drag opens nothing", await peek.isHidden());
    }

    /* V12-11 — the words: the tooltip's day line over the still-to-come part, the peek's undated step, the key */
    /* the whole sheet on screen first (at rest the card can run below the window), then the part brought into view, then
       a point on it computed in the page — and the cursor chip read beside the tooltip */
    const tipAt = async (sel: string) => {
      const pt = await page.evaluate(async (q) => {
        const sheetEl = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!, s = sheetEl.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
        sheetEl.scrollIntoView({ block: "end", behavior: "instant" as ScrollBehavior });
        const el = s.querySelector<HTMLElement>(q); if (!el) return null;
        const row = el.closest<HTMLElement>('[data-dbw="row"]')!;
        s.scrollTop = Math.max(0, row.offsetTop - 120); s.scrollLeft = Math.max(0, el.offsetLeft - 80); s.dispatchEvent(new Event("scroll"));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const b = el.getBoundingClientRect();
        /* the vertical centre, never a corner: a short part is all rounded end, and the rounded shape is what is hit */
        const x = b.left + Math.min(b.width / 2, 40), y = b.top + b.height / 2;
        const h = document.elementFromPoint(x, y);
        return { x, y, inView: b.top >= 0 && b.bottom <= innerHeight, self: h === el || (!!h && el.contains(h)) };
      }, sel);
      if (!pt) return null;
      await page.mouse.move(pt.x, pt.y);
      await page.waitForTimeout(150);
      const tip = await page.evaluate((p) => {
        const t = document.querySelector<HTMLElement>('[data-dbw="tooltip"]')!, h = document.elementFromPoint(p.x, p.y) as HTMLElement | null;
        return { hidden: t.hidden, day: t.dataset.day ?? "", id: t.dataset.id ?? "", text: t.hidden ? "" : t.innerText, at: h ? `${h.tagName}.${h.className}[${h.dataset.dbw ?? ""}]` : "none" };
      }, pt);
      const t = tip.text;
      const chip = `${await page.locator('[data-dbw="cursor-chip"]').textContent().catch(() => "")}; ${JSON.stringify(tip)}`;
      await page.mouse.move(5, 5);
      return `${t} [chip ${chip}; ${JSON.stringify(pt)}]`;
    };
    const tipWait = await tipAt('[data-dbw="row"][data-g="Within their window"] [data-dbw="bar"][data-k="ahead"]');
    const tipNd = await tipAt('[data-dbw="row"] [data-dbw="ndt"]');
    L.data.tips = { waiting: tipWait, nodate: tipNd };
    L.check("V12-11", "cursor line: \"Waiting, they reply by {date}\"", !!tipWait && /Waiting, they reply by \d+ \w+/.test(tipWait), tipWait);
    L.check("V12-11", "cursor line: \"Waiting, no reply date set\"", !!tipNd && /Waiting, no reply date set/.test(tipNd), tipNd);
    L.check("V12-11", "inside the bar ahead: \"They reply by {date}\"", (L.data.ahead as string[]).some((t) => /^They reply by \d+ \w+$/.test(t)), L.data.ahead);
    L.check("V12-11", "figures: over / Offer received", (L.data.figures as string[]).some((t) => /^\d+ ?(days?|wks) over$/.test(t)) && (L.data.figures as string[]).includes("Offer received"), L.data.figures);
    /* the peek of an undated query: its last step */
    await fitAll(page);
    const nd = page.locator('[data-dbw="row"] [data-dbw="bar"][data-k="nodate"]').first();
    await nd.scrollIntoViewIfNeeded();
    const ndb = (await nd.boundingBox())!;
    await page.mouse.click(ndb.x + Math.min(8, ndb.width / 2), ndb.y + ndb.height / 2);
    await page.waitForTimeout(300);
    const last = await page.locator('[data-dbw="peek"] li:last-child').textContent().catch(() => null);
    L.data.peekNodate = last;
    L.check("V12-11", "peek, last step: \"No reply date set\"", last === "No reply date set", last);
    await page.keyboard.press("Escape");
    await page.locator('[data-dbw="more"]').click();
    await page.locator('[data-dbw="key-btn"]').click();
    const key = await page.locator('[data-dbw="key"]').innerText();
    L.data.key = key;
    L.check("V12-11", "colour key: \"Agent passed\"", /Agent passed/.test(key), key);
    await page.keyboard.press("Escape");
    /* the hawk's lines, all of them */
    const hawk: string[] = [];
    for (let i = 0; i < 4; i++) { await page.locator('[data-dbw="hawk"]').click(); await page.waitForTimeout(120); hawk.push((await page.locator('[data-dbw="bubble"]').innerText().catch(() => "")).split("\n")[0]); }
    L.data.hawk = [...new Set(hawk)];
    /* nothing old anywhere in what Birds-eye says */
    const said = [await sheet.innerText(), key, tipWait ?? "", tipNd ?? "", last ?? "", ...hawk, ...(L.data.figures as string[]), ...(L.data.ahead as string[])].join("\n");
    const old = OLD.filter((re) => re.test(said)).map(String);
    L.check("V12-11", "no old wording in Birds-eye (desktop)", old.length === 0, old);
    /* the band never wraps with the zoom control in it */
    const band = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('[data-dbw="band"]')!; const kids = [...b.children].filter((c) => (c as HTMLElement).getBoundingClientRect().width > 0); return { overflow: b.scrollWidth - b.clientWidth, rows: new Set(kids.map((c) => Math.round(c.getBoundingClientRect().top + c.getBoundingClientRect().height / 2))).size, zoom: !!b.querySelector('[data-dbw="zoom-range"]'), levels: b.querySelectorAll('[data-dbw="level"]').length }; });
    L.data.band = band;
    L.check("V12-10", "the band carries the zoom control, no levels, one line", band.zoom && band.levels === 0 && band.rows === 1 && band.overflow <= 0, band);

    /* V12-0 — a pass, with the panel's Closed part picked */
    const closedPart = page.locator('.qs172-rb[data-k="closed"]:not([disabled])');
    if (await closedPart.isVisible().catch(() => false)) {
      await closedPart.click(); await page.waitForTimeout(800);
      const pass = await page.locator('[data-dbw="evmark"][data-k="pass"]').count();
      L.data.passWithClosed = pass;
      L.check("V12-0", "a pass (Closed picked in the panel)", pass > 0, pass);
      await closedPart.click(); await page.waitForTimeout(500);
    } else L.check("V12-0", "the panel's Closed part", false, "not visible");

    L.data.errors = errs;
    L.check("V12-*", "no page errors", errs.length === 0, errs);
    L.done(50);
  });
}

/* V12-12 — the phone: the same wording, at its one source */
test("phone Birds-eye wording at 390", async ({ page }) => {
  test.setTimeout(180_000);
  const L = new Ledger("phone");
  await openRoute(page, "/dashboard", { width: 1440, height: 900 });
  await page.setViewportSize({ width: 390, height: 784 });
  await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } });
  await page.goto("/queries/all?view=birds");
  await page.locator('[data-bw="world"]').first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1600);
  const heads = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-bw="group"]')].map((g) => g.dataset.t ?? ""));
  L.data.heads = heads;
  L.check("V12-12", "phone heading \"No reply date set\"", heads.includes("No reply date set") && !heads.includes("No reply date yet"), heads);
  const levels: Record<string, string[]> = {};
  for (const t of ["Weeks", "Months", "All"]) {
    const chip = page.locator('[data-bw="level-chip"]');
    if ((await chip.count()) && (await chip.getAttribute("aria-expanded")) !== "true") { await chip.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(250); }
    await page.locator(`[data-bw="level"][data-t="${t}"]`).click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(800);
    levels[t] = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-bw="world"] .bw-bar small')].map((s) => s.textContent ?? "").filter((x) => /by /.test(x)));
    if (t === "Weeks" && SHOTS) { mkdirSync(DIR, { recursive: true }); await page.screenshot({ path: `${DIR}/phone-weeks.png` }); }
  }
  L.data.aheadByLevel = levels;
  const all = Object.values(levels).flat();
  L.check("V12-12", "phone in-bar: \"They reply by\" / \"Send by\", never \"Reply by\"", all.every((x) => /^(They reply by|Send by) /.test(x) || /^\d+ \w+$/.test(x)), all.slice(0, 10));
  const said = await page.locator('[data-bw="world"]').first().innerText();
  const old = OLD.filter((re) => re.test(said)).map(String);
  L.check("V12-12", "no old wording in the phone's Birds-eye", old.length === 0, old);
  L.done(3);
});
