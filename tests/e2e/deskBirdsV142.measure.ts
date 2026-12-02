/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4.2 — the offer in ink, slim pile lines, the soft "!", undated gone quiet, bars after a nudge,
 * "Expect reply by" and the hawk's counts. Each reading is taken at the opening view and at a close zoom.
 *   V142-1 offer: inside its date the sheen and white words on ink (contrast ≥ 4.5:1); past it the pinstripe, the white "!",
 *          nothing right of today · V142-2 pile lines: 24px each, headings' total height · V142-3 every "!" and its pile ·
 *   V142-4 undated gone quiet: no tail, nothing past today, no "!" · V142-5 nudged: nudge date(s), new date, pile, words,
 *   tooltip between the nudge and the date · V142-6 no "They reply by", the hawk's first line beside the panel's counts.
 * Emulator (the seeded campaign "v142": v1.4.1's 33 plus an offer past its date and a query nudged twice):
 *   npm run e2e:emu -- tests/e2e/deskBirdsV142.measure.ts --project measure
 * Live dev, read-only, on the harness account: V142_LIVE=1 ALLOW_LIVE_FIRESTORE=1 SA_E2E_BASE_URL=dev npm run e2e -- (the same file)
 * V142_REPORT=1 measures and asserts nothing (the "before", on v1.4.1). V142_DIR names the folder.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { liftMotionSuppression, openRoute } from "./measure";
import { dbw14Account } from "./dbw14Account";

const LIVE = process.env.V142_LIVE === "1", REPORT = process.env.V142_REPORT === "1";
const DIR = process.env.V142_DIR ?? `reports/desktop-birds-eye-world-v1-4-2/${LIVE ? "live" : "emulator"}`;
const A = LIVE ? null : dbw14Account();
test.beforeAll(async () => { mkdirSync(DIR, { recursive: true }); await A?.start(); });
test.afterAll(async () => { await A?.stop(); });

const openList = async (page: Page, vp: { width: number; height: number }) => {
  if (A) return A.list(page, "v142", vp);
  await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.setItem("qh.qc.view150", "list"); for (const x of ["qh.qc.view", "qh.qc.view.v2", "dbw1.folded"]) localStorage.removeItem(x); } catch { /* */ } });
  await openRoute(page, "/queries", vp);
  await page.locator("[data-qc172='row'], [data-qc153='fold']").first().waitFor({ timeout: 40_000 });
  await page.waitForTimeout(4000);
};
const toBirds = async (page: Page) => { await page.locator('[data-qc153="bar"] button[data-v="birds"]').click(); await page.locator('[data-dbw="sheet"][data-tw]').waitFor(); await page.waitForTimeout(1400); };
const unfold = async (page: Page) => { for (let i = 0; i < 4 && (await page.locator('[data-qld="show"]').count()); i++) { await page.locator('[data-qld="show"]').first().click(); await page.waitForTimeout(300); } };
/* the closed heading opens folded from v1.4.2: unfold it so every row is read */
const openClosed = async (page: Page) => { const f = page.locator('[data-dbw="group"][data-g="closed"][data-folded="1"] [data-dbw="fold"]'); if (await f.count()) { await f.evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(300); } };

