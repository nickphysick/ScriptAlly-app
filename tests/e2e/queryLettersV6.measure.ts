/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * RETIRED (Query letters v7, 6 Dec): every test here is skipped. v7 retired v6's two-column desk, its fit rule (which
 * sized the workspace to the room under the header and contained the wheel) and the navy header these locks measured;
 * the page's locks are tests/e2e/queryLettersV7.measure.ts. Kept for the record of what v6 measured.
 *
 * Query letters v6 (6 Dec) — the list and the desk. Measured on the BUILT bundle (e2e:emu) at 1920x1080, 1440x900,
 * 1288x660, 1100x760 and 900x700. Ref: design-refs/query-letters-v6. Fixture: the committed harness snapshot, unchanged:
 *   seed-ms-1 ("The Smoke Test")  Hook-first, Comps-forward (33 queries, gone out), Voice-led live; one retired.
 * Every write is undone in the same run, before anything navigates (and the run exports nothing).
 *
 *   npm run e2e:emu -- tests/e2e/queryLettersV6.measure.ts --project=measure --workers=1
 *
 * QL6_SHOTS=<dir> writes the screenshots. QL6_BASE=<dir> is where the baseline's header boxes and phone screenshot live:
 * with QL6_RECORD=1 the run on the BASELINE bundle writes them there (and runs nothing else); without it, QL6-1 and QL6-P
 * compare against them. QL6_BREAK=all (or a comma list of BREAKS' names) breaks each layout lock on purpose (the red proof).
 *
 * Locks: QL6-1 the header box unchanged from baseline (1440, 1920) · QL6-2 no sideways overflow at all five sizes ·
 * QL6-3 fitted at 1100 and up: the workspace's height by the rule, wholly in view at the top, the list, the left column
 * and the table body each scroll on their own; stacked and unfitted below 1100 · QL6-4 choosing a letter reveals the
 * workspace · QL6-5 the selected row is navy with a navy pointer, the desk header white · QL6-6 the bar's parts are as
 * wide as their counts · QL6-7 the table sorts · QL6-8 at a results column of 660 or less the rows are one line, Sent
 * hidden, the clip shown · QL6-9 a letter that has gone out shows its comps without crosses · QL6-J1 the letter file:
 * attach, replace, remove, each undone · QL6-P the phone page is unchanged from baseline.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { openRoute } from "./measure";

test.skip(true, "RETIRED by Query letters v7 — see tests/e2e/queryLettersV7.measure.ts");

const SIZES = [
  { width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1288, height: 660 }, { width: 1100, height: 760 }, { width: 900, height: 700 },
];
const FITTED = SIZES.filter((s) => s.width >= 1100);
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.QL6_SHOTS ?? "";
const BASE = process.env.QL6_BASE ?? "";
const RECORD = process.env.QL6_RECORD === "1";
const BREAK = process.env.QL6_BREAK ?? "";
const NAVY = "rgb(42, 58, 82)";
const MS = "seed-ms-1";
const GONE_OUT = "seed-mat-ql2"; /* Comps-forward */

const BREAKS: Record<string, string> = {
  header: '[data-ql="page"] .qlp-hdw { margin-top: 10px !important; }',
  overflow: '[data-ql6="desk"] { min-width: 2400px !important; }',
  fit: '.ql6p .ql6-dk.fit { height: auto !important; } .ql6p .ql6-dk.fit .ql6-dl, .ql6p .ql6-dk.fit .ql6-qs { overflow: visible !important; }',
  navy: '.ql6p .ql6-vr[aria-pressed="true"] { background: #fff !important; color: #000 !important; }',
  hover: '.ql6p button.ql6-vr:hover { background: #fff !important; }',
  ink: '.ql6p .sp-btn--fill { color: inherit !important; }',
  bar: '.ql6p .ql6-sbar > i { flex: 1 !important; }',
  narrow: '.ql6p .ql6-qrow .ql6-qd { display: block !important; }',
  squeeze: '.ql6p .ql6-qrow { grid-template-columns: 38px minmax(0, 1fr) 170px 34px !important; } .ql6p .ql6-qrow > * { grid-row: auto !important; grid-column: auto !important; }',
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
  await page.waitForTimeout(400);
}
/* openRoute waits for the desktop shell, which the phone layout hides: sign in at 1440, then narrow and reload (as pk62 does) */
async function openPhone(page: Page) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, MS);
  await openRoute(page, "/materials/letters", SIZES[1]);
  await page.setViewportSize(PHONE);
  await page.goto("/materials/letters");
  await page.waitForTimeout(3000);
}
const P = (page: Page) => page.locator('[data-ql="page"]');
const selectLetter = async (page: Page, id: string) => { await P(page).locator(`[data-ql6="row"][data-id="${id}"]`).click(); await page.waitForTimeout(500); };
const toastText = (page: Page) => page.locator(".sa-toast").last().textContent();
const undo = async (page: Page) => { await page.locator(".sa-toast .sa-toast-undo").last().click(); await page.waitForTimeout(900); };
const headerBox = (page: Page) => page.locator('[data-ql="page"] [data-ql="header"]').first().evaluate((e) => {
  const r = e.getBoundingClientRect(); const t = e.querySelector('[data-ql="title"]')!.getBoundingClientRect();
  const b = e.querySelector('[data-ql="new"]')?.getBoundingClientRect();
  const q = (n: number) => Math.round(n * 10) / 10;
  return { x: q(r.left), y: q(r.top), w: q(r.width), h: q(r.height), titleX: q(t.left), titleY: q(t.top), newX: b ? q(b.left) : null, newY: b ? q(b.top) : null };
});

