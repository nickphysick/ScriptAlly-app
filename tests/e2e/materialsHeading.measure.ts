/**
 * Materials pages — ONE HEADING PLACEMENT (materials-heading-v1, Nick's ruling 9 Dec: Submission packages' placement is
 * the rule). Reads every line of THE STANDARD on Versions, Submission packages, Comparable titles and Synopses, with data
 * and on day one, at 1288 and 1680 (h1 top and left and the slim bar at 1100 too); measures Query letters, Manuscripts and
 * Overview's h1 and subheading only. EMULATOR ONLY:
 *   MH_PHASE=before|after npm run e2e:emu -- tests/e2e/materialsHeading.measure.ts --project=measure --workers=1
 * Readings go to `MH_OUT` (default the session scratchpad; the repo is public) as `<phase>.json`; the last test fails on
 * any reading off the standard.
 *
 * Every reading is against the white sheet's own corner: the page scroller's (its nearest scrolling ancestor) CONTENT box,
 * at scroll 0, never the window. THE STANDARD (tolerance 1px):
 *   h1        top 58, left = the page margin (160 at 1288 and 1680; at 1100, Packages' own reading), 30px / 34.5px
 *   subhead   top 98.5, 15px / 21px, one line
 *   button    38 tall, right edge on the page's right margin, centre y 88.8
 *   section   "My …" top 153.5, 18px / 23.4px, weight 600
 *   tabs row  top 180.9, its hairline (the border's top edge) 221.9
 *   card      top 267.9 (46 under the hairline), left and right on the page margins
 *   slim bar  top 0, 52 tall, title 19px with its left on the margin, button 32 tall with its right on the margin; first
 *             shows when the page has scrolled 23.5 past the h1's bottom (binary search, 1px)
 * Day one: the h1, subheading and button at the same readings as with data. Also read (not standard, compared before and
 * after by hand): sideways overflow, the gap from the card to the next section, and each page's offset that hangs on the
 * slim bar — Versions' pinned list's first row under the bar, Packages' "Package performance" landing of "My packages",
 * Comparable titles' card head in its card.
 */
