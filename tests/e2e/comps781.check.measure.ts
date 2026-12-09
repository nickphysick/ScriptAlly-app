/**
 * Comparable titles v78.1 — the slim page footer, as on Versions. Run ONCE (not a lock suite), over v46's
 * `seedComps46.mjs` on the emulator's harness account, at 1288 and 1680 (900 high). Readings go to `CP781_OUT`
 * (default the session scratchpad; the repo is public). EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps781.check.measure.ts`.
 *   a  with comps and on day one: the page ends in the slim footer; AppFooter is not in the page; no sideways overflow
 *   b  the footer's left and right edges are the Scout card's; 56 from the Scout card's bottom to the hairline; and its
 *      look is Versions' footer's, property for property (read off the Versions page, not from a copy of the numbers)
 *   c  Help centre, Privacy and Terms each go where the same link on Versions goes
 *   d  (from v78's g) the old CompLetterPicker for an UNSENT letter and for a sent-and-RECORDED letter: is there a way
 *      in from the page, and does it behave as before. Read-only.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { KEY, LIB, ROUTE, openCp, seed, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(1_200_000);
test.use({ actionTimeout: 15_000 });

const DIR = process.env.CP781_OUT ?? "/private/tmp/claude-501/s/202345515896/scratchpad/v781-checks";
mkdirSync(`${DIR}/shots`, { recursive: true });
type Fail = { check: string; vp: number; what: string; got: unknown; want: unknown };
const fails: Fail[] = [];
const log: Record<string, unknown[]> = {};
let readings = 0;
function check(c: string, vp: Vp, what: string, got: unknown, want: unknown, ok = JSON.stringify(got) === JSON.stringify(want)) {
  readings++;
  (log[`${c}@${vp.width}`] ??= []).push({ what, got, ok });
  if (!ok) fails.push({ check: c, vp: vp.width, what, got, want });
}
const save = () => writeFileSync(`${DIR}/checks.json`, JSON.stringify({ readings, fails, log }, null, 2));
const ev = <T,>(page: Page, f: string): Promise<T> => page.evaluate(f) as Promise<T>;
const still = (page: Page, ms = 500) => page.waitForTimeout(ms);

async function settle(page: Page, state: string) {
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(LIB);
  await page.waitForFunction((s) => { try { return (window as any).__cp().getAttribute("data-state") === s; } catch { return false; } }, state, { timeout: 30_000 }).catch(() => undefined);
  await still(page, 1500);
}
async function openMs(page: Page, vp: Vp, id: string, state: string) {
  await page.addInitScript(([k]) => { try { const v = sessionStorage.getItem("cp781-ms"); if (v) localStorage.setItem(k, v); } catch { /* */ } }, [KEY]);
  await page.evaluate((v) => sessionStorage.setItem("cp781-ms", v), id);
  await openRoute(page, ROUTE, vp);
  await settle(page, state);
}
async function forget(page: Page) { await page.evaluate(() => sessionStorage.removeItem("cp781-ms")).catch(() => undefined); }

/** the visible footer's computed look (everything but its width), on whichever page is showing */
const LOOK = `(() => {
  const f = [...document.querySelectorAll('[data-vv15="foot"]')].find((e) => e.getBoundingClientRect().height > 0);
  if (!f) return null;
  const cs = getComputedStyle(f), b = f.querySelector('button'), bs = getComputedStyle(b), sp = getComputedStyle(f.querySelector('span'));
  return {
    text: f.innerText.replace(/\\s+/g, ' ').trim(),
    display: cs.display, alignItems: cs.alignItems, gap: cs.columnGap, marginTop: cs.marginTop, padding: cs.padding,
    borderTop: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, font: cs.fontWeight + ' ' + cs.fontSize + '/' + cs.lineHeight + ' ' + cs.fontFamily,
    color: cs.color, spanColor: sp.color, spanFont: sp.fontSize + ' ' + sp.fontFamily,
    button: bs.padding + ' | ' + bs.borderTopWidth + ' | ' + bs.backgroundColor + ' | ' + bs.fontSize + ' ' + bs.fontWeight + ' ' + bs.fontFamily + ' | ' + bs.color + ' | ' + bs.cursor + ' | ' + bs.textDecorationLine,
    height: Math.round(f.getBoundingClientRect().height * 10) / 10,
  };
})()`;
async function hoverAndFocus(page: Page) {
  const b = page.locator('[data-vv15="foot"]:visible button').first();
  await b.scrollIntoViewIfNeeded(); await b.hover(); await still(page, 300);
  const hover = await b.evaluate((e) => { const s = getComputedStyle(e); return s.color + ' ' + s.textDecorationLine; });
  await page.mouse.move(2, 2); await page.keyboard.press("Shift");
  await b.evaluate((e) => (e as HTMLElement).focus()); await still(page, 200);
  const focus = await b.evaluate((e) => { const s = getComputedStyle(e); return s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor + ' ' + s.outlineOffset; });
  await b.evaluate((e) => (e as HTMLElement).blur());
  return { hover, focus };
}
/** where each link goes: click it, read the route, come back */
async function targets(page: Page, back: () => Promise<void>) {
  const out: Record<string, string> = {};
  for (const name of ["Help centre", "Privacy", "Terms"]) {
    await back();
    await page.locator('[data-vv15="foot"]:visible button', { hasText: name }).first().click();
    await still(page, 1200);
    out[name] = await page.evaluate(() => location.pathname + location.hash);
  }
  return out;
}