/* ══ screenshots beside the ref (QL6_SHOTS only; measures nothing) ══ */
test.describe("beside the ref", () => {
  test.skip(!SHOTS || RECORD, "QL6_SHOTS only");
  test("QL6-B the page and the ref, side by side, at 1440x900 and 1288x660", async ({ page }) => {
    mkdirSync(SHOTS, { recursive: true });
    for (const size of [SIZES[1], SIZES[2]]) {
      await openLetters(page, size);
      await selectLetter(page, GONE_OUT);
      await page.waitForTimeout(600);
      const app = await page.screenshot();
      await page.goto(`file://${resolve("design-refs/query-letters-v6/query-letters-v6.html")}`);
      await page.waitForTimeout(1200);
      const ref = await page.screenshot();
      const both = await page.evaluate(async ([a, b]) => {
        const load = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
        const [ia, ib] = await Promise.all([load(a), load(b)]);
        const c = document.createElement("canvas"); c.width = ia.width + ib.width + 24; c.height = Math.max(ia.height, ib.height);
        const x = c.getContext("2d")!; x.fillStyle = "#888"; x.fillRect(0, 0, c.width, c.height); x.drawImage(ib, 0, 0); x.drawImage(ia, ib.width + 24, 0);
        return c.toDataURL("image/png").split(",")[1];
      }, [`data:image/png;base64,${app.toString("base64")}`, `data:image/png;base64,${ref.toString("base64")}`]);
      writeFileSync(`${SHOTS}/00-ref-left-app-right-${size.width}x${size.height}.png`, Buffer.from(both, "base64"));
    }
  });
});

/* ══ the baseline run: record the header boxes and the phone page, nothing else ══ */
test.describe("record the baseline", () => {
  test.skip(!RECORD, "QL6_RECORD=1 only");
  test("QL6-R header boxes at 1440 and 1920, and the phone page", async ({ page }) => {
    mkdirSync(BASE, { recursive: true });
    const out: Record<string, unknown> = {};
    for (const size of [SIZES[0], SIZES[1]]) { await openLetters(page, size); out[size.width] = await headerBox(page); }
    writeFileSync(`${BASE}/header.json`, JSON.stringify(out, null, 2));
    await openPhone(page);
    await page.screenshot({ path: `${BASE}/phone-390.png` });
    console.log("[QL6-R]", JSON.stringify(out));
  });
});

