/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CLEAN-UP v1 — the rendered measurement of the Active queries card (dashboard/v2/Dash2Active.tsx), at
 * 1280×800 and 1512×982, in all three modes, on the emulator accounts tests/e2e/seedFd1.mjs makes:
 *   first-today (one query sent today) · one-closed · three-closed · ready-week (six open queries).
 *
 *   K1 nothing overlaps or clips: the pill never meets the title, the toggle never meets the title, every band child
 *      sits inside the band, no two axis labels meet, every axis label sits inside the plot, no horizontal overflow
 *      (a label the moved "Today" made give way — `data-yield`, visibility hidden — is not drawn, so not counted)
 *   K2 Between rounds (Active, one-closed and three-closed): the "Today" axis label (`span[data-d2="axis"].is-today`)
 *      and the 0 circle (`button.d2-wk.is-now`, its visible box = its rect + its 3.5px ring) are at least 8px apart
 *
 *   K3 Sent, one query sent today (one week, so "Today" is the only axis label): the label sits fully inside the plot
 *      (DASHBOARD CLEAN-UP v1.1, Phase 1)
 *   K4 Between rounds (Active, one-closed and three-closed): the plateau's top — the line's stroke and its dots with
 *      their ring — sits at least 8px below the headline block's bottom edge (v1.1, Phase 2)
 *
 * Run: npm run e2e:emu -- tests/e2e/dashCleanup.measure.ts       (DCU_DIR=… names where the ledger and shots go)
 * The run against the unfixed build is the red-before (v1: K2 at 1512; v1.1: K3 at both sizes, K4 at 1280).
 */
import { test, expect, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

type VP = { width: number; height: number };
const SIZES: VP[] = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }];
const DIR = process.env.DCU_DIR ?? "reports/dashboard-cleanup-v1-1/after";
const ACCOUNTS = ["first-today", "one-closed", "three-closed", "ready-week"] as const;
const BETWEEN = new Set<string>(["one-closed", "three-closed"]);
/** the 0 circle's ring (`box-shadow: 0 0 0 2px #fff, 0 0 0 3.5px #1c130f`) is part of what can be touched */
const RING = 3.5;
const CLEAR = 8;

type Row = { lock: string; where: string; ok: boolean; detail: string };
const rows: Row[] = [];
const check = (lock: string, where: string, ok: boolean, detail: string) => rows.push({ lock, where, ok: !!ok, detail });
const readings: Record<string, unknown> = {};

test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  /* ⚠️ A TIMEOUT ON THE SEED: an in-test execSync blocks Playwright's own timeout */
  console.log(execSync("node tests/e2e/seedFd1.mjs", { encoding: "utf8", timeout: 120_000 }));
});

async function as<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const was = process.env.SA_E2E_EMAIL;
  process.env.SA_E2E_EMAIL = `fd1-${key}@scriptally.test`;
  try { return await fn(); } finally { if (was === undefined) delete process.env.SA_E2E_EMAIL; else process.env.SA_E2E_EMAIL = was; }
}

