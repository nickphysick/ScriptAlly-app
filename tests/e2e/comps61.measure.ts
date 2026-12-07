/**
 * Comparable titles v61 — locks P1 to P11 on the rendered page (design-refs/comps-v61/), over v46's `seedComps46.mjs`
 * on the emulator's harness account, at 1680, 1440, 1288 and 1100 wide (900 high), the sidebar as dev defaults.
 * P12 is v57's spec re-pointed (tests/e2e/comps57.measure.ts; its retired locks in RETIRED-comps-v61.md).
 *
 *   P1  no page header and no podium; the first thing under the tabs is the opening card (open), the slim row (closed),
 *       and on day one the opening card with no close, then the steps and nothing else
 *   P2  the opening card's, notice's, library's and Scout's edges are clamp(24px, 12.4vw, 160px) from the sheet: 160
 *       at 1680, 1440 and 1288, 136 at 1100
 *   P3  Query letters and Versions are pixel-identical to the Step 0 shots (reports/comps-v61/step0/), right of the rail
 *   P4  the typewriter face only on the opening heading and "The Scout" (page, Scout example, panel; the shell's footer
 *       aside); the serif on a group heading, a card title, a ring number and the panel's title; sizes 22 / 18 / 16
 *   P5  exactly one filled navy button in the first 600px of the page: card open, card closed, and day one
 *   P6  the slim row's line for 14 comps, 1 comp and none sent; the link reopens the card; closed and reopened both
 *       survive a reload
 *   P7  every card is fully opaque white; a needs-details card has the dashed ring with a dash ("Not checked yet"), no
 *       "0 of 10" and no shares line, and a checked card keeps both
 *   P8  the dashed tile ends the last group, opens the add drawer, and is absent when a search matches nothing
 *   P9  the Scout is one row; the example opens and closes from its link; nothing in it is a Tab stop, a node in the
 *       accessibility tree or clickable; "Tell me when it's ready" works (its words, the snackbar, and back)
 *   P10 no sideways overflow and no clipped text with the example open, the card closed, and the panel open
 *   P11 every clickable thing at least 24 × 24: card open with the example open, card closed, and in the panel
 *
 * ⚠️ RED FIRST, IN THE SAME RUN: with `CP61_PROVE=1` every lock runs a second time with its named mutation
 *    (comps61Mutate.mjs) and that run must go red. A lock nothing can redden is unproved, and the run fails saying so.
 *    `CP61_ONLY=P1,P2` runs those locks alone (the proofs run in batches to stay inside the slot's time).
 * ⚠️ A LOCK THAT CANNOT FIND ITS SUBJECT HAS FAILED, never skipped: every query that comes back empty is a reading.
 * ⚠️ P6, P8 AND P9 WRITE, AND RESTORE: every lock re-seeds the fixture; P9 presses its button twice; the run ends with
 *    `--restore`. The fixture's facts are stated here from the seeder, never read back from the page they test.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps61.measure.ts`.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { KEY, LIB, ROUTE, openCp, seed, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";
import { SHOT_PAGES, sheetDiff, shootPage } from "./comps61Shots";
import { MUTATIONS } from "./comps61Mutate.mjs";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);

const PROVE = process.env.CP61_PROVE === "1";
const ONLY = (process.env.CP61_ONLY ?? "").split(",").filter(Boolean);
/** `CP61_WIDTHS=1100` runs one width (a slow seed can time a long prove batch out at its last width) */
const WIDTHS = (process.env.CP61_WIDTHS ?? "").split(",").filter(Boolean);
const PARTIAL = ONLY.length > 0 || WIDTHS.length > 0;
const OUT = () => `${DIR}/readings${PROVE ? "-prove" : ""}${ONLY.length ? `-${ONLY.join("-")}` : ""}${WIDTHS.length ? `-w${WIDTHS.join("-")}` : ""}.json`;
const DIR = "reports/comps-v61";
const STEP0 = `${DIR}/step0`;
mkdirSync(`${DIR}/shots`, { recursive: true });