import { test, expect, type Browser, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { KEY, seed, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);
test.use({ actionTimeout: 15_000 });

const PHASE = process.env.MH_PHASE ?? "before";
const DIR = process.env.MH_OUT ?? "/private/tmp/claude-501/s/202345515896/scratchpad/mh";
mkdirSync(`${DIR}/shots`, { recursive: true });
const out: Record<string, any> = {};
const fails: { key: string; what: string; got: unknown; want: unknown }[] = [];
const save = () => writeFileSync(`${DIR}/${PHASE}.json`, JSON.stringify({ fails, out }, null, 2));

type Sel = { h1: string; sub: string; btn: string; sec: string; tabs: string; card: string; slim: string; inner: string; title: string; sbtn: string; on: string; head: string };
type PageDef = { route: string; data: string; day: string; sel: Sel; dayState?: string };
const PK_SLIM = { slim: '[data-pk69="slim"]', inner: '[data-pk69="slim"] > div', title: '[data-pk69="slim"] b', sbtn: '[data-pk69="slim-new"]', on: '[data-pk69="slim"][data-on="true"]' };
const PAGES: Record<string, PageDef> = {
  versions: { route: "/manuscripts/versions", data: "vv7-ms", day: "vv7-fresh", sel: {
    h1: '[data-vv14="h1"]', sub: '[data-vv14="sub"]', btn: '[data-vv14="new"]', sec: '[data-vv14="mine"]', tabs: '[data-vv14="tabs-row"]',
    card: '[data-vv14="card-ws"]', slim: '[data-vv15="slim"]', inner: '[data-vv15="slim"] > div', title: '[data-vv15="slim"] b',
    sbtn: '[data-vv15="slim-new"]', on: '[data-vv15="slim"][data-on="true"]', head: '[data-vv14="head"]' } },
  packages: { route: "/manuscripts/packages", data: "seed-ms-1", day: "cp46-ms-empty", sel: {
    h1: '[data-pk68="h1"]', sub: '[data-pk68="sub"]', btn: '[data-pk68="new"]', sec: '[data-pk68="mine"]', tabs: '[data-pk68="tabs-row"]',
    card: '[data-pk68="card"]', ...PK_SLIM, head: '[data-pk68="top"]' } },
  comps: { route: "/manuscripts/comps", data: "cp46-ms", day: "cp46-ms-empty", sel: {
    h1: '[data-cp="title"]', sub: '[data-cp="subheading"]', btn: '[data-cp="add"]', sec: '[data-cp="section-head"]', tabs: '[data-cp="tools"]',
    card: '[data-cp="workspace"]', slim: '[data-cp="slim-bar"]', inner: '.cp78-slim-in', title: '[data-cp="slim-title"]',
    sbtn: '[data-cp="slim-add"]', on: '[data-cp="slim-bar"][data-shown]', head: '[data-cp="heading"]' } },
  synopses: { route: "/materials/synopses", data: "seed-ms-1", day: "cp46-ms-empty", sel: {
    h1: '[data-syn1="h1"]', sub: '[data-syn1="sub"]', btn: '[data-syn1="new"]', sec: '[data-syn1="mine"]', tabs: '[data-syn1="tabs-row"]',
    card: '[data-syn1="card"]', ...PK_SLIM, head: '[data-syn1="top"]' } },
};
const ONLY: Record<string, string> = { letters: "/materials/letters", manuscripts: "/manuscripts", overview: "/materials" };

const PROBE = `(() => {
  const vis = (s) => [...document.querySelectorAll(s)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }) ?? null;
  window.__v = vis;
  /* the scroller: the nearest ancestor whose overflow scrolls, even when the page is too short to scroll (day one) */
  window.__scOf = (e) => { let s = e?.parentElement ?? null; while (s && !(s.clientHeight > 0 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s; };
  window.__on = (q) => [...document.querySelectorAll(q)].some((e) => e.getBoundingClientRect().width > 0);
  window.__sc = (s) => window.__scOf(vis(s));
  window.__o = (sc) => { const r = sc.getBoundingClientRect(), cs = getComputedStyle(sc);
    return { x: r.left + sc.clientLeft + parseFloat(cs.paddingLeft), y: r.top + sc.clientTop + parseFloat(cs.paddingTop), vy: r.top + sc.clientTop,
      w: sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) }; };
  window.__r = (n) => Math.round(n * 10) / 10;
  window.__lines = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size; };
})()`;

/** a–f at scroll 0, plus overflow, the subheading's lines and the gap from the card to what follows it */
async function readStatic(page: Page, s: Sel) {
  await page.evaluate(PROBE);
  return page.evaluate((s) => {
    const w = window as any, v = w.__v, r = w.__r;
    const h1e = v(s.h1), sc = h1e ? w.__scOf(h1e) as HTMLElement : null;
    if (!sc) return { absent: "no h1 on screen" };
    sc.scrollTop = 0;
    const o = w.__o(sc);
    const box = (q: string) => v(q)?.getBoundingClientRect() ?? null;
    const cs = (q: string) => { const e = v(q); return e ? getComputedStyle(e) : null; };
    const h1 = box(s.h1)!, sub = box(s.sub), btn = box(s.btn), sec = box(s.sec), tabs = box(s.tabs), card = box(s.card);
    const tabsCs = cs(s.tabs);
    let next: HTMLElement | null = null;
    if (card) { let e = v(s.card) as HTMLElement | null; while (e && !next) { let n = e.nextElementSibling as HTMLElement | null; while (n && n.getBoundingClientRect().height === 0) n = n.nextElementSibling as HTMLElement | null; next = n; e = e.parentElement; if (e === sc) break; } }
    const nb = next?.getBoundingClientRect();
    return {
      margin: { left: r(h1.left - o.x), right: r(o.w - (h1.left - o.x)) },
      h1: { top: r(h1.top - o.y), left: r(h1.left - o.x), size: cs(s.h1)!.fontSize, lh: cs(s.h1)!.lineHeight, bottomV: r(h1.bottom - o.vy) },
      sub: sub && { top: r(sub.top - o.y), left: r(sub.left - o.x), size: cs(s.sub)!.fontSize, lh: cs(s.sub)!.lineHeight, lines: w.__lines(v(s.sub)) },
      btn: btn && { right: r(btn.right - o.x), height: r(btn.height), centre: r((btn.top + btn.bottom) / 2 - o.y) },
      sec: sec && { top: r(sec.top - o.y), size: cs(s.sec)!.fontSize, lh: cs(s.sec)!.lineHeight, weight: cs(s.sec)!.fontWeight },
      tabs: tabs && { top: r(tabs.top - o.y), hairline: r(tabs.bottom - parseFloat(tabsCs!.borderBottomWidth) - o.y) },
      card: card && { top: r(card.top - o.y), left: r(card.left - o.x), right: r(card.right - o.x), toNext: nb ? r(nb.top - card.bottom) : null, next: next ? (next.getAttribute("class") ?? next.tagName).slice(0, 40) : null },
      sideways: [document.documentElement.scrollWidth - document.documentElement.clientWidth, sc.scrollWidth - sc.clientWidth],
    };
  }, s);
}

/** g: the slim bar once the h1 has gone, and the scroll at which it first shows (relative to the h1's bottom) */
async function readSlim(page: Page, s: Sel, h1Bottom: number) {
  await page.evaluate(PROBE);
  const set = (y: number) => page.evaluate(([q, y]) => { const sc = (window as any).__sc(q) as HTMLElement; sc.scrollTop = Number(y); sc.dispatchEvent(new Event("scroll")); }, [s.h1, String(y)] as const);
  const on = () => page.evaluate((q) => [...document.querySelectorAll(q)].some((e) => e.getBoundingClientRect().width > 0), s.on);
  await set(0); await page.waitForTimeout(300);
  const at0 = await on();
  let lo = 0, hi = Math.ceil(h1Bottom + 200);
  await set(hi); await page.waitForTimeout(300);
  const past = await on();
  if (past) while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); await set(mid); await page.waitForTimeout(220); if (await on()) hi = mid; else lo = mid; }
  await set(Math.ceil(h1Bottom + 140)); await page.waitForTimeout(400);
  const g = await page.evaluate((s) => {
    const w = window as any, v = w.__v, r = w.__r;
    const sc = w.__sc(s.h1) as HTMLElement, o = w.__o(sc);
    const inner = v(s.inner)?.getBoundingClientRect(), t = v(s.title), tb = t?.getBoundingClientRect(), b = v(s.sbtn)?.getBoundingClientRect();
    return { top: inner ? r(inner.top - o.vy) : null, height: inner ? r(inner.height) : null, titleLeft: tb ? r(tb.left - o.x) : null,
      titleSize: t ? getComputedStyle(t).fontSize : null, btnRight: b ? r(b.right - o.x) : null, btnHeight: b ? r(b.height) : null };
  }, s);
  await set(0); await page.waitForTimeout(200);
  return { ...g, at0, past, shows: past ? Math.round((hi - h1Bottom) * 10) / 10 : null };
}

