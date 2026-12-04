/**
 * Comparable titles v51 — locks M1 to M8 (design-refs/comps-v51/), on v46's `seedComps46.mjs`, at 1680×1000, 1366×768
 * and 1100×900 with the sidebar as dev defaults. M9 is v46's own spec (comps46.measure.ts), run beside this one.
 * M2, M3 and M6 also have unit halves (src/components/manuscripts/comps46/comps51.test.tsx).
 *
 * ⚠️ RED FIRST, IN THE SAME RUN: with `CP51_PROVE=1` every lock runs a second time with its named mutation
 *    (comps51Mutate.mjs) and that run must go red. A lock nothing can redden is unproved, and the run fails saying so.
 *    Proofs land in reports/comps-v51/readings.json.
 * ⚠️ A LOCK THAT CANNOT FIND ITS SUBJECT HAS FAILED, never skipped: every query that comes back empty is a reading.
 * ⚠️ M1 WRITES (a cover on The Tidewater Line, through the page's own upload) AND RESTORES: every lock re-seeds the
 *    fixture, and the run ends with `--restore`. M6's "Tell me when it's ready" is clicked twice, back to as it was.
 * ⚠️ THE FIXTURE'S FACTS ARE STATED HERE FROM THE SEEDER, never read back from the page they test.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openCp, scrollTo, seed, storedWhen, type Vp } from "./comps46Lib";
import { MUTATIONS } from "./comps51Mutate.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);

const PROVE = process.env.CP51_PROVE === "1";
mkdirSync("reports/comps-v51", { recursive: true });

const SIZES51: Vp[] = [{ width: 1680, height: 1000 }, { width: 1366, height: 768 }, { width: 1100, height: 900 }];
/* ── the fixture (seedComps46.mjs) ── */
const K = { last: "cmp_cp46last", tide: "cmp_cp46tide", salt: "cmp_cp46salt", brit: "cmp_cp46brit", kest: "cmp_cp46kest", blnk: "cmp_cp46blnk" };
const TITLE: Record<string, string> = { [K.last]: "Last Crossing", [K.tide]: "The Tidewater Line", [K.salt]: "Salt Road", [K.brit]: "Bright Water", [K.kest]: "Kestrel Hour", [K.blnk]: "Blank" };
/** "Shares x of y" per comp, from the seeder's details (comps46.measure.ts's FIX.cards) */
const SHARES: Record<string, [number, number]> = { [K.tide]: [9, 10], [K.last]: [6, 8], [K.brit]: [5, 10], [K.blnk]: [0, 10], [K.salt]: [7, 10], [K.kest]: [5, 10] };
/** the ref's five cloth colours, as the browser reports them */
const CLOTH = ["rgb(233, 223, 203)", "rgb(237, 211, 200)", "rgb(213, 223, 233)", "rgb(230, 225, 217)", "rgb(240, 227, 196)"];

type Fail = { lock: string; vp: number; what: string; got: unknown; want: unknown };
let fails: Fail[] = [];
let readings = 0;
const log: Record<string, unknown[]> = {};
function check(lock: string, vp: Vp, what: string, got: unknown, want: unknown, ok = JSON.stringify(got) === JSON.stringify(want)) {
  readings++;
  (log[`${lock}@${vp.width}x${vp.height}`] ??= []).push({ what, got, ok });
  if (!ok) fails.push({ lock, vp: vp.width, what, got, want });
}
const ev = <T,>(page: Page, f: string): Promise<T> => page.evaluate(f) as Promise<T>;
async function mutate(page: Page, lock: string) {
  const m = (MUTATIONS as Record<string, { css?: string; js?: string }>)[lock];
  if (!m) throw new Error(`no mutation named for ${lock}`);
  if (m.css) await page.addStyleTag({ content: m.css });
  if (m.js) await page.evaluate(m.js);
  await page.waitForTimeout(150);
}
/** a cover's box, its transforms (its own and its picture's) and what it draws */
const coverOf = (sel: string) => `(() => {
  const c = document.querySelector(${JSON.stringify(sel)});
  if (!c) return null;
  const img = c.querySelector('img'), jk = c.querySelector('[data-cp="jacket"]');
  /* the LAID-OUT size (offsetWidth/Height): the podium tilts its whole card, which would swell a bounding box; a tilt on
     the cover itself is read separately, from its computed transform */
  return { w: c.offsetWidth, h: c.offsetHeight, t: getComputedStyle(c).transform, it: img ? getComputedStyle(img).transform : 'none',
    draws: img ? 'img' : jk ? 'jacket' : 'nothing', src: img ? img.getAttribute('src') : null };
})()`;
const cardSel = (k: string) => `[data-cp="page"] [data-cp="card"][data-key="${k}"]`;

