/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MOV5 — Materials overview v5 (the list, the ranked sidebar, the blush line), on the emulator harness.
 *   npm run e2e:emu -- tests/e2e/materialsOverviewV5.measure.ts --project=measure --workers=1
 *
 * Up and running is the harness's seed-ms-1 (52 queries); day one is cv25-ms-empty (a manuscript, no queries).
 *   R  at 1288 and 1680: seven rows in order; Versions and Comparable titles indented with their elbow lines; list and
 *      sidebar tops level, 20px apart, the sidebar 372 wide; no sideways scroll; each row lands where it should (a
 *      Materials type's tab selected and its panel showing, its top in view — Materials tabs v1; it read the fold's
 *      `data-open` until then); Response rate lists nothing under five queries.
 *   N  at 1100: the sidebar beneath the list, at the list's width.
 *   D  day one: no sidebar, no blush line; the add links and the dashes.
 * EVERY CHECK IS SHOWN TO FAIL FIRST: each is a pure function of a reading, and each is also run once on a reading taken
 * from a page broken on purpose (a style or a DOM change in the page, undone after). A "sham" row must come back red.
 */
import { test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(900_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const DIR = resolve(REPO, "reports/materials-overview-v5");
mkdirSync(`${DIR}/shots`, { recursive: true });
const RUN_MS = "seed-ms-1";
const DAY_MS = "cv25-ms-empty";
const ORDER = ["manuscript", "versions", "letters", "comps", "synopsis", "extras", "packages"];
const SHELF: Record<string, string> = { letters: "letters", comps: "comps", synopsis: "synopses", extras: "supplementary" };
const PATH: Record<string, string> = { manuscript: "/manuscripts", versions: "/manuscripts/versions", packages: "/queries/packages" };

const out: Record<string, unknown> = {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
/** a sham: the same check on a broken reading must be red */
const sham = (lock: string, wouldPass: unknown, detail: unknown) => { rows.push({ lock: `SHAM ${lock} (must read red)`, ok: !wouldPass, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
test.afterAll(() => {
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MOV5] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

async function open(page: Page, ms: string, width: number, route = "/materials", height = 1000) {
  await page.addInitScript((m) => {
    try { localStorage.setItem("scriptally_active_manuscript_id", m as string); sessionStorage.setItem("sa.guide.autoOpened", "1"); } catch { /* */ }
  }, ms);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, route, { width, height });
  await page.locator('.mov [data-mov="list"]').first().waitFor({ state: "visible", timeout: 60_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1200);
}

/** every reading the checks use, from the visible Overview */
const read = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>(".mov")].find((e) => e.offsetParent) as HTMLElement;
  const box = (e: Element | null) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const list = root.querySelector('[data-mov="list"]');
  const side = root.querySelector('[data-mov="side"]');
  const rws = [...root.querySelectorAll<HTMLElement>('[data-mov="list"] [data-mov="row"]')].map((r) => {
    const be = getComputedStyle(r, "::before");
    return {
      k: r.dataset.k!, sub: r.classList.contains("sub"), icon: box(r.querySelector(".om-i")), box: box(r),
      elbow: be.content !== "none" && be.content !== "normal" ? { bl: be.borderLeftWidth, bb: be.borderBottomWidth, left: parseFloat(be.left), h: parseFloat(be.height) } : null,
      line: r.querySelector('[data-mov="row-line"]')?.textContent ?? "", add: !!r.querySelector('[data-mov="row-line"] u'),
      n: r.querySelector('[data-mov="row-n"]')?.textContent ?? null,
    };
  });
  let sc: HTMLElement | null = root.parentElement;
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  const sideRows = [...root.querySelectorAll<HTMLElement>('[data-mov="rank-row"]')].map((r) => ({ kind: r.dataset.kind, n: Number(r.dataset.n), v: r.querySelector(".os-v")?.textContent ?? "" }));
  return {
    list: box(list), side: box(side), blush: box(root.querySelector('[data-mov="blush"]')), rows: rws, sideRows,
    by: (side as HTMLElement | null)?.dataset.by ?? null, sideNone: root.querySelector('[data-mov="rank-none"]')?.textContent ?? null,
    hScroll: { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, stage: sc ? sc.scrollWidth - sc.clientWidth : 0, page: root.scrollWidth - root.clientWidth },
  };
});
type R = Awaited<ReturnType<typeof read>>;

/* ── the checks, pure ── */
const ok = {
  order: (r: R) => JSON.stringify(r.rows.map((x) => x.k)) === JSON.stringify(ORDER),
  tree: (r: R) => {
    const by = Object.fromEntries(r.rows.map((x) => [x.k, x]));
    const kid = (k: string, parent: string) => by[k]?.sub && by[k].elbow && /* 1.5px in the sheet; Chromium snaps a border to device pixels, so 1px at DPR 1 */
      ["1px", "1.5px"].includes(by[k].elbow.bl) && ["1px", "1.5px"].includes(by[k].elbow.bb)
      && by[k].icon!.l > by[parent].icon!.l + 20 && Math.abs((by[k].box!.l + by[k].elbow.left) - (by[parent].icon!.l + by[parent].icon!.w / 2)) <= 1.5
      /* the elbow starts 12px above its row, just under the parent's icon: the ref's own gap is 1.8px (measured in
         design-refs/materials-overview-v5 at 1288: Manuscript's icon ends at 619, Versions' elbow starts at 620.8) */
      && by[k].box!.t - 12 <= by[parent].icon!.b + 2;
    const rest = r.rows.filter((x) => x.k !== "versions" && x.k !== "comps").every((x) => !x.sub && !x.elbow);
    return kid("versions", "manuscript") && kid("comps", "letters") && rest;
  },
  level: (r: R) => !!r.side && !!r.list && Math.abs(r.side.t - r.list.t) <= 0.5,
  gap: (r: R) => !!r.side && !!r.list && Math.abs(r.side.l - r.list.r - 20) <= 0.5,
  width: (r: R) => !!r.side && Math.abs(r.side.w - 372) <= 0.5,
  noSideways: (r: R) => r.hScroll.doc <= 0 && r.hScroll.stage <= 0 && r.hScroll.page <= 0,
  beneath: (r: R) => !!r.side && !!r.list && r.side.t >= r.list.b && Math.abs(r.side.w - r.list.w) <= 0.5 && Math.abs(r.side.l - r.list.l) <= 0.5,
  rateFloor: (r: R) => r.by === "rate" && (r.sideRows.length > 0 || r.sideNone === "Nothing has gone out with five queries yet.") && r.sideRows.every((x) => x.n >= 5 && new RegExp(`of ${x.n} asked for more$`).test(x.v)),
  dayOne: (r: R) => !r.side && !r.blush && r.rows.length === 7 && r.rows.filter((x) => x.add).length > 0
    && r.rows.filter((x) => x.k !== "manuscript").every((x) => (x.n === "–") === x.add),
};

async function style(page: Page, css: string) { return page.evaluate((c) => { const s = document.createElement("style"); s.dataset.mov5 = "sham"; s.textContent = c; document.head.append(s); }, css); }
async function unstyle(page: Page) { await page.evaluate(() => document.querySelectorAll('style[data-mov5="sham"]').forEach((s) => s.remove())); }
async function shot(page: Page, name: string) {
  const b = await page.locator('.mov [data-mov="v5"]').first().boundingBox();
  if (b) await page.screenshot({ path: `${DIR}/shots/${name}.png`, clip: { x: Math.max(0, b.x - 24), y: Math.max(0, b.y - 24), width: b.width + 48, height: Math.min(b.height + 140, 1400) } });
}

test("R · up and running at 1288 and 1680", async ({ page }) => {
  for (const w of [1288, 1680]) {
    const k = `@${w}`;
    await open(page, RUN_MS, w);
    const r = await read(page);
    out[`run ${k}`] = r;
    await shot(page, `running-${w}`);
    check(`R seven rows in the stated order ${k}`, ok.order(r), r.rows.map((x) => x.k));
    check(`R Versions and Comparable titles indented, each with its elbow from its parent's icon ${k}`, ok.tree(r), r.rows.map((x) => [x.k, x.sub, x.elbow, x.icon?.l]));
    check(`R list and sidebar tops level ${k}`, ok.level(r), [r.list?.t, r.side?.t]);
    check(`R 20px between list and sidebar ${k}`, ok.gap(r), [r.list?.r, r.side?.l]);
    check(`R sidebar 372px wide ${k}`, ok.width(r), r.side?.w);
    check(`R no sideways scroll ${k}`, ok.noSideways(r), r.hScroll);
    check(`R Most sent by default, rows ordered by queries ${k}`, r.by === "sent" && r.sideRows.length <= 6 && r.sideRows.every((x, i, a) => !i || a[i - 1].n >= x.n), r.sideRows);
    check(`R the blush line under the list and sidebar ${k}`, !!r.blush && r.blush.t >= Math.max(r.list!.b, r.side!.b), [r.blush?.t, r.list?.b, r.side?.b]);

    /* Response rate */
    await page.locator('.mov [data-mov="rank-by"][data-by="rate"]').first().click();
    await page.waitForTimeout(300);
    const rr = await read(page);
    out[`rate ${k}`] = rr.sideRows;
    await shot(page, `rate-${w}`);
    check(`R Response rate lists nothing with fewer than five queries ${k}`, ok.rateFloor(rr), [rr.sideRows, rr.sideNone]);

    if (w === 1288) {
      /* the shams: each check on a page broken on purpose */
      await page.evaluate(() => {
        const l = document.querySelector<HTMLElement>('.mov [data-mov="side"] [data-mov="rank-row"]');
        if (l) l.dataset.n = "4";
      });
      sham("Response rate floor (a row reading 4 queries)", ok.rateFloor(await read(page)), "");
      await page.locator('.mov [data-mov="rank-by"][data-by="sent"]').first().click();
      await style(page, ".mov .mov5 { gap: 24px !important; }");
      sham("20px gap (gap made 24)", ok.gap(await read(page)), "");
      await unstyle(page);
      await style(page, ".mov .mov5 { grid-template-columns: minmax(0, 1fr) 380px !important; }");
      sham("372px sidebar (made 380)", ok.width(await read(page)), "");
      await unstyle(page);
      await style(page, ".mov .os { margin-top: 3px; }");
      sham("tops level (sidebar 3px down)", ok.level(await read(page)), "");
      await unstyle(page);
      await style(page, ".mov .om.sub::before { content: none; }");
      sham("elbow lines (removed)", ok.tree(await read(page)), "");
      await unstyle(page);
      await page.evaluate(() => { const n = document.querySelector('.mov [data-mov="list"]'); const a = n?.querySelector('[data-k="synopsis"]'); const b = n?.querySelector('[data-k="extras"]'); if (a && b) b.after(a); });
      sham("row order (Synopses moved after Supplementary)", ok.order(await read(page)), "");
      await style(page, ".mov .omn { min-width: 3000px; }");
      sham("no sideways scroll (the list made 3000 wide)", ok.noSideways(await read(page)), "");
      await unstyle(page);
    }

    /* each row lands where stated */
    for (const key of ORDER) {
      await open(page, RUN_MS, w);
      const row = page.locator(`.mov [data-mov="list"] [data-mov="row"][data-k="${key}"]`).first();
      const add = await row.locator('[data-mov="row-line"] u').count();
      /* every address the click goes through (the Materials page takes `?new=` off once it has read it) */
      await page.evaluate(() => {
        const w = window as unknown as { __navs: string[] }; w.__navs = [];
        for (const f of ["pushState", "replaceState"] as const) {
          const o = history[f].bind(history);
          history[f] = (d: unknown, t: string, u?: string | URL | null) => { if (u) w.__navs.push(String(u)); return o(d, t, u); };
        }
        addEventListener("hashchange", () => w.__navs.push(location.hash));
      });
      await row.click();
      await page.waitForTimeout(1800);
      const url = new URL(page.url());
      const at = url.hash.startsWith("#/") ? url.hash.slice(1) : url.pathname + url.hash;
      if (add) {
        const navs = await page.evaluate(() => (window as unknown as { __navs: string[] }).__navs);
        const want: Record<string, string> = { versions: "/manuscripts/versions?new=1", letters: "/materials/library?new=letters", comps: "/materials/library?new=comps",
          synopsis: "/materials/library?new=synopses", extras: "/materials/library?new=supplementary", packages: "/queries/packages?new=1" };
        check(`R ${key}: nothing saved, so its add journey opens (${want[key]}) ${k}`, navs.some((u) => u.endsWith(want[key])), navs);
        continue;
      }
      if (SHELF[key]) {
        const sh = await page.evaluate((s) => {
          const el = [...document.querySelectorAll<HTMLElement>(`[data-msh="shelf"][data-k="${s}"]`)].find((e) => e.offsetParent);
          if (!el) return null;
          let sc: HTMLElement | null = el.parentElement;
          while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
          const v = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
          const b = el.getBoundingClientRect();
          const tab = document.getElementById(el.getAttribute("aria-labelledby") ?? "");
          return { open: !el.hidden && el.dataset.sel === "1" && tab?.getAttribute("aria-selected") === "true" ? "1" : "0", top: b.top, vTop: v.top, vBottom: v.bottom };
        }, SHELF[key]);
        const landed = (p: string, s: typeof sh) => at.startsWith(`/materials/library#${p}`) && !!s && s.open === "1" && s.top >= s.vTop - 1 && s.top < s.vBottom - 40;
        check(`R ${key} → the Materials page, its shelf open and in view ${k}`, landed(SHELF[key], sh), { at, sh });
        if (w === 1288 && key === "letters") sham("shelf landing (expecting the synopses shelf)", landed("synopses", sh), { at });
      } else {
        check(`R ${key} → ${PATH[key]} ${k}`, at.split("?")[0] === PATH[key], at);
        if (w === 1288 && key === "manuscript") sham("row landing (expecting /queries)", at.split("?")[0] === "/queries", at);
      }
    }
  }
});

test("N · at 1100 the sidebar drops beneath the list", async ({ page }) => {
  await open(page, RUN_MS, 1100);
  const r = await read(page);
  out["run @1100"] = { list: r.list, side: r.side, hScroll: r.hScroll };
  await shot(page, "running-1100");
  check("N sidebar beneath the list, at its width @1100", ok.beneath(r), [r.list, r.side]);
  check("N no sideways scroll @1100", ok.noSideways(r), r.hScroll);
  await open(page, RUN_MS, 1288);
  sham("beneath (read at 1288, side by side)", ok.beneath(await read(page)), "");
});

test("D · day one", async ({ page }) => {
  for (const w of [1288, 1680]) {
    await open(page, DAY_MS, w);
    const r = await read(page);
    out[`day @${w}`] = r;
    await shot(page, `day-one-${w}`);
    check(`D no sidebar, no blush line; seven rows; every dash has its add link @${w}`, ok.dayOne(r), r.rows.map((x) => [x.k, x.n, x.add, x.line]));
    check(`D the list runs the full width @${w}`, !!r.list && Math.abs(r.list.w - (await page.evaluate(() => { const m = [...document.querySelectorAll<HTMLElement>(".mov [data-mov=\"v5\"]")].find((e) => e.offsetParent)!; return m.getBoundingClientRect().width; }))) <= 0.5, r.list?.w);
    check(`D seven rows in order @${w}`, ok.order(r), r.rows.map((x) => x.k));
  }
  await open(page, RUN_MS, 1288);
  sham("day one (read on the running page)", ok.dayOne(await read(page)), "");
});