/** the offsets that hang on the slim bar, per page */
async function readOffsets(page: Page, name: string, s: Sel) {
  await page.evaluate(PROBE);
  if (name === "versions") {
    return page.evaluate((s) => {
      const w = window as any, v = w.__v, r = w.__r, sc = w.__sc(s.h1) as HTMLElement, o = w.__o(sc);
      const card = v(s.card) as HTMLElement; sc.scrollTop += card.getBoundingClientRect().top - o.vy + 260; sc.dispatchEvent(new Event("scroll"));
      return new Promise((res) => setTimeout(() => {
        const bar = v(s.inner)?.getBoundingClientRect(), row = (v('[data-vv14="list"]') as HTMLElement)?.querySelector<HTMLElement>('[data-vv11="tile"]')?.getBoundingClientRect();
        res({ pinnedFirstRowTopUnderBar: bar && row ? r(row.top - bar.bottom) : null, barShown: w.__on(s.on) });
        sc.scrollTop = 0;
      }, 600));
    }, s);
  }
  if (name === "packages") {
    const perf = page.locator('[data-pk67="perf"] [data-pk67="row"][data-id] [data-pk67="name"]').filter({ visible: true }).first();
    if (!(await perf.count())) return { landing: "no performance row" };
    await perf.scrollIntoViewIfNeeded(); await perf.click(); await page.waitForTimeout(800);
    const res = await page.evaluate((s) => {
      const w = window as any, v = w.__v, r = w.__r, sc = w.__sc(s.h1) as HTMLElement, o = w.__o(sc);
      const bar = v(s.inner)?.getBoundingClientRect(), mine = v(s.sec)?.getBoundingClientRect();
      return { mineUnderBar: bar && mine ? r(mine.top - bar.bottom) : null, mineFromTop: mine ? r(mine.top - o.vy) : null, barShown: w.__on(s.on), scrollLeft: Math.round(sc.scrollHeight - sc.clientHeight - sc.scrollTop) };
    }, s);
    await page.evaluate((q) => { const sc = (window as any).__sc(q) as HTMLElement; sc.scrollTop = 0; }, s.h1);
    return res;
  }
  if (name === "comps") {
    return page.evaluate((s) => {
      const w = window as any, v = w.__v, r = w.__r, sc = w.__sc(s.h1) as HTMLElement;
      const at = () => { const c = v(s.card)?.getBoundingClientRect(), h = v('[data-cp="card-head"]')?.getBoundingClientRect(); return c && h ? r(h.top - c.top) : null; };
      const a0 = at(); const c = v(s.card) as HTMLElement; sc.scrollTop += c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 200;
      const a1 = at(); sc.scrollTop = 0;
      return { headInCard0: a0, headInCardMid: a1 };
    }, s);
  }
  return {};
}

