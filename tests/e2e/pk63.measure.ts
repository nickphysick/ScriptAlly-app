/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v63 — the rendered page, measured on the emulator's built bundle. Read-only: nothing here writes.
 *
 *   npm run e2e:emu -- tests/e2e/pk63.measure.ts --project=measure --workers=1
 *
 * Fixture: the committed harness snapshot, unchanged.
 *   seed-ms-1      everyday: sent packages (one retired), queries logged with them
 *   cv25-ms        a second manuscript: three packages sent, cv25-pkg-coast never sent (the only unsent package in the
 *                  snapshot; no manuscript has packages and nothing sent, so the chart's all-unsent band is smoke-tested only)
 *   cv25-ms-empty  day one: no package at all
 *
 *   PK63-H  the page draws MaterialsPageHeader and no navy header, slim bar, founding note or Pro tag (everyday, day one)
 *   PK63-M  the rendered side margins are 96px at 1280 and 1512; the header's top and title sit where Query letters' do
 *   PK63-T  the sheet under the tabs paints what Query letters paints, and the active tab paints the sheet (no colour step)
 *   PK63-P  the page's text has no "%" (both manuscripts, both tabs of the open package)
 *   PK63-D  every v62 deep link still lands where it did (Phase 2)
 *   PK63-C  the chart (Phase 3)
 *
 * PK63_SHOTS=<dir> keeps screenshots. PK63_BREAK=all (or a comma list of the BREAKS keys) breaks each lock on purpose,
 * to prove it goes red.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openRoute } from "./measure";
import { STAGE_COLOURS } from "../../src/lib/stageColours";

/* serial (stop at the first red) on a real run; with PK63_BREAK every test runs, so each planted break shows its own red */
test.describe.configure({ mode: process.env.PK63_BREAK ? "default" : "serial" });
test.setTimeout(300_000);

const SHOTS = process.env.PK63_SHOTS ?? "";
const BREAK = process.env.PK63_BREAK ?? "";
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const UNSENT = "cv25-ms"; /* the manuscript holding the one unsent package */
const UNSENT_PKG = "cv25-pkg-coast";
const EMPTY = "cv25-ms-empty";

const BREAKS: Record<string, string> = {
  header: ".pk63 > .mph { display: none !important; }",
  margins: ".pk63.mat-margins.mat-margins { padding-left: 40px !important; padding-right: 40px !important; }",
  top: ".pk63 > .mph { margin-top: 40px !important; }",
  strip: "@media (min-width: 768px) { .pk63.ql5p.ql7p { display: block !important; } }",
  tab: ".ws-app .ws-main.ws-main.ws-main.ws-main.ws-main.ws-main { --ink-tab: var(--ws-sheet) !important; }",
  percent: ".pk63 .mph-l::after { content: ' 50%'; }",
  deep: "", /* PK63_BREAK=deep drops the query string: every deep link must then fail */
  fill: ".pk63 .pk63-sg { background: #cccccc !important; }",
  legend: ".pk63 .pk63-chh::after { content: 'Asked for the full'; }",
  sort: ".pk63 .pk63-vch { direction: rtl; }",
  population: ".pk63 .pk63-sg { display: none !important; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");
/** one test per planted break among `k` (so each break shows its own red), or one plain test on a real run */
const variants = (...k: string[]): string[][] => { const on = keys.filter((x) => k.includes(x)); return on.length ? on.map((x) => [x]) : [[]]; };
const tag = (v: string[]) => (v.length ? ` [break: ${v.join(",")}]` : "");

async function open(page: Page, route: string, ms: string, size: { width: number; height: number }, css = "", keepScroll = false) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, route, size);
  if (route.startsWith(ROUTE)) await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  else await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready);
  if (!keepScroll) await page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });
  await page.waitForTimeout(800);
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}

