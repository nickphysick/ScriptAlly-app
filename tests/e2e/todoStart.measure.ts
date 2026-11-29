/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do start v2 (design-refs/todo-start-v2/) — read off the rendered page (emulator harness account):
 *   S1  on arrival the list measures as the rail (96px), and every group with tasks shows its disc, its word and its
 *       count (the population is the overview's own piles' groups, asserted non-empty first); each button is a ≥32px
 *       target with a label naming the group and its count;
 *   S2  every door — each rail group, each pile, a disc on the waiting line, Start, and » — leaves the list unfolded with
 *       the door's own task open, its row in the list's view; Esc returns to the overview and the rail.
 * Screenshots and readings into reports/todo-start-v2/. The only write is the tray's prefs, restored at the end.
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/todoStart.measure.ts --project=measure --workers=1
 * ⚠️ RUN AT ONE WORKER.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "default" });
test.setTimeout(300_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-start-v2";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const SIZES = [{ width: 1280, height: 800 }, { width: 1512, height: 982 }, { width: 1920, height: 1080 }];
const ONLY = process.env.TS2_ONLY ? new Set(process.env.TS2_ONLY.split(",")) : null;
const want = (lock: string) => !ONLY || ONLY.has(lock);

const readings: Record<string, unknown> = {};
const note = (k: string, v: unknown) => { readings[k] = v; };
const seed = (cmd: string, arg: unknown): Record<string, unknown> => {
  const out = execFileSync("node", ["tests/e2e/seedTd55.mjs", cmd, JSON.stringify(arg)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 });
  return JSON.parse(out.trim().split("\n").pop()!);
};
let prefs: Record<string, unknown> | null = null;
test.beforeAll(() => { prefs = seed("prefs", { trayGrouping: null, trayCollapsed: null }); });
test.afterAll(() => {
  const file = `${DIR}/readings.json`;
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown> : {};
  writeFileSync(file, JSON.stringify({ ...prev, ...readings }, null, 1));
  if (prefs) seed("prefs", prefs);
});

async function settle(page: Page, ms = 600) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
  await page.mouse.move(2, 2);
}
/** the page's own scroller to its end: the navy header gone under the slim bar, the workspace pinned */
async function pin(page: Page) {
  await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0);
    const sc = root?.closest<HTMLElement>(".wpg-scroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  });
  await page.waitForTimeout(400);
}
async function openStart(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/todo", vp);
  await expect(page.locator(`${PG} [data-twa="run"]`)).toBeVisible({ timeout: 60_000 });
  await settle(page);
  await pin(page);
}

/** the list's fold, as drawn */
const listState = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const tray = root.querySelector<HTMLElement>('[data-tws="tray"]');
  const ws = root.querySelector<HTMLElement>('[data-tws="workspace"]');
  const open = root.querySelector<HTMLElement>('[data-tws-row][aria-current="true"]');
  const list = root.querySelector<HTMLElement>('[data-tws="list"]');
  const o = open?.getBoundingClientRect(), l = list?.getBoundingClientRect();
  return {
    trayW: tray ? Math.round(tray.getBoundingClientRect().width * 10) / 10 : null,
    rail: !!root.querySelector('[data-twr="rail"]'), run: !!root.querySelector('[data-twa="run"]'),
    wsRail: ws?.hasAttribute("data-rail") ?? false, wsSlim: ws?.hasAttribute("data-slim") ?? false,
    openKey: open?.getAttribute("data-tws-row") ?? null,
    openInView: !!(o && l && o.top >= l.top - 0.5 && o.bottom <= l.bottom + 0.5),
    deskTitle: root.querySelector('[data-tws="desk-title"]')?.textContent ?? null,
  };
});

/** the rail's groups, and the groups the overview's piles hold (the population the rail must show) */
const railRead = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const R = (e: Element) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; };
  return {
    buttons: [...root.querySelectorAll<HTMLElement>('[data-twr="rail"] button')].map((b) => ({
      id: b.getAttribute("data-twr-group") ?? b.getAttribute("data-twr"), ...R(b), tab: b.tabIndex,
      label: b.getAttribute("aria-label"), word: b.querySelector('[data-twr="word"]')?.textContent ?? (b.textContent ?? "").trim(),
      disc: !!b.querySelector(".tws-av svg, .twr-ic svg, .tws-av"), count: b.querySelector('[data-twr="count"]')?.textContent ?? null,
      badgeBg: (() => { const e = b.querySelector<HTMLElement>('[data-twr="count"]'); return e ? getComputedStyle(e).backgroundColor : null; })(),
      on: b.hasAttribute("data-on"),
    })),
    /* every category group the overview counts: each pile's own groups (the fourth pile can hold two) */
    pileCounts: [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((p) => ({ id: p.getAttribute("data-twa-pile"), n: Number(p.querySelector('[data-twa="count"]')?.textContent) })),
  };
});