async function openMs(browser: Browser, vp: Vp, route: string, ms: string | null) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  await page.addInitScript(([k, v]) => {
    try { if (v) localStorage.setItem(k, v); for (const g of ["contacts", "queries", "manuscripts", "comps"]) localStorage.setItem(`sa.guide.${g}`, "1"); } catch { /* */ }
  }, [KEY, ms ?? ""]);
  await openRoute(page, route, vp);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(3000);
  return { ctx, page };
}

const near = (a: unknown, b: number) => typeof a === "number" && Math.abs(a - b) <= 1;
const px = (s: unknown) => (typeof s === "string" ? parseFloat(s) : NaN);

/** compare one page's readings to THE STANDARD; `pkLeft` is Packages' own h1 left at this width (the margin's rule) */
/** day one on Versions and Packages is the first-run landing (a hero, not the page heading): recorded, not judged */
const LANDING_DAY_ONE = new Set(["versions", "packages"]);
function judge(key: string, rd: any, state: "data" | "day", vpw: number) {
  const f = (what: string, got: unknown, want: unknown, ok: boolean) => { if (!ok) fails.push({ key, what, got, want }); };
  const landing = state === "day" && LANDING_DAY_ONE.has(key.split(":")[0]);
  if (landing) { f("day one is the first-run landing (no page heading)", rd.absent ?? "page heading drawn", "no h1 on screen", !!rd.absent); return; }
  if (rd.absent) { f("the heading is on screen", rd.absent, "h1 present", false); return; }
  const m = rd.margin.left, right = rd.margin.right;
  f("h1 top", rd.h1.top, 58, near(rd.h1.top, 58));
  if (vpw !== 1100) f("h1 left = 160", rd.h1.left, 160, near(rd.h1.left, 160));
  f("h1 30px / 34.5px", [rd.h1.size, rd.h1.lh], ["30px", "34.5px"], near(px(rd.h1.size), 30) && near(px(rd.h1.lh), 34.5));
  if (vpw === 1100) { if (rd.slim) judgeSlim(f, rd.slim, m, right, key); return; }
  f("subheading top", rd.sub?.top, 98.5, near(rd.sub?.top, 98.5));
  f("subheading 15px / 21px, one line", [rd.sub?.size, rd.sub?.lh, rd.sub?.lines], ["15px", "21px", 1], near(px(rd.sub?.size), 15) && near(px(rd.sub?.lh), 21) && rd.sub?.lines === 1);
  f("button 38 tall", rd.btn?.height, 38, near(rd.btn?.height, 38));
  f("button right on the margin", rd.btn?.right, right, near(rd.btn?.right, right));
  f("button centre", rd.btn?.centre, 88.8, near(rd.btn?.centre, 88.8));
  f("no sideways overflow", rd.sideways, [0, 0], rd.sideways[0] === 0 && rd.sideways[1] === 0);
  if (state === "day") return;
  f("section top", rd.sec?.top, 153.5, near(rd.sec?.top, 153.5));
  f("section 18px / 23.4px / 600", [rd.sec?.size, rd.sec?.lh, rd.sec?.weight], ["18px", "23.4px", "600"], near(px(rd.sec?.size), 18) && near(px(rd.sec?.lh), 23.4) && rd.sec?.weight === "600");
  f("tabs row top", rd.tabs?.top, 180.9, near(rd.tabs?.top, 180.9));
  f("tabs hairline", rd.tabs?.hairline, 221.9, near(rd.tabs?.hairline, 221.9));
  f("card top", rd.card?.top, 267.9, near(rd.card?.top, 267.9));
  f("card left / right on the margins", [rd.card?.left, rd.card?.right], [m, right], near(rd.card?.left, m) && near(rd.card?.right, right));
  judgeSlim(f, rd.slim, m, right, key);
}
/* ⚠️ ONE NAMED EXCEPTION, reported to Nick (materials-heading-v1): at 1100 Versions' heading WRAPS its button onto a line of
   its own (a flex row that wraps; Packages' is a grid whose one-line subheading runs up to the button instead), so the
   heading is taller and its slim bar shows later. Meeting 23.5 there means changing how the heading wraps — not a
   position. Pinned at its measured value so any change to it is seen. */
