/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v7 (6 Dec) — the plain Materials header, the letter built from the Dashboard's parts, the workspace no
 * longer clipped. Measured on the BUILT bundle (e2e:emu) with REAL WHEEL INPUT (page.mouse.wheel), never from
 * declarations. Ref: design-refs/query-letters-v7. Fixture: the committed harness snapshot, unchanged:
 *   seed-ms-1 ("The Smoke Test")  Comps-forward (33 queries), Voice-led, Untitled draft live; Hook-first retired.
 *   cv25-ms / msv12-ms            libraries with comps; letters for the header's other wordings.
 * Every write is undone in the same run before anything navigates, except the sent letter's one comps save (QL7-M), which
 * has no undo by design: it runs last, and the run exports nothing.
 *
 *   npm run e2e:emu -- tests/e2e/queryLettersV7.measure.ts --project=measure --workers=1
 *
 * QL7_SHOTS=<dir> writes the screenshots; QL7_BASE=<dir> holds the v6 baseline (versions-1440/1920.png, phone-390.png);
 * QL7_REF=<dir> holds the ref's boxes (ref-boxes.json). QL7_BREAK=all (or a comma list) breaks each lock on purpose.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { openRoute } from "./measure";

const SIZES = [
  { width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1288, height: 650 }, { width: 1100, height: 760 }, { width: 900, height: 700 },
];
const REACH = [SIZES[2], SIZES[1], SIZES[0], SIZES[3]];
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.QL7_SHOTS ?? "";
const BASE = process.env.QL7_BASE ?? "";
const REF = process.env.QL7_REF ?? "";
const BREAK = process.env.QL7_BREAK ?? "";
const MS = "seed-ms-1";
const LONG = "seed-mat-ql2"; /* Comps-forward, 33 queries */

const BREAKS: Record<string, string> = {
  /* v6's cause, put back: the inner areas keep the wheel */
  contain: '.ql7p .ql7-sized .ql6-tray, .ql7p .ql7-sized .ql7-dab, .ql7p .ql7-sized .ql6-qs { overscroll-behavior: contain !important; }',
  scroller: '#app-stage-scroll { overflow: hidden !important; }',
  size: '.ql7p .ql6-dk.ql7-sized { height: 420px !important; }',
  overflow: '[data-ql7="desk"] { min-width: 2400px !important; }',
  header: '.ql7p > .mph { margin-top: 40px !important; }',
  tokens: '.ql7p .ql7-band { background: #345 !important; } .ql7p .ql7-tog { border-radius: 3px !important; } .ql7p .ql7-qband { background: #fff !important; }',
  bar: '.ql7p .ql7-sbar > i { flex: 1 !important; }',
  head: '.ql7p .ql6-qrow.ql6-th { display: none !important; }',
};
const BROKEN = (BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean)).map((k) => BREAKS[k]).join("\n");

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(350);
  const v = page.viewportSize();
  await page.screenshot({ path: `${SHOTS}/${name}-${v?.width}x${v?.height}.png` });
}
async function openLetters(page: Page, size: { width: number; height: number }, ms = MS) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, "/materials/letters", size);
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (BREAK) await page.addStyleTag({ content: BROKEN });
  await page.waitForTimeout(500);
}
const P = (page: Page) => page.locator('[data-ql="page"]');
const selectLetter = async (page: Page, id: string) => { await P(page).locator(`[data-ql6="row"][data-id="${id}"]`).click(); await page.waitForTimeout(700); };
const setTab = async (page: Page, t: "letter" | "results") => { await P(page).locator(`[data-ql7="seg-b"][data-t="${t}"]`).click(); await page.waitForTimeout(400); };
const toastText = (page: Page) => page.locator(".sa-toast").last().textContent();
const undo = async (page: Page) => { await page.locator(".sa-toast .sa-toast-undo").last().click(); await page.waitForTimeout(900); };

/* ── the page's scroller and what is in view, read on the rendered page ── */
const portState = (page: Page) => page.evaluate(() => {
  const pg = document.querySelector('[data-ql="page"]') as HTMLElement;
  let p: HTMLElement | null = pg.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
  const sp = p ?? (document.scrollingElement as HTMLElement);
  const dk = pg.querySelector('[data-ql6="workspace"]') as HTMLElement;
  const b = sp.getBoundingClientRect(), d = dk.getBoundingClientRect();
  return { id: sp.id || sp.className, oy: getComputedStyle(sp).overflowY, st: sp.scrollTop, sh: sp.scrollHeight, ch: sp.clientHeight, portTop: b.top, portBottom: Math.min(b.bottom, innerHeight),
    dkTop: d.top, dkBottom: d.bottom, dkH: d.height, size: dk.getAttribute("data-size") };
});
/** fully in the window: inside the viewport and inside every scrolling ancestor's box */
const fullyVisible = (page: Page, sel: string) => page.evaluate((s) => {
  const e = document.querySelector(`[data-ql="page"] ${s}`) as HTMLElement | null;
  if (!e) return { found: false, ok: false };
  const r = e.getBoundingClientRect();
  let top = 0, bottom = innerHeight;
  for (let a = e.parentElement; a; a = a.parentElement) {
    const oy = getComputedStyle(a).overflowY;
    if (/(auto|scroll|hidden|clip)/.test(oy)) { const ar = a.getBoundingClientRect(); top = Math.max(top, ar.top); bottom = Math.min(bottom, ar.bottom); }
  }
  return { found: true, ok: r.height > 0 && r.top >= top - 0.5 && r.bottom <= bottom + 0.5, top: Math.round(r.top), bottom: Math.round(r.bottom), clipTop: Math.round(top), clipBottom: Math.round(bottom) };
}, sel);

