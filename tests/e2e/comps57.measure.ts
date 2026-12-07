/**
 * Comparable titles v57 — the locks that still apply after v61, run as v61's P12 (design-refs/comps-v57/; v61's own
 * locks are tests/e2e/comps61.measure.ts), over v46's `seedComps46.mjs` on the emulator's harness account, at 1680,
 * 1440, 1288 and 1100 wide (900 high), the sidebar as dev defaults. N4 also has unit halves
 * (src/components/manuscripts/comps57/comps57.test.tsx).
 *
 *   N2  the active "Comparable titles" tab is the colour of the page under it
 *   N3  no navy workspace header, slim header, side column, cover, jacket, wash, meter or postmark
 *   N4  a checked card's ring reads its "Shares x of y" line (a book, of 10; a film, of 8); a comp given a photo
 *       (uploaded here, through the page's own edit drawer) shows it in place of the icon; one without shows its
 *       kind's icon. v61: a comp that needs details has no line (its dashed ring is P7)
 *   N5  a card opens the panel; "Voice" changes the figure in the panel and on the card behind it, the panel staying
 *       open; Esc closes it and focus returns to the card
 *   N6  Results: the four counts add to the queries count, and the table has that many rows
 *   N8  the notice shows for the seeded letter with no comps recorded and goes once they are chosen
 *   N11 v46/v51 locks that still apply: the grouping (v46 L4's groups, headings and card order), the "What makes a
 *       comp recommended?" pop-up's five checks, the cover upload (v46 L9: a 3 MB picture ends a JPEG thumbnail under
 *       100 KB, 240 wide)
 * RETIRED in v61 (tests/e2e/RETIRED-comps-v61.md): N1 (the header and the edges equal to Query letters': v61 has no
 * header and 160 margins, P1/P2), N7 (v57's Scout: P9), N9 (overflow: P10, with the Scout's example open), N10 (24 × 24:
 * P11), N11's day one (the plain header: P1/P5).
 *
 * ⚠️ RED FIRST, IN THE SAME RUN: with `CP57_PROVE=1` every lock runs a second time with its named mutation
 *    (comps57Mutate.mjs) and that run must go red. A lock nothing can redden is unproved, and the run fails saying so.
 * ⚠️ A LOCK THAT CANNOT FIND ITS SUBJECT HAS FAILED, never skipped: every query that comes back empty is a reading.
 * ⚠️ N4, N5, N8 AND N11 WRITE, AND RESTORE: every lock re-seeds the fixture, N5 toggles Voice back, and the run ends
 *    with `--restore`.
 * ⚠️ THE FIXTURE'S FACTS ARE STATED HERE FROM THE SEEDER, never read back from the page they test.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps57.measure.ts`.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { openCp, seed, storedWhen, type Vp } from "./comps46Lib";
import { MUTATIONS } from "./comps57Mutate.mjs";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);

const PROVE = process.env.CP57_PROVE === "1";
const DIR = "reports/comps-v61"; /* v61: this spec is P12 now; its readings go to the v61 report */
mkdirSync(DIR, { recursive: true });

const SIZES57: Vp[] = [{ width: 1680, height: 900 }, { width: 1440, height: 900 }, { width: 1288, height: 900 }, { width: 1100, height: 900 }];
/* ── the fixture (seedComps46.mjs) ── */
const K = { last: "cmp_cp46last", tide: "cmp_cp46tide", salt: "cmp_cp46salt", brit: "cmp_cp46brit", kest: "cmp_cp46kest", blnk: "cmp_cp46blnk" };
const KIND: Record<string, "book" | "film"> = { [K.last]: "film", [K.tide]: "book", [K.salt]: "book", [K.brit]: "book", [K.kest]: "book", [K.blnk]: "book" };
/** "Shares x of y" per comp, from the seeder's details */
const SHARES: Record<string, [number, number]> = { [K.tide]: [9, 10], [K.last]: [6, 8], [K.brit]: [5, 10], [K.blnk]: [0, 10], [K.salt]: [7, 10], [K.kest]: [5, 10] };
/** v46 L4's groups: unchanged rules, unchanged answer */
const GROUPS: [string, string, string[]][] = [
  ["rec", "Recommended", [K.tide, K.last]],
  ["needs", "Need a few details before we can check them", [K.brit, K.blnk]],
  ["miss", "Not recommended", [K.salt, K.kest]],
];
/** The Tidewater Line went out with Query letter v2 (6 queries) and Hook-first (5): 11 queries, 4 asked for more */
const TIDE_QUERIES = 11, TIDE_MORE = 4;
const NOTICE = ["cp46-let-1", "cp46-let-op"];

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
  await page.waitForTimeout(200);
}
const PANEL = '[data-hdr="comp-detail"]';

