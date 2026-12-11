/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card thread v1 (design-refs/query-card-thread-v1) — the checks, on the rendered page, over seedQc169, at 1288 and
 * 1680 wide:
 *   a  no airmail border and no postmark inside any query card
 *   b  exactly one step is rotated, by 1.2deg, and it is the newest full step; the agent's when their request is newest,
 *      yours when your send is
 *   c  in every bubble the date and the glyph sit in one run in the bubble's bottom-right corner, and no glyph has a filled
 *      disc behind it
 *   d  a seeded send that matches its request shows the pill; one that differs shows chips and no pill (both seeds proved
 *      first)
 *   e  hovering each bubble leaves every bubble's box unchanged
 * a–e on the Query Centre's card and the To-do desk's card; a and b on the card opened from Responses and on the landing
 * card. QCT1_MUTATE=<a|b|c|d|e|ALL> applies that check's own break, which must turn it red.
 *
 *   SA_E2E_BASE_URL=http://127.0.0.1:4321 npm run e2e:emu -- tests/e2e/qcThread1.measure.ts --project=measure --workers=1
 *
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES, for anything inside a tilted bubble or the leaning panel. ⚠️ Emulator only; the
 * fixture is removed afterwards.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { openRoute } from "./measure";

const DIR = "reports/query-card-thread-v1";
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
  if (mut("a")) css.push(".k169 .qc152-m.k169-t .qc152-bx { border: 6px solid transparent !important; background-image: repeating-linear-gradient(-45deg, #2a3a52 0 9px, #fff 9px 18px) !important; }");
  if (mut("b")) css.push(".k169 .qc152-m.k169-was .qc152-bx { rotate: 1.2deg !important; }");
  if (mut("c")) css.push(".k169 .k169-mg { background: #efe6d6 !important; border-radius: 50%; } .k169 .qc152-m.k169-t .qc152-ts { position: static !important; }");
  if (mut("d")) css.push(".k169 [data-k169='matches'] { display: none !important; }");
  if (mut("e")) css.push(".k169 .qc152-m.k169-t:hover .qc152-bx { padding-bottom: 14px !important; }");
  if (css.length) await page.addStyleTag({ content: css.join("\n") });
}

/** a card's thread, read in layout sizes */
const readThread = (page: Page, root: string) => page.evaluate((root) => {
  const card = document.querySelector<HTMLElement>(root);
  if (!card) return null;
  const ms = [...card.querySelectorAll<HTMLElement>("[data-qc152='thread'] > [data-qc152='msg']")].filter((m) => m.dataset.leaving === undefined);
  const transparent = (c: string) => c === "rgba(0, 0, 0, 0)" || c === "transparent";
  return {
    id: card.dataset.id ?? null,
    airmail: [...card.querySelectorAll<HTMLElement>(".qc152-bx")].filter((b) => { const s = getComputedStyle(b); return /repeating-linear-gradient/.test(s.backgroundImage) || parseFloat(s.borderTopWidth) >= 4; }).length,
    postmarks: card.querySelectorAll("[data-k169='postmark'], .k169-pm").length,
    steps: ms.map((m) => {
      const bx = m.querySelector<HTMLElement>(":scope > .qc152-bx")!, s = getComputedStyle(bx);
      const ts = bx.querySelector<HTMLElement>(":scope > [data-qc152='msg-date']"), g = ts?.querySelector<HTMLElement>("[data-qc152='glyph']") ?? null, dt = ts?.querySelector<HTMLElement>(".k169-dt") ?? null;
      const gs = g ? getComputedStyle(g) : null, tss = ts ? getComputedStyle(ts) : null;
      return {
        side: m.dataset.side, status: m.dataset.status ?? m.dataset.kind ?? null, role: m.dataset.k169Role ?? null, note: m.classList.contains("oc-note"), t1: m.classList.contains("k169-t"),
        rot: s.rotate,
        corner: ts && g ? {
          /* the run: the glyph straight after the date, on one line */
          oneRun: !dt || (Math.abs((dt.offsetTop + dt.offsetHeight / 2) - (g.offsetTop + g.offsetHeight / 2)) <= 3 && g.offsetLeft >= dt.offsetLeft + dt.offsetWidth - 0.5),
          /* inside the bubble, in its bottom-right corner (layout sizes: the bubble may be tilted) */
          right: bx.clientWidth - (ts.offsetLeft + ts.offsetWidth), bottom: bx.clientHeight - (ts.offsetTop + ts.offsetHeight), abs: tss!.position,
          inside: ts.offsetLeft >= 0 && ts.offsetTop >= 0 && ts.offsetLeft + ts.offsetWidth <= bx.clientWidth && ts.offsetTop + ts.offsetHeight <= bx.clientHeight,
          gw: g.offsetWidth, disc: !transparent(gs!.backgroundColor) || !transparent(tss!.backgroundColor),
        } : null,
        chips: m.querySelectorAll("[data-qc152='chip']").length,
        pill: !!m.querySelector("[data-k169='matches']"),
      };
    }),
  };
}, root);
/** every bubble's box, for the hover check */
const boxes = (page: Page, root: string) => page.evaluate((root) => [...document.querySelectorAll<HTMLElement>(`${root} [data-qc152='thread'] > [data-qc152='msg']`)].map((m) => {
  const bx = m.querySelector<HTMLElement>(":scope > .qc152-bx")!;
  return [m.offsetLeft, m.offsetTop, m.offsetWidth, m.offsetHeight, bx.offsetLeft, bx.offsetTop, bx.offsetWidth, bx.offsetHeight, getComputedStyle(bx).rotate].join(",");
}), root);

