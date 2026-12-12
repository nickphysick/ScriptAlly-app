/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MMG1 — Materials margins and footer v1 (design-refs/materials-four-tabs-v9), on the emulator harness at 1100, 1288
 * and 1680, on five views: Submission packages (the standard), the Materials overview, the Materials page, Manuscript's
 * The book and its Versions tab.
 *   npm run e2e:emu -- tests/e2e/materialsMargins.measure.ts --project=measure --workers=1
 *
 *   E  edges, in the window: the header title's left, the tab bar's or first card's left, and the header button's right
 *      against Submission packages', to the pixel (0.5px). The Overview's header is the navy box: its left and right.
 *   F  one slim footer on each view (none on Packages, which shows no footer: reported), no AppFooter on any of them,
 *      the same distance below the content each time, the footer's look (hairline, 13.5px serif, 56px above)
 *   C  Manuscript's The book: one column below 1280 (the details panel full width under the pitch), 7fr / 4fr from 1280
 *      with the details panel at least 300px wide, and no value broken mid-word
 * Readings go to reports/materials-margins-v1/readings.json, screenshots (all five views at each width) to
 * reports/materials-margins-v1/shots/.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openRoute } from "./measure";
import { ROOT as REPO } from "./fsTarget.mjs";

test.describe.configure({ mode: "serial" });
test.setTimeout(600_000);
test.beforeEach(({ page }) => { page.setDefaultTimeout(20_000); });

