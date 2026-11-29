/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.3 — THE LOCKS, measured on the rendered page (design-refs/desktop-birds-eye-world-v9.html),
 * at 1440 × 900 and 1280 × 800 on the emulator's harness campaign, at fit all, a middle zoom and a close zoom.
 *
 *   V13-0  the population: ≥ 25 queries; gone quiet, past its date with you, an offer, a pass, a no-date query, and
 *          queries sent before the phone's (old) axis start — each non-zero
 *   V13-1  the card's edges = the List view's list card's (±1px)
 *   V13-2  Phase 1: for every past-date, gone-quiet and offer row, no bar pixel right of the today line's x — at fit
 *          all, a middle zoom, a close zoom (and panned), and fit all again after zooming in; the figure sits after it
 *   V13-3  Phase 2: at fit all every bar's left edge ≥ 24px inside the card, every first event inside the axis, each
 *          first piece's start rounded; zoomed, the left fade is on exactly when scrollLeft > 0 and the right exactly
 *          when there is content off the right (three scroll positions); a name sliding along the left edge sits 16px
 *          further in (its box ≥ 28px inside)
 *   V13-4  Phase 3: pointing at a bar part moves its pieces, marks, name and figure −2px together; its shadow is at
 *          opacity 1 and spans the bar; the bar brightens; another row changes nothing; the transition is .16s; under
 *          reduced motion nothing moves and the shadow still shows
 *   V13-5  Phase 4: the ruler's background = the List header's computed colour; no hairline; labels ≥ 4.5:1; ticks 22%,
 *          month lines 10%; the Today pill navy and white; the cursor chip white with a 1.5px navy outline, inside the
 *          ruler, no halo; the edge chip navy
 *
 * RED FIRST: `DBW_MUTATE=v12pad` puts v1.2's piece padding back (`.dbw-bar { padding: 0 10px 0 22px }` on a border-box
 * piece — the bug's cause); V13-2 must go red under it.
 * `DBW_SHOTS=1` writes the screens to reports/desktop-birds-eye-world-v1-3/.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsV13.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { KILL_MOTION, KILL_MOTION_ID, openRoute } from "./measure";

const DIR = "reports/desktop-birds-eye-world-v1-3";
const MUT = process.env.DBW_MUTATE ?? "";
const SHOTS = process.env.DBW_SHOTS === "1";
const CSS_MUT: Record<string, string> = {
  v12pad: ".dbw-bar { padding: 0 10px 0 22px !important; }",
};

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
      const own = red.filter((r) => r.lock === "V13-2").length;
      console.log(`  MUTATION ${MUT} → V13-2: ${own} red (${red.length - own} elsewhere)`);
      expect(own, `mutation ${MUT} must turn V13-2 red`).toBeGreaterThan(0);
      return;
    }
    expect(this.rows.length, "fewer readings than the locks need").toBeGreaterThanOrEqual(floor);
    expect(red.map((r) => `${r.lock} · ${r.where} — ${r.detail.slice(0, 400)}`)).toEqual([]);
  }
}

const shot = async (page: Page, name: string, clip?: { x: number; y: number; width: number; height: number }) => {
  if (!SHOTS) return;
  mkdirSync(DIR, { recursive: true });
  const path = `${DIR}/${name}${MUT ? `-${MUT}` : ""}.png`;
  if (clip) await page.screenshot({ path, clip });
  else await page.locator('[data-dbw="sheet"]').screenshot({ path });
};
const meta = (page: Page) => page.locator('[data-dbw="sheet"]').evaluate((s) => {
  const d = (s as HTMLElement).dataset, sc = s.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
  return { z: +d.z!, bh: +d.bh!, ppd: +d.ppd!, d0: +d.d0!, d0p: +d.d0p!, tw: +d.tw!, sl: sc.scrollLeft, cw: sc.clientWidth, sw: sc.scrollWidth };
});
async function zoomToBar(page: Page, bh: number) {
  await page.locator('[data-dbw="hawk"]').focus(); await page.locator('[data-dbw="hawk"]').evaluate((b) => (b as HTMLElement).blur());
  for (let i = 0; i < 12 && (await meta(page)).bh < bh; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(220); }
  await page.waitForTimeout(300);
  return meta(page);
}
async function fitAll(page: Page) { await page.keyboard.press("Digit0"); await page.waitForTimeout(400); }
const setLeft = async (page: Page, x: number | "max") => {
  await page.locator('[data-dbw="scroll"]').evaluate((s, v) => { const e = s as HTMLElement; e.scrollLeft = v === "max" ? e.scrollWidth : (v as number); }, x);
  await page.waitForTimeout(250);
};