async function openEdit(page: Page, key: string) {
  await page.evaluate((k) => (window as any).__card(k).querySelector('[data-cp="card-open"]').click(), key);
  await page.click('[data-hdr="comp-detail"] [data-cp="detail-edit"]');
  await page.waitForSelector('[data-cf="cover-file"]', { state: "attached", timeout: 10_000 });
}

type Lock = { name: string; run: (page: Page, vp: Vp, mut: () => Promise<void>) => Promise<void> };
const LOCKS: Lock[] = [
  /* M1 · a card's cover is 84 × 126 and upright, with a cover (uploaded here) and without; the other places' sizes */
  { name: "M1", run: async (page, vp, mut) => {
    await openEdit(page, K.tide);
    await page.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 600; c.height = 900; const x = c.getContext("2d")!;
      const g = x.createLinearGradient(0, 0, 600, 900); g.addColorStop(0, "#1f4e55"); g.addColorStop(1, "#b9573f"); x.fillStyle = g; x.fillRect(0, 0, 600, 900);
      const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      const inp = document.querySelector('[data-cf="cover-file"]') as HTMLInputElement;
      const dt = new DataTransfer(); dt.items.add(new File([b!], "cover.png", { type: "image/png" })); inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForSelector('[data-cf="cover"] img', { timeout: 10_000 }).catch(() => undefined);
    await page.click('[data-cf="save"]');
    const d = await storedWhen(page, (x) => !!x.comps.find((c) => c.id === K.tide)?.coverUrl, 20_000);
    const url = d.comps.find((c) => c.id === K.tide)?.coverUrl ?? null;
    check("M1", vp, "a cover was uploaded for The Tidewater Line", !!url, true);
    await page.waitForFunction((k) => !!(window as any).__card(k)?.querySelector('[data-cp="cover"] img'), K.tide, { timeout: 10_000 }).catch(() => undefined);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(400);
    await mut();
    const want = (w: number, h: number, draws: string) => ({ w, h, t: "none", it: "none", draws });
    const pick = (c: any) => (c ? { w: c.w, h: c.h, t: c.t, it: c.it, draws: c.draws } : null);
    const withCover = await ev<any>(page, coverOf(`${cardSel(K.tide)} [data-cp="cover"]`));
    check("M1", vp, "a card with a cover: 84 × 126, upright, its picture", pick(withCover), want(84, 126, "img"));
    check("M1", vp, "the card's cover is the stored URL", withCover?.src ?? null, url);
    const without = await ev<any>(page, coverOf(`${cardSel(K.kest)} [data-cp="cover"]`));
    check("M1", vp, "a card without a cover: 84 × 126, upright, the typed jacket", pick(without), want(84, 126, "jacket"));
    const scout = await ev<any>(page, coverOf('[data-cp="page"] [data-cp="scout-example"] [data-cp="cover"]'));
    check("M1", vp, "the Scout's example: 120 × 180, upright, the typed jacket", pick(scout), want(120, 180, "jacket"));
    const pod = await ev<any>(page, coverOf(`[data-cp="page"] [data-cp="podium-col"][data-key="${K.tide}"] [data-cp="cover"]`));
    check("M1", vp, "the podium card: 52 × 78, its picture", pod ? [pod.w, pod.h, pod.draws, pod.src] : null, [52, 78, "img", url]);
    await page.evaluate((k) => (window as any).__card(k).querySelector('[data-cp="card-open"]').click(), K.tide);
    await page.waitForSelector('[data-hdr="comp-detail"].is-in', { timeout: 5000 }).catch(() => undefined);
    await page.waitForTimeout(400);
    const head = await ev<any>(page, coverOf('[data-hdr="comp-detail"] [data-cp="detail-head"] [data-cp="cover"]'));
    check("M1", vp, "the drawer head: 48 × 72, its picture", head ? [head.w, head.h, head.draws, head.src] : null, [48, 72, "img", url]);
    await page.keyboard.press("Escape");
  } },

  /* M2 · a comp without a cover shows the typed jacket with its title, on one of the five cloths; no blank panel anywhere */
  { name: "M2", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<{ per: Record<string, unknown>; blank: string[]; covers: number }>(page, `(() => {
      const per = {};
      for (const k of ${JSON.stringify(Object.keys(TITLE))}) {
        const c = window.__card(k)?.querySelector('[data-cp="cover"]');
        const j = c?.querySelector('[data-cp="jacket"]');
        const vis = j && j.getBoundingClientRect().width > 0 && getComputedStyle(j).display !== 'none';
        per[k] = vis ? [j.getAttribute('aria-hidden'), j.querySelector('.cp51-jk-t')?.textContent ?? null, getComputedStyle(j).backgroundColor] : null;
      }
      const all = [...document.querySelectorAll('[data-cp="page"] [data-cp="cover"], [data-hdr="comp-detail"] [data-cp="cover"]')];
      const blank = all.filter((c) => { const i = c.querySelector('img'), j = c.querySelector('[data-cp="jacket"]');
        const shown = (e) => e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none';
        return !shown(i) && !shown(j); }).map((c) => (c.closest('[data-key]')?.dataset.key ?? c.closest('[data-cp]')?.dataset.cp ?? '?'));
      return { per, blank, covers: all.length };
    })()`);
    for (const [k, t] of Object.entries(TITLE)) {
      const got = r.per[k] as [string, string, string] | null;
      check("M2", vp, `${t}: the typed jacket, aria-hidden, with its title`, got ? [got[0], got[1]] : null, ["true", t]);
      check("M2", vp, `${t}: its cloth is one of the five`, got?.[2] ?? null, "one of CLOTH", !!got && CLOTH.includes(got[2]));
    }
    check("M2", vp, "covers were found on the page", r.covers, ">= 7", r.covers >= 7);
    check("M2", vp, "no blank panel remains anywhere", r.blank, []);
    check("M2", vp, "no v46 blank-panel class remains", await ev<number>(page, `document.querySelectorAll('.cp46-cvi.is-none').length`), 0);
  } },

  /* M3 · the meter: as many segments as "of y", as many filled as "x", for a book (10) and a film (8) */
  { name: "M3", run: async (page, vp, mut) => {
    await mut();
    for (const k of [K.tide, K.last, K.kest]) {
      const r = await ev<{ words: string | null; all: number; on: number; hidden: string | null } | null>(page, `(() => {
        const c = window.__card('${k}'); if (!c) return null;
        const m = c.querySelector('[data-cp="meter"]');
        return { words: c.querySelector('[data-cp="shares-n"]')?.textContent ?? null, all: m ? m.querySelectorAll('i').length : -1, on: m ? m.querySelectorAll('i.is-on').length : -1, hidden: m?.getAttribute('aria-hidden') ?? null };
      })()`);
      const [n, of] = SHARES[k];
      check("M3", vp, `${TITLE[k]}: "Shares ${n} of ${of}", ${of} segments, ${n} filled, aria-hidden`, r, { words: `${n} of ${of}`, all: of, on: n, hidden: "true" });
    }
    /* navy when shared, pale when not */
    const cols = await ev<string[]>(page, `(() => { const m = window.__card('${K.tide}')?.querySelector('[data-cp="meter"]'); if (!m) return [];
      return [getComputedStyle(m.querySelector('i.is-on')).backgroundColor, getComputedStyle(m.querySelector('i:not(.is-on)')).backgroundColor]; })()`);
    check("M3", vp, "a shared segment is navy, an unshared one pale", cols, ["rgb(42, 58, 82)", "rgb(231, 223, 212)"]);
  } },

  /* M4 · the wash takes no clicks: a click on the card where the wash is opens the detail drawer */
  { name: "M4", run: async (page, vp, mut) => {
    await scrollTo(page, cardSel(K.blnk).replace('[data-cp="page"] ', ""), 120);
    await mut();
    const at = await ev<{ x: number; y: number; inWash: boolean; washH: number } | null>(page, `(() => {
      const c = window.__card('${K.blnk}'), w = c?.querySelector('[data-cp="wash"]'); if (!c || !w) return null;
      const r = c.getBoundingClientRect(), wr = w.getBoundingClientRect();
      const x = r.right - 40, y = r.top + 110;
      return { x, y, inWash: x > wr.left && x < wr.right && y > wr.top && y < wr.bottom, washH: Math.round(wr.height) };
    })()`);
    check("M4", vp, "the card's wash is found, 170 high", at?.washH ?? null, 170);
    check("M4", vp, "the point clicked is inside the wash", at?.inWash ?? null, true);
    if (at) {
      await page.mouse.click(at.x, at.y);
      const open = await page.waitForSelector('[data-hdr="comp-detail"].is-in', { timeout: 4000 }).then(() => true).catch(() => false);
      check("M4", vp, "the click opens the card's detail drawer", open, true);
      if (open) {
        check("M4", vp, "…for that card", await ev<string | null>(page, `document.querySelector('[data-hdr="comp-detail"] [data-cp="detail-title"]')?.textContent ?? null`), TITLE[K.blnk]);
        await page.keyboard.press("Escape");
      }
    }
  } },

  /* M5 · "Add details" is at least 24 × 24 and opens the edit drawer at the matching fields */
  { name: "M5", run: async (page, vp, mut) => {
    await mut();
    for (const k of [K.blnk, K.brit]) {
      await scrollTo(page, cardSel(k).replace('[data-cp="page"] ', ""), 120);
      const b = await ev<{ w: number; h: number; x: number; y: number; bg: string } | null>(page, `(() => { const f = window.__card('${k}')?.querySelector('[data-cp="card-fix"]'); if (!f) return null;
        const r = f.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2, bg: getComputedStyle(f).backgroundColor }; })()`);
      check("M5", vp, `${TITLE[k]}: "Add details" is at least 24 × 24`, b ? [b.w >= 24, b.h >= 24] : null, [true, true]);
      check("M5", vp, `${TITLE[k]}: it is a navy button, 32 high`, b ? [b.bg, Math.round(b.h)] : null, ["rgb(42, 58, 82)", 32]);
      if (!b) continue;
      await page.mouse.click(b.x, b.y);
      await page.waitForTimeout(700);
      const f = await ev<{ id: string | null; drawer: boolean; seen: boolean }>(page, `(() => { const a = document.activeElement; const r = a?.getBoundingClientRect();
        return { id: a?.id ?? null, drawer: !!a?.closest('.cv-layer.cf, [data-cf]'), seen: !!r && r.top >= 0 && r.bottom <= innerHeight }; })()`);
      check("M5", vp, `${TITLE[k]}: the edit drawer opens on the genre field, in view`, f, { id: "cpv-f-genre", drawer: true, seen: true });
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
    }
  } },

  /* M6 · in the Scout, the two pictures of buttons cannot be reached with Tab nor seen by the accessibility tree;
         "Tell me when it's ready" still works */
  { name: "M6", run: async (page, vp, mut) => {
    await mut();
    const acts = await ev<{ found: boolean; focusable: number; hidden: boolean } | null>(page, `(() => { const a = window.__q('[data-cp="scout-acts"]'); if (!a) return null;
      const f = [...a.querySelectorAll('*')].filter((e) => e.tabIndex >= 0 || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName));
      return { found: true, focusable: f.length, hidden: !!a.closest('[aria-hidden="true"]') }; })()`);
    check("M6", vp, "the two pictures: found, nothing focusable, inside aria-hidden", acts, { found: true, focusable: 0, hidden: true });
    const tree = await page.locator('[data-cp="page"] [data-cp="scout"]').ariaSnapshot().catch(() => "");
    check("M6", vp, "the Scout's accessibility tree was read", tree.length > 0, true);
    check("M6", vp, "the accessibility tree has neither picture", [/Add to my library/.test(tree), /Not for me/.test(tree)], [false, false]);
    check("M6", vp, "…and has the real button", /Tell me when it/.test(tree), true);
    /* Tab from the library's last control: the next stops are the Scout's, and only its real button */
    await page.evaluate(() => (document.querySelector('[data-cp="page"] [data-cp="add-foot"]') as HTMLElement)?.focus());
    const stops: string[] = [];
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      stops.push(await ev<string>(page, `(() => { const a = document.activeElement; return a?.closest('[data-cp="scout-acts"]') ? 'PICTURE' : (a?.dataset.cp || a?.tagName || 'none'); })()`));
    }
    check("M6", vp, "Tab reaches “Tell me when it’s ready” and never a picture", [stops.includes("scout-btn"), stops.includes("PICTURE")], [true, false]);
    log[`M6@${vp.width}x${vp.height}`].push({ what: "the Tab stops after Add a comp", got: stops });
    /* it still works: pressed, its words change and the snackbar says so; pressed again, back as it was */
    const btn = page.locator('[data-cp="page"] [data-cp="scout-btn"]');
    const before = await btn.getAttribute("aria-pressed");
    await btn.click();
    /* the snackbar is waited for (at most 4 s), never read after a fixed pause: under load it can be late */
    const said = await page.waitForFunction(() => [...document.querySelectorAll('.sa-toast, [data-pa="snack"]')].some((e) => /We’ll let you know when the Scout is ready\./.test(e.textContent ?? "")),
      null, { timeout: 4000 }).then(() => true).catch(() => false);
    const after = [await btn.getAttribute("aria-pressed"), (await btn.textContent())?.trim()];
    check("M6", vp, "pressed: “We’ll let you know”", after, ["true", "We’ll let you know"]);
    check("M6", vp, "the snackbar's words, as today", said, true);
    await btn.click();
    await page.waitForTimeout(800);
    check("M6", vp, "pressed again: back as it was", await btn.getAttribute("aria-pressed"), before);
  } },

  /* M7 · nothing overflows sideways and no text outside a typed jacket is clipped */
  { name: "M7", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<{ over: string[]; clip: string[]; pageOver: number; side: string; rows: number[][]; cards: number }>(page, `(() => {
      const deco = (e) => !!e.closest('[data-cp="wash"], [data-cp="jacket"]');
      const over = [], clip = [];
      const inside = (box, sel, tag) => {
        const br = box.getBoundingClientRect();
        for (const e of box.querySelectorAll(sel)) {
          if (deco(e)) continue;
          const r = e.getBoundingClientRect(); if (!r.width) continue;
          if (r.right > br.right + 0.5 || r.left < br.left - 0.5) over.push(tag + ':' + (e.dataset.cp || e.className || e.tagName));
        }
      };
      const cards = window.__qa('[data-cp="card"]');
      for (const c of cards) { inside(c, 'button, span, b, em, i', c.dataset.key); if (c.scrollWidth > c.clientWidth + 1) over.push(c.dataset.key + ':scroll'); }
      const sc = window.__q('[data-cp="scout"]'); if (sc) inside(sc, 'button, span, b, em, p, li, h2, img', 'scout');
      for (const e of window.__qa('[data-cp="desk"] *, [data-cp="podium"] *')) {
        if (deco(e) || !e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const cs = getComputedStyle(e);
        if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) clip.push(e.dataset.cp || e.className || e.tagName);
        if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) clip.push('ellipsis:' + (e.dataset.cp || e.className || e.tagName));
      }
      const scr = window.__cp().closest('.wpg-scroll');
      const lib = window.__q('.cp46-main').getBoundingClientRect(), side = window.__q('[data-cp="side"]').getBoundingClientRect();
      const rows = {};
      for (const c of cards) { const b = c.getBoundingClientRect(); (rows[c.parentElement.dataset.group + '@' + Math.round(b.top)] ??= []).push(Math.round(b.height)); }
      return { over, clip, pageOver: scr.scrollWidth - scr.clientWidth, cards: cards.length,
        side: side.left >= lib.right - 1 ? 'beside' : side.top >= lib.bottom - 1 ? 'under' : 'overlapping', rows: Object.values(rows) };
    })()`);
    check("M7", vp, "the cards were found", r.cards, 6);
    check("M7", vp, "nothing in a card or the Scout runs outside it", r.over, []);
    check("M7", vp, "no text outside a jacket is clipped", r.clip, []);
    check("M7", vp, "the page does not scroll sideways", r.pageOver, 0, r.pageOver <= 1);
    check("M7", vp, "the Scout's place", r.side, vp.width < 1160 ? "under" : "beside");
    check("M7", vp, "cards in a row are equal height", r.rows.filter((h) => Math.max(...h) - Math.min(...h) > 1), []);
    const colW = await ev<number>(page, `Math.round(window.__q('[data-cp="side"]').getBoundingClientRect().width)`);
    check("M7", vp, "the Scout column's width", colW, vp.width < 1160 ? "the library's" : vp.width >= 1200 ? 392 : 348, vp.width < 1160 ? colW > 392 : colW === (vp.width >= 1200 ? 392 : 348));
  } },

  /* M8 · the Scout is pinned at a window tall enough to hold it, and not pinned at 1366 × 768 */
  { name: "M8", run: async (page, vp, mut) => {
    if (vp.width < 1160) { await mut(); check("M8", vp, "under the library below 1160: never pinned", await ev<string>(page, `getComputedStyle(window.__q('[data-cp="side"]')).position`), "static"); return; }
    const cases: Vp[] = vp.height === 768 ? [vp] : [{ width: vp.width, height: 1500 }];
    for (const c of cases) {
      await page.setViewportSize(c); await page.waitForTimeout(600);
      await mut();
      const m = await ev<{ fits: boolean; pin: string | null; top0: number; top1: number; stickyTop: number }>(page, `(async () => {
        const s = window.__q('[data-cp="side"]'), sc = window.__cp().closest('.wpg-scroll');
        const stickyTop = parseFloat(getComputedStyle(s).top) || 0;
        const fits = stickyTop + s.offsetHeight + 24 <= sc.clientHeight;
        sc.scrollTop = 0; await new Promise((r) => setTimeout(r, 200));
        const top0 = s.getBoundingClientRect().top - sc.getBoundingClientRect().top;
        sc.scrollTop = 700; await new Promise((r) => setTimeout(r, 300));
        const top1 = s.getBoundingClientRect().top - sc.getBoundingClientRect().top;
        sc.scrollTop = 0;
        return { fits, pin: s.getAttribute('data-pin'), top0: Math.round(top0), top1: Math.round(top1), stickyTop };
      })()`);
      const tall = c.height !== 768;
      check("M8", c, `at ${c.width}×${c.height} the column ${tall ? "fits" : "does not fit"} under the slim header`, m.fits, tall);
      check("M8", c, `at ${c.width}×${c.height} it is ${tall ? "" : "not "}pinned (data-pin)`, m.pin, tall ? "1" : "0");
      check("M8", c, `at ${c.width}×${c.height}, scrolled 700, it ${tall ? "stays at its sticky top" : "scrolls with the page"}`,
        tall ? Math.abs(m.top1 - m.stickyTop) <= 1 : m.top1 < m.top0 - 300, true);
      (log[`M8@${c.width}x${c.height}`] ??= []).push({ what: "the readings", got: m });
    }
    await page.setViewportSize(vp); await page.waitForTimeout(300);
  } },
];

