/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7.1 (6 Dec) — the wider side margins and "The letter" tab fitted to the list. Measured on the BUILT
 * bundle (e2e:emu). Ref: design-refs/query-letters-v7-1. Fixture: the committed harness snapshot, unchanged
 * (seed-ms-1: Voice-led has nothing noted and nothing sent; Comps-forward has 33 queries). Nothing here writes.
 * The v7 locks still hold for Results (tests/e2e/queryLettersV7.measure.ts, QL7-R/O/B/HD).
 *
 *   npm run e2e:emu -- tests/e2e/queryLettersV71.measure.ts --project=measure --workers=1
 *
 * QL71_BASE=<dir>: the v7 baseline (recon.json, qc-<w>.png, phone-390.png, taken on v7's bundle).
 * ⚠️ M2's Versions case is RE-POINTED (Versions v11.1 ruling 3, 7 Dec): v11 redrew Versions and gave it the Materials
 * margins, so its baseline is now Versions v11 with the wider margins, COMMITTED in tests/e2e/fixtures/ql71-versions-v11
 * (edges.json, versions-<w>.png) and read on every run. QL71_VBASE_WRITE=1 re-takes it — on purpose only.
 * QL71_SHOTS=<dir>: the screenshots on both tabs. QL71_BREAK=all (or a comma list) breaks each lock on purpose.
 */
import { test, expect, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

const BASE = process.env.QL71_BASE ?? "";
const VBASE = "tests/e2e/fixtures/ql71-versions-v11";
const VWRITE = process.env.QL71_VBASE_WRITE === "1";
const SHOTS = process.env.QL71_SHOTS ?? "";
const BREAK = process.env.QL71_BREAK ?? "";
const MS = "seed-ms-1";
const QUIET = "seed-mat-ql3"; /* Voice-led: nothing noted, not sent */
const LONG = "seed-mat-ql2"; /* Comps-forward: 33 queries */
const SIZES = [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1288, height: 650 }, { width: 1100, height: 760 }, { width: 900, height: 700 }];

const BREAKS: Record<string, string> = {
  margins: ".mat-margins.mat-margins { padding-left: 32px !important; padding-right: 32px !important; }",
  others: ".qc151 { padding-left: 96px !important; padding-right: 96px !important; } .vv7 { padding-left: 96px !important; padding-right: 96px !important; }",
  natural: ".ql7p .ql6-dk.ql7-nat { height: 1400px !important; }", /* v7's window-tall card, put back */
  line: ".ql7p .ql7-rln .ql7-sbar > i { flex: 1 !important; }",
  band: '.ql7p .ql7-desk[data-tab="letter"] { margin-top: 200px !important; }',
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const BROKEN = keys.map((k) => BREAKS[k]).join("\n");

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(350);
  const v = page.viewportSize();
  await page.screenshot({ path: `${SHOTS}/${name}-${v?.width}x${v?.height}.png` });
}
async function openLetters(page: Page, size: { width: number; height: number }) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  /* the band lock's break: no frames, so nothing can hold the band (holdInPlace runs on requestAnimationFrame) */
  if (keys.includes("band")) await page.addInitScript(() => { (window as unknown as { requestAnimationFrame: (f: FrameRequestCallback) => number }).requestAnimationFrame = () => 0; });
  await openRoute(page, "/materials/letters", size);
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (BROKEN) await page.addStyleTag({ content: BROKEN });
  await page.waitForTimeout(500);
}
const P = (page: Page) => page.locator('[data-ql="page"]');
const selectLetter = async (page: Page, id: string) => { await P(page).locator(`[data-ql6="row"][data-id="${id}"]`).click(); await page.waitForTimeout(800); };
const setTab = async (page: Page, t: "letter" | "results") => { await P(page).locator(`[data-ql7="seg-b"][data-t="${t}"]`).click(); await page.waitForTimeout(500); };

