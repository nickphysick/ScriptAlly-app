/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV9 — Versions v9's locks on the rendered page (design-refs/versions-v9), over the emulator's harness account with
 * tests/e2e/vv7Emu.mjs's books (vv7-ms "everyday", vv7-early "just started", vv7-pre "day one, queries out").
 *
 *   VV9-1  no Making changes card in any state; "+ New version" opens the panel with focus in Name
 *   VV9-2  "New version from this" on version N opens the panel with N pressed under Started from
 *   VV9-3  Enter adds a change; a three-line paste adds three; Backspace in the empty field recalls the last
 *   ⚠️ Versions v11 (6 Dec): VV9-1, 6, 7, 8, 9 and 10 are RETIRED (tests/e2e/RETIRED-versions-v9-v10.md); VV9-2 and
 *      VV9-4 are RE-POINTED at the list and the open version (the doors are the header's "+ New version" and the bar's
 *      "New version from this"; the new version's tile is selected and it is open). VV9-3, 5 and 11 are unchanged.
 *   VV9-4  Save: the panel closes, the new column is selected and in the viewport, the SAVED postmark is on it, the
 *          cursor is in its "Add a change"; the toast's Undo removes the version
 *   VV9-5  Esc with a name shows "Leave without saving?"; Keep going keeps the name; Esc with nothing typed closes
 *   VV9-6  no "Your versions, side by side"; the manuscript card is first on the rail and shows the title; the count
 *          is on the rail's row. Versions v10: the rail IS the wide card — its title area is the first child, its lines
 *          read "Querying since …" and "{n} queries across 5 versions", the count is inside the card, and there is no
 *          rail line (the v9 "line stops before the count" reading is retired with the line)
 *   VV9-7  the step rows equal the fixture's figures; each bar is within 1px of count ÷ sent × track; no funnel svg
 *   VV9-8  every tree card is one height and holds its steps above its foot; no sideways page scroll (1512, 1280)
 *   VV9-9  day one: the first card, the steps, the example heading; the example holds "The Glass Orchard" and not the
 *          writer's title; Tab never lands inside it; clicks on it change nothing and write nothing
 *   VV9-10 after the first save the example is gone (and Undo brings day one back)
 *   VV9-11 every panel text field (Name, the change field, Word count) is at least 44px tall (carries VV8-17)
 *
 * ⚠️ EXPECTED FIGURES ARE THE FIXTURE'S OWN ARITHMETIC (`vv7Emu.mjs facts`), never lib/versionsV2's.
 * ⚠️ `VV9_MUTATE=<lock>[,<lock>…]` (or ALL) applies those locks' named breaks IN THE PAGE; nothing in src/ changes. A
 *    lock green under its break is unproved. `VV9_SHOTS=1` writes the report's screenshots (reports/versions-v9/shots).
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV9.measure.ts`. Every write here is undone in the same test.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: process.env.VV9_MUTATE ? "default" : "serial" });
test.setTimeout(300_000);
const DIR = "reports/versions-v9";
const MUT = process.env.VV9_MUTATE ?? "";
const LOCKS = Array.from({ length: 11 }, (_, i) => `VV9-${i + 1}`);
const MUTS = new Set(MUT === "ALL" ? LOCKS : MUT.split(",").filter(Boolean));
const M = (k: string) => MUTS.has(k);
const SHOTS = process.env.VV9_SHOTS === "1";
const VPS = [{ width: 1512, height: 900 }, { width: 1280, height: 800 }];
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; sent: number; replied: number; more: number; full: number; changes: string[] };
type Facts = Record<string, { inUse: string | null; unrecorded: number; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms", EARLY = "vv7-early", PRE = "vv7-pre";
const id = (n: number) => `${BOOK}-bv-${n}`;
const live = (b = BOOK) => F[b].versions.filter((v) => !v.archived);
const byId = (vid: string) => Object.values(F).flatMap((x) => x.versions).find((v) => v.id === vid)!;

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
const PANEL = '[data-journey="vv9-new"]';
/* Versions v11: the header's "+ New version" and the open version's "New version from this" are the doors */
const NEW = '[data-vv2="header"] [data-mph="new"]';
const toastUndo = async (page: Page) => { const u = page.locator(".sa-toast-undo:visible").first(); if (!(await u.waitFor({ timeout: 10_000 }).then(() => true, () => false))) return false; await u.click(); await page.waitForTimeout(1800); return true; };
const toastText = async (page: Page) => (await page.locator(".sa-toast:visible").last().innerText({ timeout: 3000 }).catch(() => "")).replace(/\s+/g, " ");
const shot = async (page: Page, name: string) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const toView = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior })).then(() => page.waitForTimeout(500));
const rect = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, height: b.height }; }).catch(() => null);
const active = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return { vv9: a?.dataset.vv9 ?? null, vv8: a?.dataset.vv8 ?? null, col: a?.closest<HTMLElement>('[data-vv11="open"]')?.dataset.id ?? null, inEx: !!a?.closest('[data-vv11="picture"]'), inPanel: !!a?.closest('[data-journey="vv9-new"]') }; });

async function openBook(page: Page, book: string, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const lv = live(book);
  /* Versions v11: the list's tiles (the columns are gone), or the new day one */
  if (lv.length) await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(lv.length, { timeout: 30_000 });
  else await page.locator(vis('[data-vv11="day-one"]')).waitFor({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}
async function openPanel(page: Page, how: string) {
  await page.locator(how).first().click();
  await page.locator(`${PANEL} [data-vv9="name"]`).waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
}
/** Versions v11: the new version's tile and open card against the page's scroller (was: its column's box). */
const colBox = (page: Page, vid: string) => page.evaluate(({ rs, vid }) => {
  const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
  const sc = r.closest<HTMLElement>(".wpg-scroll")!.getBoundingClientRect();
  const t = r.querySelector<HTMLElement>(`[data-vv11="tile"][data-id="${vid}"]`);
  const c = r.querySelector<HTMLElement>(`[data-vv11="open"][data-id="${vid}"]`);
  if (!t || !c) return null;
  const b = c.getBoundingClientRect();
  return { sel: t.getAttribute("aria-pressed") === "true", inBox: true,
    inPage: b.left >= sc.left - 1 && b.right <= sc.right + 1 && b.top < Math.min(sc.bottom, innerHeight) && b.bottom > sc.top,
    post: !!c.querySelector('[data-ql5="postmark"]'), postText: c.querySelector<HTMLElement>('[data-ql5="postmark"]')?.innerText ?? "" };
}, { rs: ROOT, vid });

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts"));
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(live(PRE).length, "fixture: day one has no versions").toBe(0);
  expect(live().some((v) => v.sent === 0), "fixture: an unsent version").toBe(true);
});

/* Versions v11 (6 Dec): the at-rest locks VV9-1, 6, 7 and 8 are RETIRED with what they measured (the rail, the manuscript
   card, the columns' steps, the tree cards) — see tests/e2e/RETIRED-versions-v9-v10.md for each one's v11 equivalent. */
test.describe("VV9 journeys @ 1512", () => {
  const vp = VPS[0];

  test("VV9-2 New version from this", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV9-2")) await page.evaluate(() => window.addEventListener("click", (e) => {
      if (!(e.target as Element | null)?.closest('[data-vv11="new-from"]')) return;
      e.stopImmediatePropagation(); e.preventDefault();
      document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv2="header"] [data-mph="new"]')?.click();
    }, true));
    const L = new Ledger("VV9-2");
    const n = byId(id(1));
    L.check("the fixture: the version is not the one in use", n.id !== F[BOOK].inUse, "");
    await page.locator(vis(`[data-vv11="tile"][data-id="${n.id}"]`)).click(); await page.waitForTimeout(400);
    await openPanel(page, vis('[data-vv11="open"] [data-vv11="new-from"]'));
    const pressed = await page.locator(`${PANEL} [data-vv9="from-chip"][aria-pressed="true"]`).evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.id));
    L.check(`Started from: ${n.name} pressed, and only it`, pressed.join() === n.id, pressed.join());
    L.check("one chip per live version", (await page.locator(`${PANEL} [data-vv9="from-chip"]`).count()) === live().length, "");
    L.check("focus in Name", (await active(page)).vv9 === "name", "");
    await shot(page, "12-new-from-this-1512");
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    L.check("Esc with nothing typed closes it", (await page.locator(PANEL).count()) === 0, "");
    L.done(5);
  });

  test("VV9-3, 11 the change list and the fields", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV9-3")) await page.evaluate(() => window.addEventListener("paste", (e) => { e.stopImmediatePropagation(); e.preventDefault(); }, true));
    if (M("VV9-11")) await css(page, ".v7j input.v7j-in { flex: 1 1 0% !important; height: auto !important; min-height: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; }");
    const before = emu("ms", BOOK);
    await openPanel(page, vis(NEW));

    const L11 = new Ledger("VV9-11");
    for (const p of ["name", "ch", "words"]) {
      const h = (await rect(page, `${PANEL} [data-vv9="${p}"]`))?.height ?? -1;
      L11.check(`${p} at least 44px tall`, h >= 44 - 0.5, h.toFixed(1));
    }
    L11.done(3);

    const L = new Ledger("VV9-3");
    const box = page.locator(`${PANEL} [data-vv9="ch"]`);
    await box.fill("Cut the prologue again"); await box.press("Enter");
    const one = await page.locator(`${PANEL} [data-vv9="item"]`).allInnerTexts();
    L.check("Enter adds the change", one.map((s) => s.trim()).join("|") === "Cut the prologue again" && (await box.inputValue()) === "", one.join("|"));
    await box.focus();
    await page.evaluate(() => {
      const i = document.querySelector<HTMLInputElement>('[data-journey="vv9-new"] [data-vv9="ch"]')!;
      const dt = new DataTransfer(); dt.setData("text/plain", "- Tightened chapter two\n• Moved the storm\n3. Ended on the ledger");
      i.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(400);
    const want = ["Cut the prologue again", "Tightened chapter two", "Moved the storm", "Ended on the ledger"];
    const list = await page.locator(`${PANEL} [data-vv9="item"]`).allInnerTexts();
    L.check("a three-line paste adds three", list.map((s) => s.trim()).join("|") === want.join("|"), list.join("|"));
    L.check('the hint: "4 changes so far. Keep typing to add another."', (await page.locator(`${PANEL} [data-vv9="hint"]`).innerText()).trim() === "4 changes so far. Keep typing to add another.", await page.locator(`${PANEL} [data-vv9="hint"]`).innerText());
    await page.locator(`${PANEL} [data-vv8="inf-changes"]`).hover(); await page.waitForTimeout(350);
    await shot(page, "06-panel-changes-and-tip-1512");
    await page.mouse.move(2, 2);
    await box.focus(); await box.press("Backspace"); await page.waitForTimeout(300);
    const after = await page.locator(`${PANEL} [data-vv9="item"]`).allInnerTexts();
    L.check("Backspace in the empty field recalls the last change", after.length === 3 && (await box.inputValue()) === "Ended on the ledger", `${after.length} · "${await box.inputValue()}"`);
    L.check("nothing written", emu("ms", BOOK) === before, "");
    L.done(5);
    await page.locator(`${PANEL} [data-vv7j="cancel"]`).click(); await page.waitForTimeout(300);
    await page.locator(`${PANEL} [data-vv7j="discard"]`).click(); await page.waitForTimeout(500);
  });

  test("VV9-5 leaving", async ({ page }) => {
    if (M("VV9-5")) await page.addInitScript(() => {
      /* "close unconditionally": the first real Escape in the panel throws its typing away, then closes it */
      window.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !e.isTrusted || !document.querySelector('[data-journey="vv9-new"]')) return;
        e.stopImmediatePropagation(); e.preventDefault();
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        for (const i of document.querySelectorAll<HTMLInputElement>('[data-journey="vv9-new"] input')) { set.call(i, ""); i.dispatchEvent(new Event("input", { bubbles: true })); }
        setTimeout(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })), 80);
      }, true);
    });
    await openBook(page, BOOK, vp);
    const L = new Ledger("VV9-5");
    await openPanel(page, vis(NEW));
    await page.locator(`${PANEL} [data-vv9="name"]`).fill("Half a thought");
    await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    const leave = page.locator(`${PANEL} [data-vv7j="leave"]`);
    L.check('Esc with a name: "Leave without saving?"', (await leave.isVisible().catch(() => false)) && (await leave.innerText()).includes("Leave without saving?"), "");
    L.check("the panel is still open", (await page.locator(PANEL).count()) === 1, "");
    await shot(page, "07-panel-leave-1512");
    if (await leave.isVisible().catch(() => false)) { await page.locator(`${PANEL} [data-vv7j="keep"]`).click(); await page.waitForTimeout(400); }
    L.check("Keep going keeps the name", (await page.locator(`${PANEL} [data-vv9="name"]`).inputValue({ timeout: 3000 }).catch(() => "")) === "Half a thought", "");
    L.check("the strip has gone", (await leave.count()) === 0, "");
    if (await page.locator(PANEL).count()) {
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      await page.locator(`${PANEL} [data-vv7j="discard"]`).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500);
    }
    await openPanel(page, vis(NEW));
    L.check("reopened on a clean draft", (await page.locator(`${PANEL} [data-vv9="name"]`).inputValue({ timeout: 3000 }).catch(() => "?")) === "", "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    L.check("Esc with nothing typed closes it at once", (await page.locator(PANEL).count()) === 0, "");
    L.done(6);
  });

  test("VV9-4 save", async ({ page }) => {
    await openBook(page, BOOK, vp);
    const L = new Ledger("VV9-4");
    const before = emu("ms", BOOK);
    await openPanel(page, vis(NEW));
    await page.locator(`${PANEL} [data-vv9="name"]`).fill("Shorter middle");
    await page.locator(`${PANEL} [data-vv9="name"]`).press("Enter");
    await page.locator(`${PANEL} [data-vv9="ch"]`).fill("Cut chapter nine"); await page.keyboard.press("Enter");
    if (M("VV9-4")) await page.evaluate(() => { const no = function () {}; Element.prototype.scrollTo = no; Element.prototype.scrollBy = no; Element.prototype.scrollIntoView = no; });
    await page.keyboard.press("Enter"); // the empty field saves, now it is valid
    await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(live().length + 1, { timeout: 15_000 });
    await page.waitForTimeout(1600);
    await shot(page, "08-saved-1512");
    const ms = JSON.parse(emu("ms", BOOK));
    const nv = ms.bookVersions.find((x: { name: string }) => x.name === "Shorter middle");
    L.check("stored, from the version in use, with its change", nv?.parentId === F[BOOK].inUse && nv?.changes?.join() === "Cut chapter nine", JSON.stringify(nv));
    L.check("the panel closed", (await page.locator(PANEL).count()) === 0, "");
    const c = nv ? await colBox(page, nv.id) : null;
    L.check("its tile is selected, and it is open", !!c?.sel, JSON.stringify(c));
    L.check("the open version is in the viewport", !!c?.inBox && !!c?.inPage, JSON.stringify(c));
    L.check("the SAVED postmark is on it", !!c?.post && /saved/i.test(c.postText), c?.postText ?? "");
    const a = await active(page);
    L.check('the cursor is in its "Add a change"', a.vv8 === "add-in" && a.col === nv?.id, JSON.stringify(a));
    L.check('the toast: "Shorter middle saved."', (await toastText(page)).includes("Shorter middle saved."), await toastText(page));
    await toastUndo(page);
    const end = emu("ms", BOOK);
    L.check("Undo removes the version (the snapshot is back)", end === before, end === before ? "equal" : "differs");
    await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(live().length, { timeout: 15_000 }).catch(() => {});
    L.check("and its tile", (await page.locator(vis('[data-vv11="tile"]')).count()) === live().length, "");
    L.done(9);
  });
});

/* Versions v11 (6 Dec): VV9-9 and VV9-10 (v9's day one and its example) are RETIRED → VV11-13 and VV11-14. */
