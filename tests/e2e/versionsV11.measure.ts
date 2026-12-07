/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV11 — Versions v11's locks on the rendered page (design-refs/versions-v11), over the emulator's harness account with
 * tests/e2e/vv7Emu.mjs's books (vv7-ms five live versions and one archived, vv7-early two, vv7-pre day one).
 *
 *   VV11-1  the content's edges equal Query letters' at 1512 and 1280; no sideways page scroll
 *   VV11-2  no rail, manuscript card, columns, tree heading or timeline
 *   VV11-3  one tile per live version; the version in use selected and open; selecting another writes nothing
 *   VV11-4  "Show how they connect": the tree order and indent, the link's two words, never saved
 *   VV11-5  "Use for new queries" moves the pill on the tile and the bar; the toast; Undo
 *   VV11-6  the tablist: "The changes" on load, the chosen tab kept across selections, arrow keys
 *   VV11-7  "Add a change" always visible; Enter adds one, a three-line paste three, remove one; Original's note
 *   VV11-8  "Replies so far" equals the facts; nothing sent → "Not sent yet", no steps
 *   VV11-9  "Most asked for more" on exactly the version the rule names
 *   VV11-10 batches by month: the columns, the 6-day rule, the block's month and its tag
 *   VV11-11 a block selects its version, shows Results and brings the open version into view
 *   VV11-12 Archive's absence on Original and the version in use; archive and Bring back
 *   VV11-13 day one: its copy, the example, no Tab stop or click in a picture, both buttons open the panel
 *   VV11-14 the first save ends day one
 *   VV11-15 the explainer's close is remembered under Versions' own key
 *   VV11-16 every button and field at least 44px tall
 *   VV11-17 (v11.1 fix A) on every Materials tab the active tab is the colour of the sheet under it
 *   VV11-18 (v11.1 fix B) the bar's line: "{words} words · saved {date}", or "Saved {date}" with no word count
 *   VV11-19 (v11.1 fix C) the guide chip never overlaps a tab, at 1512, 1280 and 1100
 * v11.1 also re-points VV11-3 (ruling 6: the selected tile is Query letters' selected row; mutation key VV11-3s),
 * VV11-10 (ruling 4: one case each way; VV11-10a, VV11-10b) and VV11-14 (ruling 5: two tiles, the header row and
 * "When they went" after the first save; the one-live-version half keeps its v11 break as VV11-14b).
 *
 * ⚠️ EXPECTED FIGURES ARE THE FIXTURE'S OWN ARITHMETIC (`vv7Emu.mjs facts`), never lib/versionsV2's.
 * ⚠️ `VV11_MUTATE=<lock>[,<lock>…]` (or ALL) applies those locks' named breaks IN THE PAGE (a style or a script injected by the
 *    test; nothing in src/ changes). A lock green under its break is unproved. `VV11_SHOTS=1` writes the report's
 *    screenshots (reports/versions-v11/shots).
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV11.measure.ts`. Every write here is undone in the same test.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { openRoute } from "./measure";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

test.describe.configure({ mode: process.env.VV11_MUTATE ? "default" : "serial" });
test.setTimeout(420_000);
const DIR = "reports/versions-v11";
const MUT = process.env.VV11_MUTATE ?? "";
const LOCKS = [...Array.from({ length: 19 }, (_, i) => `VV11-${i + 1}`), "VV11-3s", "VV11-10a", "VV11-10b", "VV11-14b", "VV11-17q"];
const MUTS = new Set(MUT === "ALL" ? LOCKS : MUT.split(",").filter(Boolean));
const M = (k: string) => MUTS.has(k);
const SHOTS = process.env.VV11_SHOTS === "1";
const VPS = [{ width: 1512, height: 982 }, { width: 1280, height: 800 }];
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; saved: string; sent: number; replied: number; more: number; full: number; changes: string[] };
type Facts = Record<string, { inUse: string | null; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms", EARLY = "vv7-early", PRE = "vv7-pre", GAP = "vv7-gap";
const live = (b = BOOK) => F[b].versions.filter((v) => !v.archived);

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
const shot = async (page: Page, name: string) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const toView = (page: Page, sel: string, block: "center" | "start" = "start") => page.locator(sel).first().evaluate((e, b) => e.scrollIntoView({ block: b, behavior: "instant" as ScrollBehavior }), block).then(() => page.waitForTimeout(400));

async function openBook(page: Page, book: string, vp: { width: number; height: number }, keepCard = false) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate(({ b, keep }) => {
    localStorage.setItem("scriptally_active_manuscript_id", b);
    if (!keep) for (const k of Object.keys(localStorage)) if (k.startsWith("sa.explainer.versions.")) localStorage.removeItem(k);
  }, { b: book, keep: keepCard });
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const lv = live(book);
  if (lv.length) await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(lv.length, { timeout: 30_000 });
  else await page.locator(vis('[data-vv11="day-one"]')).waitFor({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts")) as Facts;
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(live(EARLY).length, "fixture: two live versions").toBe(2);
});

test("VV11 screens", async ({ page }) => {
  test.skip(!SHOTS, "VV11_SHOTS=1 writes the report's screenshots");
  for (const vp of VPS) {
    await openBook(page, BOOK, vp);
    await shot(page, `everyday-${vp.width}`);
    await toView(page, vis('[data-vv11="workspace"]'));
    await shot(page, `workspace-${vp.width}`);
    await page.locator(vis('[data-vv11="tab"][data-t="results"]')).click();
    await page.waitForTimeout(300);
    await shot(page, `results-${vp.width}`);
    await page.locator(vis('[data-vv11="tab"][data-t="changes"]')).click();
    await page.locator(vis('[data-vv11="connect"]')).click();
    await page.waitForTimeout(300);
    await shot(page, `connect-${vp.width}`);
    if (await page.locator(vis('[data-vv11="batches"]')).count()) { await toView(page, vis('[data-vv11="batches-sec"]')); await shot(page, `batches-${vp.width}`); }
    if (await page.locator(vis('[data-vv11="archived-sec"]')).count()) { await toView(page, vis('[data-vv11="archived-sec"]'), "center"); await shot(page, `archived-${vp.width}`); }
    await openBook(page, EARLY, vp);
    await shot(page, `two-${vp.width}`);
    await openBook(page, PRE, vp);
    await shot(page, `day-one-${vp.width}`);
    for (const [pic, nm] of [["tweak", "day-one-tweak"], ["list", "day-one-save"], ["batches", "day-one-lands"]] as const) {
      await toView(page, vis(`[data-vv11="picture"][data-picture="${pic}"]`), "center");
      await shot(page, `${nm}-${vp.width}`);
    }
    await toView(page, vis('.v11-lp-end'), "center");
    await shot(page, `day-one-end-${vp.width}`);
    await openRoute(page, "/materials/letters", vp);
    await page.waitForTimeout(800);
    await shot(page, `query-letters-${vp.width}`);
  }
});

/* ══ the locks ═════════════════════════════════════════════════════════════════════════════════════════════════════ */
const tile = (id: string) => vis(`[data-vv11="tile"][data-id="${id}"]`);
const OPEN = vis('[data-vv11="open"]');
const byNum = (a: FV, b: FV) => a.num - b.num;
const toastUndo = async (page: Page) => { const u = page.locator(".sa-toast-undo:visible").first(); await u.waitFor({ timeout: 10_000 }); await u.click(); await page.waitForTimeout(1500); };
const pick = async (page: Page, id: string) => { await toView(page, tile(id), "center"); await page.locator(tile(id)).click(); await page.waitForTimeout(400); };
const openId = (page: Page) => page.locator(OPEN).getAttribute("data-id");
const tabOf = (page: Page) => page.locator(OPEN).getAttribute("data-tab");
const tileOrder = (page: Page) => page.locator(vis('[data-vv11="tile"]')).evaluateAll((ts) => ts.map((t) => t.getAttribute("data-id")));
/** the pill's owners: tiles and the open bar */
const pills = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((r) => r.getBoundingClientRect().width > 0)!;
  return {
    tiles: [...root.querySelectorAll('[data-vv11="tile"]')].filter((t) => [...t.querySelectorAll<HTMLElement>('[data-ql6="in-use"]')].some((x) => x.offsetWidth > 0)).map((t) => t.getAttribute("data-id")),
    bar: !!root.querySelector('[data-vv11="bar"] [data-ql6="in-use"]'),
    use: !!root.querySelector('[data-vv11="bar"] [data-vv11="use"]'),
  };
});
/** decision 4, worked out here from the fixture's figures */
const mostOf = (vs: FV[]): string | null => {
  const top = Math.max(0, ...vs.map((v) => v.more));
  if (top === 0) return null;
  const at = vs.filter((v) => v.more === top);
  const share = (v: FV) => (v.sent ? v.more / v.sent : 0);
  const best = Math.max(...at.map(share));
  const win = at.filter((v) => share(v) === best);
  return win.length === 1 ? win[0].id : null;
};
/** a version's tree order (decision 2) from the fixture: an archived parent hands on to the nearest live ancestor */
const treeOf = (vs: FV[]): { id: string; depth: number }[] => {
  const lv = vs.filter((v) => !v.archived).sort(byNum);
  const liveParent = (v: FV): string | null => { let p = vs.find((x) => x.id === v.parentId) ?? null; while (p && p.archived) p = vs.find((x) => x.id === p!.parentId) ?? null; return p?.id ?? null; };
  const out: { id: string; depth: number }[] = [];
  const walk = (pid: string | null, d: number) => { for (const v of lv.filter((x) => liveParent(x) === pid)) { out.push({ id: v.id, depth: Math.min(d, 4) }); walk(v.id, d + 1); } };
  walk(null, 0);
  return out;
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const mk = (day: string) => { const [y, m] = day.split("-").map(Number); return y * 12 + m - 1; };
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

test.beforeAll(() => {
  expect(live(GAP).length, "fixture: the gap book's two versions").toBe(2);
});

/* ── VV11-1 the edges, at both widths ── */
test("VV11-1 the content's edges equal Query letters'", async ({ page }) => {
  const L = new Ledger("VV11-1");
  for (const vp of VPS) {
    await openRoute(page, "/materials/letters", vp);
    await page.locator('[data-mph="header"]:visible').first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(600);
    const ql = await page.locator('[data-mph="header"]:visible').first().evaluate((h) => { const r = h.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) }; });
    await openBook(page, BOOK, vp);
    if (M("VV11-1")) await css(page, '.vv11.ql5p { padding-left: 56px !important; padding-right: 56px !important; }');
    await page.waitForTimeout(300);
    const v = await page.locator(vis('[data-mph="header"]')).first().evaluate((h) => { const r = h.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) }; });
    const ws = await page.locator(vis('[data-vv11="workspace"]')).evaluate((h) => { const r = h.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) }; });
    L.check(`${vp.width}: the header's left and right edges equal Query letters'`, v.l === ql.l && v.r === ql.r, `versions ${JSON.stringify(v)} · letters ${JSON.stringify(ql)}`);
    L.check(`${vp.width}: the list and open version share the header's edges`, ws.l === v.l && ws.r === v.r, JSON.stringify(ws));
    const side = await page.evaluate(() => { const sc = document.querySelector<HTMLElement>('[data-vv2="page"]')?.closest<HTMLElement>(".wpg-scroll"); return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, sc: sc ? sc.scrollWidth - sc.clientWidth : -1 }; });
    L.check(`${vp.width}: no sideways page scroll`, side.doc <= 0 && side.sc <= 0, JSON.stringify(side));
  }
  L.done(6);
});

