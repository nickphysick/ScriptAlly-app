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
 *   cv25-ms        nothing sent yet: packages, no query logged with any
 *   cv25-ms-empty  day one: no package at all
 *
 *   PK63-H  the page draws MaterialsPageHeader and no navy header, slim bar, founding note or Pro tag (everyday, day one)
 *   PK63-M  the rendered side margins are 96px at 1280 and 1512; the header's top and title sit where Query letters' do
 *   PK63-T  the active tab and the sheet under it paint what Query letters paints at the same points (no colour step)
 *   PK63-P  the page's text has no "%" (everyday, nothing sent, both tabs of the open package)
 *   PK63-D  every v62 deep link still lands where it did (Phase 2)
 *   PK63-C  the chart (Phase 3)
 *
 * PK63_SHOTS=<dir> keeps screenshots. PK63_BREAK=all (or a comma list of the BREAKS keys) breaks each lock on purpose,
 * to prove it goes red.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(300_000);

const SHOTS = process.env.PK63_SHOTS ?? "";
const BREAK = process.env.PK63_BREAK ?? "";
const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const UNSENT = "cv25-ms";
const EMPTY = "cv25-ms-empty";

const BREAKS: Record<string, string> = {
  header: ".pk63 > .mph { display: none !important; }",
  margins: ".pk63.mat-margins.mat-margins { padding-left: 40px !important; padding-right: 40px !important; }",
  top: ".pk63 > .mph { margin-top: 40px !important; }",
  strip: "@media (min-width: 768px) { .pk63.ql5p.ql7p { display: block !important; } }",
  percent: ".pk63 .mph-l::after { content: ' 50%'; }",
  deep: "", /* PK63_BREAK=deep drops the query string: every deep link must then fail */
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");

async function open(page: Page, route: string, ms: string, size: { width: number; height: number }, css = "") {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, route, size);
  if (route.startsWith(ROUTE)) await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  else await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });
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
for (const size of [{ width: 1280, height: 800 }, { width: 1512, height: 900 }]) {
  test(`PK63-M margins and header position at ${size.width}`, async ({ page }) => {
    await open(page, "/materials/letters", EVERYDAY, size);
    const ql = { header: await edges(page, '[data-ql="page"] [data-mph="header"]'), title: await edges(page, '[data-ql="page"] [data-mph="title"]') };
    await open(page, ROUTE, EVERYDAY, size, broken("margins", "top"));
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
for (const size of [{ width: 1280, height: 800 }, { width: 1512, height: 900 }]) {
  test(`PK63-T the active tab and the sheet under it at ${size.width}`, async ({ page }) => {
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
    const pk = await read(ROUTE, broken("strip"));
    const worstSheet = Math.max(...pk.sheet.map((c, i) => far(c, ql.sheet[i])));
    const worstTab = Math.max(...pk.tab.map((c, i) => far(c, ql.tab[i])));
    /* and on this page itself: the tab's paint equals the sheet's just under it */
    const own = Math.max(...pk.tab.map((c) => far(c, pk.sheet[0])), far(pk.tab[0], pk.sheet[1]));
    console.log(`[PK63-T ${size.width}]`, JSON.stringify({ pkTop: pk.g.top, qlTop: ql.g.top, tab: pk.tab, sheet: pk.sheet.slice(0, 3), qlTab: ql.tab, worstSheet, worstTab, own }));
    expect(pk.sheet.length).toBe(12);
    expect(worstSheet, "the sheet under the tabs differs from Query letters'").toBeLessThanOrEqual(2);
    expect(worstTab, "the active tab paints differently from Query letters' active tab").toBeLessThanOrEqual(2);
    await shot(page, `t-${size.width}`);
  });
}

/* ══ P — no percentages anywhere on the page ══ */
for (const [state, ms] of [["everyday", EVERYDAY], ["nothing sent", UNSENT]] as const) {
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
    retiredShown: el.querySelectorAll('[data-pk63="retired-row"]').length,
    retiredPill: el.querySelectorAll('[data-pk62="retired-pill"]').length,
    drawer: document.querySelectorAll('[data-pk62="drawer"]').length,
    drawerTitle: document.querySelector("#k62-hdrT")?.textContent ?? null,
    opts: [...el.querySelectorAll("[data-pk62-opts]")].map((x) => x.getAttribute("data-pk62-opts")),
  };
}, ROOT);
const DEEP: { name: string; ms: string; search: string; want: (r: Awaited<ReturnType<typeof openId>>) => void }[] = [
  { name: "?pkg= opens that package", ms: EVERYDAY, search: "?pkg=seed-pkg-3", want: (r) => { expect(r.open).toBe("seed-pkg-3"); expect(r.pressed).toEqual(["seed-pkg-3"]); } },
  { name: "?pkg= a retired one shows the retired list, read-only", ms: EVERYDAY, search: "?pkg=seed-pkg-2", want: (r) => { expect(r.open).toBe("seed-pkg-2"); expect(r.retiredShown).toBeGreaterThan(0); expect(r.retiredPill).toBe(1); } },
  { name: "?tab=builder opens New package", ms: EVERYDAY, search: "?tab=builder", want: (r) => { expect(r.drawer).toBe(1); expect(r.drawerTitle).toBe("New package"); } },
  { name: "?new=1 opens New package", ms: EVERYDAY, search: "?new=1", want: (r) => { expect(r.drawer).toBe(1); expect(r.drawerTitle).toBe("New package"); } },
  { name: "?new=1&version= opens New package", ms: EVERYDAY, search: "?new=1&version=nope", want: (r) => { expect(r.drawer).toBe(1); } },
  { name: "?pkg=&tab=let opens the letter list on an unsent package", ms: UNSENT, search: "?pkg=cv25-pkg-std&tab=let", want: (r) => { expect(r.open).toBe("cv25-pkg-std"); expect(r.opts).toEqual(["let"]); } },
  { name: "?pkg=&tab=ver opens the version list", ms: UNSENT, search: "?pkg=cv25-pkg-std&tab=ver", want: (r) => { expect(r.opts).toEqual(["ver"]); } },
  { name: "?pkg=&tab=syn opens the synopsis list", ms: UNSENT, search: "?pkg=cv25-pkg-std&tab=syn", want: (r) => { expect(r.opts).toEqual(["syn"]); } },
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