type Read = NonNullable<Awaited<ReturnType<typeof readThread>>>;
/** a and b: no airmail, no postmark; one step tilted, the newest full step, 1.2deg its way */
function checkAB(L: Ledger, name: string, r: Read | null, newest: "them" | "me" | null) {
  if (!r) { L.check(`${name}: the card`, false, "no card"); return; }
  L.check(`${name}: a · no airmail, no postmark`, r.airmail === 0 && r.postmarks === 0, { airmail: r.airmail, postmarks: r.postmarks });
  const full = r.steps.filter((s) => !s.note), last = full[full.length - 1];
  const tilted = r.steps.filter((s) => s.rot !== "none" && s.role !== "offer");
  L.check(`${name}: b · exactly one tilted, the newest full step${newest ? ` (${newest === "them" ? "the agent's" : "yours"})` : ""}`,
    tilted.length === 1 && tilted[0] === last && last.rot === (last.side === "me" ? "1.2deg" : "-1.2deg") && (!newest || last.side === newest),
    r.steps.map((s) => [s.side, s.status, s.role, s.rot]));
}
/** c: the corner of every new-style bubble */
function checkC(L: Ledger, name: string, r: Read | null) {
  const t1 = r?.steps.filter((s) => s.t1) ?? [];
  L.check(`${name}: c · date and glyph in one run, bottom-right, no disc (${t1.length} bubbles)`, t1.length > 0 && t1.every((s) => s.corner && s.corner.oneRun && s.corner.inside && s.corner.abs === "absolute" && s.corner.right <= 20 && s.corner.bottom <= 14 && s.corner.gw === 13 && !s.corner.disc), t1.map((s) => [s.status, s.corner]));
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
      checkAB(L, name, r, newest);
      checkC(L, name, r);
      if (k === "psent" || k === "pdiff" || k === "fsent" || k === "fdiff") {
        /* d — prove the seed first: the card is the seeded query, its newest is your send, it and the request have chips */
        const steps = r?.steps ?? [], send = steps[steps.length - 1], ask = [...steps].reverse().find((s) => s.side === "them" && /Requested/.test(s.status ?? ""));
        const seeded = r?.id === `q169-${k}` && send?.side === "me" && /Sent/.test(send.status ?? "") && send.chips > 0 && !!ask && ask.chips > 0;
        L.check(`${name}: d · the seed is there (a send with chips, after a request with chips)`, seeded, { id: r?.id, send, ask });
        const matches = k === "psent" || k === "fsent";
        L.check(`${name}: d · ${matches ? "matches: the pill" : "differs: chips and no pill"}`, seeded && (matches ? send.pill : !send.pill && send.chips > 0) && steps.every((s) => !s.pill || s.side === "me"), steps.map((s) => [s.status, s.chips, s.pill]));
      }
      if (k === "psent" || k === "partial" || k === "nudges") await checkE(L, page, name, CARD);
      if (vp.width === 1680) await shot(page, `qc-${k}-${vp.width}`);
    }
  }
  L.done(70);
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
    checkAB(L, `${vp.width} desk`, r, null);
    checkC(L, `${vp.width} desk`, r);
    await checkE(L, page, `${vp.width} desk`, ROOT);
    const steps = r?.steps ?? [];
    /* d on the desk: whatever send this card shows agrees with the Query Centre's rule (a pill only on a match) */
    L.check(`${vp.width} desk: d · no pill anywhere but on a send`, steps.every((s) => !s.pill || (s.side === "me" && /Sent|Resubmitted/.test(s.status ?? ""))), steps.map((s) => [s.status, s.pill]));
    await shot(page, `desk-${vp.width}`);
  }
  L.done(10);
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
test("RSP · the card opened from Responses: a and b", async ({ page }) => {
  const L = new Ledger("RSP");
  for (const vp of VPS) {
    await openRoute(page, "/queries/responses", vp);
    await breakFor(page);
    await page.locator("[data-qc173='card']:not([data-preview])").first().click({ timeout: 10_000 });
    const ok = await page.locator(CARD).first().waitFor({ timeout: 9000 }).then(() => true, () => false);
    await page.waitForTimeout(2800); await page.mouse.move(2, 2);
    const r = ok ? await readThread(page, CARD) : null;
    checkAB(L, `${vp.width} responses`, r, null);
    await shot(page, `responses-${vp.width}`);
  }
  L.done(4);
});