/* ── VV11-2, 3 the page at rest ── */
test("VV11-2, 3 at rest: nothing retired, the version in use open", async ({ page }) => {
  const L2 = new Ledger("VV11-2"), L3 = new Ledger("VV11-3");
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-2")) await page.evaluate(() => { const w = document.querySelector('[data-vv2="page"] [data-vv11="workspace"]'); const c = document.createElement("div"); c.setAttribute("data-vv8", "col"); c.textContent = "Original"; w?.after(c); });
  if (M("VV11-3")) await page.locator(vis('[data-vv11="tile"]')).first().click();
  await page.waitForTimeout(300);
  const t = await page.locator(vis("")).first().innerText();
  for (const [sel, what] of [['[data-vv8="rail"]', "rail"], ['[data-vv9="ms-card"]', "manuscript card"], ['[data-vv10="ms"]', "v10 manuscript card"], ['[data-vv8="col"]', "columns"], ['[data-vv8="tree-sec"]', "tree section"], ['[data-vv8="tl-sec"]', "timeline"], [".v7-tl", "timeline grid"], [".v7-card", "tree cards"]] as const)
    L2.check(`no ${what}`, (await page.locator(vis(sel)).count()) === 0, sel);
  L2.check('no "How your versions connect" heading', !t.includes("How your versions connect"), "");
  L2.check('no "When each version went out" heading', !t.includes("When each version went out"), "");
  const lv = live().sort(byNum);
  const ids = await tileOrder(page);
  L3.check("one tile per live version, number order", JSON.stringify(ids) === JSON.stringify(lv.map((v) => v.id)), JSON.stringify(ids));
  const inUse = F[BOOK].inUse!;
  L3.check("the version in use is the selected tile", (await page.locator(vis('[data-vv11="tile"][aria-pressed="true"]')).getAttribute("data-id")) === inUse, inUse);
  L3.check("the version in use is open on the right", (await openId(page)) === inUse, String(await openId(page)));
  const before = emu("ms", BOOK);
  const other = lv.find((v) => v.id !== inUse && !v.original)!;
  await pick(page, other.id);
  L3.check(`selecting ${other.name} opens it`, (await openId(page)) === other.id && (await page.locator(tile(other.id)).getAttribute("aria-pressed")) === "true", String(await openId(page)));
  L3.check("selecting writes nothing", emu("ms", BOOK) === before, "");
  /* v11.1 ruling 6: the selected tile is Query letters' selected row exactly — every paint, read against Query letters'
     own selected row in this run (both are the item in use, so both discs carry `.on`) */
  const paint = (sel: string) => page.locator(sel).first().evaluate((t) => {
    const cs = (e: Element | null, pseudo?: string) => { if (!e) return null; const c = getComputedStyle(e, pseudo); return [c.backgroundColor, c.color, c.boxShadow, c.borderRadius].join(" | "); };
    const af = getComputedStyle(t, "::after");
    return { tile: cs(t), after: [af.content, af.borderLeftColor, af.right, af.display].join(" | "), name: cs(t.querySelector(".ql6-vr-n")), line: cs(t.querySelector(".ql6-vr-s")),
      disc: cs(t.querySelector(".ql6-li")), pill: cs(t.querySelector(".ql6-use")) };
  });
  /* Query letters' fixture book (queryLettersV6's seed-ms-1: three letters, one in use) */
  await page.evaluate(() => localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"));
  await openRoute(page, "/materials/letters", VPS[0]);
  await page.locator('[data-ql="page"]:visible [data-ql6="row"][aria-pressed="true"]').first().waitFor({ timeout: 30_000 });
  const ql = await paint('[data-ql="page"]:visible [data-ql6="row"][aria-pressed="true"]');
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-3s")) await css(page, `.vv11.ql6p .ql6-vr[aria-pressed="true"] { background: #fff; color: var(--sp-ink); box-shadow: inset 0 0 0 2px var(--sp-anthracite), 0 16px 28px -18px rgba(42, 58, 82, .55); }
    .vv11.ql6p .ql6-vr[aria-pressed="true"]::after { display: none; }`);
  const vv = await paint(vis(`[data-vv11="tile"][aria-pressed="true"]`));
  for (const k of Object.keys(ql) as (keyof typeof ql)[]) L3.check(`ruling 6: the selected tile's ${k} paints as Query letters' selected row's`, vv[k] === ql[k], `versions ${vv[k]} · letters ${ql[k]}`);
  L2.done(10); L3.done(11);
});

/* ── VV11-4 the tree ── */
test("VV11-4 Show how they connect", async ({ page }) => {
  const L = new Ledger("VV11-4");
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-4")) await page.evaluate(() => sessionStorage.setItem("vv11.mut.connect", "1"));
  const link = page.locator(vis('[data-vv11="connect"]'));
  L.check('the link reads "Show how they connect", not pressed', (await link.innerText()) === "Show how they connect" && (await link.getAttribute("aria-pressed")) === "false", await link.innerText());
  await link.click(); await page.waitForTimeout(400);
  const want = treeOf(F[BOOK].versions);
  const got = await page.locator(vis('[data-vv11="row"]')).evaluateAll((rs) => rs.map((r) => ({ id: r.querySelector('[data-vv11="tile"]')!.getAttribute("data-id")!, depth: Number(r.getAttribute("data-depth")), left: Math.round(r.querySelector('[data-vv11="tile"]')!.getBoundingClientRect().left) })));
  L.check("the tiles reorder into the tree (each under its parent's subtree)", JSON.stringify(got.map((g) => [g.id, g.depth])) === JSON.stringify(want.map((w) => [w.id, w.depth])), JSON.stringify(got.map((g) => [g.id, g.depth])));
  const x0 = got[0]?.left ?? 0;
  L.check("each level indents 30px", got.every((g) => g.left - x0 === g.depth * 30), JSON.stringify(got.map((g) => g.left - x0)));
  L.check('pressed: the link reads "Show as a plain list"', (await link.innerText()) === "Show as a plain list" && (await link.getAttribute("aria-pressed")) === "true", await link.innerText());
  await link.click(); await page.waitForTimeout(400);
  L.check("pressed again: number order", JSON.stringify(await tileOrder(page)) === JSON.stringify(live().sort(byNum).map((v) => v.id)), "");
  await link.click(); await page.waitForTimeout(300);
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-4") && await page.evaluate(() => sessionStorage.getItem("vv11.mut.connect") === "1")) { await page.locator(vis('[data-vv11="connect"]')).click(); await page.waitForTimeout(300); }
  L.check("a reload starts in number order, not pressed", JSON.stringify(await tileOrder(page)) === JSON.stringify(live().sort(byNum).map((v) => v.id)) && (await page.locator(vis('[data-vv11="connect"]')).getAttribute("aria-pressed")) === "false", "");
  await page.evaluate(() => sessionStorage.removeItem("vv11.mut.connect"));
  L.done(6);
});

/* ── VV11-5 use for new queries ── */
test("VV11-5 Use for new queries", async ({ page }) => {
  const L = new Ledger("VV11-5");
  await openBook(page, BOOK, VPS[0]);
  const was = F[BOOK].inUse!;
  const to = live().sort(byNum).find((v) => v.id !== was && !v.original)!;
  const before = emu("ms", BOOK);
  await pick(page, to.id);
  let p = await pills(page);
  L.check(`${to.name} not in use: "Use for new queries" in its bar, no pill`, p.use && !p.bar, JSON.stringify(p));
  await page.locator(vis('[data-vv11="use"]')).click(); await page.waitForTimeout(1500);
  if (M("VV11-5")) await page.evaluate(({ was, to }) => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((r) => r.getBoundingClientRect().width > 0)!;
    const pill = root.querySelector(`[data-vv11="tile"][data-id="${to}"] [data-ql6="in-use"]`);
    /* never move a node React owns (it crashes the page): hide the real pill, add a copy to the old tile */
    if (pill) { const c = pill.cloneNode(true); (pill as HTMLElement).style.display = "none"; root.querySelector(`[data-vv11="tile"][data-id="${was}"] [data-vv11="tile-name"]`)?.after(c); }
  }, { was, to: to.id });
  p = await pills(page);
  L.check("the pill moves to its tile, only", JSON.stringify(p.tiles) === JSON.stringify([to.id]), JSON.stringify(p.tiles));
  L.check("and to its bar", p.bar && !p.use, JSON.stringify(p));
  const toast = await page.locator(".sa-toasts:visible").innerText().catch(() => "");
  L.check("the existing toast", toast.includes(`${to.name} is now in use for new queries. Queries already sent don't change.`), toast);
  L.check("the write: in use is now this version", JSON.parse(emu("ms", BOOK)).inUseBookVersionId === to.id, "");
  await toastUndo(page);
  p = await pills(page);
  L.check("Undo moves it back", JSON.stringify(p.tiles) === JSON.stringify([was]) && emu("ms", BOOK) === before, JSON.stringify(p.tiles));
  L.done(6);
});