/* ══ H — the plain header, and nothing of v62's navy one ══ */
for (const [state, ms] of [["everyday", EVERYDAY], ["day one", EMPTY]] as const) {
  test(`PK63-H the plain Materials header, ${state}`, async ({ page }) => {
    await open(page, ROUTE, ms, { width: 1512, height: 900 }, broken("header"));
    const r = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const vis = (s: string) => [...el.querySelectorAll<HTMLElement>(s)].filter((x) => x.getClientRects().length).length;
      return {
        mph: vis(':scope > [data-mph="header"]'), title: el.querySelector('[data-mph="title"]')?.textContent ?? null,
        /* present at all inside the page (the slim bar is in the DOM while hidden) */
        navy: el.querySelectorAll(".qc1531-hd, [data-own-header], .wsnh").length, slim: el.querySelectorAll(".qc156-slim").length,
        note: el.querySelectorAll('[data-pk62="note"]').length, pro: el.querySelectorAll('[data-pk62="pro-tag"], .k62-pro').length,
        text: el.innerText,
      };
    }, ROOT);
    console.log(`[PK63-H ${state}]`, JSON.stringify({ ...r, text: undefined }));
    expect(r.mph, "the page draws MaterialsPageHeader").toBe(1);
    expect(r.title).toBe("Submission packages");
    expect(r.navy, "a navy header").toBe(0);
    expect(r.slim, "a slim bar").toBe(0);
    expect(r.note, "the founding writer's note").toBe(0);
    expect(r.pro, "the Pro tag").toBe(0);
    expect(r.text).not.toMatch(/Packages is a Pro page|founding writer/i);
  });
}

/** an element's left and right distance from the sheet, and its top below the sheet's top */
const edges = (page: Page, sel: string) => page.evaluate((s) => {
  const sp = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
  const e = [...document.querySelectorAll(s)].find((x) => (x as HTMLElement).getClientRects().length) as HTMLElement | undefined;
  if (!e) return null;
  const r = e.getBoundingClientRect();
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return { left: r1(r.left - sp.left), right: r1(sp.right - r.right), top: r1(r.top - sp.top), w: r1(r.width) };
}, sel);

/* ══ M — 96px margins at 1280 and 1512, and the header where Query letters' is ══ */
for (const size of [{ width: 1280, height: 800 }, { width: 1512, height: 900 }]) for (const v of variants("margins", "top")) {
  test(`PK63-M margins and header position at ${size.width}${tag(v)}`, async ({ page }) => {
    await open(page, "/materials/letters", EVERYDAY, size);
    const ql = { header: await edges(page, '[data-ql="page"] [data-mph="header"]'), title: await edges(page, '[data-ql="page"] [data-mph="title"]') };
    await open(page, ROUTE, EVERYDAY, size, broken(...v));
    const blocks: Record<string, Awaited<ReturnType<typeof edges>>> = {};
    for (const [k, sel] of [["header", `${ROOT} [data-mph="header"]`], ["title", `${ROOT} [data-mph="title"]`], ["card", `${ROOT} [data-mex="card"]`], ["desk", `${ROOT} [data-pk62="desk"]`]] as const) blocks[k] = await edges(page, sel);
    console.log(`[PK63-M ${size.width}]`, JSON.stringify({ packages: blocks, letters: ql }));
    expect(blocks.header && blocks.card && blocks.desk, "the population: header, explainer card and desk on the page").toBeTruthy();
    for (const k of ["header", "card", "desk"] as const) {
      expect(Math.abs(blocks[k]!.left - 96), `${k} left margin`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(blocks[k]!.right - 96), `${k} right margin`).toBeLessThanOrEqual(0.5);
    }
    expect(Math.abs(blocks.header!.top - ql.header!.top), "header top against Query letters'").toBeLessThanOrEqual(1);
    expect(Math.abs(blocks.title!.top - ql.title!.top), "title top against Query letters'").toBeLessThanOrEqual(1);
    expect(Math.abs(blocks.header!.left - ql.header!.left), "header left against Query letters'").toBeLessThanOrEqual(0.5);
    await shot(page, `m-${size.width}`);
  });
}

