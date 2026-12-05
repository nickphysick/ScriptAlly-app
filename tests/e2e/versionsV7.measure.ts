/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV7 — Versions v7's locks on the rendered page (design-refs/versions-v7), at 1512 × 900 and 1280 × 800, over the
 * emulator's harness account with tests/e2e/vv7Emu.mjs's books (seeded once, before the run).
 *
 *   VV7-1  Original's card is the top-left card; Prologue cut is on Original's row; World-building first is lower
 *   VV7-2  every card's box has the same height (±1) and no descendant's box extends outside it
 *   VV7-3  no card contains any text of any version's changes
 *   VV7-4  "2 changes" on Prologue cut, "Where you started" on Original; the In use pill only on the in-use card
 *   VV7-5  hovering the link, hovering the line and focusing the link each open "From {parent} to {name}" and the
 *          changes; leaving closes it; Escape closes it
 *   VV7-6  the navy path runs from the open version to Original; selecting another version moves it
 *   VV7-7  funnels share one scale: fewer sent draws a shorter first band than the most-sent, in proportion
 *   VV7-8  no horizontal page overflow; the tree box scrolls only when cards would go under 216
 *   VV7-9  selecting a card shows the open sheet for it and the clicked card stays in view
 *   VV7-10 arrow keys: Left parent, Right first child, Up / Down the nearest card in the row above / below
 *   VV7-11 timeline rows = live versions; marks = that version's sent (Withdrawn left off, as on the card: follow-up, 3 Dec)
 *   VV7-12 Archive then Bring back restores the version, its parent link and its queries; Undo restores the snapshot
 *   VV7-13 New version from this preselects its parent; the saved version becomes the open version
 *   VV7-14 Pick them shows the "saved … after you sent" line only when the version was saved after the queried day
 *   VV7-17 the swap button on an open version's query row changes that query's version: it leaves one version's list and
 *          counts and joins the other's, the "saved … after you sent" line shows for a later version, and Undo puts
 *          both back (ruling 4, 3 Dec)
 *   VV7-18 the open sheet's {n} ("Latest 6 of {n}", "See all {n}", else its row count) equals the card's sent for every
 *          live version: Withdrawn is left out of both (ruling 8, 3 Dec); and each version's timeline marks equal its
 *          card's sent (follow-up, 3 Dec)
 *   H1, H2 (re-pointed from v6): the navy header's edges and top equal the Query Centre's (±1), its height the shared
 *          header's 227 (±1); the slim bar past it
 *
 * ⚠️ EXPECTED VALUES COME FROM THE FIXTURE'S OWN ARITHMETIC (`vv7Emu.mjs facts`), never from lib/versionsV2 or
 *    lib/versionsV7, and every population is asserted non-zero before anything is asserted over it.
 * ⚠️ `VV7_MUTATE=<lock>[,<lock>…]` (or ALL) applies those locks' named breaks IN THE PAGE (CSS, DOM, or an event
 *    listener) after it renders; nothing in src/ changes. A lock green under its break is unproved. `VV7_SHOTS=1`
 *    writes the report's screenshots (every ref screen at 1512, the tree at 1280).
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV7.measure.ts`. The run imports the committed snapshot and
 *    exports nothing; every write here is undone in the same test anyway.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: process.env.VV7_MUTATE ? "default" : "serial" });
test.setTimeout(300_000);
const DIR = "reports/versions-v7";
const MUT = process.env.VV7_MUTATE ?? "";
const LOCKS = ["VV7-1", "VV7-2", "VV7-3", "VV7-4", "VV7-5", "VV7-6", "VV7-7", "VV7-8", "VV7-9", "VV7-10", "VV7-11", "VV7-12", "VV7-13", "VV7-14", "VV7-17", "VV7-18", "H1", "H2"];
const MUTS = new Set(MUT === "ALL" ? LOCKS : MUT.split(",").filter(Boolean));
const M = (k: string) => MUTS.has(k);
const SHOTS = process.env.VV7_SHOTS === "1";
const VPS = [{ width: 1512, height: 900 }, { width: 1280, height: 800 }];
const CARD_MIN = 216; // restated ON PURPOSE: the lock must not read the number it checks
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; saved: string; changes: string[]; sent: number; replied: number; more: number; full: number; withdrawn: number };
type Facts = Record<string, { inUse: string | null; unrecorded: number; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms";
const id = (n: number) => `${BOOK}-bv-${n}`;
const live = () => F[BOOK].versions.filter((v) => !v.archived);
const byId = (vid: string) => F[BOOK].versions.find((v) => v.id === vid)!;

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
const card = (vid: string) => vis(`[data-vv7="card"][data-id="${vid}"]`);
const hit = (vid: string) => vis(`[data-vv7="card-hit"][data-id="${vid}"]`);

async function openBook(page: Page, book: string, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const n = F[book].versions.filter((v) => !v.archived).length;
  if (n) {
    await expect(page.locator(vis('[data-vv7="card"]'))).toHaveCount(n, { timeout: 30_000 });
    /* the facts land after the page: wait for the most-sent card's figure to say what the fixture holds */
    const top = F[book].versions.filter((v) => !v.archived).sort((a, b) => b.sent - a.sent)[0];
    await expect(page.locator(`${card(top.id)} [data-vv7="card-fig"]`)).toContainText(`${top.more} of ${top.sent}`, { timeout: 30_000 });
  }
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}
const scroller = (page: Page, y: number) => page.evaluate((v) => {
  const sc = [...document.querySelectorAll<HTMLElement>(".wpg-scroll")].find((e) => e.offsetHeight > 0 && e.querySelector('[data-vv2="page"]'));
  if (sc) sc.scrollTop = v;
}, y).then(() => page.waitForTimeout(700));
const shot = async (page: Page, name: string, full = false) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png`, fullPage: full }); } };
async function tall(page: Page, vp: { width: number; height: number }) {
  const h = await page.evaluate(() => { const sc = [...document.querySelectorAll<HTMLElement>(".wpg-scroll")].find((e) => e.offsetHeight > 0); return sc ? sc.scrollHeight + sc.getBoundingClientRect().top + 40 : 0; });
  await page.setViewportSize({ width: vp.width, height: Math.max(vp.height, Math.ceil(h)) });
  await page.waitForTimeout(600);
}
type CardBox = { id: string; x: number; y: number; ox: number; oy: number; w: number; h: number; text: string; sel: boolean; pills: number; out: string[] };
const cards = (page: Page): Promise<CardBox[]> => page.evaluate((rs) => {
  const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
  return [...r.querySelectorAll<HTMLElement>('[data-vv7="card"]')].map((c) => {
    const b = c.getBoundingClientRect();
    /* every descendant with a box, outside the card's box by more than half a pixel */
    const out = [...c.querySelectorAll<Element>("*")].flatMap((d) => {
      const e = d.getBoundingClientRect();
      if (e.width === 0 && e.height === 0) return [];
      return e.left < b.left - 0.5 || e.top < b.top - 0.5 || e.right > b.right + 0.5 || e.bottom > b.bottom + 0.5
        ? [`${d.tagName.toLowerCase()}.${(d.getAttribute("class") ?? "").split(" ")[0]} [${e.left.toFixed(0)},${e.top.toFixed(0)},${e.right.toFixed(0)},${e.bottom.toFixed(0)}]`] : [];
    });
    return { id: c.dataset.id!, x: b.left, y: b.top, ox: c.offsetLeft, oy: c.offsetTop, w: b.width, h: b.height, text: c.innerText, sel: c.dataset.selected === "true", pills: c.querySelectorAll('[data-vv7="in-use"]').length, out };
  });
}, ROOT);
const onLines = (page: Page) => page.evaluate((rs) => {
  const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
  return [...r.querySelectorAll<SVGPathElement>('[data-vv7="line"]')].map((p) => {
    const cs = getComputedStyle(p);
    return { id: p.dataset.id!, on: p.dataset.on === "true", stroke: cs.stroke, width: parseFloat(cs.strokeWidth) };
  });
}, ROOT);
/** the expected navy path: the version's stored parents up to Original, as line ids (a line is keyed by its child) */
const pathOf = (vid: string): string[] => { const out: string[] = []; for (let v = byId(vid); v.parentId; v = byId(v.parentId)) out.push(v.id); return out.sort(); };
const toastUndo = async (page: Page) => { const u = page.locator(".sa-toast-undo:visible").first(); await u.waitFor({ timeout: 10_000 }); await u.click(); await page.waitForTimeout(1500); };
const tryClick = async (page: Page, sel: string) => { try { await page.locator(sel).first().click({ timeout: 5000 }); return true; } catch { return false; } };

