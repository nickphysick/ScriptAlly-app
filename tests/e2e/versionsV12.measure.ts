/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV12 — Versions v12's locks on the rendered page (design-refs/versions-v12), over the emulator's harness account with
 * tests/e2e/vv7Emu.mjs's books (vv7-ms five live versions and one archived, vv7-early two and none archived, vv7-pre
 * day one with queries out).
 *
 *   VV12-1  no visible page header; exactly one h1, visually hidden
 *   VV12-2  the content's edges: 160px at 1512, eased (12.4vw) at 1280; no sideways scroll at 1512, 1280, 1100
 *   VV12-3  the explainer: heading and line word for word, each on one line at 1512; both buttons; no close; shown
 *           even with v11's stored "closed" key set
 *   VV12-4  "Your versions", "{n} live", "{m} archived" only when there are archived versions (and it brings Archived
 *           into view); v11's "{n} versions" row is gone
 *   VV12-5  the faces: Special Elite on the explainer heading, the disc numerals and the change-number discs; Source
 *           Serif 4 on tile names, the open name, the tabs, box headings, the three section headings, the grid's header
 *           row and its blocks
 *   VV12-6  the open version's header is white; the tabs sit beneath, spanning its inner width; 3px navy underline;
 *           arrow keys; Results kept across versions
 *   VV12-7  no box heading has a fill of its own
 *   VV12-8  the list stays in view (sticky under the stuck bar) and scrolls inside when taller than the window;
 *           nothing else sticks. Read at 773px (v12.1 ruling: the fixture's row runs out before 900px)
 *   VV12-9  day one: its copy, The Glass Orchard (never the writer's title), the pictures' fixed text, no Tab stop or
 *           click in a picture, "How it works" scrolls to "Tweak it.", both create buttons open the panel
 *   VV12-10 How it works and back (the pill, Escape, browser Back): the same version, tab, list mode, scroll position,
 *           focus on "How it works", no `?how=1`, nothing written
 *   VV12-11 `?how=1` opens it on load with versions, is ignored on day one; a version saved from it comes back selected
 *   VV12-12 every button, tab and field at least 36px tall; icon buttons at least 36px square
 *   VV12-13 Query letters, Comparable titles and Submission packages at 1512 are pixel-identical to the base line's
 *   VV12-14 (v12.1) Free: the lock card's "How it works" opens the landing page with no create button and no closing
 *           band; the pill, Escape and browser Back return to the lock card; `?how=1` too; nothing written
 *
 * Versions v14 (8 Dec; tests/e2e/versionsV14.measure.ts, tests/e2e/RETIRED-versions-v14.md): VV12-1 to 8 and VV12-12 are
 * RETIRED (the hidden h1, the 12.4vw edges → VV14-1, the explainer, "Your versions", typewriter, the white header and its
 * tabs, the boxes, the list's stick → VV14-3, the 36px floor: v14's header buttons are 32px by the brief). VV12-10 is
 * RE-POINTED (no tab to keep). VV12-9, 11, 13 and 14 are unchanged.
 * ⚠️ EXPECTED FIGURES ARE THE FIXTURE'S OWN (`vv7Emu.mjs facts`), never lib/versionsV2's.
 * ⚠️ `VV12_MUTATE=<lock>[,<lock>…]` applies those locks' named breaks IN THE PAGE (a style or a script injected by the test;
 *    nothing in src/ changes). A lock green under its break is unproved. `VV12_SHOTS=1` writes the report's screenshots.
 * ⚠️ VV12-13 compares against `VV12_BASE=<dir>` (PNGs written by `VV12_BASE_WRITE=<dir>` on a build of the base line,
 *    21eac55d2); with no VV12_BASE it is skipped and says so.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV12.measure.ts`. Every write here is undone in the same test.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { openRoute } from "./measure";

const { PNG } = createRequire(import.meta.url)("playwright-core/lib/utilsBundle") as { PNG: { sync: { read(b: Buffer): { width: number; height: number; data: Buffer } } } };

test.describe.configure({ mode: process.env.VV12_MUTATE ? "default" : "serial" });
test.setTimeout(420_000);
const DIR = "reports/versions-v12";
const MUT = process.env.VV12_MUTATE ?? "";
const LOCKS = ["VV12-9", "VV12-10", "VV12-11", "VV12-13", "VV12-14"];
const MUTS = new Set(MUT === "ALL" ? LOCKS : MUT.split(",").filter(Boolean));
const M = (k: string) => MUTS.has(k);
const SHOTS = process.env.VV12_SHOTS === "1";
const BASE = process.env.VV12_BASE ?? "";
const BASE_WRITE = process.env.VV12_BASE_WRITE ?? "";
const W1512 = { width: 1512, height: 982 }, W1280 = { width: 1280, height: 800 }, W1100 = { width: 1100, height: 800 };
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; sent: number; more: number; changes: string[] };
type Facts = Record<string, { inUse: string | null; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms", EARLY = "vv7-early", PRE = "vv7-pre";
const live = (b = BOOK) => F[b].versions.filter((v) => !v.archived).sort((a, c) => a.num - c.num);

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail = "") { this.rows.push({ where, ok: !!ok, detail }); }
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
const tile = (id: string) => vis(`[data-vv11="tile"][data-id="${id}"]`);
const OPEN = vis('[data-vv11="open"]');
const shot = async (page: Page, name: string) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const toView = (page: Page, sel: string, block: "center" | "start" = "start") => page.locator(sel).first().evaluate((e, b) => e.scrollIntoView({ block: b, behavior: "instant" as ScrollBehavior }), block).then(() => page.waitForTimeout(400));
/** the visible page's scroller: its box and scrollTop */
const scroller = (page: Page) => page.evaluate(() => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
  const sc = r.closest<HTMLElement>(".wpg-scroll")!;
  const b = sc.getBoundingClientRect();
  return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, y: sc.scrollTop, stuck: parseFloat(getComputedStyle(r.closest(".wpg")!).getPropertyValue("--wpg-stuck-h")) || 0 };
});
const scrollTo = (page: Page, y: number) => page.evaluate((v) => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
  r.closest<HTMLElement>(".wpg-scroll")!.scrollTop = v;
}, y).then(() => page.waitForTimeout(400));
const box = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; });
const face = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).fontFamily);
const urlHow = (page: Page) => new URL(page.url()).searchParams.get("how");

async function openBook(page: Page, book: string, vp: { width: number; height: number }, q = "") {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto(`/manuscripts/versions${q}`);
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  if (live(book).length && !q) await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(live(book).length, { timeout: 30_000 });
  else await page.locator(vis('[data-vv12="landing"], [data-vv11="tile"]')).first().waitFor({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts")) as Facts;
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(F[BOOK].versions.filter((v) => v.archived).length, "fixture: one archived").toBe(1);
  expect(F[EARLY].versions.filter((v) => v.archived).length, "fixture: vv7-early has none archived").toBe(0);
});

/* ── VV12-9 day one ── */
test("VV12-9 day one: the copy, the example, inert pictures, both create buttons", async ({ page }) => {
  const L = new Ledger("VV12-9");
  await openBook(page, PRE, W1512);
  if (M("VV12-9")) await page.evaluate(() => document.querySelectorAll('[data-vv2="page"] [data-vv12="picture"]').forEach((p) => {
    p.removeAttribute("inert"); (p as HTMLElement).style.pointerEvents = "auto"; const b = document.createElement("button"); b.textContent = "x"; p.appendChild(b);
  }));
  const lp = page.locator(vis('[data-vv12="landing"]'));
  L.check("the landing page, day one", (await lp.getAttribute("data-mode")) === "day-one", "");
  const t = (await lp.innerText()).replace(/\s+/g, " ");
  L.check('"Find which version lands."', (await page.locator(vis('[data-vv12="lp-head"]')).innerText()).replace(/\s+/g, " ").trim() === "Find which version lands.", "");
  for (const h of ["Prologue? Flashback? Straight into the action?", "Tweak it.", "Save it.", "See what lands.", "Got a tweak in mind? Save it as a version."]) L.check(`"${h}"`, t.includes(h), "");
  L.check("the example is The Glass Orchard", (await lp.getAttribute("data-example")) === "The Glass Orchard" && t.includes("The Glass Orchard"), "");
  L.check("never the writer's title", !t.includes("The Salt Road"), "");
  const pics = (await page.locator(vis('[data-vv12="picture"]')).evaluateAll((ps) => ps.map((p) => (p as HTMLElement).textContent ?? ""))).join(" | ");
  for (const x of ["The prologue", "1 of 14", "The harbour", "3 of 9", "The wedding", "3 of 12", "Most asked for more", "Opening chapters", "Cut", "Moved up", "What did you change?", "Cut the prologue",
    "Moved the wedding to chapter one", "Saved 12 May", "Saved 3 Jul", "Saved 2 Oct", "Slower start", "Also started from Wedding first", "11 sent", "13 May – 2 Jun", "11–15 Jun", "6–10 Jul", "12–16 Aug", "3–9 Oct"])
    L.check(`a picture says "${x}"`, pics.replace(/\s+/g, " ").includes(x), "");
  const attrs = await page.locator(vis('[data-vv12="picture"]')).evaluateAll((ps) => ps.map((p) => ({ inert: p.hasAttribute("inert"), hidden: p.getAttribute("aria-hidden"), pe: getComputedStyle(p).pointerEvents, focusable: p.querySelectorAll("button, a, input, [tabindex]").length })));
  L.check("four pictures, each inert, hidden, without pointer events or anything focusable", attrs.length === 4 && attrs.every((a) => a.inert && a.hidden === "true" && a.pe === "none" && !a.focusable), JSON.stringify(attrs));
  await page.locator(vis('[data-vv12="lp-new"]')).focus();
  let inside = 0;
  for (let i = 0; i < 30; i++) { await page.keyboard.press("Tab"); if (await page.evaluate(() => !!(document.activeElement as HTMLElement | null)?.closest('[data-vv12="picture"]'))) inside++; }
  L.check("Tab never lands inside a picture (30 presses)", inside === 0, String(inside));
  const before = emu("ms", PRE), html0 = await lp.innerHTML();
  for (const p of ["openings", "chapters", "line", "batches"]) {
    await toView(page, vis(`[data-vv12="picture"][data-picture="${p}"]`), "center");
    const b = await page.locator(vis(`[data-vv12="picture"][data-picture="${p}"]`)).boundingBox();
    if (b) await page.mouse.click(b.x + b.width * 0.4, b.y + b.height * 0.4);
    await page.waitForTimeout(250);
  }
  L.check("clicking the pictures changes nothing", (await lp.innerHTML()) === html0 && (await page.locator('[data-journey="vv9-new"]:visible').count()) === 0, "");
  L.check("and writes nothing", emu("ms", PRE) === before, "");
  await scrollTo(page, 0);
  await page.locator(vis('[data-vv12="lp-how"]')).click(); await page.waitForTimeout(1600);
  const sc = await scroller(page), tw = await box(page, vis('[data-vv12="lp-tweak"]'));
  L.check('"How it works" brings "Tweak it." into view', tw.top >= sc.top - 1 && tw.top < sc.bottom - 60, JSON.stringify({ tw: tw.top, sc: [sc.top, sc.bottom] }));
  L.check("…without opening anything or changing the address", (await page.locator('[data-journey="vv9-new"]:visible').count()) === 0 && urlHow(page) === null, page.url());
  for (const b of ["lp-new", "lp-end-new"]) {
    await toView(page, vis(`[data-vv12="${b}"]`), "center");
    await page.locator(vis(`[data-vv12="${b}"]`)).click(); await page.waitForTimeout(600);
    L.check(`"+ Create your first version" (${b}) opens the panel`, (await page.locator('[data-journey="vv9-new"]:visible').count()) === 1, "");
    await page.locator('[data-journey="vv9-new"]:visible').getByRole("button", { name: "Close", exact: true }).click(); await page.waitForTimeout(600);
  }
  L.done(41);
});

/* ── VV12-10 How it works and back ── */
test("VV12-10 How it works and back: the pill, Escape, browser Back", async ({ page }) => {
  const L = new Ledger("VV12-10");
  await openBook(page, BOOK, W1512);
  const v2 = live().find((v) => v.num === 2)!;
  const before = emu("ms", BOOK);
  if (M("VV12-10")) await page.evaluate(() => { new MutationObserver(() => {
    const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0);
    if (r && !r.querySelector('[data-vv12="landing"]') && r.getAttribute("data-was-how") === "1") { r.removeAttribute("data-was-how"); setTimeout(() => { r.closest<HTMLElement>(".wpg-scroll")!.scrollTop = 0; }, 30); }
    if (r?.querySelector('[data-vv12="landing"][data-mode="how"]')) r.setAttribute("data-was-how", "1");
  }).observe(document.body, { childList: true, subtree: true }); });
  for (const way of ["the pill", "Escape", "browser Back"]) {
    /* set the page up: version 2, the tree, 500px down (Versions v14: no tabs to set) */
    await toView(page, tile(v2.id), "center");
    await page.locator(tile(v2.id)).click(); await page.waitForTimeout(300);
    if ((await page.locator(vis('[data-vv11="connect"]')).getAttribute("aria-pressed")) !== "true") { await page.locator(vis('[data-vv11="connect"]')).click(); await page.waitForTimeout(300); }
    await scrollTo(page, 500);
    const y0 = (await scroller(page)).y;
    await page.locator(vis('[data-vv12="how"]')).evaluate((b) => (b as HTMLElement).click());
    await page.waitForTimeout(900);
    L.check(`${way}: opening shows How it works`, (await page.locator(vis('[data-vv12="landing"][data-mode="how"]')).count()) === 1, "");
    L.check(`${way}: ?how=1 in the address`, urlHow(page) === "1", page.url());
    L.check(`${way}: at the top, focus on the pill`, (await scroller(page)).y === 0 && await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-vv12") === "back"), "");
    L.check(`${way}: no workspace, card or "How it works" button`, (await page.locator(vis('[data-vv11="workspace"], [data-vv2="header"]')).count()) === 0 && (await page.locator(vis('[data-vv12="lp-how"]')).count()) === 0, "");
    await scrollTo(page, 1400);
    if (way === "the pill") await page.locator(vis('[data-vv12="back"]')).click();
    else if (way === "Escape") await page.keyboard.press("Escape");
    else await page.goBack();
    await page.waitForTimeout(900);
    const y1 = (await scroller(page)).y;
    L.check(`${way}: the workspace is back`, (await page.locator(vis('[data-vv11="workspace"]')).count()) === 1 && (await page.locator(vis('[data-vv12="landing"]')).count()) === 0, "");
    L.check(`${way}: the same version and list mode`, (await page.locator(OPEN).getAttribute("data-id")) === v2.id
      && (await page.locator(vis('[data-vv11="list"]')).getAttribute("data-order")) === "tree", "");
    L.check(`${way}: the same scroll position`, Math.abs(y1 - y0) <= 2, `${y1} vs ${y0}`);
    L.check(`${way}: focus on "How it works"`, await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-vv12") === "how"), "");
    L.check(`${way}: no ?how=1`, urlHow(page) === null, page.url());
  }
  L.check("nothing written", emu("ms", BOOK) === before, "");
  L.done(28);
});

/* ── VV12-11 ?how=1, and a save from How it works ── */
test("VV12-11 ?how=1 on load; ignored on day one; a save comes back selected", async ({ page }) => {
  const L = new Ledger("VV12-11");
  await openBook(page, BOOK, W1512, "?how=1");
  L.check("with versions: ?how=1 opens How it works", (await page.locator(vis('[data-vv12="landing"][data-mode="how"]')).count()) === 1, "");
  await openBook(page, PRE, W1512, "?how=1");
  if (M("VV12-11")) await page.evaluate(() => { const l = document.querySelector('[data-vv2="page"] [data-vv12="landing"]'); if (l) { l.setAttribute("data-mode", "how"); l.insertAdjacentHTML("afterbegin", '<div class="v12-back"><button type="button" data-vv12="back">Back to your versions</button></div>'); } });
  L.check("day one: ?how=1 ignored (the day-one page)", (await page.locator(vis('[data-vv12="landing"][data-mode="day-one"]')).count()) === 1, "");
  L.check("day one: no way back pill", (await page.locator(vis('[data-vv12="back"]')).count()) === 0, "");
  /* a version saved from How it works */
  await openBook(page, EARLY, W1512);
  await page.locator(vis('[data-vv12="how"]')).click(); await page.waitForTimeout(800);
  await page.locator(vis('[data-vv12="lp-new"]')).click(); await page.waitForTimeout(600);
  L.check('"+ New version" opens the panel', (await page.locator('[data-journey="vv9-new"]:visible').count()) === 1, "");
  await page.locator('[data-vv9="name"]:visible').fill("Tighter middle");
  await page.locator('[data-vv9="ch"]:visible').fill("Cut the harbour chapter");
  await page.locator('[data-vv9="save"]:visible').click(); await page.waitForTimeout(2200);
  await page.locator('[data-journey="vv9-new"]').waitFor({ state: "detached", timeout: 20_000 }).catch(() => undefined); /* the panel closes once the write is acknowledged */ 
  const saved = (JSON.parse(emu("ms", EARLY)) as { bookVersions?: { id: string; name: string }[] }).bookVersions ?? [];
  const nv = saved.find((v) => v.name === "Tighter middle");
  L.check("the save wrote the new version", !!nv, JSON.stringify(saved.map((v) => v.name)));
  L.check("How it works closed; no ?how=1", (await page.locator(vis('[data-vv12="landing"]')).count()) === 0 && urlHow(page) === null, page.url());
  L.check("the workspace shows the new version selected", !!nv && (await page.locator(OPEN).getAttribute("data-id")) === nv.id && (await page.locator(tile(nv.id)).getAttribute("aria-pressed")) === "true", "");
  const ws = await box(page, vis('[data-vv11="workspace"]')), sc = await scroller(page);
  L.check("…in view", ws.top < sc.bottom && ws.bottom > sc.top, JSON.stringify({ ws: ws.top, sc: [sc.top, sc.bottom] }));
  /* restore: the toast's Undo */
  const u = page.locator(".sa-toast-undo:visible").first(); await u.waitFor({ timeout: 10_000 }); await u.click(); await page.waitForTimeout(1800);
  const after = (JSON.parse(emu("ms", EARLY)) as { bookVersions?: { name: string }[] }).bookVersions ?? [];
  L.check("restored: Undo removed it", !after.some((v) => v.name === "Tighter middle") && after.length === live(EARLY).length, JSON.stringify(after.map((v) => v.name)));
  L.done(9);
});

/* ── VV12-13 the other Materials pages, pixel for pixel ── */
const OTHERS = [
  { name: "query-letters", route: "/materials/letters", ms: "seed-ms-1", ready: '[data-ql="page"]:visible' },
  { name: "comps", route: "/manuscripts/comps", ms: null, ready: ".cp57:visible, [data-cp57]:visible" },
  { name: "packages", route: "/manuscripts/packages", ms: null, ready: ".pk64:visible, [data-pk64]:visible, .pk43:visible" },
] as const;
async function otherShot(page: Page, o: (typeof OTHERS)[number]): Promise<Buffer> {
  await openRoute(page, o.route, W1512);
  if (o.ms) { await page.evaluate((m) => localStorage.setItem("scriptally_active_manuscript_id", m), o.ms); await page.goto(o.route); }
  await page.locator(o.ready).first().waitFor({ timeout: 60_000 }).catch(() => undefined);
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.mouse.move(1500, 970);
  await page.waitForTimeout(2500);
  return page.screenshot({ animations: "disabled", caret: "hide" });
}
test("VV12-13 Query letters, Comparable titles and Packages unchanged at 1512", async ({ page }) => {
  test.skip(!BASE && !BASE_WRITE, "VV12_BASE=<dir> (or VV12_BASE_WRITE=<dir> on the base line's build)");
  if (BASE_WRITE) {
    mkdirSync(BASE_WRITE, { recursive: true });
    for (const o of OTHERS) writeFileSync(`${BASE_WRITE}/${o.name}-1512.png`, await otherShot(page, o));
    return;
  }
  const L = new Ledger("VV12-13");
  for (const o of OTHERS) {
    if (M("VV12-13")) await page.addInitScript(() => { const s = document.createElement("style"); s.textContent = '.ql6-vr-n, .ql6-vr-n *, .mex-h { font-family: Georgia, serif !important; }'; document.addEventListener("DOMContentLoaded", () => document.head.appendChild(s)); });
    const now = await otherShot(page, o);
    mkdirSync(`${DIR}/shots`, { recursive: true });
    if (!MUT) writeFileSync(`${DIR}/shots/${o.name}-1512-after.png`, now);
    const f = `${BASE}/${o.name}-1512.png`;
    if (!existsSync(f)) { L.check(`${o.name}: a base shot`, false, f); continue; }
    const a = PNG.sync.read(readFileSync(f)), b = PNG.sync.read(now);
    let diff = 0;
    /* the sheet only, as comps61Shots' `sheetDiff`: the shell's rail (x < 80) differs run to run with the page identical
       (41–45 px in its icons on 7 Dec, same build), and the beta banner (y < 42) is the shell's */
    const X0 = 80, Y0 = 42;
    if (a.width === b.width && a.height === b.height) for (let y = Y0; y < a.height; y++) for (let x = X0; x < a.width; x++) {
      const i = (y * a.width + x) * 4;
      if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) diff++;
    }
    L.check(`${o.name}: the sheet pixel-identical to the base line's at 1512`, a.width === b.width && a.height === b.height && diff === 0, `${diff} pixels differ (${a.width}×${a.height} vs ${b.width}×${b.height})`);
  }
  L.done(3);
});

