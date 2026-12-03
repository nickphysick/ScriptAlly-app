/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DASHBOARD CHART: FIRST POINT v1 — the rendered measurement of the Active queries card (dashboard/v2/Dash2Active.tsx),
 * at 1280×800 and 1512×982, on the emulator accounts tests/e2e/seedFd1.mjs makes.
 *
 *   C1 the band: in every mode (Active, Sent, How it's going) the "+N this week" pill's box never intersects the title's;
 *      nothing in the band is clipped (every band child inside the band); no horizontal overflow on the page
 *   C2 the chart's state: first-today (one query, sent today) → the first point (headline, line, point, label) and no
 *      line chart; ready-week (six queries) → the line chart and no first point; all-closed → Between rounds over the
 *      line; ready-query (one query, sent YESTERDAY) → chartEmpty says null, so the ordinary chart
 *
 * Run: npm run e2e:emu -- tests/e2e/dashChartFirstPoint.measure.ts
 * The run before the fix (Step 0) is the red-before: the same file against the unfixed build.
 */
import { test, expect, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

type VP = { width: number; height: number };
const SIZES: VP[] = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }];
const DIR = process.env.CFP_DIR ?? "reports/dashboard-chart-first-point-v1";
const ACCOUNTS = ["first-today", "ready-query", "ready-week", "all-closed"] as const;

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

/** The Active queries card, read in one evaluate. */
async function card(page: Page) {
  return page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".os-root.d58")].find((r) => r.getClientRects().length > 0) ?? null;
    const c = root?.querySelector<HTMLElement>('[data-d2-card="active"]') ?? null;
    const box = (e: Element | null | undefined) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
    const band = c?.querySelector<HTMLElement>(".os-band") ?? null;
    const row = c?.querySelector<HTMLElement>(".os-bandrow") ?? null;
    const title = c?.querySelector<HTMLElement>('[data-d2="chart-count"]') ?? null;
    const pill = c?.querySelector<HTMLElement>('[data-d2="this-week"]') ?? null;
    const tog = c?.querySelector<HTMLElement>('[data-d2="chart-toggle"]') ?? null;
    const bb = box(band);
    const kids = row ? [...row.querySelectorAll<HTMLElement>("*")].filter((e) => e.getClientRects().length > 0) : [];
    const clipped = bb ? kids.filter((e) => { const r = e.getBoundingClientRect(); return r.left < bb.l - 0.5 || r.right > bb.r + 0.5 || r.top < bb.t - 0.5 || r.bottom > bb.b + 0.5; }).map((e) => e.className || e.tagName) : ["no band"];
    const head = c?.querySelector<HTMLElement>('[data-d2="chart-head"]') ?? null;
    return {
      present: !!c,
      mode: c?.dataset.mode ?? null,
      pillAt: c?.dataset.pill ?? null,
      modes: tog ? [...tog.querySelectorAll<HTMLElement>("button")].map((b) => b.dataset.m ?? "") : [],
      band: bb, title: box(title), pill: box(pill), toggle: box(tog),
      titleText: title?.textContent ?? "", pillText: pill?.textContent ?? "",
      clipped,
      bandScroll: row ? row.scrollWidth - row.clientWidth : -1,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      head: head ? { kind: head.dataset.kind ?? "", text: head.innerText } : null,
      first: !!c?.querySelector('[data-d2="first"]'),
      point: box(c?.querySelector('[data-d2="first-point"]')),
      label: c?.querySelector<HTMLElement>('[data-d2="first-label"]')?.innerText ?? null,
      firstAxis: [...(c?.querySelectorAll<HTMLElement>('[data-d2="first-axis"]') ?? [])].map((e) => e.textContent ?? ""),
      line: !!c?.querySelector('[data-d2="fill"]'),
      weeks: c?.querySelectorAll('[data-d2="week"]').length ?? 0,
    };
  });
}
type Card = Awaited<ReturnType<typeof card>>;
const meets = (a: Card["title"], b: Card["pill"]) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const px = (n: number | undefined) => (n === undefined ? "-" : Math.round(n));

