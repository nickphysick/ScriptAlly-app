/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV7 — Versions v7's locks on the rendered page (design-refs/versions-v7), at 1512 × 900 and 1280 × 800, over the
 * emulator's harness account with tests/e2e/vv7Emu.mjs's books (seeded once, before the run).
 * Versions v8 (5 Dec) retired VV7-9, 13, 17, 18 and the screens test with the open sheet, the New version panel and
 * the Picker (tests/e2e/RETIRED-versions-v8.md, and the VV8 locks that replace them); VV7-12 and 14 are re-pointed.
 *
 *   ⚠️ Versions v11 (6 Dec): only VV7-14 runs (unchanged); every other lock here is RETIRED
 *      (tests/e2e/RETIRED-versions-v9-v10.md).
 *   VV7-1  Original's card is the top-left card; Prologue cut is on Original's row; World-building first is lower
 *   VV7-2  every card's box has the same height (±1) and no descendant's box extends outside it
 *   VV7-3  no card contains any text of any version's changes
 *   VV7-4  "2 changes" on Prologue cut, "Where you started" on Original; the In use pill only on the in-use card
 *   VV7-5  hovering the link, hovering the line and focusing the link each open "From {parent} to {name}" and the
 *          changes; leaving closes it; Escape closes it
 *   VV7-6  the navy path runs from the open version to Original; selecting another version moves it
 *   VV7-8  no horizontal page overflow; the tree box scrolls only when cards would go under 216
 *   VV7-10 arrow keys: Left parent, Right first child, Up / Down the nearest card in the row above / below
 *   VV7-11 timeline rows = live versions; marks = that version's sent (Withdrawn left off, as on the card: follow-up, 3 Dec)
 *   VV7-12 Archive then Bring back restores the version, its parent link and its queries; Undo restores the snapshot
 *   VV7-14 Pick them shows the "saved … after you sent" line only when the version was saved after the queried day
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
const LOCKS = ["VV7-1", "VV7-2", "VV7-3", "VV7-4", "VV7-5", "VV7-6", "VV7-8", "VV7-10", "VV7-11", "VV7-12", "VV7-14", "H1", "H2"];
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
  /* Versions v11: the list's tiles (the tree's cards are gone) */
  if (n) await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(n, { timeout: 30_000 });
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

/* Versions v11 (6 Dec): the tree and timeline locks (VV7-1, 2, 3, 4, 5, 6, 8, 10, 11, H1, H2) are RETIRED with what they
   measured; VV7-12 (Archive → Bring back) is RETIRED → VV11-12. See tests/e2e/RETIRED-versions-v9-v10.md. */

/* ── the journeys: writes, each undone in the same test; at 1512 only ── */
test.describe("VV7 journeys @ 1512", () => {
  const vp = VPS[0];
  test("VV7-14 Pick them: the late line", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV7-14")) await css(page, ".v7j-late { display: none !important; }");
    const L = new Ledger("VV7-14");
    /* re-pointed for Versions v8: "Pick them" is on the v8 notice */
    await page.locator(vis('[data-vv8="pick"]')).click(); await page.waitForTimeout(700);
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

});
