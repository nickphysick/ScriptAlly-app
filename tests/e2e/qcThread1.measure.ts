/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card thread v1.1 (design-refs/query-card-thread-v1-1, over v1) — the checks, on the rendered page, over
 * seedQc169, at 1288 and 1680 wide:
 *   a  in every thread bubble the glyph (18px, no disc) sits above the date, one column at the bubble's right, 8px clear
 *      of the content, the column's centre within 2px of the bubble's (C1)
 *   b  on a seeded same-day pair (proved first) "Same day" is visible between them and the bubbles are at least 38px
 *      apart; every two dated steps have their 38px row with words (C2)
 *   c  the rotated bubble's box intersects no other bubble's (C3)
 *   d  your newest bubble's fill is its status's soft band (lib/stageColours `lightBand`, the card's `softBand`); your
 *      earlier bubbles are white (C4)
 *   e  hovering each bubble leaves every bubble's box unchanged
 * v1's own facts still stand (C5) and are read too: no airmail, no postmark, one step tilted 1.2deg, the newest; the
 * match pill only where a send matches (psent/fsent match, pdiff/fdiff differ, seeds proved first).
 * a–e on the Query Centre's card and the To-do desk's card; a and c on the card opened from Responses and on the landing
 * card. QCT1_MUTATE=<a|b|c|d|e|ALL> applies that check's own break, which must turn it red.
 *
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/qcThread1.measure.ts --project=measure --workers=1
 *
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES, for anything inside a tilted bubble or the leaning panel — except c, which is
 * about the tilted box itself. ⚠️ Emulator only; the fixture is removed afterwards.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { lightBand } from "../../src/lib/stageColours";
import { QueryStatus } from "../../src/types";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { openRoute } from "./measure";

const DIR = "reports/query-card-thread-v1-1";
const M = (process.env.QCT1_MUTATE ?? "").split(",").filter(Boolean);
const mut = (l: string) => M.includes(l) || M.includes("ALL");
const VPS = [{ width: 1288, height: 900 }, { width: 1680, height: 1000 }];
test.setTimeout(1_200_000);
test.beforeAll(() => { mkdirSync(`${DIR}/ledger`, { recursive: true }); mkdirSync(`${DIR}/captures`, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });

class Ledger {
  rows: { name: string; ok: boolean; got: string }[] = [];
  constructor(public id: string) {}
  check(name: string, ok: unknown, got: unknown) { const g = typeof got === "string" ? got : JSON.stringify(got); this.rows.push({ name, ok: !!ok, got: g }); console.log(`${this.id} ${ok ? "ok " : "RED"} ${name} — ${g.slice(0, 400)}`); }
  done(min: number) {
    writeFileSync(`${DIR}/ledger/${M.length ? "mutant-" : ""}${this.id}.json`, JSON.stringify(this.rows, null, 1));
    expect(this.rows.length, `${this.id}: readings`).toBeGreaterThanOrEqual(min);
    const bad = this.rows.filter((r) => !r.ok).map((r) => `${r.name} — ${r.got}`);
    if (M.length) expect(bad.length, `${this.id}: the break must turn it red`).toBeGreaterThan(0);
    else expect(bad).toEqual([]);
  }
}
/** each check's own break, applied to the page before it is read */
async function breakFor(page: Page) {
  const css: string[] = [];
  if (mut("a")) css.push(".k169 .qc152-m.k169-t > .qc152-bx > .k169-meta { flex-direction: column-reverse !important; } .mk-qc-pile--desk .mk-qc-meta { flex-direction: column-reverse !important; }");
  if (mut("b")) css.push(".k169 .qc152-th > .qc1522-lt { height: 6px !important; min-height: 0 !important; }");
  if (mut("c")) css.push(".k169 .qc152-m.k169-t.k169-now { margin: -40px 0 0 !important; } .mk-qc-pile--desk .mk-qc-m.mk-now { margin: -40px 0 0 !important; }");
  if (mut("d")) css.push(".k169 .qc152-m.k169-t.k169-now.me .qc152-bx { background: #fff !important; }");
  if (mut("e")) css.push(".k169 .qc152-m.k169-t:hover .qc152-bx { padding-bottom: 14px !important; }");
  if (css.length) await page.addStyleTag({ content: css.join("\n") });
}

type Box = { l: number; t: number; r: number; b: number };
type WaitI = { t: "wait"; label: string; h: number; shown: boolean };
type MetaI = { above: boolean; column: number; right: number; centre: number; clear: number | null; gw: number; disc: boolean };
type MsgI = { t: "msg"; side?: string; status: string | null; kind: string | null; role: string | null; note: boolean; t1: boolean; rot: string; fill: string; top: number; bottom: number; box: Box; stamp: string; meta: MetaI | null; chips: number; pill: boolean };
type Item = WaitI | MsgI;
/** a card's thread, read in layout sizes (c's boxes excepted) */
const readThread = (page: Page, root: string) => page.evaluate((root) => {
  const card = document.querySelector<HTMLElement>(root);
  if (!card) return null;
  const th = card.querySelector<HTMLElement>("[data-qc152='thread']");
  const kids = th ? [...th.children].filter((e): e is HTMLElement => e instanceof HTMLElement && e.dataset.leaving === undefined) : [];
  const transparent = (c: string) => c === "rgba(0, 0, 0, 0)" || c === "transparent";
  const R = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const items = kids.flatMap((e): Item[] => {
    if (e.dataset.qc152 === "wait") { const w = e.querySelector<HTMLElement>(".k169-gl"); return [{ t: "wait" as const, label: (w?.textContent ?? e.textContent ?? "").trim(), h: e.offsetHeight, shown: !!w && w.offsetWidth > 0 && getComputedStyle(w).visibility !== "hidden" }]; }
    if (e.dataset.qc152 !== "msg") return [];
    const bx = e.querySelector<HTMLElement>(":scope > .qc152-bx")!, s = getComputedStyle(bx);
    const ts = bx.querySelector<HTMLElement>(":scope > [data-qc152='msg-date']"), g = ts?.querySelector<HTMLElement>("[data-qc152='glyph']") ?? null, md = ts?.querySelector<HTMLElement>(".k169-md") ?? null;
    const body = bx.querySelector<HTMLElement>(":scope > .qc152-bw");
    return [{
      t: "msg" as const, side: e.dataset.side, status: e.dataset.status ?? e.dataset.kind ?? null, kind: e.dataset.kind ?? null, role: e.dataset.k169Role ?? null, note: e.classList.contains("oc-note"), t1: e.classList.contains("k169-t"),
      rot: s.rotate, fill: s.backgroundColor, top: e.offsetTop, bottom: e.offsetTop + e.offsetHeight, box: R(bx),
      stamp: (ts?.querySelector(".k169-dt")?.textContent ?? "").trim(),
      meta: ts && g && md ? {
        above: g.offsetTop + g.offsetHeight <= md.offsetTop + 0.5,
        column: Math.abs((g.offsetLeft + g.offsetWidth / 2) - (md.offsetLeft + md.offsetWidth / 2)),
        right: bx.clientWidth - (ts.offsetLeft + ts.offsetWidth),
        centre: Math.abs((ts.offsetTop + ts.offsetHeight / 2) - bx.clientHeight / 2),
        clear: body ? ts.offsetLeft - (body.offsetLeft + body.offsetWidth) : null,
        gw: g.offsetWidth, disc: !transparent(getComputedStyle(g).backgroundColor) || !transparent(getComputedStyle(ts).backgroundColor),
      } : null,
      chips: e.querySelectorAll("[data-qc152='chip']").length,
      pill: !!e.querySelector("[data-k169='matches']"),
    }];
  });
  return {
    id: card.dataset.id ?? null,
    airmail: [...card.querySelectorAll<HTMLElement>(".qc152-bx")].filter((b) => { const s = getComputedStyle(b); return /repeating-linear-gradient/.test(s.backgroundImage) || parseFloat(s.borderTopWidth) >= 4; }).length,
    postmarks: card.querySelectorAll("[data-k169='postmark'], .k169-pm").length,
    items,
  };
}, root);
/** every bubble's box, for the hover check */
const boxes = (page: Page, root: string) => page.evaluate((root) => [...document.querySelectorAll<HTMLElement>(`${root} [data-qc152='thread'] > [data-qc152='msg']`)].map((m) => {
  const bx = m.querySelector<HTMLElement>(":scope > .qc152-bx")!;
  return [m.offsetLeft, m.offsetTop, m.offsetWidth, m.offsetHeight, bx.offsetLeft, bx.offsetTop, bx.offsetWidth, bx.offsetHeight, getComputedStyle(bx).rotate].join(",");
}), root);

type Read = NonNullable<Awaited<ReturnType<typeof readThread>>>;
type Msg = MsgI;
const msgs = (r: Read | null): Msg[] => (r?.items ?? []).filter((x): x is Msg => x.t === "msg");
/** C5: v1's facts stand — no airmail, no postmark; one step tilted, the newest full step, 1.2deg its way */
function checkV1(L: Ledger, name: string, r: Read | null, newest: "them" | "me" | null) {
  if (!r) { L.check(`${name}: the card`, false, "no card"); return; }
  L.check(`${name}: v1 · no airmail, no postmark`, r.airmail === 0 && r.postmarks === 0, { airmail: r.airmail, postmarks: r.postmarks });
  const ms = msgs(r), full = ms.filter((s) => !s.note), last = full[full.length - 1];
  const tilted = ms.filter((s) => s.rot !== "none" && s.role !== "offer");
  L.check(`${name}: v1 · exactly one tilted, the newest full step${newest ? ` (${newest === "them" ? "the agent's" : "yours"})` : ""}`,
    tilted.length === 1 && tilted[0] === last && last.rot === (last.side === "me" ? "1.2deg" : "-1.2deg") && (!newest || last.side === newest),
    ms.map((s) => [s.side, s.status, s.role, s.rot]));
}
/** a: the glyph over the date, one column at the right, centred on the bubble */
function checkA(L: Ledger, name: string, r: Read | null) {
  const t1 = msgs(r).filter((s) => s.t1);
  L.check(`${name}: a · glyph above date, one column at the right, centred (${t1.length} bubbles)`,
    t1.length > 0 && t1.every((s) => s.meta && s.meta.above && s.meta.column <= 2 && s.meta.right <= 18 && s.meta.centre <= 2 && (s.meta.clear == null || s.meta.clear >= 7.5) && s.meta.gw === 18 && !s.meta.disc),
    t1.map((s) => [s.status, s.meta]));
}
/** b (every card): between every two dated steps, the 38px row with its words; a same-day pair reads "Same day" */
function checkRows(L: Ledger, name: string, r: Read | null) {
  const it = r?.items ?? [], bad: unknown[] = [];
  let pairs = 0, same = 0;
  for (let i = 0; i < it.length; i++) {
    const a = it[i];
    if (a.t !== "msg") continue;
    let j = i + 1; const w = it[j]?.t === "wait" ? it[j] : null; if (w) j++;
    const b = it[j];
    if (!b || b.t !== "msg" || !a.stamp || !b.stamp) continue;
    pairs++;
    const sameDay = a.stamp === b.stamp; if (sameDay) same++;
    if (!w || w.t !== "wait" || w.h < 37.5 || !w.label || !w.shown || (sameDay && w.label !== "Same day") || b.top - a.bottom < 37.5) bad.push({ a: a.status, b: b.status, w, gap: b.top - a.bottom });
  }
  L.check(`${name}: b · every pair of dated steps has its 38px row with words (${pairs} pairs, ${same} same-day)`, pairs > 0 && bad.length === 0, bad.length ? bad : { pairs, same });
  return same;
}
/** b on a seeded same-day pair: prove the seed, then the row and the gap */
function checkSameDay(L: Ledger, name: string, r: Read | null, k: string) {
  const it = r?.items ?? [], ms = msgs(r);
  const i = it.findIndex((x, n) => x.t === "msg" && it[n + 1]?.t === "wait" && it[n + 2]?.t === "msg" && x.stamp && x.stamp === (it[n + 2] as Msg).stamp);
  const seeded = r?.id === `q169-${k}` && ms.length >= 2 && ms[0].stamp !== "" && ms[0].stamp === ms[1].stamp;
  L.check(`${name}: b · the seed is there (two steps on one day, first in the thread)`, seeded, ms.map((s) => [s.status, s.stamp]));
  const a = it[i] as Msg | undefined, w = it[i + 1], b = it[i + 2] as Msg | undefined;
  L.check(`${name}: b · "Same day" between them, the bubbles at least 38px apart`, seeded && i === 0 && !!w && w.t === "wait" && w.label === "Same day" && w.shown && !!a && !!b && b.top - a.bottom >= 37.5,
    { w, gap: a && b ? b.top - a.bottom : null });
}
/** c: the rotated bubble touches no other bubble */
function checkC(L: Ledger, name: string, r: Read | null) {
  const ms = msgs(r), rot = ms.find((s) => s.rot !== "none" && s.role !== "offer");
  const hit = (a: Msg["box"], b: Msg["box"]) => a.l <= b.r && b.l <= a.r && a.t <= b.b && b.t <= a.b;
  const touching = rot ? ms.filter((s) => s !== rot && hit(rot.box, s.box)).map((s) => s.status) : ["no rotated bubble"];
  L.check(`${name}: c · the rotated bubble's box touches no other bubble's`, !!rot && touching.length === 0, { rot: rot?.status, touching, boxes: ms.map((s) => [s.status, s.box]) });
}
const rgb = (hex: string) => { const n = parseInt(hex.replace("#", ""), 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`; };
/** d: your newest bubble in its status's soft band; your earlier ones white */
function checkD(L: Ledger, name: string, r: Read | null) {
  const ms = msgs(r).filter((s) => s.t1), mine = ms.filter((s) => s.side === "me"), now = ms.find((s) => s.role === "now" || s.role === "nudge");
  const earlier = mine.filter((s) => s !== now);
  if (now?.side === "me") {
    /* a nudge reads as Queried, as the card passes it */
    const st = now.kind === "nudge" || !now.status ? QueryStatus.QUERIED : now.status;
    L.check(`${name}: d · your newest bubble is its status's soft band`, now.fill === rgb(lightBand(st)), { status: st, fill: now.fill, want: rgb(lightBand(st)) });
  }
  L.check(`${name}: d · your earlier bubbles are white (${earlier.length})`, earlier.every((s) => s.fill === "rgb(255, 255, 255)"), earlier.map((s) => [s.status, s.fill]));
}
/** e: hover each bubble; nothing's box changes */
async function checkE(L: Ledger, page: Page, name: string, root: string) {
  const before = await boxes(page, root);
  const n = before.length, moved: string[] = [];
  for (let i = 0; i < n; i++) {
    const bx = page.locator(`${root} [data-qc152='thread'] > [data-qc152='msg'] > .qc152-bx`).nth(i);
    if (!(await bx.isVisible())) continue;
    await bx.hover({ force: true });
    await page.waitForTimeout(250);
    const now = await boxes(page, root);
    if (JSON.stringify(now) !== JSON.stringify(before)) moved.push(`hover ${i}: ${now.filter((x, j) => x !== before[j]).join(" | ")}`);
  }
  await page.mouse.move(2, 2);
  L.check(`${name}: e · hovering each of ${n} bubbles moves and resizes nothing`, n > 0 && moved.length === 0, moved.length ? moved : before.length);
}
const shot = async (page: Page, name: string) => { if (M.length) return; const b = await page.locator("[data-qp='panel'], [data-k169-desk]").first().boundingBox(); if (b) await page.screenshot({ path: `${DIR}/captures/${name}.png`, clip: b }); };

/* ── the Query Centre's card ── */
const QC_CASES: { k: string; newest: "them" | "me" }[] = [
  { k: "queried", newest: "me" }, { k: "partial", newest: "them" }, { k: "psent", newest: "me" }, { k: "pdiff", newest: "me" },
  { k: "full", newest: "them" }, { k: "fsent", newest: "me" }, { k: "fdiff", newest: "me" }, { k: "nudges", newest: "me" }, { k: "rr", newest: "them" },
  { k: "same", newest: "me" }, { k: "sameask", newest: "them" },
];
test("QC · the Query Centre's card: a to e", async ({ page }) => {
  const L = new Ledger("QC");
  for (const vp of VPS) {
    await openQc169(page, vp);
    await breakFor(page);
    for (const { k, newest } of QC_CASES) {
      expect(await openCard169(page, `q169-${k}`), k).toBe(true);
      await page.waitForTimeout(2800);
      const name = `${vp.width} ${k}`, r = await readThread(page, CARD);
      checkV1(L, name, r, newest);
      checkA(L, name, r);
      if (k !== "queried") checkRows(L, name, r);
      if (k === "same" || k === "sameask") checkSameDay(L, name, r, k);
      checkC(L, name, r);
      checkD(L, name, r);
      if (k === "psent" || k === "pdiff" || k === "fsent" || k === "fdiff") {
        /* v1's match rule, seeds proved first */
        const ms = msgs(r), send = ms[ms.length - 1], ask = [...ms].reverse().find((s) => s.side === "them" && /Requested/.test(s.status ?? ""));
        const seeded = r?.id === `q169-${k}` && send?.side === "me" && /Sent/.test(send.status ?? "") && send.chips > 0 && !!ask && ask.chips > 0;
        const matches = k === "psent" || k === "fsent";
        L.check(`${name}: v1 · ${matches ? "matches: the pill" : "differs: chips and no pill"}`, seeded && (matches ? send.pill : !send.pill && send.chips > 0) && ms.every((s) => !s.pill || s.side === "me"), ms.map((s) => [s.status, s.chips, s.pill]));
      }
      if (k === "psent" || k === "partial" || k === "nudges" || k === "same") await checkE(L, page, name, CARD);
      if (vp.width === 1680) await shot(page, `qc-${k}-${vp.width}`);
    }
  }
  L.done(100);
});

/* ── the To-do desk's card ── */
test("DESK · the To-do desk's card: a to e", async ({ page }) => {
  const L = new Ledger("DESK");
  const ROOT = "[data-k169-desk]";
  for (const vp of VPS) {
    await openRoute(page, "/todo", vp);
    await breakFor(page);
    /* the desk opens a query's card for its task; the fixture's partial-requested and full-requested queries each give one */
    const opened = await openDeskCard(page);
    L.check(`${vp.width}: a desk card is open`, opened, opened);
    if (!opened) continue;
    await page.waitForTimeout(2800);
    const r = await readThread(page, ROOT);
    const name = `${vp.width} desk`;
    checkV1(L, name, r, null);
    checkA(L, name, r);
    /* b on the desk: its card is the harness's own query, not a seed, so it shows whatever pairs that query has; every
       one is held to C2, and how many fall on one day is recorded */
    const same = checkRows(L, name, r);
    L.check(`${name}: b · same-day pairs on this card (recorded, not seeded)`, true, same);
    checkC(L, name, r);
    checkD(L, name, r);
    await checkE(L, page, name, ROOT);
    await shot(page, `desk-${vp.width}`);
  }
  L.done(16);
});
async function openDeskCard(page: Page): Promise<boolean> {
  const desk = page.locator("[data-k169-desk]:visible");
  if (await desk.count()) return true;
  /* a task about a query: the rail's groups (WsRail `data-twr-group`), nudges first — a nudge's desk always shows its query's card */
  const PGV = "[data-tws='page']:visible";
  await page.locator(`${PGV} [data-twr-group]`).first().waitFor({ timeout: 60_000 }).catch(() => {});
  const ids = await page.locator(`${PGV} [data-twr-group]`).evaluateAll((es) => es.map((e) => e.getAttribute("data-twr-group") ?? ""));
  const order = [...ids.filter((x) => x === "nudge"), ...ids.filter((x) => x !== "nudge" && x !== "house")];
  for (const id of order) {
    await page.locator(`${PGV} [data-twr-group="${id}"]`).first().click({ timeout: 5000 }).catch(() => {});
    if (await desk.first().waitFor({ timeout: 6000 }).then(() => true, () => false)) return true;
  }
  return false;
}

/* ── the card from Responses ── */
test("RSP · the card opened from Responses: a and c", async ({ page }) => {
  const L = new Ledger("RSP");
  for (const vp of VPS) {
    await openRoute(page, "/queries/responses", vp);
    await breakFor(page);
    await page.locator("[data-qc173='card']:not([data-preview])").first().click({ timeout: 10_000 });
    const ok = await page.locator(CARD).first().waitFor({ timeout: 9000 }).then(() => true, () => false);
    await page.waitForTimeout(2800); await page.mouse.move(2, 2);
    const r = ok ? await readThread(page, CARD) : null;
    checkV1(L, `${vp.width} responses`, r, null);
    checkA(L, `${vp.width} responses`, r);
    checkC(L, `${vp.width} responses`, r);
    await shot(page, `responses-${vp.width}`);
  }
  L.done(8);
});

/* ── the landing card ── */
test("LAND · the landing card: a and c", async ({ page }) => {
  const L = new Ledger("LAND");
  for (const vp of VPS) {
    await page.emulateMedia({ reducedMotion: "reduce" }); // the markup is the story's end with no script
    await page.setViewportSize(vp);
    await page.goto("/");
    const pile = page.locator(".mk-qc-pile--desk [data-hc='front']").first();
    const ok = await pile.waitFor({ timeout: 20_000 }).then(() => true, () => false);
    await breakFor(page);
    const r = ok ? await page.evaluate(() => {
      const f = document.querySelector<HTMLElement>(".mk-qc-pile--desk [data-hc='front']")!;
      const ms = [...f.querySelectorAll<HTMLElement>("[data-hc='msg']")];
      const R = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      return {
        airmail: [...f.querySelectorAll<HTMLElement>(".mk-qc-bx")].filter((b) => { const s = getComputedStyle(b); return /repeating-linear-gradient/.test(s.backgroundImage) || parseFloat(s.borderTopWidth) >= 4; }).length,
        postmarks: [...f.querySelectorAll<HTMLElement>(".mk-qc-pm")].filter((p) => p.offsetWidth > 0).length,
        steps: ms.map((m) => {
          const bx = m.querySelector<HTMLElement>(".mk-qc-bx")!, ts = bx.querySelector<HTMLElement>(":scope > [data-hc='meta']"), g = ts?.querySelector<HTMLElement>("[data-hc='glyph']"), d = ts?.querySelector<HTMLElement>("[data-hc='date']"), body = bx.querySelector<HTMLElement>(":scope > .mk-qc-bw");
          return { side: m.classList.contains("mk-me") ? "me" : "them", rot: getComputedStyle(bx).rotate, box: R(bx),
            meta: ts && g && d ? { above: g.offsetTop + g.offsetHeight <= d.offsetTop + 0.5, column: Math.abs((g.offsetLeft + g.offsetWidth / 2) - (d.offsetLeft + d.offsetWidth / 2)), right: bx.clientWidth - (ts.offsetLeft + ts.offsetWidth), centre: Math.abs((ts.offsetTop + ts.offsetHeight / 2) - bx.clientHeight / 2), clear: body ? ts.offsetLeft - (body.offsetLeft + body.offsetWidth) : null, gw: g.offsetWidth } : null };
        }),
      };
    }) : null;
    if (!r) { L.check(`${vp.width} landing: the card`, false, "no card"); continue; }
    L.check(`${vp.width} landing: v1 · no airmail, no postmark`, r.airmail === 0 && r.postmarks === 0, { airmail: r.airmail, postmarks: r.postmarks });
    L.check(`${vp.width} landing: a · glyph above date, one column at the right, centred (${r.steps.length})`,
      r.steps.length > 0 && r.steps.every((s) => s.meta && s.meta.above && s.meta.column <= 2 && s.meta.right <= 18 && s.meta.centre <= 2 && (s.meta.clear == null || s.meta.clear >= 7.5) && s.meta.gw === 18), r.steps.map((s) => s.meta));
    const tilted = r.steps.filter((s) => s.rot !== "none"), rot = tilted[0];
    const hit = (a: typeof rot.box, b: typeof rot.box) => a.l <= b.r && b.l <= a.r && a.t <= b.b && b.t <= a.b;
    L.check(`${vp.width} landing: c · one tilted, the newest, touching no other bubble`, tilted.length === 1 && rot === r.steps[r.steps.length - 1] && r.steps.every((s) => s === rot || !hit(rot.box, s.box)), r.steps.map((s) => [s.side, s.rot, s.box]));
    if (!M.length) await pile.screenshot({ path: `${DIR}/captures/landing-${vp.width}.png` });
  }
  L.done(6);
});