/** where to put the pointer to wheel "over" an element: the middle of its part inside the window, else the page's gutter */
async function pointOver(page: Page, sels: string | null | readonly string[]) {
  const vp = page.viewportSize()!;
  const port = await page.evaluate(() => { const e = document.getElementById("app-stage-scroll"); const r = e?.getBoundingClientRect(); return { top: r?.top ?? 0, bottom: Math.min(r?.bottom ?? innerHeight, innerHeight) }; });
  for (const sel of sels == null ? [] : typeof sels === "string" ? [sels] : sels) {
    const loc = page.locator(`[data-ql="page"] ${sel}`).first();
    if (!(await loc.count())) continue; /* boundingBox() on nothing waits for the test's whole timeout */
    const b = await loc.boundingBox();
    if (b) {
      /* inside the scroller's own box: above it is the shell's bar, which does not scroll the page */
      const top = Math.max(b.y, port.top + 2), bottom = Math.min(b.y + b.height, port.bottom - 2);
      if (bottom - top > 8) return { x: b.x + Math.min(b.width / 2, 140), y: (top + bottom) / 2 };
    }
  }
  const pg = await page.locator('[data-ql="page"]').boundingBox();
  return { x: (pg?.x ?? 0) + 12, y: (port.top + port.bottom) / 2 || vp.height / 2 };
}
/** not over anything that scrolls on its own: the header, the card, the notice, the desk's band */
const STILL = ['[data-ql="header"]', '[data-mex="card"]', '[data-ql7="notice"]', '[data-ql7="band"]'] as const;
async function wheelTo(page: Page, target: string, over: string | null | readonly string[], dir: 1 | -1 = 1, max = 90, step = 120) {
  for (let i = 0; i < max; i++) {
    const v = await fullyVisible(page, target);
    if (v.ok) return { ok: true, ticks: i };
    const pt = await pointOver(page, over);
    await page.mouse.move(pt.x, pt.y);
    await page.mouse.wheel(0, step * dir);
    await page.waitForTimeout(60);
  }
  return { ok: (await fullyVisible(page, target)).ok, ticks: max, last: await fullyVisible(page, target) };
}
async function wheelPageTop(page: Page) {
  for (let i = 0; i < 60; i++) {
    const s = await portState(page);
    if (s.st <= 0) return;
    const pt = await pointOver(page, STILL);
    await page.mouse.move(pt.x, pt.y);
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(60);
  }
}

/* ══ reach, scroll and size: every part can be brought into the window by the wheel alone ══ */
test.describe("QL7-R reach", () => {
  for (const size of REACH) {
    test(`QL7-R/S/H wheel reach, the scroller scrolls, the workspace's size at ${size.width}x${size.height}`, async ({ page }) => {
      await openLetters(page, size);
      const results: string[] = [];
      for (const state of ["shown", "hidden"] as const) {
        if (state === "hidden") {
          const close = P(page).locator('[data-mex="close"]');
          if (await close.count()) { await close.click(); await page.waitForTimeout(400); }
          await page.addStyleTag({ content: '[data-ql7="notice"] { display: none !important; }' });
          await page.waitForTimeout(300);
          await expect(P(page).locator('[data-mex="card"]')).toHaveCount(0);
        } else {
          await expect(P(page).locator('[data-mex="card"]')).toBeVisible();
        }
        for (const tab of ["letter", "results"] as const) {
          await wheelPageTop(page);
          if (tab === "results") { await selectLetter(page, LONG); await setTab(page, "results"); } else { await setTab(page, "letter"); }
          await wheelPageTop(page);
          const s0 = await portState(page);
          /* the header, from the top */
          const head = await fullyVisible(page, '[data-ql="header"]');
          /* the scroller scrolls whenever the workspace does not fit */
          const fits = s0.dkBottom <= s0.portBottom + 0.5 && s0.dkTop >= s0.portTop - 0.5;
          const lastId = await P(page).locator('[data-ql6="tray"] [data-ql6="row"]').last().getAttribute("data-id");
          const lastLetter = await wheelTo(page, `[data-ql6="tray"] [data-ql6="row"][data-id="${lastId}"]`, '[data-ql6="tray"]');
          await wheelPageTop(page);
          const plusReach = await wheelTo(page, '[data-ql6="new-row"]', '[data-ql6="tray"]');
          await wheelPageTop(page);
          let deep;
          if (tab === "letter") deep = await wheelTo(page, '[data-ql6="letter-file"]', '[data-ql7="letter-tab"]');
          else deep = await wheelTo(page, '[data-ql6="tbody"] [data-ql6="qrow"]:last-child', '[data-ql6="tbody"]');
          /* the whole workspace, then the page's very end, by the wheel over the parts that do not scroll themselves */
          await wheelPageTop(page);
          const canFit = s0.dkH <= s0.portBottom - s0.portTop + 0.5;
          /* small notches here: one window less 32 leaves 32px in which the whole of it is in view, and the 640 floor less
             (6px at 1100x760); a notch no bigger than that room */
          const room = s0.portBottom - s0.portTop - s0.dkH;
          const whole = canFit ? await wheelTo(page, '[data-ql6="workspace"]', STILL, 1, 400, Math.max(4, Math.min(30, Math.floor(room))))
            : await wheelTo(page, '[data-ql7="band"]', STILL); /* taller than the window (the 640 floor): its top, then its bottom below */
          const sW = await portState(page);
          let end = 0;
          for (; end < 60; end++) {
            const s = await portState(page);
            if (s.st >= s.sh - s.ch - 1) break;
            const pt = await pointOver(page, STILL); await page.mouse.move(pt.x, pt.y); await page.mouse.wheel(0, 200); await page.waitForTimeout(60);
          }
          const s1 = await portState(page);
          const rows = tab === "results" ? await page.evaluate(() => {
            const b = document.querySelector('[data-ql="page"] [data-ql6="tbody"]') as HTMLElement;
            const r = b.querySelectorAll('[data-ql6="qrow"]');
            return { n: r.length, ch: b.clientHeight, rowH: (r[0] as HTMLElement).getBoundingClientRect().height };
          }) : null;
          const line = `[QL7-R ${size.width}x${size.height} ${state} ${tab}] head ${head.ok} · last letter ${JSON.stringify(lastLetter)} · deep ${JSON.stringify(deep)} · fits ${fits} · whole ${JSON.stringify(whole)} at st ${sW.st} · end in ${end} · port ${JSON.stringify({ st0: s0.st, st1: s1.st, sh: s1.sh, ch: s1.ch, oy: s1.oy })} · dkH ${Math.round(s1.dkH)} size ${s1.size} · rows ${JSON.stringify(rows)}`;
          console.log(line);
          results.push(line);
          expect(head.ok, line).toBe(true);
          expect(lastLetter.ok, line).toBe(true);
          expect(plusReach.ok, line).toBe(true);
          expect(deep.ok, line).toBe(true);
          expect(whole.ok, line).toBe(true);
          if (canFit && !fits) expect(sW.st, line).toBeGreaterThan(0); /* the page itself scrolled to show it */
          expect(s1.st, line).toBeGreaterThanOrEqual(s1.sh - s1.ch - 1); /* and the wheel reaches the page's end */
          expect(s1.dkBottom, line).toBeLessThanOrEqual(s1.portBottom + 0.5); /* where the workspace's foot is in view */
          if (!fits) expect(s1.sh, line).toBeGreaterThan(s1.ch);
          /* QL7-H: at 1100 and up, on Results, the workspace is at least 640 and the body shows four full rows.
             RE-SCOPED (Query letters v7.1, 6 Dec): "The letter" is its natural height now (queryLettersV71.measure.ts) */
          if (size.width >= 1100 && tab === "results") {
            expect(s1.dkH, line).toBeGreaterThanOrEqual(640 - 0.5);
            if (rows) { expect(rows.n, line).toBeGreaterThanOrEqual(24); expect(rows.ch, line).toBeGreaterThanOrEqual(4 * rows.rowH - 0.5); }
          }
          if (state === "shown" && tab === "results") await shot(page, `20-reach-results-bottom`);
        }
      }
      expect(results.length).toBe(4);
    });
  }
});

