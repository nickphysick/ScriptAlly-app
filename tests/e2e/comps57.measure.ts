/**
 * Comparable titles v57 — locks N1 to N11 on the rendered page (design-refs/comps-v57/), over v46's `seedComps46.mjs`
 * on the emulator's harness account, at 1680, 1440, 1288 and 1100 wide (900 high), the sidebar as dev defaults.
 * N4 and N7 also have unit halves (src/components/manuscripts/comps57/comps57.test.tsx).
 *
 *   N1  the header's top edge; the left and right edges of the header, explainer, notice and library; the page's
 *       background — each the same as Query letters' (both pages measured, at every width)
 *   N2  the active "Comparable titles" tab is the colour of the page under it
 *   N3  no navy workspace header, slim header, side column, cover, jacket, wash, meter or postmark
 *   N4  a card's ring reads its "Shares x of y" line (a book, of 10; a film, of 8); a comp given a photo (uploaded here,
 *       through the page's own edit drawer) shows it in place of the icon; one without shows its kind's icon
 *   N5  a card opens the panel; "Voice" changes the figure in the panel and on the card behind it, the panel staying
 *       open; Esc closes it and focus returns to the card
 *   N6  Results: the four counts add to the queries count, and the table has that many rows
 *   N7  in the Scout, "Add to my list", "Query now" and the arrows are not reachable by Tab nor in the accessibility
 *       tree; "Tell me when it's ready" works (its words, the snackbar, and back again)
 *   N8  the notice shows for the seeded letter with no comps recorded and goes once they are chosen
 *   N9  no sideways overflow and no clipped text, with the panel open and closed
 *   N10 every clickable thing at least 24 × 24, on the page and in the panel
 *   N11 v46/v51 locks that still apply: the grouping (v46 L4's groups, headings and card order), the "What makes a
 *       comp recommended?" pop-up's five checks, the cover upload (v46 L9: a 3 MB picture ends a JPEG thumbnail under
 *       100 KB, 240 wide); day one (Phase 5) under the plain header with none of the everyday parts
 *
 * ⚠️ RED FIRST, IN THE SAME RUN: with `CP57_PROVE=1` every lock runs a second time with its named mutation
 *    (comps57Mutate.mjs) and that run must go red. A lock nothing can redden is unproved, and the run fails saying so.
 * ⚠️ A LOCK THAT CANNOT FIND ITS SUBJECT HAS FAILED, never skipped: every query that comes back empty is a reading.
 * ⚠️ N4, N5, N8 AND N11 WRITE, AND RESTORE: every lock re-seeds the fixture, N5 toggles Voice back, N7 presses its
 *    button twice, and the run ends with `--restore`.
 * ⚠️ THE FIXTURE'S FACTS ARE STATED HERE FROM THE SEEDER, never read back from the page they test.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps57.measure.ts`.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { openCp, seed, storedWhen, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";
import { MUTATIONS } from "./comps57Mutate.mjs";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);

const PROVE = process.env.CP57_PROVE === "1";
const DIR = "reports/comps-v57";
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
/** the edges of a page's header, explainer, notice and main block, and a strip of its ground (in the left margin) */
const EDGES = (root: string, notice: string, main: string) => `(() => {
  const r = [...document.querySelectorAll('${root}')].find((e) => e.getBoundingClientRect().height > 0);
  if (!r) return null;
  const sc = r.closest('.wpg-scroll'); if (sc) sc.scrollTop = 0;
  const b = (s) => { const e = r.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return q.width ? { t: Math.round(q.top), l: Math.round(q.left), r: Math.round(q.right), b: Math.round(q.bottom) } : null; };
  const h = b('[data-mph="header"]'), s = (sc ?? r).getBoundingClientRect();
  return { header: h, explainer: b('[data-mex="card"]'), notice: b('${notice}'), main: b('${main}'),
    ground: h ? { x: Math.round(s.left) + 2, y: h.b + 6, w: Math.max(1, h.l - Math.round(s.left) - 4) } : null };
})()`;

