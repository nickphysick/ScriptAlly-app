/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list tidy v1 (design-refs/contact-list-tidy-v1) — THE MEASUREMENT, on the rendered page, over the emulator's
 * 19-agent fixture account (tests/e2e/clrFixture.mjs), at window widths 1288 and 1680.
 *
 *   T1  RETIRED by Contact list tidy v2 (the tinted heading: tests/e2e/contactListTidy2.measure.ts, V1)
 *   T2  genres: in every row with genres, the visible tags share one top (±1) and none passes the cell's right edge; where
 *       "+n" shows, visible tags + n = the agent's genres (and "+n" names the hidden ones). At least one row has "+n"
 *       before anything is asserted about it.
 *   T3  RETIRED by Contact list tidy v2 (the row's policy mark is gone: contactListTidy2's V2 proves no row shows a policy)
 *   T4  the panel: no "Include…" switch at rest; 3 stars shows "Include the {n} not rated"; clearing hides it
 *   T5  MOVED to contactListTidy2 (V3q), against a baseline from tidy v2's own base commit
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/contactListTidy.measure.ts --project=measure`.
 * ⚠️ POPULATION FIRST: every lock asserts the rows it measures exist (19) before it asserts anything about them.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { openRoute } from "./measure";
import { CLR_AGENTS, CLR_EMAIL, clrId } from "./clrFixture.mjs";

test.use({ storageState: { cookies: [], origins: [] } });

const DIR = process.env.CLT_DIR ?? "reports/contact-list-tidy-v1";
const WIDTHS = [1288, 1680];
const H = 900;

type Fx = { id: string; surname: string; genres: string[]; nrmn: boolean | null; rating: number | null };
const FX: Fx[] = CLR_AGENTS.map((r) => {
  const [, surname, , , , rating, genres, , nrmn] = r as [string, string, string, string, string, number | null, string[], number | null, boolean | null];
  return { id: clrId(surname), surname, genres, nrmn, rating };
});
const byId = new Map(FX.map((x) => [x.id, x]));

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: string) { this.rows.push({ where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok).slice(0, 25)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail}`);
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect.soft(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect.soft(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`), this.name).toEqual([]);
  }
}

async function open(page: Page, width: number) {
  await page.addInitScript(() => { try { localStorage.setItem("qh.cl.view", JSON.stringify({ v: 1, group: "none", sort: "surname", reversed: false, pinned: false, view: "list", byStatus: true, group26: "none" })); } catch { /* none */ } });
  await openRoute(page, "/agents", { width, height: H });
  await expect(page.locator('[data-cl26="row"]').filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(600);
}

test.beforeAll(() => {
  const out = execFileSync("node", ["tests/e2e/clrFixture.mjs"], { encoding: "utf8", timeout: 90_000 });
  console.log(out.trim());
  expect(out).toContain("19 agents");
  process.env.SA_E2E_EMAIL = CLR_EMAIL;
});

test("T2 · genres on one fitted line — at 1288 and 1680", async ({ page }) => {
  test.setTimeout(240_000);
  const t2 = new Ledger("T2");
  for (const w of WIDTHS) {
    await open(page, w);
    const R = await page.evaluate(() => {
      const shown = (e: Element | null): e is HTMLElement => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5; };
      const b = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
      const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
      const rows = [...card.querySelectorAll<HTMLElement>('[data-cl26="row"]')].filter(shown).map((row) => {
        const cell = row.querySelector<HTMLElement>('[data-clr="genres"]')!;
        const line = cell.querySelector<HTMLElement>('[data-clr="gline"]');
        const tags = line ? [...line.querySelectorAll<HTMLElement>('[data-clr="tag"]')].filter(shown).map((t) => ({ ...b(t), text: (t.textContent ?? "").replace(/^✓ /, "").trim() })) : [];
        const more = line?.querySelector<HTMLElement>('[data-clr="more"]');
        return {
          id: row.dataset.id!, cell: b(cell), tags, total: line ? Number(line.dataset.total) : 0, dShown: line ? Number(line.dataset.shown) : 0,
          more: more && shown(more) ? { ...b(more), n: Number(more.dataset.n), label: more.getAttribute("aria-label"), tab: more.tabIndex } : null,
        };
      });
      return { rows };
    });
    t2.check(`${w} · population`, R.rows.length === 19, `${R.rows.length} rows`);
    const withMore = R.rows.filter((r) => r.more);
    t2.check(`${w} · at least one row folds into +n`, withMore.length >= 1, `${withMore.length} rows with +n`);
    for (const r of R.rows) {
      const fx = byId.get(r.id)!;
      if (!fx.genres.length) { t2.check(`${w} · ${fx.surname} none`, r.tags.length === 0 && !r.more, `${r.tags.length} tags`); continue; }
      t2.check(`${w} · ${fx.surname} at least one tag`, r.tags.length >= 1, `${r.tags.length}`);
      const top = r.tags[0]?.t ?? 0;
      t2.check(`${w} · ${fx.surname} one line`, r.tags.every((t) => Math.abs(t.t - top) <= 1) && (!r.more || Math.abs((r.more.t + r.more.b) / 2 - (r.tags[0].t + r.tags[0].b) / 2) <= 2),
        r.tags.map((t) => t.t.toFixed(1)).join(","));
      const right = Math.max(...r.tags.map((t) => t.r), r.more ? r.more.r : 0);
      t2.check(`${w} · ${fx.surname} inside the cell`, right <= r.cell.r + 0.5 && Math.min(...r.tags.map((t) => t.l)) >= r.cell.l - 0.5, `content ${right.toFixed(1)} cell ${r.cell.l.toFixed(1)}–${r.cell.r.toFixed(1)}`);
      t2.check(`${w} · ${fx.surname} data-total`, r.total === fx.genres.length, `${r.total} vs ${fx.genres.length}`);
      t2.check(`${w} · ${fx.surname} data-shown`, r.dShown === r.tags.length, `${r.dShown} vs ${r.tags.length} drawn`);
      if (r.more) {
        const hidden = fx.genres.filter((g) => !r.tags.some((t) => t.text === g));
        t2.check(`${w} · ${fx.surname} tags + n = total`, r.tags.length + r.more.n === fx.genres.length, `${r.tags.length} + ${r.more.n} vs ${fx.genres.length}`);
        t2.check(`${w} · ${fx.surname} +n names the hidden`, r.more.label === `and ${hidden.join(", ")}` && r.more.tab === 0, `${r.more.label}`);
      } else {
        t2.check(`${w} · ${fx.surname} all shown`, r.tags.length === fx.genres.length, `${r.tags.length} of ${fx.genres.length}`);
      }
    }

    /* the tip: "+n", hovered — shown, white */
    const more = page.locator('[data-cl26="card"] [data-clr="more"]').filter({ visible: true }).first();
    await more.hover(); await page.waitForTimeout(300);
    const tipM = await more.evaluate((m) => { const t = m.querySelector<HTMLElement>(".clr-tip")!; const s = getComputedStyle(t); return { o: s.opacity, bg: s.backgroundColor, text: t.innerText }; });
    t2.check(`${w} · +n tip on hover`, tipM.o === "1" && tipM.bg === "rgb(255, 255, 255)" && tipM.text.length > 0, JSON.stringify(tipM));
    mkdirSync(DIR, { recursive: true });
    await page.screenshot({ path: `${DIR}/tip-more-${w}.png` });
    await page.mouse.move(2, 2);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${DIR}/page-${w}.png` });
  }
  t2.done(60);
});