for (const vp of SIZES) {
  test(`S1 · the rail on arrival at ${vp.width}`, async ({ page }) => {
    test.skip(!want("S1"));
    await openStart(page, vp);
    const st = await listState(page);
    const r = await railRead(page);
    note(`S1-${vp.width}`, { st, r });
    await page.screenshot({ path: `${DIR}/shots/rail-${vp.width}.png` });
    expect(st.rail, "the rail is drawn").toBe(true);
    expect(st.wsRail).toBe(true);
    expect(Math.abs(st.trayW! - 96), `the list measures as the rail (${st.trayW}px)`).toBeLessThanOrEqual(1);
    const groups = r.buttons.filter((b) => b.id && !["unfold", "start"].includes(b.id));
    expect(groups.length, "a population of groups to check").toBeGreaterThan(0);
    /* the overview's piles' total = the rail's counts' total (every task in a group with tasks is on a rail button) */
    const pileTotal = r.pileCounts.reduce((s, p) => s + p.n, 0);
    const railTotal = groups.reduce((s, b) => s + Number(b.count), 0);
    expect(railTotal, "the rail counts every task the piles count").toBe(pileTotal);
    for (const b of groups) {
      expect(b.disc, `${b.id}: its glyph disc`).toBe(true);
      expect((b.word ?? "").trim().length, `${b.id}: its word`).toBeGreaterThan(0);
      expect(Number(b.count), `${b.id}: its count`).toBeGreaterThan(0);
      expect(b.label ?? "", `${b.id}: label names the count`).toContain(String(b.count));
    }
    for (const b of r.buttons) {
      expect(b.h, `${b.id}: a 32px target`).toBeGreaterThanOrEqual(32);
      expect(b.tab, `${b.id}: reachable by Tab`).toBe(0);
    }
    expect(r.buttons.find((b) => b.id === "start")?.on, "Start is the current one").toBe(true);
    expect(r.buttons.find((b) => b.id === "unfold")?.label).toBe("Open the list");
  });
}

test("S2 · every door unfolds the list with its own task open; Esc folds it back (1512)", async ({ page }) => {
  test.skip(!want("S2"));
  const vp = SIZES[1];
  await openStart(page, vp);
  const doors: string[] = await page.evaluate(() => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const sel = [...root.querySelectorAll<HTMLElement>('[data-twr-group]')].map((e) => `[data-twr-group="${e.getAttribute("data-twr-group")}"]`);
    sel.push(...[...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((e) => `[data-twa-pile="${e.getAttribute("data-twa-pile")}"]`));
    const dot = root.querySelector<HTMLElement>("[data-twa-dot]");
    if (dot) sel.push(`[data-twa-dot="${dot.getAttribute("data-twa-dot")}"]`);
    sel.push('[data-twa="start"]', '[data-twr="unfold"]');
    return sel;
  });
  expect(doors.length, "doors to try").toBeGreaterThanOrEqual(4);
  const out: Record<string, unknown>[] = [];
  for (const d of doors) {
    const el = page.locator(`${PG} ${d}`).first();
    const key = (await el.getAttribute("data-twr-open")) ?? (await el.getAttribute("data-twa-open")) ?? (await el.getAttribute("data-twa-dot"));
    await el.click();
    await page.waitForTimeout(700);
    const opened = await listState(page);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const back = await listState(page);
    out.push({ door: d, key, opened, back });
    expect(key, `${d}: names its task`).toBeTruthy();
    expect(opened.rail, `${d}: the rail is gone`).toBe(false);
    expect(opened.trayW!, `${d}: the list unfolded (${opened.trayW}px)`).toBeGreaterThan(300);
    expect(opened.openKey, `${d}: its own task is open`).toBe(key);
    expect(opened.openInView, `${d}: its row is in the list's view`).toBe(true);
    expect(back.run, `${d}: Esc returns to Where to start`).toBe(true);
    expect(back.rail, `${d}: Esc folds the list back to the rail`).toBe(true);
    expect(Math.abs(back.trayW! - 96)).toBeLessThanOrEqual(1);
  }
  note("S2-1512", out);
  /* the way-back row does the same as Esc */
  await page.locator(`${PG} [data-twa="start"]`).click();
  await page.waitForTimeout(700);
  await page.locator(`${PG} [data-twn="back"]`).click();
  await page.waitForTimeout(500);
  const viaRow = await listState(page);
  note("S2-wayback", viaRow);
  expect(viaRow.rail, "the way-back row folds the list back to the rail").toBe(true);
});

