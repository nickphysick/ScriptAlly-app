/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v9 — the page locks for Phase 1 (stage colours on the result bars) and Phase 2 ("How your letters
 * compare"), on the emulator fixture tests/e2e/ql9Emu.mjs (ql9-four: four live letters and one retired; ql9-nine: nine
 * live letters; ql9-one: one live letter and one retired).
 *
 *   QL9-1   every segment of the Results tab's bar and of the results line on "The letter" tab paints its group's stage
 *           colour (band and edge, read from src/lib/stageColours.ts as text); each segment's width equals the
 *           baseline's within 1px (tests/e2e/fixtures/ql9-widths.json, taken on the pre-v9 bundle with QL9_WIDTHS_WRITE=1).
 *   QL9-2   at 1288x650, 1440x900 and 900x800, with four letters and with nine:
 *           a  the card is under the workspace on both tabs, 32px below it, its edges equal to the workspace's within 1px;
 *           b  the sentence and the column order are the fixture's own (retired letters absent);
 *           c  the columns showing at once match the rule for the card's measured width; the count and arrows exist only
 *              when there are more letters than fit; each press moves one full set, lands with a column's left edge on
 *              the strip's left edge within 1px, and the end you have reached disables its arrow;
 *           d  no sideways overflow of the page;
 *           e  nothing in the card is editable: no field, and no button but the names and the arrows;
 *           f  each column's "{m} of {n}" equals the fixture's figures AND that letter's Results tab headline;
 *           g  clicking a column's name selects that letter on "The letter" tab and brings the workspace's top into view.
 *   QL9-3   one live letter (and one retired): no card.
 *
 *   QL9-LIVE  QL9_LIVE=1, against deployed dev with the test account, READ-ONLY (no seed, no write; selecting a letter
 *           and switching tabs are local state): at 1288x650 and 1440x900 every bar segment paints its stage colour; with
 *           two or more live letters the card sits 32px under the workspace with its edges, each column's figure equals
 *           that letter's Results headline, nothing in it is editable, and the page has no sideways overflow.
 *
 * QL9_SHOTS=<dir>: the full page and the card at 1288x650 and 1440x900, each beside the ref at the same size
 * (QL9_REF=<path to query-letters-v9.html>). Nothing here writes to the database except the fixture's own seed.
 */
import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openRoute } from "./measure";

test.describe.configure({ mode: process.env.QL9_RED ? "default" : "serial" });

type Row = { id: string; name: string; retired: boolean; inUse: boolean; sent: number; more: number; groups: Record<string, number> };
type Book = { title: string; rows: Row[]; live: number; order: string[]; lead: string; retired: string[]; shown: boolean };
let F: Record<string, Book> = {};
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/ql9Emu.mjs", ...a], { encoding: "utf8", timeout: 120_000 }).trim().split("\n").pop()!;

const SIZES = [{ width: 1288, height: 650 }, { width: 1440, height: 900 }, { width: 900, height: 800 }];
const WIDTHS = resolve("tests/e2e/fixtures/ql9-widths.json");
const WRITE_WIDTHS = process.env.QL9_WIDTHS_WRITE === "1";
const SHOTS = process.env.QL9_SHOTS ?? "";
const REF = process.env.QL9_REF ?? "";

/* the four groups' stage colours, read from the one table as text (the page must paint what the table says) */
const STAGE_OF: Record<string, string> = { full: "full", partial: "partial", waiting: "queried", closed: "closed" };
const table = readFileSync(resolve("src/lib/stageColours.ts"), "utf8");
const hexRgb = (h: string) => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
const stage = (s: string) => {
  const line = table.split("\n").find((l) => l.trim().startsWith(`${s}: { band:`))!;
  const band = /band: "(#[0-9a-f]{6})"/.exec(line)![1], edge = /edge: "(#[0-9a-f]{6})"/.exec(line)![1];
  return { band: hexRgb(band), edge: hexRgb(edge) };
};

const P = (page: Page) => page.locator('[data-ql="page"]');
const CARD = '[data-ql="page"] [data-ql9="cmp"]';

async function openBook(page: Page, ms: string, size: { width: number; height: number }) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, "/materials/letters", size);
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(600);
}
const setTab = async (page: Page, t: "letter" | "results") => { await P(page).locator(`[data-ql7="seg-b"][data-t="${t}"]`).click(); await page.waitForTimeout(600); };
const selectRow = async (page: Page, id: string) => { await P(page).locator(`[data-ql6="row"][data-id="${id}"]`).click(); await page.waitForTimeout(700); };
const toTop = (page: Page) => page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });

