/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV8 — Versions v8's locks on the rendered page (design-refs/versions-v8), at 1512 × 900 and 1280 × 800, over the
 * emulator's harness account with tests/e2e/vv7Emu.mjs's books (v7's fixture, extended for samples; seeded once).
 *
 *   VV8-1  page order: the card, the columns, the tree, the timeline, the shelf; no founding band; no hatched pink
 *   VV8-2  three columns in view at both widths; no horizontal page overflow; the in-use column in view on load
 *   VV8-3  every column has the same five rows in the same order; the tiles are one height (±1)
 *   VV8-4  two changes typed with Enter and three pasted lines list five; Backspace in the empty box returns the last
 *   VV8-5  Save with no name / no change shows the inline error and writes nothing
 *   VV8-6  a saved version gets a column, selected and in view, with the cursor in its "Add a change"
 *   VV8-7  the card's typed values survive selecting another column
 *   VV8-8  adding and removing a change each write once; Undo restores; the last change has no remove button
 *   VV8-9  each column's opening-sample counts plus its "No sample recorded" line sum to its sent; every label is
 *          the app's own formatter's; the no-sample line is last and only where a query has none (follow-up, 5 Dec)
 *   VV8-10 each column's "{n} queries" equals its figure's sent and the fixture's; no Withdrawn row
 *   VV8-11 the swap moves a query: figures, samples and lists follow; the late line shows for a later version; Undo
 *   VV8-12 icon buttons show their label on hover and on keyboard focus; no title attribute
 *   VV8-13 both "i" buttons show the ref's text on hover and on keyboard focus
 *   VV8-14 the tree and the timeline select the same column; the navy path ends at it; the timeline never scrolls the page
 *   VV8-15 the three section headings compute to 32px; the gaps between sections are at least 80
 *   VV8-16 the notice sits between the section heading and the columns
 *   VV8-17 the card's Name, Started from and change fields are each at least 44px tall (follow-up, 5 Dec)
 *
 * ⚠️ EXPECTED VALUES COME FROM THE FIXTURE'S OWN ARITHMETIC (`vv7Emu.mjs facts`); labels come from the app's own
 *    formatters (lib/materials `formatQueryMaterial`, lib/qcCardStory `partialAsked`), imported, never restated.
 * ⚠️ `VV8_MUTATE=<lock>[,<lock>…]` (or ALL) applies those locks' named breaks IN THE PAGE after it renders; nothing in
 *    src/ changes. A lock green under its break is unproved. `VV8_SHOTS=1` writes the report's screenshots (every ref
 *    screen at 1512, the page at 1280).
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV8.measure.ts`. Every write here is undone in the same test.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { formatQueryMaterial } from "../../src/lib/materials";
import { partialAsked } from "../../src/lib/qcCardStory";

test.describe.configure({ mode: process.env.VV8_MUTATE ? "default" : "serial" });
test.setTimeout(300_000);
const DIR = "reports/versions-v8";
const MUT = process.env.VV8_MUTATE ?? "";
const LOCKS = Array.from({ length: 17 }, (_, i) => `VV8-${i + 1}`);
const MUTS = new Set(MUT === "ALL" ? LOCKS : MUT.split(",").filter(Boolean));
const M = (k: string) => MUTS.has(k);
const SHOTS = process.env.VV8_SHOTS === "1";
const VPS = [{ width: 1512, height: 900 }, { width: 1280, height: 800 }];
/* restated ON PURPOSE (the ref's words): the lock must not read the strings it checks */
const TIP_FROM = "The version you made these changes to. Your new version is joined to it on the map further down.";
const TIP_CHANGES = "Each change is listed on the version, so you can tell your versions apart and see what was different about the ones agents asked to read more of.";
const ROWS = ["tile", "fig", "diff", "samples", "who"];
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; saved: string; changes: string[]; sent: number; more: number; full: number; withdrawn: number; opening: Record<string, number>; noSample: number; partialSent: number; fullSent: number };
type Facts = Record<string, { inUse: string | null; unrecorded: number; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms";
const id = (n: number) => `${BOOK}-bv-${n}`;
const live = (f: Facts = F) => f[BOOK].versions.filter((v) => !v.archived);
const byId = (vid: string, f: Facts = F) => f[BOOK].versions.find((v) => v.id === vid)!;

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: string) { this.rows.push({ where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${MUT ? `mut-${MUT}-` : ""}${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail}`);
    console.log(`[${this.name}${MUT ? ` under ${MUT}` : ""}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect.soft(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect.soft(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`), `${this.name} is red`).toEqual([]);
  }
}

const css = (page: Page, rule: string) => page.addStyleTag({ content: rule });
const ROOT = '[data-vv2="page"]';
const vis = (s: string) => `${ROOT}:visible ${s}`;
const col = (vid: string) => vis(`[data-vv8="col"][data-id="${vid}"]`);
const hit = (vid: string) => vis(`[data-vv7="card-hit"][data-id="${vid}"]`);
const toastUndo = async (page: Page) => { const u = page.locator(".sa-toast-undo:visible").first(); if (!(await u.waitFor({ timeout: 10_000 }).then(() => true, () => false))) return false; await u.click(); await page.waitForTimeout(1500); return true; };
const toastText = async (page: Page) => (await page.locator(".sa-toast:visible").last().innerText({ timeout: 3000 }).catch(() => "")).replace(/\s+/g, " ");

