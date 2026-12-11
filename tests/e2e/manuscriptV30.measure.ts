/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MS30 — Manuscript v30 (design-refs/materials-four-tabs-v1, BRIEF-1) measured on the rendered page, on the emulator's
 * harness account:
 *   npm run e2e:emu -- tests/e2e/manuscriptV30.measure.ts --project=measure --workers=1
 * Unit halves: src/components/manuscripts/v30/msv30.test.tsx, src/lib/manuscriptV30.test.ts.
 *
 * One book for both views: tests/e2e/vv7Emu.mjs's vv7-ms (five live versions, one archived, four queries with no version
 * recorded — the notice). Its logline and elevator pitch are set for The book with tests/e2e/ms29Fixture.mjs and put back
 * in afterAll (every e2e:emu run imports the committed snapshot and exports nothing; this restores anyway).
 *
 * Readings go to reports/manuscript-v30/readings.json, screenshots to reports/manuscript-v30/shots/. Each lock is a
 * ledger row; a lock that cannot find its subject is red, never skipped.
 *   M1  the navy header's box is identical to the pixel on both views, and switching views leaves the same header
 *       element in place (no remount) at the same box
 *   M2  the header's top and left against another navy header's (Materials overview, /materials)
 *   M3  the two cards end level (bottoms within 1px) at 1288 and 1680; stacked at 1100
 *   M4  the notice bar is the workspace card's width (left and right within 1px)
 *   M5  no Versions tab in the tab strip; both addresses load their own view
 *   M6  Edit details opens the drawer from the Versions view, on the book's basics
 *   M7  Pro: an account without Versions (sa.dev.versionsFree) sees PRO on the segment and the lock card on the view
 *   M8  the slim sticky header shows once the Versions heading row has scrolled out, at the scroller's top, and hides again
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(600_000);
const DIR = "reports/manuscript-v30";
mkdirSync(`${DIR}/shots`, { recursive: true });

