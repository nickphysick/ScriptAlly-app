/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do welcome v1 (Nick's rulings, 5 Dec) — read off the rendered page (emulator harness account), at 1512×982 and
 * 1440×900. Writes nothing but the tray prefs it puts back (seedTd55 `prefs`, restored in afterAll).
 *   T1  Where to start: no preview card in the DOM; the Mentor once, inside the paper column, clear of its edges, no
 *       text there, no other Mentor on the page; his rendered size against the file's 438px
 *   T2  the greeting is the headline; "{n} things need you today." and n is the header ring's; First up: glyph, title,
 *       Start, the reason (a send or R&R) with no greeting in it; groups: no "Oldest", no "None of it is urgent", no
 *       name cut; the line's heading; nothing scrolls
 *   T3  Start opens the first task: the card is drawn, the Mentor is not; back on Where to start: the reverse
 *   T4  two panels: the tray and the workspace separate, page between them (14px), the tray's lift exactly, no inset
 *   T5  the slip: with the list a column and a task open, the open row meets the workspace's edge at three rows; with
 *       the rail, no row is drawn and no slip
 *   T6  a group hovered lights its group on the folded list
 *   T7  keyboard: Start, the Then rows, the group cells, the line's discs, in that order; the Mentor never
 *   T8  contrast: the count line and the reason on their grounds
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoWelcome.measure.ts --project=measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(420_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-welcome-v1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const readings: Record<string, unknown> = {};
const seed = (cmd: string, arg: unknown): Record<string, unknown> =>
  JSON.parse(execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim().split("\n").pop()!);
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const f = `${DIR}/locks.json`;
  writeFileSync(f, JSON.stringify({ ...(existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}), ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});
const SIZES = [[1512, 982], [1440, 900]] as const;
const open = async (page: Page, w: number, h: number) => {
  await openRoute(page, "/todo", { width: w, height: h });
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1800); await page.mouse.move(2, 2);
};
const ROOT = `const root = [...document.querySelectorAll('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0);`;
const back = async (page: Page) => { await page.keyboard.press("Escape"); await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible(); await page.waitForTimeout(900); };

/* ── T1–T2: Where to start ─────────────────────────────────────────────────────────────────────────────────────────── */
for (const [w, h] of SIZES) test(`T1–T2 · the welcome at ${w}×${h}`, async ({ page }) => {
  await open(page, w, h);
  await page.screenshot({ path: `${DIR}/shots/after-start-${w}.png` });
  const r = await page.evaluate(new Function(`${ROOT}
    const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const wp = root.querySelector('[data-tws="desk"] .tws-wp'), art = wp && wp.querySelector('.twm-art'), img = art && art.querySelector('img');
    const mentors = [...root.querySelectorAll('img')].filter((i) => /mentor\\.webp/.test(i.getAttribute('src') || '') && i.getBoundingClientRect().width > 0);
    const run = root.querySelector('[data-twa="run"]'), fu = root.querySelector('[data-tsv="first-row"]');
    const ring = root.querySelector('[data-tws56="need"]');
    const scrolls = [run, run.parentElement, wp].filter(Boolean).map((e) => ({ c: e.className, over: e.scrollHeight - e.clientHeight }));
    return {
      card: !!root.querySelector('.tws-pvslot, [data-tws="side"]:not(.twm-paper), .twl-card'),
      wpCls: wp && wp.className, wpText: wp ? wp.textContent.trim() : null, wp: wp && box(wp), art: art && box(art), img: img && { ...box(img), natural: img.naturalHeight },
      mentors: mentors.length, mentorInWp: mentors.every((m) => wp && wp.contains(m)), wpScroll: wp ? wp.scrollHeight - wp.clientHeight : null,
      greeting: root.querySelector('[data-tsv="greeting"]')?.textContent, greetTag: root.querySelector('[data-tsv="greeting"]')?.tagName,
      greetFont: (() => { const e = root.querySelector('[data-tsv="greeting"]'); const s = e && getComputedStyle(e); return s && [s.fontFamily, s.fontWeight, s.fontSize, s.lineHeight, s.letterSpacing].join(' | '); })(),
      need: root.querySelector('[data-tsv="need"]')?.textContent ?? null, ring: ring ? ring.textContent.trim() : null,
      firstKind: fu?.getAttribute('data-kind'), glyph: !!fu?.querySelector('.tws-av.tsv-fav'), glyphW: fu?.querySelector('.tws-av.tsv-fav')?.getBoundingClientRect().width,
      firstTitle: fu?.querySelector('[data-tsv="first-title"]')?.childNodes[0]?.textContent, reason: root.querySelector('[data-tsv="reason"]')?.textContent ?? null,
      start: root.querySelector('[data-twa="start"]')?.textContent?.trim(), startIn: !!fu?.querySelector('[data-twa="start"]'),
      fuBg: fu && getComputedStyle(fu).backgroundColor, fuEdge: fu && getComputedStyle(fu).boxShadow,
      cells: [...root.querySelectorAll('.tsv-gc')].map((c) => ({ id: c.getAttribute('data-twa-pile'), text: c.textContent.replace(/\\s+/g, ' ').trim(), cut: [...c.querySelectorAll('.tsv-gt > b')].some((e) => e.scrollWidth > e.clientWidth + 1), pad: getComputedStyle(c).padding })),
      lineHead: root.querySelector('[data-tsv="line-head"]')?.textContent ?? null, drop: run.getAttribute('data-tsv-drop'),
      shown: ['hello', 'first', 'groups'].map((k) => { const e = root.querySelector('[data-tsv="' + k + '"]'); return !!e && e.getBoundingClientRect().height > 0; }),
      scrolls,
    };`) as () => unknown) as Record<string, any>;
  readings[`T1-${w}`] = r;
  /* T1 */
  expect.soft(r.card, "no preview card in the DOM on Where to start").toBe(false);
  expect.soft(r.wpCls).toContain("twm-paper");
  expect.soft(r.mentors, "the Mentor once on the page").toBe(1);
  expect.soft(r.mentorInWp, "inside the paper column").toBe(true);
  expect.soft(r.wpText, "no text in the paper column").toBe("");
  expect.soft(r.wpScroll, "the paper column does not scroll").toBeLessThanOrEqual(0);
  for (const [side, gap] of [["left", r.art.l - r.wp.l], ["right", r.wp.r - r.art.r], ["top", r.art.t - r.wp.t], ["bottom", r.wp.b - r.art.b]] as const) expect.soft(gap, `clear of the column's ${side} edge`).toBeGreaterThan(8);
  expect.soft(Math.abs((r.art.t + r.art.b) / 2 - (r.wp.t + r.wp.b) / 2), "centred down").toBeLessThan(1.5);
  expect.soft(Math.abs((r.art.l + r.art.r) / 2 - (r.wp.l + r.wp.r) / 2), "centred across").toBeLessThan(1.5);
  /* T2 */
  expect.soft(r.greetTag).toBe("H2");
  expect.soft(r.greeting).toMatch(/^(Morning|Afternoon|Evening)(, \S+)?\.$/);
  expect.soft(r.greetFont).toMatch(/Special Elite.* \| 400 \| 32px \| 36\.8px \| -0\.32px/);
  const ring = Number(r.ring);
  if (ring > 0) expect.soft(r.need).toBe(ring === 1 ? "1 thing needs you today." : `${ring} things need you today.`);
  else expect.soft(r.need, "the greeting stands alone at 0").toBeNull();
  expect.soft(r.glyph, "the first task's glyph").toBe(true);
  expect.soft(r.glyphW).toBe(38);
  expect.soft(r.firstTitle?.length ?? 0, "its title").toBeGreaterThan(3);
  expect.soft(r.startIn, "Start in the First up row").toBe(true);
  expect.soft(r.start).toMatch(/^Start( with \S+)?$/);
  if (r.firstKind === "send" || r.firstKind === "rr") expect.soft(r.reason).toMatch(/^\S+ asked (today|yesterday|\d+ days ago), so this is the one to start with\.$/);
  if (r.reason) expect.soft(r.reason, "no greeting in the reason").not.toMatch(/Morning|Afternoon|Evening/);
  expect.soft(r.fuEdge, "a 1.5px inset edge in the stage colour").toMatch(/inset$|^.* 0px 0px 0px 1\.5px inset/);
  for (const c of r.cells) { expect.soft(c.text, c.id).not.toMatch(/Oldest|None of it is urgent/); expect.soft(c.cut, `${c.id}: its name is not cut`).toBe(false); expect.soft(c.pad, "14px (8px at the sides with five groups, so no name is cut)").toBe(r.cells.length >= 5 ? "14px 8px" : "14px"); }
  expect.soft(r.lineHead).toBe("Here’s when each item landed on your list");
  expect.soft(r.shown, "the greeting, First up and the groups always show").toEqual([true, true, true]);
  for (const s of r.scrolls) expect.soft(s.over, `${s.c} does not scroll`).toBeLessThanOrEqual(0);
  const scale = r.img.h / 438;
  readings[`mentor-${w}`] = { rendered: `${Math.round(r.img.w)}×${Math.round(r.img.h)}`, file: "260×438", scale: Math.round(scale * 100) / 100, column: `${Math.round(r.wp.w)}×${Math.round(r.wp.h)}` };
});

/* ── T3–T5: after Start, back, the panels and the slip ─────────────────────────────────────────────────────────────── */
const panels = (page: Page) => page.evaluate(new Function(`${ROOT}
  const ws = root.querySelector('[data-tws="workspace"]'), tray = ws.querySelector(':scope > [data-tws="tray"]'), desk = ws.querySelector(':scope > [data-tws="desk-col"]');
  const t = tray.getBoundingClientRect(), d = desk.getBoundingClientRect();
  return { gap: d.left - t.right, wsBg: getComputedStyle(ws).backgroundColor, wsShadow: getComputedStyle(ws).boxShadow, trayShadow: getComputedStyle(tray).boxShadow, trayBg: getComputedStyle(tray).backgroundColor,
    trayRadius: getComputedStyle(tray).borderRadius, deskShadow: getComputedStyle(desk).boxShadow, deskRadius: getComputedStyle(desk).borderRadius, fold: tray.getAttribute('data-twr') || 'open',
    onTile: (() => { const b = tray.querySelector('.twr-b[data-on]'); return b ? { bg: getComputedStyle(b).backgroundColor, sh: getComputedStyle(b).boxShadow } : null; })() };`) as () => unknown) as Promise<Record<string, any>>;
const TRAY_LIFT = "rgb(224, 215, 201) 0px 0px 0px 1px, rgba(42, 58, 82, 0.3) 0px 8px 20px -8px, rgba(42, 58, 82, 0.14) 0px 2px 5px -2px";
const DESK_LIFT = "rgb(228, 221, 210) 0px 0px 0px 1px, rgba(42, 58, 82, 0.22) 0px 8px 20px -8px";
const TILE_LIFT = "rgb(224, 215, 201) 0px 0px 0px 1px, rgba(42, 58, 82, 0.35) 0px 4px 10px -5px";
const paper = (page: Page) => page.evaluate(new Function(`${ROOT}
  return { card: !!root.querySelector('[data-tws="desk"] .tws-wp:not(.twm-paper) > *'), mentor: [...root.querySelectorAll('.twm-art')].filter((e) => e.getBoundingClientRect().width > 0).length,
    ghost: root.querySelectorAll('.twm-ghost').length, title: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null };`) as () => unknown) as Promise<Record<string, any>>;
const slip = (page: Page) => page.evaluate(new Function(`${ROOT}
  const ws = root.querySelector('[data-tws="workspace"]'), desk = ws.querySelector(':scope > [data-tws="desk-col"]').getBoundingClientRect();
  const row = ws.querySelector(':scope > [data-tws="tray"] .tws-ti[aria-current="true"]'), s = ws.querySelector(':scope > .twm-slip');
  const rb = row && row.getBoundingClientRect(), sb = s && !s.hidden ? s.getBoundingClientRect() : null;
  return { row: !!row, key: row && (row.getAttribute('data-tws-row')), rowR: rb && rb.right, rowT: rb && rb.top, rowH: rb && rb.height, slip: sb && { l: sb.left, r: sb.right, t: sb.top, h: sb.height, bg: getComputedStyle(s).backgroundColor },
    deskL: desk.left, rowBg: row && getComputedStyle(row).backgroundColor, rowShadow: row && getComputedStyle(row).boxShadow,
    /* the slip takes no pointer (elementFromPoint sees through it): it is read as drawn — shown, opaque, white, on top of the workspace */
    page: (() => { if (!sb) return null; const cs = getComputedStyle(s), dz = Number(getComputedStyle(ws.querySelector(':scope > [data-tws="desk-col"]')).zIndex) || 0;
      return cs.display !== 'none' && cs.visibility === 'visible' && Number(cs.opacity) === 1 && cs.backgroundColor === 'rgb(255, 255, 255)' && Number(cs.zIndex) > dz && sb.left <= rb.right + 0.5 && sb.right >= desk.left + 0.5 ? 'slip' : JSON.stringify({ cs: [cs.display, cs.opacity, cs.backgroundColor, cs.zIndex], sb }); })() };`) as () => unknown) as Promise<Record<string, any>>;

for (const [w, h] of SIZES) test(`T3–T5 · after Start, the panels and the slip at ${w}×${h}`, async ({ page }) => {
  await open(page, w, h);
  const p0 = await panels(page);
  readings[`T4-start-${w}`] = p0;
  expect.soft(p0.gap, "14px of page between the list and the workspace").toBeCloseTo(14, 0);
  expect.soft(p0.wsBg, "the gap is page").toBe("rgba(0, 0, 0, 0)");
  expect.soft(p0.wsShadow).toBe("none");
  expect.soft(p0.trayShadow).toBe(TRAY_LIFT);
  expect.soft(p0.trayShadow, "no inset shadow on the tray").not.toContain("inset");
  expect.soft(p0.trayBg, "the tray keeps its colour").toBe("rgb(244, 240, 232)");
  expect.soft(p0.deskShadow).toBe(DESK_LIFT);
  expect.soft(p0.onTile, "the folded list's current tile").toEqual({ bg: "rgb(255, 255, 255)", sh: TILE_LIFT });
  const first = (await page.locator(`${PG} [data-tsv="first-title"]`).evaluate((e) => e.childNodes[0]?.textContent ?? "")).trim();
  await page.locator(`${PG} [data-twa="start"]`).click(); await page.waitForTimeout(1300);
  const a = await paper(page); await page.screenshot({ path: `${DIR}/shots/after-task-${w}.png` });
  readings[`T3-open-${w}`] = { ...a, first };
  expect.soft(a.card, "after Start: the card is drawn").toBe(true);
  expect.soft(a.mentor, "after Start: the Mentor is not").toBe(0);
  expect.soft(a.ghost, "and nothing of him is left").toBe(0);
  expect.soft(a.title, "Start opened the first task").toBe(first);
  const p1 = await panels(page);
  readings[`T4-task-${w}`] = p1;
  expect.soft(p1.trayShadow).toBe(TRAY_LIFT);
  expect.soft(p1.gap).toBeCloseTo(14, 0);
  if (w >= 1459) {
    /* the list is a column: three different rows, each meeting the workspace's edge */
    expect.soft(p1.fold).toBe("open");
    const keys = await page.locator(`${PG} [data-tws="tray"] [data-tws-row]`).evaluateAll((es) => es.filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute("data-tws-row")!));
    const picks = [keys[0], keys[Math.min(3, keys.length - 1)], keys[Math.min(6, keys.length - 1)]];
    const got: unknown[] = [];
    for (const [i, k] of picks.entries()) {
      if (i > 0) { await page.locator(`${PG} [data-tws="tray"] [data-tws-row="${k}"]`).click(); await page.waitForTimeout(900); }
      const s = await slip(page); got.push(s);
      if (i === 1) await page.screenshot({ path: `${DIR}/shots/after-list-${w}.png` });
      expect.soft(s.row, `${k}: the open row is drawn`).toBe(true);
      expect.soft(s.slip, `${k}: the slip shows`).not.toBeNull();
      if (!s.slip) continue;
      expect.soft(Math.abs(s.slip.l - s.rowR), `${k}: the slip starts where the row ends`).toBeLessThan(1);
      expect.soft(s.slip.r - s.deskL, `${k}: and covers the workspace's 1px edge`).toBeGreaterThanOrEqual(0.5);
      expect.soft(Math.abs(s.slip.t - s.rowT) + Math.abs(s.slip.h - s.rowH), `${k}: at the row's height`).toBeLessThan(1);
      expect.soft(s.page, `${k}: no page shows between them`).toBe("slip");
      expect.soft(s.rowBg).toBe("rgb(255, 255, 255)");
      expect.soft(s.rowShadow, "a hairline above and below, no shadow of its own").toBe("rgb(228, 221, 210) 0px 1px 0px 0px inset, rgb(228, 221, 210) 0px -1px 0px 0px inset");
    }
    readings[`T5-${w}`] = got;
    expect.soft(new Set(got.map((g) => (g as { key: string }).key)).size, "three different rows").toBe(3);
  } else {
    const s = await slip(page);
    readings[`T5-${w}`] = s;
    expect.soft(p1.fold, "below the breakpoint the list is the rail").toBe("rail");
    expect.soft(s.row, "with the rail, no row is drawn").toBe(false);
    expect.soft(s.slip, "and no slip").toBeNull();
    /* the list opened over the desk, for the report's shot */
    await page.locator(`${PG} [data-twr="unfold"]`).click(); await page.waitForTimeout(900);
    await page.screenshot({ path: `${DIR}/shots/after-list-${w}.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  }
  await back(page);
  const b = await paper(page);
  readings[`T3-back-${w}`] = b;
  expect.soft(b.card, "back: no card").toBe(false);
  expect.soft(b.mentor, "back: the Mentor").toBe(1);
  expect.soft(b.ghost, "and nothing of the card is left").toBe(0);
});

/* ── T6–T8 ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const lum = (c: string) => {
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c) ?? /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(c);
  if (!m) throw new Error(`colour ${c}`);
  const k = c.startsWith("color(") ? 1 : 255;
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => { const v = Number(x) / k; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const [w, h] of SIZES) test(`T6–T8 · lighting, keyboard and contrast at ${w}×${h}`, async ({ page }) => {
  await open(page, w, h);
  /* T6 */
  const ids = await page.locator(`${PG} .tsv-gc`).evaluateAll((es) => es.map((e) => e.getAttribute("data-twa-pile")!));
  const lit: Record<string, boolean> = {};
  for (const id of ids) {
    await page.locator(`${PG} .tsv-gc[data-twa-pile="${id}"]`).hover(); await page.waitForTimeout(150);
    lit[id] = await page.locator(`${PG} [data-twr-group="${id}"][data-lit]`).count() === 1;
    if (id === ids[0]) await page.screenshot({ path: `${DIR}/shots/after-group-lit-${w}.png` });
  }
  await page.mouse.move(2, 2);
  readings[`T6-${w}`] = lit;
  for (const id of ids) expect.soft(lit[id], `${id} lights its group on the folded list`).toBe(true);
  /* T7: from Start, Tab through the column */
  await page.locator(`${PG} [data-twa="start"]`).focus();
  const order: string[] = [];
  for (let i = 0; i < 40; i++) {
    const k = await page.evaluate(() => { const e = document.activeElement as HTMLElement | null; if (!e || !e.closest('[data-twa="run"]')) return e?.closest(".tws-wp") ? "MENTOR-COLUMN" : null;
      return e.matches('[data-twa="start"]') ? "start" : e.hasAttribute("data-tsv-then") ? "then" : e.classList.contains("tsv-gc") ? "group" : e.matches(".twa-dot, .tsv-pill") ? "disc" : `other:${e.className}`; });
    if (!k) break;
    order.push(k);
    if (k === "MENTOR-COLUMN") break;
    await page.keyboard.press("Tab");
  }
  readings[`T7-${w}`] = order;
  const squash = order.filter((k, i) => k !== order[i - 1]);
  expect.soft(order.slice(0, 1), "Start first").toEqual(["start"]);
  expect.soft(order, "the group cells").toContain("group");
  expect.soft(squash, "Start, the Then rows, the group cells, the discs, in that order").toEqual(["start", "then", "group", "disc"].filter((k) => order.includes(k)));
  expect.soft(order, "the Mentor is never reached").not.toContain("MENTOR-COLUMN");
  expect.soft(await page.locator(`${PG} .twm-paper :is(a, button, [tabindex])`).count()).toBe(0);
  /* T8 */
  const c = await page.evaluate(new Function(`${ROOT}
    const n = root.querySelector('[data-tsv="need"]'), r = root.querySelector('[data-tsv="reason"]'), fu = root.querySelector('[data-tsv="first-row"]');
    const ground = (e) => { for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)') return b; } return 'rgb(255, 255, 255)'; };
    return { need: n && [getComputedStyle(n).color, ground(n)], reason: r && [getComputedStyle(r).color, getComputedStyle(fu).backgroundColor] };`) as () => unknown) as { need: [string, string] | null; reason: [string, string] | null };
  const cr = { need: c.need ? ratio(...c.need) : null, reason: c.reason ? ratio(...c.reason) : null, raw: c };
  readings[`T8-${w}`] = cr;
  if (cr.need != null) expect.soft(cr.need, "the count line on white").toBeGreaterThanOrEqual(4.5);
  if (cr.reason != null) expect.soft(cr.reason, "the reason on its stage ground").toBeGreaterThanOrEqual(4.5);
});
