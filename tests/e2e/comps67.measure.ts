/**
 * Comparable titles v67 — locks R1 to R13 on the rendered page (design-refs/comps-v67/), over v46's `seedComps46.mjs`
 * on the emulator's harness account, at 1680, 1440, 1288 and 1100 wide (900 high), the sidebar as dev defaults.
 * R14 is v61's and v57's specs, the locks that still apply (tests/e2e/RETIRED-comps-v67.md lists the rest).
 *
 *   R1  the first thing under the app's tabs is the title row: hawk 104, h1 "Your comparable titles" (the typewriter,
 *       30), one h1, the hawk ≥ 16 under the sheet's top; no explainer card, no slim row
 *   R2  one filled button in the title row; "How it works" no border, no fill; the title never overlapped
 *   R3  the hairline 1px and the content's width; the chosen tab's underline on it; each tab's count is what it shows,
 *       and the search does not move them; a tab with nothing is absent
 *   R4  each tab shows the comps the Show menu did; no Show menu; Find, Group and Sort still work
 *   R5  the workspace 28 under the tools row; the Scout's heading 64 under the last card
 *   R6  content edges 160 from the sheet at 1680, 1440, 1288; 12.5vw at 1100
 *   R7  the typewriter on the page title and the landing page's h1 and h2s only; the serif on "The Scout", a group
 *       heading, a card title and a number disc
 *   R8  the Scout: heading 24, one line, a white card at 14; its picture no Tab stop, not in the tree, not clickable;
 *       "Tell me when it's ready" works and undoes; no "See an example"
 *   R9  "How it works": `?how=1`, the landing page at the top; the way back, Escape and Back each return to the scroll
 *       position, focus on "How it works"
 *   R10 day one: the landing page only (no title row, tools, Scout or way back); `?how=1` changes nothing
 *   R11 the hero headline two lines; no sideways overflow, no clipped text: populated, one comp, day one, the landing
 *       page, the panel open
 *   R12 Query letters, Versions and Submission packages pixel-identical to the Step 0 shots (reports/comps-v67/step0/)
 *   R13 every clickable thing at least 24 × 24
 *
 * ⚠️ RED FIRST, IN THE SAME RUN: with `CP67_PROVE=1` every lock runs a second time with its named mutation
 *    (comps67Mutate.mjs) and that run must go red. A lock nothing can redden is unproved, and the run fails saying so.
 *    `CP67_ONLY=R1,R2` runs those locks alone; `CP67_WIDTHS=1100` one width (readings are written after every width).
 * ⚠️ A LOCK THAT CANNOT FIND ITS SUBJECT HAS FAILED, never skipped: every query that comes back empty is a reading.
 * ⚠️ R3, R8 AND R11 WRITE, AND RESTORE: every lock re-seeds the fixture; R8 presses its button twice; the run ends with
 *    `--restore`. The fixture's facts are stated here from the seeder, never read back from the page they test.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/comps67.measure.ts`.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { KEY, LIB, ROUTE, openCp, seed, type Vp } from "./comps46Lib";
import { openRoute } from "./measure";
import { SHOT_PAGES, prepShots, sheetDiff, shootPage } from "./comps67Shots";
import { MUTATIONS } from "./comps67Mutate.mjs";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

test.describe.configure({ mode: "serial" });
test.setTimeout(2_400_000);

const PROVE = process.env.CP67_PROVE === "1";
const ONLY = (process.env.CP67_ONLY ?? "").split(",").filter(Boolean);
const WIDTHS = (process.env.CP67_WIDTHS ?? "").split(",").filter(Boolean);
const PARTIAL = ONLY.length > 0 || WIDTHS.length > 0;
const DIR = "reports/comps-v67";
const STEP0 = `${DIR}/step0`;
const OUT = () => `${DIR}/readings${PROVE ? "-prove" : ""}${ONLY.length ? `-${ONLY.join("-")}` : ""}${WIDTHS.length ? `-w${WIDTHS.join("-")}` : ""}.json`;
mkdirSync(`${DIR}/shots`, { recursive: true });

const SIZES: Vp[] = [{ width: 1680, height: 900 }, { width: 1440, height: 900 }, { width: 1288, height: 900 }, { width: 1100, height: 900 }];
/* ── the fixture (seedComps46.mjs) ── */
const K = { last: "cmp_cp46last", tide: "cmp_cp46tide", salt: "cmp_cp46salt", brit: "cmp_cp46brit", kest: "cmp_cp46kest", blnk: "cmp_cp46blnk" };
const ALL = Object.values(K);
/** sent: Tidewater (Query letter v2, Hook-first) and Salt Road (Hook-first); in a draft (v3): Last Crossing and Bright
 *  Water; not used: Kestrel Hour and Blank. "Recommended" is the match's verdict, read off each card's `data-status`. */