/* ── VV12-14 (v12.1) the Free plan's "How it works" ── */
test("VV12-14 Free: How it works opens the landing page; no create button, no closing band; back to the lock card; nothing written", async ({ page }) => {
  const L = new Ledger("VV12-14");
  /* the dev review aid (VersionsV2Page `reviewFree`): this emulator build is not a production build */
  await page.addInitScript(() => sessionStorage.setItem("sa.dev.versionsFree", "1"));
  /* the break: a create button rendered for Free (as the landing would if it ignored `canCreate`) */
  if (M("VV12-14")) await page.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => new MutationObserver(() => {
    const l = document.querySelector('[data-vv2="page"] [data-vv12="landing"][data-mode="how"]');
    if (l && !l.querySelector('[data-vv12="lp-new"]')) l.querySelector(".v12-lp-t")?.insertAdjacentHTML("beforeend", '<div class="v12-lp-a"><button type="button" class="v12-lp-b v12-lp-b--p" data-vv12="lp-new">+ New version</button></div>');
  }).observe(document.body, { childList: true, subtree: true })); });
  const before = emu("ms", BOOK);
  await openBook(page, BOOK, W1512);
  const LOCK = vis('[data-vv2="lock"]');
  L.check("the page is locked", (await page.locator(`${ROOT}:visible`).first().getAttribute("data-state")) === "locked", "");
  L.check("the lock card shows", await page.locator(LOCK).isVisible(), "");
  const ways = ["the pill", "Escape", "browser Back"] as const;
  for (const way of ways) {
    await page.locator(vis('[data-vv12="lock-how"]')).click();
    await page.waitForTimeout(900);
    const land = vis('[data-vv12="landing"][data-mode="how"]');
    L.check(`${way}: the lock card's "How it works" opens the landing page`, (await page.locator(land).count()) === 1, "");
    L.check(`${way}: ?how=1 in the address`, urlHow(page) === "1", page.url());
    L.check(`${way}: the lock card is out of view`, !(await page.locator(LOCK).isVisible()), "");
    L.check(`${way}: focus on the pill`, await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-vv12") === "back"), "");
    const info = await page.locator(land).evaluate((l) => ({
      buttons: [...l.querySelectorAll<HTMLElement>("button")].map((b) => b.getAttribute("data-vv12") ?? b.textContent ?? ""),
      text: l.textContent ?? "",
      end: l.querySelectorAll(".v12-lp-end").length,
      sections: ["lp-tweak"].every((k) => !!l.querySelector(`[data-vv12="${k}"]`)) && l.querySelectorAll("section").length,
      pics: l.querySelectorAll('[data-vv12="picture"]').length,
    }));
    L.check(`${way}: the only button is the pill (no "+ New version" / "+ Create your first version")`, JSON.stringify(info.buttons) === '["back"]' && !/\+ (New version|Create your first version)/.test(info.text), JSON.stringify(info.buttons));
    L.check(`${way}: no closing band`, info.end === 0 && !info.text.includes("Got a tweak in mind?"), String(info.end));
    L.check(`${way}: the opening and three sections, four pictures`, info.sections === 4 && info.pics === 4, JSON.stringify({ s: info.sections, p: info.pics }));
    await scrollTo(page, 1200);
    if (way === "the pill") await page.locator(vis('[data-vv12="back"]')).click();
    else if (way === "Escape") await page.keyboard.press("Escape");
    else await page.goBack();
    await page.waitForTimeout(900);
    L.check(`${way}: back to the lock card`, (await page.locator(LOCK).isVisible()) && (await page.locator(land).count()) === 0, "");
    L.check(`${way}: focus on the lock card's "How it works"`, await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-vv12") === "lock-how"), "");
    L.check(`${way}: no ?how=1`, urlHow(page) === null, page.url());
    L.check(`${way}: no new-version panel`, (await page.locator('[data-journey="vv9-new"]').count()) === 0, "");
  }
  /* ?how=1 on load opens it on the Free plan too, still with no create button */
  await openBook(page, BOOK, W1512, "?how=1");
  L.check("?how=1 on load: the landing page, no create button", (await page.locator(vis('[data-vv12="landing"][data-mode="how"]')).count()) === 1
    && (await page.locator(vis('[data-vv12="lp-new"], [data-vv12="lp-end-new"]')).count()) === 0, "");
  /* day one on the Free plan: the lock card's "How it works" opens the same landing page */
  await openBook(page, PRE, W1512);
  await page.locator(vis('[data-vv12="lock-how"]')).click(); await page.waitForTimeout(900);
  L.check("day one, Free: How it works opens the landing page, no create button", (await page.locator(vis('[data-vv12="landing"][data-mode="how"]')).count()) === 1
    && (await page.locator(vis('[data-vv12="lp-new"], [data-vv12="lp-end-new"]')).count()) === 0, "");
  L.check("nothing written", emu("ms", BOOK) === before, "");
  L.done(38);
});
