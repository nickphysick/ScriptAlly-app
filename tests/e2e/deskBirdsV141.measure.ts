/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4.1 — short words, the panel's piles, every visit on the opening view, "Reply was due".
 *   V141-1 the bar's words are the List's Next first line; tooltip both · V141-2 the piles and counts are the panel's, the band
 *   the header's, a filter shows its group alone · V141-3 the opening view, every visit · V141-4 "Reply was due"
 * Emulator (the seeded campaign "undated": qldFixture's 32 plus one with no dates): npm run e2e:emu -- tests/e2e/deskBirdsV141.measure.ts --project measure
 * Live dev, read-only, on the harness account: V141_LIVE=1 ALLOW_LIVE_FIRESTORE=1 SA_E2E_BASE_URL=dev npm run e2e -- (the same file)
 * V141_REPORT=1 measures and asserts nothing (the "before"). V141_DIR names the folder. The peer locks stay in deskBirdsV14.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { dbw14Account } from "./dbw14Account";

const LIVE = process.env.V141_LIVE === "1", REPORT = process.env.V141_REPORT === "1";
const DIR = process.env.V141_DIR ?? `reports/desktop-birds-eye-world-v1-4-1/${LIVE ? "live" : "emulator"}`;
const A = LIVE ? null : dbw14Account();
test.beforeAll(async () => { mkdirSync(DIR, { recursive: true }); await A?.start(); });
test.afterAll(async () => { await A?.stop(); });

const openList = async (page: Page, k: string, vp: { width: number; height: number }) => {
  if (A) return A.list(page, k, vp);
  await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.setItem("qh.qc.view150", "list"); for (const x of ["qh.qc.view", "qh.qc.view.v2", "dbw1.folded"]) localStorage.removeItem(x); } catch { /* */ } });
  await openRoute(page, "/queries", vp);
  await page.locator("[data-qc172='row'], [data-qc153='fold']").first().waitFor({ timeout: 40_000 });
  await page.waitForTimeout(4000);
};
const toBirds = async (page: Page) => { await page.locator('[data-qc153="bar"] button[data-v="birds"]').click(); await page.locator('[data-dbw="sheet"][data-tw]').waitFor(); await page.waitForTimeout(1400); };
const unfold = async (page: Page) => { for (let i = 0; i < 4 && (await page.locator('[data-qld="show"]').count()); i++) { await page.locator('[data-qld="show"]').first().click(); await page.waitForTimeout(300); } };
const span = (page: Page) => page.locator('[data-dbw="sheet"]').evaluate((s) => {
  const d = (s as HTMLElement).dataset, sc = s.querySelector<HTMLElement>('[data-dbw="scroll"]')!, w = sc.clientWidth - +d.nc!, at = +d.tx! - sc.scrollLeft - +d.nc!;
  return { z: +d.z!, days: +(w / +d.ppd!).toFixed(1), weeksBefore: +(at / +d.ppd! / 7).toFixed(1), weeksAfter: +((w - at) / +d.ppd! / 7).toFixed(1), todayAt: +(at / w).toFixed(3), scrolls: sc.scrollWidth > sc.clientWidth };
});
const words = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].map((r) => { const w = r.querySelector<HTMLElement>('[data-dbw="words"]'); return { id: r.dataset.id!, g: r.dataset.g!, t: w?.textContent ?? null, out: w?.dataset.out ?? "", nobar: w?.dataset.nobar ?? "", due: r.dataset.due ?? "" }; }));
const tally = (ws: { out: string }[]) => ({ in: ws.filter((w) => w.out === "in").length, before: ws.filter((w) => w.out === "before").length, after: ws.filter((w) => w.out === "after").length });
const counts = (page: Page) => page.evaluate(() => {
  const panel = Object.fromEntries([...document.querySelectorAll<HTMLElement>(".qs172-rb[data-k]")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => [b.dataset.k!, Number(b.querySelector("em")?.textContent)]));
  const heads = [...document.querySelectorAll<HTMLElement>('[data-dbw="group"], [data-dbw="pile"]')].map((g) => ({ kind: g.dataset.dbw, k: g.dataset.g!, label: (g.textContent ?? "").trim(), n: Number(g.dataset.n) }));
  const rows: Record<string, number> = {};
  for (const r of document.querySelectorAll<HTMLElement>('[data-dbw="row"]')) rows[r.dataset.g!] = (rows[r.dataset.g!] ?? 0) + 1;
  const h = [...document.querySelectorAll<HTMLElement>(".wpg-scroll h1, [data-qc1531='header'] h1, [data-qc1531='header']")].find((e) => e.getBoundingClientRect().width > 0 && /quer(y|ies) sent/.test(e.textContent ?? ""));
  return { panel, heads, rows, header: Number(/(\d+) quer/.exec(h?.textContent ?? "")?.[1]), band: Number(document.querySelector<HTMLElement>('[data-dbw="title"]')!.dataset.n) };
});
const away = async (page: Page) => { await page.evaluate(() => { history.pushState({}, "", "/dashboard"); dispatchEvent(new PopStateEvent("popstate")); }); await page.waitForTimeout(1500); };
const home = async (page: Page) => { await page.goBack(); await page.waitForTimeout(1800); };

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) test(`v1.4.1 at ${vp.width}`, async ({ page }) => {
  test.setTimeout(400_000); page.setDefaultTimeout(40_000);
  const D: Record<string, unknown> = {}, red: string[] = [], errs: string[] = []; let n = 0;
  page.on("pageerror", (e) => errs.push(String(e)));
  const check = (what: string, ok: boolean, d: unknown = "") => { n++; if (!ok) red.push(`${what} — ${JSON.stringify(d)?.slice(0, 400)}`); };
  const shot = (k: string) => page.screenshot({ path: `${DIR}/${k}-${vp.width}.png` });
  await openList(page, "undated", vp); await unfold(page);
  const list = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-qc172="row"]')].map((r) => [r.dataset.id!, { pile: r.dataset.pile!, name: r.getAttribute("aria-label") ?? "", first: (r.querySelector(".qr170-n b")?.textContent ?? "").trim(), full: [...r.querySelectorAll(".qr170-n b, .qr170-n em")].map((e) => (e.textContent ?? "").trim()).join(" · ") }])));
  await page.evaluate(() => { const p = document.querySelector<HTMLElement>('[data-qc151="page"]')?.closest<HTMLElement>(".wpg-scroll"); if (p) p.scrollTop = 0; });
  await toBirds(page);
  /* v1.4.2: Closed opens folded on every visit — open it so its rows are counted */
  const openClosed = async () => { const f = page.locator('[data-dbw="group"][data-g="closed"][data-folded="1"] [data-dbw="fold"]'); if (await f.count()) { await f.evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(300); } };
  await openClosed();
  /* V141-3 */
  const o = await span(page); D.opening = o; await shot("opening");
  check("V141-3 opens on 12 weeks, today at 72%", Math.abs(o.days - 84) <= 2 && Math.abs(o.todayAt - 0.72) <= 0.015, o);
  /* V141-1 */
  let ws = await words(page); D.words = { opening: tally(ws) };
  const same = (tag: string, xs: typeof ws) => check(`V141-1 ${tag}: every bar's words are the List's first line`, xs.length === Object.keys(list).length && xs.every((w) => w.t === list[w.id]?.first), xs.filter((w) => w.t !== list[w.id]?.first).slice(0, 4).map((w) => [w, list[w.id]]));
  same("opening", ws);
  /* V141-2 */
  const c = await counts(page); D.counts = c;
  for (const k of ["offer", "req", "nodate", "nudge", "close", "closed"]) check(`V141-2 ${k}: Birds-eye = panel`, c.panel[k] != null && (c.rows[k] ?? 0) === c.panel[k] && (c.heads.find((h) => h.k === k)?.n ?? 0) === c.panel[k], { panel: c.panel[k], rows: c.rows[k], head: c.heads.find((h) => h.k === k) });
  check("V141-2 needs action = panel", c.heads.find((h) => h.k === "act")?.n === c.panel.act, c);
  check("V141-2 no action needed = panel", c.heads.find((h) => h.k === "window")?.n === c.panel.wait && c.rows.window === c.panel.wait, c);
  check("V141-2 the headings, in order", c.heads.map((h) => h.k).join() === ["act", "offer", "req", "nodate", "nudge", "close", "window", "closed"].join(), c.heads);
  check("V141-2 the band says the header's count", c.header > 0 && c.band === c.header, { header: c.header, band: c.band });
  /* V141-4 */
  const grace = ws.filter((w) => list[w.id]?.pile === "window" && w.due !== "" && Number(w.due) < 0 && /over$/.test(list[w.id].full)).map((w) => ({ id: w.id, name: list[w.id].name, overBy: -Number(w.due), list: list[w.id].full, birds: w.t }));
  D.grace = grace;
  check("V141-4 1–13 days over reads \"Reply was due\" in both", (LIVE || grace.length >= 2) && grace.every((g) => /^Reply was due \d/.test(g.list) && /^Reply was due \d/.test(g.birds ?? "")), grace);
  check("V141-4 nothing else says it, and within the window says \"Expect reply by\"", Object.entries(list).every(([id, r]) => !/^Reply was due/.test(r.first) || grace.some((g) => g.id === id)), "");
  /* fit all, close */
  await page.keyboard.press("Digit0"); await page.waitForTimeout(500); ws = await words(page); (D.words as Record<string, unknown>).fit = tally(ws); D.fit = await span(page); same("fit", ws); await shot("fit");
  for (let i = 0; i < 11; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(180); }
  await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(800); ws = await words(page); (D.words as Record<string, unknown>).close = tally(ws); same("close", ws); await shot("close");
  /* V141-3 — another visit: the page left and come back to (it stays mounted); the List and back; a reload. After "See it all", a close zoom and the replay */
  const visits: Record<string, unknown> = {}; D.visits = visits;
  const reopen = async (tag: string) => { const s = await span(page); visits[tag] = s; check(`V141-3 ${tag}: opens on 12 weeks again`, Math.abs(s.days - 84) <= 2 && Math.abs(s.todayAt - 0.72) <= 0.015, s); };
  await away(page); await home(page); await reopen("close zoom, page left and back");
  await page.keyboard.press("Digit0"); await page.waitForTimeout(400); await away(page); await home(page); await reopen("fit all, page left and back"); await shot("reopened");
  await page.keyboard.press("Digit0"); await page.waitForTimeout(400); await page.locator('[data-qc153="bar"] button[data-v="list"]').click(); await page.waitForTimeout(500); await toBirds(page); await reopen("fit all, List and back");
  await page.locator('[data-dbw="more"]').click(); await page.locator('[data-dbw="replay"]').click(); await page.waitForTimeout(900); await away(page); await home(page); await reopen("mid-replay, page left and back");
  check("V141-3 no recap or replay line is left over", (await page.locator('[data-dbw="recap"], [data-dbw="replay-line"]').count()) === 0);
  await page.keyboard.press("Digit0"); await page.waitForTimeout(400); await page.reload(); await page.locator('[data-qc153="bar"] button[data-v="birds"]:visible').waitFor(); await page.waitForTimeout(LIVE ? 5000 : 2500); await toBirds(page); await reopen("fit all, reload");
  /* the stored zoom: none */
  check("V141-3 no zoom is stored", await page.evaluate(() => ![localStorage, sessionStorage].some((s) => Object.keys(s).some((k) => /dbw.*zoom/i.test(k)))));
  const save = () => { writeFileSync(`${DIR}/${vp.width}.json`, JSON.stringify({ n, red, ...D }, null, 1)); console.log(`V141 ${vp.width}: ${n} readings, ${red.length} red`); red.slice(0, 20).forEach((r) => console.log("  ✗ " + r)); };
  if (REPORT) { save(); return; }
  /* V141-1 — the tooltip and the card */
  const pick = ws.find((w) => list[w.id]?.pile === "nudge" && w.out === "in")?.id ?? ws.find((w) => list[w.id]?.full.includes(" · "))!.id;
  const R = `[data-dbw="row"][data-id="${pick}"]`;
  await page.locator(R).evaluate((r) => { const s = r.closest<HTMLElement>('[data-dbw="scroll"]')!; s.scrollTop = Math.max(0, (r as HTMLElement).offsetTop - 180); r.scrollIntoView({ block: "center", behavior: "instant" }); }); await page.waitForTimeout(400);
  const b = (await page.locator(`${R} [data-dbw="who"]`).boundingBox())!;
  await page.mouse.move(b.x + 110, b.y + b.height / 2); await page.waitForTimeout(400);
  const tip = await page.evaluate(() => document.querySelector('[data-dbw="tip-next"]')?.textContent ?? null); D.tip = { id: pick, tip, list: list[pick].full };
  check("V141-1 the tooltip carries both parts", tip === list[pick].full, D.tip); await shot("tooltip");
  /* the piles filter */
  await page.evaluate(() => { document.querySelector<HTMLElement>('[data-dbw="scroll"]')!.scrollTop = 0; });
  const flt: Record<string, unknown> = {}; D.filter = flt;
  for (const k of ["nudge", "wait", "closed"]) {
    await page.locator(`.qs172-rb[data-k="${k}"]:visible`).first().click(); await page.waitForTimeout(900); await openClosed();
    const f = await counts(page); flt[k] = { heads: f.heads, rows: f.rows };
    const g = k === "wait" ? "window" : k;
    check(`V141-2 filtered to ${k}: that group alone`, Object.keys(f.rows).join() === g && f.rows[g] === c.panel[k] && f.heads.length === (k === "nudge" ? 2 : 1), f);
    if (k === "nudge") { const s = await span(page); visits.filtered = s; check("V141-3 filtered: still 12 weeks", Math.abs(s.days - 84) <= 2, s); await shot("filtered"); }
    await page.locator(`.qs172-rb[data-k="${k}"]:visible`).first().click(); await page.waitForTimeout(700); await openClosed();
  }
  /* the sub-headings stick under Needs action and fold */
  await page.locator('[data-dbw="scroll"]').evaluate((s) => { s.scrollTop = s.querySelector<HTMLElement>('[data-dbw="pile"][data-g="close"]') ? s.querySelector<HTMLElement>('[data-dbw="pile"][data-g="close"]')!.offsetTop + 60 : 0; }); await page.waitForTimeout(300);
  const stuck = await page.evaluate(() => { const t = document.querySelector('[data-dbw="scroll"]')!.getBoundingClientRect().top, y = (q: string) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top - t) : null; }; return { act: y('[data-dbw="group"][data-g="act"]'), close: y('[data-dbw="pile"][data-g="close"]') }; });
  /* v1.4.2: a pile is a slim line that scrolls under the stuck Needs action heading (it no longer sticks of its own) */
  D.stuck = stuck; check("V141-2 Needs action sticks under the dates bar; its pile lines scroll under it", stuck.act === 32 && (stuck.close == null || stuck.close < 32), stuck); await shot("stuck");
  for (const k of ["closed", "act"]) { await page.locator(`[data-dbw="group"][data-g="${k}"] [data-dbw="fold"]`).click(); await page.waitForTimeout(250); }
  D.folded = await counts(page).then((x) => x.rows); check("V141-2 Needs action and Closed fold", Object.keys(D.folded as object).join() === "window", D.folded);
  if (A) {
    D.nobar = (await words(page)).length; const nb = list[Object.keys(list).find((i) => i.endsWith("-32"))!]; D.undated = nb;
    check("V141-2 the query with no dates is in the population", !!nb && nb.pile === "nodate", nb);
    await openList(page, "week", vp); await toBirds(page); const w = await span(page); D.week = w; await shot("week");
    check("V141-3 the 3-query campaign opens at fit all", w.z === 1 && !w.scrolls, w);
  }
  check("no page errors", errs.length === 0, errs);
  save();
  expect(red).toEqual([]);
});
