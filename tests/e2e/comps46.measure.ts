/**
 * Comparable titles v46 — locks L3 to L10 (design-refs/comps-v46/), on `seedComps46.mjs`, at 1366×900 and 1680×1000
 * with the sidebar as dev defaults; L7 also reads 1100. Each lock is a function returning its readings; `check()`
 * records them. L1 and L2 are unit locks (src/lib/compMatch.test.ts).
 *
 * ⚠️ RED FIRST, IN THE SAME RUN: with `CP46_PROVE=1` every lock runs a second time with its named mutation
 *    (comps46Mutate.mjs) and that run must go red. A lock nothing can redden is unproved, and the run fails saying so.
 *    Proofs land in reports/comps-v46/readings.json.
 * ⚠️ THE FIXTURE'S FACTS ARE STATED HERE FROM THE SEEDER, never read back from the page they test.
 * ⚠️ L6 AND L9 WRITE, AND RESTORE IN THE SAME RUN (L6 toggles back; L9 removes the cover it added; every lock re-seeds).
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { LIB, SIZES, dump, openCp, scrollTo, seed, storedWhen, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";
import { MUTATIONS } from "./comps46Mutate.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);
const PROVE = process.env.CP46_PROVE === "1";
mkdirSync("reports/comps-v46", { recursive: true });

/* ── the fixture (seedComps46.mjs) ── */
const K = { last: "cmp_cp46last", tide: "cmp_cp46tide", salt: "cmp_cp46salt", brit: "cmp_cp46brit", kest: "cmp_cp46kest", blnk: "cmp_cp46blnk" };
const FIX = {
  headline: "6 comparable titles",
  groups: [
    ["rec", "Recommended", [K.tide, K.last]],
    ["needs", "Need a few details before we can check them", [K.brit, K.blnk]],
    ["miss", "Not recommended", [K.salt, K.kest]],
  ] as [string, string, string[]][],
  cards: {
    [K.tide]: ["9 of 10", "Recommended", "4 of 11 agents asked for more"],
    [K.last]: ["6 of 8", "Recommended, alongside a book", "In a draft letter"],
    [K.brit]: ["5 of 10", "Needs its genre", "In a draft letter"],
    [K.blnk]: ["0 of 10", "Needs a few details", "Not used yet"],
    [K.salt]: ["7 of 10", "A household name", "1 of 5 agents asked for more"],
    [K.kest]: ["5 of 10", "Came out in 2019", "Not used yet"],
  } as Record<string, [string, string, string]>,
  ranked: [K.tide, K.salt],
  current: [K.last, K.brit],
  tidePills: {
    key: [["Genre", "1"], ["Age category", "1"], ["Last five years", "1"], ["Did well", "1"]],
    share: ["Readership", "Premise", "Voice", "Themes", "Setting", "Period", "Length"],
  },
  reminders: [
    "Query letter v1 went out with 3 queries. Tell us which comps it mentioned and they’ll count towards your results.",
    "Opening pages letter went out with 2 queries. Tell us which comps it mentioned and they’ll count towards your results.",
  ],
};
const NAVY = "rgb(42, 58, 82)";