test.beforeAll(() => {
  console.log(emu("seed"));
  console.log(emu("founding", "on"));
  F = JSON.parse(emu("facts"));
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(F[BOOK].versions.filter((v) => v.archived && v.sent > 0).length, "fixture: an archived version with queries").toBe(1);
  expect(F[BOOK].unrecorded, "fixture: four queries with no version").toBe(4);
  expect(live().filter((v) => v.withdrawn > 0 && v.sent > 6).length, "fixture: Withdrawn on a version with more than six sent").toBeGreaterThan(0);
});

for (const vp of VPS) {
  test.describe(`VV7 @ ${vp.width}`, () => {
    test("the tree at rest: VV7-1, 2, 3, 4, 7, 8, 11 · H1, H2", async ({ page }) => {
      const head = (root: string) => page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0);
        const hd = r?.querySelector<HTMLElement>("header.qc1531-hd");
        const sc = r?.closest<HTMLElement>(".wpg-scroll");
        if (!hd || !sc) return null;
        const b = hd.getBoundingClientRect(), s = sc.getBoundingClientRect();
        return { left: b.left, right: b.right, height: b.height, top: b.top - s.top };
      }, root);
      await openRoute(page, "/queries", vp);
      await page.locator("[data-qc151='page']:visible header.qc1531-hd").first().waitFor({ timeout: 60_000 });
      await page.evaluate(async () => { await document.fonts.ready; }); await page.waitForTimeout(800);
      const qc = await head("[data-qc151='page']");
      await openBook(page, BOOK, vp);
      await shot(page, `01-tree-${vp.width}`);
      if (SHOTS && !MUT) { await tall(page, vp); await shot(page, `01-tree-full-${vp.width}`, true); await page.setViewportSize(vp); await page.waitForTimeout(600); }

      if (M("H1")) await css(page, ".vv7 .qc151.qc153.wsnh > .qc1531-hd.wsnh-hd.wsnh-hd.wsnh-hd { margin-top: 50px !important; }");
      if (M("H2")) await css(page, ".vv7 .qc156-slim { display: none !important; }");
      if (M("VV7-1")) await css(page, `.vv7 .v7-card[data-id="${id(0)}"] { left: 380px !important; }`);
      if (M("VV7-2")) await css(page, `.vv7 .v7-card[data-id="${id(2)}"] { height: 320px !important; } .vv7 .v7-card[data-id="${id(1)}"] .v7-foot { transform: translateY(90px); }`);
      if (M("VV7-3")) await page.evaluate((t) => { const f = document.querySelector('[data-vv2="page"] [data-vv7="card-fig"]'); if (f) f.append(` · ${t}`); }, byId(id(1)).changes[0]);
      if (M("VV7-4")) await page.evaluate(() => { const p = document.querySelector('[data-vv2="page"] [data-vv7="in-use"]'); const o = document.querySelector('[data-vv2="page"] [data-vv7="card"]:not([data-in-use]) [data-vv7="card-foot"]'); if (p && o) o.append(p.cloneNode(true)); });
      if (M("VV7-7")) await css(page, `.vv7 .v7-card[data-id="${id(3)}"] .v7-fun { transform: scaleY(2.4); }`);
      if (M("VV7-8")) await css(page, ".vv7 .v7-sheet--tl { width: 2400px; }");
      if (M("VV7-11")) await css(page, `.vv7 [data-vv7="tl-row"][data-id="${id(0)}"] [data-vv7="tl-mark"]:nth-of-type(odd) { display: none !important; }`);
      await page.waitForTimeout(500);

      const H1 = new Ledger(`H1-${vp.width}`);
      const vv = await head(ROOT);
      H1.check("both headers found", qc && vv, JSON.stringify({ qc, vv }));
      if (qc && vv) for (const k of ["left", "right", "top"] as const) H1.check(k, Math.abs(qc[k] - vv[k]) <= 1, `QC ${qc[k].toFixed(1)} · Versions ${vv[k].toFixed(1)}`);
      /* re-pointed from v6's H1: the HEIGHT is the shared header's (WorkspaceNavyHeader: 227 with no right block). The
         Query Centre's grows at 1280 with its own right block (242.7 read 2 Dec), so it is not the oracle for height. */
      if (vv) H1.check("height = the shared header's 227", Math.abs(vv.height - 227) <= 1, `Versions ${vv.height.toFixed(1)} (QC ${qc?.height.toFixed(1)})`);
      H1.done(5);

      const H2 = new Ledger(`H2-${vp.width}`);
      const slim = () => page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        const s = r.closest(".wpg")?.querySelector<HTMLElement>(".qc156-slim") ?? r.querySelector<HTMLElement>(".qc156-slim");
        if (!s) return { found: false, shown: false, text: "" };
        const b = s.getBoundingClientRect(), cs = getComputedStyle(s);
        return { found: true, shown: s.hasAttribute("data-shown") && b.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && parseFloat(cs.opacity) > 0.5, text: s.innerText.replace(/\s+/g, " ") };
      }, ROOT);
      const top = await slim();
      H2.check("at the top: hidden", top.found && !top.shown, JSON.stringify(top));
      await scroller(page, 700);
      /* the bar shows on a scroll observer: under load it can land after the fixed 700ms, so wait up to 5s for it */
      let down = await slim();
      for (let t = 0; !down.shown && t < 10; t++) { await page.waitForTimeout(500); down = await slim(); }
      H2.check("past the header: shown", down.shown, JSON.stringify(down));
      H2.check("names the version in use", down.text.includes(byId(F[BOOK].inUse!).name) && /In use/.test(down.text), down.text);
      await scroller(page, 0);
      H2.done(3);

      const cs = await cards(page);
      const at = (vid: string) => cs.find((c) => c.id === vid);
      const L1 = new Ledger(`VV7-1-${vp.width}`);
      L1.check("one card per live version", cs.length === live().length && live().every((v) => at(v.id)), `${cs.length} cards, ${live().length} live`);
      const o = at(id(0)), pc = at(id(1)), wb = at(id(3));
      /* layout positions (offsetLeft / offsetTop): the selected card's lift is a transform and must not move its row */
      L1.check("Original is the top-left card", o && cs.every((c) => o.oy <= c.oy && o.ox <= c.ox), o ? `Original at ${o.ox},${o.oy}; ${cs.map((c) => `${c.id.slice(-4)}@${c.ox},${c.oy}`).join(" ")}` : "no Original");
      L1.check("Prologue cut is on Original's row", o && pc && pc.oy === o.oy && pc.ox > o.ox, pc && o ? `${pc.oy} vs ${o.oy}` : "missing");
      L1.check("World-building first is on a lower row", o && wb && wb.oy >= o.oy + o.h, wb && o ? `${wb.oy} vs ${o.oy} + ${o.h.toFixed(0)}` : "missing");
      L1.done(4);

      const L2 = new Ledger(`VV7-2-${vp.width}`);
      L2.check("cards found", cs.length >= 5, String(cs.length));
      const h0 = cs[0]?.h ?? 0;
      L2.check("every card the same height (±1)", cs.every((c) => Math.abs(c.h - h0) <= 1), cs.map((c) => c.h.toFixed(1)).join(", "));
      for (const c of cs) L2.check(`nothing outside ${byId(c.id)?.name}`, c.out.length === 0, c.out.slice(0, 3).join("; ") || "contained");
      L2.done(7);

      const L3 = new Ledger(`VV7-3-${vp.width}`);
      const allChanges = F[BOOK].versions.flatMap((v) => v.changes);
      L3.check("the fixture has changes to look for", allChanges.length >= 6, String(allChanges.length));
      for (const c of cs) { const hits = allChanges.filter((t) => c.text.includes(t)); L3.check(`no changes text in ${byId(c.id)?.name}`, hits.length === 0, hits.join(" | ") || "none"); }
      L3.done(6);

      const L4 = new Ledger(`VV7-4-${vp.width}`);
      const foot = (vid: string) => page.locator(`${card(vid)} [data-vv7="card-foot"]`).innerText();
      const n1 = byId(id(1)).changes.length;
      L4.check("the fixture: Prologue cut has 2 changes", n1 === 2, String(n1));
      L4.check('Prologue cut: "2 changes"', (await page.locator(`${card(id(1))} [data-vv7="changes"]`).innerText()).trim() === "2 changes", await foot(id(1)));
      L4.check('Original: "Where you started"', (await foot(id(0))).includes("Where you started"), await foot(id(0)));
      L4.check("the In use pill only on the in-use card", cs.filter((c) => c.pills > 0).map((c) => c.id).join() === F[BOOK].inUse, cs.map((c) => `${c.id}:${c.pills}`).join(" "));
      L4.done(4);

      const L7 = new Ledger(`VV7-7-${vp.width}`);
      const band = (vid: string) => page.locator(`${card(vid)} [data-vv7="card-funnel"] path[data-piece="0"]`).first().evaluate((p) => p.getBoundingClientRect().height).catch(() => -1);
      const most = live().reduce((a, b) => (b.sent > a.sent ? b : a));
      const fewer = byId(id(3));
      L7.check("the fixture: a version with fewer sent", fewer.sent > 0 && fewer.sent < most.sent, `${fewer.sent} vs ${most.sent}`);
      const hm = await band(most.id), hf = await band(fewer.id);
      L7.check(`${fewer.name}'s first band shorter than ${most.name}'s`, hf > 0 && hf < hm, `${hf.toFixed(1)} vs ${hm.toFixed(1)}`);
      L7.check("in proportion to sent (±0.08)", hm > 0 && Math.abs(hf / hm - fewer.sent / most.sent) <= 0.08, `${(hf / hm).toFixed(3)} vs ${(fewer.sent / most.sent).toFixed(3)}`);
      const bases = await page.locator(vis('[data-vv7="card-funnel"]')).evaluateAll((es) => es.map((e) => e.getAttribute("data-base")));
      L7.check("one base across every sent card", new Set(bases.filter((b) => b !== "0")).size === 1, bases.join(","));
      L7.done(4);

      const L8 = new Ledger(`VV7-8-${vp.width}`);
      const ov = () => page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        const sc = r.closest<HTMLElement>(".wpg-scroll")!;
        const box = r.querySelector<HTMLElement>('[data-vv7="tree-box"]')!;
        return { sw: sc.scrollWidth, cw: sc.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          scroll: box.dataset.scroll, cardW: Number(box.dataset.cardW), bsw: box.scrollWidth, bcw: box.clientWidth };
      }, ROOT);
      const a = await ov();
      L8.check("no horizontal overflow in the scroller", a.sw <= a.cw + 1, `${a.sw} vs ${a.cw}`);
      L8.check("none in the document", a.doc <= 1, String(a.doc));
      L8.check(`cards at least ${CARD_MIN}: the tree box does not scroll`, a.cardW >= CARD_MIN && a.scroll === "false" && a.bsw <= a.bcw + 1, JSON.stringify(a));
      /* squeeze the box until the cards would go under the minimum: now, and only now, it scrolls sideways */
      await css(page, '.vv7 [data-vv7="tree-box"] { max-width: 700px; }'); await page.waitForTimeout(600);
      const b = await ov();
      L8.check(`squeezed: cards stay at ${CARD_MIN} and the box scrolls`, b.cardW === CARD_MIN && b.scroll === "true" && b.bsw > b.bcw, JSON.stringify(b));
      L8.check("squeezed: still no page overflow", b.sw <= b.cw + 1 && b.doc <= 1, JSON.stringify(b));
      await page.evaluate(() => { const s = [...document.querySelectorAll("style")].find((x) => x.textContent?.includes("max-width: 700px")); s?.remove(); }); await page.waitForTimeout(600);
      L8.done(5);

      const L11 = new Ledger(`VV7-11-${vp.width}`);
      const tl = await page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        return [...r.querySelectorAll<HTMLElement>('[data-vv7="tl-row"]')].map((row) => ({ id: row.dataset.id!, marks: [...row.querySelectorAll<HTMLElement>('[data-vv7="tl-mark"]')].filter((m) => m.getBoundingClientRect().width > 0).length }));
      }, ROOT);
      L11.check("rows = live versions", tl.length === live().length && live().every((v) => tl.some((t) => t.id === v.id)), tl.map((t) => t.id).join(","));
      L11.check("the fixture has queries to mark", live().reduce((s, v) => s + v.sent, 0) > 20, "");
      for (const v of live()) { const t = tl.find((x) => x.id === v.id); L11.check(`${v.name}: ${v.sent} marks`, t?.marks === v.sent, String(t?.marks)); }
      L11.done(7);
      if (SHOTS && !MUT) { await page.locator(vis('[data-vv7="timeline"]')).scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await shot(page, `01b-timeline-${vp.width}`); }
    });

    test("selection and hover: VV7-5, 6, 9, 10", async ({ page }) => {
      await openBook(page, BOOK, vp);
      if (M("VV7-5")) await css(page, ".ql5-pop.v7-hp { display: none !important; }");
      if (M("VV7-6")) await css(page, ".vv7 .v7-ln.on { stroke: #c9c0b2 !important; stroke-width: 2px !important; }");
      if (M("VV7-9")) await css(page, ".vv7 .v7-sheet--open { margin-top: 3000px !important; }");
      if (M("VV7-10")) await page.evaluate(() => window.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) e.stopPropagation(); }, true));

      /* VV7-5 — three ways in, each "From {parent} to {name}" and the changes */
      const L5 = new Ledger(`VV7-5-${vp.width}`);
      const v = byId(id(2)), parent = byId(v.parentId!);
      L5.check("the fixture: Fast-paced opening has changes", v.changes.length >= 2, String(v.changes.length));
      const pop = page.locator('[data-vv7="changes-pop"]');
      const read = async (how: string) => {
        const shown = await pop.isVisible().catch(() => false);
        const t = shown ? (await pop.innerText()).replace(/\s+/g, " ") : "";
        L5.check(`${how}: "From ${parent.name} to ${v.name}"`, shown && t.includes(`From ${parent.name} to ${v.name}`), t || "no popover");
        L5.check(`${how}: every change`, shown && v.changes.every((c) => t.includes(c)), t || "no popover");
      };
      const away = async () => { await page.mouse.move(4, 4); await page.waitForTimeout(500); };
      await page.locator(vis(`[data-vv7="changes"][data-id="${v.id}"]`)).hover(); await page.waitForTimeout(400);
      await read("hover the link");
      await shot(page, `02-changes-on-hover-${vp.width}`);
      await away();
      L5.check("leaving closes it", !(await pop.isVisible().catch(() => false)), "");
      const pt = await page.evaluate((s) => {
        const p = document.querySelector<SVGPathElement>(s);
        if (!p) return null;
        const l = p.getTotalLength(), q = p.getPointAtLength(l / 2), m = p.getScreenCTM()!;
        return { x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f };
      }, `${ROOT} [data-vv7="line-hit"][data-id="${v.id}"]`);
      L5.check("the line is there", !!pt, JSON.stringify(pt));
      if (pt) { await page.mouse.move(pt.x, pt.y); await page.waitForTimeout(400); await read("hover the line"); }
      await away();
      await page.locator(vis(`[data-vv7="changes"][data-id="${v.id}"]`)).focus(); await page.waitForTimeout(400);
      await read("focus the link");
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      L5.check("Escape closes it", !(await pop.isVisible().catch(() => false)), "");
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      L5.done(10);

      /* VV7-6 — the navy path follows the open version */
      const L6 = new Ledger(`VV7-6-${vp.width}`);
      const grey = "rgb(201, 192, 178)";
      const pathNow = async (label: string, vid: string) => {
        const ls = await onLines(page);
        const want = pathOf(vid);
        const on = ls.filter((l) => l.on).map((l) => l.id).sort();
        L6.check(`${label}: the navy lines are ${byId(vid).name}'s path to Original`, want.length > 0 && on.join() === want.join(), `${on.join()} vs ${want.join()}`);
        L6.check(`${label}: drawn navy at 3`, ls.filter((l) => l.on).every((l) => l.stroke !== grey && Math.abs(l.width - 3) < 0.5) && ls.filter((l) => !l.on).every((l) => l.stroke === grey), ls.map((l) => `${l.id}:${l.stroke}/${l.width}`).join(" "));
      };
      await pathNow("on arrival", F[BOOK].inUse!);
      await page.locator(hit(id(4))).click(); await page.waitForTimeout(700);
      await pathNow("Dual timeline selected", id(4));
      await page.locator(hit(id(3))).click(); await page.waitForTimeout(700);
      await pathNow("World-building first selected", id(3));
      L6.done(6);

      /* VV7-9 — the open sheet shows, the clicked card stays */
      const L9 = new Ledger(`VV7-9-${vp.width}`);
      await page.locator(hit(id(1))).click(); await page.waitForTimeout(400);
      await scroller(page, 0);
      await page.locator(hit(id(3))).click(); await page.waitForTimeout(1200);
      const g = await page.evaluate(({ rs, c }) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        const sc = r.closest<HTMLElement>(".wpg-scroll")!;
        const stuck = parseFloat(getComputedStyle(r.closest<HTMLElement>(".wpg")!).getPropertyValue("--wpg-stuck-h")) || 0;
        const s = sc.getBoundingClientRect(), k = r.querySelector<HTMLElement>(c)!.getBoundingClientRect(), o = r.querySelector<HTMLElement>('[data-vv7="open"]')!.getBoundingClientRect();
        return { top: s.top + stuck, bottom: Math.min(s.bottom, innerHeight), card: [k.top, k.bottom], open: o.top, name: r.querySelector<HTMLElement>('[data-vv7="open-name"]')?.innerText ?? "" };
      }, { rs: ROOT, c: `[data-vv7="card"][data-id="${id(3)}"]` });
      L9.check("the open sheet is World-building first", g.name === byId(id(3)).name, g.name);
      L9.check("the open sheet's top is on screen", g.open >= g.top - 1 && g.open < g.bottom - 40, JSON.stringify(g));
      L9.check("the clicked card's top stays in view", g.card[0] >= g.top - 1 && g.card[0] < g.bottom, JSON.stringify(g));
      L9.done(3);
      await scroller(page, 0);

      /* VV7-10 — arrow keys */
      const L10 = new Ledger(`VV7-10-${vp.width}`);
      await page.locator(hit(id(2))).click(); await page.waitForTimeout(400);
      await page.locator(hit(id(2))).focus();
      const step = async (key: string, want: number, why: string) => {
        await page.keyboard.press(key); await page.waitForTimeout(350);
        const s = await page.evaluate((rs) => ({ sel: document.querySelector<HTMLElement>(`${rs} [data-vv7="card"][data-selected="true"]`)?.dataset.id ?? null, focus: (document.activeElement as HTMLElement | null)?.dataset.id ?? null }),
          `${ROOT}:not([data-state="loading"])`);
        L10.check(`${key} → ${byId(id(want)).name} (${why})`, s.sel === id(want) && s.focus === id(want), JSON.stringify(s));
      };
      await step("ArrowLeft", 1, "parent");
      await step("ArrowRight", 2, "first child");
      await step("ArrowLeft", 1, "parent");
      await step("ArrowDown", 3, "nearest in the row below");
      await step("ArrowUp", 1, "nearest in the row above");
      await step("ArrowLeft", 0, "parent");
      await step("ArrowLeft", 0, "Original has none: stays");
      L10.done(7);
    });
  });
}