/* ══ no sideways overflow, both tabs ══ */
for (const size of SIZES) {
  test(`QL7-O no sideways overflow on both tabs at ${size.width}x${size.height}`, async ({ page }) => {
    await openLetters(page, size);
    await selectLetter(page, LONG);
    for (const tab of ["letter", "results"] as const) {
      await setTab(page, tab);
      const r = await page.evaluate(() => {
        const pg = document.querySelector('[data-ql="page"]') as HTMLElement;
        let p: HTMLElement | null = pg.parentElement;
        while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
        const sp = p!;
        const edge = Math.min(innerWidth, sp.getBoundingClientRect().right);
        const all = [...pg.querySelectorAll("*")].filter((e) => getComputedStyle(e).display !== "none");
        const past = Math.max(0, ...all.map((e) => e.getBoundingClientRect().right - edge));
        return { past: Math.round(past), population: all.length, overflow: [document.documentElement, sp, pg].map((s) => s.scrollWidth - s.clientWidth) };
      });
      console.log(`[QL7-O ${size.width}x${size.height} ${tab}]`, JSON.stringify(r));
      expect(r.population).toBeGreaterThan(60);
      for (const o of r.overflow) expect(o).toBeLessThanOrEqual(0);
      expect(r.past).toBeLessThanOrEqual(0);
    }
  });
}

/* ══ the header: its place on the sheet against the ref; the navy header gone from this route only ══ */
for (const size of [SIZES[1], SIZES[0]]) {
  test(`QL7-1 the header sits where the ref puts it on the sheet at ${size.width}`, async ({ page }) => {
    test.skip(!REF, "QL7_REF only");
    const ref = JSON.parse(readFileSync(`${REF}/ref-boxes.json`, "utf8"))[String(size.width)];
    await openLetters(page, size);
    const r = await page.evaluate(() => {
      const pg = document.querySelector('[data-ql="page"]') as HTMLElement;
      /* the sheet: the stage's paper the page sits on (its scroller) */
      let p: HTMLElement | null = pg.parentElement;
      while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
      const s = p!.getBoundingClientRect();
      const q = (sel: string) => { const e = pg.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round((b.left - s.left) * 10) / 10, y: Math.round((b.top - s.top) * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 }; };
      return { sheetW: s.width, h1: q('[data-mph="title"]'), p: q('[data-mph="line"]'), btn: q('[data-mph="new"]'), mh: q('[data-mph="header"]'), navy: pg.querySelectorAll(".qc1531-hd, [data-own-header]").length };
    });
    console.log(`[QL7-1 ${size.width}]`, JSON.stringify({ app: r, ref: { h1: ref.h1, p: ref.p, btn: ref.btn, mh: ref.mh, sheetW: ref.sheet.w } }));
    expect(r.navy).toBe(0);
    /* the ref's sheet is the app's stage less the ref's own 32px padding either side, so x is read from the column's left */
    expect(Math.abs(r.h1!.y - ref.h1.y)).toBeLessThanOrEqual(2);
    expect(Math.abs((r.p!.y - r.h1!.y) - (ref.p.y - ref.h1.y))).toBeLessThanOrEqual(2);
    expect(Math.abs((r.btn!.y + r.btn!.h) - (r.p!.y + r.p!.h))).toBeLessThanOrEqual(1.5);
    expect(Math.abs(r.mh!.h - ref.mh.h)).toBeLessThanOrEqual(2);
    expect(Math.abs((r.btn!.x + r.btn!.w) - (r.mh!.x + r.mh!.w))).toBeLessThanOrEqual(1);
    await shot(page, "01-on-load");
  });

  test(`QL7-1b another Materials page's navy header is unchanged from baseline (Versions, ${size.width})`, async ({ page }) => {
    test.skip(!BASE || !!BREAK, "QL7_BASE only");
    const basePath = `${BASE}/versions-${size.width}.png`;
    expect(existsSync(basePath)).toBe(true);
    await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
    await openRoute(page, "/manuscripts/versions", size);
    await page.waitForTimeout(1500);
    const now = await page.screenshot({ clip: { x: 0, y: 0, width: size.width, height: 360 } });
    const diff = await pxDiff(page, readFileSync(basePath), now);
    console.log(`[QL7-1b ${size.width}]`, JSON.stringify(diff));
    expect(diff.size).toBe(true);
    /* a few faint pixels are antialiasing between runs (measured: 1 px at Δ29 in the shell's bar); a changed header is thousands */
    expect(diff.px).toBeLessThanOrEqual(4);
    for (const a of diff.at) expect(Number(a.split("Δ")[1])).toBeLessThan(60);
  });
}

