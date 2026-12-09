/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV8 — Versions v8's locks on the rendered page (design-refs/versions-v8), at 1512 × 900 and 1280 × 800, over the
 * emulator's harness account with tests/e2e/vv7Emu.mjs's books (v7's fixture, extended for samples; seeded once).
 *
 *   ⚠️ Versions v11 (6 Dec): VV8-1, 2, 3, 8, 9, 10, 12, 14, 15 and 16 are RETIRED (tests/e2e/RETIRED-versions-v9-v10.md);
 *      VV8-11 is RE-POINTED at the open version (its query rows, figure and samples); VV8-5 and VV8-13 are unchanged.
 *   ⚠️ Versions v14 (8 Dec): VV8-11 is RE-POINTED (no tabs; eight query rows then "See all {n}"; the figure's first line).
 *   ⚠️ Versions v15 (9 Dec): VV8-11's samples are "What agents have seen"'s rows (the count is the row's `data-n`; no
 *      "No sample recorded" row, so the opening rows sum to sent less the queries with none).
 *   VV8-1  page order: the columns, the tree, the timeline, the shelf; no founding band; no hatched pink (v9: no card)
 *   VV8-2  three columns in view at both widths; no horizontal page overflow; the in-use column in view on load
 *   VV8-3  every column has the same five rows in the same order; the tiles are one height (±1)
 *   VV8-4  RETIRED by Versions v9 → VV9-3 (the panel's Enter, paste and Backspace)
 *   VV8-5  Save with no name / no change shows the error (v9: in the panel's footer) and writes nothing
 *   VV8-6  RETIRED by Versions v9 → VV9-4 (save: panel closed, new column selected and in view, postmark, Undo)
 *   VV8-7  RETIRED by Versions v9 (the panel is modal: no column can be selected while a draft is open)
 *   VV8-8  adding and removing a change each write once; Undo restores; the last change has no remove button
 *          (v10: the field opens from "+ Add a change" first)
 *   VV8-9  each column's opening-sample counts plus its "No sample recorded" line sum to its sent; every label is
 *          the app's own formatter's; the no-sample line is last and only where a query has none (follow-up, 5 Dec)
 *          (v10: three rows show, the rest behind "and n more"; every reading opens them first, as VV8-11's does)
 *   VV8-10 each column's "{n} queries" equals its figure's sent and the fixture's; no Withdrawn row
 *   VV8-11 the swap moves a query: figures, samples and lists follow; the late line shows for a later version; Undo
 *   VV8-12 icon buttons show their label on hover and on keyboard focus; no title attribute in the columns
 *   VV8-13 both "i" buttons (v9: in the New version panel) show the ref's text on hover and on keyboard focus
 *   VV8-14 the tree and the timeline select the same column; the navy path ends at it; the timeline never scrolls the page
 *   VV8-15 the section headings compute to 32px (v9: two, the columns' heading is gone); the gaps between sections ≥ 80
 *   VV8-16 notice → rail → columns (v9: the notice opens the section; the manuscript card is on the rail)
 *   VV8-17 RETIRED by Versions v9 → VV9-11 (every panel field at least 44px tall)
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
/* Versions v11: a version's "column" is its open card (select its tile first) */
const col = (vid: string) => vis(`[data-vv11="open"][data-id="${vid}"]`);
const pickTile = async (page: Page, vid: string) => { await page.locator(vis(`[data-vv11="tile"][data-id="${vid}"]`)).click(); await page.waitForTimeout(400); };
/* Versions v14: no tabs in the open version; its four sections are all there at once */
const openResults = pickTile;
/** One version's figure, query rows and samples, read through the open card (VV8-11's figures follow the swap). */
const openRead = async (page: Page, vid: string) => {
  await pickTile(page, vid);
  const n = await page.evaluate(() => { const bs = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv11="open"] [data-vv10="sm-more"]')]; bs.forEach((b) => b.click()); return bs.length; });
  if (n) await page.waitForTimeout(300);
  const samples = await page.locator(`${col(vid)} [data-vv8="sample"]`).evaluateAll((xs) => xs.map((x) => ({ label: (x.querySelector('[data-vv8="sample-label"]') as HTMLElement).innerText, n: Number((x.querySelector('[data-vv8="sample-n"]') as HTMLElement).dataset.n) })));
  /* Versions v14: the figure's first line */
  const fig = (await page.locator(`${col(vid)} [data-vv8="col-fig"]`).innerText()).split("\n")[0].replace(/\s+/g, " ").trim();
  const qrows = await page.locator(`${col(vid)} [data-vv8="qrow"]`).evaluateAll((xs) => xs.map((x) => (x as HTMLElement).dataset.id!));
  const all = /See all (\d+) in the Query Centre/.exec(await page.locator(`${col(vid)} [data-vv8="see-all"]`).innerText().catch(() => ""))?.[1];
  /* "{n} queries": v8's count line is gone; "See all {n} in the Query Centre" carries the same n */
  return { id: vid, fig, whoN: all ? `${all} queries` : "", qrows, samples };
};
const hit = (vid: string) => vis(`[data-vv7="card-hit"][data-id="${vid}"]`);
const toastUndo = async (page: Page) => { const u = page.locator(".sa-toast-undo:visible").first(); if (!(await u.waitFor({ timeout: 10_000 }).then(() => true, () => false))) return false; await u.click(); await page.waitForTimeout(1500); return true; };
const toastText = async (page: Page) => (await page.locator(".sa-toast:visible").last().innerText({ timeout: 3000 }).catch(() => "")).replace(/\s+/g, " ");

async function openBook(page: Page, book: string, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const lv = F[book].versions.filter((v) => !v.archived);
  /* Versions v11: the list's tiles (the columns are gone) */
  if (lv.length) await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(lv.length, { timeout: 30_000 });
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
/* Versions v10: a column shows three sample rows and "and n more"; every reading here opens the rest first */
const openMore = async (page: Page) => {
  const n = await page.evaluate(() => { const bs = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv10="sm-more"]')]; bs.forEach((b) => b.click()); return bs.length; });
  if (n) await page.waitForTimeout(300);
};
const colsNow = async (page: Page): Promise<ColBox[]> => { await openMore(page); return colsRead(page); };
const colsRead = (page: Page): Promise<ColBox[]> => page.evaluate((rs) => {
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
      samples: [...c.querySelectorAll<HTMLElement>('[data-vv8="sample"]')].map((x) => ({ label: x.querySelector<HTMLElement>('[data-vv8="sample-label"]')!.innerText, n: Number(x.querySelector<HTMLElement>('[data-vv8="sample-n"]')!.dataset.n) })),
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
    /* Versions v11 (6 Dec): the at-rest locks VV8-1, 2, 3, 9, 10, 12, 15 and 16 and the selection lock VV8-14 are RETIRED with
       what they measured (the columns, the tree, the timeline, the rail, the section heads) — tests/e2e/RETIRED-versions-v9-v10.md.
       VV8-13 (the panel's "i" buttons) is kept, on its own. */
    test("VV8-13 the panel's two \"i\" buttons", async ({ page }) => {
      await openBook(page, BOOK, vp);
      if (M("VV8-13")) await css(page, ".v7j .v8-inf[data-tip]::after { display: none !important; }");
      const L13 = new Ledger(`VV8-13-${vp.width}`);
      await page.locator(vis('[data-vv2="header"] [data-mph="new"]')).click();
      await page.locator('[data-vv9="name"]').waitFor({ timeout: 10_000 }); await page.waitForTimeout(600);
      for (const [probe, want] of [["inf-from", TIP_FROM], ["inf-changes", TIP_CHANGES]] as const) {
        const sel = `[data-journey="vv9-new"] [data-vv8="${probe}"]`;
        await page.locator(sel).hover(); await page.waitForTimeout(350);
        const h = await tipShown(page, sel);
        L13.check(`${probe}: hover shows the ref's text`, h.opacity > 0.9 && h.display !== "none" && h.content === want, JSON.stringify(h));
        await keyFocus(page, sel);
        const f = await tipShown(page, sel);
        L13.check(`${probe}: keyboard focus shows it`, f.opacity > 0.9 && f.display !== "none" && f.content === want, JSON.stringify(f));
      }
      await page.mouse.move(2, 2);
      L13.done(4);
    });
  });
}

/* ── the journeys: writes, each undone in the same test; at 1512 only ── */
test.describe("VV8 journeys @ 1512", () => {
  const vp = VPS[0];

  test("VV8-5 the panel's errors", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV8-5")) await css(page, '.v7j [data-vv9="err"] { visibility: hidden !important; }');
    const before = emu("ms", BOOK);
    await page.locator(vis('[data-vv2="header"] [data-mph="new"]')).click();
    await page.locator('[data-vv9="name"]').waitFor({ timeout: 10_000 }); await page.waitForTimeout(500);
    const L5 = new Ledger("VV8-5");
    const err = async () => { const e = page.locator('[data-vv9="err"]'); return (await e.isVisible().catch(() => false)) && (await e.evaluate((x) => getComputedStyle(x).visibility)) !== "hidden" ? (await e.innerText()).trim() : ""; };
    await page.locator('[data-vv9="save"]').click(); await page.waitForTimeout(800);
    L5.check('no name: "Give it a name first." in the footer', (await err()) === "Give it a name first.", await err());
    L5.check("no name: focus moved to Name", await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.vv9 === "name"), "");
    L5.check("no name: nothing written", emu("ms", BOOK) === before, "");
    await page.locator('[data-vv9="name"]').fill("Nothing changed");
    await page.locator('[data-vv9="save"]').click(); await page.waitForTimeout(800);
    L5.check('no change: "Add at least one change." in the footer', (await err()) === "Add at least one change.", await err());
    L5.check("no change: focus moved to the change field", await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.vv9 === "ch"), "");
    L5.check("no change: nothing written", emu("ms", BOOK) === before, "");
    L5.done(6);
  });

  /* Versions v11: VV8-8 (a column's add and remove) is RETIRED → VV11-7 (the open version's "Add a change"). */

  test("VV8-11 change a sent query's version", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV8-11")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as Element | null)?.closest('[data-vv8="swap-opt"]')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true));
    const L = new Ledger("VV8-11");
    const from = byId(F[BOOK].inUse!), to = byId(id(1)), later = byId(id(4));
    /* Versions v11: the query rows are in the open version's Results */
    await openResults(page, from.id);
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
    const cs = [await openRead(page, from.id), await openRead(page, to.id)];
    for (const v of [from, to]) {
      const f = byId(v.id, F2), c = cs.find((x) => x.id === v.id)!;
      /* Versions v14: eight rows, newest first, then "See all {n}" */
      L.check(`${v.name}: figure, count and list follow (${f.sent})`, f.sent === v.sent + (v.id === to.id ? 1 : -1) && c.fig.endsWith(`of ${f.sent} asked for more`) && c.whoN === `${f.sent} queries` && c.qrows.length === Math.min(8, f.sent), `${c.fig} · ${c.whoN} · ${c.qrows.length}`);
      /* Versions v15: "What agents have seen" has no "No sample recorded" row; the opening rows sum to sent less those */
      L.check(`${v.name}: opening samples sum to ${f.sent} less the ${f.noSample} with none recorded`, c.samples.filter((s) => Object.keys(f.opening).some((k) => openingLabel(k) === s.label)).reduce((s, x) => s + x.n, 0) === f.sent - f.noSample && noSampleN(c) === 0, JSON.stringify(c.samples));
    }
    L.check(`the row is now in ${to.name}'s list`, cs.find((x) => x.id === to.id)!.qrows.includes(qid) && !cs.find((x) => x.id === from.id)!.qrows.includes(qid), "");
    await toastUndo(page);
    const q1 = emu("q", qid);
    L.check("Undo puts the query back", q1 === q0, q1);
    const F3: Facts = JSON.parse(emu("facts"));
    L.check("and both versions' figures", byId(from.id, F3).sent === from.sent && byId(to.id, F3).sent === to.sent, "");
    L.done(12);
  });

});