/* ── VV11-6 the tabs ── */
test("VV11-6 the tabs", async ({ page }) => {
  const L = new Ledger("VV11-6");
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-6")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest('[data-vv11="tile"]')) setTimeout(() => document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv11="open"] [data-vv11="tab"][data-t="changes"]')?.click(), 60); }, true));
  const tab = (t: string) => page.locator(vis(`[data-vv11="open"] [data-vv11="tab"][data-t="${t}"]`));
  L.check("a real tablist", (await page.locator(vis('[data-vv11="open"] [role="tablist"] [role="tab"]')).count()) === 2, "");
  L.check('"The changes" selected on load', (await tabOf(page)) === "changes" && (await tab("changes").getAttribute("aria-selected")) === "true", String(await tabOf(page)));
  await tab("results").click(); await page.waitForTimeout(300);
  L.check('"Results" chosen', (await tabOf(page)) === "results" && (await tab("results").getAttribute("aria-selected")) === "true", "");
  const other = live().sort(byNum).find((v) => v.id !== F[BOOK].inUse)!;
  await pick(page, other.id); await page.waitForTimeout(300);
  L.check(`another version (${other.name}): "Results" still selected`, (await openId(page)) === other.id && (await tabOf(page)) === "results", String(await tabOf(page)));
  await tab("results").focus();
  await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(300);
  const a = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-t"));
  L.check("ArrowLeft moves to (and selects) The changes", a === "changes" && (await tabOf(page)) === "changes", String(a));
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(300);
  L.check("ArrowRight moves back to Results", (await tabOf(page)) === "results", String(await tabOf(page)));
  L.done(6);
});