async function pxDiff(page: Page, a: Buffer, b: Buffer) {
  return page.evaluate(async ([x, y]) => {
    const load = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [ia, ib] = await Promise.all([load(x), load(y)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { size: false, px: -1, of: 0, at: [] as string[] };
    const px = (i: HTMLImageElement) => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const da = px(ia), db = px(ib);
    let n = 0; const at: string[] = [];
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
      if (d > 24) { n++; if (at.length < 8) at.push(`${(i / 4) % ia.width},${Math.floor(i / 4 / ia.width)} Δ${d}`); }
    }
    return { size: true, px: n, of: da.length / 4, at };
  }, [`data:image/png;base64,${a.toString("base64")}`, `data:image/png;base64,${b.toString("base64")}`]);
}

/* ══ the header's line, the card and the notice ══ */
test("QL7-L the header's line: n letters on the list, m out with queries (a letter with none sent in the population)", async ({ page }) => {
  await openLetters(page, SIZES[1]);
  const r = await page.evaluate(() => {
    const pg = document.querySelector('[data-ql="page"]')!;
    const rows = [...pg.querySelectorAll('[data-ql6="tray"] [data-ql6="row"]')].map((e) => (e.querySelector('[data-ql6="row-line"]')?.textContent ?? "").trim());
    return { rows, line: (pg.querySelector('[data-mph="line"]')?.textContent ?? "").trim() };
  });
  const n = r.rows.length, m = r.rows.filter((l) => l !== "Not sent yet").length;
  console.log("[QL7-L]", JSON.stringify({ ...r, n, m }));
  expect(n).toBeGreaterThanOrEqual(2);
  expect(r.rows).toContain("Not sent yet"); /* the population: m must leave this one out */
  expect(m).toBeGreaterThanOrEqual(1);
  expect(m).toBeLessThan(n);
  expect(r.line).toBe(`Managing ${n} different letters for The Smoke Test, ${m} of them out with queries`);
});

test("QL7-L2 the other three wordings, by retiring letters and bringing them back (every change undone)", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  await openLetters(page, SIZES[1]);
  const lineOf = async () => (await P(page).locator('[data-mph="line"]').textContent())!.trim();
  const live = () => P(page).locator('[data-ql6="tray"] [data-ql6="row"]');
  const ids = async () => live().evaluateAll((es) => es.map((e) => e.getAttribute("data-id")!));
  const inUseId = async () => P(page).locator('[data-ql6="tray"] [data-ql6="row"]:has([data-ql6="in-use"])').first().getAttribute("data-id");
  const sentIds = async () => live().evaluateAll((es) => es.filter((e) => (e.querySelector('[data-ql6="row-line"]')?.textContent ?? "").trim() !== "Not sent yet").map((e) => e.getAttribute("data-id")!));
  const use = async (id: string) => { await selectLetter(page, id); const b = P(page).locator('[data-ql7="band"] [data-ql6="use"]'); if (await b.count()) { await b.click(); await page.waitForTimeout(900); } };
  const retire = async (id: string) => { await selectLetter(page, id); await P(page).locator('[data-ql7="band"] [data-ql6="retire"]').click(); await page.waitForTimeout(900); };
  const back = async (id: string) => {
    if (!(await P(page).locator(`[data-ql6="retired-row"][data-id="${id}"]`).count())) await P(page).locator('[data-ql6="retired-toggle"]').click();
    await P(page).locator(`[data-ql6="retired-row"][data-id="${id}"] [data-ql6="back"]`).click(); await page.waitForTimeout(900);
  };
  const l0 = await lineOf(), all = await ids(), sent = await sentIds(), was = await inUseId();
  console.log("[QL7-L2 start]", l0, JSON.stringify({ all, sent, was }));
  expect(sent.length).toBe(1);
  const out = sent[0], quiet = all.filter((i) => i !== out);
  expect(quiet.length).toBeGreaterThanOrEqual(2);
  /* none out: the in-use letter moves to a quiet one, the sent one is retired */
  if (was === out) await use(quiet[0]);
  await retire(out);
  const l1 = await lineOf();
  /* one letter, not out: keep only the in-use quiet letter */
  const keep = (await inUseId())!;
  const others = quiet.filter((i) => i !== keep);
  for (const i of others) await retire(i);
  const l2 = await lineOf();
  for (const i of others) await back(i);
  await back(out);
  /* one letter, out: the sent letter in use, every other retired */
  await use(out);
  for (const i of quiet) await retire(i);
  const l3 = await lineOf();
  for (const i of quiet) await back(i);
  if (was && was !== out) await use(was);
  const lEnd = await lineOf();
  console.log("[QL7-L2]", JSON.stringify({ l1, l2, l3, lEnd, inUse: await inUseId() }));
  expect(l1).toBe(`Managing ${all.length - 1} different letters for The Smoke Test, none of them out with queries yet`);
  expect(l2).toBe("Managing 1 letter for The Smoke Test, not out with queries yet");
  expect(l3).toBe("Managing 1 letter for The Smoke Test, out with queries");
  expect(lEnd).toBe(l0);
  expect(await inUseId()).toBe(was);
});

