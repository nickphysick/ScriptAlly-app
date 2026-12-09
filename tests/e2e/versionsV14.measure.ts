/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV14 — Versions v14's checks on the rendered page (design-refs/versions-v14), over the emulator's harness account with
 * tests/e2e/vv7Emu.mjs's books (vv7-ms five live versions and one archived). Each check at 1288 × 860 and 1680 × 1000;
 * VV14-1 also at 1100 and 1040.
 *
 *   VV14-1 no sideways scroll; the subheading is one line (from 1100px); the content sits clamp(24px, 12.5vw, 160px)
 *          inside the sheet; below 1100px one column and no hawk
 *   VV14-2 version 2 open (four buttons): the last button's right edge at least 16px left of the hawk; the header 96px
 *   VV14-3 scrolled 800px with the in-use version open: the first list card and the sand header in view; the page
 *          heading, the tabs row and the hawk not
 *   VV14-4 every version's figures in its list card, the open version and its performance row equal the fixture's; the
 *          batches drawn and Batch tracking's count agree; pressing a block writes nothing and keeps the open version
 *
 * ⚠️ EXPECTED FIGURES ARE THE FIXTURE'S OWN (`vv7Emu.mjs facts`), never lib/versionsV2's.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV14.measure.ts`. Nothing here writes.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(420_000);
const DIR = "reports/versions-v14";
const SHOTS = process.env.VV14_SHOTS === "1";
const W1288 = { width: 1288, height: 860 }, W1680 = { width: 1680, height: 1000 }, W1100 = { width: 1100, height: 800 }, W1040 = { width: 1040, height: 800 };
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; sent: number; replied: number; more: number; changes: string[] };
type Facts = Record<string, { inUse: string | null; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms";
const all = () => F[BOOK].versions.slice().sort((a, c) => a.num - c.num);
const live = () => all().filter((v) => !v.archived);

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail = "") { this.rows.push({ where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail}`);
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect.soft(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect.soft(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`), `${this.name} is red`).toEqual([]);
  }
}

const ROOT = '[data-vv2="page"]';
const vis = (s: string) => `${ROOT}:visible ${s}`;
const tile = (id: string) => vis(`[data-vv11="tile"][data-id="${id}"]`);
const shot = async (page: Page, name: string) => { if (SHOTS) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const scrollTo = (page: Page, y: number) => page.evaluate((v) => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
  r.closest<HTMLElement>(".wpg-scroll")!.scrollTop = v;
}, y).then(() => page.waitForTimeout(500));
const scroller = (page: Page) => page.evaluate(() => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
  const sc = r.closest<HTMLElement>(".wpg-scroll")!;
  const b = sc.getBoundingClientRect();
  return { top: b.top, bottom: b.bottom, y: sc.scrollTop, stuck: parseFloat(getComputedStyle(r.closest(".wpg")!).getPropertyValue("--wpg-stuck-h")) || 0 };
});
const box = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; });
const txt = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ").trim());

async function openBook(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), BOOK);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(live().length, { timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts")) as Facts;
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(all().filter((v) => v.archived).length, "fixture: one archived").toBe(1);
});

test("VV14 screens", async ({ page }) => {
  test.skip(!SHOTS, "VV14_SHOTS=1 writes the report's screenshots");
  for (const vp of [W1680, W1288, W1040]) {
    await openBook(page, vp);
    await shot(page, `top-${vp.width}`);
    await scrollTo(page, 800);
    await shot(page, `scrolled-${vp.width}`);
    await page.locator(vis('[data-vv14="perf"]')).evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(400);
    await shot(page, `perf-${vp.width}`);
    await page.locator(vis('[data-vv11="block"]')).first().click(); await page.waitForTimeout(400);
    await page.locator(vis('[data-vv14="batches"]')).evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(400);
    await shot(page, `batches-${vp.width}`);
  }
});

test("VV14-1 no sideways scroll; one-line subheading; the margins; below 1100 one column, no hawk", async ({ page }) => {
  const L = new Ledger("VV14-1");
  for (const vp of [W1680, W1288, W1100, W1040]) {
    await openBook(page, vp);
    const r = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
      const sc = root.closest<HTMLElement>(".wpg-scroll")!;
      const sheet = root.getBoundingClientRect();
      const sub = root.querySelector<HTMLElement>('[data-vv14="sub"]')!;
      const lh = parseFloat(getComputedStyle(sub).lineHeight);
      const card = root.querySelector<HTMLElement>('[data-vv11="workspace"]')!;
      const head = root.querySelector<HTMLElement>('[data-vv14="head"]')!.getBoundingClientRect();
      const cardB = card.getBoundingClientRect();
      const cols = getComputedStyle(card).gridTemplateColumns.split(" ").length;
      const hawk = root.querySelector<HTMLElement>('[data-vv14="hawk"]');
      return {
        docOver: document.documentElement.scrollWidth - document.documentElement.clientWidth, scOver: sc.scrollWidth - sc.clientWidth,
        subLines: Math.round(sub.getBoundingClientRect().height / lh), sheetL: sheet.left, sheetR: sheet.right,
        headL: head.left, headR: head.right, cardL: cardB.left, cardR: cardB.right, cols,
        hawk: !!hawk && getComputedStyle(hawk).display !== "none" && hawk.getBoundingClientRect().width > 0,
        vw: window.innerWidth,
      };
    });
    const at = `${vp.width}`;
    L.check(`${at} no sideways scroll`, r.docOver <= 0 && r.scOver <= 0, `doc ${r.docOver}, scroller ${r.scOver}`);
    if (vp.width >= 1100) L.check(`${at} the subheading is one line`, r.subLines === 1, `${r.subLines} lines`);
    /* the sheet carries the margins as padding: the heading and the card sit inside it by the same amount */
    const want = Math.min(160, Math.max(24, 0.125 * r.vw));
    const sheetW = r.sheetR - r.sheetL;
    void sheetW;
    const inL = r.headL - r.sheetL, inR = r.sheetR - r.headR;
    L.check(`${at} the heading's edges sit clamp(24px, 12.5vw, 160px) inside the sheet (want ${want.toFixed(1)})`, Math.abs(inL - want) <= 1.5 && Math.abs(inR - want) <= 1.5, `left ${inL.toFixed(1)}, right ${inR.toFixed(1)}`);
    L.check(`${at} the card's edges match the heading's`, Math.abs(r.cardL - r.headL) <= 1 && Math.abs(r.cardR - r.headR) <= 1, `card ${r.cardL.toFixed(1)}–${r.cardR.toFixed(1)}, head ${r.headL.toFixed(1)}–${r.headR.toFixed(1)}`);
    if (vp.width < 1100) {
      L.check(`${at} one column`, r.cols === 1, `${r.cols} columns`);
      L.check(`${at} no hawk`, !r.hawk, "hawk shown");
    } else {
      L.check(`${at} two columns`, r.cols === 2, `${r.cols} columns`);
      L.check(`${at} the hawk shows`, r.hawk, "no hawk");
    }
  }
  L.done(23);
});

