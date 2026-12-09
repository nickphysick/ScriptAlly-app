/**
 * Comparable titles v78 — the brief's measured checks a–h, run ONCE (not a lock suite), over v46's `seedComps46.mjs` on the
 * emulator's harness account, at 1288 and 1680 (900 high), and at 1100 for a only. Readings go to `CP78_OUT` (default the
 * session scratchpad; the repo is public). EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps78.check.measure.ts`.
 *   a  no overflow or clipping: the page, day one, How it works, every Add a comp step, every Choose its comps step
 *   b  the slim bar absent then present; the sand header scrolls away; the four tabs; ring % = round(n / of × 100)
 *   c  a title-only add is "Needs a few details" and Undo removes it; a duplicate stops at step 2; the cover on save;
 *      editing still opens the drawer and saves
 *   d  two ready comps → compIds exactly those two; the notice moves on; the card shows the queries; Undo → no field;
 *      "It didn't mention any" → []
 *   e  a missing publisher filled and a new film with a year → both stored, the letter names both
 *   f  two letters waiting → "Next: {name}"
 *   g  the old dialog's other three uses still open it
 *   h  keyboard: the journeys by keys alone; focus into each panel and back to its opener
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { KEY, LIB, ROUTE, dump, openCp, seed, storedWhen, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(1_800_000);
/* a wrong selector fails in seconds; with none set, a read waits forever (the first run hung in d on one) */
test.use({ actionTimeout: 15_000 });

const DIR = process.env.CP78_OUT ?? "/private/tmp/claude-501/s/202345515896/scratchpad/v78-checks";
mkdirSync(`${DIR}/shots`, { recursive: true });
const K = { last: "cmp_cp46last", tide: "cmp_cp46tide", salt: "cmp_cp46salt", brit: "cmp_cp46brit", kest: "cmp_cp46kest", blnk: "cmp_cp46blnk", nopb: "cmp_cp78nopb" };
const L1 = "cp46-let-1", LO = "cp46-let-op", L3 = "cp46-let-3";
const PANEL = '[data-hdr="comp-detail"]';
const ADD = '[data-cp="add-journey"]', CHOOSE = '[data-cp="choose-journey"]', HOW = '[data-cp="how-panel"]';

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
const pageSel = (s: string) => `[data-cp="page"]:visible ${s}`;
async function still(page: Page, ms = 500) { await page.waitForTimeout(ms); }
async function settle(page: Page, state = "listed") {
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(LIB);
  await page.waitForFunction((s) => { try { return (window as any).__cp().getAttribute("data-state") === s; } catch { return false; } }, state, { timeout: 30_000 }).catch(() => undefined);
  await page.waitForFunction(() => {
    const w = window as any; let t = ""; try { t = w.__cp().innerText; } catch { return false; }
    const now = Date.now(); if (t !== w.__s78) { w.__s78 = t; w.__a78 = now; return false; } return now - w.__a78 > 1500;
  }, null, { timeout: 30_000, polling: 250 }).catch(() => undefined);
}
async function openMs(page: Page, vp: Vp, id: string, state = "listed") {
  await page.addInitScript(([k]) => { try { const v = sessionStorage.getItem("cp78-ms"); if (v) localStorage.setItem(k, v); } catch { /* */ } }, [KEY]);
  await page.evaluate((v) => sessionStorage.setItem("cp78-ms", v), id);
  await openRoute(page, ROUTE, vp);
  await settle(page, state);
}
async function forget(page: Page) { await page.evaluate(() => sessionStorage.removeItem("cp78-ms")).catch(() => undefined); }
async function click(page: Page, s: string, ms = 450) { await page.locator(pageSel(s)).first().click({ timeout: 8000 }); await still(page, ms); }
async function press(page: Page, s: string, ms = 450) { await page.locator(s).first().click({ timeout: 8000 }); await still(page, ms); }
const SC = `(() => { let s = window.__cp().parentElement; while (s && !(s.scrollHeight > s.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s ?? document.scrollingElement; })()`;
async function top(page: Page) { await page.evaluate(`${SC}.scrollTop = 0`); await still(page, 300); }
async function undo(page: Page) { await page.locator(".sa-toast-undo").last().click({ timeout: 8000 }); await still(page, 900); }
async function toasts(page: Page) { return ev<string[]>(page, `[...document.querySelectorAll('[data-pa="snack"], .sa-toast')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())`); }