test("QL7-C closing the card hides it, survives a reload; no How it works (nothing to open); the notice only above zero", async ({ page }) => {
  await openLetters(page, SIZES[1]);
  const card = P(page).locator('[data-mex="card"]');
  await expect(card).toBeVisible();
  await expect(card).toContainText("Tried more than one letter? Keep them all here.");
  await expect(card.locator('[data-mex="art"]')).toHaveClass(/is-mirrored/);
  await expect(P(page).locator('[data-mex="how"], [data-mph="secondary"]')).toHaveCount(0);
  const notice = P(page).locator('[data-ql7="notice"]');
  const nn = await notice.count() ? Number(await notice.getAttribute("data-n")) : 0;
  console.log("[QL7-C] notice count", nn);
  if (nn > 0) {
    await expect(notice).toContainText(nn === 1 ? "1 query has no letter recorded. Say which letter it went with, so it counts." : `${nn} queries have no letter recorded. Say which letter each one went with, so it counts.`);
    await expect(notice.locator('[data-ql7="pick"]')).toHaveText(nn === 1 ? "Pick it" : "Pick them");
    const bg = await notice.evaluate((e) => getComputedStyle(e).backgroundImage + "|" + getComputedStyle(e).backgroundColor);
    expect(bg).toBe("none|rgb(246, 229, 220)");
  }
  await shot(page, "02-card-and-notice");
  await card.locator('[data-mex="close"]').click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(800);
  await expect(P(page).locator('[data-mex="card"]')).toHaveCount(0);
  await expect(P(page).locator('[data-mph="title"]')).toHaveText("Query letters");
});

/* ══ the tabs ══ */
test("QL7-T opens on The letter; Results is kept while choosing another letter; a fresh visit is back on The letter", async ({ page }) => {
  await openLetters(page, SIZES[1]);
  const desk = P(page).locator('[data-ql7="desk"]');
  await expect(desk).toHaveAttribute("data-tab", "letter");
  await expect(P(page).locator('[data-ql7="seg-b"][data-t="letter"]')).toHaveAttribute("aria-selected", "true");
  await setTab(page, "results");
  const other = await P(page).locator('[data-ql6="tray"] [data-ql6="row"][aria-pressed="false"]').first().getAttribute("data-id");
  await selectLetter(page, other!);
  await expect(desk).toHaveAttribute("data-id", other!);
  await expect(desk).toHaveAttribute("data-tab", "results");
  /* leave the page and come back */
  await page.goto("/dashboard");
  await page.waitForTimeout(1500);
  await page.goto("/materials/letters");
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(800);
  await expect(P(page).locator('[data-ql7="desk"]')).toHaveAttribute("data-tab", "letter");
});

/* ══ the Dashboard's parts, compared with the Dashboard's own elements ══ */
test("QL7-K the band, the control, the frame, the hero card and the sand band use the Dashboard's tokens", async ({ page }) => {
  await openRoute(page, "/dashboard", SIZES[1]);
  await page.waitForTimeout(2000);
  const dash = await page.evaluate(() => {
    const cs = (sel: string) => { const e = document.querySelector(sel) as HTMLElement | null; if (!e || !e.getClientRects().length) return null; const c = getComputedStyle(e); return { bg: c.backgroundColor, r: c.borderTopLeftRadius, pad: c.paddingTop, h: c.height }; };
    return {
      card: cs(".d58.d2 .os-card"), frame: cs(".d58.d2 .os-card .os-frame"), navyBand: cs(".d58.d2 .d22-chart .os-band"),
      tog: cs(".d58.d2 .d22-tog"), togOn: cs('.d58.d2 .d22-tog button[aria-selected="true"]'), togOff: cs('.d58.d2 .d22-tog button[aria-selected="false"]'),
      sand: cs('.d58.d2 [data-d2-card="coming-up"] .os-band'), lead: cs(".d58.d2 .d2-nup.nu-lead"),
    };
  });
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await page.goto("/materials/letters");
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (BREAK) await page.addStyleTag({ content: BROKEN });
  await selectLetter(page, LONG);
  await setTab(page, "results");
  const mine = await page.evaluate(() => {
    const pg = document.querySelector('[data-ql="page"]')!;
    const cs = (sel: string) => { const e = pg.querySelector(sel) as HTMLElement | null; if (!e) return null; const c = getComputedStyle(e); return { bg: c.backgroundColor, r: c.borderTopLeftRadius, pad: c.paddingTop, h: c.height }; };
    return {
      card: cs('[data-ql7="desk"]'), frame: cs(".ql7-in"), navyBand: cs('[data-ql7="band"]'),
      tog: cs('[data-ql7="seg"]'), togOn: cs('[data-ql7="seg-b"][aria-selected="true"]'), togOff: cs('[data-ql7="seg-b"][aria-selected="false"]'),
      sand: cs('[data-ql7="qband"]'), lead: cs('[data-ql7="hero"]'),
    };
  });
  console.log("[QL7-K]", JSON.stringify({ dash, mine }));
  expect(dash.card && dash.frame && dash.navyBand && dash.tog && dash.togOn).toBeTruthy();
  expect(mine.card!.r).toBe(dash.card!.r);
  expect(mine.card!.pad).toBe(dash.card!.pad);
  expect(mine.frame!.r).toBe(dash.frame!.r);
  expect(mine.navyBand!.bg).toBe(dash.navyBand!.bg);
  expect(mine.tog!.bg).toBe(dash.tog!.bg);
  expect(mine.tog!.r).toBe(dash.tog!.r);
  expect(mine.togOn!.bg).toBe(dash.togOn!.bg);
  expect(mine.togOn!.r).toBe(dash.togOn!.r);
  expect(mine.togOn!.h).toBe(dash.togOn!.h);
  if (dash.sand) expect(mine.sand!.bg).toBe(dash.sand.bg);
  else expect(mine.sand!.bg).toBe("rgb(239, 230, 214)"); /* STAGE_COLOURS.queried.band, as ComingUp paints it */
  if (dash.lead) expect(mine.lead!.r).toBe(dash.lead.r);
  expect(mine.lead!.bg).toBe("rgb(239, 243, 247)"); /* STAGE_COLOURS.full.tint */
});