/* ══ T — no colour step under the tabs: the active tab and the sheet paint what Query letters' do ══ */
async function pixels(page: Page, pts: [number, number][]) {
  const png = await page.screenshot();
  return page.evaluate(async ([src, p]) => {
    const i = await new Promise<HTMLImageElement>((res) => { const im = new Image(); im.onload = () => res(im); im.src = src as string; });
    const cv = document.createElement("canvas"); cv.width = i.width; cv.height = i.height;
    const g = cv.getContext("2d")!; g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, i.width, i.height).data;
    return (p as [number, number][]).map(([x, y]) => { const k = (Math.round(y) * i.width + Math.round(x)) * 4; return [d[k], d[k + 1], d[k + 2]]; });
  }, [`data:image/png;base64,${png.toString("base64")}`, pts] as const);
}
const geom = (page: Page) => page.evaluate(() => {
  const s = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
  const t = document.querySelector<HTMLElement>('[data-shell="tabs"] [aria-current="page"]')!.getBoundingClientRect();
  return { top: s.top, left: s.left, right: s.right, tab: { left: t.left, right: t.right, top: t.top, bottom: t.bottom } };
});
const far = (a: number[], b: number[]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
for (const size of [{ width: 1280, height: 800 }, { width: 1512, height: 900 }]) for (const v of variants("strip", "tab")) {
  test(`PK63-T the active tab and the sheet under it at ${size.width}${tag(v)}`, async ({ page }) => {
    const read = async (route: string, css: string) => {
      await open(page, route, EVERYDAY, size, css);
      const g = await geom(page);
      const xs = [g.left + 24, Math.round((g.left + g.right) / 2), g.right - 24];
      const sheetPts: [number, number][] = [];
      for (const d of [4, 8, 24, 48]) for (const x of xs) sheetPts.push([x, g.top + d]);
      /* the active tab: its lowest two pixel rows inside, 6px in from each side (clear of its label) */
      const tabPts: [number, number][] = [[g.tab.left + 6, g.tab.bottom - 2], [g.tab.right - 6, g.tab.bottom - 2]];
      const [sheet, tab] = await Promise.all([pixels(page, sheetPts), pixels(page, tabPts)]);
      return { g, sheet, tab };
    };
    const ql = await read("/materials/letters", "");
    const pk = await read(ROUTE, broken(...v));
    const worstSheet = Math.max(...pk.sheet.map((c, i) => far(c, ql.sheet[i])));
    const worstTab = Math.max(...pk.tab.map((c, i) => far(c, ql.tab[i])));
    /* and on this page itself: the tab's paint equals the sheet's just under it */
    const own = Math.max(...pk.tab.map((c) => far(c, pk.sheet[0])), far(pk.tab[0], pk.sheet[1]));
    const qlOwn = Math.max(...ql.tab.map((c) => far(c, ql.sheet[0])));
    console.log(`[PK63-T ${size.width}]`, JSON.stringify({ pkTop: pk.g.top, qlTop: ql.g.top, tab: pk.tab, sheet: pk.sheet.slice(0, 3), qlTab: ql.tab, worstSheet, worstTab, own, qlOwn }));
    expect(pk.sheet.length).toBe(12);
    expect(worstSheet, "the sheet under the tabs differs from Query letters'").toBeLessThanOrEqual(2);
    /* the brief's lock: the active tab's paint equals the sheet's. (Query letters' own tab is not compared: on the dev line
       it reads `--ws-page` over a `--ws-ground-cool` sheet — `worstTab` and `qlOwn` are logged for the report.) */
    expect(own, "the active tab paints differently from the sheet under it").toBeLessThanOrEqual(2);
    await shot(page, `t-${size.width}`);
  });
}

/* ══ P — no percentages anywhere on the page ══ */
for (const [state, ms] of [["everyday", EVERYDAY], ["a second manuscript", UNSENT]] as const) {
  test(`PK63-P no "%" on the page, ${state}`, async ({ page }) => {
    await open(page, ROUTE, ms, { width: 1512, height: 900 }, broken("percent"));
    const texts: string[] = [];
    const grab = () => page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      /* innerText plus generated content, which innerText does not include */
      const gen = [...el.querySelectorAll("*")].map((n) => getComputedStyle(n, "::after").content + getComputedStyle(n, "::before").content).join(" ");
      return `${el.innerText}\n${gen}`;
    }, ROOT);
    texts.push(await grab());
    const results = page.locator(`${ROOT} [data-pk63="seg-b"][data-t="results"]`).locator("visible=true");
    if (await results.count()) { await results.first().click(); await page.waitForTimeout(500); texts.push(await grab()); }
    console.log(`[PK63-P ${state}]`, JSON.stringify({ reads: texts.length, chars: texts.map((t) => t.length) }));
    expect(texts[0].length, "the population: the page has text").toBeGreaterThan(200);
    for (const t of texts) expect(t, "a percentage on the page").not.toMatch(/%/);
  });
}