test("T4 · the panel: no include switch at rest; 3 stars shows it; clearing hides it", async ({ page }) => {
  test.setTimeout(180_000);
  const t4 = new Ledger("T4");
  const unrated = FX.filter((x) => x.rating == null).length;
  for (const w of WIDTHS) {
    await open(page, w);
    const fp = page.locator(".cl27 .qc153-rail.fp").filter({ visible: true }).first();
    await expect(fp).toBeVisible();
    const sw = fp.locator('[data-clq-opt="fit:unrated"]');
    t4.check(`${w} · no fit switch at rest`, (await sw.count()) === 0, `${await sw.count()}`);
    t4.check(`${w} · no reply switch at rest`, (await fp.locator('[data-clq-opt="rt:unknown"]').count()) === 0, "");
    const quick = await fp.evaluate((el) => [...el.querySelectorAll<HTMLElement>(".clr-qb")].map((q) => ({ h: q.getBoundingClientRect().height, word: q.querySelector("span")!.textContent, n: q.querySelector("i")!.textContent })));
    /* RE-POINTED by Contact list tidy v2: the bottom pairs are drop-downs now; the four quick picks are all 36 high */
    t4.check(`${w} · quick picks word then count, 36 high`, quick.length === 4 && quick.every((q) => Math.abs(q.h - 36) <= 0.5) && quick.every((q) => /^\d+$/.test(q.n ?? "")), JSON.stringify(quick));
    /* no word is cut short in any quick pick or pill */
    const cut = await fp.evaluate((el) => [...el.querySelectorAll<HTMLElement>(".clr-qb > span")].filter((sp) => sp.scrollWidth > sp.clientWidth + 0.5).map((sp) => sp.textContent));
    t4.check(`${w} · no quick pick cut short`, cut.length === 0, JSON.stringify(cut));
    await fp.screenshot({ path: `${DIR}/panel-rest-${w}.png` });
    await fp.locator('[data-clq-opt="fit:3"]').click(); await page.waitForTimeout(300);
    const on = await sw.count() === 1 ? { text: (await sw.innerText()).trim(), n: await sw.getAttribute("data-n"), role: await sw.getAttribute("role") } : null;
    t4.check(`${w} · 3 stars: the switch`, on?.text === `Include the ${unrated} not rated` && on.n === String(unrated) && on.role === "switch", JSON.stringify(on));
    t4.check(`${w} · readout`, (await fp.locator('[data-clq="fit-sum"]').innerText()).trim() === "3 stars and up", "");
    await fp.screenshot({ path: `${DIR}/panel-3stars-${w}.png` });
    await fp.locator('[data-clq-opt="fit:3"]').click(); await page.waitForTimeout(300);
    t4.check(`${w} · cleared: no switch`, (await sw.count()) === 0, `${await sw.count()}`);
  }
  t4.done(12);
});
