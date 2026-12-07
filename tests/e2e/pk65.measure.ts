/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v65 — the recomposed page, the landing-page day one and How it works, measured on the emulator's
 * built bundle. Only M4 writes, and it restores in the same run; New package opens the drawer and is closed unsaved.
 *
 *   npm run e2e:emu -- tests/e2e/pk65.measure.ts --project=measure --workers=1
 *
 * Fixture: the committed harness snapshot, unchanged.
 *   seed-ms-1      everyday: sent packages, seed-pkg-3 in use (opens by default), seed-pkg-2 retired
 *   cv25-ms        a second manuscript: cv25-pkg-coast never sent
 *   cv25-ms-empty  day one: no package at all
 *
 *   M1   160px side margins at 1280 and 1512 (card, Your packages, desk, chart)
 *   M2   the card's heading and line are one line each, nothing clipped, no overlap with the buttons; the buttons drop
 *        beneath when they don't fit (1512, 1280, 1100)
 *   M3   the list is sticky (and scrolls itself inside the port); the open package scrolls away under it
 *   M4   exactly one In use pill in the list (beside the line, first), plus one on the header — made in use on msv12-ms
 *        and undone from its toast, the stored value polled back (the one measure here that writes)
 *   M5   no tablist; the open package's parts top to bottom in the brief's order
 *   M6   What came back: each segment's fill is STAGE_COLOURS' band for its group, and the counts sum to sent
 *   M7   day one: four inert, aria-hidden, unclipped, unscaled pictures and a two-line h1
 *   M8   How it works: arrival (top, focus on Back), return by Back / Escape / the browser's Back (scroll, open package,
 *        focus on How it works restored), + New package returns and opens the drawer, ?how=1 with no packages is day one
 *   M9   no sideways overflow (1512, 1280, 1100; workspace, day one, How it works)
 *   M10  the card's top is the same in every populated state
 *   D    every deep link still lands (carried from pk63/pk64.measure, retired by v65)
 *
 * PK65_SHOTS=<dir> keeps screenshots. PK65_BREAK=all (or a comma list of BREAKS keys) plants each break in its own test.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { openRoute } from "./measure";
import { STAGE_COLOURS } from "../../src/lib/stageColours";

const SHOTS = process.env.PK65_SHOTS ?? "";
const BREAK = process.env.PK65_BREAK ?? "";
test.describe.configure({ mode: BREAK ? "default" : "serial" });
test.setTimeout(300_000);

const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const UNSENT = "cv25-ms";
const UNSENT_PKG = "cv25-pkg-coast";
const EMPTY = "cv25-ms-empty";

const BREAKS: Record<string, string> = {
  margins: ".pk65-margins.pk65-margins.pk65-margins { padding-left: 120px !important; padding-right: 120px !important; }",
  wrap: ".pk65 .mex.pk65-exh .mex-t > .mex-p { white-space: normal !important; max-width: 300px !important; }",
  overlap: ".pk65 .mex.pk65-exh .mex-in { position: relative; } .pk65 .mex.pk65-exh .mex-b { position: absolute !important; left: 0; top: 0; }",
  sticky: ".pk65 .pk65-tray { position: static !important; }",
  inuse: ".pk65 .pk65-vr .pk65-upl { display: none !important; }",
  order: ".pk65 .pk65-ob-s[data-s='goes'] { display: flex !important; flex-direction: column-reverse !important; }",
  fill: ".pk65 .pk65-sg { --sg-bg: #cccccc !important; }",
  picture: ".pk65 .pk65-lp-v { max-height: 80px !important; overflow: hidden !important; }",
  how: ".pk65 [data-pk65='back'] { display: none !important; }",
  sideways: ".pk65 .pk65-ws, .pk65 .pk65-lp { min-width: 3000px !important; }",
  /* the card moves only while the retired list shows: one populated state differs from the rest */
  top: ".pk65:has([data-pk64-view='ret']) .mex.pk65-exh { margin-top: 52px !important; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");