test("VV14-2 version 2 open: the last button 16px clear of the hawk; the header 96px", async ({ page }) => {
  const L = new Ledger("VV14-2");
  const v2 = live().find((v) => v.num === 1 && !v.original) ?? live()[1];
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    await page.locator(tile(v2.id)).click(); await page.waitForTimeout(500);
    const n = await page.locator(vis('[data-vv14="buttons"] button')).count();
    const hdr = await box(page, vis('[data-vv11="bar"]'));
    const last = await box(page, vis('[data-vv14="buttons"] button:last-child'));
    const hawk = await page.locator(vis('[data-vv14="hawk"]')).evaluate((e) => {
      /* the image is flipped; its painted box is its bounding box */
      const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, bottom: b.bottom };
    });
    L.check(`${vp.width} four buttons on ${v2.name}`, n === 4, `${n}`);
    L.check(`${vp.width} the last button's right edge ≥ 16px left of the hawk`, hawk.left - last.right >= 16, `gap ${(hawk.left - last.right).toFixed(1)}`);
    L.check(`${vp.width} the header is 96px tall`, Math.abs(hdr.height - 96) <= 0.5, `${hdr.height}`);
    L.check(`${vp.width} the hawk's feet on the header's bottom edge (±2)`, Math.abs(hawk.bottom - hdr.bottom) <= 2, `hawk ${hawk.bottom.toFixed(1)}, header ${hdr.bottom.toFixed(1)}`);
    L.check(`${vp.width} the hawk rises 36px above the card (±1)`, await page.locator(vis('[data-vv11="workspace"]')).evaluate((c, t) => Math.abs(c.getBoundingClientRect().top - 36 - t) <= 1, hawk.top), "");
    const flip = await page.locator(vis('[data-vv14="hawk"]')).evaluate((e) => getComputedStyle(e).transform);
    L.check(`${vp.width} the hawk is flipped`, /^matrix\(-1, 0, 0, 1/.test(flip), flip);
  }
  L.done(12);
});

