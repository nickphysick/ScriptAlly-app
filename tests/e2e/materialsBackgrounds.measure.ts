/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MBG1 — Materials backgrounds v1, on the emulator harness.
 *   npm run e2e:emu -- tests/e2e/materialsBackgrounds.measure.ts --project=measure --workers=1
 *
 *   S  Step 0, the survey (recorded, never failed): every workspace page at 1288 and 1680 — what paints the ground under
 *      the sheet's top-left (the first painted element under a point in the page's gutter), its colour, image, tile size
 *      and origin, the current tab's fill, the window's corners, the header's distance from the tab row, the foot, and
 *      whether the ground reaches the window's foot on a short page (the window made 2400 tall).
 *   G  the Materials group (Overview, The book, Versions, Submission packages) against the Materials page at 1100, 1288
 *      and 1680, with every page's content made transparent so only the ground is read:
 *        · three sampled points match Materials' (the same pixel, so the same colour AND the same pattern phase);
 *        · the pattern tile is identical: one 340 × 360 tile from the sheet's top-left, pixel for pixel;
 *        · no step down the column through the current tab into the sheet;
 *        · the top corners match (the window's radii and the ink in each corner);
 *        · the header's top edge sits the same distance below the tab row;
 *        · on a short page (2400 tall) the ground reaches the window's foot.
 * Readings go to reports/materials-backgrounds-v1/readings.json; the join, side by side with Materials, to shots/.
 * Set MBG1_ONLY=S or MBG1_ONLY=G to run one half.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { decode, encode } from "fast-png";
import { openRoute } from "./measure";
import { ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(900_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const DIR = resolve(REPO, "reports/materials-backgrounds-v1");
mkdirSync(`${DIR}/shots`, { recursive: true });
const ONLY = process.env.MBG1_ONLY ?? "";
const HEIGHT = 900;
const MS = "msv12-ms";
const out: Record<string, unknown> = existsSync(`${DIR}/readings.json`) ? (JSON.parse(readFileSync(`${DIR}/readings.json`, "utf8")).out ?? {}) : {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
test.afterAll(() => {
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MBG1] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

type View = { key: string; route: string; hdr?: string };
const GROUP: View[] = [
  { key: "materials", route: "/materials/library", hdr: '[data-pph="header"]' },
  { key: "overview", route: "/materials", hdr: ".wsnh-hd" },
  { key: "book", route: "/manuscripts", hdr: '[data-pph="header"]' },
  { key: "versions", route: "/manuscripts/versions", hdr: '[data-pph="header"]' },
  { key: "packages", route: "/queries/packages", hdr: ".pk68-top" },
];
const OTHERS: View[] = [
  { key: "dashboard", route: "/dashboard" },
  { key: "queryCentre", route: "/queries" },
  { key: "contacts", route: "/agents" },
  { key: "analytics", route: "/queries/analytics" },
  { key: "responses", route: "/queries/responses" },
  { key: "discover", route: "/agents/discover" },
  { key: "todo", route: "/todo" },
  { key: "corkboard", route: "/todo/corkboard" },
];

async function open(page: Page, v: View, width: number, height = HEIGHT) {
  await page.addInitScript((m) => {
    try { localStorage.setItem("scriptally_active_manuscript_id", m as string); sessionStorage.setItem("sa.guide.autoOpened", "1"); sessionStorage.removeItem("sa.dev.versionsFree"); } catch { /* */ }
  }, MS);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, v.route, { width, height });
  await page.locator(".ws-fttab.is-cur").first().waitFor({ state: "visible", timeout: 60_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(2500);
}

/** what paints the ground, read in the page (see the header) */
const survey = (page: Page, hdrSel = "") => page.evaluate((hdrSel) => {
  const q = (n: number) => Math.round(n * 10) / 10;
  const win = document.querySelector<HTMLElement>(".ws-window")!; const W = win.getBoundingClientRect();
  const tab = document.querySelector<HTMLElement>(".ws-fttab.is-cur")!; const T = tab.getBoundingClientRect();
  const painted = (e: Element) => { const c = getComputedStyle(e); return c.backgroundImage !== "none" || !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor); };
  const stack = document.elementsFromPoint(W.left + 10, W.top + 20).filter((e) => win.contains(e));
  const painter = (stack.find(painted) ?? win) as HTMLElement;
  const P = painter.getBoundingClientRect(), pc = getComputedStyle(painter);
  const chain: string[] = []; for (let e: HTMLElement | null = painter; e && e !== win.parentElement; e = e.parentElement) chain.push(`${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 4).join(".")}`);
  const scroller = painter.closest<HTMLElement>(".wpg-scroll") ?? document.getElementById("app-stage-scroll");
  const vis = (e: Element) => e.getBoundingClientRect().width > 0 && !e.closest("[data-stage-off]");
  const hdr = [...win.querySelectorAll<HTMLElement>(hdrSel || '[data-pph="header"], .wsnh, .qc1531-hd, .pk68-top, .pph, header, h1')].filter(vis).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0] ?? null;
  const foot = [...win.querySelectorAll<HTMLElement>('[data-probe="slim-footer"], [data-probe="app-footer"], footer')].filter(vis)[0] ?? null;
  const wc = getComputedStyle(win);
  return {
    painter: { chain: chain.slice(0, 5), bgColor: pc.backgroundColor, bgImage: pc.backgroundImage.replace(/data:[^)]*/g, "data:…").slice(0, 220), bgSize: pc.backgroundSize, bgPos: pc.backgroundPosition, bgRepeat: pc.backgroundRepeat,
      bgAttach: pc.backgroundAttachment, originX: q(P.left - W.left), originY: q(P.top - W.top), w: q(P.width), h: q(P.height), radius: pc.borderRadius, minHeight: pc.minHeight, padTop: pc.paddingTop, padBottom: pc.paddingBottom,
      bottomGap: q(W.bottom - P.bottom) },
    scroller: scroller ? { cls: [...scroller.classList].slice(0, 3).join("."), bg: getComputedStyle(scroller).backgroundColor, img: getComputedStyle(scroller).backgroundImage.slice(0, 80) } : null,
    window: { bg: wc.backgroundColor, radius: wc.borderRadius, top: q(W.top), left: q(W.left), w: q(W.width), h: q(W.height) },
    tab: { bg: getComputedStyle(tab).backgroundColor, radius: getComputedStyle(tab).borderRadius, top: q(T.top), bottom: q(T.bottom), overlap: q(T.bottom - W.top), shadow: getComputedStyle(tab).boxShadow,
      curves: [...tab.querySelectorAll("svg.ws-ftfl, svg.ws-ftfl-l")].map((s) => getComputedStyle(s).fill) },
    header: hdr ? { what: `${hdr.tagName.toLowerCase()}.${[...hdr.classList].slice(0, 2).join(".")}`, fromTabRow: q(hdr.getBoundingClientRect().top - W.top), left: q(hdr.getBoundingClientRect().left - W.left) } : null,
    foot: foot ? { what: foot.getAttribute("data-probe") ?? foot.className.toString().slice(0, 30), fromWinBottom: q(W.bottom - foot.getBoundingClientRect().bottom) } : null,
  };
}, hdrSel);

/** hide everything but the ground: every branch off the painter's ancestor chain, and the painter's own children */
const groundOnly = (page: Page) => page.evaluate(() => {
  const win = document.querySelector<HTMLElement>(".ws-window")!; const W = win.getBoundingClientRect();
  const painted = (e: Element) => { const c = getComputedStyle(e); return c.backgroundImage !== "none" || !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor); };
  const stack = document.elementsFromPoint(W.left + 10, W.top + 20).filter((e) => win.contains(e));
  const painter = (stack.find(painted) ?? win) as HTMLElement;
  const chain = new Set<Element>(); for (let e: Element | null = painter; e; e = e.parentElement) chain.add(e);
  const st = document.createElement("style"); st.id = "mbg1-ground"; document.head.appendChild(st);
  let n = 0;
  for (const anc of [...chain].filter((e) => win.contains(e) || e === win)) for (const kid of anc.children) if (!chain.has(kid)) { kid.setAttribute("data-mbg1-hide", ""); n++; }
  /* the navy header is drawn outside the root's own children on the Overview: hide it by name too */
  for (const e of win.querySelectorAll(".wsnh, .wsnh-hd, .qc1531-hd")) if (!chain.has(e)) { e.setAttribute("data-mbg1-hide", ""); n++; }
  st.textContent = "[data-mbg1-hide] { opacity: 0 !important; transition: none !important; box-shadow: none !important; }";
  /* every scroller from the painter up, to its top (the Overview's is the shell's stage, not a page grid) */
  const was: number[] = [];
  for (let e: HTMLElement | null = painter; e; e = e.parentElement) if (e.scrollTop) { was.push(e.scrollTop); e.scrollTop = 0; }
  return { n, was };
});

const px = (img: ReturnType<typeof decode>, x: number, y: number) => { const i = (Math.round(y) * img.width + Math.round(x)) * img.channels; return [img.data[i], img.data[i + 1], img.data[i + 2]] as number[]; };
const hex = (c: number[]) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
/** two colours within 2 of each other on every channel: the browser dithers the .45 wash by one unit, and Materials
 *  itself reads #f5f5f2 / #f5f5f3 / #f6f6f3 at one point from one width to the next */
const same = (a: string, b: string) => [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 2);

/** the window from 50px above its top (so the tab), as pixels; x and y are in window coordinates (y from the window top) */
async function grab(page: Page) {
  const W = await page.evaluate(() => { const r = document.querySelector(".ws-window")!.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const buf = await page.screenshot({ clip: { x: W.x, y: W.y - 50, width: W.w, height: W.h + 50 } });
  const img = decode(buf);
  return { W, img, buf, at: (x: number, y: number) => px(img, x, y + 50) };
}

/* ══ S — Step 0, every workspace page ══ */
if (ONLY !== "G") for (const w of [1288, 1680]) {
  test(`S step 0 @${w}`, async ({ page }) => {
    for (const v of [...GROUP, ...OTHERS]) {
      await open(page, v, w);
      const s = await survey(page, v.hdr);
      const g = await grab(page);
      const tabMid = (s.tab as { top: number }).top;
      const T = await page.evaluate(() => { const r = document.querySelector(".ws-fttab.is-cur")!.getBoundingClientRect(), W = document.querySelector(".ws-window")!.getBoundingClientRect(); return { x: r.left - W.left + 6, top: r.top - W.top }; });
      const join = [] as string[]; for (let y = Math.ceil(T.top + 8); y <= 10; y++) join.push(hex(g.at(T.x, y)));
      /* short page: the window 2400 tall, the ground read near its foot */
      await page.setViewportSize({ width: w, height: 2400 });
      await page.waitForTimeout(800);
      const tall = await survey(page);
      const g2 = await grab(page);
      const footPx = hex(g2.at(g2.W.w - 30, g2.W.h - 12));
      await page.setViewportSize({ width: w, height: HEIGHT });
      out[`S ${v.key} @${w}`] = { ...s, joinColumn: [...new Set(join)], cornerTL: hex(g.at(2, 2)), cornerTR: hex(g.at(g.W.w - 3, 2)), short: { painterBottomGap: tall.painter.bottomGap, winH: tall.window.h, footPixel: footPx, painterH: tall.painter.h } };
      void tabMid;
    }
    check(`S surveyed every page @${w}`, true, "");
  });
}

/* ══ G — the Materials group against the Materials page ══ */
if (ONLY !== "S") for (const w of [1100, 1288, 1680]) {
  test(`G the Materials group @${w}`, async ({ page }) => {
    const k = `@${w}`;
    const R: Record<string, { s: Awaited<ReturnType<typeof survey>>; img: ReturnType<typeof decode>; W: { w: number; h: number }; samples: string[]; join: string[]; tile: Buffer | null; corners: string[]; joinShot: Buffer; shortGap: number; shortFoot: string }> = {};
    for (const v of GROUP) {
      await open(page, v, w);
      const s = await survey(page, v.hdr);
      /* the join, as the page shows it, for the side-by-side */
      const T = await page.evaluate(() => { const r = document.querySelector(".ws-fttab.is-cur")!.getBoundingClientRect(), W = document.querySelector(".ws-window")!.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, wl: W.left, wt: W.top }; });
      const joinShot = await page.screenshot({ clip: { x: Math.max(0, T.wl), y: T.y - 12, width: Math.min(560, w - T.wl), height: 150 } });
      const hid = await groundOnly(page);
      await page.waitForTimeout(400);
      const g = await grab(page);
      writeFileSync(`${DIR}/shots/ground-${v.key}-${w}.png`, g.buf);
      const pts = [[40, 40], [g.W.w / 2, g.W.h / 2], [g.W.w - 40, g.W.h - 40]];
      /* 6px inside the tab's left edge: clear of its curve and of its label */
      const tx = T.x - T.wl + 6;
      const join: string[] = []; for (let y = Math.ceil(T.y - T.wt + 8); y <= 12; y++) join.push(hex(g.at(tx, y)));
      /* one tile from the painter's origin (or the sheet's top-left) — 340 × 360 */
      const ox = Math.max(0, Math.round(s.painter.originX)), oy = Math.max(0, Math.round(s.painter.originY));
      (out as Record<string, unknown>)[`hid ${v.key} ${k}`] = hid;
      R[v.key] = { s, img: g.img, W: g.W, samples: pts.map(([x, y]) => hex(g.at(x, y))), join, tile: null, corners: [hex(g.at(2, 2)), hex(g.at(g.W.w - 3, 2))], joinShot, shortGap: 0, shortFoot: "" };
      (R[v.key] as unknown as { tileAt: [number, number] }).tileAt = [ox, oy];
      await page.evaluate(() => { document.getElementById("mbg1-ground")?.remove(); document.querySelectorAll("[data-mbg1-hide]").forEach((e) => e.removeAttribute("data-mbg1-hide")); });
      /* short page */
      await page.setViewportSize({ width: w, height: 2400 });
      await page.waitForTimeout(800);
      const tall = await survey(page);
      const g2 = await grab(page);
      R[v.key].shortGap = tall.painter.bottomGap; R[v.key].shortFoot = hex(g2.at(g2.W.w - 30, g2.W.h - 12));
      await page.setViewportSize({ width: w, height: HEIGHT });
    }
    const M = R.materials;
    const tileDiff = (a: typeof M, b: typeof M) => {
      const [ax, ay] = (a as unknown as { tileAt: [number, number] }).tileAt, [bx, by] = (b as unknown as { tileAt: [number, number] }).tileAt;
      /* the SECOND row of tiles (y 360–720 from the origin: the same phase), under the page's content rather than its
         header — the Overview's navy header is not one of the root's children, so the ground-only pass leaves it drawn */
      let diff = 0, n = 0; const where: number[][] = [];
      for (let y = 360; y < 720; y += 2) for (let x = 0; x < 340; x += 2) {
        if (ay + y + 50 >= a.img.height || by + y + 50 >= b.img.height || ax + x >= a.img.width || bx + x >= b.img.width) continue;
        const p = px(a.img, ax + x, ay + y + 50), q2 = px(b.img, bx + x, by + y + 50); n++;
        if (Math.max(...p.map((c, i) => Math.abs(c - q2[i]))) > 2) { diff++; if (where.length < 6) where.push([x, y]); }
      }
      return { diff, n, where };
    };
    out[`G ${k}`] = Object.fromEntries(Object.entries(R).map(([key, r]) => [key, { painter: r.s.painter, tab: r.s.tab, header: r.s.header, window: r.s.window, samples: r.samples, join: [...new Set(r.join)], corners: r.corners, shortGap: r.shortGap, shortFoot: r.shortFoot }]));
    for (const v of GROUP.filter((x) => x.key !== "materials")) {
      const r = R[v.key];
      check(`G ${v.key}: three sampled points match Materials' ${k}`, r.samples.every((c, i) => same(c, M.samples[i])), { [v.key]: r.samples, materials: M.samples });
      check(`G ${v.key}: the same ground (colour, image, tile size) and origin ${k}`, r.s.painter.bgColor === M.s.painter.bgColor && r.s.painter.bgImage === M.s.painter.bgImage && r.s.painter.bgSize === M.s.painter.bgSize && r.s.painter.originX === M.s.painter.originX && r.s.painter.originY === M.s.painter.originY,
        { [v.key]: r.s.painter, materials: M.s.painter });
      const td = tileDiff(r, M);
      check(`G ${v.key}: the pattern tile is identical, pixel for pixel ${k}`, td.n > 1000 && td.diff === 0, td);
      check(`G ${v.key}: no step through the tab into the sheet, the tab the sheet's colour ${k}`, r.join.every((c) => same(c, r.join[0])) && same(r.join[0], M.join[0]) && r.s.tab.bg === M.s.tab.bg, { join: [...new Set(r.join)], materials: [...new Set(M.join)], tab: r.s.tab.bg });
      check(`G ${v.key}: the top corners match ${k}`, r.s.window.radius === M.s.window.radius && JSON.stringify(r.corners) === JSON.stringify(M.corners) && r.s.painter.radius === M.s.painter.radius, { [v.key]: [r.s.window.radius, r.corners, r.s.painter.radius], materials: [M.s.window.radius, M.corners, M.s.painter.radius] });
      check(`G ${v.key}: the header's top the same distance below the tab row ${k}`, r.s.header?.fromTabRow === M.s.header?.fromTabRow, { [v.key]: r.s.header, materials: M.s.header });
      check(`G ${v.key}: on a short page the ground reaches the window's foot ${k}`, r.shortGap <= 0.5 && same(r.shortFoot, M.shortFoot), { gap: r.shortGap, foot: r.shortFoot, materials: [M.shortGap, M.shortFoot] });
    }
    check(`G Materials itself reaches the foot on a short page ${k}`, M.shortGap <= 0.5, M.shortGap);
    /* the joins side by side: each view's join beside Materials' */
    const a = decode(M.joinShot);
    for (const v of GROUP.filter((x) => x.key !== "materials")) {
      const b = decode(R[v.key].joinShot);
      const gap = 16, W2 = a.width + gap + b.width, H2 = Math.max(a.height, b.height);
      const data = new Uint8Array(W2 * H2 * 4).fill(255);
      const put = (img: typeof a, x0: number) => { for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const s = (y * img.width + x) * img.channels, d = (y * W2 + x0 + x) * 4; data[d] = img.data[s]; data[d + 1] = img.data[s + 1]; data[d + 2] = img.data[s + 2]; data[d + 3] = 255; } };
      put(a, 0); put(b, a.width + gap);
      writeFileSync(`${DIR}/shots/join-${v.key}-${w}.png`, encode({ width: W2, height: H2, data, channels: 4 }));
    }
  });
}

test("ledger", () => {
  expect(rows.filter((r) => !r.ok).map((r) => `${r.lock} — ${r.detail}`)).toEqual([]);
});