const DIR = resolve(REPO, "reports/materials-margins-v1");
mkdirSync(`${DIR}/shots`, { recursive: true });
const WIDTHS = [1100, 1288, 1680];
const HEIGHT = 900;
const out: Record<string, unknown> = {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
const near = (a: number | null | undefined, b: number | null | undefined, tol = 0.5) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= tol;
test.afterAll(() => {
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MMG1] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

type View = { key: string; route: string; ms: string; root: string; title: string; first: string; btn: string };
/* the Manuscript book is msv12-ms ("Harbour of Glass", a manuscript with versions, queries and a logline) */
const VIEWS: View[] = [
  { key: "packages", route: "/queries/packages", ms: "seed-ms-1", root: '[data-pk62="page"]', title: ".pk68-h1", first: '[data-pk68="tabs-row"]', btn: '[data-pk68="new"]' },
  { key: "overview", route: "/materials", ms: "msv12-ms", root: '.mov[data-mov="page"]', title: ".wsnh-hd, .wsnh > :first-child", first: '[data-mov="ms-card"]', btn: ".wsnh-hd, .wsnh > :first-child" },
  { key: "library", route: "/materials/library", ms: "msv12-ms", root: '[data-msh="page"]', title: '[data-pph="title"]', first: ".msh-shelf", btn: '[data-pph="button"]' },
  { key: "book", route: "/manuscripts", ms: "msv12-ms", root: '[data-ms30="page"]', title: '[data-pph="title"]', first: '[data-ms31="tabs"]', btn: '[data-pph="button"]' },
  { key: "versions", route: "/manuscripts/versions", ms: "msv12-ms", root: '[data-ms30="page"]', title: '[data-pph="title"]', first: '[data-ms31="tabs"]', btn: '[data-pph="button"]' },
];

async function open(page: Page, v: View, width: number) {
  await page.addInitScript((m) => {
    try { localStorage.setItem("scriptally_active_manuscript_id", m as string); sessionStorage.setItem("sa.guide.autoOpened", "1"); sessionStorage.removeItem("sa.dev.versionsFree"); } catch { /* */ }
  }, v.ms);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openRoute(page, v.route, { width, height: HEIGHT });
  await page.locator(`${v.root}:visible`).first().waitFor({ state: "visible", timeout: 60_000 });
  if (v.key === "overview") await expect(page.locator(`${v.root}:visible`).first()).toHaveAttribute("data-mov-state", /day-one|running/, { timeout: 30_000 });
  if (v.key === "versions") await page.locator(`${v.root}:visible [data-vv11="workspace"]`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1500);
}
const read = (page: Page, v: View) => page.evaluate((v) => {
  const root = [...document.querySelectorAll<HTMLElement>(v.root)].find((e) => e.getBoundingClientRect().width > 0)!;
  const sc = root.closest<HTMLElement>(".wpg-scroll"); if (sc) sc.scrollTop = 0;
  const pick = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)].filter((e) => e.getBoundingClientRect().width > 0).sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0] ?? null;
  const first = (sel: string) => [...root.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0) ?? null;
  const q = (n: number) => Math.round(n * 10) / 10;
  const t = v.key === "overview" ? pick(v.title) : first(v.title), f = first(v.first), b = v.key === "overview" ? pick(v.btn) : first(v.btn);
  const slim = [...root.querySelectorAll<HTMLElement>('[data-probe="slim-footer"]')].filter((e) => e.getBoundingClientRect().height > 0);
  const big = [...document.querySelectorAll<HTMLElement>('[data-probe="app-footer"]')].filter((e) => e.getBoundingClientRect().height > 0);
  const ft = slim[0] ?? null;
  let above: number | null = null, prevTag: string | null = null;
  if (ft) {
    let p = ft.previousElementSibling as HTMLElement | null;
    while (p && p.getBoundingClientRect().height === 0) p = p.previousElementSibling as HTMLElement | null;
    if (p) { above = q(ft.getBoundingClientRect().top - p.getBoundingClientRect().bottom); prevTag = `${p.tagName.toLowerCase()}.${(p.className || "").toString().split(" ")[0]}`; }
  }
  const cs = ft ? getComputedStyle(ft) : null;
  return {
    titleL: t ? q(t.getBoundingClientRect().left) : null, firstL: f ? q(f.getBoundingClientRect().left) : null, btnR: b ? q(b.getBoundingClientRect().right) : null,
    rootPad: `${getComputedStyle(root).paddingLeft} ${getComputedStyle(root).paddingRight}`,
    slim: slim.length, big: big.length, above, prevTag,
    look: cs ? { mt: cs.marginTop, bt: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`, font: `${cs.fontSize} ${cs.fontFamily.split(",")[0].replace(/"/g, "")}`, pad: cs.padding, h: q(ft!.getBoundingClientRect().height),
      left: q(ft!.getBoundingClientRect().left), right: q(ft!.getBoundingClientRect().right), text: ft!.innerText.replace(/\s+/g, " ").trim() } : null,
  };
}, v);

for (const w of WIDTHS) {
  test(`MMG1 five views @${w}`, async ({ page }) => {
    const k = `@${w}`;
    const r: Record<string, Awaited<ReturnType<typeof read>>> = {};
    for (const v of VIEWS) {
      await open(page, v, w);
      r[v.key] = await read(page, v);
      /* the whole view, footer included */
      const h = await page.evaluate((sel) => { const el = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!; const sc = el.closest<HTMLElement>(".wpg-scroll"); return sc ? Math.ceil(sc.scrollHeight + sc.getBoundingClientRect().top + 8) : 0; }, v.root);
      await page.setViewportSize({ width: w, height: Math.min(Math.max(h, HEIGHT), 9000) });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${DIR}/shots/${v.key}-${w}.png` });
      await page.setViewportSize({ width: w, height: HEIGHT });

      if (v.key === "book") {
        /* C — the columns */
        const c = await page.evaluate(() => {
          const pg = [...document.querySelectorAll<HTMLElement>('[data-ms30="page"]')].find((e) => e.getBoundingClientRect().width > 0)!;
          const b = (s: string) => { const e = pg.querySelector<HTMLElement>(s); if (!e) return null; const x = e.getBoundingClientRect(); return { l: Math.round(x.left * 10) / 10, r: Math.round(x.right * 10) / 10, t: Math.round(x.top * 10) / 10, b: Math.round(x.bottom * 10) / 10, w: Math.round(x.width * 10) / 10 }; };
          /* a word broken across lines: any word whose own text range draws on more than one line */
          const broken: string[] = [];
          for (const dd of pg.querySelectorAll<HTMLElement>('[data-ms31="details"] dd')) {
            const walker = document.createTreeWalker(dd, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
              const s = n.textContent ?? ""; const re = /\S+/g; let m: RegExpExecArray | null;
              while ((m = re.exec(s))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
                const tops = new Set([...rg.getClientRects()].map((x) => Math.round(x.top))); if (tops.size > 1) broken.push(m[0]); }
            }
          }
          return { lg: b('[data-ms31="logline"]'), pitch: b('[data-ms31="pitch"]'), det: b('[data-ms31="details"]'), cols: getComputedStyle(pg.querySelector('[data-ms31="cols"]')!).gridTemplateColumns, broken };
        });
        out[`cols${k}`] = c;
        if (w < 1280) check(`C below 1280 one column: details full width under the pitch ${k}`, !!c.det && !!c.pitch && !!c.lg && c.det.t >= c.pitch.b && near(c.det.l, c.lg.l) && near(c.det.r, c.lg.r), c);
        else {
          check(`C from 1280 two columns, 7fr / 4fr, details beside the logline ${k}`, !!c.det && !!c.lg && near(c.det.t, c.lg.t) && c.det.l > c.lg.r && c.cols.split(" ").length === 2, c);
          check(`C the details panel at least 300px ${k}`, (c.det?.w ?? 0) >= 300, c.det?.w);
        }
        check(`C no value broken mid-word ${k}`, c.broken.length === 0, c.broken);
      }
    }
    out[`views${k}`] = r;
    const pk = r.packages;
    for (const v of VIEWS.filter((x) => x.key !== "packages")) {
      const x = r[v.key];
      check(`E ${v.key} header title's left = Packages' ${k}`, near(x.titleL, pk.titleL), [x.titleL, pk.titleL]);
      check(`E ${v.key} tab bar or first card's left = Packages' ${k}`, near(x.firstL, pk.firstL), [x.firstL, pk.firstL]);
      check(`E ${v.key} header button's right = Packages' ${k}`, near(x.btnR, pk.btnR), [x.btnR, pk.btnR]);
      check(`E ${v.key} one slim footer, no AppFooter ${k}`, x.slim === 1 && x.big === 0, [x.slim, x.big]);
      check(`E ${v.key} the footer's look: 56 above a 1px #e7e0d5 hairline, 13.5px serif ${k}`,
        x.look?.mt === "56px" && x.look?.bt === "1px solid rgb(231, 224, 213)" && x.look?.font === "13.5px Source Serif 4" && x.look?.text === `© ${new Date().getFullYear()} QueryHawk Help centre Privacy Terms`, x.look);
      check(`E ${v.key} footer spans the content: its left on the title's ${k}`, near(x.look?.left, x.titleL) || v.key === "overview", [x.look?.left, x.titleL]);
    }
    const gaps = VIEWS.filter((x) => x.key !== "packages").map((v) => r[v.key].above);
    check(`F the same distance below the content on every view ${k}`, gaps.every((g) => g !== null && near(g, gaps[0], 1)), Object.fromEntries(VIEWS.filter((x) => x.key !== "packages").map((v) => [v.key, [r[v.key].above, r[v.key].prevTag]])));
    out[`packagesFooter${k}`] = { slim: pk.slim, big: pk.big };
  });
}

test("ledger", () => {
  check("ledger: every lock read", rows.length >= 60, rows.length);
  expect(rows.filter((r) => !r.ok).map((r) => `${r.lock} — ${r.detail}`)).toEqual([]);
});