const variants = (...k: string[]): string[][] => { const on = keys.filter((x) => k.includes(x)); return on.length ? on.map((x) => [x]) : [[]]; };
const tag = (v: string[]) => (v.length ? ` [break: ${v.join(",")}]` : "");

async function open(page: Page, route: string, ms: string, size: { width: number; height: number }, css = "") {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  if (css) await page.addInitScript((c) => {
    const add = () => { const s = document.createElement("style"); s.textContent = c as string; document.head.appendChild(s); };
    if (document.head) add(); else document.addEventListener("DOMContentLoaded", add);
  }, css);
  await openRoute(page, route, size);
  await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(`${ROOT} [data-pk65="landing"], ${ROOT} [data-pk65="workspace"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}
/** the page's scroller: the nearest ancestor of the page root that scrolls */
const SCROLLER = `(() => { let p = [...document.querySelectorAll("${ROOT}")].find((x) => x.getClientRects().length)?.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement; return p; })()`;
const scrollTo = (page: Page, y: number) => page.evaluate(`(${SCROLLER}).scrollTop = ${y}`);
const scrollTop = (page: Page) => page.evaluate(`Math.round((${SCROLLER}).scrollTop)`) as Promise<number>;

/** an element's distance from each side of the scroller, and its top below the scroller's top */
const edges = (page: Page, sel: string) => page.evaluate(([s, sc]) => {
  const port = (0, eval)(sc as string) as HTMLElement;
  const p = port.getBoundingClientRect();
  const e = [...document.querySelectorAll<HTMLElement>(s as string)].find((x) => x.getClientRects().length);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  const r1 = (n: number) => Math.round(n * 10) / 10;
  /* the scroller's own scrollbar is not page margin */
  const bar = port.offsetWidth - port.clientWidth;
  return { left: r1(r.left - p.left), right: r1(p.right - bar - r.right), top: r1(r.top - p.top), w: r1(r.width), h: r1(r.height) };
}, [sel, SCROLLER]);

/* ══ M1 — 160px margins ══ */
for (const size of [{ width: 1280, height: 800 }, { width: 1512, height: 900 }]) for (const v of variants("margins")) {
  test(`M1 160px margins at ${size.width}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, size, broken(...v));
    const got: Record<string, Awaited<ReturnType<typeof edges>>> = {};
    for (const [k, sel] of [["card", `${ROOT} [data-mex="card"]`], ["yours", `${ROOT} [data-pk65="yours"]`], ["desk", `${ROOT} [data-pk62="desk"]`], ["chart", `${ROOT} [data-pk63="chart"]`]] as const) got[k] = await edges(page, sel);
    console.log(`[M1 ${size.width}]`, JSON.stringify(got));
    for (const k of Object.keys(got)) {
      expect(got[k], `${k} on the page`).toBeTruthy();
      expect(Math.abs(got[k]!.left - 160), `${k} left`).toBeLessThanOrEqual(0.5);
      if (k !== "chart") expect(Math.abs(got[k]!.right - 160), `${k} right`).toBeLessThanOrEqual(0.5);
    }
    await shot(page, `m1-${size.width}`);
  });
}