/* ── VV11-7 the changes ── */
test("VV11-7 add a change, paste three, remove one; Original", async ({ page }) => {
  const L = new Ledger("VV11-7");
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-7")) await css(page, '.vv11 [data-vv11="open"] [data-vv8="add-in"], .vv11 [data-vv11="open"] [data-vv8="add"] { display: none !important; }');
  const v = live().filter((x) => !x.original && x.changes.length <= 3).sort(byNum)[0];
  const before = emu("ms", BOOK);
  await pick(page, v.id);
  const add = page.locator(vis('[data-vv11="open"] [data-vv8="add-in"]'));
  L.check('"Add a change" visible without pressing anything', await add.isVisible().catch(() => false), "");
  const n0 = await page.locator(vis('[data-vv11="open"] [data-vv8="change"]')).count();
  L.check(`heading: "${v.changes.length} change${v.changes.length === 1 ? "" : "s"} from …"`, (await page.locator(vis('[data-vv11="open"] [data-box="changes"] [data-vv11="box-h"]')).innerText()).startsWith(`${v.changes.length} change`), "");
  if (await add.isVisible().catch(() => false)) {
    await add.fill("Opened on the storm"); await page.keyboard.press("Enter"); await page.waitForTimeout(1500);
    L.check("Enter adds one", (await page.locator(vis('[data-vv11="open"] [data-vv8="change"]')).count()) === n0 + 1, "");
    await add.evaluate((el) => { el.focus(); const dt = new DataTransfer(); dt.setData("text/plain", "Cut the map\nNamed the ship\nMoved the storm"); el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); });
    await page.waitForTimeout(1500);
    L.check("a three-line paste adds three", (await page.locator(vis('[data-vv11="open"] [data-vv8="change"]')).count()) === n0 + 4, String(await page.locator(vis('[data-vv11="open"] [data-vv8="change"]')).count()));
    await page.locator(vis('[data-vv11="open"] [data-vv8="change-rm"]')).last().click(); await page.waitForTimeout(1500);
    L.check("remove takes one away", (await page.locator(vis('[data-vv11="open"] [data-vv8="change"]')).count()) === n0 + 3, "");
    for (let k = 0; k < 3; k++) { await page.locator(vis('[data-vv11="open"] [data-vv8="change-rm"]')).last().click(); await page.waitForTimeout(1500); }
  } else for (let k = 0; k < 3; k++) L.check(`add/paste/remove ${k + 1}: no field to use`, false, "the field is hidden");
  const changesOf = (j: string) => ((JSON.parse(j).bookVersions as { id: string; changes?: string[] }[]).find((x) => x.id === v.id)?.changes ?? []).join("|");
  L.check("the run leaves the version's changes as it found them", changesOf(emu("ms", BOOK)) === changesOf(before), changesOf(emu("ms", BOOK)));
  const o = live().find((x) => x.original)!;
  await pick(page, o.id);
  L.check('Original: "Where you started"', (await page.locator(vis('[data-vv11="open"] [data-box="changes"] [data-vv11="box-h"]')).innerText()) === "Where you started", "");
  L.check("Original: the note, no field", (await page.locator(vis('[data-vv11="open"] [data-vv8="original-note"]')).innerText()) === "This is the manuscript before any changes. Every other version starts from it." && (await page.locator(vis('[data-vv11="open"] [data-vv8="add-in"]')).count()) === 0, "");
  L.done(8);
});

/* ── VV11-8, 9 Results ── */
test("VV11-8, 9 Replies so far and Most asked for more", async ({ page }) => {
  const L8 = new Ledger("VV11-8"), L9 = new Ledger("VV11-9");
  for (const book of [BOOK, EARLY, GAP]) {
    await openBook(page, book, VPS[0]);
    const lv = live(book).sort(byNum);
    const most = mostOf(lv);
    /* the mutations never edit or move a node React owns (that crashes the page): they hide it, strip its probe and add
       a copy beside it */
    if (M("VV11-8")) await page.evaluate((fig) => { new MutationObserver(() => {
      const f = document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv11="open"] [data-vv8="col-fig"]:not([data-mut])');
      if (!f || !/asked for more/.test(f.textContent ?? "") || f.textContent?.replace(/\s+/g, " ").trim() === fig) return;
      const c = f.cloneNode(false) as HTMLElement; c.setAttribute("data-mut", "1"); c.textContent = fig;
      f.removeAttribute("data-vv8"); f.style.display = "none"; f.after(c);
    }).observe(document.body, { subtree: true, childList: true }); }, `${lv[0].more} of ${lv[0].sent} asked for more`);
    if (M("VV11-9")) {
      const top = Math.max(...lv.map((v) => v.more));
      const lowest = lv.find((v) => v.more === top && top > 0)?.id ?? null;
      await page.evaluate((low) => { new MutationObserver(() => {
        const o = document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv11="open"]'); if (!o) return;
        const tag = o.querySelector<HTMLElement>('[data-vv11="most"]'); const fig = o.querySelector('[data-vv8="col-fig"]');
        if (o.dataset.id === low && !tag && fig && /asked for more/.test(fig.textContent ?? "")) { const t = document.createElement("span"); t.setAttribute("data-vv11", "most"); t.textContent = "Most asked for more"; fig.before(t); }
        else if (o.dataset.id !== low && tag && !tag.hasAttribute("data-mut")) { tag.removeAttribute("data-vv11"); tag.setAttribute("data-mut", "1"); tag.style.display = "none"; }
      }).observe(document.body, { subtree: true, childList: true }); }, lowest);
    }
    await page.locator(vis('[data-vv11="open"] [data-vv11="tab"][data-t="results"]')).click(); await page.waitForTimeout(300);
    for (const v of lv) {
      await pick(page, v.id);
      const fig = await page.locator(vis('[data-vv11="open"] [data-vv8="col-fig"]')).innerText();
      const steps = await page.locator(vis('[data-vv11="open"] [data-vv9="step"]')).evaluateAll((s) => s.map((x) => Number(x.getAttribute("data-n"))));
      if (v.sent) {
        L8.check(`${book} · ${v.name}: "${v.more} of ${v.sent} asked for more"`, fig.replace(/\s+/g, " ").trim() === `${v.more} of ${v.sent} asked for more`, fig);
        L8.check(`${book} · ${v.name}: the steps are ${v.replied}, ${v.more}, ${v.full}`, JSON.stringify(steps) === JSON.stringify([v.replied, v.more, v.full]), JSON.stringify(steps));
      } else {
        L8.check(`${book} · ${v.name}: "Not sent yet" only, no steps`, fig.trim() === "Not sent yet" && steps.length === 0, `${fig} · ${steps.length}`);
      }
      const has = (await page.locator(vis('[data-vv11="open"] [data-vv11="most"]')).count()) === 1;
      L9.check(`${book} · ${v.name}: ${most === v.id ? "carries" : "does not carry"} "Most asked for more"`, has === (most === v.id), String(has));
    }
    L9.check(`${book}: no tile carries the tag`, (await page.locator(vis('[data-vv11="tile"] [data-vv11="most"]')).count()) === 0, "");
  }
  L8.done(14); L9.done(12);
});

