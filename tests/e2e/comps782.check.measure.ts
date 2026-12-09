/**
 * Comparable titles v78.2 — the heading's position, against Versions and Submission packages. Run ONCE before the change
 * and ONCE after (not a lock suite), over v46's `seedComps46.mjs` on the emulator's harness account. EMULATOR ONLY:
 *   CP782_PHASE=before|after npm run e2e:emu -- tests/e2e/comps782.check.measure.ts --project=measure --workers=1
 * Readings go to `CP782_OUT` (default the session scratchpad; the repo is public) as `<phase>.json`.
 *
 * Every reading is against the white sheet's own corner: the page's scroller's (its nearest scrolling ancestor) CONTENT box at scroll 0,
 * never the window. Readings a–f at scroll 0; g after scrolling the h1 fully out of view, plus the scroll position at
 * which the slim bar first shows (binary search, 1px), given relative to the h1's bottom edge.
 *   a h1 top, left, font size, line height        e tabs row top, its hairline's y, "How it works" right edge
 *   b subheading top, left, font size, line height f workspace card top, left, right
 *   c heading button right, height, centre y       g slim bar top, height, title left + size, button right + height, first-shows
 *   d section heading ("My …") top, left
 * Comparable titles is read in three states (with comps, one comp, day one); Versions on vv7's `vv7-ms` (seeded here) and Packages
 * on the harness's `seed-ms-1`, both with data. Also, on Comparable titles: sideways overflow, the subheading's line count at 1100, the gaps
 * from the workspace card to Comp performance, Discover and the footer, and the card head's offset in its card at
 * scroll 0 and part-way down (the sand header moves with its card).
 */