/** the explainer cards open again: their closed state is per writer, per device */
async function openCards(page: Page) {
  await page.addInitScript(() => {
    try { for (const k of Object.keys(localStorage)) if (/^sa\.explainer\.(comps|query-letters)\./.test(k)) localStorage.removeItem(k); } catch { /* */ }
  });
}
async function openPanel(page: Page, key: string) {
  /* a real click focuses the card, and that is what focus returns to: focus it, then click it */
  await page.evaluate((k) => { const c = (window as any).__card(k) as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.focus(); c.click(); }, key);
  await page.waitForSelector(`${PANEL}.is-in`, { timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(400);
}
async function closePanel(page: Page) {
  if (await page.locator(`${PANEL}.is-in`).count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(500); }
}

type RGB = [number, number, number];
const near = (a: RGB, b: RGB, tol = 2) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
/** the most common colour in a 1px row (a doodle cannot outvote the ground) */
async function rowMode(page: Page, x: number, y: number, w: number): Promise<RGB> {
  const png = PNG.sync.read(await page.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: Math.max(1, Math.round(w)), height: 1 } }));
  const n = new Map<string, number>();
  for (let i = 0; i < png.width; i++) { const k = [png.data[i * 4], png.data[i * 4 + 1], png.data[i * 4 + 2]].join(","); n.set(k, (n.get(k) ?? 0) + 1); }
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number) as RGB;
}
type Lock = { name: string; run: (page: Page, vp: Vp, mut: () => Promise<void>) => Promise<void> };
const LOCKS: Lock[] = [
  /* N2 · the active tab is the colour of the page under it */
  { name: "N2", run: async (page, vp, mut) => {
    await mut();
    await page.mouse.move(vp.width - 30, vp.height - 30);
    await page.waitForTimeout(300);
    const g = await ev<{ id: string | null; x: number; w: number; b: number; barB: number } | null>(page, `(() => {
      const cur = [...document.querySelectorAll('.ws-main [data-shell="tabs"] .is-cur')].find((e) => e.getBoundingClientRect().width > 0);
      const bar = [...document.querySelectorAll('.ws-main .ws-pagebar')].find((e) => e.getBoundingClientRect().width > 0);
      if (!cur || !bar) return null;
      const c = cur.getBoundingClientRect();
      return { id: cur.getAttribute('data-tab'), x: c.left, w: c.width, b: c.bottom, barB: bar.getBoundingClientRect().bottom };
    })()`);
    check("N2", vp, "the current tab is Comparable titles", g?.id ?? null, "m-comps");
    if (!g) return;
    const tab = await rowMode(page, g.x + 10, g.b - 6, Math.max(8, g.w - 20));
    const sheet = await rowMode(page, g.x, Math.ceil(g.barB) + 4, g.w);
    check("N2", vp, `the tab (${tab}) equals the page under it (${sheet})`, near(tab, sheet), true);
  } },

  /* N3 · none of the retired parts */
  { name: "N3", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<Record<string, number> | null>(page, `(() => {
      const root = window.__cp(), grid = root.closest('.wpg');
      if (!grid) return null;
      const n = (s, within = root) => within.querySelectorAll(s).length;
      return { navy: n('[data-wsnh="header"], [data-wsnh-page]', grid), slim: n('[data-wsnh="slim"]', grid), side: n('[data-cp="side"], .cp46-side'),
        cover: n('[data-cp="cover"], .cp46-cvi'), jacket: n('[data-cp="jacket"], .cp51-jk'), wash: n('[data-cp="wash"], .cp51-wash'),
        meter: n('[data-cp="meter"], .cp51-pips'), postmark: n('[data-cp="postmark"], .cp46-pmark'), cards: n('[data-cp="card"]') };
    })()`);
    check("N3", vp, "the page's grid was found, with its six cards", r?.cards ?? null, 6);
    check("N3", vp, "no navy header, slim header, side column, cover, jacket, wash, meter or postmark",
      r ? { navy: r.navy, slim: r.slim, side: r.side, cover: r.cover, jacket: r.jacket, wash: r.wash, meter: r.meter, postmark: r.postmark } : null,
      { navy: 0, slim: 0, side: 0, cover: 0, jacket: 0, wash: 0, meter: 0, postmark: 0 });
  } },

  /* N4 · the ring is the line; the photo or the icon */
  { name: "N4", run: async (page, vp, mut) => {
    /* the photo, through the page's own edit drawer */
    await openPanel(page, K.salt);
    await page.click(`${PANEL} [data-cp="detail-edit"]`, { timeout: 8000 }).catch(() => undefined);
    await page.waitForSelector('[data-cf="cover-file"]', { state: "attached", timeout: 10_000 }).catch(() => undefined);
    await page.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 600; c.height = 900; const x = c.getContext("2d")!;
      const g = x.createLinearGradient(0, 0, 600, 900); g.addColorStop(0, "#1f4e55"); g.addColorStop(1, "#b9573f"); x.fillStyle = g; x.fillRect(0, 0, 600, 900);
      const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      const inp = document.querySelector('[data-cf="cover-file"]') as HTMLInputElement | null;
      if (!inp || !b) return;
      const dt = new DataTransfer(); dt.items.add(new File([b], "cover.png", { type: "image/png" })); inp.files = dt.files;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForSelector('[data-cf="cover"] img', { timeout: 10_000 }).catch(() => undefined);
    await page.click('[data-cf="save"]', { timeout: 8000 }).catch(() => undefined);
    const d = await storedWhen(page, (x) => !!x.comps.find((c) => c.id === K.salt)?.coverUrl, PROVE ? 8000 : 20_000);
    const url = (d.comps.find((c) => c.id === K.salt)?.coverUrl as string | undefined) ?? null;
    check("N4", vp, "a photo was uploaded for Salt Road", !!url, true);
    await closePanel(page);
    await page.waitForFunction((k) => !!(window as any).__card(k)?.querySelector('img[data-cp="disc"]'), K.salt, { timeout: 10_000 }).catch(() => undefined);
    await mut();
    const r = await ev<Record<string, { ring: number[] | null; drawn: number[] | null; line: number[] | null; photo: string | null; kind: string | null; src: string | null; icon: boolean }>>(page, `(() => {
      const out = {};
      for (const c of window.__qa('[data-cp="card"]')) {
        const rg = c.querySelector('[data-cp="ring"]'), d = c.querySelector('[data-cp="disc"]');
        const al = rg?.getAttribute('aria-label')?.match(/^Shares (\\d+) of (\\d+)$/);
        const big = rg ? [rg.querySelector('b')?.textContent, rg.querySelector('i')?.textContent?.replace(/^of /, '')].map(Number) : null;
        const ln = c.querySelector('[data-cp="shares-n"]')?.textContent?.match(/^(\\d+) of (\\d+)$/);
        out[c.dataset.key] = { ring: al && rg ? [+al[1], +al[2], +rg.dataset.n, +rg.dataset.of] : null, drawn: big, line: ln ? [+ln[1], +ln[2]] : null,
          photo: d?.getAttribute('data-photo') ?? null, kind: d?.getAttribute('data-kind') ?? null, src: d?.tagName === 'IMG' ? d.getAttribute('src') : null, icon: !!d?.querySelector('svg') };
      }
      return out;
    })()`);
    for (const k of [K.tide, K.last]) {
      const [n, of] = SHARES[k];
      const c = r[k];
      check("N4", vp, `${k}: the ring's label and data, its drawn figures and the line all read ${n} of ${of}`,
        c ? [c.ring, c.drawn, c.line] : null, [[n, of, n, of], [n, of], [n, of]]);
    }
    /* v61: a comp that needs details (Bright Water, Blank) shows the dashed ring and no line (P7); the rest read theirs */
    for (const k of Object.keys(SHARES)) check("N4", vp, `${k}: the line reads the fixture's figure`, r[k]?.line ?? null, [K.brit, K.blnk].includes(k) ? null : SHARES[k]);
    check("N4", vp, "Salt Road shows its photo (the stored URL), no icon", r[K.salt] ? [r[K.salt].photo, r[K.salt].src, r[K.salt].icon] : null, ["1", url, false]);
    for (const k of [K.tide, K.last, K.kest]) check("N4", vp, `${k} (no photo) shows its kind's icon`, r[k] ? [r[k].photo, r[k].kind, r[k].icon] : null, ["0", KIND[k], true]);
  } },

  /* N5 · the panel: opens; Voice changes both figures and the panel stays; Esc closes and focus returns to the card */
  { name: "N5", run: async (page, vp, mut) => {
    await openPanel(page, K.tide);
    const fig = () => ev<{ open: boolean; panel: string | null; card: string | null; title: string | null }>(page, `(() => {
      const p = document.querySelector('${PANEL}.is-in');
      return { open: !!p, panel: p?.querySelector('[data-cp="detail-shares"]')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
        card: window.__card('${K.tide}')?.querySelector('[data-cp="shares-n"]')?.textContent ?? null,
        title: p?.querySelector('[data-cp="detail-title"]')?.textContent ?? null };
    })()`);
    const a = await fig();
    check("N5", vp, "the card opens the panel on its comp", [a.open, a.title, a.panel, a.card], [true, "The Tidewater Line", "9 of 10", "9 of 10"]);
    await page.click(`${PANEL} [data-cp="judge"][data-k="voice"]`, { timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(900);
    const b = await fig();
    check("N5", vp, "Voice off: the panel and the card behind it both read 8 of 10, the panel still open", [b.open, b.panel, b.card], [true, "8 of 10", "8 of 10"]);
    const pressed = await page.locator(`${PANEL} [data-cp="judge"][data-k="voice"]`).getAttribute("aria-pressed").catch(() => null);
    check("N5", vp, "the Voice toggle reads off", pressed, "false");
    await page.click(`${PANEL} [data-cp="judge"][data-k="voice"]`, { timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(900);
    const c = await fig();
    check("N5", vp, "Voice on again: back to 9 of 10 in both", [c.open, c.panel, c.card], [true, "9 of 10", "9 of 10"]);
    const st = await storedWhen(page, (x) => x.comps.find((q) => q.id === K.tide)?.shares?.voice === true, 8000);
    check("N5", vp, "stored as it was: Voice shared", st.comps.find((q) => q.id === K.tide)?.shares?.voice ?? null, true);
    await mut();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    const f = await ev<{ open: boolean; on: string | null }>(page, `({ open: !!document.querySelector('${PANEL}.is-in'),
      on: document.activeElement?.closest('[data-cp="card"]')?.getAttribute('data-key') ?? document.activeElement?.tagName ?? null })`);
    check("N5", vp, "Esc closes the panel and focus returns to the card", [f.open, f.on], [false, K.tide]);
  } },

  /* N6 · Results: the four counts add to the queries, and the table has that many rows */
  { name: "N6", run: async (page, vp, mut) => {
    await openPanel(page, K.tide);
    await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(500);
    await mut();
    const r = await ev<{ sent: number; more: number; stats: number[]; rows: number; tab: string | null }>(page, `(() => {
      const p = document.querySelector('${PANEL}');
      const h = p?.querySelector('[data-ql7="hero"]');
      return { tab: p?.querySelector('[data-cp="detail-body"]')?.getAttribute('data-tab') ?? null, sent: h ? +h.dataset.sent : -1, more: h ? +h.dataset.more : -1,
        stats: [...(p?.querySelectorAll('[data-ql7="stat"]') ?? [])].map((s) => +s.dataset.n), rows: p?.querySelectorAll('[data-cp="result-row"]').length ?? 0 };
    })()`);
    check("N6", vp, "the Results tab is showing", r.tab, "results");
    check("N6", vp, "the hero: the fixture's queries and asked-for-more", [r.sent, r.more], [TIDE_QUERIES, TIDE_MORE]);
    check("N6", vp, "four counts, adding to the queries", [r.stats.length, r.stats.reduce((a, b) => a + b, 0)], [4, TIDE_QUERIES]);
    check("N6", vp, "the table has one row per query", r.rows, TIDE_QUERIES);
    await closePanel(page);
  } },

  /* N8 · the notice: shows for the letter with no comps recorded; goes once they are chosen */
  { name: "N8", run: async (page, vp, mut) => {
    await mut();
    const at = () => ev<string | null>(page, `(() => { const n = window.__q('[data-cp="notice"]'); return n && n.getBoundingClientRect().height > 0 ? n.dataset.letter : null; })()`);
    const first = await at();
    check("N8", vp, "the notice names the oldest letter with no comps recorded", first, NOTICE[0]);
    if (!first) return; /* nothing to choose from: the lock is already red */
    const words = await ev<string | null>(page, `window.__q('[data-cp="notice"]')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null`);
    check("N8", vp, "its words", words, "Query letter v1 went out with 3 queries and no comps recorded. Say which comps it mentioned, so they count.Choose its comps");
    /* choose its comps: tick one, save */
    await page.click('[data-cp="page"]:visible [data-cp="notice-go"]', { timeout: 8000 }).catch(() => undefined);
    const pk = await page.waitForSelector(`[data-cv="picker"][data-letter="${NOTICE[0]}"]`, { timeout: 6000 }).then(() => true).catch(() => false);
    check("N8", vp, "Choose its comps opens the picker on that letter", pk, true);
    await page.click(`[data-cv="picker"] [data-cv="picker-comp"][data-key="${K.tide}"]`, { timeout: 8000 }).catch(() => undefined);
    await page.click('[data-cv="picker"] [data-cv="picker-save"]', { timeout: 8000 }).catch(() => undefined);
    await storedWhen(page, (x) => Array.isArray(x.letters[NOTICE[0]]?.compIds), 10_000);
    await page.waitForTimeout(1000);
    check("N8", vp, "chosen: the notice moves to the next letter", await at(), NOTICE[1]);
    /* and the next: it mentioned none */
    await page.click('[data-cp="page"]:visible [data-cp="notice-go"]', { timeout: 8000 }).catch(() => undefined);
    await page.waitForSelector(`[data-cv="picker"][data-letter="${NOTICE[1]}"]`, { timeout: 6000 }).catch(() => undefined);
    await page.click('[data-cv="picker"] [data-cv="picker-none"]', { timeout: 8000 }).catch(() => undefined);
    await storedWhen(page, (x) => Array.isArray(x.letters[NOTICE[1]]?.compIds), 10_000);
    await page.waitForTimeout(1000);
    check("N8", vp, "both recorded: the notice is gone", await ev<number>(page, `window.__qa('[data-cp="notice"]').length`), 0);
  } },

  /* N11 · the v46/v51 locks that still apply: grouping, the five checks, the upload; and day one */
  { name: "N11", run: async (page, vp, mut) => {
    await mut();
    const g = await ev<[string, string, string[]][]>(page, `window.__qa('[data-cp="group-head"]').map((h) => [h.dataset.group, h.firstChild.textContent, window.__qa('[data-cp="tiles"][data-group="' + h.dataset.group + '"] [data-cp="card"]').map((c) => c.dataset.key)])`);
    check("N11", vp, "(v46 L4) the groups, their headings and their cards in order", g, GROUPS);
    /* the five checks, from the panel's link now */
    await openPanel(page, K.tide);
    await page.click(`${PANEL} [data-cp="detail-why"]`, { timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(300);
    check("N11", vp, "(v46 L4) the pop-up lists the five checks", await ev<number>(page, `document.querySelectorAll('[data-cp="why-pop"] [data-cp="why-check"]').length`), 5);
    await page.click('[data-cp="why-ok"]', { timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(300);
    check("N11", vp, "(v46 L4) Got it closes it, the panel still open", [await ev<number>(page, `document.querySelectorAll('[data-cp="why-pop"]').length`), await page.locator(`${PANEL}.is-in`).count()], [0, 1]);
    await closePanel(page);
    if (vp.width !== 1440) return;
    /* (v46 L9) a 3 MB picture ends a JPEG thumbnail under 100 KB, 240 wide — once, at 1440: storage is the same at every width */
    await openPanel(page, K.kest);
    await page.click(`${PANEL} [data-cp="detail-edit"]`, { timeout: 8000 }).catch(() => undefined);
    await page.waitForSelector('[data-cf="cover-file"]', { state: "attached", timeout: 10_000 }).catch(() => undefined);
    const made = await ev<number>(page, `(async () => {
      const c = document.createElement('canvas'); c.width = 1100; c.height = 1650; const x = c.getContext('2d');
      const img = x.createImageData(c.width, c.height); for (let i = 0; i < img.data.length; i++) img.data[i] = (i % 4 === 3) ? 255 : (Math.random() * 256) | 0;
      x.putImageData(img, 0, 0);
      const b = await new Promise((r) => c.toBlob(r, 'image/png'));
      const inp = document.querySelector('[data-cf="cover-file"]'); if (!inp) return 0;
      const dt = new DataTransfer(); dt.items.add(new File([b], 'cover.png', { type: 'image/png' })); inp.files = dt.files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      return b.size;
    })()`);
    check("N11", vp, "(v46 L9) the picture chosen is at least 3 MB", made >= 3 * 1024 * 1024, true);
    await page.waitForSelector('[data-cf="cover"] img', { timeout: 10_000 }).catch(() => undefined);
    await page.click('[data-cf="save"]', { timeout: 8000 }).catch(() => undefined);
    const d = await storedWhen(page, (x) => !!x.comps.find((c) => c.id === K.kest)?.coverUrl, PROVE ? 8000 : 20_000);
    const url = d.comps.find((c) => c.id === K.kest)?.coverUrl as string | undefined;
    check("N11", vp, "(v46 L9) stored under the writer's own folder", !!url && url.includes(encodeURIComponent(`users/${d.uid}/compCovers/`)), true);
    if (url) {
      const got = await page.evaluate(async (u) => { const r = await fetch(u); const b = await r.blob(); const bm = await createImageBitmap(b); return { ok: r.ok, size: b.size, type: b.type, w: bm.width }; }, url);
      check("N11", vp, "(v46 L9) the stored file is a JPEG under 100 KB, 240 wide", [got.ok, got.type, got.w, got.size < 100 * 1024], [true, "image/jpeg", 240, true]);
    }
    await closePanel(page);
    await page.waitForTimeout(800);
    check("N11", vp, "(v46 L9) the card shows it in place of the icon", await ev<string | null>(page, `window.__card('${K.kest}')?.querySelector('img[data-cp="disc"]')?.getAttribute('src') ?? null`), url ?? "a stored URL");
  } },
];

const proofs: Record<string, Record<string, boolean>> = {};

for (const vp of SIZES57) {
  test(`CP57 at ${vp.width}`, async ({ page }) => {
    await openCards(page);
    /* CP57_ONLY=N2,N4 runs those locks alone */
    const only = (process.env.CP57_ONLY ?? "").split(",").filter(Boolean);
    for (const lock of LOCKS) {
      if (only.length && !only.includes(lock.name)) continue;
      for (const mutated of PROVE ? [false, true] : [false]) {
        seed();
        await openCp(page, vp);
        const before = fails.length;
        const t0 = Date.now();
        await lock.run(page, vp, mutated ? () => mutate(page, lock.name) : async () => undefined);
        console.log(`[CP57] ${lock.name}${mutated ? " (mutated)" : ""} at ${vp.width}: ${Math.round((Date.now() - t0) / 1000)} s, ${fails.length - before} red`);
        if (mutated) {
          const went = fails.length > before;
          (proofs[lock.name] ??= {})[String(vp.width)] = went;
          fails = fails.slice(0, before);
          if (!went) fails.push({ lock: lock.name, vp: vp.width, what: "UNPROVED: its mutation did not redden it", got: "green", want: "red" });
        }
      }
    }
  });
}

test("CP57 · the run measured enough, and nothing failed", () => {
  writeFileSync(`${DIR}/readings-p12${PROVE ? "-prove" : ""}.json`, JSON.stringify({ readings, fails, proofs, log }, null, 2));
  if (!process.env.CP57_ONLY) expect(readings, "too few readings: a lock measured nothing").toBeGreaterThan(PROVE ? 160 : 80);
  expect(fails).toEqual([]);
});

test.afterAll(() => { seed("--restore"); });