/* ══ D — every v62 deep link lands where it did ══ */
const openId = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  return {
    open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null,
    pressed: [...el.querySelectorAll('[data-pk62-row][aria-pressed="true"]')].map((x) => x.getAttribute("data-pk62-row")),
    /* v64: the toolbar's Retired list is showing (v63's retired rows are gone) */
    retiredShown: el.querySelectorAll('[data-pk64-view="ret"] [data-pk63="tile"]').length,
    retiredPill: el.querySelectorAll('[data-pk62="retired-pill"]').length,
    drawer: document.querySelectorAll('[data-pk62="drawer"]').length,
    drawerTitle: document.querySelector("#k62-hdrT")?.textContent ?? null,
    opts: [...el.querySelectorAll("[data-pk62-opts]")].map((x) => x.getAttribute("data-pk62-opts")),
  };
}, ROOT);
const DEEP: { name: string; ms: string; search: string; want: (r: Awaited<ReturnType<typeof openId>>) => void }[] = [
  { name: "?pkg= opens that package", ms: EVERYDAY, search: "?pkg=seed-pkg-1", want: (r) => { expect(r.open).toBe("seed-pkg-1"); expect(r.pressed).toEqual(["seed-pkg-1"]); } } /* not the package that opens by default (seed-pkg-3, in use) */,
  { name: "?pkg= a retired one shows the retired list, read-only", ms: EVERYDAY, search: "?pkg=seed-pkg-2", want: (r) => { expect(r.open).toBe("seed-pkg-2"); expect(r.retiredShown).toBeGreaterThan(0); expect(r.retiredPill).toBe(1); } },
  { name: "?tab=builder opens New package", ms: EVERYDAY, search: "?tab=builder", want: (r) => { expect(r.drawer).toBe(1); expect(r.drawerTitle).toBe("New package"); } },
  { name: "?new=1 opens New package", ms: EVERYDAY, search: "?new=1", want: (r) => { expect(r.drawer).toBe(1); expect(r.drawerTitle).toBe("New package"); } },
  { name: "?new=1&version= opens New package", ms: EVERYDAY, search: "?new=1&version=nope", want: (r) => { expect(r.drawer).toBe(1); } },
  { name: "?pkg=&tab=let opens the letter list on an unsent package", ms: UNSENT, search: `?pkg=${UNSENT_PKG}&tab=let`, want: (r) => { expect(r.open).toBe(UNSENT_PKG); expect(r.opts).toEqual(["let"]); } },
  { name: "?pkg=&tab=ver opens the version list", ms: UNSENT, search: `?pkg=${UNSENT_PKG}&tab=ver`, want: (r) => { expect(r.opts).toEqual(["ver"]); } },
  { name: "?pkg=&tab=syn opens the synopsis list", ms: UNSENT, search: `?pkg=${UNSENT_PKG}&tab=syn`, want: (r) => { expect(r.opts).toEqual(["syn"]); } },
];
for (const c of DEEP) {
  test(`PK63-D ${c.name}`, async ({ page }) => {
    await open(page, `${ROUTE}${keys.includes("deep") ? "" : c.search}`, c.ms, { width: 1512, height: 900 });
    await page.waitForTimeout(600);
    const r = await openId(page);
    console.log(`[PK63-D ${c.name}]`, JSON.stringify(r));
    c.want(r);
  });
}