const LIVE = process.env.QL9_LIVE === "1";
test.beforeAll(() => {
  if (LIVE) return; /* the deployed dev page: no fixture, nothing written (QL9-LIVE only) */
  console.log(emu("seed"));
  F = JSON.parse(emu("facts")) as Record<string, Book>;
  expect(F["ql9-four"].live, "fixture: four live letters").toBe(4);
  expect(F["ql9-nine"].live, "fixture: nine live letters").toBe(9);
  expect(F["ql9-one"].shown, "fixture: one live letter").toBe(false);
});

/* ── QL9-1: the bars ── */
test.beforeEach(({}, info) => { test.skip(LIVE !== info.title.startsWith("QL9-LIVE"), LIVE ? "QL9_LIVE runs QL9-LIVE only" : "QL9_LIVE=1 only"); });

test("QL9-1 the result bars paint the stage colours, widths unchanged", async ({ page }) => {
  const book = F["ql9-four"];
  const base: Record<string, number> = !WRITE_WIDTHS && existsSync(WIDTHS) ? JSON.parse(readFileSync(WIDTHS, "utf8")) : {};
  const taken: Record<string, number> = {};
  const report: string[] = [];
  for (const size of SIZES.slice(0, 2)) {
    await openBook(page, "ql9-four", size);
    for (const r of book.rows.filter((x) => !x.retired && x.sent)) {
      await toTop(page);
      await selectRow(page, r.id);
      for (const [tab, probe] of [["letter", '[data-ql7="rln-part"]'], ["results", '[data-ql6="bar-part"]']] as const) {
        await setTab(page, tab);
        const segs = await P(page).locator(probe).evaluateAll((els) => els.map((e) => {
          const cs = getComputedStyle(e);
          return { k: (e as HTMLElement).dataset.k!, n: Number((e as HTMLElement).dataset.n), w: Math.round(e.getBoundingClientRect().width * 100) / 100, bg: cs.backgroundColor, sh: cs.boxShadow, title: e.getAttribute("title") };
        }));
        expect(segs.map((s) => `${s.k}:${s.n}`), `${r.name} ${tab}: the four groups`).toEqual(Object.entries(r.groups).filter(([, n]) => n).map(([k, n]) => `${k}:${n}`));
        for (const s of segs) {
          const want = stage(STAGE_OF[s.k]);
          const key = `${size.width}:${r.id}:${tab}:${s.k}`;
          taken[key] = s.w;
          report.push(`${key} w=${s.w} bg=${s.bg} want ${want.band} shadow=${s.sh}`);
          expect.soft(s.bg, `${key}: the band`).toBe(want.band);
          expect.soft(s.sh, `${key}: the edge inside`).toContain(want.edge);
          expect.soft(s.title, `${key}: the title names the group and count`).toMatch(new RegExp(`^${s.n} `));
          if (!WRITE_WIDTHS) {
            expect(base[key], `${key}: a baseline width`).toBeDefined();
            expect(Math.abs(s.w - base[key]), `${key}: width ${s.w} against baseline ${base[key]}`).toBeLessThanOrEqual(1);
          }
        }
      }
      await setTab(page, "letter");
    }
  }
  console.log(report.join("\n"));
  if (WRITE_WIDTHS) { mkdirSync(resolve("tests/e2e/fixtures"), { recursive: true }); writeFileSync(WIDTHS, `${JSON.stringify(taken, null, 1)}\n`); }
});