test("VV14-3 scrolled 800px with the in-use version open", async ({ page }) => {
  const L = new Ledger("VV14-3");
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    const openId = await page.locator(vis('[data-vv11="open"]')).getAttribute("data-id");
    L.check(`${vp.width} the in-use version is open`, openId === F[BOOK].inUse, `${openId} vs ${F[BOOK].inUse}`);
    await scrollTo(page, 800);
    const s = await scroller(page);
    const top = s.top + s.stuck;
    const inView = (b: { top: number; bottom: number }) => b.bottom > top + 1 && b.top < s.bottom - 1;
    const first = await box(page, vis('[data-vv11="tile"]'));
    const hdr = await box(page, vis('[data-vv11="bar"]'));
    const head = await box(page, vis('[data-vv14="head"]'));
    const tabs = await box(page, vis('[data-vv14="tabs-row"]'));
    const hawk = await box(page, vis('[data-vv14="hawk"]'));
    L.check(`${vp.width} scrolled 800`, Math.abs(s.y - 800) <= 1, `${s.y}`);
    L.check(`${vp.width} the first list card in view`, inView(first) && first.top >= top - 1, JSON.stringify(first));
    L.check(`${vp.width} the sand header in view, under the stuck bar`, inView(hdr) && hdr.top >= top - 1, JSON.stringify(hdr));
    L.check(`${vp.width} the page heading out of view`, head.bottom <= top + 1, JSON.stringify(head));
    L.check(`${vp.width} the tabs row out of view`, tabs.bottom <= top + 1, JSON.stringify(tabs));
    L.check(`${vp.width} the hawk out of view`, hawk.bottom <= top + 1, JSON.stringify(hawk));
  }
  L.done(14);
});