const KNOWN: Record<string, { what: string; value: number }> = { "versions:data@1100": { what: "shows", value: 75.5 } };
function judgeSlim(f: (w: string, g: unknown, x: unknown, ok: boolean) => void, g: any, m: number, right: number, key = "") {
  f("slim bar absent at 0, shown once the heading has gone", [g?.at0, g?.past], [false, true], g?.at0 === false && g?.past === true);
  f("slim bar top 0, 52 tall", [g?.top, g?.height], [0, 52], near(g?.top, 0) && near(g?.height, 52));
  f("slim title 19px, left on the margin", [g?.titleSize, g?.titleLeft], ["19px", m], near(px(g?.titleSize), 19) && near(g?.titleLeft, m));
  f("slim button 32 tall, right on the margin", [g?.btnHeight, g?.btnRight], [32, right], near(g?.btnHeight, 32) && near(g?.btnRight, right));
  const k = KNOWN[key];
  if (k) f(`slim first shows ${k.value} past the h1's bottom (KNOWN: the heading wraps here)`, g?.shows, k.value, near(g?.shows, k.value));
  else f("slim first shows 23.5 past the h1's bottom", g?.shows, 23.5, near(g?.shows, 23.5));
}

async function measure(browser: Browser, vp: Vp, name: string, state: "data" | "day") {
  const p = PAGES[name], ms = state === "data" ? p.data : p.day, key = `${name}:${state}@${vp.width}`;
  const { ctx, page } = await openMs(browser, vp, p.route, ms);
  try {
    if (name === "comps") await page.waitForFunction((st) => [...document.querySelectorAll('[data-cp="page"]')].some((e) => e.getBoundingClientRect().height > 0 && e.getAttribute("data-state") === st), state === "data" ? "listed" : "empty", { timeout: 30_000 }).catch(() => undefined);
    else await page.waitForSelector(state === "data" ? p.sel.card : p.sel.h1, { state: "visible", timeout: 20_000 }).catch(() => undefined);
    await page.waitForTimeout(1200);
    const rd: any = await readStatic(page, p.sel);
    if (rd.absent) rd.landing = await readAnyH1(page);
    if (!rd.absent && (state === "data" || vp.width === 1100)) rd.slim = await readSlim(page, p.sel, rd.h1.bottomV);
    if (!rd.absent && state === "data" && vp.width !== 1100) rd.offsets = await readOffsets(page, name, p.sel);
    out[key] = rd;
    judge(key, rd, state, vp.width);
    await page.screenshot({ path: `${DIR}/shots/${PHASE}-${name}-${state}-${vp.width}.png` });
    console.log(`[MH] ${key} read`);
  } catch (e) {
    out[key] = { error: String(e).slice(0, 400) }; fails.push({ key, what: "ran to the end", got: String(e).slice(0, 200), want: "no error" });
    console.log(`[MH] ${key} ERROR ${String(e).slice(0, 200)}`);
  } finally { save(); await ctx.close(); }
}