import { test, type Browser, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { KEY, LIB, ROUTE, seed, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(1_800_000);
test.use({ actionTimeout: 15_000 });

const PHASE = process.env.CP782_PHASE ?? "before";
const DIR = process.env.CP782_OUT ?? "/private/tmp/claude-501/s/202345515896/scratchpad/v782-checks";
mkdirSync(`${DIR}/shots`, { recursive: true });
const out: Record<string, unknown> = {};
const save = () => writeFileSync(`${DIR}/${PHASE}.json`, JSON.stringify(out, null, 2));

type Sel = { h1: string; sub: string; btn: string; sec: string; tabs: string; how: string; card: string; slim: string; inner: string; title: string; sbtn: string; on: string };
const PAGES: Record<string, { route: string; sel: Sel }> = {
  versions: { route: "/manuscripts/versions", sel: {
    h1: '[data-vv14="h1"]', sub: '[data-vv14="sub"]', btn: '[data-vv14="new"]', sec: '[data-vv14="mine"]', tabs: '[data-vv14="tabs-row"]',
    how: '[data-vv12="how"]', card: '[data-vv14="card-ws"]', slim: '[data-vv15="slim"]', inner: '[data-vv15="slim"] > div',
    title: '[data-vv15="slim"] b', sbtn: '[data-vv15="slim-new"]', on: '[data-vv15="slim"][data-on="true"]' } },
  packages: { route: "/manuscripts/packages", sel: {
    h1: '[data-pk68="h1"]', sub: '[data-pk68="sub"]', btn: '[data-pk68="new"]', sec: '[data-pk68="mine"]', tabs: '[data-pk68="tabs-row"]',
    how: '[data-pk68="how"]', card: '[data-pk68="card"]', slim: '[data-pk69="slim"]', inner: '[data-pk69="slim"] > div',
    title: '[data-pk69="slim"] b', sbtn: '[data-pk69="slim-new"]', on: '[data-pk69="slim"][data-on="true"]' } },
  comps: { route: ROUTE, sel: {
    h1: '[data-cp="title"]', sub: '[data-cp="subheading"]', btn: '[data-cp="add"]', sec: '[data-cp="section-head"]', tabs: '[data-cp="tools"]',
    how: '[data-cp="how"]', card: '[data-cp="workspace"]', slim: '[data-cp="slim-bar"]', inner: '.cp78-slim-in',
    title: '[data-cp="slim-title"]', sbtn: '[data-cp="slim-add"]', on: '[data-cp="slim-bar"][data-shown]' } },
};

/** the in-page probe: visible element by selector, the scroller, and readings against its content box */
const PROBE = `(() => {
  const vis = (s) => [...document.querySelectorAll(s)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.closest('[hidden]') === null && getComputedStyle(e).visibility !== 'hidden'; }) ?? null;
  window.__v = vis;
  /* the page's scroller: the nearest ancestor that scrolls (Versions' heading is not inside \`.wpg-scroll\`) */
  window.__sc = (s) => { let e = vis(s)?.parentElement ?? null;
    while (e && !(e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
    return e; };
  window.__o = (sc) => { const r = sc.getBoundingClientRect(), cs = getComputedStyle(sc);
    return { x: r.left + sc.clientLeft + parseFloat(cs.paddingLeft), y: r.top + sc.clientTop + parseFloat(cs.paddingTop), vy: r.top + sc.clientTop,
      pl: parseFloat(cs.paddingLeft), pt: parseFloat(cs.paddingTop), sheetX: r.left + sc.clientLeft }; };
  window.__r = (n) => Math.round(n * 10) / 10;
})()`;

async function readStatic(page: Page, sel: Sel) {
  await page.evaluate(PROBE);
  return page.evaluate((s) => {
    const w = window as any, v = w.__v, r = w.__r;
    const sc = w.__sc(s.h1) as HTMLElement | null;
    if (!sc) return { error: "no scroller around the h1" };
    const scName = sc.className;
    sc.scrollTop = 0;
    const o = w.__o(sc);
    const box = (q: string) => { const e = v(q); return e ? e.getBoundingClientRect() : null; };
    const font = (q: string) => { const e = v(q); if (!e) return null; const cs = getComputedStyle(e); return { size: cs.fontSize, lh: cs.lineHeight }; };
    const h1 = box(s.h1), sub = box(s.sub), btn = box(s.btn), sec = box(s.sec), tabs = box(s.tabs), how = box(s.how), card = box(s.card);
    const tabsEl = v(s.tabs);
    const hair = tabs && tabsEl ? tabs.bottom - parseFloat(getComputedStyle(tabsEl).borderBottomWidth) : null;
    return {
      sheet: { scroller: scName, padL: o.pl, padT: o.pt, contentW: r(sc.clientWidth - o.pl - parseFloat(getComputedStyle(sc).paddingRight)) },
      a_h1: h1 && { top: r(h1.top - o.y), left: r(h1.left - o.x), ...font(s.h1) },
      b_sub: sub && { top: r(sub.top - o.y), left: r(sub.left - o.x), ...font(s.sub) },
      c_btn: btn && { right: r(btn.right - o.x), height: r(btn.height), centreY: r((btn.top + btn.bottom) / 2 - o.y) },
      d_sec: sec && { top: r(sec.top - o.y), left: r(sec.left - o.x) },
      e_tabs: tabs && { top: r(tabs.top - o.y), hairline: hair === null ? null : r(hair - o.y), howRight: how ? r(how.right - o.x) : null },
      f_card: card && { top: r(card.top - o.y), left: r(card.left - o.x), right: r(card.right - o.x) },
      h1BottomAt0: h1 ? r(h1.bottom - o.vy) : null,
    };
  }, sel);
}

async function readSlim(page: Page, sel: Sel, h1BottomAt0: number) {
  await page.evaluate(PROBE);
  const set = (y: number) => page.evaluate(([s, y]) => { const sc = (window as any).__sc(s) as HTMLElement; sc.scrollTop = Number(y); sc.dispatchEvent(new Event("scroll")); return sc.scrollTop; }, [sel.h1, String(y)] as const);
  const on = () => page.evaluate((q) => document.querySelector(q) !== null && [...document.querySelectorAll(q)].some((e) => e.getBoundingClientRect().width > 0), sel.on);
  await set(0); await page.waitForTimeout(300);
  const at0 = await on();
  /* first shows: binary search over the scroll position */
  let lo = 0, hi = Math.ceil(h1BottomAt0 + 200);
  await set(hi); await page.waitForTimeout(300);
  const farOn = await on();
  if (farOn) {
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      await set(mid); await page.waitForTimeout(250);
      if (await on()) hi = mid; else lo = mid;
    }
  }
  /* the h1 fully out of view: a comfortable way past it */
  await set(Math.ceil(h1BottomAt0 + 120)); await page.waitForTimeout(400);
  const g = await page.evaluate((s) => {
    const w = window as any, v = w.__v, r = w.__r;
    const sc = w.__sc(s.h1) as HTMLElement, o = w.__o(sc);
    const inner = v(s.inner)?.getBoundingClientRect(), t = v(s.title), tb = t?.getBoundingClientRect(), b = v(s.sbtn)?.getBoundingClientRect();
    return {
      top: inner ? r(inner.top - o.vy) : null, height: inner ? r(inner.height) : null,
      titleLeft: tb ? r(tb.left - o.x) : null, titleSize: t ? getComputedStyle(t).fontSize : null,
      btnRight: b ? r(b.right - o.x) : null, btnHeight: b ? r(b.height) : null,
    };
  }, sel);
  await set(0); await page.waitForTimeout(200);
  return { g_slim: { ...g, shownAt0: at0, shownPast: farOn, firstShowsAt: farOn ? hi : null, firstShowsMinusH1Bottom: farOn ? Math.round((hi - h1BottomAt0) * 10) / 10 : null } };
}

/** Comparable titles only: overflow, subheading lines, gaps under the card, the card head in its card */
async function readCompsExtra(page: Page) {
  await page.evaluate(LIB); await page.evaluate(PROBE);
  return page.evaluate(() => {
    const w = window as any, pg = w.__cp(), r = w.__r, sc = w.__sc('[data-cp="title"]') as HTMLElement;
    sc.scrollTop = 0;
    const b = (q: string) => pg.querySelector(q)?.getBoundingClientRect() ?? null;
    const card = b('[data-cp="workspace"]')!, perf = b('[data-cp="perf"]'), disc = b('[data-cp="discover"]'), foot = b('[data-vv15="foot"]');
    const head0 = b('[data-cp="card-head"]');
    const sub = pg.querySelector('[data-cp="subheading"]') as HTMLElement;
    const extra = {
      sideways: [document.documentElement.scrollWidth - document.documentElement.clientWidth, sc.scrollWidth - sc.clientWidth],
      subLines: w.__lines(sub),
      cardToPerf: perf ? r(perf.top - card.bottom) : null, cardToDiscover: disc ? r(disc.top - card.bottom) : null, cardToFoot: foot ? r(foot.top - card.bottom) : null,
      cardHeight: r(card.height),
      headInCard0: head0 ? r(head0.top - card.top) : null,
    } as Record<string, unknown>;
    /* part-way down: the card's top 200 under the scroller's top */
    sc.scrollTop += card.top - sc.getBoundingClientRect().top - 200;
    const c2 = b('[data-cp="workspace"]')!, h2 = b('[data-cp="card-head"]');
    extra.headInCardMid = h2 ? r(h2.top - c2.top) : null;
    sc.scrollTop = 0;
    return extra;
  });
}

async function openMs(page: Page, vp: Vp, route: string, ms: string | null) {
  await page.addInitScript(([k, v]) => {
    try {
      if (v) localStorage.setItem(k, v);
      for (const g of ["contacts", "queries", "manuscripts", "comps"]) localStorage.setItem(`sa.guide.${g}`, "1");
    } catch { /* */ }
  }, [KEY, ms ?? ""]);
  await openRoute(page, route, vp);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(2500);
}

async function measurePage(browser: Browser, vp: Vp, name: string, ms: string | null, state?: string) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  const key = `${name}${ms ? ":" + ms : ""}@${vp.width}`;
  try {
    const p = PAGES[name];
    await openMs(page, vp, p.route, ms);
    if (name === "comps") {
      await page.evaluate(LIB);
      await page.waitForFunction((s) => { try { return (window as any).__cp().getAttribute("data-state") === s; } catch { return false; } }, state, { timeout: 30_000 }).catch(() => undefined);
      await page.waitForTimeout(1500);
    } else {
      await page.waitForSelector(`${p.sel.card}`, { state: "attached", timeout: 30_000 }).catch(() => undefined);
      await page.waitForTimeout(1000);
    }
    const s = await readStatic(page, p.sel) as any;
    const g = s.h1BottomAt0 !== null && s.h1BottomAt0 !== undefined ? await readSlim(page, p.sel, s.h1BottomAt0) : {};
    const x = name === "comps" ? { extra: await readCompsExtra(page) } : {};
    out[key] = { ...s, ...g, ...x };
    await page.screenshot({ path: `${DIR}/shots/${PHASE}-${name}${ms ? "-" + ms : ""}-${vp.width}.png` });
    console.log(`[CP782] ${key} read`);
  } catch (e) {
    out[key] = { error: String(e).slice(0, 400) };
    console.log(`[CP782] ${key} ERROR ${String(e).slice(0, 200)}`);
  } finally {
    save();
    await ctx.close();
  }
}

const SIZES: Vp[] = [{ width: 1288, height: 900 }, { width: 1680, height: 900 }];
test("CP78.2 readings", async ({ browser }) => {
  seed("--empty", "--one");
  /* Versions with data: vv7's books (vv7-ms, five live versions); Packages: the harness's seed-ms-1 (pk69's) */
  console.log(execFileSync("node", ["tests/e2e/vv7Emu.mjs", "seed"], { encoding: "utf8", timeout: 120_000 }).trim().split("\n").pop());
  for (const vp of SIZES) {
    await measurePage(browser, vp, "versions", "vv7-ms");
    await measurePage(browser, vp, "packages", "seed-ms-1");
    await measurePage(browser, vp, "comps", "cp46-ms", "listed");
    await measurePage(browser, vp, "comps", "cp61-ms-one", "listed");
    await measurePage(browser, vp, "comps", "cp46-ms-empty", "empty");
  }
  /* b: the subheading on one line from 1100 up (with comps) */
  await measurePage(browser, { width: 1100, height: 900 }, "comps", "cp46-ms", "listed");
  seed("--restore");
  save();
});