let versionsLook: unknown = null, versionsHF: unknown = null, versionsTo: Record<string, string> | null = null;

async function readVersions(page: Page, vp: Vp) {
  const go = async () => { await openCp(page, vp); await openRoute(page, "/manuscripts/versions", vp); await page.waitForSelector('[data-vv15="foot"]:visible', { timeout: 30_000 }).catch(() => undefined); await still(page, 800); };
  await go();
  versionsLook = await ev(page, LOOK);
  versionsHF = await hoverAndFocus(page);
  versionsTo = await targets(page, go);
  check("c", vp, "Versions' footer was read (the reference for b and c)", versionsLook !== null, true);
}

async function checkFoot(page: Page, vp: Vp, state: "listed" | "empty") {
  const tag = state === "listed" ? "with comps" : "day one";
  await page.evaluate(LIB);
  const r = await ev<any>(page, `(() => {
    const pg = window.__cp(), f = pg.querySelector('[data-vv15="foot"]'), sc = pg.querySelector('[data-cp="scout-card"]');
    const fr = f?.getBoundingClientRect(), cr = sc?.getBoundingClientRect();
    const sc2 = (() => { let s = pg.parentElement; while (s && !(s.scrollHeight > s.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s ?? document.scrollingElement; })();
    return {
      last: pg.lastElementChild === f, footers: pg.querySelectorAll('footer').length,
      appFooter: [...document.querySelectorAll('[data-probe="app-footer"]')].filter((e) => e.getBoundingClientRect().height > 0).length,
      afInPage: pg.querySelectorAll('.af, .af-grid, .af-brandcol').length,
      left: fr && cr ? Math.round((fr.left - cr.left) * 10) / 10 : null, right: fr && cr ? Math.round((fr.right - cr.right) * 10) / 10 : null,
      gap: fr && cr ? Math.round((fr.top - cr.bottom) * 10) / 10 : null,
      sideways: [document.documentElement.scrollWidth - document.documentElement.clientWidth, sc2.scrollWidth - sc2.clientWidth],
    };
  })()`);
  check("a", vp, `${tag}: the page ends in the slim footer (its last child, the only footer)`, [r.last, r.footers], [true, 1]);
  check("a", vp, `${tag}: AppFooter's brand block and link columns are not in the page`, [r.appFooter, r.afInPage], [0, 0]);
  check("a", vp, `${tag}: no sideways overflow (document, scroller)`, r.sideways, [0, 0]);
  check("b", vp, `${tag}: left and right edges = the Scout card's (px off)`, [r.left, r.right], [0, 0]);
  check("b", vp, `${tag}: Scout card bottom → hairline`, r.gap, 56);
  const mine = await ev<any>(page, LOOK), theirs = versionsLook as any;
  for (const k of Object.keys(theirs ?? {})) {
    if (k === "text") continue;
    check("b", vp, `${tag}: ${k} = Versions'`, mine?.[k], theirs[k]);
  }
  check("b", vp, `${tag}: the words = Versions'`, mine?.text, theirs?.text);
  const hf = await hoverAndFocus(page);
  check("b", vp, `${tag}: hover and focus ring = Versions'`, hf, versionsHF);
  await page.locator('[data-vv15="foot"]:visible').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${DIR}/shots/${state}-${vp.width}.png` });
}

async function checkD(page: Page, vp: Vp) {
  await openCp(page, vp); await settle(page, "listed");
  /* the notice: the journey, not the old dialog */
  await page.locator('[data-cp="page"]:visible [data-cp="notice-go"]').click(); await still(page, 900);
  check("d", vp, "the notice opens Choose its comps, not the old dialog", [await page.locator('[data-cp="choose-journey"]').count(), await page.locator('[data-cv="picker"]').count()], [1, 0]);
  await page.keyboard.press("Escape"); await still(page, 600);
  /* every control on the page and in the comp panel that could open the old dialog in a letter's mode */
  const modes: string[] = [];
  const kest = await page.evaluate(() => { const c = (window as any).__card("cmp_cp46kest") as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.click(); return true; });
  await still(page, 900);
  if (kest) {
    await page.waitForSelector('[data-hdr="comp-detail"].is-in', { timeout: 8000 }).catch(() => undefined); await still(page, 400);
    await page.locator('[data-hdr="comp-detail"] [data-cp="detail-add"]').first().click();
    await still(page, 800);
    modes.push(await page.locator('[data-cv="picker"]').getAttribute("data-mode").catch(() => "none") ?? "none");
    const inDialog = await page.evaluate(() => ({
      switcher: document.querySelectorAll('[data-cv="picker-letters"] [data-cv="picker-letter"]').length,
      newVersion: document.querySelectorAll('[data-cv="picker-newv"]').length,
    }));
    check("d", vp, "Add to a letter opens the old dialog for ONE comp (mode comp), with no letter switch and no New version", [modes[0], inDialog.switcher, inDialog.newVersion], ["comp", 0, 0]);
    await page.keyboard.press("Escape"); await still(page, 500); await page.keyboard.press("Escape"); await still(page, 500);
  }
  /* the other ways a letter's mode could open: any control whose label names a letter's comps */
  const ways = await page.evaluate(() => [...document.querySelectorAll('[data-cp="page"] button, [data-cp="page"] a')]
    .filter((e) => (e as HTMLElement).offsetParent && /which comps|comps in this letter|new version/i.test((e as HTMLElement).innerText + " " + (e.getAttribute("aria-label") ?? "")))
    .map((e) => (e as HTMLElement).innerText.trim()));
  check("d", vp, "a way in to the old dialog for an UNSENT or a RECORDED letter (Query letter v3 unsent; v2 and Hook-first recorded)", ways.length > 0 ? ways : "none found", "at least one", ways.length > 0);
}

const SIZES: Vp[] = [{ width: 1288, height: 900 }, { width: 1680, height: 900 }];
for (const vp of SIZES) {
  test(`CP78.1 checks at ${vp.width}`, async ({ page }) => {
    const step = async (c: string, f: () => Promise<void>) => {
      const before = fails.length, t0 = Date.now();
      try { await f(); } catch (e) { check(c, vp, "ran to the end", String(e).slice(0, 300), "no error"); }
      console.log(`[CP781] ${c} at ${vp.width}: ${Math.round((Date.now() - t0) / 1000)} s, ${fails.length - before} red`);
      save();
    };
    seed();
    await step("versions", () => readVersions(page, vp));
    await step("a+b listed", async () => { await openCp(page, vp); await settle(page, "listed"); await checkFoot(page, vp, "listed"); });
    await step("c", async () => {
      const mine = await targets(page, async () => { await openCp(page, vp); await settle(page, "listed"); });
      for (const k of Object.keys(versionsTo ?? {})) check("c", vp, `${k} goes where Versions' goes`, mine[k], versionsTo![k]);
    });
    seed("--empty");
    await step("a+b day one", async () => { await openMs(page, vp, "cp46-ms-empty", "empty"); await checkFoot(page, vp, "empty"); await forget(page); });
    seed();
    await step("d", () => checkD(page, vp));
  });
}
test("CP78.1 · nothing failed", () => {
  seed("--restore");
  save();
  expect(fails).toEqual([]);
});