/* ── the landing card ── */
test("LAND · the landing card: a and b", async ({ page }) => {
  const L = new Ledger("LAND");
  for (const vp of VPS) {
    await page.emulateMedia({ reducedMotion: "reduce" }); // the markup is the story's end with no script
    await page.setViewportSize(vp);
    await page.goto("/");
    const pile = page.locator(".mk-qc-pile--desk [data-hc='front']").first();
    const ok = await pile.waitFor({ timeout: 20_000 }).then(() => true, () => false);
    if (mut("a")) await page.addStyleTag({ content: ".mk-qc-pile--desk .mk-qc-bx { border: 6px solid transparent !important; }" });
    if (mut("b")) await page.addStyleTag({ content: ".mk-qc-pile--desk .mk-was .mk-qc-bx { rotate: 1.2deg !important; }" });
    const r = ok ? await page.evaluate(() => {
      const f = document.querySelector<HTMLElement>(".mk-qc-pile--desk [data-hc='front']")!;
      const ms = [...f.querySelectorAll<HTMLElement>("[data-hc='msg']")];
      return {
        airmail: [...f.querySelectorAll<HTMLElement>(".mk-qc-bx")].filter((b) => { const s = getComputedStyle(b); return /repeating-linear-gradient/.test(s.backgroundImage) || parseFloat(s.borderTopWidth) >= 4; }).length,
        postmarks: [...f.querySelectorAll<HTMLElement>(".mk-qc-pm")].filter((p) => p.offsetWidth > 0).length,
        steps: ms.map((m) => ({ side: m.classList.contains("mk-me") ? "me" : "them", rot: getComputedStyle(m.querySelector<HTMLElement>(".mk-qc-bx")!).rotate, pill: !!m.querySelector("[data-hc='ok']") })),
      };
    }) : null;
    if (!r) { L.check(`${vp.width} landing: the card`, false, "no card"); continue; }
    L.check(`${vp.width} landing: a · no airmail, no postmark`, r.airmail === 0 && r.postmarks === 0, r);
    const tilted = r.steps.filter((s) => s.rot !== "none"), last = r.steps[r.steps.length - 1];
    L.check(`${vp.width} landing: b · exactly one tilted, the newest (the agent's request)`, tilted.length === 1 && tilted[0] === last && last.side === "them" && last.rot === "-1.2deg", r.steps);
    if (!M.length) await pile.screenshot({ path: `${DIR}/captures/landing-${vp.width}.png` });
  }
  L.done(4);
});