test("VV14-4 the figures equal the fixture's everywhere; batches agree; a block's press writes nothing", async ({ page }) => {
  const L = new Ledger("VV14-4");
  const writes: string[] = [];
  page.on("request", (r) => { const u = r.url(); if (r.method() !== "GET" && /Firestore\/(Write|Commit)|:commit|documents.*:(batchWrite|commit)/.test(u)) writes.push(u); });
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    /* the list cards and the open version, for every live version */
    for (const v of live()) {
      const card = await txt(page, tile(v.id));
      const want = v.sent ? `${v.more} of ${v.sent} asked for more` : "Not sent yet";
      L.check(`${vp.width} ${v.name}: list card "${want}"`, card.includes(want), card);
      await page.locator(tile(v.id)).click(); await page.waitForTimeout(400);
      const res = await txt(page, vis('[data-vv11="box"][data-box="replies"]'));
      const wantR = v.sent ? `${v.more} of ${v.sent} asked for more ${v.replied} replied, ${v.sent - v.replied} still to reply` : `Not sent yet. Pick ${v.name} when you log a query`;
      L.check(`${vp.width} ${v.name}: What came back`, res.includes(wantR), res.slice(0, 160));
      /* "{n} agents" and "See all {n}" both leave Withdrawn out, so both equal the figure's sent */
      const q = await txt(page, vis('[data-vv11="box"][data-box="queries"] .v14-sh2'));
      const seeAll = v.sent ? await txt(page, vis('[data-vv11="box"][data-box="queries"] [data-vv8="see-all"]')) : "";
      const nA = +(q.match(/(\d+) agents?/)?.[1] ?? 0), nS = +(seeAll.match(/See all (\d+)/)?.[1] ?? 0);
      L.check(`${vp.width} ${v.name}: "{n} agents" and "See all {n}" = sent`, v.sent === 0 || (nA === v.sent && nS === v.sent), `${q} | ${seeAll}`);
    }
    /* the archived ones on their tab */
    const arc = all().filter((v) => v.archived);
    await page.locator(vis('[data-vv14="tab"][data-t="archived"]')).click(); await page.waitForTimeout(500);
    for (const v of arc) {
      const card = await txt(page, tile(v.id));
      const want = v.sent ? `${v.more} of ${v.sent} asked for more` : "Not sent yet";
      L.check(`${vp.width} archived ${v.name}: list card`, card.includes(want), card);
      await page.locator(tile(v.id)).click().catch(() => {}); await page.waitForTimeout(300);
      const b = await page.locator(vis('[data-vv14="buttons"] button')).allInnerTexts();
      L.check(`${vp.width} archived ${v.name}: Bring back is the only button`, b.length === 1 && /Bring back/.test(b[0]), b.join("|"));
    }
    await page.locator(vis('[data-vv14="tab"][data-t="live"]')).click(); await page.waitForTimeout(500);
    /* the performance rows, live and archived */
    const rows = await page.locator(vis('[data-vv14="perf-row"]')).evaluateAll((es) => es.map((e) => ({ id: e.getAttribute("data-id"), sent: +e.getAttribute("data-sent")!, replied: +e.getAttribute("data-replied")!, more: +e.getAttribute("data-more")!, t: (e as HTMLElement).innerText.replace(/\s+/g, " ") })));
    L.check(`${vp.width} a performance row per version`, rows.length === all().length, `${rows.length}`);
    for (const v of all()) {
      const r = rows.find((x) => x.id === v.id);
      L.check(`${vp.width} ${v.name}: performance figures`, !!r && r.sent === v.sent && r.replied === v.replied && r.more === v.more && (!v.sent || r.t.includes(`${v.more} of ${v.sent}`)), JSON.stringify(r));
    }
    const pl = await txt(page, vis('[data-vv14="perf-line"]'));
    const T = all().reduce((a, v) => a + v.sent, 0), Mo = all().reduce((a, v) => a + v.more, 0);
    L.check(`${vp.width} the performance line`, pl === `${T} queries sent with a version, ${Mo} asked for more`, pl);
    /* Batch tracking */
    const bt = await page.locator(vis('[data-vv14="batches"] [data-b]')).evaluate((e) => ({ b: +e.getAttribute("data-b")!, w: +e.getAttribute("data-w")! }));
    const blocks = await page.locator(vis('[data-vv11="block"]')).evaluateAll((es) => es.map((e) => ({ id: e.getAttribute("data-id")!, n: +e.getAttribute("data-n")!, wait: +e.getAttribute("data-wait")! })));
    L.check(`${vp.width} blocks drawn = the line's batches`, blocks.length === bt.b, `${blocks.length} vs ${bt.b}`);
    L.check(`${vp.width} blocks with replies to come = the line's`, blocks.filter((x) => x.wait > 0).length === bt.w, `${blocks.filter((x) => x.wait > 0).length} vs ${bt.w}`);
    for (const v of live()) {
      const mine = blocks.filter((x) => x.id === v.id);
      const line = await txt(page, vis(`[data-vv11="batch-row"][data-id="${v.id}"] [data-vv11="batch-version"]`));
      L.check(`${vp.width} ${v.name}: its blocks hold its sent`, mine.reduce((a, x) => a + x.n, 0) === v.sent, `${mine.reduce((a, x) => a + x.n, 0)} vs ${v.sent}`);
      if (v.sent) L.check(`${vp.width} ${v.name}: "{n} queries in {b} batches"`, line.includes(`${v.sent} quer`) && line.includes(`in ${mine.length} batch`), line);
    }
    /* a block's press: no write, the open version unchanged, the panel under that row */
    const before = await page.locator(vis('[data-vv11="open"]')).getAttribute("data-id");
    const w0 = writes.length;
    const blk = page.locator(vis('[data-vv11="block"]')).last();
    await blk.scrollIntoViewIfNeeded();
    await blk.click(); await page.waitForTimeout(1200);
    const after = await page.locator(vis('[data-vv11="open"]')).getAttribute("data-id");
    L.check(`${vp.width} the block is expanded and the panel is open`, (await blk.getAttribute("aria-expanded")) === "true" && (await page.locator(vis('[data-vv14="batch-panel"]')).count()) === 1, "");
    L.check(`${vp.width} the open version is unchanged`, before === after, `${before} → ${after}`);
    L.check(`${vp.width} no write`, writes.length === w0, writes.slice(w0).join(" "));
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    L.check(`${vp.width} Escape closes the panel`, (await page.locator(vis('[data-vv14="batch-panel"]')).count()) === 0, "");
  }
  L.done(60);
});