async function openDash(page: Page, key: string, vp: VP) {
  await page.addInitScript((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* private mode */ } }, `fd1-ms-${key}`);
  await openRoute(page, "/dashboard", vp);
  await page.locator('.os-root.d58 [data-d58="page"][data-loading="0"]').filter({ visible: true }).first().waitFor({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

async function card(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".os-root.d58")].find((r) => r.getClientRects().length > 0) ?? null;
    const c = root?.querySelector<HTMLElement>('[data-d2-card="active"]') ?? null;
    const box = (e: Element | null | undefined) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
    const band = c?.querySelector<HTMLElement>(".os-band") ?? null;
    const row = c?.querySelector<HTMLElement>(".os-bandrow") ?? null;
    const bb = box(band);
    const kids = row ? [...row.querySelectorAll<HTMLElement>("*")].filter((e) => e.getClientRects().length > 0) : [];
    const clipped = bb ? kids.filter((e) => { const r = e.getBoundingClientRect(); return r.left < bb.l - 0.5 || r.right > bb.r + 0.5 || r.top < bb.t - 0.5 || r.bottom > bb.b + 0.5; }).map((e) => e.className || e.tagName) : ["no band"];
    const plot = c?.querySelector<HTMLElement>(".d2-plot") ?? null;
    /* the first point has its own week axis (`first-axis`); every other plot draws `axis` */
    const axis = [...(c?.querySelectorAll<HTMLElement>('[data-d2="axis"], [data-d2="first-axis"]') ?? [])].filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden")
      .map((e) => ({ text: e.textContent ?? "", today: e.classList.contains("is-today"), box: box(e)! }));
    const yielded = [...(c?.querySelectorAll<HTMLElement>('[data-d2="axis"][data-yield="1"]') ?? [])].map((e) => e.textContent ?? "");
    return {
      present: !!c,
      modes: [...(c?.querySelectorAll<HTMLElement>('[data-d2="chart-toggle"] button') ?? [])].map((b) => b.dataset.m ?? ""),
      band: bb, title: box(c?.querySelector('[data-d2="chart-count"]')), pill: box(c?.querySelector('[data-d2="this-week"]')), toggle: box(c?.querySelector('[data-d2="chart-toggle"]')),
      clipped, bandScroll: row ? row.scrollWidth - row.clientWidth : -1,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      head: c?.querySelector<HTMLElement>('[data-d2="chart-head"]')?.dataset.kind ?? null,
      plot: box(plot), axis,
      now: box(c?.querySelector('button.d2-wk.is-now')), yielded,
      nowText: c?.querySelector<HTMLElement>("button.d2-wk.is-now")?.textContent ?? null,
      headBox: box(c?.querySelector('[data-d2="chart-head"]')),
      /* the plateau's top: the line's stroke (its path's own box, less half the stroke) and every week dot with its ring */
      plateau: (() => {
        const svg = c?.querySelector<SVGSVGElement>(".d2-plotsvg") ?? null;
        const path = svg?.querySelector<SVGPathElement>('path[fill="none"]') ?? null;
        if (!svg || !path) return null;
        const sw = parseFloat(path.getAttribute("stroke-width") ?? "0") / 2;
        const lineTop = svg.getBoundingClientRect().top + path.getBBox().y - sw;
        const ring = (e: Element) => { let m = 0; for (const x of getComputedStyle(e).boxShadow.matchAll(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+(-?[\d.]+)px/g)) if (+x[1] === 0 && +x[2] === 0) m = Math.max(m, +x[3] + +x[4]); return m; };
        const dots = [...(c?.querySelectorAll<HTMLElement>("button.d2-dot") ?? [])].map((d) => d.getBoundingClientRect().top - ring(d));
        return { lineTop, dotTop: dots.length ? Math.min(...dots) : null, top: Math.min(lineTop, ...dots), dots: dots.length };
      })(),
    };
  });
}
type Box = { l: number; r: number; t: number; b: number };
const meets = (a: Box | null, b: Box | null) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
/** how far apart two boxes are: the larger of the horizontal and vertical gaps (≥ CLEAR on either axis = clear) */
const apart = (a: Box, b: Box) => Math.max(Math.max(0, a.l - b.r, b.l - a.r), Math.max(0, a.t - b.b, b.t - a.b));
const grow = (b: Box, n: number): Box => ({ l: b.l - n, r: b.r + n, t: b.t - n, b: b.b + n });
const px = (n: number | undefined) => (n === undefined ? "-" : Math.round(n * 10) / 10);