/* ══ F — How it works and New package keep v62's focus behaviour (ported from pk62.measure P5/P6) ══ */
test("PK63-F How it works from the explainer card: focus in, Tab trapped, Escape out, focus back", async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 });
  await page.locator(`${ROOT} [data-mex="how"]`).locator("visible=true").first().click();
  const dialog = page.locator("[data-pk62='how'][role='dialog']");
  await expect(dialog).toBeVisible();
  const focusOk = await page.evaluate(() => document.activeElement?.getAttribute("data-pk62"));
  for (let n = 0; n < 4; n++) await page.keyboard.press("Tab");
  const inside = await page.evaluate(() => !!document.activeElement?.closest("[data-pk62='how']"));
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  const back = await page.evaluate(() => document.activeElement?.getAttribute("data-mex"));
  console.log("[PK63-F how]", JSON.stringify({ focusOk, inside, back }));
  expect(focusOk).toBe("how-ok");
  expect(inside).toBe(true);
  expect(back).toBe("how");
});
test("PK63-F New package from the header: the drawer, Escape, focus back", async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 });
  await page.locator(`${ROOT} [data-mph="new"]`).locator("visible=true").first().click();
  const drawer = page.locator("[data-pk62='drawer']");
  await expect(drawer).toBeVisible();
  const focus = await page.evaluate(() => document.activeElement?.getAttribute("data-pk62"));
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  const back = await page.evaluate(() => document.activeElement?.getAttribute("data-mph"));
  console.log("[PK63-F new]", JSON.stringify({ focus, back }));
  expect(focus).toBe("d-name");
  expect(back).toBe("new");
});

/* ══ S — nothing scrolls sideways (ported from pk62.measure P8). ⚠️ Below 768 the app shows the phone page
   (PackagesRoute → PackagesPhone), not this one: the desktop page's narrowest real width is 768. ══ */