type Lock = { name: string; run: (page: Page, vp: Vp, mut: () => Promise<void>) => Promise<void> };
const LOCKS: Lock[] = [
  /* N1 · the edges and the ground equal Query letters' */
  { name: "N1", run: async (page, vp, mut) => {
    await openRoute(page, "/materials/letters", vp);
    await page.locator('[data-ql="page"]:visible [data-mph="header"]').first().waitFor({ timeout: 30_000 }).catch(() => undefined);
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.waitForTimeout(800);
    type E = { header: Record<string, number> | null; explainer: Record<string, number> | null; notice: Record<string, number> | null; main: Record<string, number> | null; ground: { x: number; y: number; w: number } | null } | null;
    const ql = await ev<E>(page, EDGES('[data-ql="page"]', '[data-ql7="notice"]', '[data-ql6="workspace"]'));
    const qlGround = ql?.ground ? await rowMode(page, ql.ground.x, ql.ground.y, ql.ground.w) : null;
    await openCp(page, vp);
    await mut();
    const cp = await ev<E>(page, EDGES('[data-cp="page"]', '[data-cp="notice"]', '[data-cp="library"]'));
    const cpGround = cp?.ground ? await rowMode(page, cp.ground.x, cp.ground.y, cp.ground.w) : null;
    log[`N1@${vp.width}`] = [...(log[`N1@${vp.width}`] ?? []), { what: "the readings", got: { ql, cp, qlGround, cpGround } }];
    check("N1", vp, "both headers found", [!!ql?.header, !!cp?.header], [true, true]);
    check("N1", vp, "the header's top, left and right equal Query letters'", cp?.header ? [cp.header.t, cp.header.l, cp.header.r] : null, ql?.header ? [ql.header.t, ql.header.l, ql.header.r] : "Query letters' header");
    check("N1", vp, "both explainers found", [!!ql?.explainer, !!cp?.explainer], [true, true]);
    check("N1", vp, "the explainer's left and right equal Query letters'", cp?.explainer ? [cp.explainer.l, cp.explainer.r] : null, ql?.explainer ? [ql.explainer.l, ql.explainer.r] : "Query letters' explainer");
    /* Query letters' own notice shows only when it has a letter to name; its column is the header's either way */
    const qlCol = ql?.notice ?? ql?.header;
    check("N1", vp, "the notice's left and right equal Query letters' column", cp?.notice ? [cp.notice.l, cp.notice.r] : null, qlCol ? [qlCol.l, qlCol.r] : "Query letters' column");
    check("N1", vp, "the library's left and right equal Query letters' workspace", cp?.main ? [cp.main.l, cp.main.r] : null, ql?.main ? [ql.main.l, ql.main.r] : "Query letters' workspace");
    check("N1", vp, "the page's ground equals Query letters'", !!qlGround && !!cpGround && near(qlGround, cpGround), true);
  } },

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
    for (const k of Object.keys(SHARES)) check("N4", vp, `${k}: the line reads the fixture's figure`, r[k]?.line ?? null, SHARES[k]);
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

  /* N7 · the Scout's pictures are pictures; its one button works */
  { name: "N7", run: async (page, vp, mut) => {
    await mut();
    const acts = await ev<{ focusable: number; hidden: boolean; nav: number; navHidden: boolean } | null>(page, `(() => {
      const a = window.__q('[data-cp="scout-acts"]'), n = window.__q('[data-cp="scout-nav"]'); if (!a || !n) return null;
      const f = (e) => [...e.querySelectorAll('*')].filter((x) => x.tabIndex >= 0 || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(x.tagName)).length;
      return { focusable: f(a) + f(n), hidden: !!a.closest('[aria-hidden="true"]'), nav: n.querySelectorAll('svg').length, navHidden: !!n.closest('[aria-hidden="true"]') };
    })()`);
    check("N7", vp, "the two pictured buttons and the arrows: found, nothing focusable, inside aria-hidden", acts, { focusable: 0, hidden: true, nav: 2, navHidden: true });
    const tree = await page.locator('[data-cp="page"]:visible [data-cp="scout"]').ariaSnapshot().catch(() => "");
    check("N7", vp, "the Scout's accessibility tree was read", tree.length > 0, true);
    check("N7", vp, "the tree has no pictured button and no “1 of 5”", [/Add to my list/.test(tree), /Query now/.test(tree), /1 of 5/.test(tree)], [false, false, false]);
    check("N7", vp, "…and has the real button", /Tell me when it/.test(tree), true);
    /* Tab from the podium's last card: the next stops are the Scout's, and only its real button */
    await page.evaluate(() => { const c = [...document.querySelectorAll<HTMLElement>('[data-cp="page"] [data-cp="podium-col"]')].filter((e) => e.offsetWidth > 0).pop(); c?.focus(); });
    const stops: string[] = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      stops.push(await ev<string>(page, `(() => { const a = document.activeElement; return a?.closest('[data-cp="scout-acts"], [data-cp="scout-nav"]') ? 'PICTURE' : (a?.dataset?.cp || a?.tagName || 'none'); })()`));
    }
    log[`N7@${vp.width}`].push({ what: "the Tab stops after the podium", got: stops });
    check("N7", vp, "Tab reaches “Tell me when it’s ready” and never a picture", [stops.includes("scout-btn"), stops.includes("PICTURE")], [true, false]);
    const btn = page.locator('[data-cp="page"]:visible [data-cp="scout-btn"]');
    const before = await btn.getAttribute("aria-pressed").catch(() => null);
    await btn.click({ timeout: 8000 }).catch(() => undefined);
    const said = await page.waitForFunction(() => [...document.querySelectorAll('.sa-toast, [data-pa="snack"]')].some((e) => /We’ll let you know when the Scout is ready\./.test(e.textContent ?? "")),
      null, { timeout: 4000 }).then(() => true).catch(() => false);
    const after = [await btn.getAttribute("aria-pressed").catch(() => null), (await btn.textContent().catch(() => ""))?.trim()];
    check("N7", vp, "pressed: “We’ll let you know”", after, ["true", "We’ll let you know"]);
    check("N7", vp, "the snackbar's words, as today", said, true);
    await btn.click({ timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(800);
    check("N7", vp, "pressed again: back as it was", await btn.getAttribute("aria-pressed").catch(() => null), before);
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

  /* N9 · no sideways overflow, no clipped text; panel closed and open */
  { name: "N9", run: async (page, vp, mut) => {
    await mut();
    const probe = (scope: string) => `(() => {
      const roots = ${scope};
      const over = [], clip = [];
      for (const root of roots) {
        if (!root) { over.push('NO ROOT'); continue; }
        const rr = root.getBoundingClientRect();
        for (const e of root.querySelectorAll('*')) {
          if (e.closest('[aria-hidden="true"] svg, svg')) continue;
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          /* the podium's numbered ring hangs off its card's corner by design (the ref's \`.pc-n\`, top -12, left -8) */
          if (root.dataset.cp === 'podium-col' && e.dataset.cp === 'podium-n') continue;
          if (r.right > rr.right + 0.5 || r.left < rr.left - 0.5) over.push((e.dataset.cp || e.className?.baseVal || e.className || e.tagName) + '');
          const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) continue;
          const cs = getComputedStyle(e);
          if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) clip.push('x:' + (e.dataset.cp || e.className || e.tagName));
          if (cs.overflowY !== 'visible' && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll' && e.scrollHeight > e.clientHeight + 2) clip.push('y:' + (e.dataset.cp || e.className || e.tagName));
          if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) clip.push('ellipsis:' + (e.dataset.cp || e.className || e.tagName));
        }
      }
      return { over: [...new Set(over)], clip: [...new Set(clip)] };
    })()`;
    const pageRoots = `[window.__cp(), ...window.__qa('[data-cp="card"], [data-cp="podium-col"], [data-cp="scout"], [data-cp="notice"], [data-mex="card"], [data-mph="header"]')]`;
    const closed = await ev<{ over: string[]; clip: string[] }>(page, probe(pageRoots));
    const side = await ev<{ doc: number; sc: number }>(page, `(() => { const sc = window.__cp().closest('.wpg-scroll'); return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, sc: sc.scrollWidth - sc.clientWidth }; })()`);
    check("N9", vp, "panel closed: nothing runs outside its card, the page or the Scout", closed.over, []);
    check("N9", vp, "panel closed: no clipped text", closed.clip, []);
    check("N9", vp, "panel closed: no sideways scroll", side, { doc: 0, sc: 0 }, side.doc <= 0 && side.sc <= 0);
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      await mut();
      const open = await ev<{ over: string[]; clip: string[] }>(page, probe(`[document.querySelector('${PANEL}')]`));
      const pw = await ev<{ w: number; vw: number; sc: number }>(page, `(() => { const p = document.querySelector('${PANEL}'); const b = p.querySelector('.hdr-body') ?? p; return { w: Math.round(p.getBoundingClientRect().right), vw: innerWidth, sc: b.scrollWidth - b.clientWidth }; })()`);
      check("N9", vp, `panel open (${tab}): nothing runs outside it`, open.over, []);
      check("N9", vp, `panel open (${tab}): no clipped text`, open.clip, []);
      check("N9", vp, `panel open (${tab}): inside the window, no sideways scroll`, pw.w <= pw.vw && pw.sc <= 0, true);
      await closePanel(page);
    }
  } },

  /* N10 · every clickable thing at least 24 × 24 */
  { name: "N10", run: async (page, vp, mut) => {
    const small = (scope: string) => `(() => {
      const root = ${scope}; if (!root) return ['NO ROOT'];
      const sel = 'button, a[href], input:not([type="hidden"]), select, [role="tab"], [role="checkbox"], [tabindex="0"]';
      /* the app footer (\`.af\`) is the shell's, outside this build; its 22-high mail link is reported, not fixed here */
      return [...root.querySelectorAll(sel)].filter((e) => !e.closest('[aria-hidden="true"], .af')).map((e) => { const r = e.getBoundingClientRect(); return { e, w: r.width, h: r.height }; })
        .filter((x) => x.w > 0 && (x.w < 24 || x.h < 24)).map((x) => (x.e.dataset.cp || x.e.dataset.mph || x.e.dataset.mex || x.e.className || x.e.tagName) + ' ' + Math.round(x.w) + '×' + Math.round(x.h));
    })()`;
    await mut();
    const count = await ev<number>(page, `window.__cp().querySelectorAll('button, a[href], input, select').length`);
    check("N10", vp, "the page's controls were found", count > 20, true);
    check("N10", vp, "on the page: nothing under 24 × 24", await ev<string[]>(page, small("window.__cp()")), []);
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      check("N10", vp, `in the panel (${tab}): nothing under 24 × 24`, await ev<string[]>(page, small(`document.querySelector('${PANEL}')`)), []);
      await closePanel(page);
    }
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

/** Phase 5: day one, on the fixture's empty manuscript — the plain header, its line and one button, the three steps,
 *  and none of the everyday parts */
async function dayOne(page: Page, vp: Vp) {
  seed("--empty");
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "cp46-ms-empty"); } catch { /* */ } });
  await openRoute(page, "/manuscripts/comps", vp);
  await page.waitForFunction(() => [...document.querySelectorAll('[data-cp="page"]')].some((e) => e.getBoundingClientRect().height > 0 && e.getAttribute("data-state") === "empty"), null, { timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  const r = await ev<Record<string, unknown> | null>(page, `(() => {
    const p = [...document.querySelectorAll('[data-cp="page"]')].find((e) => e.getBoundingClientRect().height > 0); if (!p) return null;
    const t = (s) => p.querySelector(s)?.textContent?.trim() ?? null, n = (s) => p.querySelectorAll(s).length;
    return { state: p.getAttribute('data-state'), title: t('[data-mph="title"]'), line: t('[data-mph="line"]'), button: t('[data-mph="add"]'), steps: n('[data-cp="how-step"]'),
      gone: { explainer: n('[data-mex="card"]'), notice: n('[data-cp="notice"]'), toolbar: n('[data-cp="toolbar"]'), podium: n('[data-cp="podium-sec"]'), scout: n('[data-cp="scout"]') } };
  })()`);
  check("N11", vp, "(Phase 5) day one: the plain header, its line, one button, the three steps, none of the everyday parts", r, {
    state: "empty", title: "Comparable titles", line: "No comparable titles yet for Murphy’s Day Out", button: "+ Add your first comp", steps: 3,
    gone: { explainer: 0, notice: 0, toolbar: 0, podium: 0, scout: 0 } });
  if (!PROVE) await page.screenshot({ path: `${DIR}/day-one-${vp.width}.png` });
}

const proofs: Record<string, Record<string, boolean>> = {};

for (const vp of SIZES57) {
  test(`CP57 at ${vp.width}`, async ({ page }) => {
    await openCards(page);
    /* CP57_ONLY=N1,N4 runs those locks alone */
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
    if (!PROVE && !only.length) {
      seed();
      await openCp(page, vp);
      await page.screenshot({ path: `${DIR}/page-${vp.width}.png` });
      const sc = await page.evaluate(() => { const s = (window as any).__cp().closest(".wpg-scroll"); return { h: s.scrollHeight, c: s.clientHeight }; });
      for (let y = sc.c - 80, i = 1; y < sc.h && i <= 4; y += sc.c - 80, i++) {
        await page.evaluate((t) => { (window as any).__cp().closest(".wpg-scroll").scrollTop = t; }, y);
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${DIR}/page-${vp.width}-scroll${i}.png` });
      }
      await openPanel(page, K.tide);
      await page.screenshot({ path: `${DIR}/panel-comp-${vp.width}.png` });
      await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${DIR}/panel-results-${vp.width}.png` });
      await closePanel(page);
    }
    if (!only.length || only.includes("N11")) await dayOne(page, vp);
  });
}

test("CP57 · the run measured enough, and nothing failed", () => {
  writeFileSync(`${DIR}/readings${PROVE ? "-prove" : ""}.json`, JSON.stringify({ readings, fails, proofs, log }, null, 2));
  if (!process.env.CP57_ONLY) expect(readings, "too few readings: a lock measured nothing").toBeGreaterThan(PROVE ? 300 : 150);
  expect(fails).toEqual([]);
});

test.afterAll(() => { seed("--restore"); });
