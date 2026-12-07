/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v64 — the toolbar and the In use corner tab, measured on the emulator's built bundle.
 *
 *   npm run e2e:emu -- tests/e2e/pk64.measure.ts --project=measure --workers=1
 *
 * Fixture: the committed harness snapshot, unchanged.
 *   seed-ms-1  three live packages (seed-pkg-1, seed-pkg-3, seed-pkg-noversion) and one retired (seed-pkg-2)
 *   cv25-ms    four live packages, none retired, one created date
 *   msv12-ms   three live packages with three created dates
 *
 *   PK64-G  the toolbar sits between the explainer card and the workspace: 28px above it, 16px under it, ≥64px tall,
 *           at 1280 and 1512; no "retired package" link under the list
 *   PK64-L  Live shows the live packages, Retired the retired ones (and opens the first); none retired reads so
 *   PK64-O  each order gives the sequence of names restated here from the fixture (created dates from the harness
 *           file, figures from the chart's columns, the package in use from the list)
 *   PK64-B  Bring back: back to Live with the package open — then its toast's Undo, so the run leaves nothing changed
 *   PK64-D  ?pkg= a retired package switches the toolbar to Retired and opens it
 *   PK64-K  the menu: its title, Escape closes it and focus goes back to the button
 *   PK64-U  the In use corner tab: on the in-use tile in place of the pill, fully drawn on the first tile (no ancestor
 *           clips it, nothing covers it), its colours inverting between selected and unselected, ringed in the ground
 *   PK64-P  Query letters' and Versions' tiles keep their in-use pill and have no tab
 *
 * PK64_SHOTS=<dir> keeps screenshots. PK64_BREAK=all (or a comma list of BREAKS keys) plants each break in its own test.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { openRoute } from "./measure";

const SHOTS = process.env.PK64_SHOTS ?? "";
const BREAK = process.env.PK64_BREAK ?? "";
/* serial (stop at the first red) on a real run; with PK64_BREAK every test runs */
test.describe.configure({ mode: BREAK ? "default" : "serial" });
test.setTimeout(300_000);

const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const SECOND = "cv25-ms";

const BREAKS: Record<string, string> = {
  above: ".pk63 .pk64-tb { margin-top: 40px !important; }",
  below: ".pk63 .pk64-tb + .ql6-dk { margin-top: 32px !important; }",
  lists: ".pk63 .pk63-tray > .ql6-vr:first-of-type { display: none !important; }",
  order: ".pk63 .pk63-tray > .ql6-vr:first-of-type { order: 99; }",
  clip: ".pk63 .pk63-tray { overflow: hidden; }",
  invert: '.ql6p .ql6-vr[aria-pressed="true"] > .mut-tab { background: var(--ql6-navy) !important; color: var(--ql6-cream) !important; }',
  pill: ".pk63 .ql6-vr > .mut-tab { display: none !important; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");
const variants = (...k: string[]): string[][] => { const on = keys.filter((x) => k.includes(x)); return on.length ? on.map((x) => [x]) : [[]]; };
const tag = (v: string[]) => (v.length ? ` [break: ${v.join(",")}]` : "");

async function open(page: Page, route: string, ms: string, size: { width: number; height: number }, css = "") {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, route, size);
  await expect(page.locator(ROOT).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(`${ROOT} [data-pk64="toolbar"]`).locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { document.getElementById("app-stage-scroll")!.scrollTop = 0; });
  await page.waitForTimeout(800);
}
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
}
const vis = (page: Page, sel: string) => page.locator(`${ROOT} ${sel}`).locator("visible=true");