const proofs: Record<string, Record<string, boolean>> = {};

for (const vp of SIZES51) {
  test(`CP51 at ${vp.width}×${vp.height}`, async ({ page }) => {
    /* CP51_ONLY=M1,M4 runs those locks alone */
    const only = (process.env.CP51_ONLY ?? "").split(",").filter(Boolean);
    for (const lock of LOCKS) {
      if (only.length && !only.includes(lock.name)) continue;
      for (const mutated of PROVE ? [false, true] : [false]) {
        seed();
        await openCp(page, vp);
        const before = fails.length;
        await lock.run(page, vp, mutated ? () => mutate(page, lock.name) : async () => undefined);
        if (mutated) {
          const went = fails.length > before;
          (proofs[lock.name] ??= {})[`${vp.width}x${vp.height}`] = went;
          fails = fails.slice(0, before);
          if (!went) fails.push({ lock: lock.name, vp: vp.width, what: "UNPROVED: its mutation did not redden it", got: "green", want: "red" });
        }
      }
    }
    if (!PROVE) await page.screenshot({ path: `reports/comps-v51/page-${vp.width}x${vp.height}.png`, fullPage: false });
  });
}

test("CP51 · the run measured enough, and nothing failed", () => {
  writeFileSync("reports/comps-v51/readings.json", JSON.stringify({ readings, fails, proofs, log }, null, 2));
  if (!process.env.CP51_ONLY) expect(readings, "too few readings: a lock measured nothing").toBeGreaterThan(PROVE ? 200 : 100);
  expect(fails).toEqual([]);
});

test.afterAll(() => { seed("--restore"); });