/* ── QL9-2: the card ── */
const geo = (page: Page) => page.evaluate(() => {
  const pg = document.querySelector('[data-ql="page"]') as HTMLElement;
  const dk = pg.querySelector('[data-ql6="workspace"]')!.getBoundingClientRect();
  const c = pg.querySelector('[data-ql9="cmp"]') as HTMLElement | null;
  const r = c?.getBoundingClientRect();
  return { dk: { top: dk.top, bottom: dk.bottom, left: dk.left, right: dk.right }, card: r ? { top: r.top, left: r.left, right: r.right, width: r.width } : null };
});
const stripState = (page: Page) => page.evaluate(() => {
  const s = document.querySelector('[data-ql="page"] [data-ql9="strip"]') as HTMLElement;
  const cols = [...s.querySelectorAll('[data-ql9="col"]')] as HTMLElement[];
  const sr = s.getBoundingClientRect();
  const w = cols[0].getBoundingClientRect().width;
  const visible = cols.filter((c) => { const r = c.getBoundingClientRect(); return r.left >= sr.left - 1 && r.right <= sr.right + 1; }).length;
  const nearest = Math.min(...cols.map((c) => Math.abs(c.getBoundingClientRect().left - sr.left)));
  const nav = document.querySelector('[data-ql="page"] [data-ql9="nav"]');
  const prev = nav?.querySelector('[data-ql9="prev"]') as HTMLButtonElement | null;
  const next = nav?.querySelector('[data-ql9="next"]') as HTMLButtonElement | null;
  return { colW: w, visible, nearest, count: nav?.querySelector('[data-ql9="count"]')?.textContent ?? null, prevOff: prev?.disabled ?? null, nextOff: next?.disabled ?? null, scrollLeft: s.scrollLeft };
});
const perView = (w: number) => (w >= 880 ? 4 : w >= 640 ? 3 : w >= 420 ? 2 : 1);
const count = (a: number, b: number, n: number) => `${a}${b > a ? `–${b}` : ""} of ${n}`;

for (const ms of ["ql9-four", "ql9-nine"]) {
  for (const size of SIZES) {
    test(`QL9-2 ${ms} at ${size.width}x${size.height}`, async ({ page }) => {
      const book = F[ms];
      await openBook(page, ms, size);
      const card = page.locator(CARD);
      await expect(card, "the card shows with two or more live letters").toHaveCount(1);

      /* a: under the workspace on both tabs */
      for (const t of ["letter", "results"] as const) {
        await toTop(page);
        await setTab(page, t);
        const g = await geo(page);
        expect(g.card, `${t}: the card`).not.toBeNull();
        expect(Math.abs(g.card!.top - g.dk.bottom - 32), `${t}: 32px under the workspace (${g.card!.top - g.dk.bottom})`).toBeLessThanOrEqual(1);
        expect(Math.abs(g.card!.left - g.dk.left), `${t}: left edge`).toBeLessThanOrEqual(1);
        expect(Math.abs(g.card!.right - g.dk.right), `${t}: right edge`).toBeLessThanOrEqual(1);
      }
      await setTab(page, "letter");

      /* b: the sentence and the order; retired letters absent */
      await expect(card.locator('[data-ql9="lead"]')).toHaveText(book.lead);
      expect(await card.locator('[data-ql9="col"]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.id))).toEqual(book.order);
      for (const id of book.retired) await expect(card.locator(`[data-ql9="col"][data-id="${id}"]`)).toHaveCount(0);

      /* c: columns at once, the count and the arrows */
      await card.scrollIntoViewIfNeeded();
      const cw = (await geo(page)).card!.width;
      const per = perView(cw);
      let st = await stripState(page);
      expect(st.visible, `card ${cw}px wide: ${per} columns at once`).toBe(Math.min(per, book.live));
      if (book.live <= per) {
        expect(st.count, "everything fits: no count").toBeNull();
        await expect(card.locator('[data-ql9="nav"]')).toHaveCount(0);
      } else {
        expect(st.count).toBe(count(1, per, book.live));
        expect(st.prevOff, "at the start: Earlier letters disabled").toBe(true);
        expect(st.nextOff).toBe(false);
        let a = 1;
        while (a + per - 1 < book.live) {
          await card.locator('[data-ql9="next"]').click();
          await page.waitForTimeout(900);
          a = Math.min(a + per, book.live - per + 1);
          st = await stripState(page);
          expect(st.count, "one full set on").toBe(count(a, a + per - 1, book.live));
          expect(st.nearest, "a column's left edge on the strip's left edge").toBeLessThanOrEqual(1);
          expect(st.prevOff).toBe(false);
        }
        expect(st.nextOff, "at the end: More letters disabled").toBe(true);
        await card.locator('[data-ql9="prev"]').click();
        await page.waitForTimeout(900);
        st = await stripState(page);
        expect(st.nearest, "back: still on a column edge").toBeLessThanOrEqual(1);
        expect(st.nextOff).toBe(false);
      }

      /* d: no sideways overflow */
      const over = await page.evaluate(() => {
        const s = document.getElementById("app-stage-scroll")!;
        const pg = document.querySelector('[data-ql="page"]') as HTMLElement;
        return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, stage: s.scrollWidth - s.clientWidth, page: pg.scrollWidth - pg.clientWidth };
      });
      expect(over, "no sideways overflow").toEqual({ doc: 0, stage: 0, page: 0 });

      /* e: nothing editable */
      expect(await card.locator("input, textarea, select, [contenteditable]").count(), "no fields").toBe(0);
      const buttons = await card.locator("button").evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.ql9));
      expect(buttons.filter((b) => !["name", "prev", "next"].includes(b ?? "")), "only names and arrows").toEqual([]);
      expect(buttons.filter((b) => b === "name")).toHaveLength(book.live);

      /* f + g: each column's figure against the fixture and the Results headline; the name opens the letter */
      for (const id of book.order) {
        const r = book.rows.find((x) => x.id === id)!;
        const col = card.locator(`[data-ql9="col"][data-id="${id}"]`);
        expect(await col.getAttribute("data-sent")).toBe(String(r.sent));
        expect(await col.getAttribute("data-more")).toBe(String(r.more));
        await expect(col.locator('[data-ql9="fig"]')).toHaveText(r.sent ? `${r.more} of ${r.sent} asked for more` : "Not sent yet");
        await setTab(page, "results");
        await col.locator('[data-ql9="name"]').scrollIntoViewIfNeeded();
        await col.locator('[data-ql9="name"]').click();
        await page.waitForTimeout(1000);
        const desk = P(page).locator('[data-ql7="desk"]');
        await expect(desk, `${r.name}: selected`).toHaveAttribute("data-id", id);
        await expect(desk, `${r.name}: on "The letter" tab`).toHaveAttribute("data-tab", "letter");
        const view = await page.evaluate(() => {
          const s = document.getElementById("app-stage-scroll")!.getBoundingClientRect();
          const dk = document.querySelector('[data-ql="page"] [data-ql6="workspace"]')!.getBoundingClientRect();
          return { top: dk.top, sTop: s.top, sBottom: Math.min(s.bottom, window.innerHeight) };
        });
        expect(view.top >= view.sTop - 1 && view.top < view.sBottom, `${r.name}: the workspace's top in view (${JSON.stringify(view)})`).toBe(true);
        await setTab(page, "results");
        const hero = r.sent ? P(page).locator('[data-ql7="hero"]') : P(page).locator('[data-ql6="results"][data-sent="0"]');
        await expect(hero).toHaveCount(1);
        if (r.sent) {
          expect(await hero.getAttribute("data-sent"), `${r.name}: sent = the Results headline`).toBe(String(r.sent));
          expect(await hero.getAttribute("data-more"), `${r.name}: asked for more = the Results headline`).toBe(String(r.more));
        }
        await setTab(page, "letter");
      }
    });
  }
}