/* ── Phase 2 · the summary's look ──────────────────────────────────────────────────────────────────────────────── */

/** WCAG contrast of two rgb() strings (the foreground composited on the background where it has alpha) */
const LOOK = () => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const over = (fg: number[], bg: number[]) => { const a = fg[3] ?? 1; return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)); };
  const ratio = (fg: string, bg: string) => { const b = rgb(bg), f = over(rgb(fg), b); const [x, y] = [lum(f), lum(b)].sort((m, n) => n - m); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
  const R = (e: Element | null) => { const r = e?.getBoundingClientRect(); return r ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; };
  const card = root.querySelector<HTMLElement>('[data-twa="card"]'), band = root.querySelector<HTMLElement>('[data-twa="card"] > [data-twa="head"]');
  const deskCol = root.querySelector<HTMLElement>('[data-tws="desk-col"]');
  const run = root.querySelector<HTMLElement>('[data-twa="run"]')!;
  const hl = root.querySelector<HTMLElement>('[data-twa="hl"]'), sub = root.querySelector<HTMLElement>('[data-twa="sub"]');
  const cs = (e: Element) => getComputedStyle(e);
  const piles = [...root.querySelectorAll<HTMLElement>("[data-twa-pile]")].map((p) => {
    const bg = cs(p).backgroundColor;
    const texts = [".twa-big", ".twa-pt", ".twa-sub", ".twa-more"].map((s) => p.querySelector(s)).filter(Boolean) as HTMLElement[];
    return { id: p.getAttribute("data-twa-pile"), bg, edge: cs(p).boxShadow, contrast: texts.map((t) => ({ el: t.className, fg: cs(t).color, ratio: ratio(cs(t).color, bg) })), arrow: !!p.querySelector(".twa-cv") };
  });
  /* "filled": a control whose own ground is opaque and dark */
  const filled = [...run.querySelectorAll<HTMLElement>('button, [role="button"], a')].filter((b) => { const c = rgb(cs(b).backgroundColor); return (c[3] ?? 1) > 0.9 && lum(c) < 0.25; })
    .map((b) => b.getAttribute("data-twa") ?? b.className);
  const axis = run.querySelector<HTMLElement>(".twa-axis");
  const labs = [...run.querySelectorAll<HTMLElement>(".twa-lab")].map((l) => { const i = l.querySelector("i")!; return { days: Number((i.textContent ?? "").replace(/\D/g, "")), old: l.hasAttribute("data-old"), colour: cs(i).color, weight: cs(i).fontWeight }; });
  return {
    card: card ? { ...R(card)!, radius: cs(card).borderRadius, shadow: cs(card).boxShadow, bg: cs(card).backgroundColor } : null,
    band: band ? { ...R(band)!, bg: cs(band).backgroundColor, font: cs(band.querySelector("h2")!).fontFamily, size: cs(band.querySelector("h2")!).fontSize, date: band.querySelector("em")?.textContent ?? null } : null,
    deskCol: R(deskCol),
    hl: hl ? { text: hl.textContent, font: cs(hl).fontFamily, size: cs(hl).fontSize, h: hl.getBoundingClientRect().height, lh: parseFloat(cs(hl).lineHeight), over: hl.scrollWidth > hl.clientWidth + 0.5, small: !!hl.closest("[data-small]") } : null,
    sub: sub ? { text: sub.textContent, font: cs(sub).fontFamily } : null,
    or: root.querySelector(".twa-or")?.textContent ?? null,
    piles, filled,
    axis: axis ? { h: axis.getBoundingClientRect().height, image: cs(axis).backgroundImage, radius: cs(axis).borderRadius } : null,
    ticks: run.querySelectorAll(".twa-tmark").length, ticksShown: [...run.querySelectorAll<HTMLElement>(".twa-tmark")].filter((t) => cs(t).display !== "none").length,
    labs, rust: getComputedStyle(document.documentElement).getPropertyValue("--sp-rust").trim(),
    run: { scrollH: run.scrollHeight, clientH: run.clientHeight },
  };
};
const PILE_FILL: Record<string, string> = { wait: "rgb(246, 229, 220)", nudge: "rgb(241, 235, 223)", yours: "rgb(255, 255, 255)", house: "rgb(233, 237, 242)", quiet: "rgb(238, 235, 230)", rest: "rgb(255, 255, 255)" };

