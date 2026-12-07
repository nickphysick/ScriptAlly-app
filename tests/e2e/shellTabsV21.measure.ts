/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shell tabs v2.1 (16 Nov) — the guide pill folds second, and the account tabs keep their order. The ST2.1 locks, on the
 * rendered page. Report: reports/shell-tabs-v2-1/REPORT.md.
 *
 * ⚠️ RE-POINTED BY VERSIONS v11.1 FIX C (7 Dec; reports/versions-v11.md §9): the pill stands LEFT of the field, so the fit
 * now gives up the pill's room too, and the pill's fold is its ring and "{n} of {N}" (not a 38 square), then hidden. F1,
 * F3 and F4 read that ladder; F1 and F3-pinned were already red on the tip before it (six named Materials tabs).
 *
 * Run on the emulators: `npm run e2e:emu -- tests/e2e/shellTabsV21.measure.ts --project=measure --workers=1`.
 *
 * ⚠️ EVERY LOCK PROVES ITSELF IN THE SAME RUN (the house pattern from shellTabsV2.measure.ts): a pure `problems()`
 * reading, asserted empty on the clean page, then the prompt's mutation applied in place as a named stylesheet and the
 * same reading asserted to find something. A lock whose subject is missing reports that as a problem.
 *
 * ⚠️ FOLDS ARE READ AS GEOMETRY, NOT ATTRIBUTES. `data-fold` says what the fit decided; the locks read what a person
 * sees — the field's and the pill's rendered widths and whether their words are laid out — so a CSS mutation that
 * restores or forces a fold is seen even though the attribute does not change.
 *
 * ST21_BASELINE=<file> (run BEFORE the edit) records the phone sign-in tabs G3 compares against; ST21_SHOTS=<dir> writes
 * the shots (with ST21_BASELINE, the "before" set).
 */
import { test, expect, type Page } from "@playwright/test";
import { createRequire } from "node:module";
import * as fs from "node:fs";
import { openRoute } from "./measure";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

const BASELINE = process.env.ST21_BASELINE ?? "";
const SHOTS = process.env.ST21_SHOTS ?? "";
const G3_FILE = "tests/e2e/fixtures/shellTabsV21-phone-tabs.json";
const VERSIONS = "/manuscripts/versions";
const NARROW = { width: 1100, height: 800 };
const WIDE = { width: 1512, height: 900 };

type Mode = "rail" | "pinned";
async function sidebarMode(page: Page, mode: Mode) {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("scriptally:sidebar-collapsed", m === "rail" ? "1" : "0");
      localStorage.setItem("scriptally:sidebar-pinned", m === "pinned" ? "1" : "0");
    } catch { /* first visit */ }
  }, mode);
}
async function addCss(page: Page, css: string): Promise<void> {
  await page.evaluate((c) => { const st = document.createElement("style"); st.dataset.st21Break = ""; st.textContent = c; document.head.appendChild(st); }, css);
  await page.waitForTimeout(300);
}
async function dropBreaks(page: Page): Promise<void> {
  await page.evaluate(() => document.querySelectorAll("[data-st21-break]").forEach((e) => e.remove()));
  await page.waitForTimeout(300);
}
async function proveLock(page: Page, label: string, problems: (p: Page) => Promise<string[]>, breakCss: string) {
  const clean = await problems(page);
  expect(clean, `${label} on the clean page`).toEqual([]);
  await addCss(page, breakCss);
  const broken = await problems(page);
  await dropBreaks(page);
  expect(broken.length, `${label} must see its own mutation (${breakCss.slice(0, 90)}…)`).toBeGreaterThan(0);
  return broken;
}
async function resize(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(220);
}