/** every row of the sheet, read as drawn: its pieces, marks, "!", words, in days from today */
const readRows = (page: Page) => page.evaluate(() => {
  const sheet = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!, d = sheet.dataset, tx = +d.tx!, ppd = +d.ppd!;
  const day = (x: number) => +((x - tx) / ppd).toFixed(2);
  const lum = (c: string) => { const m = c.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
  return [...document.querySelectorAll<HTMLElement>('[data-dbw="row"]')].map((r) => {
    const tr = r.querySelector<HTMLElement>('[data-dbw="track"]')!, tl = tr.getBoundingClientRect().left;
    const bars = [...tr.querySelectorAll<HTMLElement>('[data-dbw="bar"]')].map((b) => { const bb = b.getBoundingClientRect(); return { k: b.dataset.k ?? "", st: b.dataset.st ?? "", ink: b.dataset.ink === "1", sheen: b.classList.contains("sh"), sheenAnim: getComputedStyle(b, "::after").animationName, a: day(bb.left - tl), b: day(bb.right - tl), bg: getComputedStyle(b).backgroundColor, bgi: getComputedStyle(b).backgroundImage.slice(0, 60) }; });
    const bang = tr.querySelector<HTMLElement>('[data-dbw="due-mark"]');
    const bs = bang ? getComputedStyle(bang) : null;
    const w = tr.querySelector<HTMLElement>('[data-dbw="words"]');
    const ws = w ? getComputedStyle(w) : null;
    const inkBar = bars.find((b) => b.ink && b.k === "stage");
    return {
      id: r.dataset.id!, g: r.dataset.g!, due: r.dataset.due ?? "", name: r.querySelector('[data-dbw="who"] b')?.textContent ?? "",
      bars, right: bars.length ? Math.max(...bars.map((b) => b.b)) : null, tail: !!tr.querySelector('[data-dbw="ndt"]'),
      bang: bang ? { kind: bang.dataset.bang ?? (bang.className.includes("soft") ? "soft" : bang.className.includes("inv") ? "inv" : "navy"), bg: bs!.backgroundColor, fg: bs!.color, ring: bs!.boxShadow, day: day(bang.getBoundingClientRect().left + bang.getBoundingClientRect().width / 2 - tl) } : null,
      nudges: [...tr.querySelectorAll<HTMLElement>('[data-dbw="evmark"][data-k="nudge"]')].map((m) => +m.dataset.day!),
      words: w ? { t: w.textContent ?? "", out: w.dataset.out ?? "", inv: w.classList.contains("inv"), color: ws!.color, shadow: ws!.textShadow, contrast: inkBar && w.dataset.out === "in" ? +(((Math.max(lum(ws!.color), lum(inkBar.bg)) + 0.05) / (Math.min(lum(ws!.color), lum(inkBar.bg)) + 0.05)).toFixed(2)) : null } : null,
    };
  });
});
const heads = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-dbw="group"], [data-dbw="pile"]')].map((g) => ({ kind: g.dataset.dbw!, k: g.dataset.g!, h: +g.getBoundingClientRect().height.toFixed(2), text: (g.textContent ?? "").trim(), n: +g.dataset.n! })));
const panel = (page: Page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>(".qs172-rb[data-k]")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => [b.dataset.k!, Number(b.querySelector("em")?.textContent)])));