/** elements outside their root, and clipped text (a card title or by-line cut by its ellipsis is allowed and listed apart) */
const OVERFLOW = (scope: string) => `(() => {
  const roots = ${scope}; const over = [], clip = [], cut = [];
  for (const root of roots) {
    if (!root) { over.push('NO ROOT'); continue; }
    const rr = root.getBoundingClientRect();
    for (const e of root.querySelectorAll('*')) {
      if (e.closest('svg') || e.closest('.cp69-tb') || e.closest('[aria-hidden="true"].cp78-slim')) continue;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (r.right > rr.right + 0.5 || r.left < rr.left - 0.5) over.push((e.dataset.cp || e.className?.baseVal || e.className || e.tagName) + '');
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const cs = getComputedStyle(e); const id = e.dataset.cp || e.className || e.tagName;
      const ell = cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1;
      if (ell && /^card-(title|by)$/.test(id)) { cut.push(id + ':' + e.textContent.trim()); continue; }
      if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) clip.push('x:' + id);
      if (cs.overflowY !== 'visible' && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll' && e.scrollHeight > e.clientHeight + 2) clip.push('y:' + id);
      if (ell) clip.push('ellipsis:' + id);
    }
  }
  return { over: [...new Set(over)], clip: [...new Set(clip)], cut };
})()`;
const PAGE_ROOTS = `[window.__cp(), ...window.__qa('[data-cp="heading"], [data-cp="tools"], [data-cp="workspace"], [data-cp="card-head"], [data-cp="card"], [data-cp="add-tile"], [data-cp="perf-card"], [data-cp="scout-card"], [data-cp="notice"], [data-cp="slim-bar"]')]`;
const SIDEWAYS = `(() => { const sc = ${SC}; return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, sc: sc.scrollWidth - sc.clientWidth }; })()`;
async function look(page: Page, vp: Vp, where: string, roots = PAGE_ROOTS) {
  await page.evaluate(LIB);
  const o = await ev<{ over: string[]; clip: string[]; cut: string[] }>(page, OVERFLOW(roots));
  const s = await ev<{ doc: number; sc: number }>(page, SIDEWAYS);
  check("a", vp, `${where}: nothing outside, no clipped text, no sideways scroll (titles cut: ${o.cut.length})`, [o.over, o.clip, s.doc <= 0 && s.sc <= 0], [[], [], true]);
}
/** a journey: its panel and the panel's body, footer and head; the body may scroll, nothing may spill sideways */
const J = (sel: string) => `[document.querySelector('${sel}'), ...document.querySelectorAll('${sel} .laq-top, ${sel} .laq-sb, ${sel} .laq-cf, ${sel} .laq-trk')]`;
const shot = (page: Page, name: string, vp: Vp) => page.screenshot({ path: `${DIR}/shots/${name}-${vp.width}.png` });
const ringN = (page: Page) => ev<{ key: string; n: number; of: number; txt: string; label: string }[]>(page, `window.__qa('[data-cp="card"]').filter((c) => c.querySelector('[data-cp="ring"][data-n]')).map((c) => { const r = c.querySelector('[data-cp="ring"]'); return { key: c.dataset.key, n: +r.dataset.n, of: +r.dataset.of, txt: r.querySelector('b').textContent, label: r.getAttribute('aria-label') }; })`);

/* ── the add journey, step by step (no write) ── */
async function addSteps(page: Page, vp: Vp, kind = "book", title = "Measured Comp", measure = true) {
  await click(page, '[data-cp="add"]', 700);
  if (measure) { await look(page, vp, "Add a comp · What", J(ADD)); await shot(page, "add-1", vp); }
  await press(page, `${ADD} [data-cp="add-kind"][data-v="${kind}"]`);
  await page.fill(`${ADD} [data-cp="add-title"]`, title);
  if (measure) { await look(page, vp, "Add a comp · Title", J(ADD)); await shot(page, "add-2", vp); }
  await press(page, `${ADD} [data-cp="add-next"]`);
}