const sideways = (page: Page) => page.evaluate(() => {
  const sc = document.querySelector<HTMLElement>(".wpg-scroll");
  return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, scroller: sc ? sc.scrollWidth - sc.clientWidth : null };
});
for (const w of [1280, 1100, 900, 768]) {
  test(`PK63-S nothing scrolls sideways at ${w}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1280, height: 900 });
    if (w < 1280) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.reload();
      await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(1500);
    }
    const s1 = await sideways(page);
    const results = page.locator(`${ROOT} [data-pk63="seg-b"][data-t="results"]`).locator("visible=true");
    if (await results.count()) { await results.first().click(); await page.waitForTimeout(400); }
    const s2 = await sideways(page);
    const stacked = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const l = el.querySelector('[data-pk62="list"]')!.getBoundingClientRect(), o = el.querySelector('[data-pk62="open"]')!.getBoundingClientRect();
      return { listAbove: l.bottom <= o.top + 1, side: l.right <= o.left + 1 };
    }, ROOT);
    console.log(`[PK63-S ${w}]`, JSON.stringify({ s1, s2, stacked }));
    for (const s of [s1, s2]) {
      expect(s.doc, `the document at ${w}`).toBeLessThanOrEqual(0);
      if (s.scroller != null) expect(s.scroller, `the page scroller at ${w}`).toBeLessThanOrEqual(0);
    }
    /* Query letters' workspace: side by side at 1100 and up, the list above the open package below */
    expect(w >= 1100 ? stacked.side : stacked.listAbove, `the list and the open package at ${w}`).toBe(true);
    await shot(page, `s-${w}`);
  });
}


/* ══ C — "All your packages, side by side": the stacked columns (Phase 3) ══ */
const GROUP_BAND: Record<string, string> = {
  full: STAGE_COLOURS.full.band, partial: STAGE_COLOURS.partial.band, waiting: STAGE_COLOURS.queried.band, closed: STAGE_COLOURS.closed.band,
};
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const GROUP_WORDS = ["Asked for the full", "Asked for a partial", "Waiting to hear", "Closed with no request"];
const chart = (page: Page) => page.evaluate((words) => {
  const el = [...document.querySelectorAll<HTMLElement>("[data-pk62='page']")].find((x) => x.getClientRects().length)!;
  const c = el.querySelector<HTMLElement>('[data-pk63="chart"]')!;
  const cols = [...c.querySelectorAll<HTMLElement>('[data-pk63="col"]')]
    .map((x) => ({ x, r: x.getBoundingClientRect() }))
    .sort((a, b) => a.r.left - b.r.left) /* the order on screen, not in the markup */
    .map(({ x, r }) => {
      const segs = [...x.querySelectorAll<HTMLElement>('[data-pk63="chart-seg"]')].filter((s) => s.getClientRects().length);
      const stk = x.querySelector<HTMLElement>('[data-pk63="stack"]');
      return {
        id: x.dataset.id!, i: +x.dataset.i!, sent: +x.dataset.sent!, replied: +x.dataset.replied!, asked: +x.dataset.asked!, width: r.width,
        segs: segs.map((s) => ({ g: s.dataset.g!, n: +(s.textContent ?? "0"), bg: getComputedStyle(s).backgroundColor, h: s.getBoundingClientRect().height,
          top: s.getBoundingClientRect().top })),
        stackH: stk ? stk.getBoundingClientRect().height : 0,
        plotH: x.querySelector<HTMLElement>('[data-pk63="plot"]')!.getBoundingClientRect().height,
        baseline: (() => { const st = getComputedStyle(x.querySelector<HTMLElement>('[data-pk63="plot"]')!); return `${st.borderBottomWidth} ${st.borderBottomStyle} ${st.borderBottomColor}`; })(),
        stub: !!x.querySelector('[data-pk63="stub"]'),
        leader: !!x.querySelector('[data-pk63="leader"]'),
      };
    });
  /* a legend: any text, or any ::before/::after content, in the chart that names a group — the segments' own tips aside */
  const legend: string[] = [];
  for (const n of c.querySelectorAll<HTMLElement>("*")) {
    const own = [...n.childNodes].filter((t) => t.nodeType === 3).map((t) => t.textContent ?? "").join("");
    const pseudo = ["::before", "::after"].map((p) => getComputedStyle(n, p).content).filter((v) => v && v !== "none" && v !== "normal");
    const tip = n.dataset.pk63 === "chart-seg";
    for (const w of words) {
      if (own.includes(w)) legend.push(`${n.className}: ${w}`);
      if (!tip && pseudo.some((v) => v.includes(w))) legend.push(`${n.className}::pseudo: ${w}`);
    }
  }
  return {
    cols, legend,
    line: c.querySelector('[data-pk63="chart-line"]')?.textContent ?? "",
    sort: c.querySelector('[data-pk63="sort"] [aria-pressed="true"]')?.getAttribute("data-k") ?? null,
    hasSort: !!c.querySelector('[data-pk63="sort"]'),
    scroll: (() => { const s = c.querySelector<HTMLElement>('[data-pk63="chart-scroll"]')!; return { sw: s.scrollWidth, cw: s.clientWidth }; })(),
  };
}, GROUP_WORDS);

/** the brief's order, restated here on its own: sent first by the sort's figure, ties to more sent, then the original order; unsent last */
function expectedOrder(cols: { id: string; i: number; sent: number; replied: number; asked: number }[], k: string): string[] {
  const idx = (id: string) => cols.find((c) => c.id === id)!.i;
  const fig = (c: typeof cols[number]) => (k === "sent" ? c.sent : k === "replied" ? c.replied : c.asked / c.sent);
  const sent = cols.filter((c) => c.sent > 0).sort((a, b) => fig(b) - fig(a) || b.sent - a.sent || idx(a.id) - idx(b.id));
  const unsent = cols.filter((c) => c.sent === 0).sort((a, b) => idx(a.id) - idx(b.id));
  return [...sent, ...unsent].map((c) => c.id);
}

for (const ms of [EVERYDAY, UNSENT]) for (const v of variants("fill", "legend", "sort", "population")) test(`PK63-C the chart (${ms}): stage-colour fills, no legend, heights, the three sorts, unsent last, a real population${tag(v)}`, async ({ page }) => {
  await open(page, ROUTE, ms, { width: 1512, height: 900 }, broken(...v));
  await page.locator(`${ROOT} [data-pk63="chart"]`).locator("visible=true").first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const c0 = await chart(page);
  console.log(`[PK63-C ${ms}]`, JSON.stringify({ line: c0.line, sort: c0.sort, legend: c0.legend, scroll: c0.scroll, cols: c0.cols.map((c) => ({ ...c, segs: c.segs.map((s) => `${s.g}:${s.n}:${s.bg}:${Math.round(s.h)}`) })) }));
  /* the population is real: queries in the columns, and every column's segments add up to its sent */
  const segTotal = c0.cols.reduce((s, c) => s + c.segs.reduce((t, x) => t + x.n, 0), 0);
  expect(segTotal, "queries drawn in the columns").toBeGreaterThan(0);
  expect(c0.cols.filter((c) => c.sent > 0).length, "columns with queries").toBeGreaterThan(0);
  for (const c of c0.cols) expect(c.segs.reduce((t, x) => t + x.n, 0), `${c.id}: segments add to sent`).toBe(c.sent);
  /* fills: lib/stageColours' bands */
  for (const c of c0.cols) for (const s of c.segs) expect(s.bg, `${c.id} ${s.g}`).toBe(rgb(GROUP_BAND[s.g]));
  /* bottom to top: full, partial, waiting, closed */
  const RANK = { full: 0, partial: 1, waiting: 2, closed: 3 } as Record<string, number>;
  for (const c of c0.cols) for (let i = 1; i < c.segs.length; i++) {
    const lower = c.segs.find((s) => RANK[s.g] === Math.min(RANK[c.segs[i - 1].g], RANK[c.segs[i].g]))!;
    const upper = c.segs.find((s) => RANK[s.g] === Math.max(RANK[c.segs[i - 1].g], RANK[c.segs[i].g]))!;
    expect(lower.top, `${c.id}: ${lower.g} under ${upper.g}`).toBeGreaterThan(upper.top);
  }
  /* no legend */
  expect(c0.legend, "group names drawn as a key").toEqual([]);
  /* heights: sent ÷ the most sent, on one 240px plot with a 1.5px baseline; 24px least per segment; columns 150px and wider */
  const max = Math.max(...c0.cols.map((c) => c.sent));
  for (const c of c0.cols) {
    expect(c.plotH).toBeGreaterThan(238);
    /* 1.5px navy; Chrome rounds a border to device pixels, so at DPR 1 it computes as 1px */
    expect(["1px solid rgb(42, 58, 82)", "1.5px solid rgb(42, 58, 82)"]).toContain(c.baseline);

    expect(c.width, `${c.id} width`).toBeGreaterThanOrEqual(150);
    for (const s of c.segs) expect(s.h, `${c.id} ${s.g} height`).toBeGreaterThanOrEqual(23.5);
    if (c.sent) {
      const least = c.segs.length * 24 + (c.segs.length - 1) * 2;
      expect(Math.abs(c.stackH - Math.max((240 * c.sent) / max, least)), `${c.id} stack height`).toBeLessThanOrEqual(1);
    } else expect(c.stub, `${c.id} unsent: a stub`).toBe(true);
  }
  expect(c0.cols.filter((c) => c.leader).length).toBeLessThanOrEqual(1);
  /* the columns share the card: no sideways scroll while every column can have its 150px */
  if (16 + 28 + c0.cols.length * 172 + 24 <= c0.scroll.cw) expect(c0.scroll.sw, "the chart scrolls though its columns fit").toBeLessThanOrEqual(c0.scroll.cw + 1);
  /* the three sorts, and unsent last in all of them */
  const orders: Record<string, string[]> = {};
  for (const k of ["sent", "replied", "best"]) {
    await page.locator(`${ROOT} [data-pk63="sort"] button[data-k="${k}"]`).locator("visible=true").first().click();
    await page.waitForTimeout(250);
    const c = await chart(page);
    expect(c.sort).toBe(k);
    orders[k] = c.cols.map((x) => x.id);
    expect(orders[k], `sort ${k}`).toEqual(expectedOrder(c.cols, k));
    const firstUnsent = c.cols.findIndex((x) => x.sent === 0);
    if (firstUnsent >= 0) expect(c.cols.slice(firstUnsent).every((x) => x.sent === 0), `sort ${k}: unsent last`).toBe(true);
  }
  console.log("[PK63-C orders]", JSON.stringify({ orders, differ: new Set(Object.values(orders).map((o) => o.join())).size }));
  await shot(page, `c-${ms}`);
});

test("PK63-C hover: a 2px navy outline and the tip, one group and its agents", async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 });
  const seg = page.locator(`${ROOT} [data-pk63="chart-seg"]`).locator("visible=true").first();
  await seg.scrollIntoViewIfNeeded();
  await seg.hover();
  await page.waitForTimeout(300);
  const r = await seg.evaluate((s) => ({
    shadow: getComputedStyle(s).boxShadow, tip: getComputedStyle(s, "::after").content, op: getComputedStyle(s, "::after").opacity,
    n: s.textContent, g: s.dataset.g,
  }));
  console.log("[PK63-C hover]", JSON.stringify(r));
  expect(r.shadow).toContain("rgb(42, 58, 82) 0px 0px 0px 2px inset");
  expect(r.op).toBe("1");
  expect(r.tip).toMatch(/^"(Asked for the full|Asked for a partial|Waiting to hear|Closed with no request): \d+ of \d+(\n|\\a ?).+"$/s);
  await shot(page, "c-hover");
});

test("PK63-C a column opens its package in the workspace and scrolls up to it", async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 });
  const cols = page.locator(`${ROOT} [data-pk63="col"]`).locator("visible=true");
  const id = await cols.last().getAttribute("data-id");
  await cols.last().locator('[data-pk63="col-name"]').scrollIntoViewIfNeeded();
  await cols.last().locator('[data-pk63="col-name"]').click();
  await page.waitForTimeout(700);
  const r = await page.evaluate((root) => {
    const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
    const sc = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
    return { open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null,
      deskTop: el.querySelector('[data-pk62="desk"]')!.getBoundingClientRect().top - sc.top };
  }, ROOT);
  console.log("[PK63-C click]", JSON.stringify({ id, ...r }));
  expect(r.open).toBe(id);
  expect(Math.abs(r.deskTop)).toBeLessThan(160);
});

test("PK63-C ?tab=tracking scrolls to the chart", async ({ page }) => {
  await open(page, `${ROUTE}${keys.includes("deep") ? "" : "?tab=tracking"}`, EVERYDAY, { width: 1512, height: 900 }, "", true);
  await page.waitForTimeout(600);
  const top = await page.evaluate((root) => {
    const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
    const sc = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
    return el.querySelector('[data-pk63="chart"]')!.getBoundingClientRect().top - sc.top;
  }, ROOT);
  console.log("[PK63-C tracking]", top);
  expect(Math.abs(top)).toBeLessThan(160);
});

test("PK63-C an unsent package: a dashed stub under what it still needs, last", async ({ page }) => {
  await open(page, ROUTE, UNSENT, { width: 1512, height: 900 });
  const c = await chart(page);
  const x = c.cols.find((k) => k.id === UNSENT_PKG)!;
  const words = await page.locator(`${ROOT} [data-pk63="col"][data-id="${UNSENT_PKG}"] [data-pk63="col-none"]`).locator("visible=true").first().textContent();
  console.log("[PK63-C unsent]", JSON.stringify({ line: c.line, hasSort: c.hasSort, x: x && { stub: x.stub, segs: x.segs.length, last: c.cols[c.cols.length - 1].id }, words }));
  expect(x.stub).toBe(true);
  expect(x.segs.length).toBe(0);
  expect(words).toBe("Needs a manuscript version");
  expect(c.cols[c.cols.length - 1].id).toBe(UNSENT_PKG);
  await shot(page, "c-unsent");
});

test("PK63-C narrow: the columns keep 150px and the chart scrolls inside its card, not the page", async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 900, height: 900 });
  const c = await chart(page);
  const s = await sideways(page);
  console.log("[PK63-C 900]", JSON.stringify({ widths: c.cols.map((x) => Math.round(x.width)), scroll: c.scroll, s }));
  for (const x of c.cols) expect(x.width).toBeGreaterThanOrEqual(150);
  expect(s.doc).toBeLessThanOrEqual(0);
  if (s.scroller != null) expect(s.scroller).toBeLessThanOrEqual(0);
});