/* ══ M2 — the card's words on one line each; the buttons beside or beneath, never over them ══ */
const cardShape = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const q = (s: string) => el.querySelector<HTMLElement>(s)!;
  const lines = (e: HTMLElement) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
  const box = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
  const h = q('[data-mex="heading"]'), p = q('[data-mex="line"]'), b = q('[data-mex="aside"]'), t = h.parentElement!;
  const tb = box(t), bb = box(b);
  const clipped = (e: HTMLElement) => e.scrollWidth > e.clientWidth + 1;
  const overlap = !(bb.l >= tb.r - 0.5 || bb.r <= tb.l + 0.5 || bb.t >= tb.b - 0.5 || bb.b <= tb.t + 0.5);
  const card = box(q('[data-mex="card"]'));
  return { hLines: lines(h), pLines: lines(p), hClip: clipped(h), pClip: clipped(p), overlap, beside: bb.l >= tb.r - 0.5, beneath: bb.t >= tb.b - 0.5,
    inCard: bb.r <= card.r + 0.5 && tb.r <= card.r + 0.5 };
}, ROOT);
for (const size of [{ width: 1512, height: 900 }, { width: 1280, height: 800 }, { width: 1100, height: 800 }]) for (const v of variants("wrap", "overlap")) {
  test(`M2 the card at ${size.width}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, size, broken(...v));
    const r = await cardShape(page);
    console.log(`[M2 ${size.width}]`, JSON.stringify(r));
    if (size.width > 1100) { expect(r.hLines, "heading on one line").toBe(1); expect(r.pLines, "line on one line").toBe(1); }
    expect(r.hClip || r.pClip, "text hidden").toBe(false);
    expect(r.overlap, "buttons over the words").toBe(false);
    expect(r.beside || r.beneath, "buttons beside or beneath").toBe(true);
    /* at 1512 the reference has them beside the words; with this harness's classic 8px scrollbar too */
    if (size.width >= 1512) expect(r.beside, "at 1512 the buttons sit beside the words").toBe(true);
    expect(r.inCard, "everything inside the card").toBe(true);
    await shot(page, `m2-${size.width}`);
  });
}

/* ══ M3 — the list is sticky; only the list ══ */
for (const v of variants("sticky")) {
  test(`M3 the list stays in view as the page scrolls${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 }, broken(...v));
    const before = { tray: await edges(page, `${ROOT} [data-pk62="list"]`), open: await edges(page, `${ROOT} [data-pk62="open"]`) };
    const deskTop = (await edges(page, `${ROOT} [data-pk62="desk"]`))!.top;
    await scrollTo(page, deskTop + 300);
    await page.waitForTimeout(300);
    const after = { tray: await edges(page, `${ROOT} [data-pk62="list"]`), open: await edges(page, `${ROOT} [data-pk62="open"]`), desk: await edges(page, `${ROOT} [data-pk62="desk"]`), port: await page.evaluate(`(${SCROLLER}).clientHeight`) as number };
    const pos = await page.evaluate(([root]) => {
      const el = [...document.querySelectorAll<HTMLElement>(root as string)].find((x) => x.getClientRects().length)!;
      return [...el.querySelectorAll<HTMLElement>("*")].filter((x) => getComputedStyle(x).position === "sticky" && x.getClientRects().length).map((x) => x.getAttribute("data-pk62") ?? x.className);
    }, [ROOT]);
    console.log("[M3]", JSON.stringify({ before, after, pos }));
    /* v66 re-pointed: the list's box sticks at its `top: 16px`, or higher only where the desk's bottom pushes it up (sticky
       never leaves its grid area). v65's "4px" was that push at v65's sizes, not the rule; v66's smaller list stays at 16. */
    const held = Math.min(16, after.desk!.top + after.desk!.h - after.tray!.h);
    expect(Math.abs(after.tray!.top - held), `the list's box holds at ${held}px under the port`).toBeLessThanOrEqual(2);
    expect(after.open!.top, "the open package scrolled").toBeLessThan(before.open!.top - 200);
    expect(after.tray!.top + after.tray!.h, "the list fits the port").toBeLessThanOrEqual(after.port + 1);
    expect(pos, "only the list is sticky").toEqual(["list"]);
  });
}