type RGB = [number, number, number];
async function pixel(page: Page, x: number, y: number): Promise<RGB> {
  const png = PNG.sync.read(await page.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: 1, height: 1 } }));
  return [png.data[0], png.data[1], png.data[2]];
}
const near = (a: RGB, b: RGB, tol = 3) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
const fmt = (a: RGB) => `rgb(${a.join(",")})`;
function parseRgb(s: string): RGB | null {
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
function hexToRgb(h: string): RGB { const n = parseInt(h.trim().replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

/* ════════════════════════════════════ the bar: tabs, search, the guide pill ════════════════════════════════════ */

interface BarRead {
  tabs: { id: string; mode: string; x: number; w: number; sw: number; cw: number }[];
  search: { x: number; w: number; labelShown: boolean; foldAttr: boolean } | null;
  pill: { w: number; h: number; labelShown: boolean; countShown: boolean; aria: string; title: string; foldAttr: boolean; box: { l: number; r: number } } | null;
  /** the pill is in the bar but not drawn (Versions v11.1 fix C: level 3 hides it) */
  pillHidden: boolean;
  cap: number;
}
async function readBar(page: Page): Promise<BarRead> {
  return page.evaluate(() => {
    /* ⚠️ VISIBILITY COUNTS (v11.1): a folded label and a hidden pill are laid out but `visibility: hidden` */
    const vis = (e: Element | null | undefined) => !!e && (e as HTMLElement).getBoundingClientRect().width > 0 && (e as HTMLElement).checkVisibility({ visibilityProperty: true } as CheckVisibilityOptions);
    const pick = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].find(vis) ?? null;
    const bar = pick(".ws-main .ws-pagebar");
    const nav = bar?.querySelector<HTMLElement>('[data-shell="tabs"]') ?? null;
    const tabs = nav ? [...nav.querySelectorAll<HTMLElement>("[data-tab], .ws-ftmore")].map((t) => {
      const r = t.getBoundingClientRect();
      const label = t.querySelector<HTMLElement>(".ws-ftn, .ws-fttl");
      return { id: t.dataset.tab ?? "more", x: r.left, w: r.width, sw: label ? label.scrollWidth : 0, cw: label ? label.clientWidth : 0,
        mode: t.classList.contains("ws-ftmore") ? "more" : (t.dataset.mode ?? (t.classList.contains("is-cur") ? "cur" : "full")) };
    }) : [];
    const sf = bar?.querySelector<HTMLElement>(".ws-sfield") ?? null;
    const sl = sf?.querySelector<HTMLElement>(".ws-sfield-l");
    const pl = bar?.querySelector<HTMLElement>('[data-pck="pill"]') ?? null;
    const pt = pl?.querySelector<HTMLElement>(".pck-pt");
    const pn = pl?.querySelector<HTMLElement>(".pck-pn");
    const cap = bar?.querySelector<HTMLElement>('[data-shell=quick]');
    return {
      tabs,
      search: sf && vis(sf) ? { x: sf.getBoundingClientRect().left, w: sf.getBoundingClientRect().width, labelShown: vis(sl), foldAttr: sf.hasAttribute("data-fold") } : null,
      pill: pl && vis(pl) ? { w: pl.getBoundingClientRect().width, h: pl.getBoundingClientRect().height, labelShown: vis(pt), countShown: vis(pn),
        aria: pl.getAttribute("aria-label") ?? "", title: pl.getAttribute("title") ?? "", foldAttr: !!pl.closest("[data-fold]"),
        box: { l: pl.getBoundingClientRect().left, r: pl.getBoundingClientRect().right } } : null,
      pillHidden: !!pl && !vis(pl),
      cap: cap ? cap.getBoundingClientRect().width : 0,
    };
  });
}
const searchOpen = (b: BarRead) => !!b.search && b.search.w > 100 && b.search.labelShown;
const searchFolded = (b: BarRead) => !!b.search && Math.abs(b.search.w - 38) <= 1 && !b.search.labelShown;
const pillOpen = (b: BarRead) => !!b.pill && b.pill.w > 60 && b.pill.labelShown;
/* v11.1 fix C: folded, the pill keeps its ring and "{n} of {N}" (it was a bare 38 square); level 3 hides it */
const pillFolded = (b: BarRead) => !!b.pill && !b.pill.labelShown && b.pill.countShown;
const pillHidden = (b: BarRead) => !b.pill && b.pillHidden;
/** nothing the bar draws overlaps a tab: the pill and the field each clear of every tab's box */
function clearOfTabs(b: BarRead): string[] {
  const out: string[] = [];
  const hits = (l: number, r: number) => b.tabs.filter((t) => t.x + t.w > l + 0.5 && t.x < r - 0.5).map((t) => t.id);
  if (b.pill) { const h = hits(b.pill.box.l, b.pill.box.r); if (h.length) out.push(`the pill overlaps ${h.join(", ")}`); }
  if (b.search) { const h = hits(b.search.x, b.search.x + b.search.w); if (h.length) out.push(`the field overlaps ${h.join(", ")}`); }
  return out;
}

/** Every tab named in full, none overlapping, the last clear of the field by the fit's own 24px. */
function tabsWhole(b: BarRead): string[] {
  const out: string[] = [];
  if (b.tabs.length < 2 || !b.search) return ["no strip or no search field"];
  for (const t of b.tabs) {
    if (t.mode === "ic" || t.mode === "more") out.push(`${t.id} is cut to ${t.mode}`);
    if (t.sw > t.cw + 0.5) out.push(`${t.id}'s name is clipped (${t.sw} > ${t.cw})`);
  }
  for (let i = 1; i < b.tabs.length; i++) if (b.tabs[i].x < b.tabs[i - 1].x + b.tabs[i - 1].w - 0.5) out.push(`${b.tabs[i - 1].id} overlaps ${b.tabs[i].id}`);
  const last = b.tabs[b.tabs.length - 1];
  const gap = b.search.x - (last.x + last.w);
  if (gap < 24 - 0.5) out.push(`${last.id} ends ${gap.toFixed(1)}px short of the search field (< 24)`);
  return out;
}

/** The fold undone: the pill drawn whole whatever the fit decided (F1's mutation, re-pointed by v11.1 fix C). */
const PILL_UNFOLD = `.ws-pagebar .ws-pageslot[data-fold] .pck-pill, .ws-pagebar .ws-pageslot[data-fold] .pck-pill .pck-pt { position: static !important; visibility: visible !important; }`;
/** The folded looks forced on whatever the fit decided (F3's "force the fold on"; F4's "latch the fold"). */
const FORCE_FOLD = `.ws-pagebar .ws-sfield { width: 38px !important; padding: 0 !important; gap: 0 !important; justify-content: center !important; }
  .ws-pagebar .ws-sfield .ws-sfield-l, .ws-pagebar .ws-sfield .ws-sfield-k { display: none !important; }
  .ws-pagebar .pck-pill { width: 38px !important; height: 38px !important; padding: 0 !important; gap: 0 !important; justify-content: center !important; }
  .ws-pagebar .pck-pill .pck-pt, .ws-pagebar .pck-pill .pck-pn { display: none !important; }`;
/** v11.1: the pill forced to its ring and count (its label gone), whatever the fit decided */
const FORCE_PILL_FOLD = `.ws-pagebar .pck-pill .pck-pt { display: none !important; }`;

/** F1 (re-pointed by Versions v11.1 fix C): at 1100 with the rail six named Materials tabs cannot fit beside even the
 *  folded field (measured: 868px of named tabs against 697px of room, on the tip before fix C too — "every tab whole" was
 *  already red), so the bar must give up all it may before a tab loses its name: search folded, the pill hidden, and
 *  nothing it draws over a tab. */
async function f1Problems(page: Page): Promise<string[]> {
  const b = await readBar(page);
  const out: string[] = [];
  if (!b.pill && !b.pillHidden) return ["no guide pill in the bar"];
  if (!searchFolded(b)) out.push(`search is not folded (${b.search?.w.toFixed(1)}px)`);
  if (!pillHidden(b)) out.push(`the pill is drawn (${b.pill?.w.toFixed(1)}px) while a tab has lost its name`);
  out.push(...clearOfTabs(b));
  return out;
}

test("ST2.1-F1 · on Versions at 1100 with the rail search folds, the pill hides, and nothing overlaps a tab", async ({ page }) => {
  test.setTimeout(180_000);
  await sidebarMode(page, "rail");
  await openRoute(page, VERSIONS, NARROW);
  const b = await readBar(page);
  console.log(`[ST2.1-F1] ${JSON.stringify(b)}`);
  const red = await proveLock(page, "F1", f1Problems, PILL_UNFOLD);
  console.log(`[ST2.1-F1] red ${JSON.stringify(red)}`);
});

/** F2/F3 state: which of the two is folded at the current width. */
const state = (b: BarRead) => `${searchOpen(b) ? "S" : searchFolded(b) ? "s" : "?"}${pillOpen(b) ? "P" : pillFolded(b) ? "p" : pillHidden(b) ? "-" : "?"}`;

test("ST2.1-F2 · where folding search alone makes room, the pill keeps its label", async ({ page }) => {
  test.setTimeout(240_000);
  await sidebarMode(page, "rail");
  await openRoute(page, VERSIONS, WIDE);
  /* find it: step down from 1512 until search folds; the first such width is where the fold of search alone suffices */
  let w2 = 0;
  const seen: string[] = [];
  for (let w = 1512; w >= 1100; w -= 4) {
    await resize(page, w, 800);
    const b = await readBar(page);
    seen.push(`${w}:${state(b)}`);
    if (searchFolded(b) && pillOpen(b)) { w2 = w; break; }
    if (!searchOpen(b)) break;
  }
  console.log(`[ST2.1-F2] sweep ${seen.slice(-6).join(" ")} → width ${w2}`);
  expect(w2, "a width where folding search alone makes room").toBeGreaterThan(0);
  const problems = async (p: Page) => {
    const b = await readBar(p);
    const out: string[] = [];
    if (!b.pill) return ["no guide pill"];
    if (!searchFolded(b)) out.push(`search is not folded at ${w2} (${b.search?.w.toFixed(1)}px)`);
    if (!pillOpen(b)) out.push(`the pill is folded at ${w2} (${b.pill.w.toFixed(1)}px)`);
    out.push(...tabsWhole(b));
    return out;
  };
  /* the pill folded before search: the field's look restored, the pill's folded look forced */
  const red = await proveLock(page, `F2 at ${w2}`, problems, `.ws-pagebar .ws-sfield[data-fold] { width: 168px !important; padding: 0 12px !important; gap: 10px !important; }
    .ws-pagebar .ws-sfield[data-fold] .ws-sfield-l, .ws-pagebar .ws-sfield[data-fold] .ws-sfield-k { display: inline !important; }
    .ws-pagebar .pck-pill { width: 38px !important; height: 38px !important; padding: 0 !important; gap: 0 !important; }
    .ws-pagebar .pck-pill .pck-pt, .ws-pagebar .pck-pill .pck-pn { display: none !important; }`);
  console.log(`[ST2.1-F2] width ${w2} · red ${JSON.stringify(red)}`);
});

/* F3 (re-pointed by Versions v11.1 fix C). Measured at 1512 × 900 on Versions, rail: the six named tabs end 24px clear of
   the pill only once search folds (the pill stands LEFT of the field, which the fit used to miss, drawing the pill over
   Packages); pinned, the pill hides (pinned was already red on the tip before fix C: both folded, F3's old reading). */
test("ST2.1-F3 · at 1512 × 900 on Versions, rail: search folds for the pill, which keeps its label; pinned: the pill hides; nothing overlaps a tab", async ({ page }) => {
  test.setTimeout(180_000);
  for (const mode of ["rail", "pinned"] as const) {
    await sidebarMode(page, mode);
    await openRoute(page, VERSIONS, WIDE);
    const problems = async (p: Page) => {
      const b = await readBar(p);
      const out: string[] = [];
      if (!b.pill && !b.pillHidden) return ["no guide pill"];
      if (mode === "rail") {
        if (!searchFolded(b)) out.push(`search is ${searchOpen(b) ? "open" : "?"} (${b.search?.w.toFixed(1)}px)`);
        if (!pillOpen(b)) out.push(`the pill is ${pillHidden(b) ? "hidden" : `${b.pill?.w.toFixed(1)}px without its label`}`);
        out.push(...tabsWhole(b));
      } else if (!pillHidden(b)) out.push(`pinned: the pill is drawn (${b.pill?.w.toFixed(1)}px)`);
      out.push(...clearOfTabs(b));
      return out;
    };
    console.log(`[ST2.1-F3 ${mode}] ${state(await readBar(page))} · red ${JSON.stringify(await proveLock(page, `F3 ${mode}`, problems, mode === "rail" ? FORCE_PILL_FOLD : PILL_UNFOLD))}`);
  }
});

/** F4 (re-pointed by Versions v11.1 fix C): from 1100 to 1512 in steps, the pill comes back first, then its label, then
 *  the field; the middle rung (the ring and "{n} of {N}", no label) is seen on the way; at 1512 the pill is named. Never
 *  the field open while the pill is folded or hidden, and nothing over a tab at any step. */
async function f4Problems(page: Page): Promise<string[]> {
  await resize(page, 1100, 800);
  const start = await readBar(page);
  const out: string[] = [];
  if (!start.pill && !start.pillHidden) return ["no guide pill"];
  if (!(searchFolded(start) && pillHidden(start))) out.push(`at 1100 the bar is ${state(start)}, not search folded and the pill hidden`);
  let pillBack = 0, labelBack = 0, searchBack = 0, rung = 0;
  for (let w = 1100; w <= 1512; w += 6) {
    await resize(page, w, 800);
    const b = await readBar(page);
    if (!pillBack && b.pill) pillBack = w;
    if (!rung && pillFolded(b)) rung = w;
    if (!labelBack && pillOpen(b)) labelBack = w;
    if (!searchBack && searchOpen(b)) searchBack = w;
    if (searchOpen(b) && !pillOpen(b)) out.push(`at ${w} search is open while the pill is ${state(b)}`);
    const c = clearOfTabs(b);
    if (c.length) out.push(`at ${w}: ${c.join("; ")}`);
  }
  await resize(page, 1512, 900);
  const end = await readBar(page);
  if (!pillOpen(end)) out.push(`at 1512 the pill is ${state(end)}, not named`);
  if (!rung) out.push("the ring-and-count rung was never seen");
  if (pillBack && labelBack && pillBack > labelBack) out.push(`the label came back (${labelBack}) before the pill (${pillBack})`);
  if (labelBack && searchBack && labelBack > searchBack) out.push(`the field came back (${searchBack}) before the label (${labelBack})`);
  if (!out.length) console.log(`[ST2.1-F4] the pill back at ${pillBack} (ring and count), its label at ${labelBack}, the field at ${searchBack || "beyond 1512"}`);
  return out;
}
test("ST2.1-F4 · widening from 1100 to 1512 brings back the pill, then its label, then search's field", async ({ page }) => {
  test.setTimeout(300_000);
  await sidebarMode(page, "rail");
  await openRoute(page, VERSIONS, NARROW);
  console.log(`[ST2.1-F4] red ${JSON.stringify(await proveLock(page, "F4", f4Problems, FORCE_FOLD))}`);
});

/* ════════════════════════════════════ the sign-in frame ════════════════════════════════════ */

async function openFrame(page: Page, mode: "signup" | "signin", size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.goto(`/#/onb-lab?s=${mode}`, { waitUntil: "load" });
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("[data-setup-frame]");
  await page.evaluate(() => (document as Document).fonts.ready);
  await page.waitForTimeout(900);
  const v = page.viewportSize()!;
  await page.mouse.move(v.width - 20, v.height - 20);
}
/** The frame's tabs as a reader sees them: every visible tab-like element in the tab row, with its words and box. */
async function frameTabs(page: Page) {
  return page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getBoundingClientRect().width > 0;
    const row = [...document.querySelectorAll<HTMLElement>('.sf [data-sf="tabs"]')].find(vis);
    if (!row) return [];
    return [...row.querySelectorAll<HTMLElement>("[data-tab], .ws-ftab, .ws-ftnm, [data-sib]")].filter(vis).map((t) => {
      const r = t.getBoundingClientRect();
      return { sel: t.dataset.tab !== undefined ? "tab" : t.className.split(" ")[0], text: (t.textContent ?? "").replace(/\s+/g, " ").trim(),
        cur: t.getAttribute("aria-current") === "page" || t.classList.contains("is-cur"), x: +r.left.toFixed(2), y: +r.top.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) };
    });
  });
}
const ORDER = ["Create account", "Sign in"];
async function clickTab(page: Page, text: string) {
  const row = page.locator('.sf [data-sf="tabs"]').filter({ visible: true }).first();
  await row.locator("[data-tab]").filter({ hasText: text }).first().click();
  await page.waitForTimeout(900);
  const v = page.viewportSize()!;
  await page.mouse.move(v.width - 20, v.height - 20);
}

