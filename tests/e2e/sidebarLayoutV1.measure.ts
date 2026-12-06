/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sidebar layout v1 (28 Nov; ref design-refs/sidebar-layout-v1/) — the SBL1 locks, measured in a browser.
 * Report: reports/sidebar-layout-v1/REPORT.md.
 *
 * Run on the emulators: `npm run e2e:emu -- tests/e2e/sidebarLayoutV1.measure.ts --project=measure --workers=1`.
 *
 *   SBL1_SHOTS=<dir>   write the report's screenshots there.
 *   SBL1_MUTATE=all    each lock injects its OWN mutation into the page before measuring, so every lock listed in
 *                      MUTATIONS must go red in one run (the mutation proofs: A1 A2 A3 A4 B2 D1 D2). The mutations that
 *                      need code (A5/B1/C1 restore the selector or the spine; E1 fires the shortcut in inputs) were
 *                      proved red on the pre-change line instead: see the report.
 *
 * ⚠️ EVERY SELECTOR BELOW ALSO RESOLVES ON THE PRE-CHANGE LINE (the class names are kept), so the red run read real
 * numbers rather than "missing".
 */
import { test, expect, type Page } from "@playwright/test";
import * as fs from "node:fs";
import * as path from "node:path";
import { openRoute } from "./measure";

const WIDE = { width: 1512, height: 982 };
const SHORT = { width: 1280, height: 800 };
const SIZES: [string, { width: number; height: number }][] = [["1512", WIDE], ["1280", SHORT]];
const SHOTS = process.env.SBL1_SHOTS ?? "";
const MUTATE = process.env.SBL1_MUTATE ?? "";
const MENU = '[data-shell="rail-menu"]';
/** §0.6: the first content sits this far under the sheet's top on the Dashboard, Queries and the Contact list. */
const FIRST_CONTENT = 28;

const MUTATIONS: Record<string, string> = {
  /* the nav back at 2px from the top */
  A1: ".wsr .wsr-navwrap, .ws-pin .ws-navwrap { margin-top: calc(2px - var(--sbl-top-h)) !important; }",
  /* 28 off the nav's top margin */
  A2: ".wsr .wsr-navwrap { margin-top: -8px !important; } .ws-pin .ws-navwrap { margin-top: 0 !important; }",
  /* the expanded rows at 8px left padding */
  A3: ".ws-panel .ws-pin .ws-nav .ws-ni { padding-left: 8px !important; }",
  /* the headings 9px left */
  A4: ".ws-panel .ws-pin .ws-glabel { margin-left: 47px !important; }",
  /* the list's overflow removed */
  B2: ".wsr-nav, .ws-pin .ws-nav { overflow: visible !important; }",
  /* ⚠️ "anchor to the item's own width" cannot show here — the rail's items ARE its width (80px) — so the panel is
     moved off its anchor by the same 4px instead (reported) */
  D2: "[data-shell='rail-menu'], [data-shell='ms-panel'] { margin-left: 4px !important; }",
};
const mutating = (id: string) => MUTATE === "all" || MUTATE === id;

async function sidebarMode(page: Page, mode: "rail" | "pinned") {
  await page.addInitScript((m) => {
    try {
      localStorage.setItem("scriptally:sidebar-collapsed", m === "rail" ? "1" : "0");
      localStorage.setItem("scriptally:sidebar-pinned", m === "pinned" ? "1" : "0");
    } catch { /* first visit */ }
  }, mode);
}
async function park(page: Page) { await page.mouse.move(900, 600); await page.waitForTimeout(350); }
async function open(page: Page, route: string, vp: { width: number; height: number }, lock = "") {
  await openRoute(page, route, vp);
  if (lock && mutating(lock) && MUTATIONS[lock]) await page.addStyleTag({ content: MUTATIONS[lock] });
  await park(page);
}
/** The full sidebar, floating. ⌘\ / Ctrl+\ with focus on the page (both lines bind it). */
async function expand(page: Page) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+Backslash");
  await page.waitForTimeout(500);
  expect(await page.locator(".ws-panel").getAttribute("data-sidebar")).toBe("float");
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

