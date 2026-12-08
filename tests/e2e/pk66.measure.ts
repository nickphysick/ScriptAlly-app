/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Submission packages v66 — the hawk breaks out of the header card, and the page takes the simpler type scale
 * (design-refs/submission-packages-v66). Measured on the emulator's built bundle; nothing here writes.
 *
 *   npm run e2e:emu -- tests/e2e/pk66.measure.ts --project=measure --workers=1
 *
 * Fixture: the committed harness snapshot, unchanged.
 *   seed-ms-1      several packages: three live (seed-pkg-1 has a 57-character name), seed-pkg-2 retired
 *   cv25-ms-empty  day one: no package at all
 *   ⚠️ No manuscript has exactly one package. "One package" is seed-ms-1's Retired view: one tile in the list, one
 *      package open (the brief's sample "One package"; the report says so). No package is in use on the harness, so the
 *      In use pills' sizes are held by the source lock (pk66.test), not measured here.
 *
 *   C0   the census: every element on the page that draws text, with its face, size and weight (logged, not asserted)
 *   N1   the hawk file's last pixel row: its alpha (⚠️ 1/255, not 0, in the pack's file — the report says so); the
 *        visible shadow (alpha 3 and up) ends inside the file, so nothing visible is cropped
 *   N2, N3  retired in v67 (8 Dec): the card is gone; the title row's hawk is tests/e2e/pk67.measure.ts T2
 *   N4   Special Elite on exactly the page's h1 "Your packages" (workspace; v67, was the card's heading) and the landing
 *        page's h1 and headlines (day one, How it works), and on nothing else, in every state at 1512 and 1280
 *   N5   the brief's sizes (C), each within 0.5px (v67: the card's, the links' and the chart's sizes went with them;
 *        the title row's and the table's are pk67.measure)
 *   N7   nothing overflows sideways, every state, 1280–1680
 *   (N6 is pk65.measure.ts, run alongside; N8 is unit: explainerCardStable + pk66.test)
 *
 * PK66_SHOTS=<dir> keeps screenshots. PK66_CENSUS=<file> writes C0's census. PK66_BREAK=all (or a comma list of BREAKS
 * keys) plants each break in its own test.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

const SHOTS = process.env.PK66_SHOTS ?? "";
const CENSUS = process.env.PK66_CENSUS ?? "";
const BREAK = process.env.PK66_BREAK ?? "";
/* independent tests: one red does not skip the rest */
test.describe.configure({ mode: "default" });
test.setTimeout(300_000);

const WIDTHS = [1280, 1400, 1512, 1680];
const HEIGHT = 900;

const BREAKS: Record<string, string> = {
  art: "", /* N1 reads HAWK_STANDING's cropped file instead of the full one */
  face: ".pk65 .pk65-vr-n { font-family: var(--sp-type) !important; }",
  size: ".pk65 .pk65-vr, .pk65 .pk65-gh { min-height: 84px !important; }",
  sideways: ".pk65 .pk65-ws, .pk65 .pk65-lp { min-width: 3000px !important; }",
};
const keys = BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean);
const broken = (...k: string[]) => keys.filter((x) => k.includes(x)).map((x) => BREAKS[x]).join("\n");
const variants = (...k: string[]): string[][] => { const on = keys.filter((x) => k.includes(x)); return on.length ? on.map((x) => [x]) : [[]]; };
const tag = (v: string[]) => (v.length ? ` [break: ${v.join(",")}]` : "");

const ROUTE = "/queries/packages";
const ROOT = "[data-pk62='page']";
const EVERYDAY = "seed-ms-1";
const EMPTY = "cv25-ms-empty";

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
const retiredView = async (page: Page) => {
  /* v67: Retired is a tab under the title (was the "{n} retired" link) */
  await page.locator(`${ROOT} [data-pk67="tab"][data-k="ret"]`).locator("visible=true").first().click();
  await page.waitForTimeout(500);
};
/** the page's scroller: the nearest ancestor of the page root that scrolls — its box is the sheet */
const SCROLLER = `(() => { let p = [...document.querySelectorAll("${ROOT}")].find((x) => x.getClientRects().length)?.parentElement;
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement; return p; })()`;

