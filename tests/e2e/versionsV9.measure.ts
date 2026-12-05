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
const col = (vid: string) => vis(`[data-vv8="col"][data-id="${vid}"]`);
const toastUndo = async (page: Page) => { const u = page.locator(".sa-toast-undo:visible").first(); if (!(await u.waitFor({ timeout: 10_000 }).then(() => true, () => false))) return false; await u.click(); await page.waitForTimeout(1800); return true; };
const toastText = async (page: Page) => (await page.locator(".sa-toast:visible").last().innerText({ timeout: 3000 }).catch(() => "")).replace(/\s+/g, " ");
const shot = async (page: Page, name: string) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const toView = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior })).then(() => page.waitForTimeout(500));
const rect = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, height: b.height }; }).catch(() => null);
const active = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return { vv9: a?.dataset.vv9 ?? null, vv8: a?.dataset.vv8 ?? null, col: a?.closest<HTMLElement>('[data-vv8="col"]')?.dataset.id ?? null, inEx: !!a?.closest('[data-vv9="example-in"]'), inPanel: !!a?.closest('[data-journey="vv9-new"]') }; });

async function openBook(page: Page, book: string, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const lv = live(book);
  if (lv.length) {
    await expect(page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]'))).toHaveCount(lv.length, { timeout: 30_000 });
    const top = [...lv].sort((a, b) => b.sent - a.sent)[0];
    await expect(page.locator(`${col(top.id)} [data-vv8="col-fig"]`)).toContainText(`${top.more} of ${top.sent}`, { timeout: 30_000 });
  } else await page.locator(vis('[data-vv9="first-card"]')).waitFor({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}
async function openPanel(page: Page, how: string) {
  await page.locator(how).first().click();
  await page.locator(`${PANEL} [data-vv9="name"]`).waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
}
/** Every live column's box against the columns' box and the page's scroller. */
const colBox = (page: Page, vid: string) => page.evaluate(({ rs, vid }) => {
  const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
  const box = r.querySelector<HTMLElement>('[data-vv8="columns-sec"] [data-vv8="cols"]')!.getBoundingClientRect();
  const sc = r.closest<HTMLElement>(".wpg-scroll")!.getBoundingClientRect();
  const c = r.querySelector<HTMLElement>(`[data-vv8="columns-sec"] [data-vv8="col"][data-id="${vid}"]`);
  if (!c) return null;
  const b = c.getBoundingClientRect();
  return { sel: c.dataset.selected === "true", inBox: b.left >= box.left - 1 && b.right <= box.right + 1,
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

/* ── at rest, at both widths ── */
for (const vp of VPS) {
  test.describe(`VV9 @ ${vp.width}`, () => {
    test("the page at rest: VV9-1, 6, 7, 8", async ({ page }) => {
      await openBook(page, BOOK, vp);
      await shot(page, `01-everyday-${vp.width}`);
      if (M("VV9-1")) await page.evaluate(() => { const u = document.querySelector('[data-vv2="page"] [data-vv2="under"]'); const s = document.createElement("section"); s.setAttribute("data-vv8", "composer"); s.textContent = "Create another"; u?.prepend(s); });
      if (M("VV9-6")) await page.evaluate(() => { const r = document.querySelector('[data-vv2="page"] [data-vv8="rail"]'); const h = document.createElement("h2"); h.textContent = "Your versions, side by side"; r?.prepend(h); });
      if (M("VV9-7")) await page.evaluate(() => {
        const most = Math.max(...[...document.querySelectorAll<HTMLElement>('[data-vv2="page"] .v9-stgs')].map((s) => Number(s.dataset.sent)));
        for (const s of document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv9="step"]')) s.querySelector<HTMLElement>("u")!.style.width = `${(Number(s.dataset.n) / most) * 100}%`;
      });
      if (M("VV9-8")) await css(page, `.vv7 .v7-card[data-id="${id(2)}"] .v9-stg { grid-template-columns: minmax(0, 1fr) !important; }`);
      await page.waitForTimeout(500);

      /* VV9-1 — no card; the header's "+ New version" opens the panel, focus in Name */
      const L1 = new Ledger(`VV9-1-${vp.width}`);
      L1.check("everyday: no Making changes card", (await page.locator(vis('[data-vv8="composer"], .v8-cmp')).count()) === 0, "");
      L1.check("no panel open at rest", (await page.locator(PANEL).count()) === 0, "");

      /* VV9-6 — the rail's opening */
      const L6 = new Ledger(`VV9-6-${vp.width}`);
      const txt = await page.locator(vis("")).first().innerText();
      L6.check('no "Your versions, side by side"', !txt.includes("Your versions, side by side"), "");
      const rail = await page.locator(vis('[data-vv8="rail"]')).evaluate((r) => {
        const kids = [...r.children] as HTMLElement[];
        const rb = r.getBoundingClientRect();
        const nav = r.querySelector<HTMLElement>('[data-vv8="ws-nav"]');
        const nb = nav?.getBoundingClientRect();
        return { first: kids[0]?.dataset.vv9 ?? kids[0]?.tagName ?? "", title: r.querySelector<HTMLElement>('[data-vv9="ms-title"]')?.innerText ?? "",
          lines: [...r.querySelectorAll<HTMLElement>('[data-vv10="ms-line"]')].map((e) => e.innerText),
          nav: !!nav && !nav.hidden, navMid: nb ? (nb.top + nb.bottom) / 2 : -1, railTop: rb.top, railBottom: rb.bottom,
          after: getComputedStyle(r, "::after").content, pos: r.querySelector<HTMLElement>('[data-vv8="ws-pos"]')?.innerText ?? "" };
      });
      const book = JSON.parse(emu("ms", BOOK)).title as string;
      L6.check("the manuscript card is the rail's first child", rail.first === "ms-card", rail.first);
      L6.check(`it shows the title "${book}"`, rail.title === book, rail.title);
      L6.check("its first line is the first query's day", /^Querying since \d{1,2} [A-Z][a-z]{2}$/.test(rail.lines[0] ?? ""), rail.lines.join(" / "));
      L6.check("its second line is the total across the five versions", rail.lines[1] === `${live().reduce((s, v) => s + v.sent, 0)} queries across 5 versions`, rail.lines[1] ?? "");
      L6.check("the count and arrows are on the card's row", rail.nav && rail.navMid > rail.railTop && rail.navMid < rail.railBottom, JSON.stringify(rail));
      L6.check(`the count reads "1–3 of 5" or similar`, /^\d+(–\d+)? of 5$/.test(rail.pos), rail.pos);
      L6.check("no rail line", rail.after === "none", rail.after);
      L6.done(7);

      /* VV9-7 — the steps */
      const L7 = new Ledger(`VV9-7-${vp.width}`);
      L7.check("no funnel svg anywhere", (await page.locator(vis("svg.v7-fun, [data-vv7='card-funnel'], [data-vv8='col-funnel']")).count()) === 0, "");
      const steps = await page.locator(vis(".v9-stgs")).evaluateAll((es) => es.map((e) => {
        const s = e as HTMLElement;
        const owner = s.closest<HTMLElement>('[data-vv8="col"], [data-vv7="card"]')!;
        return { vid: owner.dataset.id!, where: owner.dataset.vv8 ? "col" : "card", sent: Number(s.dataset.sent), label: s.getAttribute("aria-label") ?? "",
          rows: [...s.querySelectorAll<HTMLElement>('[data-vv9="step"]')].map((r) => ({ t: r.querySelector("span")!.textContent, n: Number(r.dataset.n), b: Number(r.querySelector("b")!.textContent),
            track: r.querySelector("i")!.getBoundingClientRect().width, bar: r.querySelector("u")!.getBoundingClientRect().width })) };
      }));
      const sentLive = live().filter((v) => v.sent > 0);
      L7.check("one set of steps per sent version, in the columns and in the tree", steps.filter((s) => s.where === "col").length === sentLive.length && steps.filter((s) => s.where === "card").length === sentLive.length, `${steps.length} for ${sentLive.length}`);
      for (const s of steps) {
        const v = byId(s.vid);
        const want = [v.replied, v.more, v.full];
        L7.check(`${s.where} ${v.name}: rows = fixture (${want.join("/")})`, s.rows.map((r) => r.t).join("|") === "Replied|Asked for more|Asked for the full" && s.rows.every((r, i) => r.n === want[i] && r.b === want[i]) && s.sent === v.sent,
          s.rows.map((r) => `${r.t}:${r.b}`).join(" "));
        L7.check(`${s.where} ${v.name}: one accessible name`, s.label === `Replied ${v.replied}, asked for more ${v.more}, asked for the full ${v.full}`, s.label);
        const off = s.rows.map((r) => Math.abs(r.bar - (r.n / v.sent) * r.track));
        L7.check(`${s.where} ${v.name}: bars within 1px of count ÷ ${v.sent} × track`, off.every((d) => d <= 1), off.map((d) => d.toFixed(2)).join(","));
      }
      for (const v of live().filter((x) => !x.sent)) {
        L7.check(`${v.name} (unsent): "Not sent yet" and no rows`, (await page.locator(`${col(v.id)} [data-vv8="col-fig"]`).innerText()) === "Not sent yet" && (await page.locator(`${col(v.id)} .v9-stgs`).count()) === 0
          && (await page.locator(vis(`[data-vv7="card"][data-id="${v.id}"] .v9-stgs`)).count()) === 0, "");
      }
      L7.done(20);

      /* VV9-8 — the tree cards */
      const L8 = new Ledger(`VV9-8-${vp.width}`);
      await toView(page, vis('[data-vv8="tree-sec"]'));
      if (vp.width === 1512) await shot(page, "04-tree-steps-1512");
      const cards = await page.locator(vis('[data-vv7="card"]')).evaluateAll((es) => es.map((e) => {
        const c = e as HTMLElement, cb = c.getBoundingClientRect();
        const st = c.querySelector<HTMLElement>(".v9-stgs"), ft = c.querySelector<HTMLElement>('[data-vv7="card-foot"]');
        const sb = st?.getBoundingClientRect(), fb = ft!.getBoundingClientRect();
        const rows = st ? [...st.querySelectorAll<HTMLElement>('[data-vv9="step"]')].map((r) => r.getBoundingClientRect()) : [];
        /* the height the card would need for everything to sit inside it */
        const body = c.querySelector<HTMLElement>(".v7-body")!;
        const need = cb.height + Math.max(0, body.scrollHeight - body.clientHeight);
        return { id: c.dataset.id!, h: cb.height, need, fits: !sb || (sb.bottom <= fb.top + 0.5 && sb.left >= cb.left - 0.5 && sb.right <= cb.right + 0.5), oneLine: rows.every((r) => r.height <= 24) };
      }));
      const h0 = cards[0]?.h ?? 0;
      L8.check("every tree card the same height (±1)", cards.length === live().length && cards.every((c) => Math.abs(c.h - h0) <= 1), cards.map((c) => c.h.toFixed(1)).join(","));
      for (const c of cards) L8.check(`${byId(c.id).name}: the steps sit inside, above the foot, one line each`, c.fits && c.oneLine, `needs ${c.need.toFixed(0)} of ${c.h.toFixed(0)}`);
      const ov = await page.evaluate((rs) => {
        const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
        const sc = r.closest<HTMLElement>(".wpg-scroll")!;
        return { sw: sc.scrollWidth, cw: sc.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      }, ROOT);
      L8.check("no sideways page scroll", ov.sw <= ov.cw + 1 && ov.doc <= 1, JSON.stringify(ov));
      L8.done(7);

      await scrollTo0(page);
      await openPanel(page, vis('[data-vv2="new"]'));
      const a = await active(page);
      L1.check('"+ New version" opens the panel', (await page.locator(PANEL).count()) === 1, "");
      L1.check("focus lands in Name", a.vv9 === "name" && a.inPanel, JSON.stringify(a));
      L1.check('the heading: "Create another" / "Save a new version of your manuscript here."', (await page.locator(`${PANEL} [data-vv7j="head"]`).innerText()).replace(/\s+/g, " ").includes("Create another Save a new version of your manuscript here."), "");
      if (vp.width === 1512) await shot(page, "05-panel-empty-1512");
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
      /* the other two states */
      for (const b of [EARLY, PRE]) {
        await openBook(page, b, vp);
        if (M("VV9-1")) await page.evaluate(() => { const u = document.querySelector('[data-vv2="page"] [data-vv2="under"]'); const s = document.createElement("section"); s.setAttribute("data-vv8", "composer"); u?.prepend(s); });
        L1.check(`${b}: no Making changes card`, (await page.locator(vis('[data-vv8="composer"], .v8-cmp')).count()) === 0, "");
        if (b === EARLY) await shot(page, `11-just-started-${vp.width}`);
      }
      L1.done(7);
    });
  });
}
const scrollTo0 = (page: Page) => page.evaluate((rs) => { const sc = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)?.closest<HTMLElement>(".wpg-scroll"); if (sc) sc.scrollTop = 0; }, ROOT).then(() => page.waitForTimeout(400));

/* ── the panel's journeys, at 1512 ── */
test.describe("VV9 journeys @ 1512", () => {
  const vp = VPS[0];

  test("VV9-2 New version from this", async ({ page }) => {
    await openBook(page, BOOK, vp);
    if (M("VV9-2")) await page.evaluate(() => window.addEventListener("click", (e) => {
      if (!(e.target as Element | null)?.closest('[data-vv8="ia-new"]')) return;
      e.stopImmediatePropagation(); e.preventDefault();
      document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv2="new"]')?.click();
    }, true));
    const L = new Ledger("VV9-2");
    const n = byId(id(1));
    L.check("the fixture: the version is not the one in use", n.id !== F[BOOK].inUse, "");
    await toView(page, col(n.id));
    await openPanel(page, `${col(n.id)} [data-vv8="ia-new"]`);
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
    await openPanel(page, vis('[data-vv2="new"]'));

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
    await openPanel(page, vis('[data-vv2="new"]'));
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
    await openPanel(page, vis('[data-vv2="new"]'));
    L.check("reopened on a clean draft", (await page.locator(`${PANEL} [data-vv9="name"]`).inputValue({ timeout: 3000 }).catch(() => "?")) === "", "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    L.check("Esc with nothing typed closes it at once", (await page.locator(PANEL).count()) === 0, "");
    L.done(6);
  });

  test("VV9-4 save", async ({ page }) => {
    await openBook(page, BOOK, vp);
    const L = new Ledger("VV9-4");
    const before = emu("ms", BOOK);
    await openPanel(page, vis('[data-vv2="new"]'));
    await page.locator(`${PANEL} [data-vv9="name"]`).fill("Shorter middle");
    await page.locator(`${PANEL} [data-vv9="name"]`).press("Enter");
    await page.locator(`${PANEL} [data-vv9="ch"]`).fill("Cut chapter nine"); await page.keyboard.press("Enter");
    if (M("VV9-4")) await page.evaluate(() => { const no = function () {}; Element.prototype.scrollTo = no; Element.prototype.scrollBy = no; Element.prototype.scrollIntoView = no; });
    await page.keyboard.press("Enter"); // the empty field saves, now it is valid
    await expect(page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]'))).toHaveCount(live().length + 1, { timeout: 15_000 });
    await page.waitForTimeout(1600);
    await shot(page, "08-saved-1512");
    const ms = JSON.parse(emu("ms", BOOK));
    const nv = ms.bookVersions.find((x: { name: string }) => x.name === "Shorter middle");
    L.check("stored, from the version in use, with its change", nv?.parentId === F[BOOK].inUse && nv?.changes?.join() === "Cut chapter nine", JSON.stringify(nv));
    L.check("the panel closed", (await page.locator(PANEL).count()) === 0, "");
    const c = nv ? await colBox(page, nv.id) : null;
    L.check("its column is selected", !!c?.sel, JSON.stringify(c));
    L.check("its column is in the viewport, sideways and on the page", !!c?.inBox && !!c?.inPage, JSON.stringify(c));
    L.check("the SAVED postmark is on it", !!c?.post && /saved/i.test(c.postText), c?.postText ?? "");
    const a = await active(page);
    L.check('the cursor is in its "Add a change"', a.vv8 === "add-in" && a.col === nv?.id, JSON.stringify(a));
    L.check('the toast: "Shorter middle saved."', (await toastText(page)).includes("Shorter middle saved."), await toastText(page));
    await toastUndo(page);
    const end = emu("ms", BOOK);
    L.check("Undo removes the version (the snapshot is back)", end === before, end === before ? "equal" : "differs");
    await expect(page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]'))).toHaveCount(live().length, { timeout: 15_000 }).catch(() => {});
    L.check("and its column", (await page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]')).count()) === live().length, "");
    L.done(9);
  });
});

/* ── day one, at both widths ── */
for (const vp of VPS) {
  test.describe(`VV9 day one @ ${vp.width}`, () => {
    test("VV9-9 the first card, the steps and the example", async ({ page }) => {
      await openBook(page, PRE, vp);
      await shot(page, `09-day-one-${vp.width}`);
      if (M("VV9-9")) await page.evaluate(() => document.querySelector('[data-vv9="example-in"]')?.removeAttribute("inert"));
      const L = new Ledger(`VV9-9-${vp.width}`);
      const before = emu("ms", PRE);
      const tops = await Promise.all(['[data-vv9="first-card"]', '[data-vv7="day-one"]', '[data-vv9="example"]'].map((s) => rect(page, vis(s))));
      L.check("header → the first card → the steps → the example", tops.every(Boolean) && tops[0]!.bottom <= tops[1]!.top + 1 && tops[1]!.bottom <= tops[2]!.top + 1, tops.map((t) => t?.top.toFixed(0)).join(" < "));
      const fc = (await page.locator(vis('[data-vv9="first-card"]')).innerText()).replace(/\s+/g, " ");
      L.check('the card: "Create your first version", its line, "+ New version"', fc.includes("Create your first version") && fc.includes("Save a new version of your manuscript here.") && fc.includes("+ New version"), fc);
      L.check('the steps: "Save a version." "Pick it when you log a query." "See which version lands."', /Save a version\.[\s\S]*Pick it when you log a query\.[\s\S]*See which version lands\./.test(await page.locator(vis('[data-vv7="day-one"]')).innerText()), "");
      const ex = page.locator(vis('[data-vv9="example"]'));
      L.check('the example heading: "Tweak it. Send it. See what lands."', (await ex.locator("h2").innerText()).trim() === "Tweak it. Send it. See what lands.", "");
      const exText = await page.locator(vis('[data-vv9="example-in"]')).evaluate((e) => (e as HTMLElement).textContent ?? "");
      const title = JSON.parse(before).title as string;
      L.check('the example shows "The Glass Orchard", not the writer\'s title', exText.includes("The Glass Orchard") && exText.includes("An example manuscript") && !exText.includes(title), title);
      L.check('three example columns: "Original" 1 of 14, "Wedding first" 3 of 12, "Shorter first chapter" 3 of 9',
        (await page.locator(vis('[data-vv9="example-in"] [data-vv8="col-fig"]')).allInnerTexts()).map((s) => s.replace(/\s+/g, " ")).join("|") === "1 of 14 asked for more|3 of 12 asked for more|3 of 9 asked for more", "");
      L.check("the example has no count, arrows, tree or timeline", (await page.locator(vis('[data-vv9="example-in"] [data-vv8="ws-nav"]')).count()) === 0 && (await page.locator(vis('[data-vv7="tree"], [data-vv8="tree-sec"], [data-vv8="tl-sec"]')).count()) === 0, "");
      const exin = await page.locator(vis('[data-vv9="example-in"]')).evaluate((e) => ({ inert: e.hasAttribute("inert"), hidden: e.getAttribute("aria-hidden"), pe: getComputedStyle(e).pointerEvents, colH: e.querySelector<HTMLElement>('[data-vv8="col"]')!.getBoundingClientRect().height, mask: getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage }));
      L.check("inert, hidden from assistive tech, no pointer events", exin.inert && exin.hidden === "true" && exin.pe === "none", JSON.stringify(exin));
      L.check("columns 720 tall, masked 66% → 98%", Math.abs(exin.colH - 720) <= 1 && /66%/.test(exin.mask) && /98%/.test(exin.mask), JSON.stringify(exin));
      /* Tab through the whole page: never inside the example */
      await page.locator(vis('[data-vv9="first-new"]')).focus();
      let inside = 0, steps = 0;
      for (; steps < 60; steps++) { await page.keyboard.press("Tab"); if ((await active(page)).inEx) inside++; }
      L.check(`Tab (${steps} presses) never lands inside the example`, inside === 0, String(inside));
      /* clicks change nothing and write nothing */
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await toView(page, vis('[data-vv9="example-in"]'));
      await shot(page, `09b-day-one-example-${vp.width}`);
      for (const s of ['[data-vv8="tile-sel"]', '[data-vv8="ia-new"]', '[data-vv10="add-open"]', '[data-vv8="qrow"]']) {
        const r = await rect(page, vis(`[data-vv9="example-in"] ${s}`));
        if (r) await page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
        await page.waitForTimeout(300);
      }
      const after = await page.locator(vis('[data-vv9="example-in"] [data-vv8="col"][data-selected="true"]')).evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.id));
      L.check("clicks: the example's selection unchanged", after.join() === "ex-v3", after.join());
      L.check("clicks: no panel, no popover, focus not inside", (await page.locator(`${PANEL}, [data-ql5="swap-pop"]`).count()) === 0 && !(await active(page)).inEx, "");
      L.check("clicks: nothing written", emu("ms", PRE) === before, "");
      L.done(13);
    });
  });
}

test("VV9-10 the first save removes the example", async ({ page }) => {
  const vp = VPS[0];
  await openBook(page, PRE, vp);
  const L = new Ledger("VV9-10");
  const before = emu("ms", PRE);
  L.check("day one shows the example", (await page.locator(vis('[data-vv9="example"]')).count()) === 1, "");
  await openPanel(page, vis('[data-vv9="first-new"]'));
  const head = (await page.locator(`${PANEL} [data-vv7j="head"]`).innerText()).replace(/\s+/g, " ");
  L.check('the panel: "Create your first version"', head.includes("Create your first version Save a new version of your manuscript here."), head);
  L.check("no Started from and no switch on the first save", (await page.locator(`${PANEL} [data-vv9="from"], ${PANEL} [data-vv9="use"]`).count()) === 0, "");
  L.check("the earlier-queries note", (await page.locator(`${PANEL} [data-vv9="first-note"]`).count()) === 1, "");
  await shot(page, "10-day-one-panel-1512");
  if (M("VV9-10")) await page.evaluate(() => {
    const ex = document.querySelector('[data-vv9="example"]')!.cloneNode(true) as HTMLElement;
    new MutationObserver(() => { const u = document.querySelector('[data-vv2="page"] [data-vv2="under"]'); if (u && !u.querySelector('[data-vv9="example"]')) u.append(ex); }).observe(document.body, { childList: true, subtree: true });
  });
  await page.locator(`${PANEL} [data-vv9="name"]`).fill("Opening rewritten");
  await page.locator(`${PANEL} [data-vv9="ch"]`).fill("New first chapter"); await page.keyboard.press("Enter");
  await page.locator(`${PANEL} [data-vv9="save"]`).click();
  await expect(page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]'))).toHaveCount(2, { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(1500);
  L.check("saved: Original and the new version", (await page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]')).count()) === 2, "");
  L.check("the example is gone", (await page.locator(vis('[data-vv9="example"]')).count()) === 0, "");
  L.check("so is the first card", (await page.locator(vis('[data-vv9="first-card"]')).count()) === 0, "");
  await toastUndo(page);
  L.check("Undo restores the manuscript", emu("ms", PRE) === before, "");
  await page.locator(vis('[data-vv9="example"]')).waitFor({ timeout: 10_000 }).catch(() => {});
  L.check("and day one with its example", (await page.locator(vis('[data-vv9="example"]')).count()) === 1, "");
  L.done(9);
});