interface Box { l: number; t: number; w: number; h: number; cx: number; cy: number; b: number }
interface Layer {
  state: "rail" | "expanded";
  axis: number; railRight: number;
  barBottom: number; searchCy: number; sheetTop: number;
  hawk: Box | null; dash: Box | null; ms: Box | null; fb: Box | null; me: Box | null; rule: Box | null;
  icons: { name: string; cx: number }[];
  labels: { name: string; x: number }[];
  /** leaf boxes lying (partly) in the top-bar strip that are not the hawk, wordmark, pin or close */
  stripIntruders: string[];
  /** DOM order and top of the nav, the hairline, the manuscript, Feedback and the account */
  order: { name: string; top: number }[];
  msAboveNav: boolean;
  navRows: { name: string; top: number; bottom: number }[];
  navClip: { top: number; bottom: number; scroll: boolean; overflow: string };
  fadeShown: boolean;
}

/** Everything a lock reads, from the layer that is showing. */
function readLayer(page: Page): Promise<Layer> {
  return page.evaluate(() => {
    const box = (e: Element | null | undefined): Box | null => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      return { l: r.left, t: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, b: r.bottom };
    };
    const shown = (e: Element) => {
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      for (let n: Element | null = e; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) return false;
      }
      return true;
    };
    const panel = document.querySelector<HTMLElement>(".ws-panel")!;
    const wide = panel.dataset.sidebar !== "rail";
    const root = wide ? panel.querySelector<HTMLElement>(".ws-pin")! : panel.querySelector<HTMLElement>(".wsr")!;
    const q = (sels: string[]) => { for (const s of sels) { const e = [...root.querySelectorAll(s)].find(shown); if (e) return e; } return null; };
    const rail = panel.querySelector<HTMLElement>(".wsr")!.getBoundingClientRect();
    const bar = document.querySelector<HTMLElement>(".ws-pagebar")!.getBoundingClientRect();
    const search = [...document.querySelectorAll<HTMLElement>(".ws-search")].find(shown)!.getBoundingClientRect();
    const win = (document.querySelector<HTMLElement>(".ws-winwrap") ?? document.querySelector<HTMLElement>(".ws-window"))!.getBoundingClientRect();
    const hawkEl = q(wide ? [".ws-bmark"] : [".wsr-home img", ".wsr-hawk img"]);
    const navEl = q(wide ? [".ws-nav"] : [".wsr-nav"]);
    const dashEl = q(wide ? [".ws-nav .ws-ni"] : ['.wsr-nav [data-go="workspace"]']);
    const msEl = q(['[data-sbl="ms"]', '[data-shell="switcher"]']);
    const fbEl = q(wide ? ['[data-sbl="fb"]', ".ws-fbk"] : ['[data-sbl="fb"]', ".wsr-fb"]);
    const meEl = q(wide ? ['[data-sbl="me"]', ".ws-pfrow"] : ['[data-sbl="me"]', ".wsr-foot"]);
    const ruleEl = q(['[data-sbl="rule"]']);
    const icons: { name: string; cx: number }[] = [];
    const add = (name: string, e: Element | null) => { const b = box(e); if (b) icons.push({ name, cx: b.cx }); };
    add("hawk", hawkEl);
    root.querySelectorAll(wide ? ".ws-nav .ws-ni" : ".wsr-nav .wsr-ni").forEach((r) => {
      if (!shown(r)) return;
      add(`nav:${r.getAttribute("aria-label")}`, r.querySelector(wide ? ".ws-ic svg" : ".wsr-ic"));
    });
    add("ms-tile", q(['[data-ms="tile"]', ".ms-spine", ".ws-ms-btn .wsr-init", ".ws-ms-cov"]));
    add("fb-icon", q(wide ? [".ws-fbb svg", ".ws-fbtn svg"] : [".wsr-fbi"]));
    add("avatar", q(wide ? [".ws-av"] : [".wsr-av"]));
    const textX = (e: Element) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const rs = [...range.getClientRects()].filter((r) => r.width > 0);
      return rs.length ? Math.min(...rs.map((r) => r.left)) : e.getBoundingClientRect().left;
    };
    const labels: { name: string; x: number }[] = [];
    if (wide) {
      root.querySelectorAll(".ws-nav .ws-lbl, .ws-nav .ws-glabel").forEach((e) => { if (shown(e)) labels.push({ name: (e.textContent ?? "").trim(), x: textX(e) }); });
    }
    /* the strip: leaf elements whose box reaches above the bar's bottom */
    const allowed = wide ? [".ws-logo"] : [".wsr-lgo", ".wsr-hawk"];
    const stripIntruders: string[] = [];
    root.querySelectorAll("*").forEach((e) => {
      if (e.childElementCount > 0 || !shown(e)) return;
      if (e.closest("svg") && e.tagName.toLowerCase() !== "svg") return;
      const r = e.getBoundingClientRect();
      if (r.top >= bar.bottom - 0.5) return;
      if (allowed.some((s) => e.closest(s))) return;
      stripIntruders.push(`${e.tagName.toLowerCase()}.${[...e.classList].join(".")}@${r.top.toFixed(1)}`);
    });
    const order: { name: string; top: number }[] = [];
    const all = [...root.querySelectorAll("*")];
    const idx = (e: Element | null) => (e ? all.indexOf(e) : -1);
    ([["nav", navEl], ["rule", ruleEl], ["ms", msEl], ["fb", fbEl], ["me", meEl]] as [string, Element | null][])
      .filter(([, e]) => e).sort((a, b) => idx(a[1]) - idx(b[1]))
      .forEach(([n, e]) => order.push({ name: n, top: box(e)!.t }));
    const msAboveNav = !!msEl && !!navEl && box(msEl)!.t < box(navEl)!.t;
    const scroller = navEl as HTMLElement | null;
    const clip = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: 0 };
    const navRows = [...root.querySelectorAll(wide ? ".ws-nav .ws-ni" : ".wsr-nav .wsr-ni")].filter(shown)
      .map((r) => { const b = r.getBoundingClientRect(); return { name: r.getAttribute("aria-label") ?? "", top: b.top, bottom: b.bottom }; });
    const fadeEl = root.querySelector<HTMLElement>('[data-fade-probe="sbl-fade"]');
    const fadeShown = !!fadeEl && shown(fadeEl);
    return {
      state: wide ? "expanded" : "rail",
      axis: rail.left + rail.width / 2, railRight: rail.right,
      barBottom: bar.bottom, searchCy: search.top + search.height / 2, sheetTop: win.top,
      hawk: box(hawkEl), dash: box(dashEl), ms: box(msEl), fb: box(fbEl), me: box(meEl), rule: box(ruleEl),
      icons, labels, stripIntruders, order, msAboveNav, navRows,
      navClip: { top: clip.top, bottom: clip.bottom, scroll: !!scroller && scroller.scrollHeight > scroller.clientHeight + 1, overflow: scroller ? getComputedStyle(scroller).overflowY : "" },
      fadeShown,
    } as Layer;
  });
}
const off = (a: number, b: number) => Math.abs(a - b) > 1;
const r1 = (n: number | undefined) => (n === undefined ? "—" : n.toFixed(1));