/** every visible element in the page root with text of its own: a selector path, its face, size and weight */
const census = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const name = (e: Element) => e.tagName.toLowerCase() + [...e.classList].map((c) => "." + c).join("")
    + [...e.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}="${a.value}"]`).join("");
  const out: { path: string; face: string; size: number; weight: string; text: string }[] = [];
  for (const e of el.querySelectorAll<HTMLElement>("*")) {
    if (!e.getClientRects().length) continue;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
    const cs = getComputedStyle(e);
    if (cs.visibility === "hidden") continue;
    /* visually hidden (the page's h1, `.pk65-sr`): it draws nothing */
    if (e.getBoundingClientRect().width <= 1 && cs.overflow === "hidden") continue;
    const path = [name(e.parentElement!), name(e)].join(" > ");
    out.push({ path, face: cs.fontFamily.split(",")[0].replace(/["']/g, "").trim(), size: parseFloat(cs.fontSize), weight: cs.fontWeight, text: e.textContent!.trim().slice(0, 40) });
  }
  return out;
}, ROOT);

const STATES: { k: string; ms: string; route: string; then?: (p: Page) => Promise<void> }[] = [
  { k: "several", ms: EVERYDAY, route: ROUTE },
  { k: "one (retired view)", ms: EVERYDAY, route: ROUTE, then: retiredView },
  { k: "day one", ms: EMPTY, route: ROUTE },
  { k: "how it works", ms: EVERYDAY, route: `${ROUTE}?how=1` },
];

/* ══ C0 — the census: what draws text, in what face ══ */
test("C0 census: every element that draws text, by face", async ({ page }) => {
  const all: Record<string, Awaited<ReturnType<typeof census>>> = {};
  for (const s of STATES) {
    await open(page, s.route, s.ms, { width: 1512, height: HEIGHT });
    if (s.then) await s.then(page);
    all[s.k] = await census(page);
    const type = all[s.k].filter((x) => /Special Elite/i.test(x.face));
    console.log(`[C0 ${s.k}] ${all[s.k].length} text elements; typewriter on ${type.length}:\n` + type.map((x) => `  ${x.size}px ${x.path}  "${x.text}"`).join("\n"));
  }
  if (CENSUS) writeFileSync(CENSUS, JSON.stringify(all, null, 1));
});

/* ══ N1 — the file: the shadow is not cropped ══ */
for (const v of variants("art")) {
  test(`N1 the hawk file's last row${tag(v)}`, async ({ page }) => {
    await open(page, ROUTE, EVERYDAY, { width: 1512, height: HEIGHT });
    /* v67: the title row draws it (was the card) */
    const drawn = await page.locator(`${ROOT} [data-pk67="hawk"]`).locator("visible=true").first().getAttribute("src");
    expect(drawn, "the title row draws the full standing hawk").toContain("packages-hawk-standing-full.png");
    const src = v.includes("art") ? "/images/packages/packages-hawk-standing.png" : drawn!;
    const r = await page.evaluate(async (u) => {
      const img = new Image(); img.src = u as string; await img.decode();
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const rowMax = (y: number) => { let m = 0; for (let x = 0; x < c.width; x++) m = Math.max(m, d[(y * c.width + x) * 4 + 3]); return m; };
      let lastVisible = -1; for (let y = c.height - 1; y >= 0; y--) if (rowMax(y) >= 3) { lastVisible = y; break; }
      return { w: c.width, h: c.height, lastRowAlpha: rowMax(c.height - 1), lastVisibleRow: lastVisible };
    }, src);
    console.log(`[N1${tag(v)}]`, JSON.stringify(r));
    /* ⚠️ the brief asks for a fully transparent last row; the pack's file ends on a 1/255 tail of the shadow's fade (the
       report's first false premise). Asserted: invisible (≤ 1/255), and the visible shadow ends inside the file. */
    expect(r.lastRowAlpha, "last row invisible").toBeLessThanOrEqual(1);
    expect(r.h - 1 - r.lastVisibleRow, "the visible shadow ends inside the file").toBeGreaterThanOrEqual(3);
  });
}

/* ══ N2 / N3 — retired in v67: the card and its hawk are gone (tests/e2e/pk67.measure.ts T2 measures the title row's) ══ */

