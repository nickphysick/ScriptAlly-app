/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Thread lifecycle v2 (design-refs/thread-lifecycle-v2, over Query card thread v1 and v1.1) — the checks, on the rendered
 * page, over seedQc169, at 1288 and 1680 wide:
 *   a  exactly one bubble has the ink line, the offset block and a tile, and it is the step in focus (the live one); no
 *      bubble has a blurred shadow in a stage colour
 *   b  the tile's fill is the L3 token for its status and the block is that colour at 75% with white: Partial sent, Full
 *      sent, Partial requested, Full requested, Queried and Offer, each on a seeded card proved first
 *   c  the tile's right edge is outside the bubble's, and the whole tile is visible (no ancestor clips it)
 *   d  an earlier agent request's background is its stage's bandRequested mixed 50% with white; your settled bubbles are
 *      white with no tile
 *   e  a live pass has no ink line, block, tile or rotation; a live offer is rotated 1.2deg
 *   f  a settled matching send shows "As asked" and no pill; the live one shows the pill
 *   g  a just-queried waiting card: no countdown in the thread; the footer says "Reply expected by" once, with one wait
 *      bar, and its icon is not the progress ring
 *   h  recording a new step on an open card (Mark partial sent, over the card): afterwards the previous step has no
 *      rotation, block or tile, no other bubble's size changed, and the change eased; the journey's Undo restores it
 * a to h on the Query Centre's card; a, c, e and g on the To-do desk's card, the card opened from Responses and the landing
 * card. v1 facts that still stand are read too (no airmail, no postmark). Thread edit v1 (BAKED 4) superseded v1.1's 38px
 * rows, "Same day" and L3's dotted path: a row is now a 30px stamp of 14 days or more, and there is no path.
 *
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/qcThread1.measure.ts --project=measure --workers=1
 *
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES, for sizes inside a tilted bubble or the leaning panel; c's clip test alone reads
 * bounding boxes, because clipping is about where things are drawn. ⚠️ Emulator only; the fixture is removed afterwards.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { STAGE_COLOURS, lifeColours, statusBand } from "../../src/lib/stageColours";
import { QueryStatus } from "../../src/types";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { openRoute } from "./measure";