async function checkA(page: Page, vp: Vp) {
  await look(page, vp, "populated");
  await shot(page, "page", vp);
  /* How it works */
  await click(page, '[data-cp="how"]', 600);
  await look(page, vp, "How it works", `[document.querySelector('${HOW}')]`);
  await shot(page, "how", vp);
  await page.keyboard.press("Escape"); await still(page);
  /* Add a comp, every step, then leave without saving */
  await addSteps(page, vp);
  await look(page, vp, "Add a comp · Details", J(ADD)); await shot(page, "add-3", vp);
  await press(page, `${ADD} [data-cp="add-age"] [data-v="Adult"]`);
  await page.fill(`${ADD} [data-cp="add-genre-q"]`, "lit");
  await still(page, 300);
  await look(page, vp, "Add a comp · Details, the genre list open", J(ADD)); await shot(page, "add-3g", vp);
  await page.keyboard.press("Enter"); await still(page, 300);
  await press(page, `${ADD} [data-cp="add-next"]`);
  await look(page, vp, "Add a comp · Why", J(ADD)); await shot(page, "add-4", vp);
  await press(page, `${ADD} [data-cp="add-next"]`);
  await look(page, vp, "Add a comp · Add", J(ADD)); await shot(page, "add-5", vp);
  await page.keyboard.press("Escape"); await still(page, 300);
  check("a", vp, "something typed: Escape asks first", await page.locator(`${ADD} [data-cp="add-leave-go"]`).count(), 1);
  await look(page, vp, "Add a comp · Leave without saving?", J(ADD)); await shot(page, "add-leave", vp);
  await press(page, `${ADD} [data-cp="add-leave-go"]`, 700);
  /* Choose its comps, every step, then close */
  await top(page);
  await click(page, '[data-cp="notice-go"]', 700);
  await look(page, vp, "Choose its comps · Comps", J(CHOOSE)); await shot(page, "choose-1", vp);
  await press(page, `${CHOOSE} [data-cp="choose-add-open"]`);
  await look(page, vp, "Choose its comps · Add one that's not here", J(CHOOSE)); await shot(page, "choose-1a", vp);
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.tide}"]`);
  await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
  await look(page, vp, "Choose its comps · Save", J(CHOOSE)); await shot(page, "choose-3", vp);
  await page.keyboard.press("Escape"); await still(page, 300);
  if (await page.locator(`${CHOOSE} [data-cp="choose-leave-go"]`).count()) await press(page, `${CHOOSE} [data-cp="choose-leave-go"]`, 700);
  /* day one */
  seed("--empty");
  await openMs(page, vp, "cp46-ms-empty", "empty");
  await look(page, vp, "day one"); await shot(page, "day-one", vp);
  await forget(page);
}

async function checkB(page: Page, vp: Vp) {
  const slim = () => ev<{ on: boolean; hidden: string | null; op: string }>(page, `(() => { const s = window.__q('[data-cp="slim-bar"]'); return { on: s?.hasAttribute('data-shown') ?? false, hidden: s?.getAttribute('aria-hidden') ?? null, op: s ? getComputedStyle(s.firstElementChild).opacity : 'none' }; })()`);
  const head = () => ev<{ pos: string; y: number }>(page, `(() => { const h = window.__q('[data-cp="card-head"]'); return { pos: getComputedStyle(h).position, y: Math.round(h.getBoundingClientRect().top) }; })()`);
  await top(page);
  const s0 = await slim();
  check("b", vp, "at the top: the slim bar is not shown", [s0.on, s0.op], [false, "0"]);
  const h0 = await head();
  check("b", vp, "the sand header no longer sticks", h0.pos === "sticky", false);
  await page.evaluate(`${SC}.scrollTop = 700`); await still(page, 600);
  const s1 = await slim();
  check("b", vp, "scrolled past the heading: the slim bar is shown", [s1.on, s1.op], [true, "1"]);
  const geo = await ev<{ h: number; title: string; font: string; bh: number; btn: string; hair: string }>(page, `(() => {
    const s = window.__q('[data-cp="slim-bar"]').firstElementChild, t = s.querySelector('b'), b = s.querySelector('button'), bf = getComputedStyle(s, '::before');
    return { h: Math.round(s.getBoundingClientRect().height), title: t.textContent, font: getComputedStyle(t).fontSize, bh: Math.round(b.getBoundingClientRect().height), btn: b.textContent, hair: bf.borderBottomWidth + ' ' + bf.borderBottomColor };
  })()`);
  check("b", vp, "the slim bar: 52 high, the title at 19, the button 32 high", [geo.h, geo.title, geo.font, geo.bh, geo.btn, geo.hair], [52, "Comparable titles", "19px", 32, "+ Add a comp", "1px rgb(231, 224, 213)"]);
  const h1 = await head();
  check("b", vp, "the sand header moved with the page", h1.y < h0.y - 600, true);
  await shot(page, "slim", vp);
  await press(page, '[data-cp="slim-bar"] [data-cp="slim-add"]', 700);
  check("b", vp, "the slim bar's button opens Add a comp", await page.locator(ADD).count(), 1);
  await page.keyboard.press("Escape"); await still(page, 500);
  await top(page);
  const tabs = await ev<string[]>(page, `window.__qa('[role="tab"]').map((t) => t.dataset.k)`);
  check("b", vp, "the four tabs, unchanged", tabs, ["all", "rec", "sent", "shelf"]);
  for (const r of await ringN(page)) {
    const want = Math.round((r.n / r.of) * 100);
    check("b", vp, `${r.key}: the ring reads round(n/of) %`, [r.txt, r.label], [`${want}%`, `Shares ${r.n} of ${r.of}, a ${want}% match`]);
  }
  /* the panel keeps "x of y" (its figure is text, `detail-shares`; it has no ring) */
  await page.evaluate((k) => { const c = (window as any).__card(k) as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.click(); }, K.tide);
  await page.waitForSelector(`${PANEL}.is-in`, { timeout: 8000 }).catch(() => undefined); await still(page, 400);
  const pr = await ev<string>(page, `document.querySelector('${PANEL} [data-cp="detail-shares"]')?.innerText.replace(/\\s+/g, ' ').trim() ?? ''`);
  check("b", vp, "the panel's ring still says x of y", /^\d+ of \d+$/.test(pr), true);
  await page.keyboard.press("Escape"); await still(page, 500);
}