/** the list as drawn: tile ids top to bottom (by position, not markup), the open package, the view, the tile names */
const listState = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const tiles = [...el.querySelectorAll<HTMLElement>('[data-pk62="list"] [data-pk63="tile"]')].filter((t) => t.getClientRects().length)
    .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  return {
    ids: tiles.map((t) => t.getAttribute("data-pk62-row")!),
    names: tiles.map((t) => t.querySelector('[data-pk63="tile-name"]')?.textContent ?? ""),
    view: el.querySelector('[data-pk62="list"]')?.getAttribute("data-pk64-view") ?? null,
    open: el.querySelector('[data-pk62="open"]')?.getAttribute("data-pk62-id") ?? null,
    pressed: el.querySelector('[data-pk64="views"] [aria-pressed="true"]')?.textContent ?? null,
    none: el.querySelector('[data-pk64="no-retired"]')?.textContent ?? null,
    retiredPill: !!el.querySelector('[data-pk62="open"] [data-pk62="retired-pill"]'),
    bringBack: !!el.querySelector('[data-pk62="open"] [data-pk64="bring-back"]'),
    link: el.querySelectorAll('[data-pk62="retired"], [data-pk62="retired-toggle"]').length,
    inUse: [...el.querySelectorAll<HTMLElement>('[data-pk62="list"] [data-pk63="tile"]')].find((t) => t.querySelector('[data-pk63="disc"][data-on="true"]'))?.getAttribute("data-pk62-row") ?? null,
  };
}, ROOT);