/* ══ Results ══ */
for (const size of [SIZES[0], SIZES[2]]) {
  test(`QL7-B the four groups add up, the first two are asked-for-more, the bar is in proportion at ${size.width}`, async ({ page }) => {
    await openLetters(page, size);
    await selectLetter(page, LONG);
    await setTab(page, "results");
    const r = await page.evaluate(() => {
      const pg = document.querySelector('[data-ql="page"]')!;
      const bar = pg.querySelector('[data-ql6="bar"]') as HTMLElement;
      const parts = [...bar.querySelectorAll('[data-ql6="bar-part"]')].map((e) => ({ k: e.getAttribute("data-k"), n: Number(e.getAttribute("data-n")), w: e.getBoundingClientRect().width }));
      const hero = pg.querySelector('[data-ql7="hero"]')!;
      const stats = [...pg.querySelectorAll('[data-ql7="stat"]')].map((e) => ({ k: e.getAttribute("data-k"), n: Number(e.getAttribute("data-n")), marks: e.querySelectorAll("svg").length }));
      const statuses = [...pg.querySelectorAll('[data-ql6="qrow"]')].map((e) => e.getAttribute("data-status"));
      return { w: bar.getBoundingClientRect().width, gap: parseFloat(getComputedStyle(bar).columnGap) || 0, parts, stats, statuses,
        sent: Number(hero.getAttribute("data-sent")), more: Number(hero.getAttribute("data-more")), stmt: (pg.querySelector('[data-ql7="stmt"]')?.textContent ?? "").trim() };
    });
    console.log(`[QL7-B ${size.width}]`, JSON.stringify({ ...r, statuses: undefined }));
    const g = Object.fromEntries(r.stats.map((s) => [s.k, s.n])) as Record<string, number>;
    expect(r.stats.map((s) => s.k)).toEqual(["full", "partial", "waiting", "closed"]);
    expect(r.stats.every((s) => s.marks >= 1)).toBe(true);
    expect(g.full + g.partial + g.waiting + g.closed).toBe(r.sent);
    expect(g.full + g.partial).toBe(r.more);
    expect(r.stmt).toBe(`${r.more} of ${r.sent} asked for more.`);
    /* the population: a query closed after a request (rejected after a partial counts as asked for a partial, not closed) */
    const closedNow = r.statuses.filter((s) => s === "Rejected" || s === "No Response" || s === "Withdrawn").length;
    console.log(`[QL7-B ${size.width}] closed now ${closedNow}, closed with no request ${g.closed}`);
    expect(closedNow).toBeGreaterThan(g.closed);
    const total = r.parts.reduce((s, p) => s + p.n, 0);
    expect(total).toBe(r.sent);
    const inner = r.w - r.gap * (r.parts.length - 1);
    for (const p of r.parts) expect(Math.abs(p.w - (inner * p.n) / total), p.k!).toBeLessThanOrEqual(1);
    await shot(page, "03-results");
  });
}

test("QL7-HD the table head is there at every width; both sorts work at 400 and narrower", async ({ page }) => {
  let narrow = 0;
  for (const size of SIZES) {
    await openLetters(page, size);
    await selectLetter(page, LONG);
    await setTab(page, "results");
    const shown = await P(page).locator('[data-ql6="thead"]').isVisible();
    console.log(`[QL7-HD ${size.width}] head ${shown}`);
    expect(shown).toBe(true);
  }
  /* the results column held at 380 wide (its container query reads its own width) */
  await page.addStyleTag({ content: '.ql7p .ql7-res { max-width: 380px !important; }' });
  await page.waitForTimeout(400);
  const head = P(page).locator('[data-ql6="thead"]');
  const r = await head.evaluate((e) => ({ d: getComputedStyle(e).display, w: (e.closest(".ql7-res") as HTMLElement).clientWidth,
    vis: [...e.querySelectorAll('[data-ql6="sort"]')].filter((b) => getComputedStyle(b).display !== "none").map((b) => b.getAttribute("data-k")) }));
  console.log("[QL7-HD 380]", JSON.stringify(r));
  expect(r.w).toBeLessThanOrEqual(400);
  narrow++;
  expect(r.vis).toEqual(["agent", "status"]);
  const read = () => P(page).locator('[data-ql6="qrow"]').evaluateAll((es) => es.map((e) => ({ name: (e.querySelector('[data-ql6="qrow-name"] b')?.textContent ?? "").trim(), status: e.getAttribute("data-status") })));
  await head.locator('[data-k="agent"]').click(); await page.waitForTimeout(200);
  const az = (await read()).map((x) => x.name);
  for (let i = 1; i < az.length; i++) expect(az[i - 1].localeCompare(az[i], "en-GB", { sensitivity: "base" })).toBeLessThanOrEqual(0);
  await head.locator('[data-k="status"]').click(); await page.waitForTimeout(200);
  const rank = ["Signed", "Offer", "Resubmitted", "Revise & Resubmit", "Full Sent", "Full Requested", "Partial Sent", "Partial Requested", "Queried", "No Response", "Rejected", "Withdrawn"];
  const st = (await read()).map((x) => rank.indexOf(x.status!));
  for (let i = 1; i < st.length; i++) expect(st[i]).toBeGreaterThanOrEqual(st[i - 1]);
  expect(az.length).toBe(33);
  expect(narrow).toBe(1);
  await shot(page, "04-narrow-table");
});