async function checkC(page: Page, vp: Vp) {
  /* a title only, skipping */
  const t = `Title Only ${vp.width}`;
  await addSteps(page, vp, "book", t, false);
  await press(page, `${ADD} [data-cp="add-skip"]`);
  await press(page, `${ADD} [data-cp="add-skip"]`);
  await press(page, `${ADD} [data-cp="add-save"]`, 1200);
  check("c", vp, "On your list.", await page.locator(`${ADD} [data-cp="add-done-head"]`).innerText().catch(() => ""), "On your list.");
  await look(page, vp, "Add a comp · On your list.", J(ADD)); await shot(page, "add-done", vp);
  let d = await storedWhen(page, (x) => x.comps.some((c) => c.title === t));
  const made = d.comps.find((c) => c.title === t);
  check("c", vp, "stored: the title, the source and its id only (a book's type is the default, not stored)", made ? Object.keys(made).sort() : null, ["id", "source", "title"]);
  await press(page, `${ADD} [data-cp="add-done-btn"]`, 700);
  await page.evaluate(LIB);
  const st = await ev<string | null>(page, `(() => { const c = window.__qa('[data-cp="card"]').find((e) => e.querySelector('[data-cp="card-title"]').textContent === ${JSON.stringify(t)}); return c ? c.querySelector('[data-cp="verdict"]').innerText.trim() : null; })()`);
  check("c", vp, "its card says Needs a few details", st, "Needs a few details");
  await undo(page);
  d = await storedWhen(page, (x) => !x.comps.some((c) => c.title === t));
  check("c", vp, "Undo removed it", d.comps.some((c) => c.title === t), false);
  /* a duplicate stops at step 2 */
  await addSteps(page, vp, "book", "salt road", false);
  check("c", vp, "a duplicate: still on step 2, with Show me", [await page.locator(ADD).getAttribute("data-step"), await page.locator(`${ADD} [data-cp="add-dupe-show"]`).count()], ["2", 1]);
  await press(page, `${ADD} [data-cp="add-dupe-show"]`, 800);
  check("c", vp, "Show me opens the comp on the list", await page.locator(`${PANEL}.is-in`).count(), 1);
  await page.keyboard.press("Escape"); await still(page, 500);
  if (await page.locator(ADD).count()) { await page.keyboard.press("Escape"); await still(page, 300); if (await page.locator(`${ADD} [data-cp="add-leave-go"]`).count()) await press(page, `${ADD} [data-cp="add-leave-go"]`); }
  /* the cover, uploaded on save */
  const ct = `Covered ${vp.width}`;
  await addSteps(page, vp, "book", ct, false);
  await press(page, `${ADD} [data-cp="add-skip"]`);
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAYAAAC56t6BAAAAFklEQVR4nGP8z8DwnwEJMDGgAcICAHkGAgQ+o9kxAAAAAElFTkSuQmCC", "base64");
  await page.setInputFiles(`${ADD} [data-cp="add-cover-file"]`, { name: "cover.png", mimeType: "image/png", buffer: PNG });
  await page.waitForSelector(`${ADD} [data-cp="add-cover-on"]`, { timeout: 8000 }).catch(() => undefined);
  check("c", vp, "the cover shows before saving", await page.locator(`${ADD} [data-cp="add-cover-on"]`).count(), 1);
  const before = dump().comps.length;
  await press(page, `${ADD} [data-cp="add-next"]`);
  await press(page, `${ADD} [data-cp="add-save"]`, 2500);
  d = await storedWhen(page, (x) => x.comps.some((c) => c.title === ct), 20_000);
  const cv = d.comps.find((c) => c.title === ct);
  check("c", vp, "the cover uploaded on save (coverUrl stored)", !!cv?.coverUrl, true);
  check("c", vp, "nothing was written before Save", before, d.comps.length - 1);
  await press(page, `${ADD} [data-cp="add-done-btn"]`, 600);
  await undo(page);
  await storedWhen(page, (x) => !x.comps.some((c) => c.title === ct));
  /* editing still opens the drawer and saves */
  await page.evaluate((k) => { const c = (window as any).__card(k) as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.click(); }, K.kest);
  await page.waitForSelector(`${PANEL}.is-in`, { timeout: 8000 }).catch(() => undefined); await still(page, 400);
  await press(page, `${PANEL} [data-cp="detail-edit"]`, 700);
  check("c", vp, "Edit opens the drawer", await page.locator('[data-cv="drawer-title"]').innerText().catch(() => ""), "Edit Kestrel Hour");
  await page.fill("#cpv-f-pub", "Orion Books");
  await press(page, '[data-cf="save"]', 900);
  d = await storedWhen(page, (x) => x.comps.find((c) => c.id === K.kest)?.publisher === "Orion Books");
  check("c", vp, "the edit saved", d.comps.find((c) => c.id === K.kest)?.publisher, "Orion Books");
  await undo(page);
  await storedWhen(page, (x) => x.comps.find((c) => c.id === K.kest)?.publisher === "Orion");
  if (await page.locator(`${PANEL}.is-in`).count()) { await page.keyboard.press("Escape"); await still(page, 400); }
}