/* ══ G — between the explainer card and the workspace: 28px above, 16px under ══ */
for (const size of [{ width: 1280, height: 800 }, { width: 1512, height: 900 }]) for (const v of variants("above", "below")) {
  test(`PK64-G the toolbar's place at ${size.width}${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, size, broken(...v));
    const g = await page.evaluate((root) => {
      const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
      const r = (s: string) => el.querySelector<HTMLElement>(s)?.getBoundingClientRect() ?? null;
      const card = r('[data-mex="card"]'), head = r('[data-mph="header"]'), tb = r('[data-pk64="toolbar"]')!, desk = r('[data-pk62="desk"]')!;
      const above = card ?? head!;
      return { above: tb.top - above.bottom, below: desk.top - tb.bottom, h: tb.height, w: tb.width, deskW: desk.width, tbLeft: tb.left, deskLeft: desk.left,
        card: !!card, link: el.querySelectorAll('[data-pk62="retired"], [data-pk62="retired-toggle"]').length,
        heading: el.querySelector('[data-pk64="toolbar-h"]')?.textContent };
    }, ROOT);
    console.log(`[PK64-G ${size.width}${tag(v)}]`, JSON.stringify(g));
    expect(g.heading).toBe("Your packages");
    expect(Math.abs(g.above - 28), "28px above the toolbar").toBeLessThanOrEqual(0.5);
    expect(Math.abs(g.below - 16), "16px between the toolbar and the workspace").toBeLessThanOrEqual(0.5);
    expect(g.h).toBeGreaterThanOrEqual(64);
    expect(Math.abs(g.w - g.deskW), "across the content width").toBeLessThanOrEqual(0.5);
    expect(Math.abs(g.tbLeft - g.deskLeft)).toBeLessThanOrEqual(0.5);
    expect(g.link, "the retired link under the list").toBe(0);
    await shot(page, `g-${size.width}`);
  });
}

/* ══ L — Live / Retired ══ */
for (const v of variants("lists")) test(`PK64-L Live shows the live packages, Retired the retired ones${tag(v)}`, async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 }, broken(...v));
  const a = await listState(page);
  await vis(page, '[data-pk64="views"] [data-v="ret"]').first().click();
  await page.waitForTimeout(500);
  const b = await listState(page);
  console.log(`[PK64-L${tag(v)}]`, JSON.stringify({ a, b }));
  expect(a.ids.length, "the population: live tiles").toBeGreaterThan(0);
  expect(a.view).toBe("live");
  expect(a.pressed).toBe("Live 3");
  expect([...a.ids].sort()).toEqual(["seed-pkg-1", "seed-pkg-3", "seed-pkg-noversion"]);
  expect(b.view).toBe("ret");
  expect(b.pressed).toBe("Retired 1");
  expect(b.ids).toEqual(["seed-pkg-2"]);
  /* the open package was live, so Retired opens its list's first, read-only, with Bring back */
  expect(b.open).toBe("seed-pkg-2");
  expect(b.retiredPill).toBe(true);
  expect(b.bringBack).toBe(true);
  /* and back: Live opens its list's first */
  await vis(page, '[data-pk64="views"] [data-v="live"]').first().click();
  await page.waitForTimeout(500);
  const c = await listState(page);
  expect(c.open).toBe(c.ids[0]);
  expect(c.bringBack).toBe(false);
  await shot(page, "l-retired");
});

test("PK64-L none retired: the Retired list says so", async ({ page }) => {
  await open(page, ROUTE, SECOND, { width: 1512, height: 900 });
  await vis(page, '[data-pk64="views"] [data-v="ret"]').first().click();
  await page.waitForTimeout(500);
  const s = await listState(page);
  console.log("[PK64-L none]", JSON.stringify(s));
  expect(s.pressed).toBe("Retired 0");
  expect(s.ids).toEqual([]);
  expect(s.none).toBe("No retired packages.");
});

/* ══ O — the three orders, against a restatement from the fixture ══ */
const harness = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, { createdDate?: string }> };
const created = (id: string) => {
  const k = Object.keys(harness.docs).find((x) => x.endsWith(`/packages/${id}`) || x.endsWith(`/submissionPackages/${id}`));
  const t = k ? Date.parse(harness.docs[k].createdDate ?? "") : NaN;
  return Number.isFinite(t) ? t : -Infinity;
};
for (const ms of [EVERYDAY, SECOND, "msv12-ms"]) for (const v of variants("order")) test(`PK64-O the three orders (${ms})${tag(v)}`, async ({ page }) => {
  await open(page, ROUTE, ms, { width: 1512, height: 900 }, broken(...v));
  const first = await listState(page); /* opens on "In use first" */
  /* the built order and the figures, from the chart's columns (data-i is the column's place in the built list) */
  const cols = await page.evaluate((root) => {
    const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
    return [...el.querySelectorAll<HTMLElement>('[data-pk63="col"]')].map((c) => ({ id: c.dataset.id!, i: +c.dataset.i!, sent: +c.dataset.sent!, asked: +c.dataset.asked! }));
  }, ROOT);
  const liveIds = new Set(first.ids);
  const built = cols.filter((c) => liveIds.has(c.id)).sort((a, b) => a.i - b.i).map((c) => c.id);
  const fig = Object.fromEntries(cols.map((c) => [c.id, c]));
  const seen: Record<string, string[]> = {};
  for (const k of ["new", "best", "use"]) {
    await vis(page, '[data-pk64="order"]').first().click();
    await vis(page, `[data-pk64="order-menu"] [data-k="${k}"]`).first().click();
    await page.waitForTimeout(400);
    seen[k] = (await listState(page)).ids;
  }
  const inUse = first.inUse;
  const pos = (x: string) => built.indexOf(x);
  const want: Record<string, string[]> = {
    use: inUse ? [inUse, ...built.filter((x) => x !== inUse)] : built,
    new: [...built].sort((a, b) => created(b) - created(a) || pos(a) - pos(b)),
    best: [
      ...built.filter((x) => fig[x].sent > 0).sort((a, b) => fig[b].asked / fig[b].sent - fig[a].asked / fig[a].sent || fig[b].sent - fig[a].sent || pos(a) - pos(b)),
      ...built.filter((x) => !(fig[x].sent > 0)),
    ],
  };
  const differ = new Set(Object.values(want).map((x) => x.join())).size;
  console.log(`[PK64-O ${ms}${tag(v)}]`, JSON.stringify({ built, inUse, fig, seen, want, differ }));
  expect(built.length, "the population").toBeGreaterThan(1);
  expect(built.length, "every live tile has a column").toBe(first.ids.length);
  expect(first.ids, "opens on In use first").toEqual(want.use);
  if (ms === EVERYDAY) expect(want.new.join(), "seed-ms-1 separates Newest first from Most successful first").not.toBe(want.best.join());
  for (const k of ["use", "new", "best"]) expect(seen[k], `order ${k}`).toEqual(want[k]);
  await expect(vis(page, '[data-pk64="order"]').first()).toHaveText("In use first");
});

/* the fixture has no package in use (seed-ms-1's activePackageId names a package that is gone; no other manuscript sets
   one), so "In use first" is the built order there. This test makes one in use with the band's "Use for new queries",
   reads the three orders, and puts it back with that toast's Undo (6s, no navigation in between).
   ⚠️ NO FIXTURE MAKES ALL THREE DIFFER AT ONCE: only seed-pkg-3, msv12-pkg-1 and msv12-pkg-2 are finished (can be put
   in use), and each is first in Newest or Most successful. So the pairs are split across fixtures: seed-ms-1 separates
   Newest from Most successful (and In use first from Most successful); msv12-ms with msv12-pkg-2 in use separates In use
   first from both. packagesV64.test's fixture has all three differ. */
/* the manuscript's stored activePackageId, read straight from the emulator (the page's cache can show an Undo the
   database never received: a run once went on with msv12-pkg-2 still in use) */
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = (harness as unknown as { uid: string }).uid;
async function storedActive(ms: string): Promise<string> {
  const r = await fetch(`${EMU}/users/${UID}/manuscripts/${ms}`, { headers: { Authorization: "Bearer owner" }, signal: AbortSignal.timeout(10_000) });
  const j = (await r.json()) as { fields?: { activePackageId?: { stringValue?: string } } };
  return j.fields?.activePackageId?.stringValue ?? "";
}
async function useThenUndo<T>(page: Page, id: string, body: () => Promise<T>): Promise<T> {
  const ms = await page.evaluate(() => localStorage.getItem("scriptally_active_manuscript_id")) ?? "";
  const was = await storedActive(ms);
  expect(was, "nothing of this test's is in use before it starts").not.toBe(id);
  await vis(page, `[data-pk62="list"] [data-pk62-row="${id}"]`).first().click();
  await vis(page, '[data-pk62="open"] [data-pk62="use"]').first().click();
  await expect(vis(page, `[data-pk62="list"] [data-pk62-row="${id}"] [data-pk63="disc"][data-on="true"]`).first()).toBeVisible({ timeout: 3000 });
  /* the page opens the package only once the write resolves (the toast comes with it): wait for it, or a click made
     in between is overridden */
  await expect(page.locator(".sa-toast-undo:visible").last()).toBeVisible({ timeout: 3000 });
  await page.waitForTimeout(100);
  let out: T;
  try { out = await body(); } finally {
    await page.locator(".sa-toast-undo:visible").last().click({ timeout: 3000 });
  }
  await expect(vis(page, '[data-pk62="list"] [data-pk63="disc"][data-on="true"]')).toHaveCount(0, { timeout: 4000 });
  /* and the database has it back, before the test (and its page) ends */
  await expect.poll(() => storedActive(ms), { timeout: 10_000, message: "the Undo reached the database" }).toBe(was);
  return out!;
}
for (const v of variants("order")) test(`PK64-O the three orders with a package in use (msv12-ms)${tag(v)}`, async ({ page }) => {
  await open(page, ROUTE, "msv12-ms", { width: 1512, height: 900 }, broken(...v));
  const cols = await page.evaluate((root) => {
    const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
    return [...el.querySelectorAll<HTMLElement>('[data-pk63="col"]')].map((c) => ({ id: c.dataset.id!, i: +c.dataset.i!, sent: +c.dataset.sent!, asked: +c.dataset.asked! }));
  }, ROOT);
  const before = await listState(page);
  const liveIds = new Set(before.ids);
  const built = cols.filter((c) => liveIds.has(c.id)).sort((a, b) => a.i - b.i).map((c) => c.id);
  const fig = Object.fromEntries(cols.map((c) => [c.id, c]));
  const IN = "msv12-pkg-2";
  const seen = await useThenUndo(page, IN, async () => {
    const r: Record<string, string[]> = { use: (await listState(page)).ids };
    for (const k of ["new", "best", "use"]) {
      await vis(page, '[data-pk64="order"]').first().click();
      await vis(page, `[data-pk64="order-menu"] [data-k="${k}"]`).first().click();
      await page.waitForTimeout(120);
      r[k === "use" ? "use2" : k] = (await listState(page)).ids;
    }
    return r;
  });
  const pos = (x: string) => built.indexOf(x);
  const want = {
    use: [IN, ...built.filter((x) => x !== IN)],
    new: [...built].sort((a, b) => created(b) - created(a) || pos(a) - pos(b)),
    best: [
      ...built.filter((x) => fig[x].sent > 0).sort((a, b) => fig[b].asked / fig[b].sent - fig[a].asked / fig[a].sent || fig[b].sent - fig[a].sent || pos(a) - pos(b)),
      ...built.filter((x) => !(fig[x].sent > 0)),
    ],
  };
  const differ = new Set([want.use, want.new, want.best].map((x) => x.join())).size;
  console.log(`[PK64-O in use${tag(v)}]`, JSON.stringify({ built, seen, want, differ }));
  expect(built.length, "the population").toBeGreaterThan(1);
  expect(differ, "In use first differs from the other two here").toBeGreaterThanOrEqual(2);
  expect(want.use.join(), "the package in use is not first in Newest first").not.toBe(want.new.join());
  expect(seen.use).toEqual(want.use);
  expect(seen.new).toEqual(want.new);
  expect(seen.best).toEqual(want.best);
  expect(seen.use2).toEqual(want.use);
});

/* ══ D — ?pkg= a retired package ══ */
test("PK64-D ?pkg= a retired package switches the toolbar to Retired and opens it", async ({ page }) => {
  await open(page, `${ROUTE}?pkg=seed-pkg-2`, EVERYDAY, { width: 1512, height: 900 });
  await page.waitForTimeout(600);
  const s = await listState(page);
  console.log("[PK64-D]", JSON.stringify(s));
  expect(s.view).toBe("ret");
  expect(s.pressed).toBe("Retired 1");
  expect(s.open).toBe("seed-pkg-2");
});

/* ══ K — the order menu: title, Escape, focus ══ */
test("PK64-K the order menu: titled, Escape closes it, focus goes back", async ({ page }) => {
  await open(page, ROUTE, EVERYDAY, { width: 1512, height: 900 });
  await vis(page, '[data-pk64="order"]').first().click();
  const m = await page.evaluate((root) => {
    const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
    const pop = el.querySelector<HTMLElement>('[data-pk64="order-menu"]');
    return { title: pop?.querySelector("p")?.textContent, items: [...(pop?.querySelectorAll("button") ?? [])].map((b) => b.textContent), focus: document.activeElement?.getAttribute("data-k"),
      cls: pop?.className };
  }, ROOT);
  await shot(page, "k-menu");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ open: document.querySelectorAll('[data-pk64="order-menu"]').length, focus: document.activeElement?.getAttribute("data-pk64") }));
  console.log("[PK64-K]", JSON.stringify({ m, after }));
  expect(m.title).toBe("Order the list");
  expect(m.items).toEqual(["In use first", "Newest first", "Most successful first"]);
  expect(m.cls).toContain("ql6-pop");
  expect(m.focus).toBe("use");
  expect(after.open).toBe(0);
  expect(after.focus).toBe("order");
});

/* ══ B — Bring back, and its Undo ══ */
test("PK64-B Bring back returns to Live with the package open; its toast's Undo retires it again", async ({ page }) => {
  await open(page, `${ROUTE}?pkg=seed-pkg-2`, EVERYDAY, { width: 1512, height: 900 });
  await page.waitForTimeout(600);
  const a = await listState(page);
  await vis(page, '[data-pk62="open"] [data-pk64="bring-back"]').first().click();
  await page.waitForTimeout(1500);
  const b = await listState(page);
  /* restore what the click wrote, from the toast, before anything navigates */
  await page.locator(".sa-toast-undo:visible").last().click({ timeout: 6000 });
  await page.waitForTimeout(1500);
  const c = await listState(page);
  console.log("[PK64-B]", JSON.stringify({ a, b, c }));
  expect(a.view).toBe("ret");
  expect(a.open).toBe("seed-pkg-2");
  expect(b.view).toBe("live");
  expect(b.open).toBe("seed-pkg-2");
  expect(b.ids).toContain("seed-pkg-2");
  expect(b.pressed).toBe("Live 4");
  expect(c.ids).not.toContain("seed-pkg-2");
});

/* ══ U — the In use corner tab (Phase 2). Makes msv12-pkg-2 in use and puts it back with the toast's Undo ══ */
const tabRead = (page: Page, id: string) => page.evaluate(([root, id]) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const tile = el.querySelector<HTMLElement>(`[data-pk62="list"] [data-pk62-row="${id}"]`)!;
  const tab = tile.querySelector<HTMLElement>('[data-mut="in-use-tab"]');
  const tiles = [...el.querySelectorAll<HTMLElement>('[data-pk62="list"] [data-pk63="tile"]')].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  const t = tile.getBoundingClientRect();
  const out: Record<string, unknown> = { first: tiles[0] === tile, selected: tile.getAttribute("aria-pressed"), tab: !!tab,
    pills: tile.querySelectorAll('[data-ql6="in-use"], .ql6-use').length, tileBg: getComputedStyle(tile).backgroundColor };
  if (!tab) return out;
  const r = tab.getBoundingClientRect(), cs = getComputedStyle(tab);
  /* every ancestor that clips (overflow other than visible) must contain the whole tab */
  const clippedBy: string[] = [];
  for (let a = tab.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const o = getComputedStyle(a);
    if (o.overflowX !== "visible" || o.overflowY !== "visible" || o.clipPath !== "none") {
      const b = a.getBoundingClientRect();
      if (r.top < b.top - 0.5 || r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.bottom > b.bottom + 0.5) clippedBy.push(`${a.tagName}.${a.className}`);
    }
  }
  /* nothing drawn over it: five points inside its rounded shape (ends, top, bottom, centre) hit the tab */
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  tab.style.pointerEvents = "auto"; /* the tab is pointer-events: none (clicks go to the tile); hit-test it for the reading */
  const pts = [[r.left + 6, cy], [r.right - 6, cy], [cx, r.top + 2], [cx, r.bottom - 2], [cx, cy]];
  const covered = pts.filter(([x, y]) => { const h = document.elementFromPoint(x, y); return !h || !(h === tab || tab.contains(h) || h === tile); }).length;
  /* the ground the tile stands on: the first opaque background up the tree */
  let ground = "";
  for (let a = tile.parentElement; a; a = a.parentElement) { const bg = getComputedStyle(a).backgroundColor; if (bg && bg !== "transparent" && !/rgba\(.*, 0\)$/.test(bg)) { ground = bg; break; } }
  tab.style.pointerEvents = "";
  return { ...out, text: tab.textContent, svg: !!tab.querySelector("svg"),
    top: r.top - t.top, right: t.right - r.right, h: r.height, radius: cs.borderTopLeftRadius, font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily.split(",")[0]}`,
    padL: cs.paddingLeft, padR: cs.paddingRight, bg: cs.backgroundColor, color: cs.color, ring: cs.boxShadow, ground,
    inViewport: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, clippedBy, covered,
    nameW: tile.querySelector<HTMLElement>('[data-pk63="tile-name"]')!.parentElement!.getBoundingClientRect().width,
    lineW: tile.querySelector<HTMLElement>('[data-pk63="tile-line"]')!.getBoundingClientRect().width };
}, [ROOT, id] as const);