/** G1: both modes, DOM and visual order "Create account", "Sign in"; switching moves no tab by more than 0.5. */
async function g1Problems(page: Page): Promise<string[]> {
  const out: string[] = [];
  /* ⚠️ NO RELOAD HERE: the frame is opened once by the test, and a reload would drop the mutation's stylesheet. Mode is
     switched the way a person switches it, by the tab. */
  if ((await frameTabs(page)).some((x) => x.sel === "tab" && x.cur && x.text === "Sign in")) await clickTab(page, "Create account");
  const read = async (label: string) => {
    const t = (await frameTabs(page)).filter((x) => x.sel === "tab");
    const dom = t.map((x) => x.text);
    const vis = [...t].sort((a, b) => a.x - b.x).map((x) => x.text);
    if (dom.join("|") !== ORDER.join("|")) out.push(`${label}: DOM order ${JSON.stringify(dom)}`);
    if (vis.join("|") !== ORDER.join("|")) out.push(`${label}: visual order ${JSON.stringify(vis)}`);
    return t;
  };
  const a = await read("Create account current");
  if (a.length !== 2) return [...out, `${a.length} tabs in the frame`];
  if (!a.find((x) => x.text === "Create account")?.cur) out.push("Create account is not marked current on the sign-up screen");
  await clickTab(page, "Sign in");
  const b = await read("Sign in current");
  if (!b.find((x) => x.text === "Sign in")?.cur) out.push("Sign in is not current after switching");
  for (const t of a) {
    const u = b.find((x) => x.text === t.text);
    if (!u) { out.push(`${t.text} is gone after switching`); continue; }
    if (Math.abs(u.x - t.x) > 0.5 || Math.abs(u.w - t.w) > 0.5) out.push(`${t.text} moved: x ${t.x}→${u.x}, w ${t.w}→${u.w}`);
  }
  await clickTab(page, "Create account");
  return out;
}
test("ST2.1-G1 · the desktop sign-in frame keeps Create account, Sign in in both modes, and switching moves no tab", async ({ page }) => {
  test.setTimeout(180_000);
  await openFrame(page, "signup", WIDE);
  /* current-first restored, as far as a stylesheet can: the row reversed, so the current tab is always drawn... first
     in one mode, and the other mode's order flips — the visual half of the old behaviour */
  const red = await proveLock(page, "G1", g1Problems, `.sf [data-sf="tabs"] [data-shell="tabs"] { flex-direction: row-reverse !important; }`);
  console.log(`[ST2.1-G1] red ${JSON.stringify(red)}`);
});