async function chooseOpen(page: Page) { await top(page); await click(page, '[data-cp="notice-go"]', 800); }
/* ⚠️ THE TOAST LIVES 6 s (ToastProvider, no pause on hover), and each stored read is a node process: so Undo is pressed
 *    from the done screen at once, in a pass of its own, and the stored checks run in passes that do not undo (each
 *    followed by a re-seed). The first run of this spec pressed Undo after the screenshots and found no toast. */
const doneHead = async (page: Page) => { await page.waitForSelector(`${CHOOSE} [data-cp="choose-done-head"]`, { timeout: 10_000 }).catch(() => undefined); return page.locator(`${CHOOSE} [data-cp="choose-done-head"]`).innerText().catch(() => ""); };
async function checkD(page: Page, vp: Vp) {
  const tideSent = async () => ev<string>(page, `window.__card('${K.tide}').querySelector('[data-cp="card-foot"]')?.innerText.replace(/\\s+/g, ' ').trim() ?? ''`);
  const was = await tideSent();
  /* pass 1: two ready comps, saved, then Undo from the toast at once */
  await chooseOpen(page);
  check("d", vp, "the heading names the letter", await page.locator(`${CHOOSE} .flh-t`).innerText().then((s) => s.replace(/\s+/g, " ").trim()).catch(() => ""), "Your query letter ‘Query letter v1’ has no comps recorded.");
  await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
  check("d", vp, "Continue with nothing picked says so", await page.locator(`${CHOOSE} [data-cp="choose-err"]`).innerText().catch(() => ""), "Pick at least one, or say it didn’t mention any.");
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.kest}"]`);
  check("d", vp, "the tip shows live as comps are picked (Kestrel Hour, 2019)", await page.locator(`${CHOOSE} [data-cp="choose-tip"]`).innerText().then((s) => s.replace(/\s+/g, " ").trim()).catch(() => ""), "Kestrel Hour is more than five years old. Agents tend to prefer recent comps.");
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.kest}"]`);
  check("d", vp, "the tip goes when it no longer applies", await page.locator(`${CHOOSE} [data-cp="choose-tip"]`).count(), 0);
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.tide}"]`);
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.salt}"]`);
  await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
  check("d", vp, "nothing missing: Details is skipped (ticked)", [await page.locator(CHOOSE).getAttribute("data-step"), await page.locator(`${CHOOSE} [data-cp="choose-step"][data-k="details"]`).getAttribute("data-state")], ["save", "done"]);
  const sum = await page.locator(`${CHOOSE} [data-cp="choose-summary"]`).innerText().then((s) => s.replace(/\s+/g, " ")).catch(() => "");
  check("d", vp, "the summary: 3 queries, the letter, the two comps", /The 3 queries including the letter ‘Query letter v1’ will reference these/.test(sum) && /The Tidewater Line/.test(sum) && /Salt Road/.test(sum), true);
  await press(page, `${CHOOSE} [data-cp="choose-save"]`, 300);
  check("d", vp, "the done screen: All added.", await doneHead(page), "All added.");
  const t = await toasts(page);
  check("d", vp, "the toast says the done sentence", t.some((x) => x.includes("Queries including the letter ‘Query letter v1’ now reference The Tidewater Line and Salt Road as comparable titles.")), true);
  await undo(page);
  check("d", vp, "Undo closes the done screen", await page.locator(CHOOSE).count(), 0);
  let d = await storedWhen(page, (x) => x.letters[L1]?.compIds == null);
  check("d", vp, "Undo: the field is absent again", d.letters[L1]?.compIds ?? null, null);
  /* pass 2: the same two, saved and kept: what is stored, the done screen, Next, the notice, the card */
  await chooseOpen(page);
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.tide}"]`);
  await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.salt}"]`);
  await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
  await press(page, `${CHOOSE} [data-cp="choose-save"]`, 300);
  await doneHead(page);
  d = await storedWhen(page, (x) => Array.isArray(x.letters[L1]?.compIds));
  check("d", vp, "compIds: exactly the two picked, in pick order", d.letters[L1]?.compIds, [K.tide, K.salt]);
  await look(page, vp, "Choose its comps · All added.", J(CHOOSE)); await shot(page, "choose-done", vp);
  /* f: another letter waits */
  check("f", vp, "Next: the other letter", await page.locator(`${CHOOSE} [data-cp="choose-next"]`).innerText().catch(() => ""), "Next: Opening pages letter");
  await press(page, `${CHOOSE} [data-cp="choose-done-btn"]`, 900);
  await page.evaluate(LIB);
  check("d", vp, "the notice moved on to the next letter", await ev<string | null>(page, `window.__q('[data-cp="notice"]')?.dataset.letter ?? null`), LO);
  const now = await tideSent();
  check("d", vp, "Tidewater's card counts the three queries more", [was, now], [was, now], /of 14 asked/.test(now) && /of 11 asked/.test(was));
  /* pass 3: "It didn't mention any" → [] (after a re-seed, so the notice is on v1 again) */
  seed();
  await openCp(page, vp);
  await chooseOpen(page);
  await press(page, `${CHOOSE} [data-cp="choose-none"]`);
  await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
  await press(page, `${CHOOSE} [data-cp="choose-save"]`, 300);
  const head = await doneHead(page);
  check("d", vp, "the done screen for none: Recorded.", [head, await page.locator(`${CHOOSE} [data-cp="choose-done-line"]`).innerText().catch(() => "")], ["Recorded.", "Queries including the letter ‘Query letter v1’ are recorded as referencing no comparable titles."]);
  d = await storedWhen(page, (x) => Array.isArray(x.letters[L1]?.compIds));
  check("d", vp, "It didn't mention any: compIds []", d.letters[L1]?.compIds, []);
  if (await page.locator(CHOOSE).count()) await press(page, `${CHOOSE} [data-cp="choose-done-btn"]`, 600);
}