for (const v of variants("clip", "invert", "pill")) test(`PK64-U the In use corner tab${tag(v)}`, async ({ page }) => {
  await open(page, ROUTE, "msv12-ms", { width: 1512, height: 900 }, broken(...v));
  const IN = "msv12-pkg-2", OTHER = "msv12-pkg-1";
  const { sel, unsel } = await useThenUndo(page, IN, async () => {
    const sel = await tabRead(page, IN);
    await shot(page, "u-selected");
    await vis(page, `[data-pk62="list"] [data-pk62-row="${OTHER}"]`).first().click();
    await page.waitForTimeout(250);
    const unsel = await tabRead(page, IN);
    await shot(page, "u-unselected");
    return { sel, unsel };
  });
  const after = await tabRead(page, IN);
  console.log(`[PK64-U${tag(v)}]`, JSON.stringify({ sel, unsel, after }));
  for (const [k, s] of [["selected", sel], ["unselected", unsel]] as const) {
    expect(s.tab, `${k}: the tab renders`).toBe(true);
    expect(s.pills, `${k}: no pill on the tile`).toBe(0);
    expect(s.text).toBe("In use");
    expect(s.svg, "the tick").toBe(true);
    expect(s.first, "In use first: the tile in use is the first tile").toBe(true);
    expect(Math.abs((s.top as number) + 11), "11px above the tile").toBeLessThanOrEqual(0.5);
    expect(Math.abs((s.right as number) - 14), "14px in from the right").toBeLessThanOrEqual(0.5);
    expect(Math.abs((s.h as number) - 24)).toBeLessThanOrEqual(0.5);
    expect(s.radius).toBe("12px");
    expect(s.padL).toBe("10px");
    expect(s.padR).toBe("10px");
    expect(String(s.font)).toMatch(/^600 13px /);
    expect(s.clippedBy, `${k}: no ancestor clips the tab`).toEqual([]);
    expect(s.covered, `${k}: nothing covers the tab`).toBe(0);
    expect(s.inViewport).toBe(true);
    expect(String(s.ring), "a 2px ring in the ground's colour").toBe(`${s.ground} 0px 0px 0px 2px`);
    expect(Math.abs((s.nameW as number) - (s.lineW as number)), "the name takes the tile's full width").toBeLessThanOrEqual(0.5);
  }
  expect(sel.selected).toBe("true");
  expect(unsel.selected).toBe("false");
  /* the colours invert: navy/cream on a tile, cream/ink on the selected (navy) tile */
  expect(unsel.bg, "unselected: the tab's ground is the selected tile's navy").toBe(sel.tileBg);
  expect(sel.bg, "selected: the tab's ground is cream").not.toBe(unsel.bg);
  expect(unsel.color, "unselected: cream type, the selected tab's ground").toBe(sel.bg);
  expect(sel.color, "selected: ink type").not.toBe(unsel.color);
  expect(after.tab, "after Undo nothing is in use").toBe(false);
});

/* ══ P — Query letters and Versions keep their pill ══ */
for (const [name, route] of [["Query letters", "/materials/letters"], ["Versions", "/manuscripts/versions"]] as const) test(`PK64-P ${name} keeps its in-use pill`, async ({ page }) => {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, EVERYDAY);
  await openRoute(page, route, { width: 1512, height: 900 });
  await expect(page.locator('.ql6-tray [data-ql6="in-use"]').locator("visible=true").first()).toBeVisible({ timeout: 30_000 });
  const s = await page.evaluate(() => ({
    pills: [...document.querySelectorAll<HTMLElement>('.ql6-tray .ql6-vr [data-ql6="in-use"]')].filter((x) => x.offsetWidth > 0).length,
    tabs: document.querySelectorAll('[data-mut="in-use-tab"]').length,
  }));
  console.log(`[PK64-P ${name}]`, JSON.stringify(s));
  expect(s.pills).toBe(1);
  expect(s.tabs).toBe(0);
});