/* ══ M4 — one In use pill in the list, one on the header. ⚠️ The fixture has no package in use (seed-ms-1's
   activePackageId names a deleted package), so this makes msv12-pkg-2 in use and puts it back with the toast's Undo,
   then polls the emulator until the stored value is back (v64's pattern; nothing navigates before the Undo). ══ */
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = (JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { uid: string }).uid;
async function storedActive(ms: string): Promise<string> {
  const r = await fetch(`${EMU}/users/${UID}/manuscripts/${ms}`, { headers: { Authorization: "Bearer owner" }, signal: AbortSignal.timeout(10_000) });
  const j = (await r.json()) as { fields?: { activePackageId?: { stringValue?: string } } };
  return j.fields?.activePackageId?.stringValue ?? "";
}
const vis = (page: Page, sel: string) => page.locator(`${ROOT} ${sel}`).locator("visible=true");
const inUseRead = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const shown = (s: string) => [...el.querySelectorAll<HTMLElement>(s)].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== "hidden");
  const tile = shown('[data-pk62="list"] [data-pk65="tile-in-use"]').map((x) => x.closest("[data-pk62-row]")!.getAttribute("data-pk62-row"));
  const first = [...el.querySelectorAll<HTMLElement>('[data-pk62="list"] [data-pk63="tile"]')].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
  /* the pill sits beside the tile's line: same row, to its right */
  const pill = shown('[data-pk62="list"] [data-pk65="tile-in-use"]')[0];
  const line = pill?.closest("[data-pk62-row]")?.querySelector<HTMLElement>('[data-pk63="tile-line"]');
  const beside = pill && line ? Math.abs(pill.getBoundingClientRect().top + pill.getBoundingClientRect().height / 2 - (line.getBoundingClientRect().top + line.getBoundingClientRect().height / 2)) <= 3 && pill.getBoundingClientRect().left >= line.getBoundingClientRect().right - 0.5 : false;
  return { tile, first: first?.getAttribute("data-pk62-row"), beside, header: shown('[data-pk63="band"] [data-pk62="in-use"]').length,
    open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id"), tabs: el.querySelectorAll(".mut-tab, [data-mut]").length };
}, ROOT);
for (const v of variants("inuse")) {
  test(`M4 one In use in the list, one on the header${tag(v)}`, async ({ page }) => {
    const MS = "msv12-ms", IN = "msv12-pkg-2";
    await open(page, ROUTE, MS, { width: 1512, height: 900 }, broken(...v));
    const was = await storedActive(MS);
    expect(was, "nothing of this test's is in use before it starts").not.toBe(IN);
    const before = await inUseRead(page);
    await vis(page, `[data-pk62="list"] [data-pk62-row="${IN}"]`).first().click();
    await vis(page, '[data-pk62="open"] [data-pk62="use"]').first().click();
    await expect(page.locator(".sa-toast-undo:visible").last()).toBeVisible({ timeout: 3000 });
    await page.waitForTimeout(300);
    let during: Awaited<ReturnType<typeof inUseRead>>;
    try { during = await inUseRead(page); await shot(page, "m4"); } finally {
      await page.locator(".sa-toast-undo:visible").last().click({ timeout: 3000 });
    }
    await expect.poll(() => storedActive(MS), { timeout: 10_000, message: "the Undo reached the database" }).toBe(was);
    await page.waitForTimeout(300);
    const after = await inUseRead(page);
    console.log(`[M4${tag(v)}]`, JSON.stringify({ was, before, during: during!, after }));
    expect(before.tile, "nothing in use: no pill").toEqual([]);
    expect(during!.tile, "exactly one pill in the list, on the package in use").toEqual([IN]);
    expect(during!.first, "In use first").toBe(IN);
    expect(during!.beside, "the pill beside the tile's line").toBe(true);
    expect(during!.open).toBe(IN);
    expect(during!.header, "one In use on the open package's header").toBe(1);
    expect(during!.tabs, "no corner tab").toBe(0);
    expect(after.tile, "after Undo nothing is in use").toEqual([]);
  });
}