const DIR = "reports/thread-lifecycle-v2";
const VPS = [{ width: 1288, height: 900 }, { width: 1680, height: 1000 }];
test.setTimeout(1_500_000);
test.beforeAll(() => { mkdirSync(`${DIR}/ledger`, { recursive: true }); mkdirSync(`${DIR}/captures`, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });

class Ledger {
  rows: { name: string; ok: boolean; got: string }[] = [];
  constructor(public id: string) {}
  check(name: string, ok: unknown, got: unknown) { const g = typeof got === "string" ? got : JSON.stringify(got); this.rows.push({ name, ok: !!ok, got: g }); console.log(`${this.id} ${ok ? "ok " : "RED"} ${name} — ${g.slice(0, 420)}`); }
  done(min: number) {
    writeFileSync(`${DIR}/ledger/${this.id}.json`, JSON.stringify(this.rows, null, 1));
    expect(this.rows.length, `${this.id}: readings`).toBeGreaterThanOrEqual(min);
    expect(this.rows.filter((r) => !r.ok).map((r) => `${r.name} — ${r.got}`)).toEqual([]);
  }
}

/* ── colours: hex and mixes to [r, g, b], and computed values (rgb() or color(srgb …)) parsed ── */
type RGB = [number, number, number];
const hex = (h: string): RGB => { const x = h.replace("#", ""), n = parseInt(x.length === 3 ? [...x].map((c) => c + c).join("") : x, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixW = (h: string, p: number): RGB => hex(h).map((c) => c * p + 255 * (1 - p)) as RGB;
const near = (a: RGB | null, b: RGB, tol = 1.5) => !!a && a.every((c, i) => Math.abs(c - b[i]) <= tol);
const show = (c: RGB) => `rgb(${c.map((x) => Math.round(x)).join(", ")})`;

/** one surface's thread, as both the app's card and the landing card draw it */
type Step = {
  side: string; status: string | null; kind: string | null; role: string | null; live: boolean; look: string | null;
  rot: string; fill: RGB | null; bw: number; bcol: RGB | null; shadows: { col: RGB | null; x: number; y: number; blur: number }[];
  tile: { fill: RGB | null; ring: boolean; outside: number; clipped: string[]; pill: { bg: RGB | null; fg: RGB | null; mono: boolean; size: string } | null } | null;
  w: number; h: number; pill: boolean; asAsked: boolean; title: string;
};
type Read = { id: string | null; airmail: number; postmarks: number; steps: Step[]; waits: { label: string; h: number; hot: boolean }[]; hotPath: string | null };
const READ = ([root, landing]: [string, boolean]) => {
  const P = (v: string): [number, number, number] | null => {
    const m = v.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (m) return m[4] !== undefined && +m[4] === 0 ? null : [+m[1], +m[2], +m[3]];
    const c = v.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
    return c ? [+c[1] * 255, +c[2] * 255, +c[3] * 255] : null;
  };
  /* "color(srgb …) 5px 6px 0px 0px, rgba(…) 0px 1px 2px 0px" → each shadow's colour, offsets and blur */
  const SH = (v: string) => v === "none" ? [] : v.split(/,(?![^(]*\))/).map((s) => { const col = s.match(/(rgba?\([^)]*\)|color\([^)]*\))/)?.[1] ?? ""; const n = s.replace(col, "").trim().split(/\s+/).map(parseFloat); return { col: P(col), x: n[0] ?? 0, y: n[1] ?? 0, blur: n[2] ?? 0 }; });
  const card = document.querySelector<HTMLElement>(root);
  if (!card) return null;
  const sel = landing ? { th: "[data-hc='thread']", msg: "[data-hc='msg']", bx: ".mk-qc-bx", meta: "[data-hc='meta']", md: "[data-hc='date']", pill: "[data-hc='matches']", as: "[data-hc='as-asked']", title: "[data-hc='title']", wait: "[data-hc='later']" }
    : { th: "[data-qc152='thread']", msg: "[data-qc152='msg']", bx: ".qc152-bx", meta: "[data-qc152='msg-date']", md: ".k169-md", pill: "[data-k169='matches']", as: "[data-k169='as-asked']", title: "[data-qc152='msg-title']", wait: "[data-qc152='wait']" };
  const th = card.querySelector<HTMLElement>(sel.th);
  const vis = (e: Element | null) => !!e && (e as HTMLElement).offsetWidth > 0 && getComputedStyle(e).display !== "none";
  const steps = [...(th?.querySelectorAll<HTMLElement>(`:scope > ${sel.msg}`) ?? [])].filter((m) => m.dataset.leaving === undefined && !m.classList.contains("oc-note")).map((m) => {
    const bx = m.querySelector<HTMLElement>(`:scope > ${sel.bx}`)!, s = getComputedStyle(bx);
    const live = landing ? m.classList.contains("mk-now") : m.classList.contains("k169-live");
    const meta = bx.querySelector<HTMLElement>(`:scope > ${sel.meta}`);
    const ms = meta ? getComputedStyle(meta) : null, tileOn = !!meta && !!P(ms!.backgroundColor);
    let tile: Step["tile"] = null;
    if (meta && tileOn) {
      const md = meta.querySelector<HTMLElement>(sel.md), mds = md ? getComputedStyle(md) : null;
      /* clipped: any ancestor that clips (overflow other than visible) whose drawn box does not hold the tile's */
      const r = meta.getBoundingClientRect(), clipped: string[] = [];
      for (let a = meta.parentElement; a && a !== document.body; a = a.parentElement) {
        const as = getComputedStyle(a);
        if (as.overflowX === "visible" && as.overflowY === "visible" && as.clipPath === "none") continue;
        const q = a.getBoundingClientRect();
        if (r.left < q.left - 0.5 || r.right > q.right + 0.5 || r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5) clipped.push(`${a.className.toString().slice(0, 40)} [${Math.round(q.left)},${Math.round(q.right)}] vs [${Math.round(r.left)},${Math.round(r.right)}]`);
      }
      if (r.right > innerWidth || r.bottom > innerHeight || r.left < 0 || r.top < 0) clipped.push("viewport");
      tile = { fill: P(ms!.backgroundColor), ring: /4\.2px/.test(ms!.boxShadow), outside: meta.offsetLeft + meta.offsetWidth - bx.clientWidth - bx.clientLeft, clipped,
        pill: mds ? { bg: P(mds.backgroundColor), fg: P(mds.color), mono: /JetBrains Mono/.test(mds.fontFamily), size: mds.fontSize } : null };
    }
    return {
      side: landing ? (m.classList.contains("mk-me") ? "me" : "them") : m.dataset.side ?? "", status: m.dataset.status ?? null, kind: m.dataset.kind ?? null, role: m.dataset.k169Role ?? null, live,
      look: landing ? null : ([...m.classList].find((c) => c.startsWith("k169-lk-"))?.slice(8) ?? null),
      rot: s.rotate, fill: P(s.backgroundColor), bw: parseFloat(s.borderTopWidth), bcol: P(s.borderTopColor), shadows: SH(s.boxShadow), tile,
      w: bx.offsetWidth, h: bx.offsetHeight, pill: vis(m.querySelector(sel.pill)), asAsked: vis(m.querySelector(sel.as)), title: (m.querySelector(sel.title)?.textContent ?? "").trim(),
    };
  });
  const waits = [...(th?.querySelectorAll<HTMLElement>(`:scope > ${sel.wait}`) ?? [])].map((w) => ({ label: (w.textContent ?? "").trim(), h: w.offsetHeight, hot: landing ? getComputedStyle(w).color === "rgb(28, 19, 15)" : w.dataset.k169Hot !== undefined }));
  const hp = th?.querySelector<SVGPathElement>("[data-k169='path-hot']");
  return {
    id: card.dataset.id ?? card.closest<HTMLElement>("[data-qp-id]")?.dataset.qpId ?? null,
    airmail: [...card.querySelectorAll<HTMLElement>(sel.bx)].filter((b) => { const s = getComputedStyle(b); return /repeating-linear-gradient/.test(s.backgroundImage) || parseFloat(s.borderTopWidth) >= 4; }).length,
    postmarks: card.querySelectorAll("[data-k169='postmark'], .k169-pm, .mk-qc-pm:not([hidden])").length,
    steps, waits, hotPath: hp ? `${getComputedStyle(hp).stroke} ${getComputedStyle(hp).strokeWidth}` : null,
  };
};
const readThread = (page: Page, root: string, landing = false): Promise<Read | null> => page.evaluate(READ, [root, landing] as [string, boolean]);

const INK: RGB = [28, 19, 15];
/** the landing's ink (--mk-ink, its near-black) */
const LANDING_INK: RGB = hex("#1c130f");
const NEUTRAL = (c: RGB | null) => !c || (Math.abs(c[0] - 28) <= 1 && Math.abs(c[1] - 19) <= 1 && Math.abs(c[2] - 15) <= 1);
const block = (s: Step) => s.shadows.find((x) => x.x === 5 && x.y === 6 && x.blur === 0) ?? null;
/* the ink line is declared 1.5px; Chrome draws a border in whole device pixels, so at device scale 1 it computes to 1px
   (1.5px on a 2x screen), and the To-do desk's card is zoomed (every border there computes to ~1.6px). The reading is
   the line's ink colour; a settled bubble's border is never ink. */
const inked = (s: Step, landing = false) => s.bw >= 1 && near(s.bcol, landing ? LANDING_INK : INK, 2);

/** a: one bubble lined, blocked and tiled, the live one; no blurred stage-colour shadow anywhere */
function checkA(L: Ledger, name: string, r: Read | null, landing = false) {
  if (!r) { L.check(`${name}: the card`, false, "no card"); return; }
  L.check(`${name}: no airmail, no postmark (v1)`, r.airmail === 0 && r.postmarks === 0, { airmail: r.airmail, postmarks: r.postmarks });
  const full = r.steps, live = full.filter((s) => s.live), lifted = full.filter((s) => inked(s, landing) && !!block(s) && !!s.tile);
  const pass = live[0]?.look === "pass";
  L.check(`${name}: a · exactly one live step, the newest${pass ? " (a pass: never lifted)" : ", the only one with ink line, block and tile"}`,
    live.length === 1 && live[0] === full[full.length - 1] && (pass ? lifted.length === 0 : lifted.length === 1 && lifted[0] === live[0]),
    full.map((s) => [s.status ?? s.side, s.live, inked(s, landing), !!block(s), !!s.tile, s.bw]));
  const blurred = full.flatMap((s) => s.shadows.filter((x) => x.blur > 0 && !NEUTRAL(x.col)).map((x) => `${s.status}: ${x.col ? show(x.col) : "?"} blur ${x.blur}`));
  L.check(`${name}: a · no blurred shadow in a stage colour`, blurred.length === 0, blurred.length ? blurred : "none");
}
/** c: the tile reaches past the bubble's right edge and nothing clips it */
function checkC(L: Ledger, name: string, r: Read | null) {
  const live = r?.steps.find((s) => s.live);
  if (!live) { L.check(`${name}: c · a live step`, false, "none"); return; }
  if (live.look === "pass") { L.check(`${name}: c · a live pass has no tile (nothing to clip)`, !live.tile, live.tile ?? "no tile"); return; }
  /* the ref's rules (padding 15px, the tile's margin -30px) put its edge ~14px past the bubble's border */
  L.check(`${name}: c · the tile overlaps the bubble's right edge and is wholly visible`, !!live.tile && live.tile.outside > 0 && live.tile.clipped.length === 0 && live.tile.ring, live.tile ?? "no tile");
}
/** e: a live pass is never lifted; a live offer tilts 1.2deg */
function checkE(L: Ledger, name: string, r: Read | null, landing = false) {
  const live = r?.steps.find((s) => s.live);
  if (live?.look === "pass") L.check(`${name}: e · the live pass: no ink line, block, tile or rotation`, !inked(live, landing) && !block(live) && !live.tile && live.rot === "none", live);
  else if (live?.look === "offer") L.check(`${name}: e · the live offer is rotated 1.2deg`, Math.abs(Math.abs(parseFloat(live.rot)) - 1.2) < 0.001, live.rot);
  else L.check(`${name}: e · no live pass or offer on this card (recorded)`, !!live, live ? [live.status, live.look, live.rot] : "no live step");
}
/** g: the reply date once, in the footer */
async function checkG(L: Ledger, page: Page, name: string, root: string, want: boolean) {
  const g = await page.evaluate((root) => {
    const e = document.querySelector<HTMLElement>(root);
    if (!e) return null;
    const f = e.querySelector<HTMLElement>("[data-qc152='reply'], [data-hc='foot']"), th = e.querySelector<HTMLElement>("[data-qc152='thread'], [data-hc='thread']");
    return { cd: e.querySelectorAll("[data-k169='countdown'], .k169-cdn").length, inThread: ((th?.textContent ?? "").match(/Reply expected/g) ?? []).length,
      foot: ((f?.textContent ?? "").match(/Reply expected by/g) ?? []).length, bars: f?.querySelectorAll("[data-k169='wait']").length ?? 0, icon: f?.dataset.icon ?? null, ring: !!f?.querySelector(".qc152-fr") };
  }, root);
  if (!g) { L.check(`${name}: g · the card`, false, "no card"); return; }
  if (want) L.check(`${name}: g · no countdown; "Reply expected by" once in the footer, one wait bar, the status glyph not the ring`, g.cd === 0 && g.inThread === 0 && g.foot === 1 && g.bars === 1 && !g.ring && g.icon === "stage", g);
  else L.check(`${name}: g · no countdown in the thread; any wait bar has the status glyph, not the ring`, g.cd === 0 && g.inThread === 0 && g.foot <= 1 && (g.bars === 0 || !g.ring), g);
}
/** Thread edit v1 (BAKED 4, supersedes v1.1 C2): a row between steps is a 30px "{n} days later" stamp, 14 days or more */
function checkRows(L: Ledger, name: string, r: Read | null) {
  const bad = (r?.waits ?? []).filter((w) => Math.abs(w.h - 30) > 0.5 || !/^\d+ days later$/.test(w.label) || parseInt(w.label, 10) < 14);
  L.check(`${name}: thread edit v1 · every row between steps is a 30px stamp of 14 days or more (${r?.waits.length ?? 0})`, bad.length === 0, bad.length ? bad : "ok");
}
const shot = async (page: Page, name: string) => { const b = await page.locator("[data-qp='panel'], [data-k169-desk]").first().boundingBox(); if (b) await page.screenshot({ path: `${DIR}/captures/${name}.png`, clip: b }); };

/* ── b: the seeded cards and the colour the live step must take ── */
const S = STAGE_COLOURS;
const B_CASES: { k: string; status: string; side: "me" | "them"; tile: string; block: string }[] = [
  { k: "queried", status: QueryStatus.QUERIED, side: "me", tile: S.queried.edge, block: S.queried.edge },
  { k: "partial", status: QueryStatus.PARTIAL_REQUESTED, side: "them", tile: S.partial.edge, block: S.partial.edge },
  { k: "psent", status: QueryStatus.PARTIAL_SENT, side: "me", tile: statusBand(QueryStatus.PARTIAL_SENT), block: statusBand(QueryStatus.PARTIAL_SENT) },
  { k: "full", status: QueryStatus.FULL_REQUESTED, side: "them", tile: S.full.edge, block: S.full.edge },
  { k: "fsent", status: QueryStatus.FULL_SENT, side: "me", tile: statusBand(QueryStatus.FULL_SENT), block: statusBand(QueryStatus.FULL_SENT) },
  { k: "offer", status: QueryStatus.OFFER, side: "them", tile: S.offer.tint, block: S.offer.band },
];
/** the extra cases a, c, d, e, f and g read */
const MORE = ["nudges", "rr", "closed", "told", "signed", "same"];

/* ── the Query Centre's card: a to h ── */
test("QC · the Query Centre's card: a to h", async ({ page }) => {
  const L = new Ledger("QC");
  const table: Record<string, unknown>[] = [];
  for (const vp of VPS) {
    await openQc169(page, vp);
    for (const k of [...B_CASES.map((c) => c.k), ...MORE]) {
      expect(await openCard169(page, `q169-${k}`), k).toBe(true);
      await page.waitForTimeout(2800); await page.mouse.move(2, 2);
      const name = `${vp.width} ${k}`, r = await readThread(page, CARD);
      checkA(L, name, r);
      checkC(L, name, r);
      checkE(L, name, r);
      checkRows(L, name, r);
      await checkG(L, page, name, CARD, k === "queried");
      const live = r?.steps.find((s) => s.live) ?? null;
      /* b — prove the seed (its card, its live step's status and side), then the tile and the block */
      const bc = B_CASES.find((c) => c.k === k);
      if (bc) {
        const seeded = r?.id === `q169-${k}` && !!live && live.status === bc.status && live.side === bc.side;
        L.check(`${name}: b · the seed: the live step is ${bc.status}, ${bc.side === "me" ? "yours" : "the agent's"}`, seeded, live ? [r?.id, live.status, live.side] : r?.id);
        const blk = live ? block(live) : null, wantT = hex(bc.tile), wantB = mixW(bc.block, 0.75);
        L.check(`${name}: b · the tile is ${bc.tile}, the block ${bc.block} at 75%`, seeded && near(live!.tile?.fill ?? null, wantT) && near(blk?.col ?? null, wantB),
          { tile: live?.tile?.fill ? show(live.tile.fill) : null, want: show(wantT), block: blk?.col ? show(blk.col) : null, wantBlock: show(wantB) });
        /* inside the bubble: paper for yours, the stage tint for the agent's, white for the offer */
        const lc = lifeColours(bc.status, bc.side, null);
        const wantIn = hex(lc.inside === "var(--sp-cream)" ? "#f5f1eb" /* --sp-cream, primitives.css :root */ : lc.inside);
        L.check(`${name}: b · inside the bubble: ${lc.inside}`, seeded && near(live!.fill, wantIn), { fill: live?.fill ? show(live.fill) : null, want: show(wantIn) });
        if (vp.width === 1288) table.push({ status: bc.status, tileToken: bc.tile, tile: live?.tile?.fill ? show(live.tile.fill) : null, blockToken: `${bc.block} at 75%`, block: blk?.col ? show(blk.col) : null, inside: live?.fill ? show(live.fill) : null, insideToken: lc.inside, path: r?.hotPath });
        /* Thread edit v1 (BAKED 4) — no dotted path into it, or anywhere (supersedes L3's path) */
        L.check(`${name}: b · no dotted path (Thread edit v1)`, r?.hotPath === null, { path: r?.hotPath });
      }
      /* d — the agent's earlier requests: bandRequested at 50% with white; yours settled: white, no tile */
      const settled = r?.steps.filter((s) => !s.live) ?? [];
      const theirs = settled.filter((s) => s.side === "them" && /Requested|Revise/.test(s.status ?? ""));
      const want = (st: string) => mixW(S[st.startsWith("Partial") ? "partial" : "full"].bandRequested, 0.5);
      if (theirs.length) L.check(`${name}: d · the agent's earlier requests are bandRequested at 50% (${theirs.length})`, theirs.every((s) => near(s.fill, want(s.status!))), theirs.map((s) => [s.status, s.fill ? show(s.fill) : null, show(want(s.status!))]));
      const mine = settled.filter((s) => s.side === "me");
      if (mine.length) L.check(`${name}: d · your settled bubbles are white, no tile (${mine.length})`, mine.every((s) => near(s.fill, [255, 255, 255], 0.5) && !s.tile && !block(s)), mine.map((s) => [s.status ?? s.kind, s.fill ? show(s.fill) : null, !!s.tile]));
      /* f — the matching send: the pill while live, "As asked" once settled */
      if (k === "psent") L.check(`${name}: f · the live matching send shows the pill`, !!live && live.pill && !live.asAsked, live);
      if (k === "fsent") {
        const ps = settled.find((s) => s.status === QueryStatus.PARTIAL_SENT);
        L.check(`${name}: f · the settled matching send shows "As asked" and no pill; the live one the pill`, !!ps && ps.asAsked && !ps.pill && !!live && live.pill && !live.asAsked, { settled: ps && [ps.asAsked, ps.pill], live: live && [live.pill, live.asAsked] });
      }
      if (vp.width === 1680 || k === "offer" || k === "closed") await shot(page, `qc-${k}-${vp.width}`);
    }
  }
  writeFileSync(`${DIR}/ledger/colours.json`, JSON.stringify(table, null, 1));
  L.done(150);
});

/* ── h: a new step recorded on an open card (Mark partial sent opens over the card; the card stays open behind it) ── */
test("QC-H · recording a new step on an open card", async ({ page }) => {
  const L = new Ledger("QC-H");
  for (const vp of VPS) {
    await openQc169(page, vp);
    expect(await openCard169(page, "q169-partial"), "partial").toBe(true);
    await page.waitForTimeout(2800); await page.mouse.move(2, 2);
    const before = await readThread(page, CARD);
    const prev = before?.steps.find((s) => s.live);
    L.check(`${vp.width}: h · before: the Partial requested step is live`, prev?.status === QueryStatus.PARTIAL_REQUESTED && !!prev.tile, before?.steps.map((s) => [s.status, s.live]));
    const ease = await page.evaluate((c) => { const b = document.querySelector<HTMLElement>(`${c} .k169-live .qc152-bx`)!; const s = getComputedStyle(b); return [s.transitionProperty, s.transitionDuration, s.transitionTimingFunction]; }, CARD);
    L.check(`${vp.width}: h · the bubble eases its tilt, block, line and colours over half a second`, /rotate/.test(ease[0]) && /box-shadow/.test(ease[0]) && /background-color/.test(ease[0]) && /0\.5s/.test(ease[1]) && /cubic-bezier\(0\.2, 0\.7, 0\.2, 1\)/.test(ease[2]), ease);
    await page.locator(`${CARD} [data-qc1522="footer"] button`).filter({ hasText: /^Mark (partial )?sent/ }).first().click();
    await page.waitForTimeout(800);
    const J = (k: string) => `[data-cj="root"] [data-cj="${k}"]`;
    await page.locator(J("went-ask")).click(); await page.waitForTimeout(500);
    await page.locator(`${J("sent-at")}[data-k="today"]`).click(); await page.waitForTimeout(500);
    await page.locator(J("go")).click(); await page.waitForTimeout(900);
    await page.locator(J("save")).click();
    const done = await page.locator('[data-cj="root"][data-step="done"]').waitFor({ timeout: 45_000 }).then(() => true, () => false);
    L.check(`${vp.width}: h · the step was recorded`, done, done);
    /* sample the old step mid-change: it is still on its way (the change eases rather than jumps) */
    await page.waitForTimeout(1800);
    const after = await readThread(page, CARD);
    const was = after?.steps.find((s) => s.status === QueryStatus.PARTIAL_REQUESTED), now = after?.steps.find((s) => s.live);
    L.check(`${vp.width}: h · the new step is live (Partial sent, yours)`, now?.status === QueryStatus.PARTIAL_SENT && now.side === "me", now ? [now.status, now.side] : "none");
    L.check(`${vp.width}: h · the previous step has no rotation, block or tile`, !!was && !was.live && was.rot === "none" && !block(was) && !was.tile, was);
    /* every other bubble keeps its box (the query, which was settled before and after) */
    const others = (before?.steps ?? []).filter((s) => s !== prev).map((s) => `${s.status}:${s.w}x${s.h}`);
    const othersAfter = (after?.steps ?? []).filter((s) => s.status !== QueryStatus.PARTIAL_REQUESTED && s.status !== QueryStatus.PARTIAL_SENT).map((s) => `${s.status}:${s.w}x${s.h}`);
    L.check(`${vp.width}: h · no other bubble's size changed`, others.length > 0 && JSON.stringify(others) === JSON.stringify(othersAfter), { before: others, after: othersAfter });
    if (vp.width === 1288) await shot(page, "h-after-record-1288");
    /* restore: the journey's own Undo (nothing navigates between the save and the Undo) */
    await page.locator(J("undo")).click();
    const undone = await page.locator('[data-cj="root"][data-step="log"]').waitFor({ timeout: 45_000 }).then(() => true, () => false);
    await page.waitForTimeout(1500);
    const back = await readThread(page, CARD);
    L.check(`${vp.width}: h · Undo restores it (Partial requested live again)`, undone && back?.steps.find((s) => s.live)?.status === QueryStatus.PARTIAL_REQUESTED && !back.steps.some((s) => s.status === QueryStatus.PARTIAL_SENT), back?.steps.map((s) => [s.status, s.live]));
    await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  }
  /* under reduced motion nothing eases */
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openQc169(page, VPS[0]);
  expect(await openCard169(page, "q169-partial")).toBe(true);
  await page.waitForTimeout(1500);
  const rm = await page.evaluate((c) => getComputedStyle(document.querySelector<HTMLElement>(`${c} .k169-live .qc152-bx`)!).transitionDuration, CARD);
  L.check("reduced motion: no easing", /^0s(, 0s)*$/.test(rm), rm);
  L.done(15);
});

/* ── the To-do desk's card: a, c, e and g ── */
test("DESK · the To-do desk's card: a, c, e and g", async ({ page }) => {
  const L = new Ledger("DESK");
  const ROOT = "[data-k169-desk]";
  for (const vp of VPS) {
    await openRoute(page, "/todo", vp);
    const opened = await openDeskCard(page);
    L.check(`${vp.width}: a desk card is open`, opened, opened);
    if (!opened) continue;
    await page.waitForTimeout(2800); await page.mouse.move(2, 2);
    const r = await readThread(page, ROOT), name = `${vp.width} desk`;
    checkA(L, name, r); checkC(L, name, r); checkE(L, name, r);
    await checkG(L, page, name, ROOT, false);
    await shot(page, `desk-${vp.width}`);
  }
  L.done(12);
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

/* ── the card from Responses: a, c, e and g ── */
test("RSP · the card opened from Responses: a, c, e and g", async ({ page }) => {
  const L = new Ledger("RSP");
  for (const vp of VPS) {
    await openRoute(page, "/queries/responses", vp);
    await page.locator("[data-qc173='card']:not([data-preview])").first().click({ timeout: 10_000 });
    const ok = await page.locator(CARD).first().waitFor({ timeout: 9000 }).then(() => true, () => false);
    await page.waitForTimeout(2800); await page.mouse.move(2, 2);
    const r = ok ? await readThread(page, CARD) : null, name = `${vp.width} responses`;
    checkA(L, name, r); checkC(L, name, r); checkE(L, name, r);
    await checkG(L, page, name, CARD, false);
    await shot(page, `responses-${vp.width}`);
  }
  L.done(12);
});

/* ── the landing card: a, c, e and g ── */
test("LAND · the landing card: a, c, e and g", async ({ page }) => {
  const L = new Ledger("LAND");
  for (const vp of VPS) {
    await page.emulateMedia({ reducedMotion: "reduce" }); // the markup is the story's end with no script
    await page.setViewportSize(vp);
    await page.goto("/");
    const pile = page.locator(".mk-qc-pile--desk [data-hc='front']").first();
    const ok = await pile.waitFor({ timeout: 20_000 }).then(() => true, () => false);
    if (ok) await pile.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const r = ok ? await readThread(page, ".mk-qc-pile--desk [data-hc='front']", true) : null, name = `${vp.width} landing`;
    checkA(L, name, r, true); checkC(L, name, r); checkE(L, name, r, true);
    await checkG(L, page, name, ".mk-qc-pile--desk [data-hc='front']", false);
    if (r) {
      /* d and f where the landing shows them: the agent's earlier ask at bandRequested 50%; the settled matching send "As asked" */
      const ask = r.steps.find((s) => !s.live && s.side === "them"), sent = r.steps.filter((s) => !s.live && s.side === "me");
      L.check(`${name}: d · the agent's earlier ask is bandRequested at 50%`, !!ask && near(ask.fill, mixW(S.partial.bandRequested, 0.5)), ask?.fill ? show(ask.fill) : "none");
      L.check(`${name}: d · your settled bubbles are white with no tile`, sent.length > 0 && sent.every((s) => near(s.fill, [255, 255, 255], 0.5) && !s.tile), sent.map((s) => s.fill && show(s.fill)));
      L.check(`${name}: f · the settled matching send shows "As asked", no pill`, sent.some((s) => s.asAsked && !s.pill) && sent.every((s) => !s.pill), sent.map((s) => [s.title, s.asAsked, s.pill]));
      const live = r.steps.find((s) => s.live);
      L.check(`${name}: b · the live step (Full requested) has the Full edge's tile and block`, !!live && near(live.tile?.fill ?? null, hex(S.full.edge)) && near(block(live)?.col ?? null, mixW(S.full.edge, 0.75)) && !!live.tile?.pill && near(live.tile.pill.bg, LANDING_INK, 2) && live.tile.pill.mono, live);
    }
    await pile.screenshot({ path: `${DIR}/captures/landing-${vp.width}.png` }).catch(() => {});
  }
  L.done(18);
});