const SIZES: Vp[] = [{ width: 1680, height: 900 }, { width: 1440, height: 900 }, { width: 1288, height: 900 }, { width: 1100, height: 900 }];
/* ── the fixture (seedComps46.mjs) ── */
const K = { last: "cmp_cp46last", tide: "cmp_cp46tide", salt: "cmp_cp46salt", brit: "cmp_cp46brit", kest: "cmp_cp46kest", blnk: "cmp_cp46blnk" };
/** v46 L4's groups: Bright Water and Blank need details; Kestrel Hour is the last card of the last group */
const NEEDS = [K.brit, K.blnk], CHECKED = [K.tide, K.last, K.salt, K.kest];
const LAST_GROUP = "miss";
const MS_TITLE = "Murphy’s Day Out";
/** the slim row's line, per manuscript: `--many` puts 14 comps on cp46-ms (Tidewater and Salt Road out: 2) */
const LINE14 = `14 comparable titles for ${MS_TITLE}, 2 of them out with queries`;
const LINE1 = "1 comparable title for The Single Comp";
const LINE_UNSENT = "3 comparable titles for The Unsent Three";
const HEADING = "Comparable titles help position your book in the market";
const PANEL = '[data-hdr="comp-detail"]';
const SERIF = /^"?Source Serif 4/, TYPE = /^"?Special Elite/;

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
const mutation = (lock: string) => {
  const m = (MUTATIONS as Record<string, { css?: string; js?: string }>)[lock];
  if (!m) throw new Error(`no mutation named for ${lock}`);
  return m;
};
async function mutate(page: Page, lock: string) {
  const m = mutation(lock);
  if (m.css) await page.addStyleTag({ content: m.css });
  if (m.js) await page.evaluate(m.js);
  await page.waitForTimeout(200);
}