async function openBook(page: Page, book: string, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const lv = F[book].versions.filter((v) => !v.archived);
  if (lv.length) {
    await expect(page.locator(vis('[data-vv8="col"]'))).toHaveCount(lv.length, { timeout: 30_000 });
    const top = [...lv].sort((a, b) => b.sent - a.sent)[0];
    await expect(page.locator(`${col(top.id)} [data-vv8="col-fig"]`)).toContainText(`${top.more} of ${top.sent}`, { timeout: 30_000 });
  }
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}
const scrollTop = (page: Page) => page.evaluate((rs) => document.querySelector<HTMLElement>(rs)?.closest<HTMLElement>(".wpg-scroll")?.scrollTop ?? -1, `${ROOT}:not([data-state="loading"])`);
const scroller = (page: Page, y: number) => page.evaluate(({ rs, v }) => {
  const sc = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)?.closest<HTMLElement>(".wpg-scroll");
  if (sc) sc.scrollTop = v;
}, { rs: ROOT, v: y }).then(() => page.waitForTimeout(700));
const shot = async (page: Page, name: string) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const toView = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior })).then(() => page.waitForTimeout(500));

/** Every live column: its id, whether it sits wholly inside the columns' box and the viewport, its rows, figures. */
type ColBox = { id: string; inBox: boolean; inPage: boolean; sel: boolean; rows: string[]; tileH: number; fig: string; whoN: string; qrows: string[]; qstat: string[]; samples: { label: string; n: number }[] };
const colsNow = (page: Page): Promise<ColBox[]> => page.evaluate((rs) => {
  const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
  const box = r.querySelector<HTMLElement>('[data-vv8="cols"]')!.getBoundingClientRect();
  const sc = r.closest<HTMLElement>(".wpg-scroll")!.getBoundingClientRect();
  return [...r.querySelectorAll<HTMLElement>('[data-vv8="col"]')].map((c) => {
    const b = c.getBoundingClientRect();
    return {
      id: c.dataset.id!, sel: c.dataset.selected === "true",
      inBox: b.left >= box.left - 1 && b.right <= box.right + 1,
      inPage: b.left >= sc.left - 1 && b.right <= sc.right + 1 && b.top < Math.min(sc.bottom, innerHeight) && b.bottom > sc.top,
      rows: [...c.querySelectorAll<HTMLElement>('[data-vv8="row"]')].map((x) => x.dataset.row!),
      tileH: c.querySelector<HTMLElement>('[data-row="tile"]')!.getBoundingClientRect().height,
      fig: c.querySelector<HTMLElement>('[data-vv8="col-fig"]')?.innerText.replace(/\s+/g, " ") ?? "",
      whoN: c.querySelector<HTMLElement>('[data-vv8="who-n"]')?.innerText ?? "",
      qrows: [...c.querySelectorAll<HTMLElement>('[data-vv8="qrow"]')].map((x) => x.dataset.id!),
      qstat: [...c.querySelectorAll<HTMLElement>('[data-vv8="qrow"]')].map((x) => x.dataset.status!),
      samples: [...c.querySelectorAll<HTMLElement>('[data-vv8="sample"]')].map((x) => ({ label: x.querySelector<HTMLElement>('[data-vv8="sample-label"]')!.innerText, n: Number(x.querySelector<HTMLElement>('[data-vv8="sample-n"]')!.innerText) })),
    };
  });
}, ROOT);
const rect = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; }).catch(() => null);
/** the label an element shows (its ::after), read after hover or keyboard focus */
const tipShown = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => {
  const a = getComputedStyle(e, "::after");
  return { opacity: parseFloat(a.opacity), content: a.content.replace(/^"|"$/g, ""), display: a.display, tip: e.getAttribute("data-tip") ?? "" };
});
/** keyboard focus on `sel`: programmatic focus, then Shift+Tab and Tab, so :focus-visible matches */
async function keyFocus(page: Page, sel: string) {
  await page.mouse.move(2, 2);
  await page.locator(sel).first().focus();
  await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); await page.waitForTimeout(300);
}
const openingLabel = (k: string) => { const [type, q] = k.split(":"); return formatQueryMaterial({ material: "Sample Pages", type: type as "pages", quantity: Number(q) }); };
const PARTIAL = partialAsked({ materialsRequestedType: "pages", materialsRequestedQuantity: 50 });
const NO_SAMPLE = "No sample recorded"; // restated ON PURPOSE (the brief's words)
const noSampleN = (c: { samples: { label: string; n: number }[] } | undefined) => c?.samples.find((s) => s.label === NO_SAMPLE)?.n ?? 0;

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts"));
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(F[BOOK].unrecorded, "fixture: four queries with no version").toBe(4);
  expect(live().filter((v) => v.withdrawn > 0).length, "fixture: Withdrawn queries on live versions").toBeGreaterThan(0);
  expect(live().filter((v) => v.partialSent > 0 && v.fullSent > 0).length, "fixture: a version with a partial and a full sent").toBeGreaterThan(0);
  expect(live().filter((v) => v.changes.length === 1).length, "fixture: a version with one change").toBeGreaterThan(0);
  expect(live().filter((v) => v.noSample > 0).length, "fixture: a version with a query that has no sample recorded").toBeGreaterThan(0);
});