/* ── VV11-10, 11 batches by month ── */
test("VV11-10, 11 batches by month and a block's press", async ({ page }) => {
  const L10 = new Ledger("VV11-10"), L11 = new Ledger("VV11-11");
  await openBook(page, GAP, VPS[0]);
  if (M("VV11-10")) await page.evaluate(() => {
    /* a 7-day rule: the two blocks exactly 7 days apart become one */
    const bs = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv11="block"]')].filter((b) => b.closest('[data-vv11="batch-row"]')?.querySelector("b")?.textContent === "Shorter opening");
    if (bs.length === 2) { bs[1].remove(); bs[0].setAttribute("data-n", "2"); bs[0].querySelector("b")!.textContent = "2 sent"; }
  });
  const lv = live(GAP).sort(byNum);
  const t = todayIso();
  const want: string[] = [];
  for (let k = mk(lv[0].saved); k <= mk(t); k++) want.push(MONTHS[k % 12]);
  const months = await page.locator(vis('[data-vv11="month"]')).allInnerTexts();
  L10.check("the columns run from the earliest live version's saved month to this month", JSON.stringify(months) === JSON.stringify(want), JSON.stringify(months));
  const blocks = await page.locator(vis('[data-vv11="block"]')).evaluateAll((bs) => bs.map((b) => ({
    id: b.getAttribute("data-id"), first: b.getAttribute("data-first"), n: Number(b.getAttribute("data-n")), text: (b as HTMLElement).innerText.replace(/\s+/g, " ").trim(),
    tag: b.querySelector('[data-vv11="block-more"]')?.textContent ?? null, col: b.closest('[data-vv11="cell"]')?.getAttribute("data-key") ?? null })));
  const o = lv[0], s2 = lv[1];
  const ob = blocks.filter((b) => b.id === o.id), sb = blocks.filter((b) => b.id === s2.id);
  L10.check("days 1, 3, 8 and 20 make two batches, 3 and 1", JSON.stringify(ob.map((b) => b.n)) === "[3,1]", JSON.stringify(ob.map((b) => b.n)));
  L10.check('their dates: "2–9 Jun" and "21 Jun"', ob[0]?.text.includes("2–9 Jun") && ob[1]?.text.includes("21 Jun"), JSON.stringify(ob.map((b) => b.text)));
  L10.check("two queries exactly 7 days apart are two batches", JSON.stringify(sb.map((b) => b.n)) === "[1,1]", JSON.stringify(sb.map((b) => b.n)));
  L10.check("each block sits in the month of its first query", blocks.every((b) => b.col === String(mk(b.first!))), JSON.stringify(blocks.map((b) => [b.first, b.col])));
  L10.check('"1 asked for more" on the batches with one, no tag at zero', ob[0]?.tag === "1 asked for more" && ob[1]?.tag === null && sb[0]?.tag === "1 asked for more" && sb[1]?.tag === null, JSON.stringify(blocks.map((b) => b.tag)));
  const lines = await page.locator(vis('[data-vv11="batch-line"]')).allInnerTexts();
  L10.check('"4 queries in 2 batches", "2 queries in 2 batches"', JSON.stringify(lines) === JSON.stringify(["4 queries in 2 batches", "2 queries in 2 batches"]), JSON.stringify(lines));
  const saved = await page.locator(vis('[data-vv11="batch-row"]')).evaluateAll((rs) => rs.map((r) => ({ at: r.querySelector('[data-vv11="saved"]')?.closest('[data-vv11="cell"]')?.getAttribute("data-key"), pre: [...r.querySelectorAll('[data-vv11="cell"].pre')].map((c) => c.getAttribute("data-key")) })));
  L10.check('"Saved {date}" in each saved month; months before it tinted', saved[0]?.at === String(mk(o.saved)) && saved[0]?.pre.length === 0 && saved[1]?.at === String(mk(s2.saved)) && JSON.stringify(saved[1]?.pre) === JSON.stringify(Array.from({ length: mk(s2.saved) - mk(o.saved) }, (_, i) => String(mk(o.saved) + i))), JSON.stringify(saved));
  /* v11.1 ruling 4: the columns open on the earlier of (a) the earliest live version's save month and (b) the earliest
     batch's month. One case each way: vv7-gap is (a), vv7-ms (b). */
  const firstCol = async () => Number(await page.locator(vis('[data-vv11="month"]')).first().getAttribute("data-key"));
  if (M("VV11-10a")) await page.evaluate(() => { const m = document.querySelector('[data-vv2="page"] [data-vv11="month"]'); if (m) { (m as HTMLElement).style.display = "none"; m.removeAttribute("data-vv11"); } });
  const gapSaved = Math.min(...lv.map((v) => mk(v.saved)));
  const gapBatch = Math.min(...blocks.map((b) => mk(b.first!)));
  L10.check(`(a) vv7-gap: the save month (${gapSaved}) is earlier than the first batch's (${gapBatch}), and opens the columns`, gapSaved < gapBatch && (await firstCol()) === gapSaved, `${await firstCol()}`);
  await openBook(page, BOOK, VPS[0]);
  if (M("VV11-10b")) await page.evaluate(() => { const ms = [...document.querySelectorAll('[data-vv2="page"] [data-vv11="month"]')].slice(0, 2); for (const m of ms) { (m as HTMLElement).style.display = "none"; m.removeAttribute("data-vv11"); } });
  const msSaved = Math.min(...live().map((v) => mk(v.saved)));
  const msBatch = Math.min(...(await page.locator(vis('[data-vv11="block"]')).evaluateAll((bs) => bs.map((b) => b.getAttribute("data-first")!))).map(mk));
  L10.check(`(b) vv7-ms: the first batch's month (${msBatch}, Original's March queries) is earlier than any save (${msSaved}), and opens the columns`, msBatch < msSaved && (await firstCol()) === msBatch, `${await firstCol()}`);
  /* VV11-11 */
  if (M("VV11-11")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest('[data-vv11="block"]')) setTimeout(() => document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv11="open"] [data-vv11="tab"][data-t="changes"]')?.click(), 60); }, true));
  const target = live().sort(byNum).find((v) => v.id !== F[BOOK].inUse && v.sent > 0)!;
  L11.check("starts on The changes, another version open", (await tabOf(page)) === "changes" && (await openId(page)) !== target.id, "");
  const blk = page.locator(vis(`[data-vv11="block"][data-id="${target.id}"]`)).first();
  await toView(page, vis(`[data-vv11="block"][data-id="${target.id}"]`), "center");
  await blk.click(); await page.waitForTimeout(1200);
  L11.check(`the block selects ${target.name}`, (await openId(page)) === target.id && (await page.locator(vis(`[data-vv11="batch-row"][data-id="${target.id}"]`)).getAttribute("data-selected")) === "true", String(await openId(page)));
  L11.check('and shows "Results"', (await tabOf(page)) === "results", String(await tabOf(page)));
  const r = await page.locator(OPEN).evaluate((e) => { const b = e.getBoundingClientRect(); return { top: Math.round(b.top), h: window.innerHeight }; });
  L11.check("the open version is brought into view", r.top >= 0 && r.top < r.h * 0.6, JSON.stringify(r));
  L10.done(10); L11.done(4);
});