/* ══ the journeys: each undone before anything navigates ══ */
test("QL7-J1 Attachments: attach, replace and remove, each with Undo", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  await openLetters(page, SIZES[1]);
  await selectLetter(page, LONG);
  const card = P(page).locator('[data-ql6="letter-file"]');
  await expect(card).toContainText("Attachments");
  const choose = async (btn: string, name: string) => {
    const [fc] = await Promise.all([page.waitForEvent("filechooser"), card.locator(`[data-ql6="${btn}"]`).click()]);
    await fc.setFiles({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%QL7 measure\n") });
    await page.waitForTimeout(900);
  };
  await choose("lf-add", "Comps-forward v3.pdf");
  await expect(card.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v3.pdf");
  await expect.poll(() => toastText(page)).toContain("Letter attached to Comps-forward.");
  await undo(page);
  await expect(card.locator('[data-ql6="lf-add"]')).toBeVisible();
  await choose("lf-add", "Comps-forward v3.pdf");
  await choose("lf-replace", "Comps-forward v4.pdf");
  await expect(card.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v4.pdf");
  await expect.poll(() => toastText(page)).toContain("Letter file replaced.");
  await undo(page);
  await expect(card.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v3.pdf");
  await card.locator('[data-ql6="lf-rm"]').click();
  await page.waitForTimeout(900);
  await expect(card.locator('[data-ql6="lf-add"]')).toBeVisible();
  await expect.poll(() => toastText(page)).toContain("Comps-forward v3.pdf removed.");
  await undo(page);
  await expect(card.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v3.pdf");
  await card.locator('[data-ql6="lf-rm"]').click();
  await page.waitForTimeout(900);
  await expect(card.locator('[data-ql6="lf-add"]')).toBeVisible();
});

test("QL7-J2 New letter from the header and from the list's plus; Undo deletes it", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  await openLetters(page, SIZES[1]);
  const rows = P(page).locator('[data-ql6="tray"] [data-ql6="row"]');
  const n0 = await rows.count();
  const plus = P(page).locator('[data-ql6="new-row"]');
  await expect(plus).toHaveAttribute("aria-label", "New letter");
  expect(await plus.evaluate((e) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height, getComputedStyle(e).borderTopLeftRadius])).toEqual([48, 48, "50%"]);
  await plus.click();
  const panel = page.locator('[data-ql5="panel"]');
  await expect(panel).toContainText("What does it include?");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0, { timeout: 10_000 });
  await P(page).locator('[data-mph="new"]').click();
  await panel.locator('[data-ql5j="name"]').fill("Question-led");
  await panel.locator('[data-ql5j="save"]').click();
  await expect(panel.locator('[data-ql5j="head"]')).toContainText("Question-led is ready to go.");
  await expect(rows).toHaveCount(n0 + 1);
  await panel.locator('[data-ql5j="undo"]').click();
  await expect(panel).toHaveCount(0, { timeout: 10_000 });
  await expect(rows).toHaveCount(n0);
});

test("QL7-J3 what it includes: add, remove, Undo", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  await openLetters(page, SIZES[1]);
  const card = P(page).locator('[data-ql6="includes"]');
  const parts = card.locator("ol.ql6-parts > li");
  const n0 = await parts.count();
  await card.locator('[data-ql6="part-start"]').click();
  await card.locator('[data-ql6="part-input"]').fill("A line on why this agent");
  await card.locator('[data-ql6="part-add"]').click();
  await expect(parts).toHaveCount(n0 + 1);
  await page.keyboard.press("Escape");
  await card.locator('[data-ql6="part-rm"]').last().click();
  await expect(parts).toHaveCount(n0);
  await expect.poll(() => toastText(page)).toMatch(/^Removed from .+\./);
  await undo(page);
  await expect(parts).toHaveCount(n0 + 1);
  await card.locator('[data-ql6="part-rm"]').last().click();
  await expect(parts).toHaveCount(n0);
});

test("QL7-J4 rename in the navy band: empty refused, Escape cancels to the pencil, Enter saves, Undo restores", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  await openLetters(page, SIZES[1]);
  const band = P(page).locator('[data-ql7="band"]');
  const name = (await band.locator('[data-ql6="desk-name"]').textContent())!.trim();
  await band.locator('[data-ql6="rename-pen"]').click();
  const input = band.locator('[data-ql6="rename-input"]');
  await expect(input).toBeFocused();
  await input.fill("");
  await input.press("Enter");
  await expect(band).toContainText("Give the letter a name.");
  await input.press("Escape");
  await expect(band.locator('[data-ql6="desk-name"]')).toHaveText(name);
  await expect(band.locator('[data-ql6="rename-pen"]')).toBeFocused();
  await band.locator('[data-ql6="rename-pen"]').click();
  await input.fill(`${name} (tested)`);
  await shot(page, "05-renaming");
  await input.press("Enter");
  await expect(band.locator('[data-ql6="desk-name"]')).toHaveText(`${name} (tested)`);
  await expect(band.locator('[data-ql6="rename-pen"]')).toBeFocused();
  await undo(page);
  await expect(band.locator('[data-ql6="desk-name"]')).toHaveText(name);
});