test.describe("sidebar layout v1 — §0 recon (logs only)", () => {
  test.beforeEach(async ({ page }) => { await sidebarMode(page, "rail"); });
  test("SBL1-R0 the shell's figures and each page's first-content offset", async ({ page }) => {
    for (const [name, vp] of SIZES) {
      for (const route of ["/dashboard", "/queries", "/agents"]) {
        await open(page, route, vp);
        const f = await page.evaluate(() => {
          const vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
          const rail = document.querySelector(".wsr")!.getBoundingClientRect();
          const bar = document.querySelector(".ws-pagebar")!.getBoundingClientRect();
          const win = document.querySelector(".ws-window")!.getBoundingClientRect();
          const wrap = document.querySelector(".ws-winwrap")!.getBoundingClientRect();
          const body = document.querySelector(".ws-wbody")!;
          const bodyR = body.getBoundingClientRect();
          /* the first painted box under the sheet's top: a background, a border or a shadow, 200px wide or more */
          const cands = [...body.querySelectorAll<HTMLElement>("*")].filter((e) => {
            if (!vis(e)) return false;
            const r = e.getBoundingClientRect();
            if (r.width < 200 || r.top < wrap.top - 1) return false;
            const cs = getComputedStyle(e);
            const painted = (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") || cs.borderTopWidth !== "0px" || cs.boxShadow !== "none";
            return painted;
          }).map((e) => ({ cls: `${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 3).join(".")}`, top: e.getBoundingClientRect().top }))
            .sort((a, b) => a.top - b.top).slice(0, 4);
          const cs = getComputedStyle(document.querySelector(".ws-wbody")!);
          const root = getComputedStyle(document.documentElement);
          return {
            rail: { w: rail.width }, bar: { top: bar.top, h: bar.height, bottom: bar.bottom },
            win: { top: win.top }, wrap: { top: wrap.top }, body: { top: bodyR.top, padTop: cs.paddingTop },
            tokens: { ctg: root.getPropertyValue("--content-top-gap"), ctgRest: root.getPropertyValue("--content-top-gap-rest"), shellSide: root.getPropertyValue("--shell-side-w") },
            first: cands,
          };
        });
        console.log(`[SBL1-R0] ${name} ${route}`, JSON.stringify(f));
      }
      await open(page, "/dashboard", vp);
      const railL = await readLayer(page);
      await expand(page);
      const exp = await page.evaluate(() => ({ pinW: document.querySelector(".ws-pin")!.getBoundingClientRect().width, panelW: document.querySelector(".ws-panel")!.getBoundingClientRect().width }));
      const expL = await readLayer(page);
      console.log(`[SBL1-R0] ${name} rail`, JSON.stringify(railL));
      console.log(`[SBL1-R0] ${name} expanded`, JSON.stringify({ ...exp, ...expL }));
    }
  });
});

test.describe("sidebar layout v1 — SBL1 locks", () => {
  test.beforeEach(async ({ page }) => { await sidebarMode(page, "rail"); });

  for (const [name, vp] of SIZES) {
    test(`SBL1-A1 ${name}: the hawk is level with Search, and the top strip holds only the hawk, wordmark, pin and close`, async ({ page }) => {
      await open(page, "/dashboard", vp, "A1");
      const probs: string[] = [];
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const L = await readLayer(page);
        console.log(`[SBL1-A1] ${name} ${st}`, JSON.stringify({ hawkCy: L.hawk?.cy, searchCy: L.searchCy, bar: L.barBottom, intruders: L.stripIntruders }));
        if (!L.hawk || off(L.hawk.cy, L.searchCy)) probs.push(`${st}: hawk centre ${r1(L.hawk?.cy)} vs search ${r1(L.searchCy)}`);
        if (L.stripIntruders.length) probs.push(`${st}: in the strip: ${L.stripIntruders.join(", ")}`);
      }
      expect(probs).toEqual([]);
    });

    test(`SBL1-A2 ${name}: the Dashboard row's top is the sheet's top + ${FIRST_CONTENT}, on the Dashboard and Queries`, async ({ page }) => {
      const probs: string[] = [];
      for (const route of ["/dashboard", "/queries"]) {
        await open(page, route, vp, "A2");
        for (const st of ["rail", "expanded"]) {
          if (st === "expanded") await expand(page);
          const L = await readLayer(page);
          const want = L.sheetTop + FIRST_CONTENT;
          console.log(`[SBL1-A2] ${name} ${route} ${st}`, JSON.stringify({ dash: L.dash?.t, sheetTop: L.sheetTop, want }));
          if (!L.dash || off(L.dash.t, want)) probs.push(`${route} ${st}: Dashboard row top ${r1(L.dash?.t)}, want ${r1(want)}`);
        }
      }
      expect(probs).toEqual([]);
    });

    test(`SBL1-A3 ${name}: the hawk, every nav icon, the tile, Feedback and the avatar sit on the icon axis`, async ({ page }) => {
      await open(page, "/dashboard", vp, "A3");
      const probs: string[] = [];
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const L = await readLayer(page);
        console.log(`[SBL1-A3] ${name} ${st} axis ${L.axis}`, JSON.stringify(L.icons.map((i) => `${i.name}:${i.cx.toFixed(1)}`)));
        for (const want of ["hawk", "ms-tile", "fb-icon", "avatar"]) if (!L.icons.some((i) => i.name === want)) probs.push(`${st}: no ${want}`);
        for (const i of L.icons) if (off(i.cx, L.axis)) probs.push(`${st}: ${i.name} centre ${i.cx.toFixed(1)}, axis ${L.axis}`);
      }
      expect(probs).toEqual([]);
    });

    test(`SBL1-A4 ${name}: every expanded label and group heading starts at one x`, async ({ page }) => {
      await open(page, "/dashboard", vp, "A4");
      await expand(page);
      const L = await readLayer(page);
      const x0 = L.labels[0]?.x ?? NaN;
      console.log(`[SBL1-A4] ${name}`, JSON.stringify(L.labels.map((l) => `${l.name}:${l.x.toFixed(1)}`)));
      expect(L.labels.length).toBeGreaterThan(10);
      expect(L.labels.filter((l) => off(l.x, x0)).map((l) => `${l.name} at ${l.x.toFixed(1)}, not ${x0.toFixed(1)}`)).toEqual([]);
    });

    test(`SBL1-A5 ${name}: nothing jumps between the rail and the expanded sidebar`, async ({ page }) => {
      await open(page, "/dashboard", vp);
      const a = await readLayer(page);
      await expand(page);
      const b = await readLayer(page);
      const probs: string[] = [];
      for (const k of ["hawk", "dash", "ms", "fb", "me"] as const) {
        const x = a[k], y = b[k];
        console.log(`[SBL1-A5] ${name} ${k}`, r1(x?.t), r1(y?.t), r1(x?.h), r1(y?.h));
        if (!x || !y || off(x.t, y.t)) probs.push(`${k}: rail ${r1(x?.t)} → expanded ${r1(y?.t)}`);
      }
      const hx = a.hawk && b.hawk ? Math.abs(a.hawk.cx - b.hawk.cx) : 99;
      if (hx > 1) probs.push(`hawk moves ${hx.toFixed(1)}px sideways`);
      expect(probs).toEqual([]);
    });

    /* manuscript foot v1 (6 Dec) rewrote this lock's order: Feedback, hairline, manuscript, account (MF-A1 holds the foot's own order) */
    test(`SBL1-B1 ${name}: both states read nav, Feedback, hairline, manuscript, account — nothing of the manuscript above the nav`, async ({ page }) => {
      await open(page, "/dashboard", vp);
      const probs: string[] = [];
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const L = await readLayer(page);
        console.log(`[SBL1-B1] ${name} ${st}`, JSON.stringify(L.order), "msAboveNav", L.msAboveNav);
        const names = L.order.map((o) => o.name);
        if (names.join(",") !== "nav,fb,rule,ms,me") probs.push(`${st}: DOM order ${names.join(",")}`);
        const tops = L.order.map((o) => o.top);
        if (tops.some((t, i) => i > 0 && t < tops[i - 1])) probs.push(`${st}: visual order ${L.order.map((o) => `${o.name}@${o.top.toFixed(0)}`).join(",")}`);
        if (L.msAboveNav) probs.push(`${st}: a manuscript control sits above the nav`);
      }
      expect(probs).toEqual([]);
    });

    test(`SBL1-B2 ${name}: the nav and the foot fit, and a cut list fades`, async ({ page }) => {
      await open(page, "/dashboard", vp, "B2");
      const probs: string[] = [];
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const L = await readLayer(page);
        /* manuscript foot v1: Feedback is the foot's first slot now */
        const footTop = Math.min(...[L.fb?.t, L.rule?.t, L.ms?.t].filter((t): t is number => t !== undefined));
        const lastRow = L.navRows[L.navRows.length - 1];
        console.log(`[SBL1-B2] ${name} ${st}`, JSON.stringify({ clip: L.navClip, footTop, lastRow, fade: L.fadeShown, rows: L.navRows.length }));
        if (!L.rule) probs.push(`${st}: no hairline`);
        if (L.navClip.bottom > footTop + 0.5) probs.push(`${st}: the list (to ${L.navClip.bottom.toFixed(1)}) runs under the foot (${footTop.toFixed(1)})`);
        /* a row that reaches past the list's foot must be clipped by it, never painted over the foot */
        const past = L.navRows.filter((r) => r.bottom > L.navClip.bottom + 0.5);
        if (past.length && L.navClip.overflow === "visible") probs.push(`${st}: ${past.length} row(s) reach past the list unclipped (overflow visible), over the foot`);
        if (name === "1512") {
          const cut = L.navRows.filter((r) => r.bottom > L.navClip.bottom + 0.5 || r.bottom > footTop + 0.5);
          if (cut.length) probs.push(`${st}: rows cut at 1512×982: ${cut.map((r) => r.name).join(", ")}`);
          if (L.navClip.scroll) probs.push(`${st}: the list scrolls at 1512×982`);
        } else if (L.navClip.scroll && !L.fadeShown) probs.push(`${st}: the list is cut and no fade shows`);
      }
      expect(probs).toEqual([]);
    });

    /* manuscript foot v1 (6 Dec): the tile is 36 in both states now (MF-B1 holds its look) */
    test(`SBL1-C1 ${name}: no spine; the tile is 36 on the rail and expanded, and both open the manuscript menu`, async ({ page }) => {
      await open(page, "/dashboard", vp);
      const probs: string[] = [];
      if (await page.locator(".ms-spine").count()) probs.push(`${await page.locator(".ms-spine").count()} spine node(s) render`);
      for (const st of ["rail", "expanded"]) {
        if (st === "expanded") await expand(page);
        const layer = st === "rail" ? ".wsr" : ".ws-pin";
        const tile = page.locator(`${layer} [data-ms="tile"]`);
        const tb = (await tile.count()) ? await tile.first().boundingBox({ timeout: 3000 }).catch(() => null) : null;
        const want = 36;
        console.log(`[SBL1-C1] ${name} ${st} tile`, JSON.stringify(tb));
        if (!tb || off(tb.width, want) || off(tb.height, want)) probs.push(`${st}: tile ${tb ? `${tb.width}×${tb.height}` : "missing"}, want ${want}`);
        if (st === "rail") {
          const lbl = await page.locator('.wsr [data-sbl="ms"] .wsr-lbl').evaluate((e) => ({ t: e.textContent, top: e.getBoundingClientRect().top })).catch(() => null);
          if (!lbl || lbl.t !== "Manuscript" || !tb || lbl.top < tb.y + tb.height) probs.push(`rail: label ${JSON.stringify(lbl)}`);
        }
        const btn = page.locator(`${layer} [data-sbl="ms"] button`).first();
        if (await btn.count()) {
          await btn.click({ timeout: 5000 });
          await page.waitForTimeout(350);
          /* both layers mount a switcher, so there are two portalled menus: count the open one */
          const menu = (await page.locator('.ws-ms-menu--port[data-open="true"]').count()) === 1;
          if (!menu) probs.push(`${st}: the click opened no manuscript menu`);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
          if (st === "expanded" && (await page.locator(".ws-panel").getAttribute("data-sidebar")) !== "float") await expand(page);
        } else probs.push(`${st}: no manuscript button`);
      }
      expect(probs).toEqual([]);
    });
  }

  test("SBL1-D1 1512: each place's panel lists its expanded group's rows; Dashboard none; travel keeps it; Esc refocuses", async ({ page }) => {
    await open(page, "/dashboard", WIDE);
    await expand(page);
    const groups = await page.evaluate(() => {
      const out: Record<string, string[]> = {};
      let cur = "";
      document.querySelectorAll(".ws-pin .ws-nav > *").forEach((e) => {
        if (e.classList.contains("ws-glabel")) { cur = (e.textContent ?? "").trim(); out[cur] = []; }
        else if (e.classList.contains("ws-ni") && cur) out[cur].push((e.querySelector(".ws-lbl")?.textContent ?? "").trim());
      });
      return out;
    });
    await page.keyboard.press("Control+Backslash");
    await page.waitForTimeout(500);
    await park(page);
    const probs: string[] = [];
    const ids: [string, string][] = [["queries", "Queries"], ["agents", "Agents"], ["materials", "Materials"], ["tasks", "Tasks"]];
    for (const [id, label] of ids) {
      const b = (await page.locator(`.wsr-nav [data-go="${id}"]`).boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(350);
      if (mutating("D1") && id === "materials") await page.evaluate(() => document.querySelector('[data-shell="rail-menu"] [data-go="m-ver"]')?.remove());
      const rows = await page.locator(`${MENU} [role="menuitem"] .rm-lbl`).allTextContents();
      console.log(`[SBL1-D1] ${id}`, JSON.stringify(rows), "expanded", JSON.stringify(groups[label]));
      if (JSON.stringify(rows.map((r) => r.trim())) !== JSON.stringify(groups[label])) probs.push(`${id}: panel ${JSON.stringify(rows)} ≠ group ${JSON.stringify(groups[label])}`);
      await park(page);
      await page.waitForTimeout(300);
    }
    const d = (await page.locator('.wsr-nav [data-go="workspace"]').boundingBox())!;
    await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2);
    await page.waitForTimeout(400);
    if (await page.locator(MENU).count()) probs.push("Dashboard opened a panel");
    await park(page);
    /* travel: a straight line from Materials into its panel, 250ms a step */
    const m = (await page.locator('.wsr-nav [data-go="materials"]').boundingBox())!;
    const y = m.y + m.height / 2;
    await page.mouse.move(m.x + m.width / 2, y);
    await page.waitForTimeout(350);
    const menu = await page.locator(MENU).boundingBox();
    if (!menu) probs.push("no Materials panel to travel into");
    else {
      for (let x = m.x + m.width / 2; x <= menu.x + 30; x += 4) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(250);
        if (!(await page.locator(MENU).count())) { probs.push(`closed at x=${x.toFixed(0)} on the way in`); break; }
      }
    }
    await park(page);
    await page.waitForTimeout(400);
    /* keyboard: focus opens, arrows move, Esc closes and refocuses */
    await page.locator('.wsr-nav [data-go="agents"]').focus();
    await page.waitForTimeout(250);
    if (!(await page.locator(MENU).count())) probs.push("focusing Agents opened no panel");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    if (await page.locator(MENU).count()) probs.push("Esc left the panel open");
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-go"));
    if (focused !== "agents") probs.push(`Esc left focus on ${focused}`);
    expect(probs).toEqual([]);
  });

  for (const [name, vp] of SIZES) {
    test(`SBL1-D2 ${name}: the panel is 4px right of the rail and 6px above the item; the manuscript panel opens upwards inside the window`, async ({ page }) => {
      await open(page, "/dashboard", vp, "D2");
      const probs: string[] = [];
      for (const id of ["queries", "materials"]) {
        const b = (await page.locator(`.wsr-nav [data-go="${id}"]`).boundingBox())!;
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.waitForTimeout(350);
        const g = await page.evaluate((id) => {
          const rail = document.querySelector(".wsr")!.getBoundingClientRect();
          const it = document.querySelector(`.wsr-nav [data-go="${id}"]`)!.getBoundingClientRect();
          const m = document.querySelector('[data-shell="rail-menu"]')?.getBoundingClientRect();
          return { railRight: rail.right, itemTop: it.top, menu: m ? { l: m.left, t: m.top, w: m.width, b: m.bottom } : null, vh: innerHeight };
        }, id);
        console.log(`[SBL1-D2] ${name} ${id}`, JSON.stringify(g));
        if (!g.menu) probs.push(`${id}: no panel`);
        else {
          if (off(g.menu.l, g.railRight + 4)) probs.push(`${id}: left ${g.menu.l.toFixed(1)}, want rail ${g.railRight} + 4`);
          if (g.menu.b <= g.vh - 8 && off(g.menu.t, g.itemTop - 6)) probs.push(`${id}: top ${g.menu.t.toFixed(1)}, want ${(g.itemTop - 6).toFixed(1)}`);
          if (g.menu.w < 214 - 0.5) probs.push(`${id}: ${g.menu.w}px wide`);
        }
        await shot(page, `03-rail-hover-${id}-${name}`);
        await park(page);
        await page.waitForTimeout(300);
      }
      const t = (await page.locator('.wsr [data-sbl="ms"] button, .wsr .ms-spine-btn').first().boundingBox())!;
      await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
      await page.waitForTimeout(400);
      const mg = await page.evaluate(() => {
        const p = [...document.querySelectorAll<HTMLElement>('[data-shell="ms-panel"], [data-ms="label"]')].find((e) => !e.hidden && e.getBoundingClientRect().height > 0);
        const it = document.querySelector('.wsr [data-sbl="ms"], .wsr .ms-shelfwrap')!.getBoundingClientRect();
        const rail = document.querySelector(".wsr")!.getBoundingClientRect();
        const r = p?.getBoundingClientRect();
        return { item: { t: it.top, b: it.bottom }, railRight: rail.right, panel: r ? { l: r.left, t: r.top, b: r.bottom } : null, vh: innerHeight, kind: p?.dataset.shell ?? p?.dataset.ms };
      });
      console.log(`[SBL1-D2] ${name} manuscript`, JSON.stringify(mg));
      await shot(page, `04-rail-hover-manuscript-${name}`);
      if (!mg.panel) probs.push("no manuscript panel");
      else {
        if (mg.kind !== "ms-panel") probs.push(`the manuscript hover is the ${mg.kind}, not the rail panel`);
        if (mg.panel.b > mg.vh || mg.panel.t < 0) probs.push("manuscript panel outside the window");
        /* upwards: its foot 6px below the slot's foot (the ref's), its top above the slot's top */
        if (mg.panel.t >= mg.item.t || mg.panel.b > mg.item.b + 6.5) probs.push(`manuscript panel does not open upwards (${mg.panel.t.toFixed(1)}–${mg.panel.b.toFixed(1)} against the slot's ${mg.item.t.toFixed(1)}–${mg.item.b.toFixed(1)})`);
        if (off(mg.panel.l, mg.railRight + 4)) probs.push(`manuscript panel left ${mg.panel.l.toFixed(1)}`);
      }
      expect(probs).toEqual([]);
    });
  }

  test("SBL1-E1 1512: the hawk shows the panel icon and tip, and opens; ⌘\\ toggles, not in Search; the pin is untouched", async ({ page }) => {
    await open(page, "/dashboard", WIDE);
    const probs: string[] = [];
    const pin0 = await page.evaluate(() => localStorage.getItem("scriptally:sidebar-pinned"));
    const hawk = page.locator(".wsr-lgo button").first();
    const hb = (await hawk.boundingBox())!;
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
    await page.waitForTimeout(500);
    const hov = await page.evaluate(() => {
      const icon = document.querySelector<HTMLElement>(".wsr-lgo [data-sbl='open-icon'], .wsr-lgo .wsr-tog");
      const tip = [...document.querySelectorAll<HTMLElement>(".dk-tip--rail[role='tooltip']")].find((t) => t.getBoundingClientRect().width > 0);
      return { iconOpacity: icon ? parseFloat(getComputedStyle(icon).opacity) : 0, tip: tip?.textContent ?? null };
    });
    console.log("[SBL1-E1] hover", JSON.stringify(hov));
    await shot(page, "05-rail-hover-hawk-1512");
    if (hov.iconOpacity < 0.9) probs.push(`panel icon opacity ${hov.iconOpacity}`);
    if (!/^Open sidebar\s*(⌘\\|Ctrl\+\\)$/.test((hov.tip ?? "").trim())) probs.push(`tooltip ${JSON.stringify(hov.tip)}`);
    await hawk.click({ timeout: 5000 }).catch((e) => probs.push(`hawk click: ${String(e).slice(0, 80)}`));
    await page.waitForTimeout(500);
    const m1 = await page.locator(".ws-panel").getAttribute("data-sidebar");
    if (m1 !== "float") probs.push(`hawk click left the sidebar ${m1}`);
    await page.keyboard.press("Control+Backslash");
    await page.waitForTimeout(400);
    if ((await page.locator(".ws-panel").getAttribute("data-sidebar")) !== "rail") probs.push("⌘\\ did not close it");
    await page.keyboard.press("Control+Backslash");
    await page.waitForTimeout(400);
    if ((await page.locator(".ws-panel").getAttribute("data-sidebar")) !== "float") probs.push("⌘\\ did not open it");
    await page.keyboard.press("Control+Backslash");
    await page.waitForTimeout(400);
    /* typing in Search: the shortcut stands down */
    const field = page.locator(".ws-search input, .ws-search").first();
    await field.click({ timeout: 5000 }).catch((e) => probs.push(`search click: ${String(e).slice(0, 80)}`));
    await page.waitForTimeout(400);
    const inField = await page.evaluate(() => { const a = document.activeElement; return !!a && !!a.closest("input, textarea, [contenteditable]"); });
    if (!inField) probs.push("no editable field took focus from Search");
    await page.keyboard.press("Control+Backslash");
    await page.waitForTimeout(400);
    if ((await page.locator(".ws-panel").getAttribute("data-sidebar")) !== "rail") probs.push("⌘\\ toggled while typing in Search");
    const pin1 = await page.evaluate(() => localStorage.getItem("scriptally:sidebar-pinned"));
    if (pin1 !== pin0) probs.push(`pin setting ${pin0} → ${pin1}`);
    expect(probs).toEqual([]);
  });

  /* the report's shots: 02 rail, 07 expanded, at both sizes, and the 1280 expanded list */
  test("SBL1-S shots", async ({ page }) => {
    test.skip(!SHOTS, "SBL1_SHOTS unset");
    for (const [name, vp] of SIZES) {
      await open(page, "/dashboard", vp);
      await shot(page, `02-rail-${name}`);
      await expand(page);
      await park(page);
      await shot(page, `07-expanded-${name}`);
      await page.keyboard.press("Control+Backslash");
      await page.waitForTimeout(400);
    }
  });
});