/** G2: with Sign in current, outside both bottom corners: the sheet's fill at the corner, the ink 8px up. */
async function g2Problems(page: Page): Promise<string[]> {
  const out: string[] = [];
  const t = (await frameTabs(page)).filter((x) => x.sel === "tab");
  const si = t.find((x) => x.text === "Sign in");
  if (!si || !si.cur) return ["Sign in is not the current tab"];
  const info = await page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getBoundingClientRect().width > 0;
    const cur = [...document.querySelectorAll<HTMLElement>('.sf [data-sf="tabs"] [data-tab].is-cur')].find(vis);
    return { sheet: cur ? getComputedStyle(cur).backgroundColor : "", ink: getComputedStyle(document.documentElement).getPropertyValue("--ink-shell") };
  });
  const sheet = parseRgb(info.sheet);
  if (!sheet) return [`the current tab paints ${info.sheet}`];
  const ink = hexToRgb(info.ink);
  const bottom = si.y + si.h;
  for (const [side, x] of [["left", si.x - 3], ["right", si.x + si.w + 3]] as const) {
    const corner = await pixel(page, x, bottom - 2);
    const up = await pixel(page, x, bottom - 10);
    if (!near(corner, sheet)) out.push(`${side}: at the corner ${fmt(corner)}, not the sheet ${fmt(sheet)}`);
    if (!near(up, ink)) out.push(`${side}: 8px up ${fmt(up)}, not the ink ${fmt(ink)}`);
  }
  return out;
}
test("ST2.1-G2 · with Sign in current it curves into the sheet on both sides", async ({ page }) => {
  test.setTimeout(120_000);
  await openFrame(page, "signin", WIDE);
  const red = await proveLock(page, "G2", g2Problems, `.sf .ws-fttab .ws-ftfl-l { display: none !important; }`);
  console.log(`[ST2.1-G2] red ${JSON.stringify(red)}`);
});