for (const key of ACCOUNTS) {
  test(`the Active queries card · ${key}`, async ({ page }) => {
    test.setTimeout(240_000);
    await as(key, async () => {
      for (const vp of SIZES) {
        await openDash(page, key, vp);
        const where = (m: string) => `${key} ${vp.width} ${m}`;
        const c0 = await card(page);
        check("C0", where("card"), c0.present, "the Active queries card is on the page");
        if (!c0.present) continue;
        for (const m of c0.modes) {
          await page.locator(`.os-root.d58 [data-d2-card="active"] [data-d2="chart-toggle"] button[data-m="${m}"]`).filter({ visible: true }).first().click();
          await page.waitForTimeout(400);
          const c = await card(page);
          readings[where(m)] = { band: c.band, title: c.title, pill: c.pill, toggle: c.toggle, pillAt: c.pillAt, titleText: c.titleText, pillText: c.pillText };
          console.log(`  ${where(m)}: band w ${px(c.band?.w)} h ${px(c.band?.h)} · title right ${px(c.title?.r)} · pill left ${px(c.pill?.l)} top ${px(c.pill?.t)} (${c.pillText || "no pill"}) · toggle left ${px(c.toggle?.l)} · pill ${c.pillAt}`);
          check("C1 pill clear of title", where(m), !meets(c.title, c.pill), c.pill ? `title ${px(c.title?.l)}–${px(c.title?.r)}×${px(c.title?.t)}–${px(c.title?.b)}, pill ${px(c.pill.l)}–${px(c.pill.r)}×${px(c.pill.t)}–${px(c.pill.b)}` : "no pill in this mode");
          check("C1 toggle clear of title", where(m), !meets(c.title, c.toggle), `title right ${px(c.title?.r)}, toggle left ${px(c.toggle?.l)}`);
          check("C1 nothing clipped in the band", where(m), c.clipped.length === 0 && c.bandScroll <= 0, `outside: ${c.clipped.join(", ") || "none"}; row overflow ${c.bandScroll}`);
          check("C1 no horizontal overflow", where(m), c.docOverflow <= 0, `document overflow ${c.docOverflow}`);
          if (m === "active") {
            if (key === "first-today") {
              check("C2 first point", where(m), c.first && !!c.point && c.head?.kind === "first" && !c.line && c.weeks === 0,
                `first ${c.first}, point ${!!c.point}, head ${c.head?.kind}, line ${c.line}, week dots ${c.weeks}`);
              check("C2 first point · the words", where(m), c.head?.text.includes("Your first query is out.") === true && c.head?.text.includes("We'll keep the tally here as you send more.") === true
                && /^Queried Rosalind Achebe\s+Achebe & Lowe · \d{1,2} [A-Z][a-z]{2}$/.test(c.label ?? ""), `head "${c.head?.text}", label "${c.label}"`);
              check("C2 first point · the axis", where(m), c.firstAxis.length === 4, `week labels: ${c.firstAxis.join(" / ")}`);
              check("C2 first point · the title stays", where(m), c.titleText === "1 active query", `title "${c.titleText}"`);
            } else if (key === "all-closed") {
              check("C2 between rounds", where(m), c.head?.kind === "between" && c.line && !c.first, `head ${c.head?.kind}, line ${c.line}, first ${c.first}`);
              check("C2 between rounds · the words", where(m), c.head?.text.includes("Between rounds.") === true && c.head?.text.includes("All 6 queries are closed.") === true, `head "${c.head?.text}"`);
            } else {
              check("C2 the ordinary chart", where(m), c.line && c.weeks > 0 && !c.first && !c.head, `line ${c.line}, week dots ${c.weeks}, first ${c.first}, head ${c.head?.kind ?? "none"}`);
            }
            mkdirSync(`${DIR}/shots`, { recursive: true });
            await page.locator('.os-root.d58 [data-d2-card="active"]').filter({ visible: true }).first().screenshot({ path: `${DIR}/shots/${key}-${vp.width}.png` });
          }
        }
        /* back to Active, the default, so the next size starts there */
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
  console.log(`CFP ledger: ${rows.length} readings, ${bad.length} failing`);
  /* populations: every account and both sizes were read, and the pill was present somewhere */
  expect(rows.length).toBeGreaterThan(40);
  expect(Object.values(readings).some((r) => !!(r as { pill: unknown }).pill)).toBe(true);
  expect(bad.map((r) => `${r.lock} · ${r.where} — ${r.detail}`)).toEqual([]);
});