/** an element's left and right distance from the sheet (the page's scroller) */
const edges = (page: Page, sel: string) => page.evaluate((s) => {
  const sp = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
  const e = [...document.querySelectorAll(s)].find((x) => (x as HTMLElement).getClientRects().length) as HTMLElement | undefined;
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { left: Math.round((r.left - sp.left) * 10) / 10, right: Math.round((sp.right - r.right) * 10) / 10, w: Math.round(r.width * 10) / 10, sheetW: Math.round(sp.width * 10) / 10 };
}, sel);

/* ══ M1 — the margins on Query letters ══ */
for (const size of SIZES) {
  test(`QL71-M the side margins at ${size.width}x${size.height}`, async ({ page }) => {
    await openLetters(page, size);
    const want = Math.min(96, Math.max(24, 0.075 * size.width));
    const blocks: Record<string, Awaited<ReturnType<typeof edges>>> = {};
    for (const [k, sel] of [["header", '[data-ql="page"] [data-mph="header"]'], ["card", '[data-ql="page"] [data-mex="card"]'], ["notice", '[data-ql="page"] [data-ql7="notice"]'], ["workspace", '[data-ql="page"] [data-ql6="workspace"]']] as const) {
      blocks[k] = await edges(page, sel);
    }
    console.log(`[QL71-M ${size.width}] rule ${want.toFixed(1)}`, JSON.stringify(blocks));
    const h = blocks.header!;
    expect(Object.values(blocks).filter(Boolean).length).toBe(4); /* the population: all four blocks on the page */
    expect(Math.abs(h.left - h.right)).toBeLessThanOrEqual(1);
    if (size.width >= 1280) { expect(h.left).toBeGreaterThanOrEqual(96 - 0.5); expect(h.right).toBeGreaterThanOrEqual(96 - 0.5); }
    else { expect(Math.abs(h.left - want)).toBeLessThanOrEqual(2); expect(Math.abs(h.right - want)).toBeLessThanOrEqual(2); }
    /* the content keeps its maximum width: 1596 where the sheet has room, so wider windows centre it */
    expect(h.w).toBeLessThanOrEqual(1596 + 0.5);
    if (h.sheetW - 2 * want >= 1596) expect(Math.abs(h.w - 1596)).toBeLessThanOrEqual(0.5);
    for (const b of Object.values(blocks)) { expect(Math.abs(b!.left - h.left)).toBeLessThanOrEqual(1); expect(Math.abs(b!.right - h.right)).toBeLessThanOrEqual(1); }
    await shot(page, "01-load");
  });
}