/* ── VV11-12 archive and Bring back ── */
test("VV11-12 Archive and Bring back", async ({ page }) => {
  const L = new Ledger("VV11-12");
  await openBook(page, BOOK, VPS[0]);
  const inject = async () => { if (M("VV11-12")) await page.evaluate(() => { const b = document.querySelector('[data-vv2="page"] [data-vv11="open"] [data-vv11="edit"]'); if (b && !b.parentElement?.querySelector('[data-vv11="archive"]')) { const x = document.createElement("button"); x.setAttribute("data-vv11", "archive"); b.parentElement!.appendChild(x); } }); };
  const o = live().find((v) => v.original)!, u = F[BOOK].inUse!;
  await pick(page, o.id); await inject();
  L.check("no Archive on Original", (await page.locator(vis('[data-vv11="open"] [data-vv11="archive"]')).count()) === 0, "");
  await pick(page, u); await inject();
  L.check("no Archive on the version in use", (await page.locator(vis('[data-vv11="open"] [data-vv11="archive"]')).count()) === 0, "");
  const v = live().sort(byNum).find((x) => !x.original && x.id !== u && x.sent > 0 && !live().some((c) => c.parentId === x.id))!;
  const before = emu("ms", BOOK);
  await pick(page, v.id);
  await page.locator(vis('[data-vv11="open"] [data-vv11="archive"]')).click(); await page.waitForTimeout(400);
  await page.locator('[data-vv7="arch-go"]:visible').click(); await page.waitForTimeout(1500);
  L.check(`archiving ${v.name} removes its tile`, (await page.locator(tile(v.id)).count()) === 0, "");
  L.check("and its batches row", (await page.locator(vis(`[data-vv11="batch-row"][data-id="${v.id}"]`)).count()) === 0, "");
  const strip = page.locator(vis(`[data-vv11="archived-sec"] [data-vv11="archived"][data-id="${v.id}"]`));
  L.check('and adds its strip under "Archived", with its figure', (await strip.count()) === 1 && (await strip.innerText()).includes(`${v.more} of ${v.sent} asked for more`), await strip.innerText().catch(() => ""));
  await strip.locator('[data-vv11="back"]').click(); await page.waitForTimeout(1500);
  L.check('"Bring back" puts the tile and its row back', (await page.locator(tile(v.id)).count()) === 1 && (await page.locator(vis(`[data-vv11="batch-row"][data-id="${v.id}"]`)).count()) === 1, "");
  L.check("its strip leaves", (await strip.count()) === 0, "");
  const flags = (j: string) => (JSON.parse(j).bookVersions as { id: string; archived?: boolean }[]).map((x) => `${x.id}:${!!x.archived}`).join(",");
  L.check("the archived flags are as they were", flags(emu("ms", BOOK)) === flags(before), flags(emu("ms", BOOK)));
  L.done(8);
});

/* ── VV11-13, 14 day one and the first save ── */
test("VV11-13, 14 day one, and the first save ends it", async ({ page }) => {
  const L13 = new Ledger("VV11-13"), L14 = new Ledger("VV11-14"), L18 = new Ledger("VV11-18");
  await openBook(page, PRE, VPS[0]);
  if (M("VV11-13")) await page.evaluate(() => document.querySelectorAll('[data-vv2="page"] [data-vv11="picture"]').forEach((p) => { p.removeAttribute("inert"); (p as HTMLElement).style.pointerEvents = "auto"; }));
  const day = page.locator(vis('[data-vv11="day-one"]'));
  const t = (await day.innerText()).replace(/\s+/g, " ");
  L13.check('"Find which version lands."', (await page.locator(vis('[data-vv11="day-one"] h1')).innerText()).replace(/\s+/g, " ") === "Find which version lands.", "");
  for (const h of ["Tweak it.", "Save it.", "See what lands.", "Got a tweak in mind? Save it as a version."]) L13.check(`"${h}"`, t.includes(h), "");
  L13.check("the example is The Glass Orchard (data-example: no picture draws a title)", (await day.getAttribute("data-example")) === "The Glass Orchard", "");
  L13.check("not the writer's title", !t.includes("The Salt Road"), "");
  L13.check("no header, explainer or notice", (await page.locator(vis('[data-mph="header"], [data-mex="card"], [data-vv8="notice"]')).count()) === 0, "");
  /* Tab never lands inside a picture */
  await page.locator(vis('[data-vv11="first-new"]')).focus();
  let inside = 0, steps = 0;
  for (; steps < 30; steps++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => !!(document.activeElement as HTMLElement | null)?.closest('[data-vv11="picture"]'))) inside++;
  }
  L13.check("Tab never lands inside a picture (30 presses)", inside === 0, `${inside} of ${steps}`);
  /* a click on a picture changes nothing and writes nothing */
  const before = emu("ms", PRE);
  const html0 = await day.innerHTML();
  for (const pic of ["page", "tweak", "list", "batches"]) {
    const el = page.locator(vis(`[data-vv11="picture"][data-picture="${pic}"]`));
    await toView(page, vis(`[data-vv11="picture"][data-picture="${pic}"]`), "center");
    const b = await el.boundingBox();
    if (b) await page.mouse.click(b.x + b.width * 0.3, b.y + b.height * 0.3);
    await page.waitForTimeout(300);
  }
  L13.check("clicking the pictures changes nothing", (await day.innerHTML()) === html0 && (await page.locator('[data-journey="vv9-new"]:visible').count()) === 0, "");
  L13.check("and writes nothing", emu("ms", PRE) === before, "");
  for (const b of ["first-new", "end-new"]) {
    await toView(page, vis(`[data-vv11="${b}"]`), "center");
    await page.locator(vis(`[data-vv11="${b}"]`)).click(); await page.waitForTimeout(600);
    L13.check(`"+ Create your first version" (${b}) opens the panel`, (await page.locator('[data-journey="vv9-new"]:visible').count()) === 1, "");
    await page.locator('[data-journey="vv9-new"]:visible').getByRole("button", { name: "Close", exact: true }).click(); await page.waitForTimeout(600);
  }
  /* VV11-14: the first save */
  await page.locator(vis('[data-vv11="first-new"]')).click(); await page.waitForTimeout(600);
  await page.locator('[data-vv9="name"]:visible').fill("Shorter opening");
  await page.locator('[data-vv9="ch"]:visible').fill("Cut the first scene");
  await page.locator('[data-vv9="save"]:visible').click(); await page.waitForTimeout(2000);
  if (M("VV11-14")) await css(page, '.vv11 [data-vv11="list-head"], .vv11 [data-vv11="batches-sec"] { display: none !important; }');
  if (M("VV11-18")) await page.evaluate(() => { new MutationObserver(() => {
    for (const m of document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv11="meta"]')) {
      if (!/^Saved /.test(m.textContent ?? "")) continue;
      const c = m.cloneNode(true) as HTMLElement; c.textContent = (m.textContent ?? "").replace(/^Saved /, "saved "); m.style.display = "none"; m.removeAttribute("data-vv11"); m.after(c);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true }); document.body.appendChild(document.createElement("i")); });
  await page.waitForTimeout(300);
  const saved = JSON.parse(emu("ms", PRE)) as { bookVersions?: { id: string; name: string }[] };
  L14.check("the save wrote Original and the new version (the first save's two)", (saved.bookVersions ?? []).map((v) => v.name).join(",") === "Original,Shorter opening", JSON.stringify(saved.bookVersions?.map((v) => v.name)));
  L14.check("day one is gone", (await page.locator(vis('[data-vv11="day-one"]')).count()) === 0, "");
  const tiles = await tileOrder(page);
  L14.check("a tile per version, the new one selected and open", tiles.length === 2 && (await openId(page)) === saved.bookVersions?.[1]?.id, JSON.stringify(tiles));
  /* v11.1 ruling 5: the first save makes two tiles, so the header row and "When they went" are there at once */
  L14.check('the "2 versions" header row shows', await page.locator(vis('[data-vv11="list-head"]')).isVisible() && (await page.locator(vis('[data-vv11="count"]')).innerText()) === "2 versions", "");
  L14.check('"When they went" shows', await page.locator(vis('[data-vv11="batches-sec"]')).isVisible(), "");
  /* VV11-18 (fix B): the new version has no word count → "Saved {date}"; Original has the book's → "{words} words · saved {date}" */
  const nv = (saved.bookVersions ?? [])[1] as { wordCount?: number | null } | undefined;
  L18.check("the first save's version has no word count (the case under test)", !nv?.wordCount, JSON.stringify(nv?.wordCount));
  const meta = () => page.locator(vis('[data-vv11="open"] [data-vv11="meta"]')).innerText();
  const DAY = "\\d{1,2} [A-Z][a-z]{2}( \\d{4})?";
  const m1 = await meta();
  L18.check('no word count: "Saved {date}", capital S', new RegExp(`^Saved ${DAY}$`).test(m1), m1);
  await pick(page, saved.bookVersions![0].id);
  const m0 = await meta();
  L18.check('with a word count: "92,000 words · saved {date}"', new RegExp(`^92,000 words · saved ${DAY}$`).test(m0), m0);
  await pick(page, saved.bookVersions![1].id);
  const m2 = await meta();
  L18.check('back on the new version: "Saved {date}" again', new RegExp(`^Saved ${DAY}$`).test(m2), m2);
  /* one live version: put Original in use and archive the new one, so the page has a single tile */
  await page.locator(tile(saved.bookVersions![0].id)).click(); await page.waitForTimeout(400);
  await page.locator(vis('[data-vv11="use"]')).click(); await page.waitForTimeout(1500);
  await page.locator(tile(saved.bookVersions![1].id)).click(); await page.waitForTimeout(400);
  await page.locator(vis('[data-vv11="open"] [data-vv11="archive"]')).click(); await page.waitForTimeout(400);
  await page.locator('[data-vv7="arch-go"]:visible').click(); await page.waitForTimeout(1500);
  if (M("VV11-14b")) await page.evaluate(() => { const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0); if (!r?.querySelector('[data-vv11="batches-sec"]')) { const s = document.createElement("section"); s.setAttribute("data-vv11", "batches-sec"); r?.querySelector('[data-vv11="workspace"]')?.after(s); } });
  L14.check("one live version: one tile", (await page.locator(vis('[data-vv11="tile"]')).count()) === 1, "");
  L14.check('no "{n} versions" header row', (await page.locator(vis('[data-vv11="list-head"]')).count()) === 0, "");
  L14.check('no "When they went" section', (await page.locator(vis('[data-vv11="batches-sec"]')).count()) === 0, "");
  console.log(emu("reset", PRE));
  L14.check("restored: vv7-pre has no versions again", !(JSON.parse(emu("ms", PRE)).bookVersions ?? []).length, "");
  L13.done(13); L14.done(9); L18.done(4);
});