/** G3: at 390 × 844, the phone's tabs as the baseline recorded them, in both modes. */
const PHONE = { width: 390, height: 844 };
async function phoneTabs(page: Page) {
  const out: Record<string, unknown> = {};
  for (const mode of ["signup", "signin"] as const) {
    await openFrame(page, mode, PHONE);
    out[mode] = await frameTabs(page);
  }
  return out;
}
/* ⚠️ G3'S MUTATION IS A BUILD, NOT A STYLESHEET. On a phone the account frame draws only the current tab (the other one
   and the group label are hidden, onboarding.css), so "the fixed order applied on phones" means the phone drawing the
   desktop's fixed pair — a code change. ST21_G3_MUTANT=1 runs this lock against such a build (SetupFrame's phone branch
   given the TabStrip with ACCOUNT_TABS, made in the measurement worktree and reverted) and expects it RED. */
const G3_MUTANT = process.env.ST21_G3_MUTANT === "1";
test("ST2.1-G3 · on a phone the sign-in frame's tabs are the baseline's", async ({ page }) => {
  test.skip(!!BASELINE, "baseline run");
  test.setTimeout(120_000);
  const base = JSON.parse(fs.readFileSync(G3_FILE, "utf8"));
  const now = await phoneTabs(page);
  const out: string[] = [];
  for (const mode of ["signup", "signin"]) {
    const a = JSON.stringify(base[mode]); const b = JSON.stringify(now[mode]);
    if (!Array.isArray(base[mode]) || (base[mode] as unknown[]).length === 0) out.push(`the baseline has no ${mode} tabs`);
    if (a !== b) out.push(`${mode}: ${b} ≠ baseline ${a}`);
  }
  if (G3_MUTANT) {
    console.log(`[ST2.1-G3 mutant] red ${JSON.stringify(out).slice(0, 600)}`);
    expect(out.length, "G3 must see the fixed order applied on phones").toBeGreaterThan(0);
  } else {
    expect(out, "G3 on the clean page").toEqual([]);
  }
});