/* ══ M5 — no tabs; the parts in order ══ */
for (const v of variants("order")) {
  test(`M5 one view, the parts in order${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 }, broken(...v));
    const r = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const o = el.querySelector<HTMLElement>('[data-pk62="open"]')!;
      const top = (s: string) => { const e = o.querySelector<HTMLElement>(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top) : null; };
      return { tablist: el.querySelectorAll('[role="tablist"], [role="tab"]').length,
        tops: [top('[data-pk65="goes"]'), top('[data-pk65="then"]'), top('[data-pk65="asks"]'), top('[data-pk62="lock-line"]'), top('[data-s="came"] > h3'), top('[data-pk65="queries"]')] };
    }, ROOT);
    console.log("[M5]", JSON.stringify(r));
    expect(r.tablist).toBe(0);
    expect(r.tops.every((n) => n != null)).toBe(true);
    for (let k = 1; k < r.tops.length; k++) expect(r.tops[k]!, `part ${k} below part ${k - 1}`).toBeGreaterThanOrEqual(r.tops[k - 1]!);
    await shot(page, "m5");
  });
}

/* ══ M6 — STAGE_COLOURS fills; the counts sum to sent ══ */
const GROUP_STAGE: Record<string, keyof typeof STAGE_COLOURS> = { full: "full", partial: "partial", waiting: "queried", closed: "closed" };
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`; };
for (const v of variants("fill")) {
  test(`M6 What came back in the stage colours, counts summing to sent${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 }, broken(...v));
    const r = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const o = el.querySelector<HTMLElement>('[data-pk62="open"]')!;
      const segs = [...o.querySelectorAll<HTMLElement>('[data-pk65="seg"]')].map((s) => ({ g: s.dataset.g!, n: Number(s.dataset.n), bg: getComputedStyle(s).backgroundColor }));
      const fig = o.querySelector('[data-s="came"]')?.textContent ?? "";
      const rows = o.querySelectorAll('[data-pk65="queries"] [data-pk63="qrow"], [data-pk65="queries"] tbody tr, [data-pk65="queries"] [role="row"]:not(:first-child)').length;
      return { segs, fig, rows };
    }, ROOT);
    const sent = Number(/(\d+)\s+of\s+(\d+)/.exec(r.fig)?.[2] ?? NaN);
    console.log("[M6]", JSON.stringify({ ...r, fig: r.fig.slice(0, 120), sent }));
    expect(r.segs.length).toBeGreaterThan(0);
    for (const s of r.segs) expect(s.bg, s.g).toBe(rgb(STAGE_COLOURS[GROUP_STAGE[s.g]].band));
    expect(r.segs.reduce((a, s) => a + s.n, 0)).toBe(sent);
    await shot(page, "m6");
  });
}

/* ══ M7 — day one ══ */
for (const size of [{ width: 1512, height: 900 }, { width: 1280, height: 800 }]) for (const v of variants("picture")) {
  test(`M7 day one at ${size.width}: four inert pictures, nothing clipped, a two-line h1${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EMPTY, size, broken(...v));
    const r = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const pics = [...el.querySelectorAll<HTMLElement>('[data-pk65="picture"]')].map((p) => {
        const pr = p.getBoundingClientRect();
        let scaled = false;
        for (let a: HTMLElement | null = p; a && a !== el; a = a.parentElement) { const t = getComputedStyle(a).transform; if (t !== "none" && !/^matrix\(1, 0, 0, 1,/.test(t)) scaled = true; }
        const out = [...p.querySelectorAll<HTMLElement>("*")].filter((c) => c.getClientRects().length).filter((c) => {
          const r = c.getBoundingClientRect();
          return r.left < pr.left - 1 || r.right > pr.right + 1 || r.top < pr.top - 1 || r.bottom > pr.bottom + 1;
        }).length;
        const clipsSelf = p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1;
        return { k: p.dataset.picture, inert: p.hasAttribute("inert"), hidden: p.getAttribute("aria-hidden"), out, clipsSelf, scaled, focusable: p.querySelectorAll("button, a, input, [tabindex]").length };
      });
      const h1 = el.querySelector<HTMLElement>("h1")!;
      const rg = document.createRange(); rg.selectNodeContents(h1);
      return { pics, h1Lines: new Set([...rg.getClientRects()].map((x) => Math.round(x.top))).size, h1: h1.innerText, h1s: el.querySelectorAll("h1").length,
        cards: el.querySelectorAll('[data-mex="card"], [data-pk62="list"], [data-pk63="chart"]').length };
    }, ROOT);
    console.log(`[M7 ${size.width}]`, JSON.stringify(r));
    expect(r.pics.map((p) => p.k)).toEqual(["hero", "bundle", "attach", "results"]);
    for (const p of r.pics) {
      expect(p.inert && p.hidden === "true", `${p.k} inert and hidden`).toBe(true);
      expect(p.out, `${p.k}: parts outside the frame`).toBe(0);
      expect(p.clipsSelf, `${p.k} clips its own content`).toBe(false);
      expect(p.scaled, `${p.k} scaled`).toBe(false);
    }
    expect(r.h1s).toBe(1);
    expect(r.h1Lines).toBe(2);
    expect(r.h1.replace(/\s+/g, " ")).toBe("Find which package lands.");
    expect(r.cards, "no card, list or chart on day one").toBe(0);
    await page.evaluate(`(${SCROLLER}).scrollTop = 0`);
    await shot(page, `m7-${size.width}`);
  });
}