test("QL9-3 one live letter: no card", async ({ page }) => {
  await openBook(page, "ql9-one", SIZES[1]);
  await expect(P(page).locator('[data-ql7="desk"]')).toHaveCount(1);
  await expect(page.locator(CARD)).toHaveCount(0);
});

/* ── screenshots beside the ref ── */
async function pair(page: Page, app: Buffer, ref: Buffer, out: string) {
  const png = await page.evaluate(async ([a, b]) => {
    const load = (s: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = s; });
    const [x, y] = await Promise.all([load(a), load(b)]);
    const cv = document.createElement("canvas"); cv.width = x.width + y.width + 24; cv.height = Math.max(x.height, y.height);
    const g = cv.getContext("2d")!; g.fillStyle = "#888"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(x, 0, 0); g.drawImage(y, x.width + 24, 0);
    return cv.toDataURL("image/png").split(",")[1];
  }, [`data:image/png;base64,${app.toString("base64")}`, `data:image/png;base64,${ref.toString("base64")}`] as const);
  writeFileSync(out, Buffer.from(png, "base64"));
}
test("QL9 screens beside the ref", async ({ page, browser }) => {
  test.skip(!SHOTS || !REF, "QL9_SHOTS=<dir> and QL9_REF=<ref html> write the report's screenshots");
  mkdirSync(SHOTS, { recursive: true });
  for (const size of SIZES.slice(0, 2)) {
    const refCtx = await browser.newContext({ viewport: size });
    const rp = await refCtx.newPage();
    await rp.goto(`file://${resolve(REF)}`);
    await rp.waitForTimeout(800);
    for (const [ms, many] of [["ql9-four", "4"], ["ql9-nine", "9"]] as const) {
      await rp.locator(`[data-act="sw"][data-v="${many}"]`).click();
      await rp.waitForTimeout(500);
      await openBook(page, ms, size);
      const tag = `${many}-letters-${size.width}x${size.height}`;
      if (many === "4") {
        await toTop(page);
        await rp.evaluate(() => window.scrollTo(0, 0));
        const a = await page.screenshot({ fullPage: false });
        const b = await rp.screenshot({ fullPage: false });
        writeFileSync(`${SHOTS}/live-${tag}.png`, a);
        await pair(page, a, b, `${SHOTS}/live-${tag}-beside-ref.png`);
      }
      await page.locator(CARD).scrollIntoViewIfNeeded();
      await rp.locator("section.cmp").scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      const a = await page.locator(CARD).screenshot();
      const b = await rp.locator("section.cmp").screenshot();
      writeFileSync(`${SHOTS}/compare-${tag}.png`, a);
      await pair(page, a, b, `${SHOTS}/compare-${tag}-beside-ref.png`);
    }
    await refCtx.close();
  }
});