for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) test(`v1.4.2 at ${vp.width}`, async ({ page }) => {
  test.setTimeout(400_000); page.setDefaultTimeout(40_000);
  const D: Record<string, unknown> = {}, red: string[] = [], errs: string[] = []; let n = 0;
  page.on("pageerror", (e) => errs.push(String(e)));
  const check = (what: string, ok: boolean, d: unknown = "") => { n++; if (!ok) red.push(`${what} — ${JSON.stringify(d)?.slice(0, 500)}`); };
  const shot = (k: string) => page.screenshot({ path: `${DIR}/${k}-${vp.width}.png` });
  /* a row as seen: the page cropped to the part of the row inside the sheet (the row is the whole track wide), scrolled down
     to it without moving the view sideways */
  const rowShot = async (id: string, k: string) => {
    const clip = await page.evaluate((rid) => {
      const r = document.querySelector<HTMLElement>(`[data-dbw="row"][data-id="${rid}"]`)!, sc = document.querySelector<HTMLElement>('[data-dbw="scroll"]')!;
      /* the page first, so the sheet's top sits 120px down; then the sheet, so the row is in the middle of what shows */
      const port = sc.closest<HTMLElement>(".wpg-scroll"); if (port) port.scrollTop += sc.getBoundingClientRect().top - 120;
      const vis = Math.min(sc.clientHeight, innerHeight - sc.getBoundingClientRect().top);
      sc.scrollTop = Math.max(0, r.offsetTop - vis / 2);
      const a = r.getBoundingClientRect(), b = sc.getBoundingClientRect(), top = Math.max(a.top, b.top, 0), bot = Math.min(a.bottom, b.bottom, innerHeight);
      return { x: b.left, y: Math.max(0, top - 6), width: sc.clientWidth, height: bot - top + 12 };
    }, id);
    await page.waitForTimeout(250);
    if (clip.height > 12) await page.screenshot({ path: `${DIR}/${k}-${vp.width}.png`, clip });
  };

  await openList(page, vp); await unfold(page);
  const list = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-qc172="row"]')].map((r) => [r.dataset.id!, { pile: r.dataset.pile!, name: r.getAttribute("aria-label") ?? "", first: (r.querySelector(".qr170-n b")?.textContent ?? "").trim(), full: [...r.querySelectorAll(".qr170-n b, .qr170-n em")].map((e) => (e.textContent ?? "").trim()).join(" · ") }])));
  D.listN = Object.keys(list).length;
  /* the data flag: one agent twice, or one name in two piles */
  const byName = new Map<string, { id: string; pile: string; name: string }[]>();
  for (const [id, r] of Object.entries(list)) { const nm = r.name.split(",")[0].trim(); byName.set(nm, [...(byName.get(nm) ?? []), { id, pile: r.pile, name: r.name }]); }
  D.twice = [...byName.entries()].filter(([, xs]) => xs.length > 1).map(([nm, xs]) => ({ nm, xs }));
  check("V142-6 the List says no \"They reply by\"", Object.values(list).every((r) => !/they reply by/i.test(r.full)), Object.values(list).filter((r) => /they reply by/i.test(r.full)).slice(0, 3));
  await page.evaluate(() => { const p = document.querySelector<HTMLElement>('[data-qc151="page"]')?.closest<HTMLElement>(".wpg-scroll"); if (p) p.scrollTop = 0; });
  await toBirds(page);
  /* the harness's own motion suppression (openRoute) would read every animation as "none": the sheen is measured as the page draws it */
  await liftMotionSuppression(page);
  D.closedFolded = await page.locator('[data-dbw="group"][data-g="closed"]').getAttribute("data-folded");
  await openClosed(page);
  await shot("opening");
  const P = await panel(page); D.panel = P;

  const read = async (tag: string) => {
    const rows = await readRows(page), out: Record<string, unknown> = {}; (D[tag] = out);
    const pileOf = (id: string) => list[id]?.pile ?? "";
    /* V142-1 the offer */
    /* the populations come from the List (its pile and its line), so the "before" finds them too */
    const offers = rows.filter((r) => pileOf(r.id) === "offer" || r.bars.some((b) => b.ink));
    out.offers = offers.map((r) => ({ id: r.id, name: r.name, pile: pileOf(r.id), due: r.due, kinds: r.bars.map((b) => `${b.k}${b.sheen ? "+sheen" : ""}`), right: r.right, bang: r.bang, words: r.words }));
    for (const r of offers) {
      const past = r.due !== "" && Number(r.due) < 0;
      if (!past) check(`V142-1 ${tag} ${r.name}: inside its date, the sheen runs over the ink`, r.bars.some((b) => b.ink && b.sheen && (b.sheenAnim === "dbw-sheen" || REPORT)), r.bars);
      else {
        check(`V142-1 ${tag} ${r.name}: past its date, the pinstripe to today and the white "!" at the date`, r.bars.some((b) => b.k === "opast" && /repeating-linear-gradient/.test(b.bgi)) && r.bang?.kind === "inv" && /255, 255, 255/.test(r.bang.bg) && Math.abs(r.bang.day - Number(r.due)) <= 0.6, { bars: r.bars, bang: r.bang });
        check(`V142-1 ${tag} ${r.name}: nothing right of today`, (r.right ?? 0) <= 0.3, r.right);
        check(`V142-1 ${tag} ${r.name}: no sheen past the date`, !r.bars.some((b) => b.sheen), r.bars);
      }
      if (r.words?.out === "in") check(`V142-1 ${tag} ${r.name}: white words on the ink, no halo, ≥ 4.5:1`, /255, 255, 255/.test(r.words.color) && r.words.shadow === "none" && (r.words.contrast ?? 0) >= 4.5, r.words);
      else check(`V142-1 ${tag} ${r.name}: words beside the ink are body colour`, !!r.words && !/255, 255, 255/.test(r.words.color), r.words);
    }
    /* V142-3 every "!" and its pile */
    const bangs = rows.filter((r) => r.bang).map((r) => ({ id: r.id, name: r.name, pile: pileOf(r.id), over: -Number(r.due), kind: r.bang!.kind, list: list[r.id]?.full }));
    out.bangs = bangs;
    for (const b of bangs) {
      const want = b.pile === "window" ? "soft" : b.pile === "offer" ? "inv" : "navy";
      check(`V142-3 ${tag} ${b.name} (${b.pile}): the "!" is ${want}`, b.kind === want, b);
    }
    check(`V142-3 ${tag}: every 1–13 days over in No action needed has the soft "!"`, rows.filter((r) => pileOf(r.id) === "window" && r.due !== "" && Number(r.due) < 0 && !rows.find((x) => x.id === r.id)?.nudges.length).every((r) => r.bang?.kind === "soft"), "");
    /* V142-4 undated gone quiet */
    const und = rows.filter((r) => pileOf(r.id) === "close" && r.due === "");
    out.undatedQuiet = und.map((r) => ({ id: r.id, name: r.name, kinds: r.bars.map((b) => `${b.k} ${b.a}→${b.b}`), tail: r.tail, bang: r.bang, right: r.right, words: r.words?.t }));
    for (const r of und) check(`V142-4 ${tag} ${r.name}: gone quiet — no tail, nothing past today, no "!"`, !r.tail && !r.bang && (r.right ?? 1) <= 0.3 && r.bars.some((b) => b.k === "quiet"), out.undatedQuiet);
    /* V142-5 nudged */
    const nud = rows.filter((r) => r.nudges.length || /nudged \d/.test(list[r.id]?.full ?? ""));
    out.nudged = nud.map((r) => ({ id: r.id, name: r.name, pile: pileOf(r.id), nudges: r.nudges, words: r.words?.t, list: list[r.id]?.full, kinds: r.bars.map((b) => `${b.k} ${b.a}→${b.b}`), bang: r.bang }));
    for (const r of nud.filter((x) => x.nudges.length || !REPORT)) {
      check(`V142-5 ${tag} ${r.name}: its nudge is marked on the bar`, r.nudges.length > 0, r.bars);
      if (!r.nudges.length) continue;
      const last = r.bars[r.bars.length - 1], ahead = r.bars.find((b) => b.k === "ahead");
      const said = /^Expect reply by (\d+ \w+)/.exec(r.words?.t ?? "")?.[1];
      if (ahead) check(`V142-5 ${tag} ${r.name}: the bar runs to the date its words give, and its pile is No action needed`, !!said && pileOf(r.id) === "window" && Math.abs(ahead.b - Math.round(ahead.b)) < 0.6, { ahead, said });
      /* the nudges that restart the bar (a solid stretch starts there): the ones the classifier counts. A logged nudge it does
         not count is marked and moves nothing (lib/deskBars `counted`) */
      const restarts = r.nudges.filter((n) => r.bars.some((b) => b.k === "stage" && Math.abs(b.a - n) < 0.6));
      (out.nudged as { id: string; restarts?: number[] }[]).find((x) => x.id === r.id)!.restarts = restarts;
      if (restarts.length) { const lastN = Math.max(...restarts);
        check(`V142-5 ${tag} ${r.name}: the hatch before the nudge stops at it`, r.bars.filter((b) => b.k === "past" && b.a < lastN - 0.6).every((b) => b.b <= lastN + 0.6), r.bars); }
      check(`V142-5 ${tag} ${r.name}: the words are the List's`, r.words?.t === list[r.id]?.first, { w: r.words?.t, l: list[r.id]?.first });
      void last;
    }
    check(`V142-6 ${tag}: no bar says "They reply by"`, rows.every((r) => !/they reply by/i.test(r.words?.t ?? "")), "");
    return rows;
  };
  const rows = await read("opening");
  D.heads = await heads(page);
  const hs = D.heads as { kind: string; h: number }[];
  D.headTotal = { group: hs.filter((h) => h.kind === "group").reduce((t, h) => t + h.h, 0), pile: hs.filter((h) => h.kind === "pile").reduce((t, h) => t + h.h, 0), piles: hs.filter((h) => h.kind === "pile").length };
  if (!REPORT) {
    check("V142-2 each pile line is 24px", hs.filter((h) => h.kind === "pile").every((h) => Math.abs(h.h - 24) < 0.6), hs);
    check("V142-2 the pile lines, in the List's order", hs.filter((h) => h.kind === "pile").map((h) => (h as unknown as { k: string }).k).join() === ["offer", "req", "nodate", "nudge", "close"].filter((k) => (P[k] ?? 0) > 0).join(), hs);
    check("V142-2 a pile line has no fold", (await page.locator('[data-dbw="pile"] button').count()) === 0);
    check("V142-2 Closed opens folded", D.closedFolded === "1", D.closedFolded);
  }
  /* element shots: an offer, the pile lines, a nudged row, an undated quiet row */
  const pick = (f: (r: (typeof rows)[number]) => boolean) => rows.find(f)?.id;
  const shots: Record<string, string | undefined> = {
    "offer-in": pick((r) => list[r.id]?.pile === "offer" && !(r.due !== "" && Number(r.due) < 0)), "offer-past": pick((r) => list[r.id]?.pile === "offer" && r.due !== "" && Number(r.due) < 0),
    nudged: pick((r) => r.nudges.length > 0 || /nudged \d/.test(list[r.id]?.full ?? "")), "undated-quiet": pick((r) => list[r.id]?.pile === "close" && r.due === ""), "soft-bang": pick((r) => list[r.id]?.pile === "window" && !!r.bang), "navy-bang": pick((r) => list[r.id]?.pile === "nudge" && !!r.bang),
  };
  D.shots = shots;
  for (const [k, id] of Object.entries(shots)) if (id) await rowShot(id, `row-${k}`);
  await page.evaluate(() => { document.querySelector<HTMLElement>('[data-dbw="scroll"]')!.scrollTop = 0; }); await page.waitForTimeout(200);
  await page.locator('[data-dbw="sheet"]').screenshot({ path: `${DIR}/piles-${vp.width}.png` });
  /* V142-5 the tooltip on a day between the nudge and the new date */
  const tips: unknown[] = []; D.tips = tips;
  for (const r of rows.filter((x) => x.nudges.length)) {
    const restarts = r.nudges.filter((n) => r.bars.some((b) => b.k === "stage" && Math.abs(b.a - n) < 0.6));
    if (!restarts.length) continue;
    const lastN = Math.max(...restarts), solid = r.bars.find((b) => b.k === "stage" && Math.abs(b.a - lastN) < 0.6)!, ahead = r.bars.find((b) => b.k === "ahead"), end = ahead ? ahead.b : solid.b;
    if (end - lastN < 2) continue;
    const at = Math.min(-1, Math.round(lastN + 2));
    const R = `[data-dbw="row"][data-id="${r.id}"]`;
    await page.locator(R).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(250);
    /* the day in view first: a nudge months back is off the opening view */
    const x = await page.evaluate(([, day]) => { const s = document.querySelector<HTMLElement>('[data-dbw="sheet"]')!, sc = s.querySelector<HTMLElement>('[data-dbw="scroll"]')!, d = s.dataset, dx = +d.tx! + +day * +d.ppd!;
      if (dx < sc.scrollLeft + +d.nc! + 40 || dx > sc.scrollLeft + sc.clientWidth - 40) sc.scrollLeft = Math.max(0, dx - +d.nc! - (sc.clientWidth - +d.nc!) / 2);
      return sc.getBoundingClientRect().left + dx - sc.scrollLeft; }, [r.id, at] as const);
    await page.waitForTimeout(250);
    const bb = (await page.locator(`${R} [data-dbw="bar"]`).last().boundingBox())!;
    await page.mouse.move(x, bb.y + bb.height / 2); await page.waitForTimeout(350);
    const tip = await page.evaluate(() => document.querySelector('[data-dbw="tooltip"] i')?.textContent ?? null);
    tips.push({ id: r.id, name: r.name, day: at, tip });
    if (!REPORT) check(`V142-5 ${r.name}: the tooltip between the nudge and the new date says waiting`, /Waiting, expect reply by \d+ \w+/.test(tip ?? "") && !/Gone quiet/.test(tip ?? ""), { tip, at });
    await page.mouse.move(5, 5);
  }
  /* V142-6 the hawk's first line beside the panel's counts */
  await page.locator('[data-dbw="hawk"]').click(); await page.waitForTimeout(300);
  const hawk = await page.locator('[data-dbw="bubble"]').evaluate((b) => (b.firstChild?.textContent ?? "").trim());
  await page.keyboard.press("Escape");
  const need = (P.act ?? 0), off = P.offer ?? 0, req = P.req ?? 0, nd = P.nodate ?? 0, ch = (P.nudge ?? 0) + (P.close ?? 0);
  const parts = [off ? (off === 1 ? "an offer to answer" : `${off} offers to answer`) : "", req ? `${req} to send` : "", nd ? `${nd} to date` : "", ch ? `${ch} to nudge or close` : ""].filter(Boolean);
  const want = need ? `${need} need${need === 1 ? "s" : ""} you: ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0]}.` : "Nothing needs you right now.";
  D.hawk = { said: hawk, panel: { act: need, offer: off, req, nodate: nd, nudge: P.nudge ?? 0, close: P.close ?? 0 }, want };
  if (!REPORT) check("V142-6 the hawk's first line uses the panel's counts", hawk === want, D.hawk);
  /* the close zoom: every reading again */
  for (let i = 0; i < 11; i++) { await page.keyboard.press("Equal"); await page.waitForTimeout(160); }
  await page.locator('[data-dbw="to-today"]').click(); await page.waitForTimeout(800);
  await page.evaluate(() => { document.querySelector<HTMLElement>('[data-dbw="scroll"]')!.scrollTop = 0; });
  await shot("close"); await read("close");
  for (const [k, id] of Object.entries(shots)) if (id && ["offer-in", "offer-past", "nudged", "undated-quiet"].includes(k)) await rowShot(id, `row-${k}-close`);
  /* reduced motion: the sheen holds still */
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.waitForTimeout(200);
  const still = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".dbw-bar.sh")].map((b) => { const s = getComputedStyle(b, "::after"); return { anim: s.animationName, pos: s.backgroundPosition }; }));
  D.reduced = still;
  if (!REPORT) check("V142-1 reduced motion: the sheen holds still", still.every((s) => s.anim === "none"), still);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  check("no page errors", errs.length === 0, errs);
  writeFileSync(`${DIR}/${vp.width}.json`, JSON.stringify({ n, red, ...D }, null, 1));
  console.log(`V142 ${vp.width}: ${n} readings, ${red.length} red`); red.slice(0, 25).forEach((r) => console.log("  ✗ " + r));
  if (!REPORT) expect(red).toEqual([]);
});
