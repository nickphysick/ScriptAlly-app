/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list tidy v1 (design-refs/contact-list-tidy-v1) — THE MEASUREMENT, on the rendered page, over the emulator's
 * 19-agent fixture account (tests/e2e/clrFixture.mjs), at window widths 1288 and 1680.
 *
 *   T1  the heading: white, a 1.5px navy rule beneath, labels 16px; its left edge is the card's (±1)
 *   T2  genres: in every row with genres, the visible tags share one top (±1) and none passes the cell's right edge; where
 *       "+n" shows, visible tags + n = the agent's genres (and "+n" names the hidden ones). At least one row has "+n"
 *       before anything is asserted about it.
 *   T3  policy: a row with a policy has exactly one mark and (with hover) no policy text line; a row with none has no mark
 *   T4  the panel: no "Include…" switch at rest; 3 stars shows "Include the {n} not rated"; clearing hides it
 *   T5  the Queries page's filter panel, pixel for pixel, against a baseline taken from a build of the base commit (before
 *       this change): `CLT_BASELINE=1` writes it there
 *
 * ⚠️ THE 1.5px RULE: Chromium computes (and paints) a 1.5px border as 1px, at a device pixel ratio of 1 AND of 2 (measured;
 *    the ref's own rule does the same in Chromium). T1 reads the AUTHORED width off the heading's own rule and the computed
 *    colour and style; the computed width is recorded, and must be Chromium's snap (1px) or the 1.5px itself.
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

test("T1–T3 · the quiet heading, genres on one fitted line, the policy mark — at 1288 and 1680", async ({ page }) => {
  test.setTimeout(240_000);
  const t1 = new Ledger("T1"), t2 = new Ledger("T2"), t3 = new Ledger("T3");
  for (const w of WIDTHS) {
    await open(page, w);
    const R = await page.evaluate(() => {
      const shown = (e: Element | null): e is HTMLElement => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5; };
      const b = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
      const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
      const th = card.querySelector<HTMLElement>('[data-cl26="heads"]')!;
      const ts = getComputedStyle(th);
      const labels = [...th.querySelectorAll<HTMLElement>("[data-clr-h]")].map((h) => {
        const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
        let lab: HTMLElement = h;
        for (let t = tw.nextNode(); t; t = tw.nextNode()) { const pe = t.parentElement!; if ((t.textContent ?? "").trim() && shown(pe) && !/[↑↓↕]/.test(t.textContent ?? "")) { lab = pe; break; } }
        return { k: h.dataset.clrH, size: getComputedStyle(lab).fontSize, colour: getComputedStyle(lab).color };
      });
      const rows = [...card.querySelectorAll<HTMLElement>('[data-cl26="row"]')].filter(shown).map((row) => {
        const cell = row.querySelector<HTMLElement>('[data-clr="genres"]')!;
        const line = cell.querySelector<HTMLElement>('[data-clr="gline"]');
        const tags = line ? [...line.querySelectorAll<HTMLElement>('[data-clr="tag"]')].filter(shown).map((t) => ({ ...b(t), text: (t.textContent ?? "").replace(/^✓ /, "").trim() })) : [];
        const more = line?.querySelector<HTMLElement>('[data-clr="more"]');
        const pol = row.querySelector<HTMLElement>('[data-clr="policy"]')!;
        const small = pol.querySelector<HTMLElement>('[data-clr="policy-line"]');
        return {
          id: row.dataset.id!, cell: b(cell), tags, total: line ? Number(line.dataset.total) : 0, dShown: line ? Number(line.dataset.shown) : 0,
          more: more && shown(more) ? { ...b(more), n: Number(more.dataset.n), label: more.getAttribute("aria-label"), tab: more.tabIndex } : null,
          marks: [...pol.querySelectorAll<HTMLElement>('[data-clr="policy-mark"]')].filter(shown).map((m) => ({ kind: m.dataset.policy, label: m.getAttribute("aria-label") })),
          small: !!small && shown(small),
        };
      });
      return {
        card: b(card), th: b(th), bg: ts.backgroundColor, bw: ts.borderBottomWidth, bc: ts.borderBottomColor, bs: ts.borderBottomStyle, labels, rows,
        hover: matchMedia("(hover: hover)").matches, dpr: devicePixelRatio,
        /* the width asked for by the rule whose colour won (the computed colour is --clr-head-edge's navy, and one shorthand
           sets both): a matching rule that names --clr-head-edge for the bottom border, read from its text (a var() in a
           shorthand leaves the CSSOM's longhands empty) */
        authored: [...document.styleSheets].flatMap((ss) => { try { return [...ss.cssRules]; } catch { return []; } })
          .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && /border-bottom:[^;]*var\(--clr-head-edge\)/.test(r.style.cssText) && (() => { try { return th.matches(r.selectorText); } catch { return false; } })())
          .map((r) => /border-bottom:\s*([\d.]+px)/.exec(r.style.cssText)?.[1] ?? null).pop() ?? null,
      };
    });
    t1.check(`${w} · population`, R.rows.length === 19, `${R.rows.length} rows`);
    t1.check(`${w} · heading background`, R.bg === "rgb(255, 255, 255)", R.bg);
    t1.check(`${w} · heading rule`, R.authored === "1.5px" && (R.bw === "1.5px" || R.bw === "1px") && R.bs === "solid" && R.bc === "rgb(42, 58, 82)",
      `authored ${R.authored}; computed ${R.bw} ${R.bs} ${R.bc} at dpr ${R.dpr}`);
    t1.check(`${w} · heading left = card left`, Math.abs(R.th.l - R.card.l) <= 1, `th ${R.th.l} card ${R.card.l}`);
    t1.check(`${w} · heading right = card right`, Math.abs(R.th.r - R.card.r) <= 1, `th ${R.th.r} card ${R.card.r}`);
    t1.check(`${w} · labels`, R.labels.length === 5, `${R.labels.length} labels`);
    for (const l of R.labels) t1.check(`${w} · ${l.k} 16px`, l.size === "16px", l.size);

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

    t3.check(`${w} · population`, R.rows.length === 19, `${R.rows.length} rows`);
    t3.check(`${w} · the browser has hover`, R.hover, `${R.hover}`);
    for (const r of R.rows) {
      const fx = byId.get(r.id)!;
      if (fx.nrmn == null) { t3.check(`${w} · ${fx.surname} no policy, no mark`, r.marks.length === 0, JSON.stringify(r.marks)); continue; }
      const kind = fx.nrmn ? "nrmn" : "always";
      t3.check(`${w} · ${fx.surname} one mark`, r.marks.length === 1 && r.marks[0].kind === kind
        && r.marks[0].label === (fx.nrmn ? "No response means no" : "Always replies"), JSON.stringify(r.marks));
      t3.check(`${w} · ${fx.surname} no policy line`, !r.small, `${r.small}`);
    }

    /* the tips: "+n" and a policy mark, hovered — shown, white */
    const more = page.locator('[data-cl26="card"] [data-clr="more"]').filter({ visible: true }).first();
    await more.hover(); await page.waitForTimeout(300);
    const tipM = await more.evaluate((m) => { const t = m.querySelector<HTMLElement>(".clr-tip")!; const s = getComputedStyle(t); return { o: s.opacity, bg: s.backgroundColor, text: t.innerText }; });
    t2.check(`${w} · +n tip on hover`, tipM.o === "1" && tipM.bg === "rgb(255, 255, 255)" && tipM.text.length > 0, JSON.stringify(tipM));
    mkdirSync(DIR, { recursive: true });
    await page.screenshot({ path: `${DIR}/tip-more-${w}.png` });
    const mark = page.locator('[data-cl26="card"] [data-clr="policy-mark"]').filter({ visible: true }).first();
    await mark.focus(); await page.waitForTimeout(300);
    const tipP = await mark.evaluate((m) => { const t = m.querySelector<HTMLElement>(".clr-tip")!; return { o: getComputedStyle(t).opacity, text: t.innerText, label: m.getAttribute("aria-label") }; });
    t3.check(`${w} · policy tip on focus`, tipP.o === "1" && tipP.text === tipP.label, JSON.stringify(tipP));
    await page.mouse.move(2, 2);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${DIR}/page-${w}.png` });
  }
  t1.done(20); t2.done(60); t3.done(50);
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
    t4.check(`${w} · quick picks word then count, 36 high`, quick.length === 8 && quick.filter((q) => !/reply|always|profile|gaps/i.test(q.word ?? "")).every((q) => Math.abs(q.h - 36) <= 0.5) && quick.every((q) => /^\d+$/.test(q.n ?? "")), JSON.stringify(quick));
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

test("T5 · the Queries page's filter panel is unchanged by this change", async ({ page }) => {
  test.setTimeout(120_000);
  await openRoute(page, "/queries", { width: 1440, height: H });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1000);
  const panel = page.getByRole("complementary", { name: "Filter your queries" }).filter({ visible: true }).first();
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await page.mouse.move(2, 2);
  mkdirSync(DIR, { recursive: true });
  await panel.screenshot({ path: `${DIR}/queries-panel-1440${process.env.CLT_BASELINE ? "-before" : "-after"}.png` });
  if (process.env.CLT_BASELINE) return;
  await expect(panel).toHaveScreenshot("t5-queries-panel-1440.png", { maxDiffPixels: 0 });
});