type Fail = { lock: string; vp: number; what: string; got: unknown; want: unknown };
let fails: Fail[] = [];
let readings = 0;
const log: Record<string, unknown[]> = {};
function check(lock: string, vp: Vp, what: string, got: unknown, want: unknown, ok = JSON.stringify(got) === JSON.stringify(want)) {
  readings++;
  (log[`${lock}@${vp.width}`] ??= []).push({ what, got, ok });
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
const visibleText = (sel: string) => `(() => { const e = window.__q('${sel}'); return e && e.getBoundingClientRect().height > 0 ? e.textContent.replace(/\\s+/g, ' ').trim() : null; })()`;

/* ══ the locks ══════════════════════════════════════════════════════════════════════════════ */

type Lock = { name: string; run: (page: Page, vp: Vp, mut: () => Promise<void>) => Promise<void> };

const LOCKS: Lock[] = [
  /* L3 · the header: its words, no right-hand block, the headline's size, and its place against the Query Centre's */
  { name: "L3", run: async (page, vp, mut) => {
    await mut();
    const me = await ev<{ t: string; two: boolean; rc: number; fs: number; top: number; left: number; w: number; h: number; slim: string }>(page, `(() => {
      const h = window.__q('[data-wsnh="header"]'), r = h.getBoundingClientRect();
      return { t: window.__q('[data-wsnh="title"]').textContent, two: h.classList.contains('wsnh-hd--two'), rc: h.querySelector('.qc1531-rc')?.children.length ?? 0,
        fs: parseFloat(getComputedStyle(window.__q('[data-wsnh="title"]')).fontSize), top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height),
        slim: [...window.__qa('[data-wsnh="slim"] p, [data-wsnh="slim"] button')].map((e) => e.textContent).join(' | ') };
    })()`);
    check("L3", vp, "the headline", me.t, FIX.headline);
    check("L3", vp, "the header is the two-track form (no right-hand block)", [me.two, me.rc], [true, 0]);
    check("L3", vp, "the slim bar shows the headline and Add a comp only", me.slim, `${FIX.headline} | Add a comp`);
    const want = Math.min(66, Math.max(44, vp.width * 0.036));
    check("L3", vp, `the headline is clamp(44px, 3.6vw, 66px) = ${want.toFixed(1)}`, me.fs, want, Math.abs(me.fs - want) <= 0.5);
    const btns = await ev<string[]>(page, `[...window.__qa('[data-wsnh="header"] .qc1531-acts button')].map((b) => b.textContent)`);
    check("L3", vp, "the header's buttons", btns, ["+ Add a comp", "How it works"]);
    await openRoute(page, "/queries", vp);
    const qc = await ev<{ top: number; left: number; w: number } | null>(page, `(() => { const h = [...document.querySelectorAll('.qc1531-hd')].find((e) => e.getBoundingClientRect().height > 0); if (!h) return null; const r = h.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width) }; })()`);
    check("L3", vp, "the Query Centre's header was found", !!qc, true);
    if (qc) check("L3", vp, `top, left and width equal the Query Centre's (${qc.top}, ${qc.left}, ${qc.w})`, [me.top, me.left, me.w], [qc.top, qc.left, qc.w],
      Math.abs(me.top - qc.top) <= 1 && Math.abs(me.left - qc.left) <= 1 && Math.abs(me.w - qc.w) <= 1);
  } },

  /* L4 · the groups: headings in order, each comp under its outcome; under Your order, Recommended by largest share */
  { name: "L4", run: async (page, vp, mut) => {
    await mut();
    const g = await ev<[string, string, string[]][]>(page, `window.__qa('[data-cp="group-head"]').map((h) => [h.dataset.group, h.firstChild.textContent, window.__qa('[data-cp="tiles"][data-group="' + h.dataset.group + '"] [data-cp="card"]').map((c) => c.dataset.key)])`);
    check("L4", vp, "the groups, their headings and their cards in order", g, FIX.groups);
    const cards = await ev<Record<string, [string, string, string]>>(page, `Object.fromEntries(window.__qa('[data-cp="card"]').map((c) => [c.dataset.key, [c.querySelector('[data-cp="shares-n"]').textContent, c.querySelector('[data-cp="verdict"]').textContent, c.querySelector('[data-cp="card-foot"]').textContent]]))`);
    check("L4", vp, "each card's shares, verdict and foot", cards, FIX.cards);
    const marks = await ev<{ ranked: string[]; current: string[]; why: string | null; fix: string[] }>(page, `({
      ranked: window.__qa('[data-cp="card"]').filter((c) => c.querySelector('.cp46-pmark')).map((c) => c.dataset.key).sort(),
      current: window.__qa('[data-cp="card"]').filter((c) => c.querySelector('[data-cp="card-current"]')).map((c) => c.dataset.key).sort(),
      why: window.__q('[data-cp="group-head"][data-group="rec"] [data-cp="why"]')?.textContent ?? null,
      fix: window.__qa('[data-cp="card"]').filter((c) => c.querySelector('[data-cp="card-fix"]')).map((c) => c.dataset.key).sort(),
    })`);
    check("L4", vp, "the postmark on the ranked comps only", marks.ranked, [...FIX.ranked].sort());
    check("L4", vp, "the current-letter pill on the current letter's comps only", marks.current, [...FIX.current].sort());
    check("L4", vp, "Add details → on the comps that need details only", marks.fix, [K.blnk, K.brit].sort());
    check("L4", vp, "the Recommended heading's link", marks.why, "What makes a comp recommended?");
    /* the link opens the pop-up; Got it closes it */
    await page.click('[data-cp="group-head"][data-group="rec"] [data-cp="why"]');
    const pop = await ev<number>(page, `document.querySelectorAll('[data-cp="why-pop"] [data-cp="why-check"]').length`);
    check("L4", vp, "the pop-up lists the five checks", pop, 5);
    await page.click('[data-cp="why-ok"]');
    check("L4", vp, "Got it closes it", await ev<number>(page, `document.querySelectorAll('[data-cp="why-pop"]').length`), 0);
  } },

  /* L5 · the pills: folded on load; unfolded, the key row first (solid navy, failures outlined), then the shares */
  { name: "L5", run: async (page, vp, mut) => {
    check("L5", vp, "no pill is in the page on load", await ev<number>(page, `window.__qa('[data-cp="key-pill"], [data-cp="share-pill"]').length`), 0);
    for (const k of [K.tide, K.kest, K.salt]) await page.evaluate((key) => (window as any).__card(key).querySelector('[data-cp="shares"]').click(), k);
    await page.waitForTimeout(200);
    await mut();
    const read = (k: string) => ev<{ order: string[]; key: [string, string][]; share: string[]; bg: Record<string, string>; edge: Record<string, string>; exp: string }>(page, `(() => {
      const c = window.__card('${k}');
      const pills = [...c.querySelectorAll('[data-cp="key-pill"], [data-cp="share-pill"]')];
      return { order: pills.map((p) => p.dataset.cp), key: pills.filter((p) => p.dataset.cp === 'key-pill').map((p) => [p.textContent, p.dataset.ok]),
        share: pills.filter((p) => p.dataset.cp === 'share-pill').map((p) => p.textContent),
        bg: Object.fromEntries(pills.map((p) => [p.textContent, getComputedStyle(p).backgroundColor])),
        edge: Object.fromEntries(pills.map((p) => [p.textContent, getComputedStyle(p).boxShadow])),
        exp: c.querySelector('[data-cp="shares"]').getAttribute('aria-expanded') };
    })()`);
    const t = await read(K.tide);
    check("L5", vp, "Tidewater unfolds (aria-expanded)", t.exp, "true");
    check("L5", vp, "Tidewater: the key row comes first", t.order, [...Array(4).fill("key-pill"), ...Array(7).fill("share-pill")]);
    check("L5", vp, "Tidewater: the key pills", t.key, FIX.tidePills.key);
    check("L5", vp, "Tidewater: the share pills in order", t.share, FIX.tidePills.share);
    check("L5", vp, "a passing key pill is solid navy", t.bg["Genre"], NAVY);
    check("L5", vp, "a share pill is white", t.bg["Readership"], "rgb(255, 255, 255)");
    const kst = await read(K.kest);
    check("L5", vp, "Kestrel Hour: “Over five years old” fails", kst.key.find((x) => x[0] === "Over five years old"), ["Over five years old", "0"]);
    check("L5", vp, "a failing key pill is outlined, not solid", [kst.bg["Over five years old"], /inset/.test(kst.edge["Over five years old"])], ["rgba(0, 0, 0, 0)", true]);
    const s = await read(K.salt);
    check("L5", vp, "Salt Road: “Household name” fails, outlined", [s.key.find((x) => x[0] === "Household name"), s.bg["Household name"]], [["Household name", "0"], "rgba(0, 0, 0, 0)"]);
    /* folding again takes the pills away */
    await page.evaluate((key) => (window as any).__card(key).querySelector('[data-cp="shares"]').click(), K.tide);
    check("L5", vp, "a second click folds them away", await ev<number>(page, `window.__card('${K.tide}').querySelectorAll('[data-cp="key-pill"], [data-cp="share-pill"]').length`), 0);
  } },

  /* L6 · the detail drawer: a toggle saves at once and the score follows, in the drawer, on the card and in the store */
  { name: "L6", run: async (page, vp, mut) => {
    await page.evaluate((key) => (window as any).__card(key).querySelector('[data-cp="card-open"]').click(), K.tide);
    await page.waitForSelector('[data-hdr="comp-detail"] [data-cp="detail-shares"]', { timeout: 10_000 });
    const head = await ev<string[]>(page, `['detail-title', 'detail-shares', 'detail-shares-h'].map((p) => document.querySelector('[data-hdr="comp-detail"] [data-cp="' + p + '"]')?.textContent ?? null)`);
    check("L6", vp, "the drawer's title, score and heading", head, ["The Tidewater Line", "Shares 9 of 10", "What it shares with Murphy’s Day Out"]);
    const foot = await ev<string[]>(page, `[...document.querySelectorAll('[data-hdr="comp-detail"] [data-cp="detail-foot"] button')].map((b) => b.textContent)`);
    check("L6", vp, "the foot: Edit and Add to a letter", foot, ["Edit", "Add to a letter"]);
    await mut();
    await page.click('[data-hdr="comp-detail"] [data-cp="judge"][data-k="tone"]');
    await page.waitForTimeout(300);
    const after = await ev<[string | null, string | null, string | null]>(page, `[document.querySelector('[data-hdr="comp-detail"] [data-cp="judge"][data-k="tone"]')?.getAttribute('aria-pressed') ?? null,
      document.querySelector('[data-hdr="comp-detail"] [data-cp="detail-shares"]')?.textContent ?? null, window.__card('${K.tide}').querySelector('[data-cp="shares-n"]').textContent]`);
    check("L6", vp, "Tone on: pressed, the drawer and the card say 10 of 10", after, ["true", "Shares 10 of 10", "10 of 10"]);
    const d = await storedWhen(page, (x) => x.comps.find((c) => c.id === K.tide)?.shares?.tone === true, PROVE ? 5000 : 15_000);
    check("L6", vp, "stored: Tidewater's tone is shared", d.comps.find((c) => c.id === K.tide)?.shares?.tone ?? null, true);
    /* put it back, and the drawer stays open throughout */
    await page.click('[data-hdr="comp-detail"] [data-cp="judge"][data-k="tone"]');
    /* a call switched off is stored as no key at all (normalizeShares keeps only `true`) */
    const d2 = await storedWhen(page, (x) => x.comps.find((c) => c.id === K.tide)?.shares?.tone !== true, PROVE ? 5000 : 15_000);
    check("L6", vp, "restored: tone off again, stored as not shared", d2.comps.find((c) => c.id === K.tide)?.shares?.tone ?? null, null);
    check("L6", vp, "the drawer stayed open", await ev<number>(page, `document.querySelectorAll('[data-hdr="comp-detail"].is-in').length`), 1);
    await page.keyboard.press("Escape");
  } },

  /* L7 · nothing clipped at 1680, 1366 and 1100; the Scout beside the library, under it below 1160; cards in a row equal */
  { name: "L7", run: async (page, vp, mut) => {
    for (const w of [1680, 1366, 1100]) {
      await page.setViewportSize({ width: w, height: vp.height }); await page.waitForTimeout(500); await page.evaluate(LIB);
      await mut();
      const r = await ev<{ over: string[]; pageOver: number; side: string; rows: number[][] }>(page, `(() => {
        const over = [];
        for (const c of window.__qa('[data-cp="card"]')) {
          const cr = c.getBoundingClientRect();
          for (const e of c.querySelectorAll('button, span, b, em')) {
            /* v51: the wash is meant to be larger than the card and is clipped by it (decoration, aria-hidden) */
            if (e.closest('[data-cp="wash"]')) continue;
            const r = e.getBoundingClientRect(); if (!r.width) continue;
            if (r.right > cr.right + 0.5 || r.left < cr.left - 0.5) over.push(c.dataset.key + ':' + (e.dataset.cp || e.className || e.tagName));
          }
          if (c.scrollWidth > c.clientWidth + 1) over.push(c.dataset.key + ':scroll');
        }
        for (const e of window.__qa('[data-cp="banner"] h2, [data-cp="banner"] p, [data-cp="scout"] h2, [data-cp="scout-btn"], [data-cp="toolbar"] select, [data-cp="podium-title"]')) {
          if (e.scrollWidth > e.clientWidth + 1) over.push('clip:' + (e.dataset.cp || e.tagName));
        }
        const sc = window.__cp().closest('.wpg-scroll');
        const lib = window.__q('.cp46-main').getBoundingClientRect(), side = window.__q('[data-cp="side"]').getBoundingClientRect();
        const rows = {};
        for (const c of window.__qa('[data-cp="card"]')) { const b = c.getBoundingClientRect(); (rows[c.parentElement.dataset.group + '@' + Math.round(b.top)] ??= []).push(Math.round(b.height)); }
        return { over, pageOver: sc.scrollWidth - sc.clientWidth, side: side.left >= lib.right - 1 ? 'beside' : side.top >= lib.bottom - 1 ? 'under' : 'overlapping', rows: Object.values(rows) };
      })()`);
      check("L7", vp, `nothing in a card runs outside it at ${w}`, r.over, []);
      check("L7", vp, `the page does not scroll sideways at ${w}`, r.pageOver, 0, r.pageOver <= 1);
      check("L7", vp, `the Scout at ${w}`, r.side, w < 1160 ? "under" : "beside");
      check("L7", vp, `cards in a row are equal height at ${w}`, r.rows.filter((h) => Math.max(...h) - Math.min(...h) > 1), []);
    }
    await page.setViewportSize(vp); await page.waitForTimeout(300);
  } },

  /* L8 · every target is at least 24×24; the title's hit area covers the card, and the Shares toggle sits above it */
  { name: "L8", run: async (page, vp, mut) => {
    await mut();
    /* the TARGET is what takes the click: the search field is its whole pill (a label), a card's title is the card */
    const small = await ev<string[]>(page, `window.__qa('[data-cp="desk"] button, [data-cp="desk"] select, [data-cp="desk"] input:not([type="file"]), [data-cp="podium"] button')
      .filter((e) => e.getBoundingClientRect().width > 0)
      .map((e) => [e, e.matches('[data-cp="card-open"]') ? e.closest('[data-cp="card"]') : e.closest('label') ?? e])
      .filter(([, t]) => { const r = t.getBoundingClientRect(); return r.width < 24 || r.height < 24; })
      .map(([e, t]) => (e.dataset.cp || e.tagName) + ' ' + Math.round(t.getBoundingClientRect().width) + 'x' + Math.round(t.getBoundingClientRect().height))`);
    check("L8", vp, "no target under 24×24", small, []);
    for (const k of [K.tide, K.blnk]) {
      await scrollTo(page, `[data-cp="card"][data-key="${k}"]`, 120);
      const hits = await ev<string[]>(page, `(() => {
        const c = window.__card('${k}'), r = c.getBoundingClientRect();
        const at = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('[data-cp="card-open"]') ? 'open' : e.closest('[data-cp="shares"]') ? 'shares' : e.closest('[data-cp="card-fix"]') ? 'fix' : (e.dataset.cp || e.className || e.tagName)) : 'none'; };
        const s = c.querySelector('[data-cp="shares"], [data-cp="shares-line"]').getBoundingClientRect();
        const f = c.querySelector('[data-cp="card-fix"]');
        return [at(r.left + 6, r.top + 6), at(r.left + 6, r.bottom - 6), at(r.right - 6, r.bottom - 6), at((r.left + r.right) / 2, r.bottom - 10),
          c.querySelector('[data-cp="shares"]') && c.querySelector('button[data-cp="shares"]') ? at(s.left + 12, (s.top + s.bottom) / 2) : 'shares',
          f ? at(f.getBoundingClientRect().left + 8, (f.getBoundingClientRect().top + f.getBoundingClientRect().bottom) / 2) : 'nofix'];
      })()`);
      check("L8", vp, `${k}: the card's corners and foot open it; Shares and Add details are their own targets`, hits, k === K.tide ? ["open", "open", "open", "open", "shares", "nofix"] : ["open", "open", "open", "open", "shares", "fix"]);
    }
    /* clicking the card's foot opens the drawer (a real mouse click, on screen) */
    await scrollTo(page, `[data-cp="card"][data-key="${K.tide}"]`, 120);
    const foot = await ev<{ x: number; y: number }>(page, `(() => { const r = window.__card('${K.tide}').getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: r.bottom - 10 }; })()`);
    await page.mouse.click(foot.x, foot.y);
    const open = await page.waitForSelector('[data-hdr="comp-detail"].is-in', { timeout: 5000 }).then(() => true).catch(() => false);
    check("L8", vp, "a click on the card's foot opens its drawer", open, true);
    await page.keyboard.press("Escape");
  } },

  /* L9 · a 3 MB picture ends a thumbnail under 100 KB, 240 wide, on the card; Remove it deletes the file */
  { name: "L9", run: async (page, vp, mut) => {
    const openEdit = async () => {
      await page.evaluate((key) => (window as any).__card(key).querySelector('[data-cp="card-open"]').click(), K.kest);
      await page.click('[data-hdr="comp-detail"] [data-cp="detail-edit"]');
      await page.waitForSelector('[data-cf="cover-file"]', { state: "attached", timeout: 10_000 });
    };
    await openEdit();
    /* a 3 MB picture made in the page: noise does not compress */
    const made = await ev<number>(page, `(async () => {
      const c = document.createElement('canvas'); c.width = 1100; c.height = 1650; const x = c.getContext('2d');
      const img = x.createImageData(c.width, c.height); for (let i = 0; i < img.data.length; i++) img.data[i] = (i % 4 === 3) ? 255 : (Math.random() * 256) | 0;
      x.putImageData(img, 0, 0);
      const b = await new Promise((r) => c.toBlob(r, 'image/png'));
      window.__big = new File([b], 'cover.png', { type: 'image/png' });
      return b.size;
    })()`);
    check("L9", vp, "the picture chosen is at least 3 MB", made, ">= 3 MB", made >= 3 * 1024 * 1024);
    await mut();
    await page.evaluate(() => {
      const inp = document.querySelector('[data-cf="cover-file"]') as HTMLInputElement;
      const dt = new DataTransfer(); dt.items.add((window as any).__big); inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForSelector('[data-cf="cover"] img', { timeout: 10_000 }).catch(() => undefined);
    await page.click('[data-cf="save"]');
    const d = await storedWhen(page, (x) => !!x.comps.find((c) => c.id === K.kest)?.coverUrl, PROVE ? 6000 : 20_000);
    const url = d.comps.find((c) => c.id === K.kest)?.coverUrl as string | undefined;
    check("L9", vp, "stored: Kestrel Hour has a cover under the writer's own folder", !!url && url.includes(encodeURIComponent(`users/${d.uid}/compCovers/`)), true);
    if (url) {
      const got = await page.evaluate(async (u) => {
        const r = await fetch(u); const b = await r.blob();
        const bm = await createImageBitmap(b);
        return { ok: r.ok, size: b.size, type: b.type, w: bm.width };
      }, url);
      check("L9", vp, "the stored file is a JPEG under 100 KB, 240 wide", [got.ok, got.type, got.w, got.size < 100 * 1024], [true, "image/jpeg", 240, true]);
      log[`L9@${vp.width}`].push({ what: "the thumbnail's bytes", got: got.size });
      await page.waitForTimeout(800);
      const shown = await ev<string | null>(page, `window.__card('${K.kest}').querySelector('[data-cp="cover"] img')?.getAttribute('src') ?? null`);
      check("L9", vp, "the card shows the cover", shown, url);
      /* Remove it: the comp has no cover, and once the Undo has gone the file is deleted */
      await openEdit();
      await page.click('[data-cf="cover-remove"]');
      await page.click('[data-cf="save"]');
      const d2 = await storedWhen(page, (x) => !x.comps.find((c) => c.id === K.kest)?.coverUrl);
      check("L9", vp, "stored: the cover is gone from the comp", d2.comps.find((c) => c.id === K.kest)?.coverUrl ?? null, null);
      /* asked of the Storage emulator itself, as its owner (the emulator answers an old download URL with 403, not 404) */
      const path = decodeURIComponent(new URL(url).pathname.split("/o/")[1]);
      const object = async () => (await fetch(`http://127.0.0.1:9195/v0/b/demo-scriptally.appspot.com/o/${encodeURIComponent(path)}`, { headers: { Authorization: "Bearer owner" } })).status;
      check("L9", vp, "inside the Undo's time the file is still there", await object(), 200);
      await page.waitForTimeout(7500);
      check("L9", vp, "the file is deleted (404) once the Undo has gone", await object(), 404);
    }
  } },

  /* L10 · the reminder: one letter at a time, oldest first; Later hides it for this visit; a reload brings it back */
  { name: "L10", run: async (page, vp, mut) => {
    check("L10", vp, "the oldest letter's line", await ev<string | null>(page, visibleText('[data-cp="reminder"] p')), FIX.reminders[0]);
    const btns = await ev<string[]>(page, `window.__qa('[data-cp="reminder"] button').map((b) => b.textContent)`);
    check("L10", vp, "its two actions", btns, ["Choose its comps →", "Later"]);
    await page.click('[data-cp="reminder-later"]');
    await page.waitForTimeout(300);
    check("L10", vp, "Later: the next letter's line", await ev<string | null>(page, visibleText('[data-cp="reminder"] p')), FIX.reminders[1]);
    await page.click('[data-cp="reminder-later"]');
    await page.waitForTimeout(300);
    check("L10", vp, "Later again: no line", await ev<number>(page, `window.__qa('[data-cp="reminder"]').length`), 0);
    /* a reload is a new visit */
    await openCp(page, vp);
    await mut();
    check("L10", vp, "after a reload the oldest letter's line is back", await ev<string | null>(page, visibleText('[data-cp="reminder"] p')), FIX.reminders[0]);
    /* Choose its comps opens the picker on that letter */
    if (await page.locator('[data-cp="reminder-go"]').isVisible()) {
      await page.click('[data-cp="reminder-go"]');
      const pk = await page.waitForSelector('[data-cv="picker"]', { timeout: 5000 }).then(() => true).catch(() => false);
      check("L10", vp, "Choose its comps opens the picker", pk, true);
      await page.keyboard.press("Escape");
    }
  } },
];

const proofs: Record<string, Record<number, boolean>> = {};

for (const vp of SIZES) {
  test(`CP46 at ${vp.width}`, async ({ page }) => {
    /* CP46_ONLY=L3,L9 runs those locks alone */
    const only = (process.env.CP46_ONLY ?? "").split(",").filter(Boolean);
    for (const lock of LOCKS) {
      if (only.length && !only.includes(lock.name)) continue;
      for (const mutated of PROVE ? [false, true] : [false]) {
        seed();
        await openCp(page, vp);
        const before = fails.length;
        await lock.run(page, vp, mutated ? () => mutate(page, lock.name) : async () => undefined);
        if (mutated) {
          const went = fails.length > before;
          (proofs[lock.name] ??= {})[vp.width] = went;
          fails = fails.slice(0, before);
          if (!went) fails.push({ lock: lock.name, vp: vp.width, what: "UNPROVED: its mutation did not redden it", got: "green", want: "red" });
        }
      }
    }
  });
}

test("CP46 · the run measured enough, and nothing failed", () => {
  writeFileSync("reports/comps-v46/readings.json", JSON.stringify({ readings, fails, proofs, log }, null, 2));
  if (!process.env.CP46_ONLY) expect(readings, "too few readings: a lock measured nothing").toBeGreaterThan(PROVE ? 120 : 60);
  expect(fails).toEqual([]);
});

test.afterAll(() => { seed("--restore"); });