test.describe("v6", () => {
  test.skip(RECORD, "the baseline run records only");

  test("QL6-1 the header box is unchanged from baseline at 1920 and 1440", async ({ page }) => {
    const base = JSON.parse(readFileSync(`${BASE}/header.json`, "utf8")) as Record<string, Record<string, number | null>>;
    for (const size of [SIZES[0], SIZES[1]]) {
      await openLetters(page, size);
      const now = await headerBox(page);
      console.log(`[QL6-1 ${size.width}] base ${JSON.stringify(base[size.width])} now ${JSON.stringify(now)}`);
      expect(Object.keys(base[size.width]).length).toBe(8);
      for (const [k, v] of Object.entries(base[size.width])) expect(Math.abs(((now as Record<string, number | null>)[k] ?? 0) - (v ?? 0)), k).toBeLessThanOrEqual(1);
    }
  });

  for (const size of SIZES) {
    test(`QL6-2/3 no sideways overflow; fitted (or stacked) at ${size.width}x${size.height}`, async ({ page }) => {
      await openLetters(page, size);
      const r = await page.evaluate(() => {
        const page = document.querySelector('[data-ql="page"]') as HTMLElement;
        const dk = page.querySelector('[data-ql6="workspace"]') as HTMLElement;
        let port: HTMLElement | null = page.parentElement;
        while (port && !/(auto|scroll)/.test(getComputedStyle(port).overflowY)) port = port.parentElement;
        const sp = port!;
        const edge = Math.min(innerWidth, sp.getBoundingClientRect().right);
        const all = [...page.querySelectorAll("*")].filter((e) => getComputedStyle(e).display !== "none");
        const past = Math.max(0, ...all.map((e) => e.getBoundingClientRect().right - edge));
        const wpg = page.closest(".wpg") as HTMLElement | null;
        const stuck = wpg ? parseFloat(getComputedStyle(wpg).getPropertyValue("--wpg-stuck-h")) || 0 : 0;
        const box = sp.getBoundingClientRect(), d = dk.getBoundingClientRect();
        const scrolls = (sel: string) => { const e = page.querySelector(sel) as HTMLElement | null; if (!e) return null; const s = getComputedStyle(e).overflowY; return { oy: s, sh: e.scrollHeight, ch: e.clientHeight }; };
        const tray = page.querySelector('[data-ql6="tray"]') ?? dk.firstElementChild;
        const desk = page.querySelector('[data-ql6="desk"]')!.getBoundingClientRect();
        return {
          past: Math.round(past), population: all.length,
          overflow: [document.documentElement, sp, page].map((s) => s.scrollWidth - s.clientWidth),
          fit: dk.classList.contains("fit"), dkh: dk.getAttribute("data-fit"), h: Math.round(d.height),
          portH: sp.clientHeight, topInPort: Math.round(d.top - box.top + sp.scrollTop), stuck, bottomInView: d.bottom <= box.bottom + 0.5,
          tray: tray ? { oy: getComputedStyle(tray).overflowY, r: Math.round(tray.getBoundingClientRect().right), b: Math.round(tray.getBoundingClientRect().bottom) } : null,
          deskTop: Math.round(desk.top), deskLeft: Math.round(desk.left),
          dl: scrolls('[data-ql6="desk-left"]'), qs: scrolls('[data-ql6="tbody"]'),
        };
      });
      console.log(`[QL6-2/3 ${size.width}x${size.height}]`, JSON.stringify(r));
      expect(r.population).toBeGreaterThan(60);
      for (const o of r.overflow) expect(o).toBeLessThanOrEqual(0);
      expect(r.past).toBeLessThanOrEqual(0);
      if (size.width >= 1100) {
        expect(r.fit).toBe(true);
        const room = r.portH - r.topInPort - 20;
        const want = Math.round(room >= 460 ? room : Math.max(440, r.portH - r.stuck - 32));
        expect(Math.abs(r.h - want)).toBeLessThanOrEqual(1);
        expect(r.h).toBeGreaterThanOrEqual(440);
        if (room >= 460) expect(r.bottomInView).toBe(true);
        expect(r.tray!.oy).toBe("auto");
        expect(r.dl!.oy).toBe("auto");
        /* the letter on the desk by default may have no queries (no table body): QL6-3b measures Comps-forward's 33 */
        if (r.qs) expect(r.qs.oy).toBe("auto");
      } else {
        expect(r.fit).toBe(false);
        expect(r.deskTop).toBeGreaterThanOrEqual(r.tray!.b - 1);
      }
      await shot(page, "01-page");
    });
  }

  for (const size of FITTED) {
    test(`QL6-3b the long table scrolls inside itself, the desk's head stays at ${size.width}x${size.height}`, async ({ page }) => {
      await openLetters(page, size);
      await selectLetter(page, GONE_OUT);
      const r = await page.evaluate(() => {
        const page = document.querySelector('[data-ql="page"]')!;
        const qs = page.querySelector('[data-ql6="tbody"]') as HTMLElement;
        const th = page.querySelector('[data-ql6="thead"]')!;
        const before = th.getBoundingClientRect().top;
        qs.scrollTop = 200;
        return { rows: qs.querySelectorAll('[data-ql6="qrow"]').length, sh: qs.scrollHeight, ch: qs.clientHeight, st: qs.scrollTop, moved: th.getBoundingClientRect().top - before };
      });
      console.log(`[QL6-3b ${size.width}x${size.height}]`, JSON.stringify(r));
      expect(r.rows).toBe(33);
      expect(r.sh).toBeGreaterThan(r.ch);
      expect(r.st).toBeGreaterThan(0);
      expect(r.moved).toBe(0);
      await shot(page, "02-comps-forward");
    });
  }

  test("QL6-4 choosing a letter brings the fitted workspace into view (1288x660)", async ({ page }) => {
    await openLetters(page, SIZES[2]);
    const rows = await P(page).locator('[data-ql6="row"]').evaluateAll((es) => es.map((e) => ({ id: e.getAttribute("data-id"), on: e.getAttribute("aria-pressed") })));
    const other = rows.find((x) => x.on === "false")!;
    const before = await page.evaluate(() => { const d = document.querySelector('[data-ql6="workspace"]')!.getBoundingClientRect(); return { t: d.top, b: d.bottom }; });
    await selectLetter(page, other.id!);
    await page.waitForTimeout(700);
    const r = await page.evaluate(() => {
      const page = document.querySelector('[data-ql="page"]') as HTMLElement;
      let sp: HTMLElement | null = page.parentElement;
      while (sp && !/(auto|scroll)/.test(getComputedStyle(sp).overflowY)) sp = sp.parentElement;
      const wpg = page.closest(".wpg") as HTMLElement | null;
      const stuck = wpg ? parseFloat(getComputedStyle(wpg).getPropertyValue("--wpg-stuck-h")) || 0 : 0;
      const box = sp!.getBoundingClientRect(), d = document.querySelector('[data-ql6="workspace"]')!.getBoundingClientRect();
      return { top: d.top - box.top, bottom: d.bottom, portBottom: Math.min(box.bottom, innerHeight), stuck, scrolled: sp!.scrollTop };
    });
    console.log("[QL6-4]", JSON.stringify({ before, r, rows }));
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(before.b).toBeGreaterThan(660); /* the population: it did not fit before the choice */
    expect(r.scrolled).toBeGreaterThan(0);
    expect(Math.abs(r.top - (r.stuck + 16))).toBeLessThanOrEqual(2);
    expect(r.bottom).toBeLessThanOrEqual(r.portBottom + 1);
    await shot(page, "03-revealed");
  });

  for (const size of [SIZES[1], SIZES[3]]) {
    test(`QL6-5 the selected row is navy with a navy pointer; the desk header is white at ${size.width}`, async ({ page }) => {
      await openLetters(page, size);
      const r = await page.evaluate(() => {
        const page = document.querySelector('[data-ql="page"]')!;
        const sel = page.querySelectorAll('[data-ql6="row"][aria-pressed="true"]');
        const row = sel[0] as HTMLElement;
        const after = getComputedStyle(row, "::after");
        const head = page.querySelector('[data-ql6="desk"] .ql6-dh')!;
        return { n: sel.length, bg: getComputedStyle(row).backgroundColor, pointer: after.borderLeftColor, pointerShown: after.display !== "none" && after.content !== "none", head: getComputedStyle(head).backgroundColor };
      });
      console.log(`[QL6-5 ${size.width}]`, JSON.stringify(r));
      expect(r.n).toBe(1);
      expect(r.bg).toBe(NAVY);
      expect(r.pointerShown).toBe(true);
      expect(r.pointer).toBe(NAVY);
      expect(r.head).toBe("rgb(255, 255, 255)");
      /* and a row selected by clicking it, the pointer still over it (hover must not undo the navy), with the desk's
         filled button: white words on navy */
      await selectLetter(page, GONE_OUT);
      /* the reveal may scroll the row from under the pointer (1100): put the pointer back on it */
      await P(page).locator(`[data-ql6="row"][data-id="${GONE_OUT}"]`).hover();
      const c = await page.evaluate(() => {
        const page = document.querySelector('[data-ql="page"]')!;
        const row = page.querySelector('[data-ql6="row"][aria-pressed="true"]') as HTMLElement;
        const use = page.querySelector('[data-ql6="desk"] [data-ql6="use"]') as HTMLElement | null;
        return { id: row.getAttribute("data-id"), hovered: row.matches(":hover"), bg: getComputedStyle(row).backgroundColor, ink: getComputedStyle(row.querySelector(".ql6-vr-n")!).color,
          use: use ? { bg: getComputedStyle(use).backgroundColor, ink: getComputedStyle(use).color } : null };
      });
      console.log(`[QL6-5 ${size.width} clicked]`, JSON.stringify(c));
      expect(c.id).toBe(GONE_OUT);
      expect(c.hovered).toBe(true);
      expect(c.bg).toBe(NAVY);
      expect(c.ink).not.toBe(NAVY);
      expect(c.use).not.toBeNull();
      expect(c.use!.bg).toBe(NAVY);
      expect(c.use!.ink).toBe("rgb(255, 255, 255)");
    });
  }

  for (const size of [SIZES[0], SIZES[2]]) {
    test(`QL6-6 the bar's parts are as wide as their counts at ${size.width}`, async ({ page }) => {
      await openLetters(page, size);
      await selectLetter(page, GONE_OUT);
      const r = await page.evaluate(() => {
        const bar = document.querySelector('[data-ql="page"] [data-ql6="bar"]') as HTMLElement;
        const parts = [...bar.querySelectorAll('[data-ql6="bar-part"]')].map((e) => ({ k: e.getAttribute("data-k"), n: Number(e.getAttribute("data-n")), w: e.getBoundingClientRect().width }));
        const res = bar.closest('[data-ql6="results"]')!;
        return { w: bar.getBoundingClientRect().width, gap: parseFloat(getComputedStyle(bar).columnGap) || 0, parts, sent: Number(res.getAttribute("data-sent")), more: Number(res.getAttribute("data-more")), label: bar.getAttribute("aria-label") };
      });
      console.log(`[QL6-6 ${size.width}]`, JSON.stringify(r));
      expect(r.parts.length).toBeGreaterThanOrEqual(3);
      const total = r.parts.reduce((s, p) => s + p.n, 0);
      expect(total).toBe(r.sent);
      expect(r.parts.filter((p) => p.k === "full" || p.k === "partial").reduce((s, p) => s + p.n, 0)).toBe(r.more);
      const inner = r.w - r.gap * (r.parts.length - 1);
      for (const p of r.parts) expect(Math.abs(p.w - (inner * p.n) / total), p.k!).toBeLessThanOrEqual(1);
    });
  }

  test("QL6-7 the table sorts by agent, status and sent, and the same column reverses (1920: Sent is a column there)", async ({ page }) => {
    await openLetters(page, SIZES[0]);
    await selectLetter(page, GONE_OUT);
    const read = () => P(page).locator('[data-ql6="qrow"]').evaluateAll((es) => es.map((e) => ({
      name: (e.querySelector('[data-ql6="qrow-name"] b')?.textContent ?? "").trim(), status: e.getAttribute("data-status"), id: e.getAttribute("data-id"),
    })));
    const rank = ["Signed", "Offer", "Resubmitted", "Revise & Resubmit", "Full Sent", "Full Requested", "Partial Sent", "Partial Requested", "Queried", "No Response", "Rejected", "Withdrawn"];
    const def = await read();
    expect(def.length).toBe(33);
    const ranks = def.map((x) => rank.indexOf(x.status!));
    console.log("[QL6-7 default]", JSON.stringify(def.map((x) => x.status)));
    expect(ranks.every((v) => v >= 0)).toBe(true);
    for (let i = 1; i < ranks.length; i++) expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1]);
    const sortBtn = (k: string) => P(page).locator(`[data-ql6="sort"][data-k="${k}"]`);
    await sortBtn("agent").click(); await page.waitForTimeout(200);
    const cmp = (a: string, b: string) => a.localeCompare(b, "en-GB", { sensitivity: "base" });
    const az = (await read()).map((x) => x.name);
    for (let i = 1; i < az.length; i++) expect(cmp(az[i - 1], az[i]), `${az[i - 1]} / ${az[i]}`).toBeLessThanOrEqual(0);
    await expect(sortBtn("agent")).toHaveAttribute("data-on", "asc");
    await sortBtn("agent").click(); await page.waitForTimeout(200);
    const za = (await read()).map((x) => x.name);
    for (let i = 1; i < za.length; i++) expect(cmp(za[i - 1], za[i]), `${za[i - 1]} / ${za[i]}`).toBeGreaterThanOrEqual(0);
    expect(za[0]).not.toBe(az[0]);
    await expect(sortBtn("agent")).toHaveAttribute("data-on", "desc");
    await sortBtn("sent").click(); await page.waitForTimeout(200);
    const sent = await P(page).locator('[data-ql6="qrow"]').evaluateAll((es) => es.map((e) => e.getAttribute("data-id")));
    expect(sent.length).toBe(33);
    await expect(sortBtn("sent")).toHaveAttribute("data-on", "asc");
    await shot(page, "04-sorted-by-sent");
  });

  test("QL6-8 a results column of 660 or less has one-line rows, Sent hidden and the clip shown (all fitted sizes)", async ({ page }) => {
    let narrowSeen = 0, wideSeen = 0;
    for (const size of [...FITTED, SIZES[4]]) {
      await openLetters(page, size);
      await selectLetter(page, GONE_OUT);
      const r = await page.evaluate(() => {
        const dr = document.querySelector('[data-ql="page"] [data-ql6="desk-right"]') as HTMLElement;
        const rows = [...dr.querySelectorAll('[data-ql6="qrow"]')] as HTMLElement[];
        const vis = (e: Element | null) => !!e && getComputedStyle(e).display !== "none";
        return {
          w: dr.clientWidth, n: rows.length,
          sentShown: rows.filter((x) => vis(x.querySelector('[data-ql6="qrow-sent"]'))).length,
          clipShown: rows.filter((x) => vis(x.querySelector('[data-ql6="clip"]'))).length,
          tallest: Math.max(...rows.map((x) => x.getBoundingClientRect().height)),
          sideways: rows.filter((x) => x.scrollWidth > x.clientWidth + 1).length,
          /* the agent's name keeps room to be read at every width */
          nameW: Math.round(Math.min(...rows.map((x) => x.querySelector('[data-ql6="qrow-name"]')!.getBoundingClientRect().width))),
          thead: vis(dr.querySelector('[data-ql6="thead"]')),
        };
      });
      console.log(`[QL6-8 ${size.width}x${size.height}]`, JSON.stringify(r));
      expect(r.n).toBe(33);
      expect(r.sideways).toBe(0);
      /* the content box: the container query reads the results column's inline size less its padding */
      const inner = r.w - 52;
      expect(r.nameW).toBeGreaterThanOrEqual(150);
      if (inner <= 400) { narrowSeen++; expect(r.sentShown).toBe(0); expect(r.clipShown).toBe(33); expect(r.thead).toBe(false); }
      else if (inner <= 660) { narrowSeen++; expect(r.sentShown).toBe(0); expect(r.clipShown).toBe(33); expect(r.tallest).toBeLessThanOrEqual(64); expect(r.thead).toBe(true); }
      else { wideSeen++; expect(r.sentShown).toBe(33); expect(r.clipShown).toBe(0); }
      await shot(page, "05-table");
    }
    console.log(`[QL6-8] narrow sizes ${narrowSeen}, wide sizes ${wideSeen}`);
    expect(narrowSeen).toBeGreaterThanOrEqual(1);
    expect(wideSeen).toBeGreaterThanOrEqual(1);
  });

  test("QL6-J1 the letter itself: attach, replace and remove, each undone", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the layout locks");
    await openLetters(page, SIZES[1]);
    await selectLetter(page, GONE_OUT);
    const left = P(page).locator('[data-ql6="desk-left"]');
    await expect(left.locator('[data-ql6="lf-add"]')).toBeVisible();
    const choose = async (btn: string, name: string) => {
      const [fc] = await Promise.all([page.waitForEvent("filechooser"), left.locator(`[data-ql6="${btn}"]`).click()]);
      await fc.setFiles({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%QL6 measure\n") });
      await page.waitForTimeout(900);
    };
    await choose("lf-add", "Comps-forward v3.pdf");
    await expect(left.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v3.pdf");
    await expect(left.locator('[data-ql6="lf-at"]')).toContainText("Attached ");
    await expect.poll(() => toastText(page)).toContain("Letter attached to Comps-forward.");
    await shot(page, "06-letter-attached");
    await choose("lf-replace", "Comps-forward v4.pdf");
    await expect(left.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v4.pdf");
    await expect.poll(() => toastText(page)).toContain("Letter file replaced.");
    await undo(page);
    await expect(left.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v3.pdf");
    await left.locator('[data-ql6="lf-rm"]').click();
    await page.waitForTimeout(900);
    await expect(left.locator('[data-ql6="lf-add"]')).toBeVisible();
    await expect.poll(() => toastText(page)).toContain("Comps-forward v3.pdf removed.");
    await undo(page);
    await expect(left.locator('[data-ql6="lf-name"]')).toHaveText("Comps-forward v3.pdf");
    /* and the first attach, undone: the letter is as the fixture had it */
    await left.locator('[data-ql6="lf-rm"]').click();
    await page.waitForTimeout(900);
    await expect(left.locator('[data-ql6="lf-add"]')).toBeVisible();
  });

  test("QL6-P the phone page is unchanged from baseline (390)", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the desktop layout locks");
    const basePath = `${BASE}/phone-390.png`;
    expect(existsSync(basePath)).toBe(true);
    await openPhone(page);
    const now = await page.screenshot();
    if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/07-phone-390.png`, now); }
    const diff = await page.evaluate(async ([a, b]) => {
      const load = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: false, px: -1, of: 0 };
      const px = (i: HTMLImageElement) => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d")!; x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
      const da = px(ia), db = px(ib);
      let n = 0;
      for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 24) n++;
      return { size: true, px: n, of: da.length / 4 };
    }, [`data:image/png;base64,${readFileSync(basePath).toString("base64")}`, `data:image/png;base64,${now.toString("base64")}`]);
    console.log("[QL6-P]", JSON.stringify(diff));
    expect(diff.size).toBe(true);
    expect(diff.of).toBeGreaterThan(300_000);
    expect(diff.px).toBe(0);
  });

  /* ── the journeys, carried over from v5's measure onto v6's list and desk; each undone before anything navigates ── */
  test("QL6-J2 New letter: the list field, the leave strip, done; Undo deletes it", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the layout locks");
    await openLetters(page, SIZES[1]);
    const rows = P(page).locator('[data-ql6="row"]');
    const n0 = await rows.count();
    await page.locator('[data-ql="new"]').click();
    const panel = page.locator('[data-ql5="panel"]');
    await expect(panel.locator('[data-ql5j="save"]')).toBeDisabled();
    await expect(panel).toContainText("What does it include?");
    await panel.locator('[data-ql5j="name"]').fill("Hook-first");
    await expect(panel.locator('[data-ql5j="dupe"]')).toHaveText("You already have a letter called Hook-first.");
    await panel.locator('[data-ql5j="name"]').fill("Question-led");
    await panel.locator('[data-ql6j="part-input"]').fill("Opens on the question the book asks");
    await panel.locator('[data-ql6j="part-add"]').click();
    await panel.locator('[data-ql6j="part-input"]').fill("Short bio to close");
    await panel.locator('[data-ql6j="part-input"]').press("Enter");
    await expect(panel.locator('[data-ql6j="part"]')).toHaveCount(2);
    await shot(page, "08-new-filled");
    await page.keyboard.press("Escape");
    await expect(panel.locator('[data-ql5="leave"]')).toContainText("Leave without saving?");
    await panel.locator('[data-ql5j="keep"]').click();
    await panel.locator('[data-ql5j="save"]').click();
    await expect(panel.locator('[data-ql5j="head"]')).toContainText("Question-led is ready to go.");
    await shot(page, "09-new-done");
    await expect(rows).toHaveCount(n0 + 1);
    await panel.locator('[data-ql5j="undo"]').click();
    await expect(panel).toHaveCount(0, { timeout: 10_000 });
    await expect(rows).toHaveCount(n0);
  });

  test("QL6-J3 what it includes: add, remove, Undo", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the layout locks");
    await openLetters(page, SIZES[1]);
    const left = P(page).locator('[data-ql6="desk-left"]');
    const parts = left.locator('ol.ql6-parts > li');
    const n0 = await parts.count();
    await left.locator('[data-ql6="part-start"]').click();
    await left.locator('[data-ql6="part-input"]').fill("A line on why this agent");
    await left.locator('[data-ql6="part-add"]').click();
    await expect(parts).toHaveCount(n0 + 1);
    await expect(parts.last()).toContainText("A line on why this agent");
    await page.keyboard.press("Escape");
    await left.locator('[data-ql6="part-rm"]').last().click();
    await expect(parts).toHaveCount(n0);
    await expect.poll(() => toastText(page)).toMatch(/^Removed from .+\./);
    await undo(page);
    await expect(parts).toHaveCount(n0 + 1);
    await left.locator('[data-ql6="part-rm"]').last().click();
    await expect(parts).toHaveCount(n0);
  });

  test("QL6-J4 rename inline: empty refused, Escape cancels and focus returns to the pencil, Enter saves, Undo restores", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the layout locks");
    await openLetters(page, SIZES[1]);
    const desk = P(page).locator('[data-ql6="desk"]');
    const name = (await desk.locator('[data-ql6="desk-name"]').textContent())!.trim();
    await desk.locator('[data-ql6="rename-pen"]').click();
    const input = desk.locator('[data-ql6="rename-input"]');
    await expect(input).toBeFocused();
    await input.fill("");
    await input.press("Enter");
    await expect(desk).toContainText("Give the letter a name.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await input.fill("Something else");
    await input.press("Escape");
    await expect(desk.locator('[data-ql6="desk-name"]')).toHaveText(name);
    await expect(desk.locator('[data-ql6="rename-pen"]')).toBeFocused();
    await desk.locator('[data-ql6="rename-pen"]').click();
    await input.fill(`${name} (tested)`);
    await shot(page, "10-renaming");
    await input.press("Enter");
    await expect(desk.locator('[data-ql6="desk-name"]')).toHaveText(`${name} (tested)`);
    await expect(desk.locator('[data-ql6="rename-pen"]')).toBeFocused();
    await expect.poll(() => toastText(page)).toContain(`Renamed to ${name} (tested).`);
    await undo(page);
    await expect(desk.locator('[data-ql6="desk-name"]')).toHaveText(name);
  });

  test("QL6-J5 retire opens the fold; Bring back; each undone by the other", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the layout locks");
    await openLetters(page, SIZES[1]);
    const id = await P(page).locator('[data-ql6="row"]:not(:has([data-ql6="in-use"]))').first().getAttribute("data-id");
    await selectLetter(page, id!);
    await P(page).locator('[data-ql6="desk"] [data-ql6="retire"]').click();
    await page.waitForTimeout(700);
    await expect(P(page).locator(`[data-ql6="row"][data-id="${id}"]`)).toHaveCount(0);
    await expect(P(page).locator('[data-ql6="retired-toggle"]')).toHaveAttribute("aria-expanded", "true");
    await expect(P(page).locator(`[data-ql6="retired-row"][data-id="${id}"]`)).toBeVisible();
    await expect.poll(() => toastText(page)).toMatch(/retired\. You can bring it back at any time\./);
    await shot(page, "11-retired-fold");
    await P(page).locator(`[data-ql6="retired-row"][data-id="${id}"] [data-ql6="back"]`).click();
    await page.waitForTimeout(700);
    await expect(P(page).locator(`[data-ql6="row"][data-id="${id}"]`)).toHaveCount(1);
  });

  test("QL6-J6 attach the letter you sent from the table: the file, its popover, remove, all undone", async ({ page }) => {
    test.skip(!!BREAK, "the red proof breaks only the layout locks");
    await openLetters(page, SIZES[0]);
    await selectLetter(page, GONE_OUT);
    const row = P(page).locator('[data-ql6="qrow"]').filter({ has: page.locator('[data-ql6="attach"]') }).first();
    const qid = await row.getAttribute("data-id");
    const chooser = page.waitForEvent("filechooser");
    await row.locator('[data-ql6="attach"]').click();
    await (await chooser).setFiles({ name: "Okafor_query.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from("x") });
    const file = P(page).locator(`[data-ql6="qrow"][data-id="${qid}"] [data-ql6="file"]`);
    await expect(file).toContainText("Okafor_query.docx");
    await expect.poll(() => toastText(page)).toMatch(/^Noted: .+ got Okafor_query\.docx\./);
    await file.click();
    const pop = page.locator('[data-ql5="att-pop"]');
    await expect(pop).toContainText("Okafor_query.docx");
    await shot(page, "12-attached-popover");
    await pop.locator('[data-ql5="att-remove"]').click();
    await expect(P(page).locator(`[data-ql6="qrow"][data-id="${qid}"] [data-ql6="attach"]`)).toBeVisible();
    await expect.poll(() => toastText(page)).toMatch(/^Removed Okafor_query\.docx\./); /* this toast's Undo, not the one before */
    await undo(page);
    await expect(file).toBeVisible();
    await file.click();
    await page.locator('[data-ql5="att-pop"] [data-ql5="att-remove"]').click();
    await expect(P(page).locator(`[data-ql6="qrow"][data-id="${qid}"] [data-ql6="attach"]`)).toBeVisible();
  });

  /* the population: the harness's cv25-ms ("Murphy's Day Out"), whose "Query letter v2" went out with 9 queries and two
     comps recorded, so it is fixed as the fixture stands; nothing is written. (seed-ms-1's library has no comps.) */
  test("QL6-9 a letter that has gone out: comps as chips without crosses, and the fixed line", async ({ page }) => {
    await openLetters(page, SIZES[1], "cv25-ms");
    await selectLetter(page, "cv25-let-2");
    const left = P(page).locator('[data-ql6="desk-left"]');
    await expect(P(page).locator('[data-ql6="results"]')).not.toHaveAttribute("data-sent", "0");
    const chips = await left.locator('[data-ql6="chip"]').count();
    console.log(`[QL6-9] chips ${chips}`);
    expect(chips).toBe(2);
    await expect(left.locator('[data-ql6="chip-rm"]')).toHaveCount(0);
    await expect(left.locator('[data-ql6="comp-add"]')).toHaveCount(0);
    await expect(left).toContainText("Comps are fixed once a letter has gone out.");
    await expect(left.locator("img")).toHaveCount(0);
    await shot(page, "13-comps-fixed");
  });
});