const BOOK = "vv7-ms";
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
const fx = (...a: string[]) => execFileSync("node", ["tests/e2e/ms29Fixture.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
const get = (id: string): Record<string, unknown> => JSON.parse(fx("--get", id));
const set = (id: string, v: Record<string, unknown>) => JSON.parse(fx("--set", id, JSON.stringify(v)));
const KEYS = ["logline", "elevatorPitch", "genre", "subGenres", "ageCategory", "wordCount"];
const BOOKFIELDS = {
  logline: "Murphy has twelve hours to get his father’s ashes across the Irish Sea before his sister finds out he took them.",
  elevatorPitch: "It’s a road trip with an urn. Murphy steals his father’s ashes on the morning of the funeral to scatter them where the old man actually wanted, and has one day, one ferry and one very determined sister between him and Holyhead. It’s funny until it isn’t, and it’s really about who gets to decide how someone is remembered.",
};

const W1100 = { width: 1100, height: 800 }, W1288 = { width: 1288, height: 860 }, W1680 = { width: 1680, height: 1000 };
const out: Record<string, unknown> = {};
const rows: { lock: string; ok: boolean; detail: string }[] = [];
const check = (lock: string, ok: unknown, detail: unknown) => { rows.push({ lock, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); };
const near = (a: number | null | undefined, b: number | null | undefined, tol = 1) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= tol;

let was: Record<string, unknown> = {};
test.beforeAll(() => {
  console.log(emu("seed"));
  was = get(BOOK);
  set(BOOK, BOOKFIELDS);
});
test.afterAll(() => {
  set(BOOK, Object.fromEntries(KEYS.map((k) => [k, k in was ? was[k] : "__delete__"])));
  writeFileSync(`${DIR}/readings.json`, JSON.stringify({ rows, out }, null, 1));
  for (const r of rows.filter((x) => !x.ok)) console.log(`  ✗ ${r.lock} — ${r.detail}`);
  console.log(`[MS30] ${rows.filter((r) => r.ok).length}/${rows.length} green`);
});

/* the visible page only: every workspace page stays mounted */
const PAGE = '[data-ms30="page"]';
async function open(page: Page, route: string, vp: { width: number; height: number }, free = false) {
  await page.addInitScript(([m, f]) => {
    try {
      localStorage.setItem("scriptally_active_manuscript_id", m);
      sessionStorage.setItem("sa.guide.autoOpened", "1");
      if (f) sessionStorage.setItem("sa.dev.versionsFree", "1"); else sessionStorage.removeItem("sa.dev.versionsFree");
    } catch { /* private */ }
  }, [BOOK, free ? "1" : ""] as const);
  await openRoute(page, route, vp);
  await page.locator(`${PAGE}:visible`).first().waitFor({ state: "visible", timeout: 60_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1200);
}
/** a box against the page scroller's content corner, at scroll 0 */
const boxOf = (page: Page, sel: string) => page.evaluate((s) => {
  const el = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0);
  if (!el) return null;
  const sc = el.closest<HTMLElement>(".wpg-scroll");
  if (sc) sc.scrollTop = 0;
  const r = el.getBoundingClientRect(), o = sc ? sc.getBoundingClientRect() : { top: 0, left: 0 };
  const q = (n: number) => Math.round(n * 10) / 10;
  return { top: q(r.top - o.top), left: q(r.left - o.left), right: q(r.right - o.left), bottom: q(r.bottom - o.top), width: q(r.width), height: q(r.height), vTop: q(r.top), vLeft: q(r.left) };
}, sel);
const HEADER = `${PAGE} [data-wsnh-page="manuscripts"]`;
const shot = (page: Page, name: string) => page.screenshot({ path: `${DIR}/shots/${name}.png` });

for (const vp of [W1288, W1680, W1100]) {
  test(`M1–M5 both views @${vp.width}`, async ({ page }) => {
    const k = `@${vp.width}`;
    /* The book, from its own address */
    await open(page, "/manuscripts", vp);
    const bookView = await page.locator(`${PAGE}:visible`).first().getAttribute("data-view");
    check(`M5 /manuscripts opens The book ${k}`, bookView === "book" && await page.locator(`${PAGE}:visible [data-ms30="book"]`).count() === 1, bookView);
    const hBook = await boxOf(page, HEADER);
    const swBook = await boxOf(page, `${PAGE} [data-ms30="switch"]`);
    check(`M1 header found ${k}`, !!hBook && !!swBook, { hBook, swBook });
    await shot(page, `book-${vp.width}`);

    /* M3 the cards */
    const pitch = await boxOf(page, `${PAGE} [data-ms30="pitch"]`), det = await boxOf(page, `${PAGE} [data-ms30="details"]`);
    out[`cards${k}`] = { pitch, det };
    if (vp.width === 1100) check(`M3 cards stack ${k}`, !!pitch && !!det && det.top >= pitch.bottom && near(det.left, pitch.left), { pitch, det });
    else check(`M3 cards end level ${k}`, !!pitch && !!det && near(pitch.bottom, det.bottom) && det.left > pitch.right, { pitchBottom: pitch?.bottom, detBottom: det?.bottom });
    if (vp.width !== 1100) {
      const bands = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-ms30="cards"] [data-ms30="band"]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => Math.round(e.getBoundingClientRect().bottom * 10) / 10));
      check(`M3 the two bands end level ${k}`, bands.length === 2 && near(bands[0], bands[1]), bands);
    }
    const lg = await boxOf(page, `${PAGE} [data-ms30="logline-text"]`);
    const lgFont = await page.locator(`${PAGE}:visible [data-ms30="logline-text"]`).first().evaluate((e) => { const c = getComputedStyle(e); return `${c.fontStyle} ${c.fontSize} ${c.fontFamily.split(",")[0]}`; }).catch(() => null);
    check(`M3 logline on the page, italic 38px ${k}`, !!lg && (vp.width < 900 || /^italic 38px/.test(lgFont ?? "")), lgFont);

    /* M5 no Versions tab */
    const tabs = await page.evaluate(() => {
      const sibs = [...document.querySelectorAll<HTMLElement>('[data-shell="tabs"] [data-tab]')].filter((e) => e.getBoundingClientRect().width > 0);
      return { ids: sibs.map((e) => e.getAttribute("data-tab")), labels: sibs.map((e) => (e.getAttribute("aria-label") ?? "") + "|" + (e.textContent ?? "").trim()),
        name: [...document.querySelectorAll<HTMLElement>('[data-page-name]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent) };
    });
    out[`tabs${k}`] = tabs;
    check(`M5 no Versions tab ${k}`, tabs.ids.includes("m-ms") && !tabs.ids.includes("m-ver") && !tabs.labels.some((l) => /\bVersions\b/.test(l)), tabs);

    /* M1 switch views by the segment: the same header element, the same box */
    await page.evaluate((s) => { const h = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0); if (h) (h as any).__ms30 = "kept"; }, HEADER);
    await page.locator(`${PAGE}:visible [data-ms30="seg"][data-v="versions"]`).click();
    await page.locator(`${PAGE}:visible[data-view="versions"] [data-vv14="head"]`).waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(800);
    const kept = await page.evaluate((s) => { const h = [...document.querySelectorAll<HTMLElement>(s)].find((e) => e.getBoundingClientRect().width > 0); return h ? (h as any).__ms30 ?? "remounted" : "missing"; }, HEADER);
    const hSw = await boxOf(page, HEADER), swSw = await boxOf(page, `${PAGE} [data-ms30="switch"]`);
    check(`M1 switching keeps the header element ${k}`, kept === "kept", kept);
    check(`M1 switching: header box identical ${k}`, JSON.stringify(hSw) === JSON.stringify(hBook), { hBook, hSw });
    check(`M1 switching: switch box identical ${k}`, JSON.stringify(swSw) === JSON.stringify(swBook), { swBook, swSw });
    check(`M5 the switch changes the address ${k}`, new URL(page.url()).pathname.endsWith("/manuscripts/versions") || page.url().includes("#/manuscripts/versions"), page.url());

    /* the Versions view from its own address */
    await page.goto("about:blank");
    await open(page, "/manuscripts/versions", vp);
    const vView = await page.locator(`${PAGE}:visible`).first().getAttribute("data-view");
    check(`M5 /manuscripts/versions opens Versions ${k}`, vView === "versions" && await page.locator(`${PAGE}:visible [data-vv2="page"]`).count() === 1, vView);
    await page.locator(`${PAGE}:visible [data-vv11="workspace"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForTimeout(600);
    const hVer = await boxOf(page, HEADER), swVer = await boxOf(page, `${PAGE} [data-ms30="switch"]`);
    out[`header${k}`] = { hBook, hVer, swBook, swVer };
    check(`M1 header box identical on both addresses ${k}`, !!hVer && JSON.stringify(hVer) === JSON.stringify(hBook), { hBook, hVer });
    check(`M1 switch box identical on both addresses ${k}`, !!swVer && JSON.stringify(swVer) === JSON.stringify(swBook), { swBook, swVer });
    const vhd = await page.locator(`${PAGE}:visible [data-vv14="head"]`).first().evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ").trim()).catch(() => null);
    check(`Versions heading row ${k}`, vhd === "Versions 5 New version", vhd);
    await shot(page, `versions-${vp.width}`);

    /* M4 the notice bar is the workspace card's width */
    const nq = await boxOf(page, `${PAGE} [data-vv8="notice"]`), ws = await boxOf(page, `${PAGE} [data-vv14="card-ws"]`);
    out[`notice${k}`] = { nq, ws };
    check(`M4 notice bar = workspace card width ${k}`, !!nq && !!ws && near(nq.left, ws.left) && near(nq.right, ws.right) && nq.bottom <= ws.top, { nq, ws });
    check(`M4 the Versions view spans the header's width ${k}`, !!ws && !!hVer && near(ws.left, hVer.left) && near(ws.right, hVer.right), { ws, hVer });
    check(`M4 hawk gone, both sections hidden ${k}`, await page.locator(`${PAGE}:visible :is([data-vv14="hawk"], [data-vv14="perf"], [data-vv14="batches"])`).count() === 0, "");

    /* M2 against another navy header: Materials overview */
    if (vp.width !== 1100) {
      await page.goto("about:blank");
      await openRoute(page, "/materials", vp);
      const other = await boxOf(page, '[data-wsnh-page="materials"]');
      out[`other${k}`] = other;
      /* in the window's frame: Materials overview's header does not sit in a `.wpg-scroll`, so the scroller frames differ */
      check(`M2 header top = Materials overview's ${k}`, !!other && !!hBook && near(other.vTop, hBook.vTop, 0.5), { ms: hBook?.vTop, materials: other?.vTop });
      check(`M2 header left = Materials overview's ${k}`, !!other && !!hBook && near(other.vLeft, hBook.vLeft, 0.5), { ms: hBook?.vLeft, materials: other?.vLeft });
      check(`M2 header width and height = Materials overview's ${k}`, !!other && !!hBook && near(other.width, hBook.width, 0.5) && near(other.height, hBook.height, 0.5), { ms: hBook, materials: other });
    }
  });
}

test("M6 Edit details opens the drawer from the Versions view @1288", async ({ page }) => {
  await open(page, "/manuscripts/versions", W1288);
  const btn = page.locator(`${PAGE}:visible[data-view="versions"] [data-ms29="edit-details"]`);
  check("M6 Edit details on the Versions view", await btn.count() === 1, await btn.count());
  await btn.click();
  const dr = page.locator('[data-hdr="ms-edit"].is-in');
  const opened = await dr.first().waitFor({ state: "visible", timeout: 10_000 }).then(() => true, () => false);
  const title = opened ? await page.locator('[data-hdr="ms-edit"].is-in input').first().inputValue().catch(() => null) : null;
  check("M6 the drawer opens, on the book's fields", opened && !!title, { opened, firstField: title });
  await shot(page, "versions-edit-drawer-1288");
  await page.keyboard.press("Escape");
  const closed = await expect(page.locator('[data-hdr="ms-edit"].is-in')).toHaveCount(0, { timeout: 10_000 }).then(() => true, () => false);
  check("M6 Escape closes it, still on the Versions view", closed && (await page.locator(`${PAGE}:visible`).first().getAttribute("data-view")) === "versions", closed);
});

test("M7 Pro: an account without Versions @1288", async ({ page }) => {
  await open(page, "/manuscripts", W1288, true);
  const seg = page.locator(`${PAGE}:visible [data-ms30="seg"][data-v="versions"]`);
  const pro = await seg.locator('[data-ms30="pro"]').count();
  const bookPro = await page.locator(`${PAGE}:visible [data-ms30="seg"][data-v="book"] [data-ms30="pro"]`).count();
  check("M7 PRO on the Versions segment only", pro === 1 && bookPro === 0, { pro, bookPro });
  await shot(page, "free-book-1288");
  await seg.click();
  await page.locator(`${PAGE}:visible[data-view="versions"]`).waitFor({ timeout: 30_000 });
  const lock = page.locator(`${PAGE}:visible [data-vv2="lock"]`);
  const shown = await lock.first().waitFor({ state: "visible", timeout: 15_000 }).then(() => true, () => false);
  const tier = await page.locator(`${PAGE}:visible [data-tier="free"]`).evaluateAll((es) => es.filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.className));
  const inert = await page.locator(`${PAGE}:visible [data-vv2="under"]`).first().getAttribute("inert").catch(() => null);
  const lockText = shown ? await lock.first().innerText() : "";
  out.free = { shown, tier, inert, lockText: lockText.replace(/\s+/g, " ").slice(0, 200) };
  check("M7 the Versions view is the lock card, its workspace inert", shown && tier.length >= 1 && inert !== null, out.free);
  await shot(page, "free-versions-1288");
});

for (const vp of [W1288, W1680]) {
  test(`M8 the slim sticky header @${vp.width}`, async ({ page }) => {
    await open(page, "/manuscripts/versions", vp);
    await page.locator(`${PAGE}:visible [data-vv11="workspace"]`).first().waitFor({ state: "visible", timeout: 30_000 });
    const at = (y: number) => page.evaluate(async (v) => {
      const head = [...document.querySelectorAll<HTMLElement>('[data-vv14="head"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const sc = head.closest<HTMLElement>(".wpg-scroll")!;
      sc.scrollTop = v; sc.dispatchEvent(new Event("scroll"));
      await new Promise((r) => setTimeout(r, 700));
      const slim = head.parentElement!.querySelector<HTMLElement>('[data-vv15="slim"]');
      const inner = slim?.querySelector<HTMLElement>(":scope > div")?.getBoundingClientRect();
      const s = sc.getBoundingClientRect(), h = head.getBoundingClientRect();
      return { y: sc.scrollTop, on: slim?.getAttribute("data-on") ?? "missing", barTop: inner ? Math.round(inner.top - s.top) : null, barH: inner ? Math.round(inner.height) : null,
        headBottom: Math.round(h.bottom - s.top), opacity: inner && slim ? getComputedStyle(slim.querySelector(":scope > div")!).opacity : null };
    }, y);
    const a0 = await at(0);
    const headTop = (await boxOf(page, `${PAGE} [data-vv14="head"]`))!;
    const past = await at(headTop.bottom + 80);
    await shot(page, `versions-slim-${vp.width}`);
    const back = await at(0);
    out[`slim@${vp.width}`] = { a0, past, back, headTop };
    check(`M8 slim hidden at the top @${vp.width}`, a0.on === "false", a0);
    check(`M8 slim shown, pinned at the scroller's top, once the heading row has gone @${vp.width}`, past.on === "true" && near(past.barTop, 0) && (past.barH ?? 0) > 0 && past.headBottom <= 52, past);
    check(`M8 slim hidden again back at the top @${vp.width}`, back.on === "false", back);
  });
}

test("ledger", () => {
  check("ledger: every lock read", rows.length >= 40, rows.length);
  expect(rows.filter((r) => !r.ok).map((r) => `${r.lock} — ${r.detail}`)).toEqual([]);
});