/* ══ M2 — the Query Centre and another Materials page (Versions) keep their baseline margins (Versions: v11's, ruling 3) ══ */
for (const size of SIZES.slice(0, 3)) {
  for (const [name, route, sel] of [["qc", "/queries", ".qc151"], ["versions", "/manuscripts/versions", ".vv7 > *"]] as const) {
    test(`QL71-M2 ${name} keeps its margins at ${size.width}`, async ({ page }) => {
      const v = name === "versions";
      test.skip(v, "retired by Versions v12: Versions' margins are now 160px on purpose (VV12-2 holds them)");
      test.skip(v ? !VWRITE && !existsSync(`${VBASE}/edges.json`) : !BASE, v ? "the committed Versions v11 baseline" : "QL71_BASE only");
      await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
      await openRoute(page, route, size);
      if (BROKEN) await page.addStyleTag({ content: BROKEN });
      await page.waitForTimeout(2500);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const e = await edges(page, sel);
      const sheetTop0 = await page.evaluate(() => Math.ceil(document.getElementById("app-stage-scroll")!.getBoundingClientRect().top));
      if (v && VWRITE) {
        mkdirSync(VBASE, { recursive: true });
        const f = `${VBASE}/edges.json`;
        const all = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
        all[`versions-${size.width}`] = e;
        writeFileSync(f, JSON.stringify(all, null, 1) + "\n");
        await page.screenshot({ path: `${VBASE}/versions-${size.width}.png`, clip: { x: 0, y: 0, width: size.width, height: Math.min(size.height, 640) } });
        console.log(`[QL71-M2 versions ${size.width}] baseline written`, JSON.stringify(e), `sheet top ${sheetTop0}`);
        return;
      }
      const base = JSON.parse(readFileSync(v ? `${VBASE}/edges.json` : `${BASE}/recon.json`, "utf8"))[`${name}-${size.width}`];
      /* a missing box falls back to the shared column, min(sheet − 64, 1596) centred (v7's recon.json had no Versions box;
         the committed v11 baseline has one at every width) */
      const want = base ?? (() => { const w = Math.min(e!.sheetW - 64, 1596); const m = (e!.sheetW - w) / 2; return { left: m, right: m, w }; })();
      console.log(`[QL71-M2 ${name} ${size.width}]`, JSON.stringify({ now: e, base: want }));
      expect(e).not.toBeNull();
      expect(Math.abs(e!.left - want.left)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(e!.right - want.right)).toBeLessThanOrEqual(0.5);
      const now = await page.screenshot({ clip: { x: 0, y: 0, width: size.width, height: Math.min(size.height, 640) } });
      /* the sheet only: the shell's bar above it carries live chrome (Versions' guide chip has a progress ring that
         differs run to run: 1,298 px at x 1350–1383, y 56–69 at 1920), and the bar is not the page's margin */
      const sheetTop = await page.evaluate(() => Math.ceil(document.getElementById("app-stage-scroll")!.getBoundingClientRect().top));
      const diff = await pxDiff(page, readFileSync(`${v ? VBASE : BASE}/${name}-${size.width}.png`), now, sheetTop);
      console.log(`[QL71-M2 ${name} ${size.width}] pixels`, JSON.stringify(diff));
      if (SHOTS && diff.px > 4) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/m2-${name}-${size.width}-now.png`, now); }
      expect(diff.size).toBe(true);
      expect(diff.px).toBeLessThanOrEqual(4); /* antialiasing between runs: a handful of faint pixels; a moved page is thousands */
    });
  }
}

async function pxDiff(page: Page, a: Buffer, b: Buffer, fromY = 0) {
  return page.evaluate(async ([x, y, y0]) => {
    const load = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [ia, ib] = await Promise.all([load(x as string), load(y as string)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { size: false, px: -1, of: 0, at: [] as string[] };
    const px = (i: HTMLImageElement) => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const da = px(ia), db = px(ib);
    let n = 0; const at: string[] = [];
    for (let i = (y0 as number) * ia.width * 4; i < da.length; i += 4) {
      const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      if (d > 24) { n++; if (at.length < 8) at.push(`${(i / 4) % ia.width},${Math.floor(i / 4 / ia.width)} Δ${d}`); }
    }
    return { size: true, px: n, of: da.length / 4, at };
  }, [`data:image/png;base64,${a.toString("base64")}`, `data:image/png;base64,${b.toString("base64")}`, fromY] as const);
}

/* ══ N — "The letter": the card as tall as its content, never shorter than the list; the list does not scroll ══ */
const letterBoxes = (page: Page) => page.evaluate(() => {
  const pg = document.querySelector('[data-ql="page"]')!;
  const desk = pg.querySelector('[data-ql7="desk"]') as HTMLElement;
  const tray = pg.querySelector('[data-ql6="tray"]') as HTMLElement;
  const dab = pg.querySelector('[data-ql7="letter-tab"]') as HTMLElement;
  const kids = [...dab.children].map((c) => c.getBoundingClientRect().bottom);
  const d = desk.getBoundingClientRect(), t = tray.getBoundingClientRect();
  return { card: d.height, cardBottom: d.bottom, list: t.height, listBottom: t.bottom, listScrolls: tray.scrollHeight > tray.clientHeight + 1, listOy: getComputedStyle(tray).overflowY,
    empty: d.bottom - Math.max(...kids), kids: kids.length, hasLine: !!dab.querySelector('[data-ql7="rln"]') };
});
for (const size of SIZES.slice(0, 4)) {
  test(`QL71-N The letter is its natural height, never shorter than the list, at ${size.width}x${size.height}`, async ({ page }) => {
    await openLetters(page, size);
    await selectLetter(page, QUIET);
    await setTab(page, "letter");
    await expect(P(page).locator('[data-ql6="includes"]')).toContainText("Nothing noted yet");
    let listTaller = 0, cardTaller = 0;
    /* the list as it comes, then taller (the retired letters folded open), so both cases are measured */
    for (const fold of [false, true]) {
      if (fold) { await P(page).locator('[data-ql6="retired-toggle"]').click(); await page.waitForTimeout(500); }
      const now = await letterBoxes(page);
      /* the card's own content height: the same card with the stretch off */
      const tag = await page.addStyleTag({ content: ".ql7p .ql6-dk.ql7-nat { align-items: start !important; }" });
      await page.waitForTimeout(150);
      const natural = await letterBoxes(page);
      await tag.evaluate((e) => (e as Element).remove());
      await page.waitForTimeout(150);
      const line = `[QL71-N ${size.width} ${fold ? "folded open" : "as it comes"}] ${JSON.stringify({ now, natural: { card: natural.card, list: natural.list, empty: natural.empty } })}`;
      console.log(line);
      expect(now.hasLine, line).toBe(true);
      expect(now.listScrolls, line).toBe(false);
      expect(now.listOy, line).not.toMatch(/auto|scroll/);
      /* the empty area is no taller than the list's lead over the card's content */
      expect(now.empty - natural.empty, line).toBeLessThanOrEqual(Math.max(0, natural.list - natural.card) + 2);
      if (size.width >= 1100) {
        if (natural.list > natural.card + 2) { listTaller++; expect(Math.abs(now.cardBottom - now.listBottom), line).toBeLessThanOrEqual(2); }
        else { cardTaller++; expect(Math.abs(now.card - natural.card), line).toBeLessThanOrEqual(1); }
      }
    }
    if (size.width >= 1100) expect(listTaller + cardTaller).toBe(2);
    console.log(`[QL71-N ${size.width}] list taller ${listTaller}, card taller ${cardTaller}`);
  });
}

/* ══ R — the results line: the hero's two numbers, the same bar in proportion, "See results →" switches the tab ══ */
for (const size of [SIZES[1], SIZES[2]]) {
  test(`QL71-R the results line agrees with the Results tab at ${size.width}`, async ({ page }) => {
    await openLetters(page, size);
    await selectLetter(page, LONG);
    await setTab(page, "letter");
    const ln = P(page).locator('[data-ql7="rln"]');
    const r = await ln.evaluate((e) => {
      const bar = e.querySelector('[data-ql7="rln-bar"]') as HTMLElement;
      const parts = [...bar.querySelectorAll('[data-ql7="rln-part"]')].map((i) => ({ k: i.getAttribute("data-k"), n: Number(i.getAttribute("data-n")), w: i.getBoundingClientRect().width }));
      return { stmt: (e.querySelector('[data-ql7="rln-stmt"]')?.textContent ?? "").trim(), parts, w: bar.getBoundingClientRect().width, gap: parseFloat(getComputedStyle(bar).columnGap) || 0,
        bg: getComputedStyle(e).backgroundColor, see: (e.querySelector('[data-ql7="see"]')?.textContent ?? "").trim() };
    });
    await P(page).locator('[data-ql7="see"]').click();
    await page.waitForTimeout(600);
    await expect(P(page).locator('[data-ql7="desk"]')).toHaveAttribute("data-tab", "results");
    const hero = await P(page).locator('[data-ql7="hero"]').evaluate((e) => ({ sent: Number(e.getAttribute("data-sent")), more: Number(e.getAttribute("data-more")), bg: getComputedStyle(e).backgroundColor,
      parts: [...e.querySelectorAll('[data-ql6="bar-part"]')].map((i) => `${i.getAttribute("data-k")}:${i.getAttribute("data-n")}`) }));
    console.log(`[QL71-R ${size.width}]`, JSON.stringify({ line: r, hero }));
    expect(hero.sent).toBeGreaterThan(0);
    expect(r.stmt).toBe(`${hero.more} of ${hero.sent} asked for more`);
    expect(r.see).toBe("See results →");
    expect(r.bg).toBe(hero.bg);
    expect(r.parts.map((p) => `${p.k}:${p.n}`)).toEqual(hero.parts);
    const total = r.parts.reduce((s, p) => s + p.n, 0);
    expect(total).toBe(hero.sent);
    const inner = r.w - r.gap * (r.parts.length - 1);
    for (const p of r.parts) expect(Math.abs(p.w - (inner * p.n) / total), p.k!).toBeLessThanOrEqual(1);
    /* nothing sent: "Not sent yet", the link, no bar */
    await selectLetter(page, QUIET);
    await setTab(page, "letter");
    await expect(ln.locator('[data-ql7="rln-stmt"]')).toHaveText("Not sent yet");
    await expect(ln.locator('[data-ql7="rln-bar"]')).toHaveCount(0);
    await expect(ln.locator('[data-ql7="see"]')).toHaveText("See results →");
  });
}

/* ══ B — switching tabs back and forth five times leaves the navy band where it was on screen ══ */
for (const size of [SIZES[1], SIZES[2]]) {
  test(`QL71-B the navy band holds its place through tab switches at ${size.width}`, async ({ page }) => {
    await openLetters(page, size);
    await selectLetter(page, LONG);
    /* the band a little way down the window, with the page scrolled */
    await page.evaluate(() => {
      const band = document.querySelector('[data-ql="page"] [data-ql7="band"]') as HTMLElement;
      const sp = document.getElementById("app-stage-scroll")!;
      sp.scrollTop += band.getBoundingClientRect().top - sp.getBoundingClientRect().top - 40;
    });
    await page.waitForTimeout(400);
    const top = () => P(page).locator('[data-ql7="band"]').evaluate((e) => e.getBoundingClientRect().top);
    const st = () => page.evaluate(() => document.getElementById("app-stage-scroll")!.scrollTop);
    const t0 = await top(), s0 = await st();
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      for (const t of ["results", "letter"] as const) { await setTab(page, t); seen.push(Math.round((await top()) * 10) / 10); }
    }
    console.log(`[QL71-B ${size.width}]`, JSON.stringify({ t0, s0, seen, st: await st() }));
    expect(s0).toBeGreaterThan(0); /* the population: a scrolled page */
    for (const t of seen) expect(Math.abs(t - t0)).toBeLessThanOrEqual(2);
  });
}

/* ══ P — the phone page is unchanged ══ */
test("QL71-P the phone page matches the v7 baseline pixel for pixel (390)", async ({ page }) => {
  test.skip(!BASE || !!BREAK, "QL71_BASE only");
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, "/materials/letters", SIZES[1]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/materials/letters");
  await page.waitForTimeout(3000);
  const now = await page.screenshot();
  const diff = await pxDiff(page, readFileSync(`${BASE}/phone-390.png`), now);
  console.log("[QL71-P]", JSON.stringify(diff));
  expect(existsSync(`${BASE}/phone-390.png`)).toBe(true);
  expect(diff.size).toBe(true);
  expect(diff.of).toBeGreaterThan(300_000);
  expect(diff.px).toBe(0);
});

/* ══ screenshots on both tabs (QL71_SHOTS), to set beside the ref ══ */
for (const size of [SIZES[2], SIZES[1], SIZES[0]]) {
  test(`QL71-SHOTS at ${size.width}x${size.height}`, async ({ page }) => {
    test.skip(!SHOTS || !!BREAK, "QL71_SHOTS only");
    await openLetters(page, size);
    await selectLetter(page, LONG);
    for (const tab of ["letter", "results"] as const) {
      await setTab(page, tab);
      await page.evaluate(() => {
        const dk = document.querySelector('[data-ql="page"] [data-ql6="workspace"]') as HTMLElement;
        const sp = document.getElementById("app-stage-scroll")!;
        sp.scrollTop += dk.getBoundingClientRect().top - sp.getBoundingClientRect().top - 16;
      });
      await shot(page, `10-workspace-${tab}`);
    }
    await page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });
    await setTab(page, "letter");
    await shot(page, "11-top");
    if (SHOTS) writeFileSync(`${SHOTS}/.done`, "1");
  });
}