for (const vp of VPS) {
  test.describe(`VV8 @ ${vp.width}`, () => {
    test("the page at rest: VV8-1, 2, 3, 9, 10, 12, 13, 15, 16, 17", async ({ page }) => {
      await openBook(page, BOOK, vp);
      await shot(page, `01-everyday-${vp.width}`);
      if (M("VV8-1")) await css(page, ".vv7 .v8-cmp { background: repeating-linear-gradient(135deg, #f4e1d8 0 16px, #eed3c8 16px 32px) !important; }");
      if (M("VV8-2")) await css(page, ".vv7 .v8-col { flex-basis: 600px !important; }");
      if (M("VV8-3")) await css(page, `.vv7 .v8-col[data-id="${id(1)}"] .v8-vt { height: 190px !important; }`);
      if (M("VV8-9")) await page.evaluate(() => { const n = document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv8="sample-n"]'); if (n) n.textContent = String(Number(n.textContent) + 1); });
      if (M("VV8-10")) await page.evaluate(() => { const q = document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv8="qrow"]'); if (q) q.dataset.status = "Withdrawn"; });
      if (M("VV8-12")) await css(page, ".vv7 .v8-ia[data-tip]::after { opacity: 0 !important; }");
      if (M("VV8-13")) await css(page, ".vv7 .v8-inf[data-tip]::after { display: none !important; }");
      if (M("VV8-15")) await css(page, ".vv7 .v8-tsec { margin-top: 24px !important; }");
      if (M("VV8-17")) await css(page, ".vv7 .v8-cf > input, .vv7 .v8-cf > select { flex: 1 1 0% !important; }");
      if (M("VV8-16")) await page.evaluate(() => { const n = document.querySelector('[data-vv2="page"] [data-vv8="notice"]'), c = document.querySelector('[data-vv2="page"] [data-vv8="cols"]'); if (n && c) c.after(n); });
      await page.waitForTimeout(500);
      const cs = await colsNow(page);

      /* VV8-1 — order, no founding band, no hatched pink */
      const L1 = new Ledger(`VV8-1-${vp.width}`);
      const order = ['[data-vv8="composer"]', '[data-vv8="columns-sec"]', '[data-vv8="tree-sec"]', '[data-vv8="tl-sec"]', '[data-vv7="shelf"]'];
      const tops = await Promise.all(order.map((s) => rect(page, vis(s))));
      L1.check("every section is on the page", tops.every(Boolean), order.filter((_, i) => !tops[i]).join(" "));
      L1.check("card → columns → tree → timeline → shelf, top to bottom", tops.every((t, i) => !i || (t && tops[i - 1] && t.top > tops[i - 1]!.bottom - 1)), tops.map((t) => t?.top.toFixed(0)).join(" < "));
      L1.check("no founding band", (await page.locator(vis('[data-vv7="founding"]')).count()) === 0 && !(await page.locator(vis("")).first().innerText()).includes("founding writer"), "");
      const pink = await page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        const els = [r, ...r.querySelectorAll<HTMLElement>("*"), ...document.querySelectorAll<HTMLElement>('[data-vv2="layer"] *')];
        return els.flatMap((e) => {
          const bg = getComputedStyle(e).backgroundImage;
          if (!/repeating-linear-gradient/.test(bg)) return [];
          const warm = [...bg.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)].some((m) => +m[1] - +m[3] >= 15 && +m[1] - +m[2] >= 8);
          return warm ? [`${e.tagName.toLowerCase()}.${(e.getAttribute("class") ?? "").split(" ")[0]}`] : [];
        });
      }, ROOT);
      L1.check("no hatched pink anywhere on the page", pink.length === 0, pink.slice(0, 4).join(" ") || "none");
      L1.done(4);

      /* VV8-2 — three in view, no overflow, the in-use column in view */
      const L2 = new Ledger(`VV8-2-${vp.width}`);
      L2.check("one column per live version", cs.length === live().length, `${cs.length} vs ${live().length}`);
      L2.check("three columns wholly in view", cs.filter((c) => c.inBox).length === 3, cs.map((c) => `${c.id.slice(-4)}:${c.inBox}`).join(" "));
      const ov = await page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        const sc = r.closest<HTMLElement>(".wpg-scroll")!;
        return { sw: sc.scrollWidth, cw: sc.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      }, ROOT);
      L2.check("no horizontal overflow in the page", ov.sw <= ov.cw + 1 && ov.doc <= 1, JSON.stringify(ov));
      const use = cs.find((c) => c.id === F[BOOK].inUse);
      L2.check("the in-use column is selected and in view on load", !!use && use.sel && use.inBox, JSON.stringify(use && { sel: use.sel, inBox: use.inBox }));
      L2.done(4);

      /* VV8-3 — five rows, one tile height */
      const L3 = new Ledger(`VV8-3-${vp.width}`);
      for (const c of cs) L3.check(`${byId(c.id).name}: ${ROWS.join(" · ")}`, c.rows.join() === ROWS.join(), c.rows.join());
      const h0 = cs[0]?.tileH ?? 0;
      L3.check("every tile the same height (±1)", cs.length > 1 && cs.every((c) => Math.abs(c.tileH - h0) <= 1), cs.map((c) => c.tileH.toFixed(1)).join(", "));
      L3.done(6);

      /* VV8-9 — Samples sent */
      const L9 = new Ledger(`VV8-9-${vp.width}`);
      for (const v of live()) {
        const c = cs.find((x) => x.id === v.id);
        const keys = Object.keys(v.opening);
        const opening = (c?.samples ?? []).filter((s) => keys.some((k) => openingLabel(k) === s.label));
        if (!v.sent) { L9.check(`${v.name}: "None yet."`, (await page.locator(`${col(v.id)} [data-vv8="samples-none"]`).innerText().catch(() => "")) === "None yet." && !c?.samples.length, JSON.stringify(c?.samples)); continue; }
        const ns = noSampleN(c);
        L9.check(`${v.name}: opening samples + "${NO_SAMPLE}" sum to sent (${v.sent})`, opening.reduce((s, x) => s + x.n, 0) + ns === v.sent, JSON.stringify(c?.samples));
        L9.check(`${v.name}: "${NO_SAMPLE}" ${v.noSample}${v.noSample ? ", the last line" : ", no line"}`,
          v.noSample ? ns === v.noSample && c?.samples[c.samples.length - 1]?.label === NO_SAMPLE : !c?.samples.some((s) => s.label === NO_SAMPLE), JSON.stringify(c?.samples));
        L9.check(`${v.name}: each opening label and count is the fixture's, named by formatQueryMaterial`, keys.length > 0 && keys.every((k) => opening.find((s) => s.label === openingLabel(k))?.n === v.opening[k]), `${JSON.stringify(v.opening)} vs ${JSON.stringify(opening)}`);
        const ps = c?.samples.find((s) => s.label === PARTIAL)?.n ?? 0, fs = c?.samples.find((s) => s.label === "Full manuscript")?.n ?? 0;
        L9.check(`${v.name}: "${PARTIAL}" ${v.partialSent}, "Full manuscript" ${v.fullSent}`, ps === v.partialSent && fs === v.fullSent, `${ps}, ${fs}`);
        const ranked = (c?.samples ?? []).filter((s) => s.label !== NO_SAMPLE);
        L9.check(`${v.name}: most-sent first (the no-sample line aside)`, ranked.every((s, i, a) => !i || a[i - 1].n >= s.n), JSON.stringify(ranked.map((s) => s.n)));
      }
      L9.check("the fixture has a version with no sample recorded", live().some((v) => v.noSample > 0), "");
      L9.done(18);

      /* VV8-10 — who's count is the figure's sent; no Withdrawn row */
      const L10 = new Ledger(`VV8-10-${vp.width}`);
      L10.check("the fixture has Withdrawn queries to leave out", live().some((v) => v.withdrawn > 0), "");
      for (const v of live()) {
        const c = cs.find((x) => x.id === v.id)!;
        if (!v.sent) { L10.check(`${v.name}: not sent, no rows`, c.qrows.length === 0 && c.fig === "Not sent yet", c.fig); continue; }
        const figSent = Number(/of (\d+) asked/.exec(c.fig)?.[1] ?? -1);
        L10.check(`${v.name}: "${v.sent} queries" = figure's sent = rows`, c.whoN === `${v.sent} queries` && figSent === v.sent && c.qrows.length === v.sent, `${c.whoN} · ${c.fig} · ${c.qrows.length} rows`);
        L10.check(`${v.name}: no Withdrawn row`, !c.qstat.includes("Withdrawn"), c.qstat.join(","));
      }
      L10.done(9);

      /* VV8-16 — the notice between the heading and the columns */
      const L16 = new Ledger(`VV8-16-${vp.width}`);
      const hd = await rect(page, vis('[data-vv8="columns-head"]')), nt = await rect(page, vis('[data-vv8="notice"]')), cl = await rect(page, vis('[data-vv8="cols"]'));
      L16.check("the notice is there", !!nt, "");
      L16.check("under the heading", !!hd && !!nt && nt.top >= hd.bottom - 1, JSON.stringify({ hd: hd?.bottom, nt: nt?.top }));
      L16.check("above the columns", !!nt && !!cl && nt.bottom <= cl.top + 1, JSON.stringify({ nt: nt?.bottom, cl: cl?.top }));
      L16.done(3);

      /* VV8-15 — headings 32, gaps ≥ 80 */
      const L15 = new Ledger(`VV8-15-${vp.width}`);
      const hs = await page.locator(vis('[data-vv8="sec-h"]')).evaluateAll((es) => es.map((e) => ({ t: (e as HTMLElement).innerText, px: getComputedStyle(e).fontSize, ff: getComputedStyle(e).fontFamily })));
      L15.check("three section headings", hs.length === 3, hs.map((h) => h.t).join(" | "));
      for (const h of hs) L15.check(`"${h.t}" is 32px Special Elite`, h.px === "32px" && /special elite/i.test(h.ff), `${h.px} ${h.ff}`);
      const gaps = tops.slice(1).map((t, i) => (t && tops[i] ? t.top - tops[i]!.bottom : -1));
      for (const [i, g] of gaps.entries()) L15.check(`gap ${i + 1} (${order[i]} → ${order[i + 1]}) ≥ 80`, g >= 80, g.toFixed(1));
      L15.done(8);

      /* VV8-12 — icon labels on hover and keyboard focus; no title attribute */
      const L12 = new Ledger(`VV8-12-${vp.width}`);
      const titles = await page.evaluate(() => [...document.querySelectorAll('[data-vv2="page"] [data-vv8="composer"] [title], [data-vv2="page"] [data-vv8="columns-sec"] [title]')].length);
      L12.check("no title attribute in the card or the columns", titles === 0, String(titles));
      for (const [probe, vid] of [["ia-use", id(1)], ["ia-edit", id(1)], ["ia-new", id(1)], ["ia-arch", id(1)]] as const) {
        const sel = `${col(vid)} [data-vv8="${probe}"]`;
        await page.locator(sel).first().hover(); await page.waitForTimeout(350);
        const h = await tipShown(page, sel);
        L12.check(`${probe}: hover shows "${h.tip}"`, h.opacity > 0.9 && h.content === h.tip && h.tip.length > 0, JSON.stringify(h));
        await keyFocus(page, sel);
        const f = await tipShown(page, sel);
        L12.check(`${probe}: keyboard focus shows it`, f.opacity > 0.9 && f.content === f.tip, JSON.stringify(f));
      }
      if (vp.width === 1512) { await page.locator(`${col(id(1))} [data-vv8="ia-new"]`).hover(); await page.waitForTimeout(350); await shot(page, "05-icon-label-1512"); }
      await page.mouse.move(2, 2); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      L12.done(9);

      /* VV8-13 — the two "i" buttons */
      const L13 = new Ledger(`VV8-13-${vp.width}`);
      await toView(page, vis('[data-vv8="composer"]'));
      for (const [probe, want] of [["inf-from", TIP_FROM], ["inf-changes", TIP_CHANGES]] as const) {
        const sel = vis(`[data-vv8="${probe}"]`);
        await page.locator(sel).hover(); await page.waitForTimeout(350);
        const h = await tipShown(page, sel);
        L13.check(`${probe}: hover shows the ref's text`, h.opacity > 0.9 && h.display !== "none" && h.content === want, JSON.stringify(h));
        if (probe === "inf-from" && vp.width === 1512) await shot(page, "03-started-from-tip-1512");
        await keyFocus(page, sel);
        const f = await tipShown(page, sel);
        L13.check(`${probe}: keyboard focus shows it`, f.opacity > 0.9 && f.display !== "none" && f.content === want, JSON.stringify(f));
      }
      await page.mouse.move(2, 2); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      L13.done(4);

      /* VV8-17 — the card's fields at least 44 tall */
      const L17 = new Ledger(`VV8-17-${vp.width}`);
      for (const probe of ["c-name", "c-from", "c-ch"]) {
        const h = await page.locator(vis(`[data-vv8="${probe}"]`)).evaluate((e) => e.getBoundingClientRect().height).catch(() => -1);
        L17.check(`${probe} at least 44px tall`, h >= 44 - 0.5, h.toFixed(1));
      }
      L17.done(3);
    });

    test("selection: VV8-7, 14", async ({ page }) => {
      await openBook(page, BOOK, vp);
      if (M("VV8-7")) await page.evaluate(() => window.addEventListener("click", (e) => {
        if (!(e.target as Element | null)?.closest('[data-vv8="tile-sel"]')) return;
        const i = document.querySelector<HTMLInputElement>('[data-vv2="page"] [data-vv8="c-name"]');
        if (!i) return;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(i, "");
        i.dispatchEvent(new Event("input", { bubbles: true }));
      }, true));
      if (M("VV8-14")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as Element | null)?.closest('[data-vv7="tl-row"]')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true));

      /* VV8-7 — typed values survive selecting another column */
      const L7 = new Ledger(`VV8-7-${vp.width}`);
      await page.locator(vis('[data-vv8="c-name"]')).fill("Kept draft");
      await page.locator(vis('[data-vv8="c-ch"]')).fill("Kept change"); await page.keyboard.press("Enter");
      await page.locator(vis('[data-vv8="c-ch"]')).fill("Half typed");
      await page.locator(`${col(id(1))} [data-vv8="tile-sel"]`).click(); await page.waitForTimeout(600);
      await page.locator(`${col(id(0))} [data-vv8="tile-sel"]`).click(); await page.waitForTimeout(600);
      const kept = { name: await page.locator(vis('[data-vv8="c-name"]')).inputValue(), text: await page.locator(vis('[data-vv8="c-ch"]')).inputValue(), list: await page.locator(vis('[data-vv8="c-item"]')).allInnerTexts() };
      L7.check("the column selection moved", (await page.locator(`${col(id(0))}[data-selected="true"]`).count()) === 1, "");
      L7.check("Name kept", kept.name === "Kept draft", kept.name);
      L7.check("the change list kept", kept.list.join("|") === "Kept change", kept.list.join("|"));
      L7.check("the half-typed change kept", kept.text === "Half typed", kept.text);
      L7.done(4);

      /* VV8-14 — the tree and the timeline select the same column */
      const L14 = new Ledger(`VV8-14-${vp.width}`);
      const pathOf = (vid: string): string[] => { const out: string[] = []; for (let v = byId(vid); v.parentId; v = byId(v.parentId)) out.push(v.id); return out.sort(); };
      const navy = () => page.locator(vis('[data-vv7="line"][data-on="true"]')).evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.id!).sort());
      await toView(page, vis('[data-vv8="tree-sec"]'));
      const st0 = await scrollTop(page);
      await page.locator(hit(id(4))).click(); await page.waitForTimeout(1400);
      let c = await colsNow(page);
      const t4 = c.find((x) => x.id === id(4));
      L14.check("tree: Dual timeline's column is selected", t4?.sel && c.filter((x) => x.sel).length === 1, c.filter((x) => x.sel).map((x) => x.id).join());
      L14.check("tree: its column is in view (sideways and on the page)", !!t4?.inBox && !!t4?.inPage, JSON.stringify(t4 && { inBox: t4.inBox, inPage: t4.inPage }));
      L14.check("tree: the page scrolled up to the column", (await scrollTop(page)) < st0, `${st0} → ${await scrollTop(page)}`);
      L14.check("tree: the navy path ends at Dual timeline", (await navy()).join() === pathOf(id(4)).join(), `${(await navy()).join()} vs ${pathOf(id(4)).join()}`);
      if (vp.width === 1512) await shot(page, "11-scrolled-1512");
      await toView(page, vis('[data-vv8="tl-sec"]'));
      const st1 = await scrollTop(page);
      await page.locator(vis(`[data-vv7="tl-row"][data-id="${id(1)}"]`)).click(); await page.waitForTimeout(1400);
      c = await colsNow(page);
      const t1 = c.find((x) => x.id === id(1));
      L14.check("timeline: Prologue cut's column is selected", t1?.sel && c.filter((x) => x.sel).length === 1, c.filter((x) => x.sel).map((x) => x.id).join());
      L14.check("timeline: its column is in view sideways", !!t1?.inBox, String(t1?.inBox));
      L14.check("timeline: the page did not scroll", Math.abs((await scrollTop(page)) - st1) <= 1, `${st1} → ${await scrollTop(page)}`);
      L14.check("timeline: the navy path ends at Prologue cut", (await navy()).join() === pathOf(id(1)).join(), (await navy()).join());
      const tlSel = await page.locator(vis('[data-vv7="tl-row"][aria-pressed="true"]')).evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.id));
      L14.check("the timeline marks the same version", tlSel.join() === id(1), tlSel.join());
      L14.done(9);
    });
  });
}