/** the opening card starts open on every load, unless a lock asks to keep what it stored (`cp61-keep` in sessionStorage) */
async function cardsOpenOnLoad(page: Page) {
  await page.addInitScript(() => {
    try {
      if (sessionStorage.getItem("cp61-keep") === "1") return;
      for (const k of Object.keys(localStorage)) if (/^sa\.explainer\./.test(k)) localStorage.removeItem(k);
    } catch { /* */ }
  });
}
/** wait for the page to settle on `state` (after a reload or a manuscript switch), with the probes loaded */
async function settle(page: Page, state = "listed") {
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(LIB);
  await page.waitForFunction((s) => { try { return (window as any).__cp().getAttribute("data-state") === s; } catch { return false; } }, state, { timeout: 30_000 }).catch(() => undefined);
  await page.waitForFunction(() => {
    const w = window as any; let t = ""; try { t = w.__cp().innerText; } catch { return false; }
    const now = Date.now(); if (t !== w.__s61) { w.__s61 = t; w.__a61 = now; return false; } return now - w.__a61 > 1500;
  }, null, { timeout: 30_000, polling: 250 }).catch(() => undefined);
}
async function reloadKeeping(page: Page) {
  await page.evaluate(() => sessionStorage.setItem("cp61-keep", "1"));
  await page.reload();
  await settle(page);
}
/** open the page on another of the fixture's manuscripts (an init script added after openCp's, so it wins) */
async function openMs(page: Page, vp: Vp, id: string, state = "listed", keep = false) {
  await page.addInitScript(([k]) => { try { const v = sessionStorage.getItem("cp61-ms"); if (v) localStorage.setItem(k, v); } catch { /* */ } }, [KEY]);
  await page.evaluate(([v, kp]) => { sessionStorage.setItem("cp61-ms", v); if (kp) sessionStorage.setItem("cp61-keep", "1"); }, [id, keep ? "1" : ""] as const);
  await openRoute(page, ROUTE, vp);
  await settle(page, state);
}
async function forget(page: Page) {
  await page.evaluate(() => { sessionStorage.removeItem("cp61-keep"); sessionStorage.removeItem("cp61-ms"); }).catch(() => undefined);
}
async function openPanel(page: Page, key: string) {
  await page.evaluate((k) => { const c = (window as any).__card(k) as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.focus(); c.click(); }, key);
  await page.waitForSelector(`${PANEL}.is-in`, { timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(400);
}
async function closePanel(page: Page) {
  if (await page.locator(`${PANEL}.is-in`).count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(500); }
}
const pageSel = (s: string) => `[data-cp="page"]:visible ${s}`;
async function click(page: Page, s: string) { await page.locator(pageSel(s)).first().click({ timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(350); }
async function openExample(page: Page) {
  if (!(await ev<boolean>(page, `!!window.__q('[data-cp="scout-x"]')`))) await click(page, '[data-cp="scout-ex"]');
}

/** the page's top, in reading order: its visible element children, and where they sit under the sheet's top */
const TOP = `(() => {
  const r = window.__cp(); const sc = r.closest('.wpg-scroll'); if (sc) sc.scrollTop = 0;
  const s = (sc ?? r).getBoundingClientRect();
  return [...r.children].filter((e) => e.getBoundingClientRect().height > 0).slice(0, 3)
    .map((e) => ({ probe: e.dataset.cp || e.dataset.mex || e.dataset.mph || e.className, t: Math.round(e.getBoundingClientRect().top - s.top) }));
})()`;
/** filled navy buttons whose box starts in the first 600px of the page (the sheet's top, scrolled to the top) */
const NAVY_TOP = `(() => {
  const r = window.__cp(); const sc = r.closest('.wpg-scroll'); if (sc) sc.scrollTop = 0;
  const top = (sc ?? r).getBoundingClientRect().top;
  const pr = document.createElement('i'); pr.style.background = 'var(--sp-anthracite)'; r.append(pr); const navy = getComputedStyle(pr).backgroundColor; pr.remove();
  return { navy, filled: [...r.querySelectorAll('button, a[href], [role="button"]')].filter((e) => {
    const b = e.getBoundingClientRect(); return b.width > 0 && b.top - top < 600 && getComputedStyle(e).backgroundColor === navy;
  }).map((e) => (e.dataset.cp || e.className) + ': ' + e.textContent.trim()) };
})()`;
/** text in the typewriter face: every visible element with its own text, in `roots`, the shell's footer (`.af`) aside */
const TYPEWRITER = (roots: string) => `(() => [${roots}].filter(Boolean).flatMap((root) => [...root.querySelectorAll('*')]).filter((e) =>
  e.getBoundingClientRect().width > 0 && !e.closest('.af') && /Special Elite/.test(getComputedStyle(e).fontFamily) &&
  [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => e.textContent.trim()))()`;
const OVERFLOW = (scope: string) => `(() => {
  const roots = ${scope}; const over = [], clip = [];
  for (const root of roots) {
    if (!root) { over.push('NO ROOT'); continue; }
    const rr = root.getBoundingClientRect();
    for (const e of root.querySelectorAll('*')) {
      if (e.closest('svg')) continue;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (r.right > rr.right + 0.5 || r.left < rr.left - 0.5) over.push((e.dataset.cp || e.className?.baseVal || e.className || e.tagName) + '');
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const cs = getComputedStyle(e); const id = e.dataset.cp || e.className || e.tagName;
      if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) clip.push('x:' + id);
      if (cs.overflowY !== 'visible' && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll' && e.scrollHeight > e.clientHeight + 2) clip.push('y:' + id);
      if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) clip.push('ellipsis:' + id);
    }
  }
  return { over: [...new Set(over)], clip: [...new Set(clip)] };
})()`;
const PAGE_ROOTS = `[window.__cp(), ...window.__qa('[data-cp="card"], [data-cp="add-tile"], [data-cp="scout"], [data-cp="scout-example"], [data-cp="notice"], [data-mex="card"], [data-cp="slim"]')]`;
const SMALL = (scope: string) => `(() => {
  const root = ${scope}; if (!root) return ['NO ROOT'];
  const sel = 'button, a[href], input:not([type="hidden"]), select, [role="tab"], [role="checkbox"], [tabindex="0"]';
  /* the app footer (\`.af\`) is the shell's, outside this build (its 22-high mail link is reported in v57) */
  return [...root.querySelectorAll(sel)].filter((e) => !e.closest('.af')).map((e) => { const r = e.getBoundingClientRect(); return { e, w: r.width, h: r.height }; })
    .filter((x) => x.w > 0 && (x.w < 24 || x.h < 24)).map((x) => (x.e.dataset.cp || x.e.dataset.mex || x.e.className || x.e.tagName) + ' ' + Math.round(x.w) + '×' + Math.round(x.h));
})()`;

async function dayOne(page: Page, vp: Vp) {
  seed("--empty");
  await openMs(page, vp, "cp46-ms-empty", "empty");
}

type Lock = { name: string; run: (page: Page, vp: Vp, mut: () => Promise<void>) => Promise<void> };
const LOCKS: Lock[] = [
  /* P1 · no header, no podium; the opening card first (open), the slim row first (closed), and day one */
  { name: "P1", run: async (page, vp, mut) => {
    await mut();
    const gone = await ev<Record<string, number>>(page, `({ header: window.__qa('[data-mph="header"]').length, podium: window.__qa('[data-cp^="podium"]').length + (/The podium|Nothing to rank yet/.test(window.__cp().innerText) ? 1 : 0) })`);
    check("P1", vp, "no page header and no podium", gone, { header: 0, podium: 0 });
    const open = await ev<{ probe: string; t: number }[]>(page, TOP);
    check("P1", vp, "card open: the first thing under the tabs is the opening card", open[0]?.probe ?? null, "card");
    await click(page, '[data-mex="close"]');
    const shut = await ev<{ probe: string; t: number }[]>(page, TOP);
    check("P1", vp, "card closed: the first thing under the tabs is the slim row", shut[0]?.probe ?? null, "slim");
    await dayOne(page, vp);
    await mut();
    const d = await ev<Record<string, unknown>>(page, `(() => { const n = (s) => window.__qa(s).length; return {
      first: ${TOP}[0]?.probe ?? null, header: n('[data-mph="header"]'), close: n('[data-mex="close"]'), steps: n('[data-cp="how-step"]'),
      heading: window.__q('[data-mex="heading"]')?.textContent ?? null, add: window.__q('[data-mex="actions"] [data-cp="add"]')?.textContent ?? null,
      gone: n('[data-cp="notice"]') + n('[data-cp="toolbar"]') + n('[data-cp="tiles"]') + n('[data-cp="scout"]') + n('[data-cp="slim"]') }; })()`);
    check("P1", vp, "day one: the opening card first, no header, no close, the three steps, none of the everyday parts", d,
      { first: "card", header: 0, close: 0, steps: 3, heading: HEADING, add: "+ Add your first comp", gone: 0 });
    await forget(page);
  } },

  /* P2 · 160 from the sheet's edges (136 at 1100) */
  { name: "P2", run: async (page, vp, mut) => {
    await mut();
    const want = Math.round(Math.min(160, 0.124 * vp.width));
    const e = await ev<Record<string, [number, number] | null>>(page, `(() => {
      const r = window.__cp(); const s = (r.closest('.wpg-scroll') ?? r).getBoundingClientRect();
      const q = (sel) => { const e = r.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left - s.left), Math.round(s.right - b.right)]; };
      return { card: q('[data-mex="card"]'), notice: q('[data-cp="notice"]'), library: q('[data-cp="library"]'), scout: q('[data-cp="scout"]') };
    })()`);
    for (const k of ["card", "notice", "library", "scout"]) check("P2", vp, `the ${k}'s left and right are ${want} from the sheet`, e[k], [want, want]);
  } },

  /* P3 · Query letters and Versions, pixel for pixel, as they were before the build */
  { name: "P3", run: async (page, vp, mut) => {
    for (const p of SHOT_PAGES) {
      const s = await shootPage(page, p, vp, mut);
      check("P3", vp, `${p.name} rendered`, !!s, true);
      if (!s) continue;
      for (const at of ["top", "foot"] as const) {
        const d = sheetDiff(PNG, readFileSync(`${STEP0}/${p.name}-${vp.width}-${at}.png`), s[at]);
        check("P3", vp, `${p.name} (${at}) matches its Step 0 shot right of the rail`, d, { n: 0, box: null });
      }
    }
  } },

  /* P4 · the typewriter on two things only; the serif elsewhere; 22 / 18 / 16 */
  { name: "P4", run: async (page, vp, mut) => {
    await openExample(page);
    await mut();
    const onPage = await ev<string[]>(page, TYPEWRITER("window.__cp()"));
    check("P4", vp, "on the page (the Scout's example open), the typewriter face is on the opening heading and “The Scout” only", onPage, [HEADING, "The Scout"]);
    const f = await ev<Record<string, [string, number] | null>>(page, `(() => {
      const r = (e) => e ? [getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g, ''), parseFloat(getComputedStyle(e).fontSize)] : null;
      return { heading: r(window.__q('[data-mex="heading"]')), group: r(window.__q('[data-cp="group-head"]')), title: r(window.__q('[data-cp="card-title"]')),
        ring: r(window.__card('${K.tide}')?.querySelector('[data-cp="ring"] b')) };
    })()`);
    check("P4", vp, "the opening heading: the typewriter at 22", f.heading, ["Special Elite", 22]);
    check("P4", vp, "a group heading: the serif at 18", f.group, ["Source Serif 4", 18]);
    check("P4", vp, "a card title: the serif at 16", f.title, ["Source Serif 4", 16]);
    check("P4", vp, "a ring's number: the serif", f.ring?.[0] ?? null, "Source Serif 4");
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      await mut();
      check("P4", vp, `in the panel (${tab}), no typewriter face`, await ev<string[]>(page, TYPEWRITER(`document.querySelector('${PANEL}')`)), []);
      const t = await ev<string | null>(page, `(() => { const e = document.querySelector('${PANEL} [data-cp="detail-title"]'); return e ? getComputedStyle(e).fontFamily : null; })()`);
      check("P4", vp, `the panel's title (${tab}): the serif`, !!t && SERIF.test(t) && !TYPE.test(t), true);
      await closePanel(page);
    }
  } },

  /* P5 · one filled navy button in the top 600px: card open, card closed, day one */
  { name: "P5", run: async (page, vp, mut) => {
    await mut();
    const a = await ev<{ navy: string; filled: string[] }>(page, NAVY_TOP);
    check("P5", vp, "card open: one filled navy button, “+ Add a comp”", a.filled, ["add: + Add a comp"]);
    await click(page, '[data-mex="close"]');
    /* the pointer is left where "Hide this" was, which is now "+ Add a comp": its hover colour is not the resting navy */
    await page.mouse.move(vp.width - 5, vp.height - 5); await page.waitForTimeout(200);
    const b = await ev<{ navy: string; filled: string[] }>(page, NAVY_TOP);
    check("P5", vp, "card closed: one filled navy button, “+ Add a comp”", b.filled, ["add: + Add a comp"]);
    await dayOne(page, vp);
    await mut();
    const c = await ev<{ navy: string; filled: string[] }>(page, NAVY_TOP);
    check("P5", vp, "day one: one filled navy button, “+ Add your first comp”", c.filled, ["add: + Add your first comp"]);
    await forget(page);
  } },

  /* P6 · the slim row's line (14, 1, none sent); the link reopens; the state survives a reload */
  { name: "P6", run: async (page, vp, mut) => {
    seed("--many", "--one", "--unsent");
    await openCp(page, vp);
    await page.waitForFunction(() => (window as any).__qa('[data-cp="card"]').length === 14, null, { timeout: 20_000 }).catch(() => undefined);
    await mut();
    await click(page, '[data-mex="close"]');
    const line = () => ev<string | null>(page, `window.__q('[data-cp="slim-line"]')?.textContent ?? null`);
    const where = () => ev<{ card: number; slim: number }>(page, `({ card: window.__qa('[data-mex="card"]').length, slim: window.__qa('[data-cp="slim"]').length })`);
    check("P6", vp, "14 comps, 2 out: the line", await line(), LINE14);
    check("P6", vp, "closing moves focus to “What comparable titles are for”", await ev<string | null>(page, `document.activeElement?.dataset?.cp ?? null`), "reopen");
    await reloadKeeping(page);
    check("P6", vp, "closed survives a reload", await where(), { card: 0, slim: 1 });
    await click(page, '[data-cp="reopen"]');
    check("P6", vp, "the link reopens the card", await where(), { card: 1, slim: 0 });
    await reloadKeeping(page);
    check("P6", vp, "reopened survives a reload", await where(), { card: 1, slim: 0 });
    await click(page, '[data-mex="close"]');
    await openMs(page, vp, "cp61-ms-one", "listed", true);
    check("P6", vp, "1 comp: the line (no clause)", await line(), LINE1);
    await openMs(page, vp, "cp61-ms-unsent", "listed", true);
    check("P6", vp, "none sent: the line (no clause)", await line(), LINE_UNSENT);
    await forget(page);
  } },

  /* P7 · opaque cards; the dashed ring for a comp that needs details */
  { name: "P7", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<Record<string, { bg: string; ring: string | null; needs: string | null; dash: string | null; num: string | null; text: string; line: number }>>(page, `(() => {
      const out = {};
      for (const c of window.__qa('[data-cp="card"]')) { const rg = c.querySelector('[data-cp="ring"]');
        out[c.dataset.key] = { bg: getComputedStyle(c).backgroundColor, ring: rg?.getAttribute('aria-label') ?? null, needs: rg?.dataset.needs ?? null,
          dash: rg ? getComputedStyle(rg).outlineStyle : null, num: rg?.querySelector('b')?.textContent ?? null, text: c.innerText, line: c.querySelectorAll('[data-cp="shares-line"]').length }; }
      return out;
    })()`);
    check("P7", vp, "six cards read", Object.keys(r).length, 6);
    for (const [k, c] of Object.entries(r)) check("P7", vp, `${k}: fully opaque white`, c.bg, "rgb(255, 255, 255)");
    for (const k of NEEDS) {
      const c = r[k];
      check("P7", vp, `${k} (needs details): the dashed ring, a dash, “Not checked yet”; no “0 of 10”, no shares line`,
        c ? [c.ring, c.needs, c.dash, c.num, /\b\d+ of 10\b|Shares/.test(c.text), c.line] : null, ["Not checked yet", "1", "dashed", "–", false, 0]);
    }
    for (const k of CHECKED) check("P7", vp, `${k} (checked): its ring and its line`, r[k] ? [/^Shares \d+ of \d+$/.test(r[k].ring ?? ""), r[k].line] : null, [true, 1]);
  } },

  /* P8 · the dashed tile: last in the last group, opens the add drawer, absent when nothing matches */
  { name: "P8", run: async (page, vp, mut) => {
    await mut();
    const t = await ev<{ last: string | null; n: number; dash: string | null; w: number; cw: number; h: number } | null>(page, `(() => {
      const g = window.__q('[data-cp="tiles"][data-group="${LAST_GROUP}"]'); if (!g) return null;
      const tile = window.__q('[data-cp="add-tile"]'), card = g.querySelector('[data-cp="card"]');
      return { last: g.lastElementChild?.dataset.cp ?? null, n: window.__qa('[data-cp="add-tile"]').length, dash: tile ? getComputedStyle(tile).outlineStyle : null,
        w: tile ? Math.round(tile.getBoundingClientRect().width) : 0, cw: card ? Math.round(card.getBoundingClientRect().width) : -1, h: tile ? Math.round(tile.getBoundingClientRect().height) : 0 };
    })()`);
    check("P8", vp, "one dashed tile, after the last card of the last group, a card wide", t ? [t.n, t.last, t.dash, t.w === t.cw, t.h >= 120] : null, [1, "add-tile", "dashed", true, true]);
    await click(page, '[data-cp="add-tile"]');
    const drawer = await page.waitForSelector('[data-hdr="comp"].is-in', { timeout: 6000 }).then(() => true).catch(() => false);
    check("P8", vp, "it opens the add drawer", drawer, true);
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    await page.locator(pageSel('[data-cp="find"]')).fill("zzzz no such comp", { timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(500);
    check("P8", vp, "a search that matches nothing: no tile", await ev<[number, number]>(page, `[window.__qa('[data-cp="add-tile"]').length, window.__qa('[data-cp="no-match"]').length]`), [0, 1]);
    await page.locator(pageSel('[data-cp="find"]')).fill("", { timeout: 8000 }).catch(() => undefined);
  } },

  /* P9 · the Scout: one row; its example behind the link, and a picture; its one button works */
  { name: "P9", run: async (page, vp, mut) => {
    const row = await ev<{ kids: number; one: boolean; link: string | null } | null>(page, `(() => {
      const s = window.__q('[data-cp="scout"]'); if (!s) return null; const r = s.querySelector('[data-cp="scout-row"]');
      const b = [...r.children].map((e) => e.getBoundingClientRect()).filter((x) => x.height > 0);
      return { kids: s.children.length, one: Math.max(...b.map((x) => x.top)) < Math.min(...b.map((x) => x.bottom)), link: s.querySelector('[data-cp="scout-ex"]')?.textContent ?? null };
    })()`);
    check("P9", vp, "closed: one row, all on one line, “See an example”", row, { kids: 1, one: true, link: "See an example" });
    await click(page, '[data-cp="scout-ex"]');
    await mut();
    const op = await ev<{ x: number; link: string | null; exp: string | null; focusable: number; hit: boolean } | null>(page, `(() => {
      const s = window.__q('[data-cp="scout"]'); const x = s?.querySelector('[data-cp="scout-example"]'); if (!x) return null;
      x.scrollIntoView({ block: 'center', behavior: 'instant' });
      const sp = [...x.querySelectorAll('*')].find((e) => /^\\s*Add to my list\\s*$/.test(e.textContent) && e.children.length <= 1 && e.tagName !== 'svg');
      const b = sp?.getBoundingClientRect(); const at = b ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null;
      return { x: s.querySelectorAll('[data-cp="scout-x"]').length, link: s.querySelector('[data-cp="scout-ex"]')?.textContent ?? null, exp: s.querySelector('[data-cp="scout-ex"]')?.getAttribute('aria-expanded') ?? null,
        focusable: [...x.querySelectorAll('*')].filter((e) => e.tabIndex >= 0 || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)).length, hit: !!at?.closest('[data-cp="scout-example"]') };
    })()`);
    check("P9", vp, "the link opens the example and reads “Hide the example”", op ? [op.x, op.link, op.exp] : null, [1, "Hide the example", "true"]);
    check("P9", vp, "nothing in the example can take focus or a click", op ? [op.focusable, op.hit] : null, [0, false]);
    const tree = await page.locator(pageSel('[data-cp="scout"]')).ariaSnapshot({ timeout: 8000 }).catch(() => "");
    check("P9", vp, "the Scout's accessibility tree was read", tree.length > 0, true);
    check("P9", vp, "the tree holds the example as one picture, none of its parts", [/img "An example of what the Scout will find/.test(tree), /Add to my list|Query now|Verified|Example only/.test(tree)], [true, false]);
    /* Tab from the link: the next stop is the real button, then out of the Scout — never into the example */
    await page.locator(pageSel('[data-cp="scout-ex"]')).focus({ timeout: 8000 }).catch(() => undefined);
    const stops: string[] = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
      stops.push(await ev<string>(page, `(() => { const a = document.activeElement; return a?.closest('[data-cp="scout-example"]') ? 'PICTURE' : (a?.dataset?.cp ?? a?.tagName ?? 'none'); })()`));
    }
    log[`P9@${vp.width}`].push({ what: "the Tab stops after the link", got: stops });
    check("P9", vp, "Tab reaches “Tell me when it’s ready” and never the example", [stops[0], stops.includes("PICTURE")], ["scout-btn", false]);
    const btn = page.locator(pageSel('[data-cp="scout-btn"]'));
    const before = await btn.getAttribute("aria-pressed").catch(() => null);
    await btn.click({ timeout: 8000 }).catch(() => undefined);
    const said = await page.waitForFunction(() => [...document.querySelectorAll('.sa-toast, [data-pa="snack"]')].some((e) => /We’ll let you know when the Scout is ready\./.test(e.textContent ?? "")), null, { timeout: 4000 }).then(() => true).catch(() => false);
    check("P9", vp, "pressed: “We’ll let you know”, and the snackbar's words", [await btn.getAttribute("aria-pressed").catch(() => null), (await btn.textContent().catch(() => ""))?.trim(), said], ["true", "We’ll let you know", true]);
    await btn.click({ timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(800);
    check("P9", vp, "pressed again: back as it was", await btn.getAttribute("aria-pressed").catch(() => null), before);
    await click(page, '[data-cp="scout-ex"]');
    check("P9", vp, "the link closes the example", await ev<[number, string | null]>(page, `[window.__qa('[data-cp="scout-x"]').length, window.__q('[data-cp="scout-ex"]')?.textContent ?? null]`), [0, "See an example"]);
  } },

  /* P10 · no overflow, no clipping: example open; card closed; panel open */
  { name: "P10", run: async (page, vp, mut) => {
    await openExample(page);
    await mut();
    const a = await ev<{ over: string[]; clip: string[] }>(page, OVERFLOW(PAGE_ROOTS));
    check("P10", vp, "the example open: nothing runs outside its card, the page or the Scout", a.over, []);
    check("P10", vp, "the example open: no clipped text", a.clip, []);
    await click(page, '[data-mex="close"]');
    const b = await ev<{ over: string[]; clip: string[] }>(page, OVERFLOW(PAGE_ROOTS));
    check("P10", vp, "the card closed: nothing runs outside", b.over, []);
    check("P10", vp, "the card closed: no clipped text", b.clip, []);
    const side = await ev<{ doc: number; sc: number }>(page, `(() => { const sc = window.__cp().closest('.wpg-scroll'); return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, sc: sc.scrollWidth - sc.clientWidth }; })()`);
    check("P10", vp, "no sideways scroll", side, { doc: 0, sc: 0 }, side.doc <= 0 && side.sc <= 0);
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      const o = await ev<{ over: string[]; clip: string[] }>(page, OVERFLOW(`[document.querySelector('${PANEL}')]`));
      check("P10", vp, `the panel open (${tab}): nothing outside, no clipped text`, o, { over: [], clip: [] });
      await closePanel(page);
    }
  } },

  /* P11 · every clickable thing at least 24 × 24 */
  { name: "P11", run: async (page, vp, mut) => {
    await openExample(page);
    await mut();
    check("P11", vp, "the page's controls were found", await ev<number>(page, `window.__cp().querySelectorAll('button, a[href], input, select').length > 20`), true);
    check("P11", vp, "card open, the example open: nothing under 24 × 24", await ev<string[]>(page, SMALL("window.__cp()")), []);
    await click(page, '[data-mex="close"]');
    check("P11", vp, "card closed: nothing under 24 × 24", await ev<string[]>(page, SMALL("window.__cp()")), []);
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      check("P11", vp, `in the panel (${tab}): nothing under 24 × 24`, await ev<string[]>(page, SMALL(`document.querySelector('${PANEL}')`)), []);
      await closePanel(page);
    }
  } },
];

const proofs: Record<string, Record<string, boolean>> = {};

for (const vp of SIZES.filter((v) => !WIDTHS.length || WIDTHS.includes(String(v.width)))) {
  test(`CP61 at ${vp.width}`, async ({ page }) => {
    await cardsOpenOnLoad(page);
    for (const lock of LOCKS) {
      if (ONLY.length && !ONLY.includes(lock.name)) continue;
      for (const mutated of PROVE ? [false, true] : [false]) {
        seed();
        await openCp(page, vp);
        await forget(page);
        const before = fails.length;
        const t0 = Date.now();
        await lock.run(page, vp, mutated ? () => mutate(page, lock.name) : async () => undefined);
        console.log(`[CP61] ${lock.name}${mutated ? " (mutated)" : ""} at ${vp.width}: ${Math.round((Date.now() - t0) / 1000)} s, ${fails.length - before} red`);
        if (mutated) {
          const went = fails.length > before;
          (proofs[lock.name] ??= {})[String(vp.width)] = went;
          fails = fails.slice(0, before);
          if (!went) fails.push({ lock: lock.name, vp: vp.width, what: "UNPROVED: its mutation did not redden it", got: "green", want: "red" });
        }
      }
    }
    /* written after every width too, so a timeout at a later width keeps what this one measured */
    writeFileSync(OUT(), JSON.stringify({ readings, fails, proofs, log, partial: `through ${vp.width}` }, null, 2));
    if (!PROVE && !PARTIAL) {
      /* the report's screenshots */
      const S = `${DIR}/shots`;
      seed();
      await openCp(page, vp);
      await page.screenshot({ path: `${S}/open-${vp.width}.png` });
      await click(page, '[data-mex="close"]');
      await page.screenshot({ path: `${S}/closed-${vp.width}.png` });
      await openExample(page);
      await page.evaluate(() => (window as any).__q('[data-cp="scout"]').scrollIntoView({ block: "start", behavior: "instant" }));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${S}/scout-example-${vp.width}.png` });
      await openPanel(page, K.tide);
      await page.screenshot({ path: `${S}/panel-comp-${vp.width}.png` });
      await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${S}/panel-results-${vp.width}.png` });
      await closePanel(page);
      await dayOne(page, vp);
      await page.screenshot({ path: `${S}/day-one-${vp.width}.png` });
      await forget(page);
    }
  });
}

test("CP61 · the run measured enough, and nothing failed", () => {
  seed("--restore");
  writeFileSync(OUT(), JSON.stringify({ readings, fails, proofs, log }, null, 2));
  if (!PARTIAL) expect(readings, "too few readings: a lock measured nothing").toBeGreaterThan(PROVE ? 300 : 150);
  expect(fails).toEqual([]);
});