/* ══ M8 — How it works ══ */
const howState = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const a = document.activeElement as HTMLElement | null;
  return {
    landing: !!el.querySelector('[data-pk65="landing"][data-mode="how"]')?.getClientRects().length,
    workspace: !!el.querySelector('[data-pk65="workspace"]')?.getClientRects().length,
    open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null,
    focus: a?.getAttribute("data-pk65") ?? a?.getAttribute("data-mex") ?? a?.tagName ?? null,
    search: location.hash.includes("?") ? location.hash.slice(location.hash.indexOf("?")) : location.search,
    drawer: document.querySelectorAll('[data-pk62="drawer"]').length,
  };
}, ROOT);
const RETURNS = ["back button", "Escape", "browser Back"] as const;
for (const how of RETURNS) for (const v of variants("how")) {
  test(`M8 How it works and back by the ${how}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 }, broken(...v));
    await page.locator(`${ROOT} [data-pk62-row="seed-pkg-1"]`).locator("visible=true").first().click();
    /* scrolled, with How it works still on screen: a click on a button off screen would first scroll it into view (as
       Playwright's click does), so the position the page leaves from is the one the button is visible at */
    await scrollTo(page, 60);
    await page.waitForTimeout(200);
    const y0 = await scrollTop(page);
    expect(y0, "the page is scrolled").toBe(60);
    /* on screen means inside the scroller's box, which starts below the tab bar — not the window's top */
    const howAt = (await edges(page, `${ROOT} [data-pk65="how"]`))!;
    expect(howAt.top, "How it works is inside the scroller's view before the click").toBeGreaterThanOrEqual(0);
    /* a trace for the report: which element scrolls, and every write to its scrollTop (value and caller) until the read */
    const port = await page.evaluate(`(() => { const p = ${SCROLLER}; const w = window; w.__pk65St = [];
      const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
      Object.defineProperty(p, "scrollTop", { configurable: true, get() { return d.get.call(this); },
        set(v) { w.__pk65St.push([v, (new Error().stack || "").split("\\n").slice(2, 4).join(" < ").replace(/https?:[^ )]+\\//g, "")]); d.set.call(this, v); } });
      return (p.id ? "#" + p.id : "") + "." + String(p.className).split(" ").join("."); })()`) as string;
    await page.locator(`${ROOT} [data-pk65="how"]`).locator("visible=true").first().click();
    await page.waitForTimeout(500);
    const there = { ...(await howState(page)), y: await scrollTop(page) };
    await shot(page, "m8-how");
    if (how === "back button") await page.locator(`${ROOT} [data-pk65="back"]`).click({ timeout: 5_000 });
    else if (how === "Escape") await page.keyboard.press("Escape");
    else await page.goBack();
    await page.waitForTimeout(600);
    const back = { ...(await howState(page)), y: await scrollTop(page) };
    const trace = await page.evaluate("window.__pk65St");
    console.log(`[M8 ${how}]`, JSON.stringify({ y0, port, there, back, trace }));
    expect(there.landing && !there.workspace, "the landing page in place of the workspace").toBe(true);
    expect(there.search).toContain("how=1");
    expect(there.y, "arrives at the top").toBe(0);
    expect(there.focus, "focus on Back").toBe("back");
    expect(back.landing).toBe(false);
    expect(back.workspace).toBe(true);
    expect(back.search).not.toContain("how=1");
    expect(Math.abs(back.y - y0), "scroll restored").toBeLessThanOrEqual(2);
    expect(back.open, "the open package kept").toBe("seed-pkg-1");
    expect(back.focus, "focus on How it works").toBe("how");
  });
}
test("M8 + New package from How it works returns and opens the drawer", async ({ page }) => {
  await open(page, `${ROUTE}?how=1`, EVERYDAY, { width: 1512, height: 900 });
  const there = await howState(page);
  await page.locator(`${ROOT} [data-pk65="hero-new"]`).click();
  await page.waitForTimeout(600);
  const back = await howState(page);
  console.log("[M8 new]", JSON.stringify({ there, back }));
  expect(there.landing).toBe(true);
  expect(back.landing).toBe(false);
  expect(back.workspace).toBe(true);
  expect(back.drawer).toBe(1);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  const closed = await howState(page);
  expect(closed.drawer, "Escape closes the drawer first and leaves the page").toBe(0);
  expect(closed.workspace).toBe(true);
});
test("M8 Escape closes an open picker before it leaves How it works", async ({ page }) => {
  await open(page, `${ROUTE}?pkg=${UNSENT_PKG}&tab=let`, UNSENT, { width: 1512, height: 900 });
  const opts = () => page.locator(`${ROOT} [data-pk62-opts]`).locator("visible=true").count();
  expect(await opts(), "the picker is open").toBe(1);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  expect(await opts(), "Escape closed the picker").toBe(0);
  expect((await howState(page)).workspace).toBe(true);
});
test("M8 ?how=1 with no packages is just day one", async ({ page }) => {
  await open(page, `${ROUTE}?how=1`, EMPTY, { width: 1512, height: 900 });
  const r = await page.evaluate((root) => {
    const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
    return { mode: el.querySelector('[data-pk65="landing"]')?.getAttribute("data-mode"), back: el.querySelectorAll('[data-pk65="back"]').length };
  }, ROOT);
  console.log("[M8 day one]", JSON.stringify(r));
  expect(r).toEqual({ mode: "day-one", back: 0 });
});

/* ══ M9 — nothing goes sideways ══ */
const sideways = (page: Page) => page.evaluate((sc) => {
  const port = (0, eval)(sc as string) as HTMLElement;
  return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, port: port.scrollWidth - port.clientWidth };
}, SCROLLER);
for (const size of [{ width: 1512, height: 900 }, { width: 1280, height: 800 }, { width: 1100, height: 800 }]) for (const v of variants("sideways")) {
  test(`M9 no sideways overflow at ${size.width}${tag(v)}`, async ({ page }) => {
    const got: Record<string, Awaited<ReturnType<typeof sideways>>> = {};
    await open(page, ROUTE, EVERYDAY, size, broken(...v)); got.workspace = await sideways(page);
    await open(page, `${ROUTE}?how=1`, EVERYDAY, size, broken(...v)); got.how = await sideways(page);
    await open(page, ROUTE, EMPTY, size, broken(...v)); got.dayOne = await sideways(page);
    console.log(`[M9 ${size.width}]`, JSON.stringify(got));
    for (const [k, s] of Object.entries(got)) { expect(s.doc, `${k} document`).toBeLessThanOrEqual(0); expect(s.port, `${k} scroller`).toBeLessThanOrEqual(0); }
  });
}

/* ══ M10 — the card's top holds in every populated state ══ */
for (const v of variants("top")) {
  test(`M10 the card's top is the same in every populated state${tag(v)}`, async ({ page }) => {
    const tops: Record<string, number> = {};
    /* read at the top of the page: `?pkg=` scrolls to the desk on purpose, which is not the card moving */
    const card = async () => { await scrollTo(page, 0); await page.waitForTimeout(150); return (await edges(page, `${ROOT} [data-mex="card"]`))!.top; };
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 }, broken(...v)); tops.inUse = await card();
    await page.locator(`${ROOT} [data-pk62-row="seed-pkg-1"]`).locator("visible=true").first().click(); await page.waitForTimeout(300); tops.another = await card();
    await page.locator(`${ROOT} [data-pk65="view"][data-k="ret"]`).click(); await page.waitForTimeout(300); tops.retired = await card();
    await open(page, ROUTE, UNSENT, { width: 1512, height: 900 }, broken(...v)); tops.second = await card();
    await open(page, `${ROUTE}?pkg=${UNSENT_PKG}`, UNSENT, { width: 1512, height: 900 }, broken(...v)); tops.unsent = await card();
    console.log("[M10]", JSON.stringify(tops));
    const vals = Object.values(tops);
    expect(Math.max(...vals) - Math.min(...vals)).toBeLessThanOrEqual(0.5);
  });
}

/* ══ D — the deep links (carried from pk63.measure PK63-D and pk64.measure PK64-D) ══ */
const openId = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  return {
    open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null,
    pressed: [...el.querySelectorAll('[data-pk62-row][aria-pressed="true"]')].map((x) => x.getAttribute("data-pk62-row")),
    retiredShown: el.querySelectorAll('[data-pk64-view="ret"] [data-pk63="tile"]').length,
    retiredPill: el.querySelectorAll('[data-pk62="retired-pill"]').length,
    drawer: document.querySelectorAll('[data-pk62="drawer"]').length,
    drawerTitle: document.querySelector("#k62-hdrT")?.textContent ?? null,
    opts: [...el.querySelectorAll("[data-pk62-opts]")].map((x) => x.getAttribute("data-pk62-opts")),
  };
}, ROOT);
const DEEP: { name: string; ms: string; search: string; want: (r: Awaited<ReturnType<typeof openId>>) => void }[] = [
  { name: "?pkg= opens that package", ms: EVERYDAY, search: "?pkg=seed-pkg-1", want: (r) => { expect(r.open).toBe("seed-pkg-1"); expect(r.pressed).toEqual(["seed-pkg-1"]); } },
  { name: "?pkg= a retired one shows the retired list", ms: EVERYDAY, search: "?pkg=seed-pkg-2", want: (r) => { expect(r.open).toBe("seed-pkg-2"); expect(r.retiredShown).toBeGreaterThan(0); expect(r.retiredPill).toBe(1); } },
  { name: "?tab=builder opens New package", ms: EVERYDAY, search: "?tab=builder", want: (r) => { expect(r.drawer).toBe(1); expect(r.drawerTitle).toBe("New package"); } },
  { name: "?new=1 opens New package", ms: EVERYDAY, search: "?new=1", want: (r) => { expect(r.drawer).toBe(1); expect(r.drawerTitle).toBe("New package"); } },
  { name: "?new=1&version= opens New package", ms: EVERYDAY, search: "?new=1&version=nope", want: (r) => { expect(r.drawer).toBe(1); } },
  { name: "?pkg=&tab=let opens the letter list", ms: UNSENT, search: `?pkg=${UNSENT_PKG}&tab=let`, want: (r) => { expect(r.open).toBe(UNSENT_PKG); expect(r.opts).toEqual(["let"]); } },
  { name: "?pkg=&tab=ver opens the version list", ms: UNSENT, search: `?pkg=${UNSENT_PKG}&tab=ver`, want: (r) => { expect(r.opts).toEqual(["ver"]); } },
  { name: "?pkg=&tab=syn opens the synopsis list", ms: UNSENT, search: `?pkg=${UNSENT_PKG}&tab=syn`, want: (r) => { expect(r.opts).toEqual(["syn"]); } },
];
for (const c of DEEP) {
  test(`D ${c.name}`, async ({ page }) => {
    await open(page, `${ROUTE}${c.search}`, c.ms, { width: 1512, height: 900 });
    await page.waitForTimeout(600);
    const r = await openId(page);
    console.log(`[D ${c.name}]`, JSON.stringify(r));
    c.want(r);
  });
}
test("D ?tab=tracking scrolls to the chart", async ({ page }) => {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, EVERYDAY);
  await openRoute(page, `${ROUTE}?tab=tracking`, { width: 1512, height: 900 });
  await expect(page.locator(`${ROOT} [data-pk63="chart"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1200);
  const top = (await edges(page, `${ROOT} [data-pk63="chart"]`))!.top;
  console.log("[D tracking]", top);
  expect(Math.abs(top)).toBeLessThan(160);
});