async function checkE(page: Page, vp: Vp) {
  const film = `Night Ferry ${vp.width}`;
  /* the pick, the film added, step 2; Save */
  const run = async (probe: boolean) => {
    seed("--nopub");
    await openCp(page, vp);
    await chooseOpen(page);
    if (probe) {
      check("e", vp, "Harbour Song says what it needs", [await page.locator(`${CHOOSE} [data-cp="choose-row"][data-id="${K.nopb}"]`).getAttribute("data-needs"), /needs its publisher/.test(await page.locator(`${CHOOSE} [data-cp="choose-row"][data-id="${K.nopb}"]`).innerText().catch(() => ""))], ["pub", true]);
    }
    await press(page, `${CHOOSE} [data-cp="choose-row"][data-id="${K.nopb}"]`);
    await press(page, `${CHOOSE} [data-cp="choose-add-open"]`);
    await page.fill(`${CHOOSE} [data-cp="choose-add-title"]`, film);
    await press(page, `${CHOOSE} [data-cp="choose-add-kind"][data-v="film"]`);
    await press(page, `${CHOOSE} [data-cp="choose-add-ok"]`);
    await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
    if (probe) {
      check("e", vp, "step 2: Anything missing?", await page.locator(CHOOSE).getAttribute("data-step"), "details");
      await look(page, vp, "Choose its comps · Anything missing?", J(CHOOSE)); await shot(page, "choose-2", vp);
      const fills = await ev<string[]>(page, `[...document.querySelectorAll('${CHOOSE} [data-cp="choose-fill"]')].map((e) => e.dataset.id + ":" + e.dataset.k)`);
      check("e", vp, "only the missing fields: Harbour Song's publisher, and the film's year", fills.map((x) => x.replace(/^(?!cmp_cp78nopb).*:/, "new:")).sort(), ["cmp_cp78nopb:pub", "new:yr"]);
      await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
      check("e", vp, "every field is required", await page.locator(CHOOSE).getAttribute("data-step"), "details");
    }
    await page.fill(`${CHOOSE} [data-cp="choose-fill"][data-id="${K.nopb}"][data-k="pub"]`, "Picador");
    if (probe) {
      await page.locator(`${CHOOSE} [data-cp="choose-fill"][data-k="yr"]`).fill("21");
      await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
      check("e", vp, "the year must pass yearError (\"21\" is refused)", [await page.locator(CHOOSE).getAttribute("data-step"), await page.locator(`${CHOOSE} [data-cp="choose-err"]`).innerText().catch(() => "")], ["details", "Use four digits, like 2021."]);
    }
    await page.locator(`${CHOOSE} [data-cp="choose-fill"][data-k="yr"]`).fill("2024");
    await press(page, `${CHOOSE} [data-cp="choose-next-step"]`);
    await press(page, `${CHOOSE} [data-cp="choose-save"]`, 300);
    return doneHead(page);
  };
  /* pass 1: stored */
  check("e", vp, "the done screen: All added.", await run(true), "All added.");
  const d = await storedWhen(page, (x) => Array.isArray(x.letters[L1]?.compIds) && x.comps.some((c) => c.title === film));
  const nf = d.comps.find((c) => c.title === film);
  check("e", vp, "the publisher was filled", d.comps.find((c) => c.id === K.nopb)?.publisher, "Picador");
  check("e", vp, "the film was added with its year", nf ? [nf.media, nf.year, nf.source] : null, ["film", 2024, "user"]);
  check("e", vp, "the letter names both, in pick order", d.letters[L1]?.compIds, [K.nopb, nf?.id]);
  /* pass 2: the same, then Undo from the toast at once: the letter's record goes, the comps stay */
  await run(false);
  await undo(page);
  const d2 = await storedWhen(page, (x) => x.letters[L1]?.compIds == null);
  check("e", vp, "Undo: the letter's record goes; the added comp and the publisher stay", [d2.letters[L1]?.compIds ?? null, d2.comps.some((c) => c.title === film), d2.comps.find((c) => c.id === K.nopb)?.publisher], [null, true, "Picador"]);
}