/** Phase 1's probe: every open past-date / gone-quiet / offer row's rightmost bar pixel against the today line */
const pastToday = (page: Page) => page.evaluate(() => {
  const tl = document.querySelector<HTMLElement>('[data-dbw="today-line"]')!.getBoundingClientRect(), tx = tl.left + tl.width / 2;
  const bad: unknown[] = [], figs: unknown[] = [];
  let n = 0, offers = 0;
  for (const r of document.querySelectorAll<HTMLElement>('[data-dbw="row"]')) {
    if (r.dataset.closed === "1") continue;
    const due = r.dataset.due === "" ? null : Number(r.dataset.due);
    const bars = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"]')];
    const offer = bars.some((b) => b.dataset.st === "Offer" || b.dataset.st === "Signed");
    if (!(offer || (due != null && due < 0))) continue;
    n++; if (offer) offers++;
    for (const b of bars) { const br = b.getBoundingClientRect(); if (br.width > 0 && br.right > tx + 0.5) bad.push({ id: r.dataset.id, k: b.dataset.k, st: b.dataset.st, over: +(br.right - tx).toFixed(1) }); }
    const f = r.querySelector<HTMLElement>('[data-dbw="figure"]');
    if (f) { const fr = f.getBoundingClientRect(); if (fr.left < tx - 0.5 || fr.left > tx + 40) figs.push({ id: r.dataset.id, dx: +(fr.left - tx).toFixed(1) }); }
  }
  return { n, offers, bad, figs, tx: +tx.toFixed(1) };
});

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`desktop Birds-eye v1.3 at ${vp.width}`, async ({ page }) => {
    test.setTimeout(300_000);
    const L = new Ledger(String(vp.width));
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.setItem("qh.qc.view150", "list"); } catch { /* */ } });
    await openRoute(page, "/queries", vp);
    await expect(page.locator('[data-qc169="card"]').first()).toBeVisible({ timeout: 30_000 });
    if (CSS_MUT[MUT]) await page.addStyleTag({ content: CSS_MUT[MUT] });
    await page.waitForTimeout(500);
    const cardBox = () => page.evaluate(() => {
      const vis = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((e) => e.getBoundingClientRect().width > 0) ?? null;
      const c = vis('[data-qc151="birds-card"]') ?? vis('[data-qc169="card"]');
      const r = c!.getBoundingClientRect(); return { l: +r.left.toFixed(2), r: +r.right.toFixed(2), t: +r.top.toFixed(2), w: +r.width.toFixed(2) };
    });
    const list = await cardBox();
    /* the List header's computed pink, read on the List itself */
    const listPink = await page.evaluate(() => {
      const h = [...document.querySelectorAll<HTMLElement>('[data-qc169="heads"]')].find((e) => e.getBoundingClientRect().width > 0);
      return h ? getComputedStyle(h).backgroundColor : "";
    });
    await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
    const sheet = page.locator('[data-dbw="sheet"]');
    await expect(sheet).toBeVisible({ timeout: 15_000 });
    await expect(sheet).toHaveAttribute("data-tw", /\d/, { timeout: 15_000 });
    await page.waitForTimeout(1200);

    /* V13-1 */
    const birds = await cardBox();
    L.data.card = { list, birds };
    for (const k of ["l", "r", "t", "w"] as const) L.check("V13-1", `card ${k}`, Math.abs(birds[k] - list[k]) <= 1, `birds ${birds[k]} list ${list[k]}`);

    /* V13-0 — the population, proved non-zero first */
    const m0 = await meta(page);
    const pop = await page.evaluate((d0p) => {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')];
      const q = (s: string) => document.querySelectorAll(s).length;
      return {
        rows: rows.length,
        quiet: q('[data-dbw="bar"][data-k="quiet"]'),
        pastYou: rows.filter((r) => r.dataset.you === "1" && r.dataset.due !== "" && Number(r.dataset.due) < 0).length,
        offer: rows.filter((r) => r.querySelector('[data-dbw="bar"][data-st="Offer"], [data-dbw="bar"][data-st="Signed"]')).length,
        pass: q('[data-dbw="evmark"][data-k="pass"]'),
        nodate: q('[data-dbw="bar"][data-k="nodate"]'),
        beforeOld: rows.filter((r) => r.dataset.first !== "" && Number(r.dataset.first) < d0p).length,
      };
    }, m0.d0p);
    L.data.population = { ...pop, d0: m0.d0, oldD0: m0.d0p };
    L.check("V13-0", "at least 25 queries", pop.rows >= 25, pop.rows);
    for (const k of ["quiet", "pastYou", "offer", "pass", "nodate", "beforeOld"] as const) L.check("V13-0", k, pop[k] > 0, pop[k]);

    /* V13-2 — Phase 1, at every zoom */
    /* the ruler's month labels never run into each other (the axis can now span years) */
    const overlap = async (tag: string) => {
      const o = await page.evaluate(() => {
        const ls = [...document.querySelectorAll<HTMLElement>('[data-dbw="rm"][data-k="month"]')].filter((m) => m.textContent).map((m) => { const r = m.getBoundingClientRect(); return { t: m.textContent, l: r.left, r: r.right }; }).sort((a, b) => a.l - b.l);
        return { n: ls.length, hits: ls.slice(1).filter((m, i) => m.l < ls[i].r + 2).map((m, i) => `${ls[i].t}|${m.t}`) };
      });
      L.data[`months-${tag}`] = o;
      L.check("V13-5", `${tag}: no month label runs into the next`, o.n > 3 && o.hits.length === 0, o);
    };
    const p1 = async (tag: string) => {
      const p = await pastToday(page);
      L.data[`p1-${tag}`] = { n: p.n, offers: p.offers, bad: p.bad.slice(0, 8), figs: p.figs.slice(0, 4), bh: (await meta(page)).bh };
      L.check("V13-2", `${tag}: rows checked`, p.n >= 10 && p.offers > 0, { n: p.n, offers: p.offers });
      L.check("V13-2", `${tag}: no bar pixel right of today`, p.bad.length === 0, p.bad.slice(0, 6));
      L.check("V13-2", `${tag}: the figure sits just after the line`, p.figs.length === 0, p.figs.slice(0, 4));
    };
    await p1("fit");
    await overlap("fit");
    await fitLeft("fit");
    await shot(page, `fit-${vp.width}`);
    if (SHOTS) { const b = (await page.locator('[data-dbw="sheet"]').boundingBox())!; await shot(page, `fit-left-edge-${vp.width}`, { x: b.x, y: b.y, width: 420, height: Math.min(520, b.height) }); }

    await zoomToBar(page, 24);
    await p1("middle");
    await overlap("middle");
    await shot(page, `middle-${vp.width}`);
    await zoomToBar(page, 40);
    await p1("close");
    await setLeft(page, Math.max(0, (await meta(page)).sl - 400));
    await p1("close-panned");
    await page.keyboard.press("Minus"); await page.waitForTimeout(300); await page.keyboard.press("Minus"); await page.waitForTimeout(400);
    await p1("middle-after-close");
    await fitAll(page);
    await p1("fit-after-zoom");

    /* V13-3 — the fades, at a middle zoom, at three scroll positions */
    await zoomToBar(page, 30);
    const fades = () => page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, sr = sc.getBoundingClientRect();
      const one = (k: string) => { const f = document.querySelector<HTMLElement>(`[data-dbw="fade-${k}"]`)!, r = f.getBoundingClientRect(), cs = getComputedStyle(f); return { op: +cs.opacity, on: f.dataset.on, w: +r.width.toFixed(1), l: +(r.left - sr.left).toFixed(1), r: +(sr.left + sc.clientWidth - r.right).toFixed(1), top: +(r.top - sr.top).toFixed(1), bg: cs.backgroundImage }; };
      return { sl: sc.scrollLeft, more: sc.scrollLeft + sc.clientWidth < sc.scrollWidth - 0.5, l: one("l"), r: one("r") };
    });
    for (const [tag, x] of [["start", 0], ["middle", 600], ["end", "max"]] as const) {
      await setLeft(page, x);
      const f = await fades();
      L.data[`fades-${tag}`] = f;
      L.check("V13-3", `${tag}: left fade on exactly when scrollLeft > 0`, (f.sl > 0) === (f.l.op === 1) && (f.l.op === 0 || f.l.op === 1), f);
      L.check("V13-3", `${tag}: right fade on exactly when there is more off the right`, f.more === (f.r.op === 1) && (f.r.op === 0 || f.r.op === 1), f);
      L.check("V13-3", `${tag}: 28px, below the ruler, at the card's sides, white to clear`, f.l.w === 28 && f.r.w === 28 && f.l.top === 32 && f.r.top === 32 && Math.abs(f.l.l) <= 0.5 && Math.abs(f.r.r) <= 0.5 && /255, 255, 255\)?, rgba\(255, 255, 255, 0\)/.test(f.l.bg), f);
      if (tag === "middle") await shot(page, `edge-fades-${vp.width}`);
    }
    /* names slide 16px further in: panned so today sits at 60% across (long bars start off the left), every name's box
       ≥ 16px inside, and the sliding ones at 28 */
    await zoomToBar(page, 40);
    const panTo = await page.locator('[data-dbw="scroll"]').evaluate((s) => {
      const sc = s as HTMLElement;
      const ns = [...sc.querySelectorAll<HTMLElement>('[data-dbw="name"]')];
      const long = ns.sort((x, y) => (Number(y.dataset.b) - Number(y.dataset.a)) - (Number(x.dataset.b) - Number(x.dataset.a)))[0];
      sc.scrollTop = Math.max(0, long.closest<HTMLElement>('[data-dbw="row"]')!.offsetTop - 140);
      sc.scrollLeft = Number(long.dataset.a) + 160;
      return { id: long.closest<HTMLElement>('[data-dbw="row"]')!.dataset.id, a: Number(long.dataset.a), b: Number(long.dataset.b), sl: sc.scrollLeft };
    });
    await page.waitForTimeout(300);
    const nm = await page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, b = sc.getBoundingClientRect();
      const t = b.top + 32, bt = b.top + sc.clientHeight;
      const ns = [...sc.querySelectorAll<HTMLElement>('[data-dbw="name"]')].filter((n) => { const r = n.getBoundingClientRect(); return r.top >= t && r.bottom <= bt && r.right > b.left; });
      const tr = (n: HTMLElement) => n.closest<HTMLElement>('[data-dbw="track"]')!.getBoundingClientRect().left;
      const rows = ns.map((n) => ({ l: +(n.getBoundingClientRect().left - b.left).toFixed(1), slid: tr(n) + Number(n.dataset.a) + 12 < n.getBoundingClientRect().left - 0.5 && n.dataset.out === "in" }));
      return { n: rows.length, slid: rows.filter((r) => r.slid).map((r) => r.l), min: Math.min(...rows.map((r) => r.l)) };
    });
    L.data.names = { ...nm, panTo };
    await shot(page, `names-slide-${vp.width}`);
    await zoomToBar(page, 30); await page.keyboard.press("Minus"); await page.waitForTimeout(300);
    L.check("V13-3", "names: some slide along the left edge", nm.slid.length > 0, nm);
    L.check("V13-3", "names: a sliding name's box sits 28px inside (16 + 12)", nm.slid.every((l) => Math.abs(l - 28) <= 0.6), nm.slid.slice(0, 8));
    L.check("V13-3", "names: none nearer the left edge than 16px", nm.min >= 15.5, nm.min);

    /* V13-4 — lift on hover (mid zoom, named bars) */
    await setLeft(page, 0);
    const kill = async (on: boolean) => {
      if (on) await page.addStyleTag({ content: `/*${KILL_MOTION_ID}*/${KILL_MOTION}` });
      else await page.evaluate((id) => { for (const s of document.querySelectorAll("style")) if (s.textContent?.includes(id)) s.remove(); }, KILL_MOTION_ID);
    };
    const pick = await page.evaluate(() => {
      const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
      const rows = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')].filter((r) => r.dataset.closed !== "1");
      const score = (r: HTMLElement) => (r.querySelector('[data-dbw="evmark"]') ? 2 : 0) + (r.querySelector('[data-dbw="figure"]') ? 2 : 0) + (r.querySelector('[data-dbw="due-mark"]') ? 1 : 0);
      const best = rows.filter((r) => [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"]')].some((b) => b.getBoundingClientRect().width >= 30)).sort((a, b) => score(b) - score(a))[0];
      const other = rows.find((r) => r !== best && r.querySelector('[data-dbw="bar"]'))!;
      return { id: best.dataset.id!, other: other.dataset.id! };
    });
    const rowSel = (id: string) => `[data-dbw="row"][data-id="${id}"]`;
    /* the row on screen: scrolled down to it, and sideways so its widest stage piece sits mid-card */
    await page.locator(rowSel(pick.id)).evaluate((r) => {
      const sc = r.closest<HTMLElement>('[data-dbw="scroll"]')!; sc.scrollTop = Math.max(0, (r as HTMLElement).offsetTop - 160);
      const b = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"]')].filter((x) => x.getBoundingClientRect().width >= 30).pop()!;
      sc.scrollLeft = Math.max(0, parseFloat(b.style.left) + parseFloat(b.style.width) / 2 - sc.clientWidth / 2);
    });
    await page.locator('[data-dbw="sheet"]').evaluate((s) => s.scrollIntoView({ block: "nearest", behavior: "instant" }));
    await page.waitForTimeout(250);
    const parts = (id: string) => page.locator(rowSel(id)).evaluate((r) => {
      const tr = r.querySelector<HTMLElement>('[data-dbw="track"]')!;
      return [...tr.children].map((c) => { const e = c as HTMLElement, b = e.getBoundingClientRect(), cs = getComputedStyle(e); return { dbw: e.dataset.dbw ?? e.className, top: b.top, left: b.left, w: b.width, op: +cs.opacity, filter: cs.filter, tr: cs.translate, dur: cs.transitionDuration, prop: cs.transitionProperty, tf: cs.transitionTimingFunction }; });
    });
    const target = await page.locator(rowSel(pick.id)).evaluate((r) => {
      const b = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"][data-k="stage"]')].filter((x) => x.getBoundingClientRect().width >= 30).pop()!.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    });
    await page.mouse.move(target.x, target.y - 120);
    await page.waitForTimeout(150);
    const before = await parts(pick.id), otherBefore = await parts(pick.other);
    await kill(false);
    const timing = await parts(pick.id);
    await page.mouse.move(target.x, target.y);
    await page.waitForTimeout(400);
    const after = await parts(pick.id), otherAfter = await parts(pick.other);
    await shot(page, `hover-${vp.width}`);
    await kill(true);
    const lifts = (a: { dbw: string }) => a.dbw !== "shadow" && a.dbw !== "hit";
    const moved = after.filter(lifts).map((a, i) => ({ dbw: a.dbw, dy: +(a.top - before.filter(lifts)[i].top).toFixed(2) }));
    const kinds = new Set(moved.map((m) => m.dbw));
    const shd = after.find((a) => a.dbw === "shadow"), bars = after.filter((a) => a.dbw === "bar");
    L.data.hover = { id: pick.id, other: pick.other, kinds: [...kinds], moved: moved.slice(0, 20), shd, timing: timing.slice(0, 4) };
    L.check("V13-4", "the row carries a piece, a mark, a name and a figure", ["bar", "name"].every((k) => kinds.has(k)) && (kinds.has("evmark") || kinds.has("due-mark")) && kinds.has("figure"), [...kinds]);
    L.check("V13-4", "every piece, mark, name and figure moves −2px", moved.length > 0 && moved.every((m) => Math.abs(m.dy + 2) <= 0.25), moved.filter((m) => Math.abs(m.dy + 2) > 0.25).slice(0, 6));
    L.check("V13-4", "the shadow is at opacity 1, under the bar's full length", !!shd && shd.op === 1 && bars.length > 0 && Math.abs(shd.left - Math.min(...bars.map((b) => b.left))) <= 1 && Math.abs(shd.left + shd.w - Math.max(...bars.map((b) => b.left + b.w))) <= 1, { shd, l: Math.min(...bars.map((b) => b.left)), r: Math.max(...bars.map((b) => b.left + b.w)) });
    L.check("V13-4", "the bar brightens (never darkens)", bars.every((b) => b.filter === "brightness(1.02) saturate(1.08)"), [...new Set(bars.map((b) => b.filter))]);
    const look = (xs: typeof otherBefore) => JSON.stringify(xs.map(({ dbw, top, left, w, op, filter, tr }) => ({ dbw, top, left, w, op, filter, tr })));
    L.check("V13-4", "another row changes nothing (place, size, opacity, filter, translate)", look(otherBefore) === look(otherAfter), { before: otherBefore.slice(0, 2), after: otherAfter.slice(0, 2) });
    L.check("V13-4", "the lift and the shadow take .16s, eased out", timing.filter((t) => t.dbw === "bar" || t.dbw === "shadow" || t.dbw === "name").every((t) => /^0\.16s/.test(t.dur) && /translate/.test(t.prop) && /cubic-bezier\(0\.22, 1, 0\.36, 1\)/.test(t.tf)), timing.slice(0, 4));
    /* the lift never moves the bar out from under its pointer: in its (unlifted) bottom 1px, at its rounded start, the row
       stays lifted and a click opens its peek */
    const edgePt = await page.locator(rowSel(pick.id)).evaluate((r) => {
      /* inside the unlifted bar's shape (one radius in from its start, where its rounding meets the bottom edge) and 1px
         above that edge: outside the lifted bar */
      const e = r.querySelector<HTMLElement>('[data-dbw="hit"]')!, h = e.getBoundingClientRect();
      return { x: h.left + parseFloat(e.style.borderRadius) + 2, y: h.bottom - 1 };
    });
    await page.mouse.move(edgePt.x, edgePt.y); await page.waitForTimeout(150);
    const held = await page.locator(rowSel(pick.id)).evaluate((r, p) => ({ hov: r.classList.contains("hov"), under: (document.elementFromPoint(p.x, p.y) as HTMLElement | null)?.dataset.dbw ?? null }), edgePt);
    await page.mouse.click(edgePt.x, edgePt.y);
    await page.waitForTimeout(300);
    const opened = await page.locator('[data-dbw="peek"]').getAttribute("data-id", { timeout: 1500 }).catch(() => null);
    L.data.held = { ...held, opened, edgePt };
    L.check("V13-4", "in the lifted bar's bottom 1px, at its rounded start: still lifted", held.hov && held.under === "hit", held);
    L.check("V13-4", "a click there opens its peek", opened === pick.id, { opened, want: pick.id });
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    if (await page.locator('[data-dbw="peek"]').count()) { await page.locator('[data-dbw="peek-close"]').click(); await page.waitForTimeout(200); }
    /* reduced motion: nothing moves; the shadow still shows */
    await page.mouse.move(target.x, target.y - 120); await page.waitForTimeout(150);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.mouse.move(target.x, target.y); await page.waitForTimeout(300);
    const calm = await parts(pick.id);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const still = calm.filter(lifts).map((a, i) => +(a.top - before.filter(lifts)[i].top).toFixed(2));
    L.data.calm = { still: still.slice(0, 10), shd: calm.find((a) => a.dbw === "shadow")?.op };
    L.check("V13-4", "reduced motion: nothing moves", still.every((d) => Math.abs(d) <= 0.25), still);
    L.check("V13-4", "reduced motion: the shadow still shows", calm.find((a) => a.dbw === "shadow")?.op === 1, L.data.calm);
    await page.mouse.move(target.x, target.y - 120); await page.waitForTimeout(150);

    /* V13-5 — the pink dates bar, read at the closest zoom, where it carries ticks and week numbers as well as months */
    for (let i = 0; i < 10; i++) { const m = await meta(page); if (m.ppd >= 14 && m.z >= 2) break; await page.keyboard.press("Equal"); await page.waitForTimeout(220); }
    await page.waitForTimeout(250);
    const ruler = await page.evaluate(() => {
      const r = document.querySelector<HTMLElement>('[data-dbw="ruler"]')!, cs = getComputedStyle(r);
      const labels = [...r.querySelectorAll<HTMLElement>('[data-dbw="rm"]')].map((m) => ({ t: m.textContent, k: m.dataset.k, c: getComputedStyle(m).color }));
      const ticks = [...new Set([...r.querySelectorAll<HTMLElement>(".dbw-rk:not(.m)")].map((t) => getComputedStyle(t).backgroundColor))];
      const months = [...new Set([...r.querySelectorAll<HTMLElement>(".dbw-rk.m")].map((t) => getComputedStyle(t).backgroundColor))];
      const tp = getComputedStyle(r.querySelector<HTMLElement>('[data-dbw="today-pill"]')!);
      return { bg: cs.backgroundColor, bb: cs.borderBottomWidth, labels, ticks, months, tp: { bg: tp.backgroundColor, c: tp.color } };
    });
    const rgb = (s: string) => s.match(/[\d.]+/g)!.map(Number);
    const lum = ([r, g, b]: number[]) => [r, g, b].map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a: string, b: string) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
    const cr = ruler.labels.map((l) => ({ ...l, cr: ratio(l.c, ruler.bg) }));
    L.data.ruler = { ...ruler, listPink, labels: cr.slice(0, 12) };
    L.check("V13-5", "the ruler's background is the List header's", !!listPink && ruler.bg === listPink, { ruler: ruler.bg, list: listPink });
    L.check("V13-5", "no hairline under the ruler", ruler.bb === "0px", ruler.bb);
    L.check("V13-5", "labels (months and week numbers) ≥ 4.5:1", cr.some((l) => l.k === "month") && cr.some((l) => l.k === "day") && cr.every((l) => l.cr >= 4.5), cr.filter((l) => l.cr < 4.5).slice(0, 4));
    L.check("V13-5", "ticks at 22% ink, month lines at 10%", ruler.ticks.length > 0 && ruler.months.length > 0 && ruler.ticks.every((t) => t === "rgba(28, 19, 15, 0.22)") && ruler.months.every((t) => t === "rgba(28, 19, 15, 0.1)"), { ticks: ruler.ticks, months: ruler.months });
    L.check("V13-5", "the Today pill: navy, white words", ruler.tp.bg === "rgb(42, 58, 82)" && ruler.tp.c === "rgb(255, 255, 255)", ruler.tp);
    /* the cursor chip over the chart */
    const sb = (await page.locator('[data-dbw="scroll"]').boundingBox())!;
    await page.mouse.move(sb.x + sb.width * 0.4, sb.y + 160); await page.waitForTimeout(150);
    const chip = await page.evaluate(() => {
      const c = document.querySelector<HTMLElement>('[data-dbw="cursor-chip"]')!, r = document.querySelector<HTMLElement>('[data-dbw="ruler"]')!.getBoundingClientRect(), b = c.getBoundingClientRect(), cs = getComputedStyle(c);
      return { hidden: c.hidden, bg: cs.backgroundColor, c: cs.color, sh: cs.boxShadow, inTop: b.top >= r.top - 0.5, inBot: b.bottom <= r.bottom + 0.5 };
    });
    L.data.chip = chip;
    L.check("V13-5", "the cursor chip: white, navy words, a 1.5px navy outline and no halo", !chip.hidden && chip.bg === "rgb(255, 255, 255)" && chip.c === "rgb(42, 58, 82)" && chip.sh === "rgb(42, 58, 82) 0px 0px 0px 1.5px inset", chip);
    L.check("V13-5", "the cursor chip sits inside the ruler", chip.inTop && chip.inBot, chip);
    if (SHOTS) await shot(page, `dates-bar-${vp.width}`, { x: sb.x, y: sb.y - 56, width: Math.min(sb.width, 900), height: 56 + 32 + 120 });
    await page.mouse.move(sb.x + sb.width * 0.4, sb.y - 200); await page.waitForTimeout(100);
    /* the edge chip, with today off the right */
    await setLeft(page, 0);
    const edge = await page.evaluate(() => { const e = document.querySelector<HTMLElement>('[data-dbw="today-edge"]')!, cs = getComputedStyle(e); return { hidden: e.hidden, t: e.textContent, bg: cs.backgroundColor, c: cs.color }; });
    L.data.edge = edge;
    L.check("V13-5", "the edge chip: navy, white words", !edge.hidden && edge.bg === "rgb(42, 58, 82)" && edge.c === "rgb(255, 255, 255)", edge);

    L.check("V13-1", "no page errors", errs.length === 0, errs.slice(0, 3));
    await fitAll(page);
    L.done(40);

    async function fitLeft(tag: string) {
      const f = await page.evaluate(() => {
        const sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!, l = sc.getBoundingClientRect().left, d = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!.dataset;
        const rows = [...sc.querySelectorAll<HTMLElement>('[data-dbw="row"]')];
        const out = rows.map((r) => {
          const ps = [...r.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].filter((b) => b.getBoundingClientRect().width > 0).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
          if (!ps.length) return null;
          const p = ps[0], cs = getComputedStyle(p);
          return { id: r.dataset.id!, dx: +(p.getBoundingClientRect().left - l).toFixed(2), round: parseFloat(cs.borderTopLeftRadius) > 0, first: Number(r.dataset.first), right: +(Math.max(...ps.map((x) => x.getBoundingClientRect().right)) - l).toFixed(1) };
        }).filter(Boolean) as { id: string; dx: number; round: boolean; first: number; right: number }[];
        return { n: out.length, d0: +d.d0!, cw: sc.clientWidth, sw: sc.scrollWidth, minDx: Math.min(...out.map((o) => o.dx)), near: out.filter((o) => o.dx < 23.5).slice(0, 4), square: out.filter((o) => !o.round).slice(0, 4), outside: out.filter((o) => o.first < +d.d0!).slice(0, 4), maxR: Math.max(...out.map((o) => o.right)) };
      });
      L.data[`left-${tag}`] = f;
      L.check("V13-3", `${tag}: every bar's left edge ≥ 24px inside the card`, f.n > 20 && f.near.length === 0, { minDx: f.minDx, near: f.near });
      L.check("V13-3", `${tag}: every first event inside the axis (no row clipped)`, f.outside.length === 0, f.outside);
      L.check("V13-3", `${tag}: every bar shows its rounded start`, f.square.length === 0, f.square);
      L.check("V13-3", `${tag}: no sideways scroll, and the right end inside the card`, f.sw <= f.cw && f.maxR <= f.cw + 0.5, { sw: f.sw, cw: f.cw, maxR: f.maxR });
    }
  });
}