for (const key of ACCOUNTS) {
  test(`the Active queries card · ${key}`, async ({ page }) => {
    test.setTimeout(240_000);
    await as(key, async () => {
      for (const vp of SIZES) {
        await openDash(page, key, vp);
        const where = (m: string) => `${key} ${vp.width} ${m}`;
        const c0 = await card(page);
        check("K0 card", where("-"), c0.present && c0.modes.length === 3, `card ${c0.present}, modes ${c0.modes.join("/")}`);
        if (!c0.present) continue;
        for (const m of c0.modes) {
          await page.locator(`.os-root.d58 [data-d2-card="active"] [data-d2="chart-toggle"] button[data-m="${m}"]`).filter({ visible: true }).first().click();
          await page.mouse.move(2, 2);
          await page.waitForTimeout(400);
          const c = await card(page);
          check("K1 pill clear of title", where(m), !meets(c.title, c.pill), c.pill ? `title r ${px(c.title?.r)}, pill l ${px(c.pill.l)}` : "no pill");
          check("K1 toggle clear of title", where(m), !meets(c.title, c.toggle), `title r ${px(c.title?.r)}, toggle l ${px(c.toggle?.l)}`);
          check("K1 nothing clipped in the band", where(m), c.clipped.length === 0 && c.bandScroll <= 0, `outside: ${c.clipped.join(", ") || "none"}; row overflow ${c.bandScroll}`);
          check("K1 no horizontal overflow", where(m), c.docOverflow <= 0, `document overflow ${c.docOverflow}`);
          if (m !== "going") {
            const ax = c.axis;
            const touching = ax.flatMap((a, i) => ax.slice(i + 1).filter((b) => meets(a.box, b.box)).map((b) => `${a.text}×${b.text}`));
            check("K1 axis labels apart", where(m), ax.length > 0 && touching.length === 0, `${ax.length} labels; meeting: ${touching.join(", ") || "none"}`);
            const outside = c.plot ? ax.filter((a) => a.box.l < c.plot!.l - 0.5 || a.box.r > c.plot!.r + 0.5).map((a) => a.text) : ["no plot"];
            check("K1 axis labels inside the plot", where(m), outside.length === 0, `outside: ${outside.join(", ") || "none"}`);
          }
          if (m === "sent" && key === "first-today") {
            /* v1.1 Phase 1: one week, so "Today" is the axis's only label — and it sits fully inside the plot */
            const t = c.axis.find((a) => a.today)?.box ?? null;
            check("K3 a population", where(m), c.axis.length === 1 && !!t, `${c.axis.length} labels: ${c.axis.map((a) => a.text).join(", ")}`);
            check("K3 Sent's lone Today inside the plot", where(m), !!t && !!c.plot && t.l >= c.plot.l - 0.5 && t.r <= c.plot.r + 0.5,
              `Today ${px(t?.l)}–${px(t?.r)}; plot ${px(c.plot?.l)}–${px(c.plot?.r)}`);
            readings[where(m)] = { today: t, plot: c.plot };
            console.log(`  ${where(m)}: Today ${px(t?.l)}–${px(t?.r)} · plot ${px(c.plot?.l)}–${px(c.plot?.r)}`);
            mkdirSync(`${DIR}/shots`, { recursive: true });
            await page.locator('.os-root.d58 [data-d2-card="active"]').filter({ visible: true }).first().screenshot({ path: `${DIR}/shots/${key}-sent-${vp.width}.png` });
          }
          if (m === "active" && BETWEEN.has(key)) {
            const today = c.axis.find((a) => a.today)?.box ?? null;
            const ring = c.now ? grow(c.now, RING) : null;
            const gap = today && ring ? apart(today, ring) : -1;
            const hb = c.headBox, pt = c.plateau;
            const hgap = hb && pt ? pt.top - hb.b : -1;
            check("K4 a population", where(m), !!hb && !!pt && pt.dots > 0, `head ${!!hb}, plateau ${!!pt}, ${pt?.dots ?? 0} dots`);
            check("K4 headline clears the plateau by 8px", where(m), hgap >= CLEAR,
              `head bottom ${px(hb?.b)}; line top ${px(pt?.lineTop)}, dot top ${px(pt?.dotTop ?? undefined)}; gap ${px(hgap)}px`);
            check("K2 a population", where(m), c.head === "between" && !!today && !!ring && c.nowText === "0", `head ${c.head}, Today ${!!today}, circle ${!!ring} holding "${c.nowText}"`);
            check("K2 Today clears the 0 circle by 8px", where(m), gap >= CLEAR,
              `Today ${px(today?.l)}–${px(today?.r)} × ${px(today?.t)}–${px(today?.b)}; circle+ring ${px(ring?.l)}–${px(ring?.r)} × ${px(ring?.t)}–${px(ring?.b)}; apart ${px(gap)}px`);
            readings[where(m)] = { today, circle: c.now, ring, gap, head: hb, plateau: pt, headGap: hgap, plot: c.plot, yielded: c.yielded, axis: c.axis.map((a) => ({ text: a.text, l: a.box.l, r: a.box.r })) };
            console.log(`  ${where(m)}: Today ${px(today?.l)}–${px(today?.r)} × ${px(today?.t)}–${px(today?.b)} · circle+ring ${px(ring?.l)}–${px(ring?.r)} × ${px(ring?.t)}–${px(ring?.b)} · apart ${px(gap)}px · plot right ${px(c.plot?.r)} · gave way: ${c.yielded.join(", ") || "none"} · head bottom ${px(hb?.b)}, plateau top ${px(pt?.top)} (line ${px(pt?.lineTop)}), gap ${px(hgap)}px`);
            mkdirSync(`${DIR}/shots`, { recursive: true });
            await page.locator('.os-root.d58 [data-d2-card="active"]').filter({ visible: true }).first().screenshot({ path: `${DIR}/shots/${key}-between-${vp.width}.png` });
          }
        }
        await page.locator('.os-root.d58 [data-d2-card="active"] [data-d2="chart-toggle"] button[data-m="active"]').filter({ visible: true }).first().click();
      }
    });
  });
}

test.afterAll(() => {
  mkdirSync(`${DIR}/ledger`, { recursive: true });
  writeFileSync(`${DIR}/ledger/card.json`, JSON.stringify({ rows, readings }, null, 1));
  const bad = rows.filter((r) => !r.ok);
  for (const r of bad) console.log(`  ✗ ${r.lock} · ${r.where} — ${r.detail}`);
  console.log(`DCU ledger: ${rows.length} readings, ${bad.length} failing`);
  /* populations: every account, both sizes, and Between rounds read at both sizes */
  expect(rows.length).toBeGreaterThan(80);
  expect(rows.filter((r) => r.lock === "K2 a population" && r.ok).length).toBe(4);
  expect(rows.filter((r) => r.lock === "K3 a population" && r.ok).length).toBe(2);
  expect(rows.filter((r) => r.lock === "K4 a population" && r.ok).length).toBe(4);
  expect(bad.map((r) => `${r.lock} · ${r.where} — ${r.detail}`)).toEqual([]);
});