/* ── the journeys: writes, each undone in the same test; at 1512 only ── */
test.describe("VV7 journeys @ 1512", () => {
  const vp = VPS[0];
  test("VV7-12 Archive → Bring back → Undo", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV7-12")) await css(page, '.vv7 [data-vv7="back"] { display: none !important; }');
    const L = new Ledger("VV7-12");
    const target = byId(id(3));
    L.check("the fixture: World-building first has queries and a parent", target.sent > 0 && target.parentId === id(0), JSON.stringify(target));
    const before = emu("ms", BOOK);
    await page.locator(hit(target.id)).click(); await page.waitForTimeout(500);
    await page.locator(vis('[data-vv7="archive"]')).click(); await page.waitForTimeout(400);
    await shot(page, "06-archive-1512");
    await page.locator('[data-ql5="arch-pop"] [data-vv7="arch-go"]').click();
    await expect(page.locator(vis('[data-vv7="card"]'))).toHaveCount(live().length - 1, { timeout: 15_000 });
    const archived = emu("ms", BOOK);
    L.check("archived in the stored manuscript", JSON.parse(archived).bookVersions.find((x: { id: string }) => x.id === target.id)?.archived === true, "");
    L.check("on the Archived shelf", await page.locator(vis(`[data-vv7="archived"][data-id="${target.id}"]`)).isVisible(), "");
    const back = await tryClick(page, vis(`[data-vv7="archived"][data-id="${target.id}"] [data-vv7="back"]`));
    L.check("Bring back is there", back, "");
    await page.waitForTimeout(1500);
    const restored = emu("ms", BOOK);
    L.check("Bring back: the stored manuscript is as before (the version, its parent link)", restored === before, restored === before ? "equal" : `${restored.slice(0, 160)} ≠ ${before.slice(0, 160)}`);
    L.check("its card is back", await page.locator(card(target.id)).isVisible().catch(() => false), "");
    const f2 = JSON.parse(emu("facts"))[BOOK].versions.find((x: FV) => x.id === target.id);
    L.check("its queries are back with it", f2?.sent === target.sent && f2?.more === target.more, JSON.stringify(f2));
    if (back) {
      await toastUndo(page);
      const undone = emu("ms", BOOK);
      L.check("Undo of Bring back restores the snapshot before it (archived)", undone === archived, undone === archived ? "equal" : "differs");
      /* restore: bring it back again and leave it */
      await tryClick(page, vis(`[data-vv7="archived"][data-id="${target.id}"] [data-vv7="back"]`)); await page.waitForTimeout(1500);
    }
    const end = emu("ms", BOOK);
    L.check("the run leaves the manuscript as it found it", end === before, end === before ? "equal" : "differs");
    L.done(9);
    /* under VV7-12's break Bring back was hidden: lift the break and put the version back, so later tests see the fixture */
    if (end !== before) {
      await page.evaluate(() => document.querySelectorAll("style").forEach((x) => { if (x.textContent?.includes('[data-vv7="back"]')) x.remove(); }));
      await tryClick(page, vis(`[data-vv7="archived"][data-id="${target.id}"] [data-vv7="back"]`)); await page.waitForTimeout(1500);
      console.log(`VV7-12 restore: ${emu("ms", BOOK) === before ? "restored" : "NOT restored"}`);
    }
  });

  test("VV7-13 New version from this", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV7-13")) await page.evaluate(() => window.addEventListener("click", (e) => {
      const t = (e.target as Element | null)?.closest('[data-vv7="new-from"]');
      if (!t) return;
      e.stopImmediatePropagation(); e.preventDefault();
      document.querySelector<HTMLButtonElement>('[data-vv2="page"] [data-wsnh-page="versions"] [data-vv2="new"]')?.click();
    }, true));
    const L = new Ledger("VV7-13");
    const before = emu("ms", BOOK);
    const from = byId(id(1));
    await page.locator(hit(from.id)).click(); await page.waitForTimeout(500);
    await shot(page, "04-open-version-1512");
    await page.locator(vis('[data-vv7="new-from"]')).click(); await page.waitForTimeout(700);
    const pressed = await page.locator('[data-vv7j="new"] [data-vv7j="from-chip"][aria-pressed="true"]').evaluateAll((es) => es.map((e) => e.getAttribute("data-id")));
    L.check(`preselects ${from.name}`, pressed.join() === from.id, pressed.join() || "none");
    await page.locator('[data-vv7j="name"]').fill("Shorter middle");
    /* ruling 3: Save with no change says so inline, under the changes field, and no toast */
    const toasts0 = await page.locator(".sa-toast:visible").count();
    await page.locator('[data-vv7j="save"]').click(); await page.waitForTimeout(500);
    const need = page.locator('[data-vv7j="new"] [data-vv7j="need-change"]');
    const needOk = await need.isVisible().catch(() => false) && (await need.innerText()) === "Add at least one change.";
    const under = await page.evaluate(() => {
      const i = document.querySelector<HTMLElement>('[data-vv7j="new"] [data-vv7j="change-in"]'), n = document.querySelector<HTMLElement>('[data-vv7j="new"] [data-vv7j="need-change"]');
      return !!i && !!n && n.getBoundingClientRect().top >= i.getBoundingClientRect().bottom - 1 && n.getBoundingClientRect().top - i.getBoundingClientRect().bottom < 40;
    });
    L.check("Save with no change: \"Add at least one change.\" inline under the changes field, no toast", needOk && under && (await page.locator(".sa-toast:visible").count()) === toasts0, `${needOk} ${under}`);
    await page.locator('[data-vv7j="change-in"]').fill("Cut chapter nine");
    await page.locator('[data-vv7j="change-add"]').click();
    await shot(page, "07-new-version-1512");
    await page.locator('[data-vv7j="save"]').click();
    await expect(page.locator(vis('[data-vv7="card"]'))).toHaveCount(live().length + 1, { timeout: 15_000 });
    await page.waitForTimeout(600);
    await shot(page, "08-saved-1512");
    const name = await page.locator(vis('[data-vv7="open-name"]')).innerText();
    L.check("the saved version is the open version", name === "Shorter middle", name);
    const ms = JSON.parse(emu("ms", BOOK));
    const nv = ms.bookVersions.find((x: { name: string }) => x.name === "Shorter middle");
    L.check(`stored with ${from.name} as its parent`, nv?.parentId === from.id, JSON.stringify(nv));
    L.check("the version in use did not change (the toggle was off)", ms.inUseBookVersionId === F[BOOK].inUse, String(ms.inUseBookVersionId));
    await toastUndo(page);
    const end = emu("ms", BOOK);
    L.check("Undo restores the snapshot", end === before, end === before ? "equal" : "differs");
    L.done(6);
  });

  test("VV7-14 Pick them: the late line", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV7-14")) await css(page, ".v7j-late { display: none !important; }");
    const L = new Ledger("VV7-14");
    await page.locator(vis('[data-vv7="pick"]')).click(); await page.waitForTimeout(700);
    const rows = page.locator('[data-vv7j="pick"] [data-vv7j="row"]');
    const n = await rows.count();
    L.check("one row per query with no version", n === F[BOOK].unrecorded && n > 0, `${n} vs ${F[BOOK].unrecorded}`);
    const cycle = [id(4), id(0), id(2), id(3)];
    let late = 0, fine = 0;
    for (let i = 0; i < n; i++) {
      const row = rows.nth(i);
      const day = (await row.getAttribute("data-day")) ?? "";
      const v = byId(cycle[i % cycle.length]);
      await row.locator(`[data-vv7j="chip"][data-id="${v.id}"]`).click(); await page.waitForTimeout(250);
      const want = v.saved > day;
      if (want) late++; else fine++;
      const shown = await row.locator('[data-vv7j="late"]').isVisible().catch(() => false);
      const t = shown ? await row.locator('[data-vv7j="late"]').innerText() : "";
      L.check(`${v.name} (saved ${v.saved}) for a query sent ${day}: ${want ? "the line" : "no line"}`, shown === want && (!want || t.startsWith("Are you sure? This version was saved")), t || "no line");
    }
    L.check("both cases exercised", late > 0 && fine > 0, `${late} late, ${fine} fine`);
    await shot(page, "09-pick-them-1512");
    await page.locator('[data-vv7j="cancel"]').click(); await page.waitForTimeout(300);
    await page.locator('[data-vv7j="discard"]').click(); await page.waitForTimeout(500);
    L.check("left without saving", (await page.locator('[data-vv7j="pick"]').count()) === 0, "");
    L.done(n + 3);
  });

  test("VV7-17 Change a sent query's version", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV7-17")) await page.evaluate(() => window.addEventListener("click", (e) => {
      if ((e.target as Element | null)?.closest('[data-vv2="pick-save"]')) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true));
    const L = new Ledger("VV7-17");
    const from = byId(id(1)), to = byId(id(0)), later = byId(id(4));
    L.check("the fixture: Prologue cut and Original both have queries", from.sent > 0 && to.sent > 0 && later.saved > from.saved, `${from.sent} ${to.sent}`);
    const sentOf = async (vid: string) => { const t = await page.locator(`${card(vid)} [data-vv7="card-fig"]`).innerText({ timeout: 15_000 }).catch(() => ""); return Number(/of (\d+) asked/.exec(t)?.[1] ?? 0); };
    const rowIds = () => page.locator(vis('[data-vv7="open"] [data-vv7="qrow"]')).evaluateAll((es) => es.map((e) => e.getAttribute("data-id")));
    await page.locator(hit(from.id)).click({ timeout: 30_000 }); await page.waitForTimeout(600);
    const qid = (await rowIds())[0]!;
    const q0 = emu("q", qid);
    const swap = page.locator(vis(`[data-vv7="open"] [data-vv7="qrow"][data-id="${qid}"] [data-vv7="qswap"]`));
    const label = await swap.getAttribute("aria-label");
    L.check("the swap button names the agent and is titled \"Change version\"", !!label?.startsWith("Change the version for ") && (await swap.getAttribute("title")) === "Change version", String(label));
    await swap.click(); await page.waitForTimeout(600);
    const pk = page.locator('[data-vv2="layer"] [data-vv2="picker"]');
    L.check("it opens the Picker for that query", await pk.isVisible().catch(() => false), "");
    const opt = (name: string) => pk.locator(".vp-o", { has: page.locator(`b:text-is("${name}")`) }).first();
    await opt(later.name).click(); await page.waitForTimeout(300);
    const lateT = await pk.locator('[data-vv2="late"]').innerText({ timeout: 5_000 }).catch(() => "");
    L.check(`${later.name} (saved after the query went): the "saved … after you sent" line`, /was saved .* after you sent the query to /.test(lateT), lateT || "no line");
    await pk.locator('[data-vv2="pick-trigger"]').click(); await page.waitForTimeout(300);
    await opt(to.name).click(); await page.waitForTimeout(300);
    L.check(`${to.name} (saved before): no such line`, !(await pk.locator('[data-vv2="late"]').isVisible().catch(() => false)), "");
    await shot(page, "13-change-version-1512");
    await page.locator('[data-vv2="pick-save"]').click(); await page.waitForTimeout(1200);
    /* the toast lives 6 s: every reading before Undo is quick, and nothing navigates */
    const toastT = await page.locator(".sa-toast:visible").first().innerText({ timeout: 5_000 }).catch(() => "");
    L.check("a toast with Undo", toastT.includes(`now counts towards ${to.name}.`) && (await page.locator(".sa-toast-undo:visible").count()) > 0, toastT || "no toast");
    const s1 = await sentOf(from.id), s0 = await sentOf(to.id);
    L.check(`${from.name}'s card: ${from.sent} → ${from.sent - 1} sent`, s1 === from.sent - 1, String(s1));
    L.check(`${to.name}'s card: ${to.sent} → ${to.sent + 1} sent`, s0 === to.sent + 1, String(s0));
    L.check(`it left ${from.name}'s list`, !(await rowIds()).includes(qid), "");
    const stored = JSON.parse(emu("q", qid));
    L.check(`stored: the query names ${to.name}`, stored?.bookVersionId === to.id, JSON.stringify(stored));
    await page.locator(hit(to.id)).click({ timeout: 30_000 }).catch(() => {}); await page.waitForTimeout(400);
    const inTo = await page.locator(vis(`[data-vv7="open"] [data-vv7="qrow"][data-id="${qid}"]`)).count();
    const toN = Number(/of (\d+)/.exec(await page.locator(vis('[data-vv7="open"] [data-vv7="latest"]')).innerText({ timeout: 5_000 }).catch(() => ""))?.[1] ?? -1);
    L.check(`it joined ${to.name}'s list and its {n}`, inTo === 1 && toN === to.sent + 1, `${inTo} row · of ${toN}`);
    if (await page.locator(".sa-toast-undo:visible").count()) await toastUndo(page);
    L.check("Undo: both cards back", (await sentOf(from.id)) === from.sent && (await sentOf(to.id)) === to.sent, `${await sentOf(from.id)} · ${await sentOf(to.id)}`);
    const q1 = emu("q", qid);
    L.check("Undo: the stored query as before", q1 === q0, `${q1} vs ${q0}`);
    L.done(13);
  });

  test("VV7-18 the open sheet's {n} is the card's sent", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV7-18")) await page.evaluate(() => {
      /* the break: the sheet counts one more than it should (as when Withdrawn was listed) */
      const bump = () => document.querySelectorAll<HTMLElement>('[data-vv7="latest"], [data-vv7="see-all"]').forEach((e) => {
        if (e.dataset.bumped === e.textContent) return;
        e.textContent = (e.textContent ?? "").replace(/(of |See all )(\d+)/, (_m, w: string, n: string) => `${w}${+n + 1}`); e.dataset.bumped = e.textContent;
      });
      /* and lists one row fewer (the first row of every sheet hidden), which reds the versions with six or fewer */
      const hide = () => { const r = document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv7="open"] [data-vv7="qrow"]'); if (r && r.style.display !== "none") r.style.display = "none"; };
      new MutationObserver(() => { bump(); hide(); }).observe(document.body, { subtree: true, childList: true, characterData: true }); bump(); hide();
    });
    const L = new Ledger("VV7-18");
    L.check("the fixture: a version with Withdrawn and more than six sent", live().some((v) => v.withdrawn > 0 && v.sent > 6), "");
    const cards: Record<string, number> = {};
    for (const v of live()) {
      await page.locator(hit(v.id)).click({ timeout: 30_000 }).catch(() => {}); await page.waitForTimeout(600);
      const fig = await page.locator(`${card(v.id)} [data-vv7="card-fig"]`).innerText({ timeout: 15_000 }).catch(() => "");
      const cardSent = Number(/of (\d+) asked/.exec(fig)?.[1] ?? 0);
      const rows = await page.locator(vis('[data-vv7="open"] [data-vv7="qrow"]')).evaluateAll((es) => es.filter((e) => e.getBoundingClientRect().height > 0).length);
      const latest = await page.locator(vis('[data-vv7="open"] [data-vv7="latest"]')).innerText({ timeout: 5_000 }).catch(() => "");
      const all = await page.locator(vis('[data-vv7="open"] [data-vv7="see-all"]')).innerText({ timeout: 5_000 }).catch(() => "");
      const n = latest ? Number(/of (\d+)/.exec(latest)?.[1]) : rows;
      const allN = all ? Number(/See all (\d+)/.exec(all)?.[1]) : rows;
      L.check(`${v.name}: card ${cardSent} = fixture ${v.sent}; sheet {n} ${n}, See all ${allN}, rows ${rows}`,
        cardSent === v.sent && n === cardSent && allN === cardSent && rows === Math.min(6, cardSent), `${latest || "-"} · ${all || "-"} · ${rows} rows`);
      cards[v.id] = cardSent;
    }
    /* follow-up (3 Dec): the timeline counts the same queries — each version's marks equal its card's sent */
    const marks = await page.evaluate((rs) => {
      const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0);
      return Object.fromEntries([...(r?.querySelectorAll<HTMLElement>('[data-vv7="tl-row"]') ?? [])].map((row) => [row.dataset.id!, [...row.querySelectorAll<HTMLElement>('[data-vv7="tl-mark"]')].filter((m) => m.getBoundingClientRect().width > 0).length]));
    }, ROOT);
    for (const v of live()) L.check(`${v.name}: timeline marks ${marks[v.id]} = card's sent ${cards[v.id]}`, marks[v.id] === cards[v.id], String(marks[v.id]));
    L.done(2 * live().length + 1);
  });

  /* the rest of the ref's screens, for the report (no locks read here) */
  test("screens 03, 05, 10, 11, 12", async ({ page }) => {
    test.skip(!SHOTS || !!MUT, "screens only with VV7_SHOTS=1");
    await openBook(page, BOOK, vp);
    await page.locator(vis(`[data-vv7="card"][data-in-use="true"] [data-vv7="in-use"]`)).click(); await page.waitForTimeout(500);
    await shot(page, "03-in-use-popover-1512");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    await page.locator(hit(id(2))).click(); await page.waitForTimeout(500);
    await page.locator(vis('[data-vv7="pen-changes"]')).click(); await page.waitForTimeout(400);
    await page.locator(vis('[data-vv7="open"]')).scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
    await shot(page, "05-edit-changes-1512");
    await openBook(page, "vv7-early", vp);
    await shot(page, "10-just-started-1512");
    await openBook(page, "vv7-fresh", vp);
    await shot(page, "11-day-one-1512");
    await openBook(page, "vv7-pre", vp);
    await page.locator(vis('[data-wsnh-page="versions"] [data-vv2="new"]')).click(); await page.waitForTimeout(800);
    await shot(page, "12-first-save-1512");
  });
});