test("QL7-J5 Use for new queries from the band shows the toast with Undo", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  await openLetters(page, SIZES[1]);
  const other = await P(page).locator('[data-ql6="tray"] [data-ql6="row"]:not(:has([data-ql6="in-use"]))').first().getAttribute("data-id");
  const was = await P(page).locator('[data-ql6="tray"] [data-ql6="row"]:has([data-ql6="in-use"])').first().getAttribute("data-id");
  await selectLetter(page, other!);
  await P(page).locator('[data-ql7="band"] [data-ql6="use"]').click();
  await page.waitForTimeout(800);
  await expect(P(page).locator('[data-ql7="band"] [data-ql6="desk-in-use"]')).toBeVisible();
  await expect.poll(() => toastText(page)).toMatch(/^New queries now go out with .+\./);
  await undo(page);
  await expect(P(page).locator(`[data-ql6="row"][data-id="${was}"] [data-ql6="in-use"]`)).toHaveCount(1);
});

test("QL7-P the phone page is unchanged from baseline (390)", async ({ page }) => {
  test.skip(!BASE || !!BREAK, "QL7_BASE only");
  const basePath = `${BASE}/phone-390.png`;
  expect(existsSync(basePath)).toBe(true);
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, "/materials/letters", SIZES[1]);
  await page.setViewportSize(PHONE);
  await page.goto("/materials/letters");
  await page.waitForTimeout(3000);
  const now = await page.screenshot();
  if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/09-phone-390.png`, now); }
  const diff = await pxDiff(page, readFileSync(basePath), now);
  console.log("[QL7-P]", JSON.stringify(diff));
  expect(diff.size).toBe(true);
  expect(diff.of).toBeGreaterThan(300_000);
  expect(diff.px).toBe(0);
});

/* ══ the screenshots beside the ref (QL7_SHOTS): on load, the workspace filling the window on each tab, the very bottom ══ */
for (const size of [SIZES[2], SIZES[1], SIZES[0]]) {
  test(`QL7-SHOTS at ${size.width}x${size.height}`, async ({ page }) => {
    test.skip(!SHOTS || !!BREAK, "QL7_SHOTS only");
    await openLetters(page, size);
    await selectLetter(page, LONG);
    await wheelPageTop(page);
    await shot(page, "10-load");
    for (const tab of ["letter", "results"] as const) {
      await setTab(page, tab);
      await page.evaluate(() => {
        const dk = document.querySelector('[data-ql="page"] [data-ql6="workspace"]') as HTMLElement;
        let p: HTMLElement | null = dk.parentElement;
        while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
        p!.scrollTop += dk.getBoundingClientRect().top - p!.getBoundingClientRect().top - 16;
      });
      await shot(page, `11-workspace-${tab}`);
    }
    await page.evaluate(() => { const pg = document.querySelector('[data-ql="page"]') as HTMLElement; let p: HTMLElement | null = pg.parentElement; while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement; p!.scrollTop = p!.scrollHeight; });
    await shot(page, "12-bottom");
  });
}

/* ══ last: a sent letter with no comps recorded takes ONE save (no undo by design; the run exports nothing) ══ */
test("QL7-M a sent letter with no comps: ticks write nothing until Save; Escape discards; after Save the chips have no crosses", async ({ page }) => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");
  let found: { ms: string; id: string } | null = null;
  for (const ms of ["cv25-ms", "msv12-ms", MS]) {
    await openLetters(page, SIZES[1], ms);
    const ids = await P(page).locator('[data-ql6="tray"] [data-ql6="row"]').evaluateAll((es) => es.map((e) => e.getAttribute("data-id")!));
    for (const id of ids) {
      await selectLetter(page, id);
      if (await P(page).locator('[data-ql6="comps"][data-once="true"]').count()) { found = { ms, id }; break; }
    }
    if (found) break;
  }
  console.log("[QL7-M] population", JSON.stringify(found));
  expect(found).not.toBeNull();
  const comps = P(page).locator('[data-ql6="comps"]');
  await comps.locator('[data-ql6="comp-add"]').click();
  const multi = comps.locator('[data-ql7="multi"]');
  await expect(multi).toContainText("You can't change these once saved, because this letter has already gone out.");
  await multi.locator('[data-ql7="tick"]').first().click();
  await expect(multi.locator('[data-ql7="tick"]').first()).toHaveAttribute("aria-checked", "true");
  /* the tick shows only on a ticked box (it once showed on every empty one) */
  const shows = await multi.locator('[data-ql7="tick"]').evaluateAll((es) => es.map((e) => [e.getAttribute("aria-checked"), getComputedStyle(e.querySelector(".ql7-tk svg")!).opacity]));
  console.log("[QL7-M] ticks", JSON.stringify(shows));
  expect(shows.length).toBeGreaterThan(1);
  for (const [on, op] of shows) expect(op).toBe(on === "true" ? "1" : "0");
  await expect(comps.locator('[data-ql6="chip"]')).toHaveCount(0); /* nothing written yet */
  await page.keyboard.press("Escape");
  await expect(multi).toHaveCount(0);
  await page.waitForTimeout(600);
  await expect(comps.locator('[data-ql6="chip"]')).toHaveCount(0);
  await expect(comps).toHaveAttribute("data-once", "true");
  await comps.locator('[data-ql6="comp-add"]').click();
  await expect(multi.locator('[data-ql7="tick"][aria-checked="true"]')).toHaveCount(0); /* discarded */
  await multi.locator('[data-ql7="tick"]').nth(0).click();
  await multi.locator('[data-ql7="tick"]').nth(1).click();
  await shot(page, "06-comps-multi");
  await multi.locator('[data-ql7="save-comps"]').click();
  await page.waitForTimeout(1200);
  await expect(comps.locator('[data-ql6="chip"]')).toHaveCount(2);
  await expect(comps.locator('[data-ql6="chip-rm"]')).toHaveCount(0);
  await expect(comps).toContainText("Comps are fixed once a letter has gone out.");
  await shot(page, "07-comps-saved");
});