/* ── VV11-15 the explainer ── */
test("VV11-15 the explainer's close is Versions' own", async ({ page }) => {
  const L = new Ledger("VV11-15");
  await openRoute(page, "/materials/letters", VPS[0]);
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("sa.explainer.query-letters.")) localStorage.removeItem(k); });
  await openRoute(page, "/materials/letters", VPS[0]);
  await page.waitForTimeout(1200);
  const qlCard = async () => page.locator('[data-mex="card"]:visible').count();
  const qlKey = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("sa.explainer.query-letters.")).length);
  const base = await qlCard();
  await openBook(page, BOOK, VPS[0]);
  const card = page.locator(vis('[data-mex="card"]'));
  L.check("the card shows; no header How it works while it does", (await card.count()) === 1 && (await page.locator(vis('[data-mph="how"]')).count()) === 0, "");
  await page.locator(vis('[data-mex="close"]')).click(); await page.waitForTimeout(400);
  if (M("VV11-15")) await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("sa.explainer.versions.")) localStorage.setItem(k.replace("sa.explainer.versions.", "sa.explainer.query-letters."), "1"); });
  L.check('closed: gone, "How it works" in the header', (await card.count()) === 0 && (await page.locator(vis('[data-mph="how"]')).innerText()) === "How it works", "");
  L.check("remembered under Versions' own key", await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("sa.explainer.versions."))), "");
  await openBook(page, BOOK, VPS[0], true);
  L.check("it stays closed after a reload", (await page.locator(vis('[data-mex="card"]')).count()) === 0 && (await page.locator(vis('[data-mph="how"]')).count()) === 1, "");
  L.check("Query letters' key is untouched", (await qlKey()) === 0, String(await qlKey()));
  await openRoute(page, "/materials/letters", VPS[0]);
  await page.waitForTimeout(1200);
  L.check(`Query letters' explainer is as it was (${base ? "showing" : "not showing for this book"})`, (await qlCard()) === base, `${await qlCard()} vs ${base}`);
  L.done(6);
});

/* ── VV11-16 44px ── */
test("VV11-16 every button and field at least 44px tall", async ({ page }) => {
  const L = new Ledger("VV11-16");
  const sweep = async (where: string) => {
    if (M("VV11-16")) await css(page, ".vv11 .v11-band .ql7-ia { width: 32px !important; height: 32px !important; }");
    const short = await page.evaluate(() => {
      const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
      return [...r.querySelectorAll<HTMLElement>("button, input, select, textarea")]
        .filter((e) => e.offsetParent !== null && !e.closest('[data-vv11="picture"]') && !e.closest('[class*="pck"]'))
        .map((e) => ({ h: Math.round(e.getBoundingClientRect().height * 10) / 10, what: e.getAttribute("data-vv11") ?? e.getAttribute("data-vv8") ?? e.getAttribute("data-mph") ?? e.getAttribute("data-mex") ?? e.className }))
        .filter((x) => x.h < 44);
    });
    L.check(`${where}: none under 44px`, short.length === 0, JSON.stringify(short));
  };
  await openBook(page, BOOK, VPS[0]);
  await sweep("the page, The changes");
  await page.locator(vis('[data-vv11="open"] [data-vv11="tab"][data-t="results"]')).click(); await page.waitForTimeout(300);
  await sweep("Results");
  const v = live().sort(byNum).find((x) => !x.original)!;
  await pick(page, v.id);
  await page.locator(vis('[data-vv11="open"] [data-vv11="edit"]')).click(); await page.waitForTimeout(400);
  await sweep("editing name and word count");
  await page.locator(vis('[data-vv8="edit-no"]')).click(); await page.waitForTimeout(300);
  await openBook(page, PRE, VPS[0]);
  await sweep("day one");
  L.done(4);
});