/* ── the journeys: writes, each undone in the same test; at 1512 only ── */
test.describe("VV8 journeys @ 1512", () => {
  const vp = VPS[0];

  test("VV8-4, 5 the Making changes card", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV8-4")) await page.evaluate(() => window.addEventListener("paste", (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, true));
    if (M("VV8-5")) await css(page, '.vv7 [data-vv8="c-err"] { visibility: hidden !important; }');
    const before = emu("ms", BOOK);
    await toView(page, vis('[data-vv8="composer"]'));

    const L5 = new Ledger("VV8-5");
    const err = async () => { const e = page.locator(vis('[data-vv8="c-err"]')); return (await e.isVisible().catch(() => false)) && (await e.evaluate((x) => getComputedStyle(x).visibility)) !== "hidden" ? (await e.innerText()).trim() : ""; };
    await page.locator(vis('[data-vv8="c-save"]')).click(); await page.waitForTimeout(800);
    L5.check('no name: "Give it a name first."', (await err()) === "Give it a name first.", await err());
    L5.check("no name: nothing written", emu("ms", BOOK) === before, "");
    await page.locator(vis('[data-vv8="c-name"]')).fill("Nothing changed");
    await page.locator(vis('[data-vv8="c-save"]')).click(); await page.waitForTimeout(800);
    L5.check('no change: "Add at least one change."', (await err()) === "Add at least one change.", await err());
    L5.check("no change: nothing written", emu("ms", BOOK) === before, "");
    L5.done(4);

    const L4 = new Ledger("VV8-4");
    const box = page.locator(vis('[data-vv8="c-ch"]'));
    await box.fill("Cut the prologue again"); await box.press("Enter");
    await box.fill("Named the harbour"); await box.press("Enter");
    await box.focus();
    await page.evaluate(() => {
      const i = document.querySelector<HTMLInputElement>('[data-vv2="page"] [data-vv8="c-ch"]')!;
      const dt = new DataTransfer(); dt.setData("text/plain", "- Tightened chapter two\n• Moved the storm\n3. Ended on the ledger");
      i.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(400);
    const want = ["Cut the prologue again", "Named the harbour", "Tightened chapter two", "Moved the storm", "Ended on the ledger"];
    const list = await page.locator(vis('[data-vv8="c-item"]')).allInnerTexts();
    L4.check("five changes listed, bullets and numbers stripped", list.map((s) => s.trim()).join("|") === want.join("|"), list.join("|"));
    L4.check('the hint: "5 changes so far. Keep typing to add another."', (await page.locator(vis('[data-vv8="c-hint"]')).innerText()).trim() === "5 changes so far. Keep typing to add another.", "");
    await shot(page, "02-making-changes-1512");
    await box.focus(); await box.press("Backspace"); await page.waitForTimeout(300);
    const after = await page.locator(vis('[data-vv8="c-item"]')).allInnerTexts();
    L4.check("Backspace in the empty box returns the last change to it", after.length === 4 && (await box.inputValue()) === "Ended on the ledger", `${after.length} · "${await box.inputValue()}"`);
    L4.check("nothing written", emu("ms", BOOK) === before, "");
    L4.done(4);
  });

  test("VV8-6 a saved version gets its column", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV8-6")) await page.evaluate(() => document.addEventListener("focusin", (e) => { if ((e.target as Element | null)?.matches?.('[data-vv8="add-in"]')) (e.target as HTMLElement).blur(); }, true));
    const L = new Ledger("VV8-6");
    const before = emu("ms", BOOK);
    await toView(page, vis('[data-vv8="composer"]'));
    await page.locator(vis('[data-vv8="c-name"]')).fill("Shorter middle");
    await page.locator(vis('[data-vv8="c-name"]')).press("Enter");
    await page.locator(vis('[data-vv8="c-ch"]')).fill("Cut chapter nine"); await page.keyboard.press("Enter");
    await page.keyboard.press("Enter"); // the empty box saves, now it is valid
    await expect(page.locator(vis('[data-vv8="col"]'))).toHaveCount(live().length + 1, { timeout: 15_000 });
    await page.waitForTimeout(1600);
    await shot(page, "04-saved-1512");
    const ms = JSON.parse(emu("ms", BOOK));
    const nv = ms.bookVersions.find((x: { name: string }) => x.name === "Shorter middle");
    L.check("stored, from the version in use, with its change", nv?.parentId === F[BOOK].inUse && nv?.changes?.join() === "Cut chapter nine", JSON.stringify(nv));
    const c = (await colsNow(page)).find((x) => x.id === nv?.id);
    L.check("its column is selected", !!c?.sel, JSON.stringify(c && { sel: c.sel }));
    L.check("its column is in view, sideways and on the page", !!c?.inBox && !!c?.inPage, JSON.stringify(c && { inBox: c.inBox, inPage: c.inPage }));
    const focus = await page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return { probe: a?.dataset.vv8 ?? null, col: a?.closest<HTMLElement>('[data-vv8="col"]')?.dataset.id ?? null }; });
    L.check('the cursor is in its "Add a change"', focus.probe === "add-in" && focus.col === nv?.id, JSON.stringify(focus));
    L.check('the toast: "Shorter middle saved."', (await toastText(page)).includes("Shorter middle saved."), await toastText(page));
    await toastUndo(page);
    const end = emu("ms", BOOK);
    L.check("Undo restores the snapshot", end === before, end === before ? "equal" : "differs");
    L.done(6);
  });

  test("VV8-8 add and remove a change", async ({ page }) => {
    await openBook(page, BOOK, vp);
    const one = live().find((v) => v.changes.length === 1 && !v.original)!;
    if (M("VV8-8")) await page.evaluate((vid) => {
      const li = document.querySelector(`[data-vv2="page"] [data-vv8="col"][data-id="${vid}"] [data-vv8="change"]`);
      if (li) { const b = document.createElement("button"); b.setAttribute("data-vv8", "change-rm"); b.textContent = "x"; li.append(b); }
    }, one.id);
    const L = new Ledger("VV8-8");
    const before = emu("ms", BOOK);
    const changesOf = (s: string) => JSON.parse(s).bookVersions.find((x: { id: string }) => x.id === one.id)?.changes as string[];
    const others = (s: string) => JSON.stringify({ ...JSON.parse(s), bookVersions: JSON.parse(s).bookVersions.map((x: { id: string; changes?: string[] }) => (x.id === one.id ? { ...x, changes: null } : x)) });
    await toView(page, col(one.id));
    L.check(`${one.name}: its only change has no remove button`, (await page.locator(`${col(one.id)} [data-vv8="change-rm"]`).count()) === 0, "");
    await page.locator(`${col(one.id)} [data-vv8="add-in"]`).fill("Tightened the ending");
    await page.locator(`${col(one.id)} [data-vv8="add"]`).click(); await page.waitForTimeout(1500);
    const added = emu("ms", BOOK);
    L.check("add: stored once, at the end", changesOf(added)?.join("|") === [...one.changes, "Tightened the ending"].join("|"), changesOf(added)?.join("|"));
    L.check("add: nothing else changed", others(added) === others(before), "");
    L.check('add: the toast "Change added."', (await toastText(page)).includes("Change added."), await toastText(page));
    await shot(page, "07-change-added-1512");
    L.check("now each change has a remove button", (await page.locator(`${col(one.id)} [data-vv8="change-rm"]`).count()) === 2, "");
    await page.locator(`${col(one.id)} [data-vv8="change"]`).first().hover();
    await page.locator(`${col(one.id)} [data-vv8="change-rm"]`).first().click(); await page.waitForTimeout(1500);
    const removed = emu("ms", BOOK);
    L.check("remove: stored once (the first change gone)", changesOf(removed)?.join("|") === "Tightened the ending", changesOf(removed)?.join("|"));
    L.check('remove: the toast "Change removed."', (await toastText(page)).includes("Change removed."), await toastText(page));
    await toastUndo(page);
    L.check("Undo of the remove restores the snapshot before it", emu("ms", BOOK) === added, "");
    /* put it back: remove the added change, then check the run leaves the manuscript as it found it */
    await page.locator(`${col(one.id)} [data-vv8="change"]`).last().hover();
    await page.locator(`${col(one.id)} [data-vv8="change-rm"]`).last().click(); await page.waitForTimeout(1500);
    const end = emu("ms", BOOK);
    L.check("the run leaves the changes as it found them", changesOf(end)?.join("|") === one.changes.join("|"), changesOf(end)?.join("|"));
    L.done(9);
  });

  test("VV8-11 change a sent query's version", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV8-11")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as Element | null)?.closest('[data-vv8="swap-opt"]')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true));
    const L = new Ledger("VV8-11");
    const from = byId(F[BOOK].inUse!), to = byId(id(1)), later = byId(id(4));
    await toView(page, col(from.id));
    const qid = (await page.locator(`${col(from.id)} [data-vv8="qrow"]`).first().getAttribute("data-id"))!;
    const q0 = emu("q", qid);
    L.check("the query is stamped with the version in use", JSON.parse(q0).bookVersionId === from.id, q0);
    await page.locator(`${col(from.id)} [data-vv8="qrow"][data-id="${qid}"] [data-vv8="qswap"]`).click(); await page.waitForTimeout(500);
    const pop = page.locator('[data-ql5="swap-pop"]');
    const pt = (await pop.innerText().catch(() => "")).replace(/\s+/g, " ");
    L.check(`the popover: "Which version went to …? It's counted under ${from.name} now."`, /^Which version went to .+\? It's counted under /.test(pt) && pt.includes(`counted under ${from.name} now.`), pt.slice(0, 120));
    const opts = await pop.locator('[data-vv8="swap-opt"]').evaluateAll((es) => es.map((e) => ({ id: (e as HTMLElement).dataset.id!, late: !!e.querySelector("em"), t: (e as HTMLElement).innerText })));
    L.check("every other live version is offered", opts.map((o) => o.id).sort().join() === live().filter((v) => v.id !== from.id).map((v) => v.id).sort().join(), opts.map((o) => o.id).join());
    L.check(`"saved … after you sent it" on ${later.name} only`, opts.filter((o) => o.late).map((o) => o.id).join() === later.id && /saved .+ after you sent it/.test(opts.find((o) => o.late)?.t ?? ""), JSON.stringify(opts.filter((o) => o.late)));
    await shot(page, "08-change-version-1512");
    await pop.locator(`[data-vv8="swap-opt"][data-id="${to.id}"]`).click(); await page.waitForTimeout(1800);
    const F2: Facts = JSON.parse(emu("facts"));
    L.check(`stored under ${to.name}`, JSON.parse(emu("q", qid)).bookVersionId === to.id, emu("q", qid));
    L.check("the toast: \"… now counts towards Prologue cut.\"", (await toastText(page)).includes(`now counts towards ${to.name}.`), await toastText(page));
    const cs = await colsNow(page);
    for (const v of [from, to]) {
      const f = byId(v.id, F2), c = cs.find((x) => x.id === v.id)!;
      L.check(`${v.name}: figure, count and list follow (${f.sent})`, f.sent === v.sent + (v.id === to.id ? 1 : -1) && c.fig.endsWith(`of ${f.sent} asked for more`) && c.whoN === `${f.sent} queries` && c.qrows.length === f.sent, `${c.fig} · ${c.whoN} · ${c.qrows.length}`);
      L.check(`${v.name}: opening samples + "${NO_SAMPLE}" sum to ${f.sent}`, c.samples.filter((s) => Object.keys(f.opening).some((k) => openingLabel(k) === s.label)).reduce((s, x) => s + x.n, 0) + noSampleN(c) === f.sent, JSON.stringify(c.samples));
    }
    L.check(`the row is now in ${to.name}'s list`, cs.find((x) => x.id === to.id)!.qrows.includes(qid) && !cs.find((x) => x.id === from.id)!.qrows.includes(qid), "");
    await toastUndo(page);
    const q1 = emu("q", qid);
    L.check("Undo puts the query back", q1 === q0, q1);
    const F3: Facts = JSON.parse(emu("facts"));
    L.check("and both versions' figures", byId(from.id, F3).sent === from.sent && byId(to.id, F3).sent === to.sent, "");
    L.done(12);
  });

  test("screens 06, 09, 10, 12, 13", async ({ page }) => {
    test.skip(!SHOTS || !!MUT, "screenshots only");
    await openBook(page, BOOK, vp);
    await toView(page, col(id(1)));
    await page.locator(`${col(id(1))} [data-vv8="ia-edit"]`).click(); await page.waitForTimeout(500);
    await shot(page, "06-edit-name-words-1512");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    await page.locator(`${col(F[BOOK].inUse!)} [data-vv8="in-use"]`).click(); await page.waitForTimeout(500);
    await shot(page, "09-in-use-1512");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    await page.locator(`${col(id(3))} [data-vv8="ia-arch"]`).click(); await page.waitForTimeout(500);
    await shot(page, "10-archive-1512");
    await page.keyboard.press("Escape");
    await openBook(page, "vv7-early", vp); await shot(page, "12-just-started-1512");
    await openBook(page, "vv7-pre", vp); await shot(page, "13-day-one-1512");
  });
});