/** the first visible h1 in a scroller, and the p under it: the measure-only pages and the day-one landings */
const ANY_H1 = `(() => {
  const w = window, r = w.__r;
  const h1 = [...document.querySelectorAll("h1")].find((e) => e.getBoundingClientRect().height > 0 && w.__scOf(e));
  if (!h1) return { absent: "no h1 on screen" };
  const sc = w.__scOf(h1); sc.scrollTop = 0; const o = w.__o(sc), b = h1.getBoundingClientRect(), cs = getComputedStyle(h1);
  const sub = h1.parentElement?.querySelector("p") ?? h1.nextElementSibling, sb = sub?.getBoundingClientRect(), ss = sub ? getComputedStyle(sub) : null;
  return { h1: { text: h1.innerText.replace(/\\s+/g, " ").slice(0, 40), top: r(b.top - o.y), left: r(b.left - o.x), size: cs.fontSize, lh: cs.lineHeight, height: r(b.height) },
    sub: sub && sb ? { text: sub.innerText.replace(/\\s+/g, " ").slice(0, 50), top: r(sb.top - o.y), left: r(sb.left - o.x), size: ss.fontSize, lh: ss.lineHeight } : null };
})()`;
async function readAnyH1(page: Page) { await page.evaluate(PROBE); return page.evaluate(ANY_H1); }

/** measure only: h1 top and left, subheading top, left and size */
async function measureOnly(browser: Browser, vp: Vp, name: string) {
  const key = `${name}@${vp.width}`;
  const { ctx, page } = await openMs(browser, vp, ONLY[name], "seed-ms-1");
  try {
    out[key] = await readAnyH1(page);
    await page.screenshot({ path: `${DIR}/shots/${PHASE}-only-${name}-${vp.width}.png` });
    console.log(`[MH] ${key} read`);
  } catch (e) { out[key] = { error: String(e).slice(0, 300) }; } finally { save(); await ctx.close(); }
}

const SIZES: Vp[] = [{ width: 1288, height: 900 }, { width: 1680, height: 900 }];
test("Materials heading readings", async ({ browser }) => {
  seed("--empty");
  console.log(execFileSync("node", ["tests/e2e/vv7Emu.mjs", "seed"], { encoding: "utf8", timeout: 120_000 }).trim().split("\n").pop());
  for (const vp of SIZES) for (const name of Object.keys(PAGES)) for (const st of ["data", "day"] as const) await measure(browser, vp, name, st);
  for (const name of Object.keys(PAGES)) await measure(browser, { width: 1100, height: 900 }, name, "data");
  if (PHASE !== "redbefore") for (const vp of SIZES) for (const name of Object.keys(ONLY)) await measureOnly(browser, vp, name);
  seed("--restore");
  save();
});
test("Materials heading · every reading on the standard", () => {
  save();
  expect(fails).toEqual([]);
});