/* ══ Versions v11.1 ═══════════════════════════════════════════════════════════════════════════════════════════════ */
type RGB = [number, number, number];
const near = (a: RGB, b: RGB, tol = 2) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
const fmt = (a: RGB) => `rgb(${a.join(",")})`;
const pngOf = async (page: Page, x: number, y: number, w: number) => PNG.sync.read(await page.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: Math.max(1, Math.round(w)), height: 1 } }));
/** the most common colour in a 1px row (a doodle cannot outvote the ground; ST2-B4's reading) */
const rowMode = async (page: Page, x: number, y: number, w: number): Promise<RGB> => {
  const png = await pngOf(page, x, y, w);
  const n = new Map<string, number>();
  for (let i = 0; i < png.width; i++) { const k = [png.data[i * 4], png.data[i * 4 + 1], png.data[i * 4 + 2]].join(","); n.set(k, (n.get(k) ?? 0) + 1); }
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number) as RGB;
};
const MATERIALS = ["m-overview", "m-ms", "m-ver", "m-letters", "m-comps", "q-pkg"];
/** the Materials tabs, each made current by a click on the strip (the "+N" menu when a tab has left the strip) */
async function eachMaterialsTab(page: Page, width: number, height: number, mode: "rail" | "pinned", fn: (id: string) => Promise<void>) {
  if (!page.url().startsWith("http")) await openRoute(page, "/manuscripts/versions", { width, height });
  await page.evaluate((m) => { localStorage.setItem("scriptally:sidebar-collapsed", m === "rail" ? "1" : "0"); localStorage.setItem("scriptally:sidebar-pinned", m === "pinned" ? "1" : "0"); }, mode);
  await openRoute(page, "/manuscripts/versions", { width, height });
  await page.waitForTimeout(1200);
  for (const id of MATERIALS) {
    const cur = await page.locator('.ws-main [data-shell="tabs"] .is-cur').first().getAttribute("data-tab");
    if (cur !== id) {
      const t = page.locator(`.ws-main [data-shell="tabs"] [data-tab="${id}"]`).first();
      if (await t.count()) await t.click();
      else { await page.locator('.ws-main [data-shell="tabs"] button.ws-ftmore').first().click(); await page.locator(`.ws-main [role="menuitem"][data-sib="${id}"]`).first().click(); }
      await page.mouse.move(width - 30, height - 30);
      await page.waitForTimeout(1500);
    }
    await fn(id);
  }
}

/* ── VV11-17 the active tab is the sheet's colour, on every Materials tab ── */
test("VV11-17 the active tab is the colour of the sheet under it", async ({ page }) => {
  const L = new Ledger("VV11-17");
  for (const vp of VPS) {
    await eachMaterialsTab(page, vp.width, vp.height, "rail", async (id) => {
      if (M("VV11-17")) await css(page, ".ws-app:has(.vv11:not([data-stage-off] *)) .ws-main { --ink-tab: var(--ws-page) !important; }");
      /* Query letters v7.2's page starts at the tab bar; without `.ql5p` in the cool rule its tab kept --ws-page */
      if (M("VV11-17q")) await css(page, '.ws-app:has([data-ql="page"]:not([data-stage-off] *)) .ws-main { --ink-tab: var(--ws-page) !important; }');
      await page.waitForTimeout(200);
      const g = await page.evaluate(() => {
        const cur = [...document.querySelectorAll<HTMLElement>('.ws-main [data-shell="tabs"] .is-cur')].find((e) => e.getBoundingClientRect().width > 0)!;
        const bar = [...document.querySelectorAll<HTMLElement>(".ws-main .ws-pagebar")].find((e) => e.getBoundingClientRect().width > 0)!;
        const c = cur.getBoundingClientRect();
        return { id: cur.getAttribute("data-tab"), x: c.left, w: c.width, b: c.bottom, barB: bar.getBoundingClientRect().bottom, bg: getComputedStyle(cur).backgroundColor };
      });
      /* inside the tab: two rows up from its foot, clear of its name; the sheet: 4px under the bar, the tab's own width */
      const tab = await rowMode(page, g.x + 10, g.b - 6, Math.max(8, g.w - 20));
      const sheet = await rowMode(page, g.x, Math.ceil(g.barB) + 4, g.w);
      L.check(`${vp.width} · ${id}: the current tab is ${id}`, g.id === id, String(g.id));
      L.check(`${vp.width} · ${id}: the tab (${fmt(tab)}, computed ${g.bg}) equals the sheet under it (${fmt(sheet)})`, near(tab, sheet), "");
    });
  }
  L.done(24);
});

/* ── VV11-19 the guide chip never overlaps a tab ── */
test("VV11-19 the guide chip never overlaps a tab", async ({ page }) => {
  const L = new Ledger("VV11-19");
  let chips = 0;
  for (const mode of ["rail", "pinned"] as const) {
    for (const vp of [{ width: 1512, height: 900 }, { width: 1280, height: 800 }, { width: 1100, height: 800 }]) {
      await eachMaterialsTab(page, vp.width, vp.height, mode, async (id) => {
        if (M("VV11-19")) await css(page, `.ws-pagebar .ws-pageslot .pck-pill, .ws-pagebar .ws-pageslot .pck-pill .pck-pt { position: static !important; visibility: visible !important; pointer-events: auto !important; }
          .ws-pagebar .ws-pageslot .pck-pill { width: 192px !important; }`);
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const bar = [...document.querySelectorAll<HTMLElement>(".ws-main .ws-pagebar")].find((e) => e.getBoundingClientRect().width > 0)!;
          const chip = bar.querySelector<HTMLElement>('[data-pck="pill"]');
          const shown = !!chip && chip.checkVisibility({ visibilityProperty: true } as CheckVisibilityOptions) && chip.getBoundingClientRect().width > 0;
          const box = (e: Element) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; };
          const tabs = [...bar.querySelectorAll<HTMLElement>('[data-shell="tabs"] [data-tab], [data-shell="tabs"] .ws-ftmore')].map((t) => ({ id: t.getAttribute("data-tab") ?? "more", ...box(t) }));
          const label = chip?.querySelector<HTMLElement>(".pck-pt");
          return { shown, chip: chip && shown ? box(chip) : null, tabs, words: shown && !!label && label.checkVisibility({ visibilityProperty: true } as CheckVisibilityOptions) && label.getBoundingClientRect().width > 0,
            count: chip?.querySelector(".pck-pn")?.textContent ?? null, fold: chip?.closest("[data-fold]")?.getAttribute("data-fold") ?? null };
        });
        const hit = r.chip ? r.tabs.filter((t) => t.r > r.chip!.l + 0.5 && t.l < r.chip!.r - 0.5 && t.b > r.chip!.t && t.t < r.chip!.b).map((t) => t.id) : [];
        if (r.shown) chips++;
        L.check(`${mode} ${vp.width} · ${id}: the chip (${r.shown ? `${r.words ? "named" : `ring and "${r.count}"`}, ${Math.round(r.chip!.r - r.chip!.l)}px` : r.fold === "hide" ? "hidden" : "none"}) intersects no tab`, hit.length === 0, hit.join(", "));
      });
    }
  }
  L.check("a chip was on screen somewhere (the population is not empty)", chips > 0, String(chips));
  L.done(37);
});