const SENT = [K.tide, K.salt], SHELF = [K.kest, K.blnk];
const TITLE = "Your comparable titles";
const HERO = "Comparable titles help position your book in the market";
const H2_HOW = ["What makes a good comp", "Then put them to work", "Thought of another one? Add it to your list."];
const PANEL = '[data-hdr="comp-detail"]';
const SERIF = "Source Serif 4", TYPE = "Special Elite";
const HAIRLINE = "rgb(227, 220, 208)";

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

/** wait for the page to settle on `state`, with the probes loaded */
async function settle(page: Page, state = "listed") {
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.evaluate(LIB);
  await page.waitForFunction((s) => { try { return (window as any).__cp().getAttribute("data-state") === s; } catch { return false; } }, state, { timeout: 30_000 }).catch(() => undefined);
  await page.waitForFunction(() => {
    const w = window as any; let t = ""; try { t = w.__cp().innerText; } catch { return false; }
    const now = Date.now(); if (t !== w.__s67) { w.__s67 = t; w.__a67 = now; return false; } return now - w.__a67 > 1500;
  }, null, { timeout: 30_000, polling: 250 }).catch(() => undefined);
}
/** open the page on another of the fixture's manuscripts (an init script added after openCp's, so it wins) */
async function openMs(page: Page, vp: Vp, id: string, state = "listed", route = ROUTE) {
  await page.addInitScript(([k]) => { try { const v = sessionStorage.getItem("cp67-ms"); if (v) localStorage.setItem(k, v); } catch { /* */ } }, [KEY]);
  await page.evaluate((v) => sessionStorage.setItem("cp67-ms", v), id);
  await openRoute(page, route, vp);
  await settle(page, state);
}
async function forget(page: Page) { await page.evaluate(() => sessionStorage.removeItem("cp67-ms")).catch(() => undefined); }
async function dayOne(page: Page, vp: Vp, route = ROUTE) { seed("--empty"); await openMs(page, vp, "cp46-ms-empty", "empty", route); }
async function openPanel(page: Page, key: string) {
  await page.evaluate((k) => { const c = (window as any).__card(k) as HTMLElement; c.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }); c.focus(); c.click(); }, key);
  await page.waitForSelector(`${PANEL}.is-in`, { timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(400);
}
async function closePanel(page: Page) {
  if (await page.locator(`${PANEL}.is-in`).count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(500); }
}
const pageSel = (s: string) => `[data-cp="page"]:visible ${s}`;
/** wait until the page's text has held for 700ms (at most 10 s): a slow emulator can take longer than a fixed pause */
async function still(page: Page) {
  await page.waitForTimeout(200);
  await page.waitForFunction(() => {
    const w = window as any; let t = ""; try { t = w.__cp().innerText; } catch { return false; }
    const now = Date.now(); if (t !== w.__st67) { w.__st67 = t; w.__sa67 = now; return false; } return now - w.__sa67 > 700;
  }, null, { timeout: 10_000, polling: 100 }).catch(() => undefined);
}
async function click(page: Page, s: string) { await page.locator(pageSel(s)).first().click({ timeout: 8000 }).catch(() => undefined); await still(page); }
async function fill(page: Page, s: string, v: string) { await page.locator(pageSel(s)).fill(v, { timeout: 8000 }).catch(() => undefined); await still(page); }
async function pick(page: Page, s: string, v: string) { await page.locator(pageSel(s)).selectOption(v, { timeout: 8000 }).catch(() => undefined); await still(page); }
async function openHow(page: Page) { await click(page, '[data-cp="how"]'); await page.waitForTimeout(400); await page.evaluate(LIB); }

/** the page's own scroller: the nearest ancestor that really scrolls (the workspace's at most widths; another at 1100) */
const SC = `(() => { let s = window.__cp().parentElement; while (s && !(s.scrollHeight > s.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s ?? document.scrollingElement; })()`;
/** the sheet: the workspace's scroll port (its box is the sheet's edges) */
const SHEET = `(window.__cp().closest('.wpg-scroll') ?? window.__cp())`;
/** the page's top, in reading order: its visible element children and where they sit under the sheet's top */
const TOP = `(() => {
  const r = window.__cp(); const sc = ${SC}; sc.scrollTop = 0;
  const s = ${SHEET}.getBoundingClientRect();
  return [...r.children].filter((e) => e.getBoundingClientRect().height > 0).slice(0, 3)
    .map((e) => ({ probe: e.dataset.cp || e.dataset.mex || e.dataset.mph || e.className, t: Math.round(e.getBoundingClientRect().top - s.top) }));
})()`;
/** visible cards, in order */
const CARDS = `window.__qa('[data-cp="card"]').filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.dataset.key)`;
const FACE = `(e) => e ? [getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g, '').trim(), parseFloat(getComputedStyle(e).fontSize)] : null`;
/** text in the typewriter face: every visible element with its own text in the page, the shell's footer (`.af`) aside */
const TYPEWRITER = `(() => [...window.__cp().querySelectorAll('*')].filter((e) =>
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
const PAGE_ROOTS = `[window.__cp(), ...window.__qa('[data-cp="title-row"], [data-cp="tools"], [data-cp="card"], [data-cp="add-tile"], [data-cp="scout"], [data-cp="scout-card"], [data-cp="notice"], [data-cp="lp-example"], [data-cp="lp-step"], [data-cp="lp-end"]')]`;
const SIDEWAYS = `(() => { const sc = ${SC}; return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, sc: sc.scrollWidth - sc.clientWidth }; })()`;
const SMALL = (scope: string) => `(() => {
  const root = ${scope}; if (!root) return ['NO ROOT'];
  const sel = 'button, a[href], input:not([type="hidden"]), select, [role="tab"], [role="checkbox"], [tabindex="0"]';
  /* the app footer (\`.af\`) is the shell's, outside this build (its 22-high mail link is reported in v57) */
  return [...root.querySelectorAll(sel)].filter((e) => !e.closest('.af')).map((e) => { const r = e.getBoundingClientRect(); return { e, w: r.width, h: r.height }; })
    .filter((x) => x.w > 0 && (x.w < 24 || x.h < 24)).map((x) => (x.e.dataset.cp || x.e.className || x.e.tagName) + ' ' + Math.round(x.w) + '×' + Math.round(x.h));
})()`;
/** the hero headline's lines (its text's client rects, by top) */
const H1_LINES = `(() => { const h = window.__q('[data-cp="lp-h1"]'); return h ? window.__lines(h) : null; })()`;

type Lock = { name: string; run: (page: Page, vp: Vp, mut: () => Promise<void>) => Promise<void> };
const LOCKS: Lock[] = [
  /* R1 · the title row first: hawk 104, the one h1 in the typewriter at 30, the hawk ≥ 16 under the sheet */
  { name: "R1", run: async (page, vp, mut) => {
    await mut();
    const top = await ev<{ probe: string; t: number }[]>(page, TOP);
    check("R1", vp, "the first thing under the app's tabs is the title row", top[0]?.probe ?? null, "title-row");
    const r = await ev<Record<string, unknown>>(page, `(() => {
      const s = ${SHEET}.getBoundingClientRect(); const hk = window.__q('[data-cp="title-hawk"]'), h1 = window.__q('[data-cp="title"]');
      return { hawkH: hk ? Math.round(hk.getBoundingClientRect().height) : null, hawkTop: hk ? Math.round(hk.getBoundingClientRect().top - s.top) : null,
        h1: h1?.textContent ?? null, face: (${FACE})(h1), h1s: window.__cp().querySelectorAll('h1').length,
        gone: window.__qa('[data-mex="card"], [data-cp="slim"], [data-mph="header"]').length };
    })()`);
    check("R1", vp, "the hawk is 104 tall", r.hawkH, 104);
    check("R1", vp, "the hawk's top is at least 16 under the sheet's top", r.hawkTop, "≥ 16", typeof r.hawkTop === "number" && r.hawkTop >= 16);
    check("R1", vp, "the h1: “Your comparable titles”, the typewriter at 30, the only h1", [r.h1, r.face, r.h1s], [TITLE, [TYPE, 30], 1]);
    check("R1", vp, "no explainer card, slim row or page header", r.gone, 0);
  } },
  /* R2 · one filled button in the title row; the link plain; the title never overlapped */
  { name: "R2", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<{ filled: string[]; link: string[] | null; overlap: string[]; clipped: boolean | null }>(page, `(() => {
      const row = window.__q('[data-cp="title-row"]'); if (!row) return { filled: ['NO ROW'], link: null, overlap: [], clipped: null };
      const pr = document.createElement('i'); pr.style.background = 'var(--sp-anthracite)'; row.append(pr); const navy = getComputedStyle(pr).backgroundColor; pr.remove();
      const filled = [...row.querySelectorAll('button, a[href]')].filter((e) => { const bg = getComputedStyle(e).backgroundColor; return bg === navy; }).map((e) => e.dataset.cp);
      const l = window.__q('[data-cp="how"]'); const cs = l && getComputedStyle(l);
      const h1 = window.__q('[data-cp="title"]').getBoundingClientRect();
      const overlap = [...row.children].concat([...row.querySelectorAll('button')]).filter((e) => !e.contains(window.__q('[data-cp="title"]')) && e !== window.__q('[data-cp="title"]')).filter((e) => {
        const b = e.getBoundingClientRect(); return b.left < h1.right - 0.5 && b.right > h1.left + 0.5 && b.top < h1.bottom - 0.5 && b.bottom > h1.top + 0.5; }).map((e) => e.dataset.cp || e.className);
      const t = window.__q('[data-cp="title"]');
      return { filled, link: cs ? [cs.borderTopWidth, cs.borderBottomWidth, cs.backgroundColor, cs.boxShadow] : null, overlap, clipped: t.scrollWidth > t.clientWidth + 1 || h1.right > row.getBoundingClientRect().right + 0.5 };
    })()`);
    check("R2", vp, "one filled button in the title row: “+ Add a comp”", r.filled, ["add"]);
    check("R2", vp, "“How it works”: no border, no fill, no ring", r.link, ["0px", "0px", "rgba(0, 0, 0, 0)", "none"]);
    check("R2", vp, "nothing overlaps the title, and it is not cut off", [r.overlap, r.clipped], [[], false]);
  } },
  /* R3 · the hairline; the underline on it; the counts are what each tab shows, search-blind; an empty tab is absent */
  { name: "R3", run: async (page, vp, mut) => {
    await mut();
    const h = await ev<Record<string, unknown>>(page, `(() => {
      const t = window.__q('[data-cp="tabs"]'), r = window.__q('[data-cp="tools-r"]'), row = window.__q('[data-cp="title-row"]');
      if (!t || !row) return { ok: false };
      const segs = [t, r].filter((e) => e && parseFloat(getComputedStyle(e).borderBottomWidth) > 0);
      const bb = (e) => e.getBoundingClientRect();
      const sel = window.__q('[role="tab"][aria-selected="true"]');
      return { ok: true, widths: segs.map((e) => getComputedStyle(e).borderBottomWidth), colours: segs.map((e) => getComputedStyle(e).borderBottomColor),
        spans: [Math.round(Math.min(...segs.map((e) => bb(e).left)) - bb(row).left), Math.round(Math.max(...segs.map((e) => bb(e).right)) - bb(row).right)],
        line: Math.round(bb(t).bottom), under: sel ? [Math.round(bb(sel).bottom), getComputedStyle(sel).borderBottomWidth, getComputedStyle(sel).borderBottomStyle] : null };
    })()`);
    check("R3", vp, "the hairline: 1px, #e3dcd0", h.ok ? [[...new Set(h.widths as string[])], [...new Set(h.colours as string[])]] : null, [["1px"], [HAIRLINE]]);
    check("R3", vp, "the hairline runs the content's width (the title row's left to its right)", h.spans, [0, 0]);
    /* declared 2.5px; Chrome at 1× rounds a border down to whole device pixels, so it computes 2px here (2.5 at 2×) */
    const u = h.under as [number, string, string] | null;
    check("R3", vp, "the chosen tab's 2.5px underline (2px at 1×) sits on the hairline", u, [h.line, "2.5px", "solid"], !!u && u[0] === h.line && (u[1] === "2.5px" || u[1] === "2px") && u[2] === "solid");
    const tabs = await ev<[string, number][]>(page, `window.__qa('[data-cp="tab"]').map((e) => [e.dataset.k, Number(e.querySelector('[data-cp="tab-n"]').textContent)])`);
    check("R3", vp, "four tabs read", tabs.length, 4);
    for (const [k, n] of tabs) {
      await click(page, `[data-cp="tab"][data-k="${k}"]`);
      check("R3", vp, `“${k}”: its count is the number of cards it shows`, (await ev<string[]>(page, CARDS)).length, n);
    }
    await click(page, '[data-cp="tab"][data-k="all"]');
    await fill(page, '[data-cp="find"]', "Salt");
    const after = await ev<[string, number][]>(page, `window.__qa('[data-cp="tab"]').map((e) => [e.dataset.k, Number(e.querySelector('[data-cp="tab-n"]').textContent)])`);
    check("R3", vp, "typing a search moves no count", after, tabs);
    check("R3", vp, "…while it filters the cards", await ev<string[]>(page, CARDS), [K.salt]);
    await fill(page, '[data-cp="find"]', "");
    seed("--one");
    await openMs(page, vp, "cp61-ms-one");
    await mut();
    const one = await ev<string[]>(page, `window.__qa('[data-cp="tab"]').map((e) => e.dataset.k)`);
    check("R3", vp, "one unsent comp: no “Sent with queries” tab, “All” and “Not used yet” there", [one.includes("sent"), one.includes("all"), one.includes("shelf")], [false, true, true]);
    await forget(page);
  } },
  /* R4 · each tab shows what the Show menu did; no Show menu; Find, Group and Sort still work */
  { name: "R4", run: async (page, vp, mut) => {
    await mut();
    const all = await ev<string[]>(page, CARDS);
    check("R4", vp, "“All”: the six comps", [...all].sort(), [...ALL].sort());
    const rec = await ev<string[]>(page, `window.__qa('[data-cp="card"][data-status="rec"]').map((e) => e.dataset.key)`);
    const want: Record<string, string[]> = { rec, sent: SENT, shelf: SHELF };
    for (const k of ["rec", "sent", "shelf"]) {
      const has = await ev<boolean>(page, `!!window.__q('[data-cp="tab"][data-k="${k}"]')`);
      if (!want[k].length) { check("R4", vp, `“${k}” is absent with nothing in it`, has, false); continue; }
      await click(page, `[data-cp="tab"][data-k="${k}"]`);
      check("R4", vp, `“${k}” shows the comps the Show menu did`, (await ev<string[]>(page, CARDS)).sort(), [...want[k]].sort());
    }
    await click(page, '[data-cp="tab"][data-k="all"]');
    check("R4", vp, "no Show menu", await ev<number>(page, `window.__qa('[data-cp="show"]').length`), 0);
    await fill(page, '[data-cp="find"]', "Kestrel");
    check("R4", vp, "Find: “Kestrel” shows Kestrel Hour", await ev<string[]>(page, CARDS), [K.kest]);
    await fill(page, '[data-cp="find"]', "");
    const groups = () => ev<string[]>(page, `window.__qa('[data-cp="tiles"]').map((e) => e.dataset.group)`);
    const g0 = await groups();
    const opts = await ev<string[]>(page, `[...window.__q('[data-cp="group"]').options].map((o) => o.value)`);
    const other = opts.find((o) => o !== (opts[0] ?? ""));
    await pick(page, '[data-cp="group"]', other ?? "");
    const g1 = await groups();
    check("R4", vp, "Group: another grouping regroups the cards", [g1.length > 0, JSON.stringify(g1) !== JSON.stringify(g0), (await ev<string[]>(page, CARDS)).length], [true, true, 6]);
    await pick(page, '[data-cp="group"]', opts[0]);
    const s0 = await ev<string[]>(page, CARDS);
    const sorts = await ev<string[]>(page, `[...window.__q('[data-cp="sort"]').options].map((o) => o.value)`);
    const cur = await ev<string>(page, `window.__q('[data-cp="sort"]').value`);
    let moved = false;
    for (const s of sorts.filter((x) => x !== cur)) {
      await pick(page, '[data-cp="sort"]', s);
      if (JSON.stringify(await ev<string[]>(page, CARDS)) !== JSON.stringify(s0)) { moved = true; break; }
    }
    check("R4", vp, "Sort: another order reorders the cards", moved, true);
  } },
  /* R5 · 28 under the tools row; the Scout's heading 64 under the last card */
  { name: "R5", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<Record<string, number | null>>(page, `(() => {
      const b = (s) => window.__q(s)?.getBoundingClientRect() ?? null;
      const tl = b('[data-cp="tools"]'), ws = b('[data-cp="workspace"]'), h = b('#cp67-scout-h');
      const cards = window.__qa('[data-cp="card"], [data-cp="add-tile"]').filter((e) => e.getBoundingClientRect().height > 0);
      const last = Math.max(...cards.map((e) => e.getBoundingClientRect().bottom));
      return { ws: tl && ws ? Math.round(ws.top - tl.bottom) : null, scout: h && cards.length ? Math.round(h.top - last) : null };
    })()`);
    check("R5", vp, "the workspace starts 28 under the tools row", r.ws, 28);
    check("R5", vp, "the Scout's heading is 64 under the last card", r.scout, 64);
  } },
  /* R6 · 160 from the sheet's edges (12.5vw at 1100) */
  { name: "R6", run: async (page, vp, mut) => {
    await mut();
    const want = Math.min(160, 0.125 * vp.width);
    const e = await ev<Record<string, [number, number] | null>>(page, `(() => {
      const s = ${SHEET}.getBoundingClientRect();
      const q = (sel) => { const e = window.__q(sel); if (!e) return null; const b = e.getBoundingClientRect(); return [+(b.left - s.left).toFixed(1), +(s.right - b.right).toFixed(1)]; };
      return { "title row": q('[data-cp="title-row"]'), "tools row": q('[data-cp="tools"]'), workspace: q('[data-cp="workspace"]'), Scout: q('[data-cp="scout"]') };
    })()`);
    for (const [k, v] of Object.entries(e)) check("R6", vp, `the ${k}'s left and right are ${want} from the sheet`, v, [want, want], !!v && Math.abs(v[0] - want) <= 0.6 && Math.abs(v[1] - want) <= 0.6);
  } },
  /* R7 · the typewriter on the title and the landing page's headlines only; the serif on the rest */
  { name: "R7", run: async (page, vp, mut) => {
    await mut();
    check("R7", vp, "on the page, the typewriter is on the title only", await ev<string[]>(page, TYPEWRITER), [TITLE]);
    const f = await ev<Record<string, unknown>>(page, `(() => { const F = ${FACE}; return {
      scout: F(window.__q('#cp67-scout-h')), group: F(window.__q('[data-cp="group-head"]')), card: F(window.__q('[data-cp="card-title"]')) }; })()`);
    check("R7", vp, "the serif on “The Scout”, a group heading and a card title", [(f.scout as string[])?.[0], (f.group as string[])?.[0], (f.card as string[])?.[0]], [SERIF, SERIF, SERIF]);
    await openHow(page);
    await mut();
    check("R7", vp, "on the landing page, the typewriter is on its h1 and h2s only", await ev<string[]>(page, TYPEWRITER), [HERO, ...H2_HOW]);
    check("R7", vp, "a number disc in the serif", await ev<unknown>(page, `(${FACE})(window.__q('.cp67-lpd'))?.[0] ?? null`), SERIF);
  } },
  /* R8 · the Scout */
  { name: "R8", run: async (page, vp, mut) => {
    await mut();
    const r = await ev<Record<string, unknown> | null>(page, `(() => {
      const s = window.__q('[data-cp="scout"]'); if (!s) return null; const c = s.querySelector('[data-cp="scout-card"]'), p = s.querySelector('[data-cp="scout-picture"]');
      s.scrollIntoView({ block: 'center', behavior: 'instant' });
      const hit = (() => { if (!p) return null; const f = p.querySelector('[data-cp="scout-find"]') ?? p; const b = f.getBoundingClientRect(); const at = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!at?.closest('[data-cp="scout-picture"]'); })();
      return { size: parseFloat(getComputedStyle(s.querySelector('#cp67-scout-h')).fontSize), line: window.__lines(s.querySelector('.cp67-s-l')),
        bg: c ? getComputedStyle(c).backgroundColor : null, radius: c ? getComputedStyle(c).borderTopLeftRadius : null,
        focusable: p ? [...p.querySelectorAll('*')].filter((e) => e.tabIndex >= 0 || /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)).length : null,
        hidden: p?.getAttribute('aria-hidden') ?? null, hit, ex: /See an example/.test(s.innerText) };
    })()`);
    check("R8", vp, "the heading 24, the line one line, the card white with 14px corners", r ? [r.size, r.line, r.bg, r.radius] : null, [24, 1, "rgb(255, 255, 255)", "14px"]);
    check("R8", vp, "the picture: aria-hidden, no Tab stop, takes no click; no “See an example”", r ? [r.hidden, r.focusable, r.hit, r.ex] : null, ["true", 0, false, false]);
    const tree = await page.locator(pageSel('[data-cp="scout"]')).ariaSnapshot({ timeout: 8000 }).catch(() => "");
    check("R8", vp, "the tree was read, and holds none of the picture", [tree.length > 0, /Harbour Lights Out|Tess Cavanagh|Verified|Shares/.test(tree)], [true, false]);
    const btn = page.locator(pageSel('[data-cp="scout-btn"]'));
    const before = await btn.getAttribute("aria-pressed").catch(() => null);
    await btn.click({ timeout: 8000 }).catch(() => undefined);
    const said = await page.waitForFunction(() => [...document.querySelectorAll('.sa-toast, [data-pa="snack"]')].some((e) => /We’ll let you know when the Scout is ready\./.test(e.textContent ?? "")), null, { timeout: 4000 }).then(() => true).catch(() => false);
    check("R8", vp, "pressed: “We’ll let you know”, and the snackbar's words", [await btn.getAttribute("aria-pressed").catch(() => null), (await btn.textContent().catch(() => ""))?.trim(), said], ["true", "We’ll let you know", true]);
    await btn.click({ timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(800);
    check("R8", vp, "pressed again: back as it was", [await btn.getAttribute("aria-pressed").catch(() => null), (await btn.textContent().catch(() => ""))?.trim()], [before, "Tell me when it’s ready"]);
  } },
  /* R9 · How it works: in and out three ways, back to the scroll position, focus on the link */
  { name: "R9", run: async (page, vp, mut) => {
    await mut();
    /* a position part way down, and the link pressed without scrolling to it (a real click would move the page first) */
    const setScroll = () => ev<number>(page, `(() => { const sc = ${SC}; sc.scrollTop = 200; return Math.round(sc.scrollTop); })()`);
    const pressHow = () => page.evaluate(() => { const l = (window as any).__q('[data-cp="how"]') as HTMLElement; l.focus({ preventScroll: true }); l.click(); });
    const state = () => ev<{ how: string | null; landing: boolean; title: boolean; top: number; focus: string | null }>(page, `(() => ({
      how: new URLSearchParams(location.search).get('how'), landing: !!window.__q('[data-cp="landing"]'), title: !!window.__q('[data-cp="title-row"]'),
      top: Math.round(${SC}.scrollTop), focus: document.activeElement?.dataset?.cp ?? null }))()`);
    for (const way of ["the way back", "Escape", "the browser's Back"] as const) {
      const at = await setScroll();
      check("R9", vp, `(${way}) the page scrolled part way down first`, at > 0, true);
      await pressHow().catch(() => undefined);
      await page.waitForTimeout(500);
      await page.evaluate(LIB);
      const inn = await state();
      check("R9", vp, `(${way}) in: ?how=1, the landing page alone, at the top`, [inn.how, inn.landing, inn.title, inn.top], ["1", true, false, 0]);
      if (way === "the way back") await page.locator(pageSel('[data-cp="back"]')).click({ timeout: 5000 }).catch(() => undefined);
      else if (way === "Escape") await page.keyboard.press("Escape");
      else await page.goBack();
      await page.waitForTimeout(600);
      await page.evaluate(LIB);
      const out = await state();
      check("R9", vp, `(${way}) out: the page, at the scroll position it had (${at}), focus on “How it works”`, [out.how, out.landing, out.title, out.top, out.focus], [null, false, true, at, "how"]);
    }
    await page.evaluate(`${SC}.scrollTop = 0`);
    await page.locator(pageSel('[data-cp="how"]')).click({ timeout: 8000 }).catch(() => undefined);
    await page.waitForTimeout(500);
    await page.evaluate(`(() => { const sc = ${SC}; sc.scrollTop = sc.scrollHeight; })()`);
    await page.waitForTimeout(300);
    const stuck = await ev<{ top: number | null; vis: boolean }>(page, `(() => { const b = window.__q('[data-cp="back"]')?.getBoundingClientRect(); const s = ${SC}.getBoundingClientRect(); return { top: b ? Math.round(b.top - Math.max(0, s.top)) : null, vis: !!b && b.top >= Math.max(0, s.top) && b.bottom <= innerHeight }; })()`);
    check("R9", vp, "scrolled to the foot, the way back stays in view, 16 under the scroller's top", [stuck.vis, stuck.top], [true, 16]);
    await page.locator(pageSel('[data-cp="lp-add-end"]')).click({ timeout: 8000 }).catch(() => undefined);
    const drawer = await page.waitForSelector('[data-hdr="comp"].is-in', { timeout: 6000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(300);
    check("R9", vp, "the landing page's “+ Add a comp” returns to the page and opens the add drawer", [drawer, await ev<boolean>(page, `!!window.__q('[data-cp="landing"]')`), await ev<string | null>(page, `new URLSearchParams(location.search).get('how')`)], [true, false, null]);
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  } },
  /* R10 · day one: the landing page only; ?how=1 changes nothing */
  { name: "R10", run: async (page, vp, mut) => {
    const read = () => ev<Record<string, unknown>>(page, `(() => { const n = (s) => window.__qa(s).length; return {
      first: ${TOP}[0]?.probe ?? null, mode: window.__q('[data-cp="landing"]')?.dataset.mode ?? null,
      gone: n('[data-cp="title-row"]') + n('[data-cp="tools"]') + n('[data-cp="scout"]') + n('[data-cp="back"]') + n('[data-mph="header"]'),
      buttons: [window.__q('[data-cp="lp-add"]')?.textContent ?? null, window.__q('[data-cp="lp-how"]')?.textContent ?? null] }; })()`);
    const want = { first: "landing", mode: "day-one", gone: 0, buttons: ["+ Add your first comp", "How it works"] };
    await dayOne(page, vp);
    await mut();
    check("R10", vp, "day one: the landing page first and alone, its two buttons", await read(), want);
    await forget(page);
    await dayOne(page, vp, `${ROUTE}?how=1`);
    await mut();
    check("R10", vp, "day one with ?how=1: the same", await read(), want);
    await page.evaluate(`${SC}.scrollTop = 0`);
    await click(page, '[data-cp="lp-how"]');
    await page.waitForTimeout(800);
    const to = await ev<number | null>(page, `(() => { const g = window.__q('[data-cp="lp-good"]')?.getBoundingClientRect(); const s = ${SC}.getBoundingClientRect(); return g ? Math.round(g.top - Math.max(0, s.top)) : null; })()`);
    const moved = await ev<number>(page, `Math.round(${SC}.scrollTop)`);
    check("R10", vp, "“How it works” goes down to “What makes a good comp” (the page scrolled; the section at the top, within 64)", [moved > 0, to], [true, "0–64"], moved > 0 && to !== null && to >= 0 && to <= 64);
    await forget(page);
  } },
  /* R11 · the headline two lines; nothing sideways, nothing clipped */
  { name: "R11", run: async (page, vp, mut) => {
    await mut();
    const look = async (where: string, roots = PAGE_ROOTS) => {
      const o = await ev<{ over: string[]; clip: string[] }>(page, OVERFLOW(roots));
      const s = await ev<{ doc: number; sc: number }>(page, SIDEWAYS);
      check("R11", vp, `${where}: nothing runs outside, no clipped text, no sideways scroll`, [o.over, o.clip, s.doc <= 0 && s.sc <= 0], [[], [], true]);
    };
    await look("populated");
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      await look(`the panel open (${tab})`, `[document.querySelector('${PANEL}')]`);
      await closePanel(page);
    }
    await openHow(page);
    await mut();
    check("R11", vp, "the landing page: the headline on two lines", await ev<number | null>(page, H1_LINES), 2);
    await look("the landing page");
    seed("--one");
    await openMs(page, vp, "cp61-ms-one");
    await mut();
    await look("one comp");
    await dayOne(page, vp);
    await mut();
    check("R11", vp, "day one: the headline on two lines", await ev<number | null>(page, H1_LINES), 2);
    await look("day one");
    await forget(page);
  } },
  /* R12 · the other Materials pages, pixel for pixel, as they were before the build */
  { name: "R12", run: async (page, vp, mut) => {
    await prepShots(page);
    for (const p of SHOT_PAGES) {
      const s = await shootPage(page, p, vp, mut);
      check("R12", vp, `${p.name} rendered`, !!s, true);
      if (!s) continue;
      for (const at of ["top", "foot"] as const) {
        const d = sheetDiff(PNG, readFileSync(`${STEP0}/${p.name}-${vp.width}-${at}.png`), s[at]);
        check("R12", vp, `${p.name} (${at}) matches its Step 0 shot right of the rail`, d, { n: 0, box: null });
      }
    }
  } },
  /* R13 · every clickable thing at least 24 × 24: the page, the landing page, day one, the panel */
  { name: "R13", run: async (page, vp, mut) => {
    await mut();
    check("R13", vp, "the page's controls were found", await ev<boolean>(page, `window.__cp().querySelectorAll('button, a[href], input, select').length > 15`), true);
    check("R13", vp, "the page: nothing under 24 × 24", await ev<string[]>(page, SMALL("window.__cp()")), []);
    for (const tab of ["comp", "results"]) {
      await openPanel(page, K.tide);
      if (tab === "results") { await page.click(`${PANEL} [data-cp="detail-tab"][data-t="results"]`, { timeout: 8000 }).catch(() => undefined); await page.waitForTimeout(400); }
      check("R13", vp, `in the panel (${tab}): nothing under 24 × 24`, await ev<string[]>(page, SMALL(`document.querySelector('${PANEL}')`)), []);
      await closePanel(page);
    }
    await openHow(page);
    await mut();
    check("R13", vp, "the landing page: nothing under 24 × 24", await ev<string[]>(page, SMALL("window.__cp()")), []);
    await dayOne(page, vp);
    await mut();
    check("R13", vp, "day one: nothing under 24 × 24", await ev<string[]>(page, SMALL("window.__cp()")), []);
    await forget(page);
  } },
];

const proofs: Record<string, Record<string, boolean>> = {};
for (const vp of SIZES.filter((v) => !WIDTHS.length || WIDTHS.includes(String(v.width)))) {
  test(`CP67 at ${vp.width}`, async ({ page }) => {
    for (const lock of LOCKS) {
      if (ONLY.length && !ONLY.includes(lock.name)) continue;
      for (const mutated of PROVE ? [false, true] : [false]) {
        seed();
        await openCp(page, vp);
        await forget(page);
        const before = fails.length;
        const t0 = Date.now();
        await lock.run(page, vp, mutated ? () => mutate(page, lock.name) : async () => undefined);
        console.log(`[CP67] ${lock.name}${mutated ? " (mutated)" : ""} at ${vp.width}: ${Math.round((Date.now() - t0) / 1000)} s, ${fails.length - before} red`);
        if (mutated) {
          const went = fails.length > before;
          (proofs[lock.name] ??= {})[String(vp.width)] = went;
          fails = fails.slice(0, before);
          if (!went) fails.push({ lock: lock.name, vp: vp.width, what: "UNPROVED: its mutation did not redden it", got: "green", want: "red" });
        }
        /* after every lock, so a seed that times out later keeps what came before */
        writeFileSync(OUT(), JSON.stringify({ readings, fails, proofs, log, partial: `through ${lock.name}${mutated ? " (mutated)" : ""} at ${vp.width}` }, null, 2));
      }
    }
    /* written after every width too, so a timeout at a later width keeps what this one measured */
    writeFileSync(OUT(), JSON.stringify({ readings, fails, proofs, log, partial: `through ${vp.width}` }, null, 2));
    if (!PROVE && !ONLY.length) {
      /* the report's screenshots (a run of every lock, one width or all) */
      const S = `${DIR}/shots`;
      seed();
      await openCp(page, vp);
      await page.screenshot({ path: `${S}/page-${vp.width}.png` });
      await page.evaluate(() => (window as any).__q('[data-cp="scout"]').scrollIntoView({ block: "start", behavior: "instant" }));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${S}/scout-${vp.width}.png` });
      await page.evaluate(`${SC}.scrollTop = 0`);
      await openHow(page);
      await page.screenshot({ path: `${S}/how-${vp.width}.png` });
      for (const [n, sel] of [["good", "lp-good"], ["work", "lp-work"], ["end", "lp-end"]] as const) {
        await page.evaluate((s) => (window as any).__q(`[data-cp="${s}"]`)?.scrollIntoView({ block: "start", behavior: "instant" }), sel);
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${S}/how-${n}-${vp.width}.png` });
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
      await openPanel(page, K.tide);
      await page.screenshot({ path: `${S}/panel-${vp.width}.png` });
      await closePanel(page);
      await dayOne(page, vp);
      await page.screenshot({ path: `${S}/day-one-${vp.width}.png` });
      await forget(page);
    }
  });
}
test("CP67 · the run measured enough, and nothing failed", () => {
  seed("--restore");
  writeFileSync(OUT(), JSON.stringify({ readings, fails, proofs, log }, null, 2));
  if (!PARTIAL) expect(readings, "too few readings: a lock measured nothing").toBeGreaterThan(PROVE ? 400 : 200);
  expect(fails).toEqual([]);
});