/* ════════════════════════════════════ baseline and shots ════════════════════════════════════ */

test("ST2.1 baseline · the phone tabs and the before shots", async ({ page }) => {
  test.skip(!BASELINE, "ST21_BASELINE not set");
  test.setTimeout(240_000);
  fs.mkdirSync(G3_FILE.replace(/\/[^/]+$/, ""), { recursive: true });
  const tabs = await phoneTabs(page);
  fs.writeFileSync(BASELINE, JSON.stringify(tabs, null, 2) + "\n");
  console.log(`[ST2.1 baseline] ${JSON.stringify(tabs)}`);
});

test("ST2.1 shots", async ({ page }) => {
  test.skip(!SHOTS, "ST21_SHOTS not set");
  test.setTimeout(300_000);
  fs.mkdirSync(SHOTS, { recursive: true });
  const barTop = async () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".ws-pagebar")].find((e) => e.getBoundingClientRect().width > 0)?.getBoundingClientRect().top ?? 0);
  await sidebarMode(page, "rail");
  await openRoute(page, VERSIONS, NARROW);
  await page.screenshot({ path: `${SHOTS}/versions-1100-rail.png`, clip: { x: 0, y: Math.max(0, (await barTop()) - 4), width: 1100, height: 130 } });
  for (const mode of ["signup", "signin"] as const) {
    await openFrame(page, mode, WIDE);
    await page.screenshot({ path: `${SHOTS}/frame-${mode}-1512.png`, clip: { x: 0, y: Math.max(0, (await barTop()) - 4), width: 900, height: 140 } });
    await openFrame(page, mode, PHONE);
    await page.screenshot({ path: `${SHOTS}/frame-${mode}-390.png`, clip: { x: 0, y: 0, width: 390, height: 220 } });
  }
  if (!BASELINE) {
    /* for Nick: the five Materials tabs at 1100 with the sidebar pinned (1100 is the narrowest width that pins) */
    await sidebarMode(page, "pinned");
    for (const route of ["/materials/letters", "/queries/packages", "/manuscripts/comps", "/manuscripts/versions", "/manuscripts"]) {
      await openRoute(page, route, NARROW);
      const b = await readBar(page);
      console.log(`[ST2.1 pinned 1100] ${route}: ${state(b)} · ${b.tabs.map((t) => `${t.id}:${t.mode}`).join(" ")}`);
      await page.screenshot({ path: `${SHOTS}/pinned-1100${route.replace(/\//g, "_")}.png`, clip: { x: 0, y: Math.max(0, (await barTop()) - 4), width: 1100, height: 130 } });
    }
  }
});