for (const vp of SIZES) {
  test(`S3–S6 · the card, the headline, the piles in colour, the line in colour at ${vp.width}`, async ({ page }) => {
    test.skip(!want("S3"));
    await openStart(page, vp);
    const L = await page.evaluate(LOOK);
    note(`S3-${vp.width}`, L);
    await page.screenshot({ path: `${DIR}/shots/start-${vp.width}.png` });
    /* S3 · one card with a band */
    expect(L.card, "the card").not.toBeNull();
    expect.soft(L.card!.radius).toBe("16px");
    expect.soft(L.card!.bg).toBe("rgb(255, 255, 255)");
    expect.soft(L.card!.shadow, "a hairline edge and a soft shadow").toMatch(/inset/);
    expect.soft(L.card!.l).toBeGreaterThanOrEqual(L.deskCol!.l - 0.5);
    expect.soft(L.card!.r).toBeLessThanOrEqual(L.deskCol!.r + 0.5);
    expect(L.band, "the band").not.toBeNull();
    expect.soft(Math.abs(L.band!.t - L.card!.t), "the band across the card's top").toBeLessThanOrEqual(0.5);
    expect.soft(Math.abs(L.band!.l - L.card!.l) + Math.abs(L.band!.r - L.card!.r), "the band the card's full width").toBeLessThanOrEqual(1);
    expect.soft(L.band!.h).toBeGreaterThanOrEqual(50);
    expect.soft(L.band!.bg, "the cream band").toBe("rgb(239, 233, 221)");
    expect.soft(L.band!.font, "Where to start in the typewriter face").toMatch(/Special Elite/i);
    expect.soft(L.run.scrollH, "the overview fits its height").toBeLessThanOrEqual(L.run.clientH + 1);
    /* S4 · the headline: typewriter, one line, never cut; one serif sub-line */
    expect.soft((L.hl?.text ?? "").length).toBeGreaterThan(0);
    expect.soft((L.sub?.text ?? "").length).toBeGreaterThan(0);
    expect.soft(L.hl!.font).toMatch(/Special Elite/i);
    expect.soft(L.sub!.font).toMatch(/Source Serif/i);
    expect.soft(L.hl!.h, `the headline on one line (${L.hl!.h} / ${L.hl!.lh})`).toBeLessThanOrEqual(L.hl!.lh * 1.2);
    expect.soft(L.hl!.over, "the headline is not cut").toBe(false);
    expect.soft(L.or).toBe("or choose a group on the left");
    /* S5 · the piles in colour, every text on them at 4.5:1 at least */
    expect(L.piles.length, "piles to check").toBeGreaterThan(0);
    for (const p of L.piles) {
      expect.soft(p.bg, `${p.id}: its fill`).toBe(PILE_FILL[p.id!]);
      expect.soft(p.arrow, `${p.id}: its arrow`).toBe(true);
      expect.soft(p.contrast.length).toBeGreaterThan(0);
      for (const c of p.contrast) expect.soft(c.ratio, `${p.id} ${c.el}: ${c.fg} on ${p.bg}`).toBeGreaterThanOrEqual(4.5);
    }
    /* S6 · exactly one filled button: Start */
    expect.soft(L.filled, "one filled button on the overview").toEqual(["start"]);
    /* the waiting line in colour */
    if (L.axis) {
      expect.soft(Math.round(L.axis.h)).toBe(6);
      expect.soft(L.axis.image).toMatch(/linear-gradient/);
      expect.soft(L.ticksShown, "no tick marks on the track").toBe(0);
      for (const l of L.labs) if (l.days > 56) expect.soft(l.old, `${l.days}d in rust`).toBe(true);
      for (const l of L.labs) if (l.days <= 56) expect.soft(l.old).toBe(false);
    }
  });
}