async function checkG(page: Page, vp: Vp) {
  /* "Add to a letter" from the panel */
  await page.evaluate((k) => { const c = (window as any).__card(k) as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.click(); }, K.kest);
  await page.waitForSelector(`${PANEL}.is-in`, { timeout: 8000 }).catch(() => undefined); await still(page, 400);
  await press(page, `${PANEL} [data-cp="detail-add"]`, 700);
  check("g", vp, "Add to a letter: the old dialog, for the comp", await page.locator('[data-cv="picker"]').getAttribute("data-mode").catch(() => null), "comp");
  await page.keyboard.press("Escape"); await still(page, 500);
  if (await page.locator(`${PANEL}.is-in`).count()) { await page.keyboard.press("Escape"); await still(page, 400); }
  check("g", vp, "the notice does not open the old dialog", await page.locator('[data-cv="picker"]').count(), 0);
}

async function checkH(page: Page, vp: Vp) {
  /* Add a comp by keys alone: N opens it, the first choice has focus */
  await top(page);
  await page.locator(pageSel('[data-cp="how"]')).focus();
  await page.keyboard.press("Enter"); await still(page, 600);
  check("h", vp, "How it works: focus on its close", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "how-close");
  await page.keyboard.press("Escape"); await still(page, 500);
  check("h", vp, "How it works: focus back on How it works", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "how");
  await page.locator(pageSel('[data-cp="add"]')).focus();
  await page.keyboard.press("Enter"); await still(page, 700);
  check("h", vp, "Add a comp: focus on the first type", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "add-kind");
  await page.keyboard.press("Enter"); await still(page, 500);
  check("h", vp, "Enter on Book: the title field has focus", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "add-title");
  await page.keyboard.type("Keyboard Comp");
  await page.keyboard.press("Enter"); await still(page, 500);
  check("h", vp, "Enter on the title: step 3", await page.locator(ADD).getAttribute("data-step"), "3");
  await page.keyboard.press("Escape"); await still(page, 300);
  check("h", vp, "Escape asks first, focus on Keep going", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "add-leave-keep");
  await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); await still(page, 700);
  check("h", vp, "Leave: the journey closed, focus back on + Add a comp", [await page.locator(ADD).count(), await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`)], [0, "add"]);
  /* N */
  await page.locator(pageSel('[data-cp="title"]')).click(); await page.keyboard.press("n"); await still(page, 700);
  check("h", vp, "N opens Add a comp", await page.locator(ADD).count(), 1);
  await page.keyboard.press("Escape"); await still(page, 500);
  /* Choose its comps by keys */
  await page.locator(pageSel('[data-cp="notice-go"]')).focus();
  await page.keyboard.press("Enter"); await still(page, 800);
  check("h", vp, "Choose its comps: focus on the first row", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "choose-row");
  await page.keyboard.press("Space"); await still(page, 300);
  check("h", vp, "Space picks the row", await ev<string | null>(page, `document.activeElement?.getAttribute('aria-pressed') ?? document.activeElement?.getAttribute('aria-checked') ?? null`), "true");
  await page.keyboard.press("Escape"); await still(page, 300);
  if (await page.locator(`${CHOOSE} [data-cp="choose-leave-go"]`).count()) { await press(page, `${CHOOSE} [data-cp="choose-leave-go"]`, 700); }
  check("h", vp, "closed: focus back on Choose its comps", await ev<string | null>(page, `document.activeElement?.dataset.cp ?? null`), "notice-go");
}

const RUNS: { vp: Vp; checks: ("a" | "b" | "c" | "d" | "e" | "g" | "h")[] }[] = [
  { vp: { width: 1288, height: 900 }, checks: ["a", "b", "c", "d", "e", "g", "h"] },
  { vp: { width: 1680, height: 900 }, checks: ["a", "b", "c", "d", "e", "g", "h"] },
  { vp: { width: 1100, height: 900 }, checks: ["a"] },
];
const FN = { a: checkA, b: checkB, c: checkC, d: checkD, e: checkE, g: checkG, h: checkH };
for (const { vp, checks } of RUNS) {
  test(`CP78 checks at ${vp.width}`, async ({ page }) => {
    for (const c of checks) {
      seed();
      await openCp(page, vp);
      await forget(page);
      const t0 = Date.now(), before = fails.length;
      try { await FN[c](page, vp); } catch (e) { check(c, vp, "ran to the end", String(e).slice(0, 300), "no error"); }
      console.log(`[CP78] ${c} at ${vp.width}: ${Math.round((Date.now() - t0) / 1000)} s, ${fails.length - before} red`);
      save();
    }
  });
}
test("CP78 · nothing failed", () => {
  seed("--restore");
  save();
  expect(fails).toEqual([]);
});