/* ── QL9-LIVE: the deployed page, read only ── */
for (const size of SIZES.slice(0, 2)) {
  test(`QL9-LIVE deployed dev at ${size.width}x${size.height}`, async ({ page }) => {
    /* the test account's book with letters (the emulator snapshot is a copy of this account) */
    await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });
    await openRoute(page, "/materials/letters", size);
    await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1500);
    const rows = await P(page).locator('[data-ql6="tray"] [data-ql6="row"]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.id!));
    console.log(`${size.width}: ${rows.length} live letters`);
    expect(rows.length, "the test account has letters").toBeGreaterThan(0);
    let segs = 0;
    for (const id of rows) {
      await toTop(page);
      await selectRow(page, id);
      for (const [tab, probe] of [["letter", '[data-ql7="rln-part"]'], ["results", '[data-ql6="bar-part"]']] as const) {
        await setTab(page, tab);
        const got = await P(page).locator(probe).evaluateAll((els) => els.map((e) => ({ k: (e as HTMLElement).dataset.k!, bg: getComputedStyle(e).backgroundColor, sh: getComputedStyle(e).boxShadow })));
        for (const g of got) { segs++; const want = stage(STAGE_OF[g.k]); expect(g.bg, `${id} ${tab} ${g.k}`).toBe(want.band); expect(g.sh).toContain(want.edge); }
      }
      await setTab(page, "letter");
    }
    console.log(`${size.width}: ${segs} segments checked`);
    const card = page.locator(CARD);
    if (rows.length < 2) { await expect(card).toHaveCount(0); return; }
    await expect(card).toHaveCount(1);
    for (const t of ["letter", "results"] as const) {
      await toTop(page); await setTab(page, t);
      const g = await geo(page);
      expect(Math.abs(g.card!.top - g.dk.bottom - 32), `${t}: 32px under`).toBeLessThanOrEqual(1);
      expect(Math.abs(g.card!.left - g.dk.left)).toBeLessThanOrEqual(1);
      expect(Math.abs(g.card!.right - g.dk.right)).toBeLessThanOrEqual(1);
    }
    expect(await card.locator("input, textarea, select, [contenteditable]").count()).toBe(0);
    const over = await page.evaluate(() => { const s = document.getElementById("app-stage-scroll")!; return s.scrollWidth - s.clientWidth + document.documentElement.scrollWidth - document.documentElement.clientWidth; });
    expect(over, "no sideways overflow").toBe(0);
    const ids = await card.locator('[data-ql9="col"]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.id!));
    expect([...ids].sort()).toEqual([...rows].sort());
    for (const id of ids) {
      const col = card.locator(`[data-ql9="col"][data-id="${id}"]`);
      const sent = await col.getAttribute("data-sent"), more = await col.getAttribute("data-more");
      await col.locator('[data-ql9="name"]').scrollIntoViewIfNeeded();
      await col.locator('[data-ql9="name"]').click();
      await page.waitForTimeout(900);
      await expect(P(page).locator('[data-ql7="desk"]')).toHaveAttribute("data-id", id);
      await setTab(page, "results");
      if (sent !== "0") {
        const hero = P(page).locator('[data-ql7="hero"]');
        expect(await hero.getAttribute("data-sent")).toBe(sent);
        expect(await hero.getAttribute("data-more")).toBe(more);
      }
      await setTab(page, "letter");
    }
  });
}