/* ══ N4 — Special Elite on exactly B's elements ══ */
const TYPE_OK: Record<string, RegExp[]> = {
  workspace: [/h1\.pk67-h1\[data-pk67="h1"\]$/],
  landing: [/ > h1(\[[^\]]*\])*$/, / > h2(\[[^\]]*\])*$/],
};
for (const width of [1512, 1280]) for (const v of variants("face")) {
  test(`N4 the typewriter face only where B puts it, at ${width}${tag(v)}`, async ({ page }) => {
    const bad: string[] = []; const seen: Record<string, number> = {};
    for (const s of STATES) {
      await open(page, s.route, s.ms, { width, height: HEIGHT }, broken(...v));
      if (s.then) await s.then(page);
      const all = await census(page);
      const kind = s.k === "day one" || s.k === "how it works" ? "landing" : "workspace";
      const type = all.filter((x) => /Special Elite/i.test(x.face));
      seen[s.k] = type.length;
      for (const x of type) if (!TYPE_OK[kind].some((re) => re.test(x.path))) bad.push(`${s.k}: ${x.path} "${x.text}"`);
      /* each allowed element really is in the face (v67: the title h1; the landing page's h1 and four headlines) */
      if (kind === "workspace") expect(type.filter((x) => /pk67-h1/.test(x.path)).length, `${s.k}: the title h1`).toBe(1);
      else expect(type.length, `${s.k}: h1 + four headlines`).toBe(5);
      /* everything else is Source Serif 4 — but for the queries table's initials, JetBrains Mono as in the reference */
      const other = [...new Set(all.filter((x) => !/Special Elite|Source Serif 4/i.test(x.face)).map((x) => `${x.face} ${x.path}`))];
      if (other.length) console.log(`[N4 ${width} ${s.k}] not Source Serif 4:\n  ` + other.join("\n  "));
      for (const o of other) if (!/^JetBrains Mono div\.ql6-qrow\[.* > span\.ql5-qi$/.test(o)) bad.push(`${s.k}: not the serif: ${o}`);
    }
    console.log(`[N4 ${width}${tag(v)}] typewriter counts`, JSON.stringify(seen), bad.length ? "\n  BAD " + bad.join("\n  BAD ") : "");
    expect(bad, "Special Elite outside B").toEqual([]);
  });
}

/* ══ N5 — the sizes in C ══ */
const sizes = (page: Page) => page.evaluate((root) => {
  const el = [...document.querySelectorAll<HTMLElement>(root)].find((x) => x.getClientRects().length)!;
  const one = (s: string) => [...el.querySelectorAll<HTMLElement>(s)].find((x) => x.getClientRects().length) ?? null;
  const fs = (s: string) => { const e = one(s); return e ? parseFloat(getComputedStyle(e).fontSize) : null; };
  const fw = (s: string) => { const e = one(s); return e ? getComputedStyle(e).fontWeight : null; };
  const h = (s: string) => { const e = one(s); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : null; };
  const w = (s: string) => { const e = one(s); return e ? Math.round(e.getBoundingClientRect().width * 10) / 10 : null; };
  const rad = (s: string) => { const e = one(s); return e ? parseFloat(getComputedStyle(e).borderTopLeftRadius) : null; };
  /* a tile whose name fits one line */
  const tiles = [...el.querySelectorAll<HTMLElement>('[data-pk63="tile"]')].filter((t) => { const n = t.querySelector<HTMLElement>(".pk65-vr-n")!; return n.getBoundingClientRect().height < parseFloat(getComputedStyle(n).lineHeight) * 1.5; });
  return {
    /* v67: the card's heading and line and the live link are gone; + New package keeps its size in the title row */
    "new button h": h('[data-pk67="title-row"] .pk65-mb'), "new button fs": fs('[data-pk67="title-row"] .pk65-mb'), "new button radius": rad('[data-pk67="title-row"] .pk65-mb'),
    "list column": w('[data-pk62="list"]'),
    "tile h (one line)": tiles.length ? Math.round(tiles[0].getBoundingClientRect().height * 10) / 10 : null,
    "tile disc": h('[data-pk63="tile"] .ql6-li'), "tile name": fs(".pk65-vr-n"), "tile line": fs('[data-pk63="tile-line"]'),
    "tile radius": rad('[data-pk63="tile"]'),
    "ghost h": h('[data-pk65="ghost-new"]'), "ghost name": fs('[data-pk65="ghost-new"] b'), "ghost line": fs('[data-pk65="ghost-new"] em'),
    "header min": h(".pk65-dh"), "open name": fs(".pk65-dh .pk65-name"), "header disc": h(".pk65-dh .ql6-li"),
    "use button h": h(".pk65-dh .pk65-b1"), "use button fs": fs(".pk65-dh .pk65-b1"), "header pill h": h(".pk65-dh .ql6-use"),
    "group heading": fs(".pk65-ob h3"), "doc name": fs(".pk65-dt > b"), "doc label": fs(".pk65-dt-top em"), "doc sub": fs(".pk65-dt > span"),
    "doc link": fs(".pk65-dt .ql6-lnk"), "doc icon": h(".pk65-dt .ql6-lf-i"), "doc radius": rad(".pk65-dt:not(.is-opt)"),
    "asks item": fs(".pk65-xi"), "asks item weight": fw(".pk65-xi"), "copied-from": fs(".pk65-cfrom"), "lock line": fs(".pk65-lk"),
    "big figure": fs(".pk65-rh-f b"), "of": fs(".pk65-rh-f p"), "asked for more": fs(".pk65-rh-f span"), "bar h": h(".pk65-rh-bar"),
    "bar count": fs(".pk65-sg b"), "verdict h": h(".pk65-vd"), "verdict fs": fs(".pk65-vd"), "replied line": fs(".pk65-rh-b > p"),
    "agent name": fs(".pk65-qt .ql6-qn b"),
    /* v67: the chart's sizes went with the chart */
  };
}, ROOT);
const WANT: Record<string, number | string | boolean> = {
  "new button h": 40, "new button fs": 15, "new button radius": 10,
  "tile h (one line)": 68, "tile disc": 40, "tile name": 16.5, "tile line": 14, "tile radius": 12,
  "ghost h": 68, "ghost name": 15.5, "ghost line": 13.5, "open name": 22, "header disc": 40, "use button h": 36, "use button fs": 14,
  "header pill h": 26, "group heading": 17, "doc name": 17, "doc label": 13.5, "doc sub": 14, "doc link": 14, "doc icon": 32, "doc radius": 12,
  "asks item": 15.5, "asks item weight": "400", "copied-from": 14.5, "lock line": 14.5, "big figure": 38, "of": 17, "asked for more": 14.5,
  "bar h": 28, "bar count": 14.5, "verdict h": 24, "verdict fs": 13, "replied line": 14.5, "agent name": 15.5,
};
/* what this fixture cannot show: no package is in use (no header pill); a copied-from or lock line only where it applies */
const FIXTURE_GAPS = ["header pill h", "lock line", "copied-from", "use button h", "use button fs"];
for (const width of [1280, 1512]) for (const v of variants("size")) {
  test(`N5 the sizes in C at ${width}${tag(v)}`, async ({ page }) => {
    const got: Record<string, unknown> = {};
    for (const st of ["several", "one"] as const) {
      await open(page, ROUTE, EVERYDAY, { width, height: HEIGHT }, broken(...v));
      if (st === "one") await retiredView(page);
      const r = await sizes(page);
      for (const [k, x] of Object.entries(r)) if (x !== null && got[k] === undefined) got[k] = x;
    }
    console.log(`[N5 ${width}${tag(v)}]`, JSON.stringify(got));
    const missing: string[] = []; const off: string[] = [];
    for (const [k, want] of Object.entries(WANT)) {
      const x = got[k];
      if (x === undefined) { missing.push(k); continue; }
      if (typeof want === "number" ? Math.abs((x as number) - want) > 0.5 : x !== want) off.push(`${k}: ${x} (want ${want})`);
    }
    if (missing.length) console.log(`[N5 ${width}] not on the fixture: ${missing.join(", ")}`);
    expect(off, "sizes off").toEqual([]);
    expect(got["header min"] as number, "the open package's header at least 64px").toBeGreaterThanOrEqual(63.5);
    const lc = got["list column"] as number;
    /* the tray reaches 14px into the gap (v65: the selected tile's pointer is not clipped), so its box is column + 14 */
    expect(lc >= 300 + 14 - 0.5 && lc <= 348 + 14 + 0.5, `list column ${lc} within minmax(300px, 348px) + the tray's 14px`).toBe(true);
    expect(missing.filter((k) => !FIXTURE_GAPS.includes(k)), "read on the page").toEqual([]);
  });
}

/* ══ N7 — nothing sideways ══ */
const sideways = (page: Page) => page.evaluate((sc) => {
  const port = (0, eval)(sc as string) as HTMLElement;
  return { port: port.scrollWidth - port.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}, SCROLLER);
for (const width of WIDTHS) for (const v of variants("sideways")) {
  test(`N7 nothing overflows sideways at ${width}${tag(v)}`, async ({ page }) => {
    const got: Record<string, { port: number; doc: number }> = {};
    for (const s of STATES) {
      /* day one and How it works at 1280 and 1512, as the brief asks; the workspace at all four */
      if ((s.k === "day one" || s.k === "how it works") && width !== 1280 && width !== 1512) continue;
      await open(page, s.route, s.ms, { width, height: HEIGHT }, broken(...v));
      if (s.then) await s.then(page);
      got[s.k] = await sideways(page);
      await shot(page, `n7-${width}-${s.k.replace(/\W+/g, "-")}`);
    }
    console.log(`[N7 ${width}${tag(v)}]`, JSON.stringify(got));
    for (const [k, r] of Object.entries(got)) {
      expect(r.port, `${k}: the sheet`).toBeLessThanOrEqual(0);
      expect(r.doc, `${k}: the window`).toBeLessThanOrEqual(0);
    }
  });
}
