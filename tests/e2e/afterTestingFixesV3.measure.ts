/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * After testing fixes v3 — the rendered checks for all five phases, on the emulator:
 *   P1  "Something else" on the pieces screen, "I sent what {First} asks for" → 4 pieces, What went 2 × 2 + paperclip
 *   P2  Log a query's review and logged screens draw the slide-out card in PreviewTilt (900 and 790 tall)
 *   P3  Record a response and the four card journeys: every done screen fitted whole (900 and 790)
 *   P4  Add an agent: the contact card on review and added (900 and 790)
 *   P5  navy on sand on the Materials step; no brown anywhere in the journey; contrast on the sand
 * Every write is undone in the same run (Log a query, Record a response, the card journeys); the agent the Add an agent
 * case adds and the seeded "A writing CV" agent are deleted through the emulator's REST at the end. The run imports the
 * snapshot and exports nothing.
 *
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/afterTestingFixesV3.measure.ts --project=measure`.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openApp } from "./pageHeaderV2Lib";
import { DOORS, pressDoor } from "./cardJourneysLib";

const DIR = "reports/after-testing-fixes-v3";
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const UID = "LS4ymFFCEvhN82advZQJ5zkr7sv2";
const VERA = { id: "atf3-vk", name: "Vera Kellaway", first: "Vera" };
const ASKS = ["Query letter", "Synopsis", "First 3 chapters", "A writing CV"];
const NAVY = "rgb(42, 58, 82)", SAND = "rgb(239, 230, 214)";
const settle = (page: Page, ms = 600) => page.waitForTimeout(ms);
const READ: Record<string, unknown> = {};

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: string) { this.rows.push({ where, ok: !!ok, detail }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail}`); this.save(); }
  save() { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1)); let old: Record<string, unknown> = {}; try { old = JSON.parse(readFileSync(`${DIR}/readings.json`, "utf8")); } catch { /* first */ } writeFileSync(`${DIR}/readings.json`, JSON.stringify({ ...old, ...READ }, null, 1)); }
  done(floor: number) {
    this.save();
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`)).toEqual([]);
  }
}
async function shotOf(page: Page, root: string, name: string) {
  mkdirSync(`${DIR}/shots`, { recursive: true });
  await settle(page, 400);
  const panel = page.locator(root).locator("xpath=ancestor::*[contains(concat(' ',normalize-space(@class),' '),' spanel ')][1]");
  await (await panel.count() ? panel : page.locator(root)).first().screenshot({ path: `${DIR}/shots/${name}.png`, animations: "disabled" }).catch(() => {});
}

/* ── the emulator, written and restored through its admin REST ── */
const sv = (s: string) => ({ stringValue: s });
async function seedVera() {
  const fields = {
    id: sv(VERA.id), userId: sv(UID), name: sv(VERA.name), agency: sv("Kellaway Literary"), email: sv("vera@kellaway.example"),
    country: sv("GB"), city: sv("London"), submissionStatus: sv("Open"), submissionMethod: sv("Email"), responseTimeWeeks: { integerValue: "8" },
    genres: { arrayValue: { values: ["Crime", "Thriller"].map(sv) } }, materialsWanted: { arrayValue: { values: ASKS.map(sv) } },
    createdAt: sv(new Date().toISOString()),
  };
  const r = await fetch(`${EMU}/users/${UID}/agents/${VERA.id}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ fields }) });
  if (!r.ok) throw new Error(`seed: ${r.status} ${await r.text()}`);
}
async function removeAgent(id: string) { await fetch(`${EMU}/users/${UID}/agents/${id}`, { method: "DELETE", headers: { Authorization: "Bearer owner" } }); }
async function agentIdsNamed(name: string): Promise<string[]> {
  const r = await fetch(`${EMU}/users/${UID}/agents?pageSize=500`, { headers: { Authorization: "Bearer owner" } });
  const j = (await r.json()) as { documents?: { name: string; fields?: { name?: { stringValue?: string } } }[] };
  return (j.documents ?? []).filter((d) => d.fields?.name?.stringValue === name).map((d) => d.name.split("/").pop()!);
}

/**
 * ONE READING OF AN END SCREEN: the preview box, its scale, the tight flag, the stamp against the journey's footer, the
 * card's turned box against the screen's sides, whether the screen scrolls, and what the space still shows.
 */
async function readEnd(page: Page, root: string) {
  return page.evaluate((rootSel) => {
    const r = document.querySelector<HTMLElement>(rootSel);
    const box = r?.querySelector<HTMLElement>('[data-pvt="box"]');
    const space = box?.closest<HTMLElement>("[data-pvt-space]") ?? null;
    const card = box?.querySelector<HTMLElement>('[data-pvt="card"]');
    const stamp = box?.querySelector<HTMLElement>(".laq-stamp, .aag-stamp");
    const foot = r?.querySelector<HTMLElement>(".laq-cf");
    const shown = (e: Element | null | undefined) => { if (!e) return false; const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && b.height > 0; };
    const sb = space?.getBoundingClientRect(), cb = card?.getBoundingClientRect();
    return {
      box: !!box, space: !!space, scale: box ? parseFloat(box.dataset.scale ?? "1") : null, tight: space?.hasAttribute("data-pvt-tight") ?? null,
      transform: card ? getComputedStyle(card).transform : null,
      stampBottom: stamp ? Math.round(stamp.getBoundingClientRect().bottom * 10) / 10 : null, footTop: foot ? Math.round(foot.getBoundingClientRect().top * 10) / 10 : null,
      clipL: sb && cb ? Math.round((cb.left - sb.left) * 10) / 10 : null, clipR: sb && cb ? Math.round((sb.right - cb.right) * 10) / 10 : null,
      scrolls: space ? space.scrollHeight > space.clientHeight + 1 : null, scrollBy: space ? space.scrollHeight - space.clientHeight : null,
      illo: shown(space?.querySelector(".qi-slot, .aag-scout")), head: shown(space?.querySelector(".laq-yh")),
      slideOut: !!box?.querySelector('[data-jqc="card"] [data-qc152]'), contact: !!box?.querySelector('[data-aagc="card"]'),
      old154: !!r?.querySelector(".qc154-card"), old173: !!r?.querySelector('[data-qc173="card"]'), cl262: !!r?.querySelector(".cl262-card"),
      vh: innerHeight,
    };
  }, root);
}
type End = Awaited<ReturnType<typeof readEnd>>;
/** rotate(1.5deg) · s as a matrix: a = s·cos, b = s·sin, so the turn is atan2(b, a) */
const turnOf = (t: string | null) => { const m = /matrix\(([^)]+)\)/.exec(t ?? ""); if (!m) return null; const [a, b] = m[1].split(",").map(Number); return Math.round((Math.atan2(b, a) * 180 / Math.PI) * 100) / 100; };
function endChecks(L: Ledger, tag: string, e: End, kind: "slideOut" | "contact", h: 900 | 790, floor900 = 0.85) {
  L.check(`${tag} · the ${kind === "slideOut" ? "slide-out card" : "contact card"} in PreviewTilt`, e.box && e[kind], JSON.stringify({ box: e.box, slideOut: e.slideOut, contact: e.contact }));
  L.check(`${tag} · no old card`, !e.old154 && !e.old173 && !e.cl262, JSON.stringify({ old154: e.old154, old173: e.old173, cl262: e.cl262 }));
  L.check(`${tag} · turned 1.5° clockwise`, turnOf(e.transform) === 1.5, String(e.transform));
  const fl = h === 900 ? floor900 : kind === "contact" ? 0.95 : 0.78;
  L.check(`${tag} · scale ≥ ${fl}`, (e.scale ?? 0) >= fl, String(e.scale));
  L.check(`${tag} · stamp above the footer`, e.stampBottom != null && e.footTop != null && e.stampBottom <= e.footTop, `stamp ${e.stampBottom} / footer ${e.footTop}`);
  L.check(`${tag} · nothing clipped left or right`, (e.clipL ?? -1) >= 0 && (e.clipR ?? -1) >= 0, `left ${e.clipL}, right ${e.clipR}`);
  L.check(`${tag} · the screen does not scroll`, e.scrolls === false, `by ${e.scrollBy}`);
  if (h === 790) L.check(`${tag} · tight: no illustration, no body headline`, e.tight === true && !e.illo && !e.head, JSON.stringify({ tight: e.tight, illo: e.illo, head: e.head }));
}

/* ── Phase 5's colour reading ── */
async function brownIn(page: Page, root: string): Promise<string[]> {
  return page.evaluate((rootSel) => {
    const r = document.querySelector(rootSel);
    if (!r) return ["no root"];
    const out: string[] = [];
    for (const el of [r, ...r.querySelectorAll("*")]) {
      const s = getComputedStyle(el);
      const all = [s.color, s.backgroundColor, s.borderTopColor, s.borderLeftColor, s.boxShadow, s.outlineColor, s.fill, s.stroke, s.backgroundImage].join(" ");
      if (/154, 114, 51|122, 90, 34/.test(all)) out.push(`${el.tagName.toLowerCase()}.${(el as HTMLElement).className?.toString().split(" ").slice(0, 2).join(".")}`);
    }
    return out.slice(0, 12);
  }, root);
}
async function contrastOn(page: Page, sel: string, groundSel: string) {
  return page.evaluate(([s, g]) => {
    const lum = (c: string) => { const m = c.match(/[\d.]+/g)!.map(Number); const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    const mix = (fg: string, bg: string) => { const a = fg.match(/[\d.]+/g)!.map(Number); const b = bg.match(/[\d.]+/g)!.map(Number); const al = a[3] ?? 1; return `rgb(${a[0] * al + b[0] * (1 - al)}, ${a[1] * al + b[1] * (1 - al)}, ${a[2] * al + b[2] * (1 - al)})`; };
    const el = document.querySelector<HTMLElement>(s), gr = document.querySelector<HTMLElement>(g);
    if (!el || !gr) return null;
    const bg = getComputedStyle(gr).backgroundColor, fg = mix(getComputedStyle(el).color, bg);
    const [l1, l2] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return { fg: getComputedStyle(el).color, bg, ratio: Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100 };
  }, [sel, groundSel] as [string, string]);
}

/* ══ Log a query ═════════════════════════════════════════════════════════════════════════════════ */
const Q = (k: string) => `[data-qls="root"] [data-qls="${k}"]`;
async function openLaq(page: Page, h: number) {
  await openApp(page, "/dashboard", { width: 1440, height: h });
  await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click(); await settle(page, 300);
  await page.locator("[data-shell=quick-menu] [data-quick='query']").click();
  await page.locator('[data-qls="root"]').waitFor({ timeout: 20_000 }); await settle(page, 400);
  await page.locator(Q("find")).fill(VERA.name);
  const row = page.locator(`[data-qls="agent"][data-id="${VERA.id}"]`);
  await row.waitFor({ state: "visible", timeout: 60_000 }); await row.click(); await settle(page);
  await page.locator('[data-qls="when-opt"][data-k="today"]').click(); await settle(page);
  /* the fork, when the book has packages: the pieces */
  const pcs = page.locator('[data-qls="fork-tile"][data-k="pcs"]');
  if (await pcs.count()) { await pcs.click(); await settle(page); }
  await page.locator(Q("pieces")).waitFor({ timeout: 10_000 });
}
async function laqToCheck(page: Page) {
  await page.locator(Q("use-ask")).click(); await settle(page, 800);
  if (await page.locator(Q("pieces-continue")).isVisible().catch(() => false)) { await page.locator(Q("pieces-continue")).click(); await settle(page); }
  await page.locator('[data-qls="how-opt"]').first().click(); await settle(page);
  await page.locator(Q("nudge-continue")).click(); await settle(page, 900);
  await expect(page.locator('[data-qls="root"]')).toHaveAttribute("data-step", "check", { timeout: 10_000 });
}
async function laqLogAndRead(page: Page) {
  await page.locator(Q("log")).click();
  await page.locator(Q("yay")).waitFor({ timeout: 45_000 });
  await settle(page, 1800); /* the entrance's rise, then PreviewTilt's settled measure (1200ms) */
  return readEnd(page, '[data-qls="root"]');
}
async function laqUndo(page: Page) {
  await page.locator(Q("undo")).click();
  await expect(page.locator('[data-qls="root"]')).toHaveAttribute("data-step", "check", { timeout: 45_000 });
  await settle(page, 600);
}
async function closeJourneys(page: Page) {
  for (let i = 0; i < 6; i++) {
    if (!(await page.locator("[data-side-panel]").filter({ visible: true }).count())) break;
    await page.keyboard.press("Escape"); await settle(page, 350);
    for (const d of ['[data-aag="leave-discard"]', '[data-qls="leave-discard"]', '[data-rar="leave-discard"]', '[data-cj="leave-discard"]']) {
      const x = page.locator(d).filter({ visible: true });
      if (await x.count()) { await x.first().click(); await settle(page, 350); }
    }
  }
}

test.beforeAll(async () => { await seedVera(); });
test.afterAll(async () => { await removeAgent(VERA.id); for (const id of await agentIdsNamed("Wren Atfthree")) await removeAgent(id); });

test("P1 + P5 · Something else and navy on sand on the Materials step", async ({ page }) => {
  test.setTimeout(240_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("p1-p5-materials");
  await openLaq(page, 900);
  /* the ask card lists four */
  const asks = await page.locator(`${Q("ask")} li, ${Q("asks")} li`).allInnerTexts().catch(() => [] as string[]);
  READ.askCard = asks;
  L.check("P1 · the ask card lists A writing CV", asks.some((t) => /A writing CV/.test(t)), JSON.stringify(asks));
  /* the fourth tick */
  const other = page.locator('[data-qls="piece"][data-k="other"]');
  L.check("P1 · a fourth tick, Something else", (await other.count()) === 1, String(await other.count()));
  await other.locator("> button").click(); await settle(page, 500);
  const tx = page.locator(Q("other-tx"));
  L.check("P1 · ticking it opens the field, prefilled from the card", (await tx.inputValue().catch(() => "")) === "A writing CV", await tx.inputValue().catch(() => "none"));
  await shotOf(page, '[data-qls="root"]', "laq-materials-1440x900");
  /* Phase 5 — the colours, with the field focused (its ring) */
  await tx.focus(); await settle(page, 200);
  const col = await page.evaluate(() => {
    const on = document.querySelector<HTMLElement>('[data-qls="piece"][data-on="1"]')!;
    const ck = on.querySelector<HTMLElement>(".laq-ck")!;
    const ask = document.querySelector<HTMLElement>('[data-qls="ask"]');
    const pieces = document.querySelector<HTMLElement>('[data-qls="pieces"]');
    const f = document.querySelector<HTMLElement>('[data-qls="other-tx"]')!;
    const g = (e: HTMLElement | null | undefined) => (e ? getComputedStyle(e) : null);
    return {
      rowShadow: g(on)!.boxShadow, rowGround: g(on)!.backgroundColor, tickGround: g(ck)!.backgroundColor, tickMark: g(ck)!.color,
      fieldFocus: g(f)!.boxShadow, askGround: ask ? [ask, ...ask.querySelectorAll<HTMLElement>("*")].map((e) => getComputedStyle(e).backgroundColor).find((c) => c !== "rgba(0, 0, 0, 0)") ?? "transparent" : null,
      askToTicks: ask && pieces ? Math.round(pieces.getBoundingClientRect().top - ask.getBoundingClientRect().bottom) : null,
      forkIcon: g(document.querySelector<HTMLElement>(".laq .laq-ti"))?.backgroundColor ?? "(no fork on this book)",
    };
  });
  READ.materialsColours = col;
  L.check("P5 · a ticked row's outline is navy", col.rowShadow.includes(NAVY), col.rowShadow);
  L.check("P5 · a ticked row's ground is the sand", col.rowGround === SAND, col.rowGround);
  L.check("P5 · the tick is navy, its mark white", col.tickGround === NAVY && col.tickMark === "rgb(255, 255, 255)", `${col.tickGround} / ${col.tickMark}`);
  L.check("P5 · the Something else field's focus ring is navy", col.fieldFocus.includes(NAVY), col.fieldFocus);
  L.check("P5 · READ the ask card's ground beside the ticked row's", true, `ask ${col.askGround}, ticked ${col.rowGround}, gap ${col.askToTicks}px`);
  const t = await contrastOn(page, '[data-qls="piece"][data-on="1"] .laq-tx > b', '[data-qls="piece"][data-on="1"]');
  const s = await contrastOn(page, '[data-qls="piece"][data-on="1"] [data-qls="piece-sub"]', '[data-qls="piece"][data-on="1"]');
  READ.contrast = { title: t, sub: s };
  L.check("P5 · the row title on the sand ≥ 4.5:1", (t?.ratio ?? 0) >= 4.5, JSON.stringify(t));
  L.check("P5 · the sub-line on the sand ≥ 4.5:1", (s?.ratio ?? 0) >= 4.5, JSON.stringify(s));
  const pc = page.locator('[data-qls="pc-opt"]').first();
  if (await pc.count()) {
    const r = await page.evaluate(() => { const o = document.querySelector<HTMLElement>(".laq-opt.is-on"); const d = o?.querySelector<HTMLElement>(".laq-rdo"); return o ? { ring: getComputedStyle(o).boxShadow, ground: getComputedStyle(o).backgroundColor, dot: d ? getComputedStyle(d).backgroundColor : null } : null; });
    READ.radio = r;
    L.check("P5 · a selected radio option: navy ring and dot on the sand", !!r && r.ring.includes(NAVY) && r.ground === SAND && r.dot === NAVY, JSON.stringify(r));
  } else L.check("P5 · READ no named versions on this book, so no radio options to read", true, "skipped");
  L.check("P5 · no brown on the Materials step", (await brownIn(page, '[data-qls="root"]')).length === 0, JSON.stringify(await brownIn(page, '[data-qls="root"]')));
  /* P1 — the ask, taken whole */
  await laqToCheck(page);
  const what = (await page.locator('[data-qls="step"][data-k="what"] [data-qls="step-value"]').innerText().catch(() => "")).trim();
  L.check("P1 · the track reads 4 pieces", what === "4 pieces", `"${what}"`);
  const went = await page.evaluate(() => {
    const w = document.querySelector<HTMLElement>('[data-qls="went"]');
    const tiles = [...document.querySelectorAll<HTMLElement>('[data-qls="went-tile"]')];
    const cols = w ? getComputedStyle(w).gridTemplateColumns.split(" ").length : 0;
    return { n: tiles.length, cls: w?.className ?? "", cols, fourth: tiles[3] ? { kind: tiles[3].dataset.kind, clip: !!tiles[3].querySelector(".rvw-i.is-clip svg"), name: tiles[3].innerText.trim() } : null };
  });
  READ.whatWent = went;
  L.check("P1 · What went: four tiles in a 2 × 2 grid", went.n === 4 && went.cols === 2 && /is-2/.test(went.cls), JSON.stringify(went));
  L.check("P1 · the fourth is A writing CV with the paperclip", went.fourth?.name === "A writing CV" && went.fourth.clip && went.fourth.kind === "", JSON.stringify(went.fourth));
  L.check("P5 · no brown on the review", (await brownIn(page, '[data-qls="root"]')).length === 0, JSON.stringify(await brownIn(page, '[data-qls="root"]')));
  await closeJourneys(page);
  L.done(14);
});

test("P2 · Log a query: the slide-out card on review and logged, 900 and 790", async ({ page }) => {
  test.setTimeout(300_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("p2-laq");
  await openLaq(page, 900);
  await laqToCheck(page);
  const rv = await page.evaluate(() => {
    const box = document.querySelector<HTMLElement>('[data-qls="root"] [data-pvt="box"]');
    const c = box?.querySelector<HTMLElement>('[data-jqc="card"]');
    const vis = (e: Element) => { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && b.width > 0 && b.height > 0; };
    const any = (sel: string) => !!c && [...c.querySelectorAll(sel)].some(vis);
    const words = c?.innerText ?? "";
    return {
      box: !!box, card: !!c?.querySelector("[data-qc152]"), old154: !!document.querySelector('[data-qls="root"] .qc154-card'), old173: !!document.querySelector('[data-qls="root"] [data-qc173="card"]'),
      strip: any('[data-qc152="band"]'), tabs: any('[role="tab"], [data-qc152="tabs"], .qc152-tabs'), steps: c ? [...c.querySelectorAll('[data-qc152="msg"]')].filter(vis).length : 0,
      footer: any('[data-qc1522="footer"]'), footWords: /Waiting on|Reply expected by/.test(words), recordBtn: /Record a response/.test(words),
      closeX: c ? [...c.querySelectorAll("button, [role=button]")].filter(vis).some((b) => /^(✕|×)$/.test((b.textContent ?? "").trim()) || /close/i.test(b.getAttribute("aria-label") ?? "")) : null,
      pencils: c ? [...c.querySelectorAll('[aria-label*="Edit" i], [data-qc168="pencil"], .qc168-pen')].filter(vis).length : null,
      transform: box ? getComputedStyle(box.querySelector('[data-pvt="card"]')!).transform : null,
      book: /Book|book/.test(words) || any('[data-qc152="book"], .qc152-book'),
    };
  });
  READ.laqReview = rv;
  L.check("P2 review · the slide-out card in PreviewTilt, no 154 or 173", rv.box && rv.card && !rv.old154 && !rv.old173, JSON.stringify(rv));
  L.check("P2 review · turned 1.5°", turnOf(rv.transform) === 1.5, String(rv.transform));
  L.check("P2 review · strip, tabs, one query step, footer words", rv.strip && rv.tabs && rv.steps === 1 && rv.footer && rv.footWords, JSON.stringify(rv));
  L.check("P2 review · no Record a response, no ✕, no pencils", !rv.recordBtn && !rv.closeX && rv.pencils === 0, JSON.stringify({ r: rv.recordBtn, x: rv.closeX, p: rv.pencils }));
  await shotOf(page, '[data-qls="root"]', "laq-review-1440x900");
  const e9 = await laqLogAndRead(page);
  READ.laqLogged900 = e9;
  endChecks(L, "P2 logged 900", e9, "slideOut", 900);
  await shotOf(page, '[data-qls="root"]', "laq-logged-1440x900");
  await laqUndo(page);
  await page.setViewportSize({ width: 1440, height: 790 }); await settle(page, 600);
  const e7 = await laqLogAndRead(page);
  READ.laqLogged790 = e7;
  endChecks(L, "P2 logged 790", e7, "slideOut", 790);
  await shotOf(page, '[data-qls="root"]', "laq-logged-1440x790");
  await laqUndo(page);
  await closeJourneys(page);
  L.done(20);
});

test("P2 · todoWs.css leaves the Queries page as it was", async ({ page }) => {
  test.setTimeout(120_000);
  const L = new Ledger("p2-todows");
  await openApp(page, "/queries", { width: 1440, height: 900 });
  /* todoWs.css's OWN selectors (read from the sheet, comments out, at-rules' bodies included): does any match a visible
     element of the Queries page outside a journey card? (Other sheets name .tws56-hdw in shared :is() lists: not this.) */
  const src = readFileSync("src/components/todo/ws/todoWs.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const sels = [...src.matchAll(/([^{}@;]+)\{/g)].map((m) => m[1].trim()).filter((x) => x && !/^(from|to|\d+%)$/.test(x) && !x.startsWith("@"));
  const r = await page.evaluate((list) => {
    const hits: string[] = [];
    for (const sel of list) {
      try { for (const el of document.querySelectorAll(sel)) if (!el.closest(".jqc") && el.getBoundingClientRect().width > 0) { hits.push(sel.slice(0, 80)); break; } } catch { /* an engine-rejected selector */ }
    }
    return { rules: list.length, hits: hits.slice(0, 10) };
  }, sels);
  READ.todoWs = r;
  L.check("todoWs · no .tws rule lands on a visible element of the Queries page", r.hits.length === 0, JSON.stringify(r));
  L.done(1);
});

/* ══ Record a response ═══════════════════════════════════════════════════════════════════════════ */
const RR = (k: string) => `[data-rar="root"] [data-rar="${k}"]`;
async function rarToCheck(page: Page) {
  const row = page.locator(`${RR("who-row")}[data-status="Queried"]`).first();
  await row.waitFor({ timeout: 15_000 }); await row.click(); await settle(page);
  await page.locator(`${RR("kind")}[data-k="pr"]`).click(); await settle(page);
  await page.locator(`${RR("when-opt")}[data-k="today"]`).click(); await settle(page);
  await page.locator(RR("asked-go")).first().click(); await settle(page);
  await page.locator(`${RR("opt-row")}[data-k="no"] > button`).click(); await settle(page);
  await page.locator(RR("sent-go")).first().click(); await settle(page);
  await page.locator('[data-rar="root"][data-step="check"]').waitFor({ timeout: 10_000 });
}
async function rarRecord(page: Page) {
  await page.locator(RR("record")).first().click();
  await page.locator('[data-rar="root"][data-step="done"]').waitFor({ timeout: 45_000 });
  await settle(page, 1800);
  return readEnd(page, '[data-rar="root"]');
}
async function rarUndo(page: Page) {
  await page.locator(RR("undo")).first().click();
  await page.locator('[data-rar="root"][data-step="check"]').waitFor({ timeout: 45_000 });
  await settle(page, 600);
}
test("P3 · Record a response: the slide-out card, review and done, 900 and 790", async ({ page }) => {
  test.setTimeout(300_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("p3-rar");
  await openApp(page, "/dashboard", { width: 1440, height: 900 });
  await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click(); await settle(page, 300);
  await page.locator("[data-shell=quick-menu] [data-quick='record']").click();
  await page.locator('[data-rar="root"]').waitFor({ timeout: 15_000 }); await settle(page);
  await rarToCheck(page);
  const rv = await page.evaluate(() => { const b = document.querySelector('[data-rar="root"] [data-pvt="box"]'); return { box: !!b, card: !!b?.querySelector('[data-jqc="card"] [data-qc152]'), mode: b?.querySelector('[data-jqc="card"]')?.getAttribute("data-jqc-mode") ?? null, st: [...(b?.querySelectorAll('[data-qc152="msg"][data-status]') ?? [])].pop()?.getAttribute("data-status") ?? null }; });
  READ.rarReview = rv;
  L.check("P3 rar review · the slide-out card as it will be", rv.box && rv.card && rv.mode === "future" && rv.st === "Partial Requested", JSON.stringify(rv));
  const e9 = await rarRecord(page); READ.rarDone900 = e9;
  endChecks(L, "P3 rar done 900", e9, "slideOut", 900);
  await shotOf(page, '[data-rar="root"]', "rar-done-1440x900");
  await rarUndo(page);
  await page.setViewportSize({ width: 1440, height: 790 }); await settle(page, 600);
  const e7 = await rarRecord(page); READ.rarDone790 = e7;
  endChecks(L, "P3 rar done 790", e7, "slideOut", 790);
  await shotOf(page, '[data-rar="root"]', "rar-done-1440x790");
  await rarUndo(page);
  await closeJourneys(page);
  L.done(16);
});

/* ══ the card journeys ═══════════════════════════════════════════════════════════════════════════ */
const C = (k: string) => `[data-cj="root"] [data-cj="${k}"]`;
const CJ: Record<string, { door: "send" | "close" | "offer" | "reopen"; statuses?: string[]; walk: (p: Page) => Promise<void> }> = {
  cjSend: { door: "send", statuses: ["Partial Requested", "Full Requested"], walk: async (p) => {
    await p.locator(C("went-ask")).click(); await settle(p);
    await p.locator(`${C("sent-at")}[data-k="today"]`).click(); await settle(p);
    await p.locator(C("go")).click(); await settle(p, 900);
  } },
  cjClose: { door: "close", statuses: ["Partial Sent", "Full Sent", "Queried"], walk: async (p) => { await p.locator(`${C("why")}[data-k="noreply"]`).click(); await settle(p, 900); } },
  cjOffer: { door: "offer", walk: async (p) => {
    await p.locator(`${C("answer")}[data-k="no"]`).click(); await settle(p, 900);
    await p.locator(`${C("when")}[data-k="today"]`).click(); await settle(p, 900);
  } },
  cjReopen: { door: "reopen", walk: async (p) => {
    await p.locator(`${C("why")}[data-k="soon"]`).click(); await settle(p, 900);
    await p.locator(C("go")).click(); await settle(p, 900);
  } },
};
/** a card whose footer offers the door: candidates from the emulator by status (the list's default view draws no grid cards) */
async function openDoor(page: Page, k: keyof typeof DOORS, statuses?: readonly string[]): Promise<string | null> {
  const want = statuses ?? DOORS[k].statuses;
  const r = await fetch(`${EMU}/users/${UID}/queries?pageSize=500`, { headers: { Authorization: "Bearer owner" } });
  const j = (await r.json()) as { documents?: { name: string; fields?: { status?: { stringValue?: string } } }[] };
  const ids = (j.documents ?? []).filter((d) => want.includes(d.fields?.status?.stringValue ?? "")).map((d) => d.name.split("/").pop()!).filter((id) => !id.startsWith("practice"));
  await openApp(page, "/queries", { width: 1440, height: 900 });
  for (const id of ids.slice(0, 12)) {
    await page.goto(`/queries?q=${encodeURIComponent(id)}`);
    const panel = page.locator(`[data-qp="panel"][data-qp-id="${id}"]`);
    if (!(await panel.waitFor({ timeout: 10_000 }).then(() => true).catch(() => false))) continue;
    await settle(page, 600);
    if (await panel.locator('[data-qc1522="footer"] button').filter({ hasText: k === "close" ? /^Close (it|the query)/ : DOORS[k].label }).count()) return id;
  }
  return null;
}
async function cjSave(page: Page) {
  await page.locator(C("save")).click();
  await page.locator('[data-cj="root"][data-step="done"]').waitFor({ timeout: 45_000 });
  await settle(page, 1800);
  return readEnd(page, '[data-cj="root"]');
}
async function cjUndo(page: Page) {
  await page.locator(C("undo")).click();
  await page.locator('[data-cj="root"][data-step="log"]').waitFor({ timeout: 45_000 });
  await settle(page, 600);
}
for (const [name, j] of Object.entries(CJ)) {
  test(`P3 · ${name}: the slide-out card, review and done, 900 and 790`, async ({ page }) => {
    test.setTimeout(300_000);
    page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
    const L = new Ledger(`p3-${name}`);
    const id = await openDoor(page, j.door, j.statuses);
    L.check(`${name} · a card with the door`, !!id, id ?? "none");
    if (!id) { L.done(1); return; }
    if (j.door === "close") { await page.locator(`[data-qp="panel"][data-qp-id="${id}"] [data-qc1522="footer"] button`).filter({ hasText: /^Close (it|the query)/ }).first().click(); await settle(page, 700); }
    else await pressDoor(page, id, j.door);
    await j.walk(page);
    await page.locator('[data-cj="root"][data-step="log"]').waitFor({ timeout: 10_000 });
    const rv = await page.evaluate(() => { const b = document.querySelector('[data-cj="root"] [data-pvt="box"]'); return { box: !!b, card: !!b?.querySelector('[data-jqc="card"] [data-qc152]'), mode: b?.querySelector('[data-jqc="card"]')?.getAttribute("data-jqc-mode") ?? null }; });
    READ[`${name}Review`] = rv;
    L.check(`${name} review · the slide-out card as it will be`, rv.box && rv.card && rv.mode === "future", JSON.stringify(rv));
    const e9 = await cjSave(page); READ[`${name}Done900`] = e9;
    endChecks(L, `${name} done 900`, e9, "slideOut", 900);
    await shotOf(page, '[data-cj="root"]', `${name}-done-1440x900`);
    await cjUndo(page);
    await page.setViewportSize({ width: 1440, height: 790 }); await settle(page, 600);
    const e7 = await cjSave(page); READ[`${name}Done790`] = e7;
    endChecks(L, `${name} done 790`, e7, "slideOut", 790);
    await shotOf(page, '[data-cj="root"]', `${name}-done-1440x790`);
    await cjUndo(page);
    await closeJourneys(page);
    L.done(17);
  });
}

/* ══ Add an agent ════════════════════════════════════════════════════════════════════════════════ */
const AG = (k: string) => `[data-aag="root"] [data-aag="${k}"]`;
async function aagToReview(page: Page, h: number, name: string) {
  await openApp(page, "/dashboard", { width: 1440, height: h });
  await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click(); await settle(page, 300);
  await page.locator("[data-shell=quick-menu] [data-quick='agent']").click();
  await page.locator('[data-aag="root"]').waitFor({ timeout: 15_000 }); await settle(page, 400);
  for (const [k, v] of [["name", name], ["agency", "Fenwick & Rowe"]]) { const f = page.locator(`[data-aag="root"] [data-aag="${k}"]`); await f.click({ timeout: 5000 }).catch(() => {}); await f.fill(v, { timeout: 5000 }).catch(() => {}); }
  await page.locator(AG("add-later")).filter({ visible: true }).first().click(); await settle(page, 1500);
}
test("P4 · Add an agent: the contact card on review and added, 900 and 790", async ({ page }) => {
  test.setTimeout(300_000);
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message.slice(0, 300)}`));
  const L = new Ledger("p4-aag");
  for (const h of [900, 790] as const) {
    const name = "Wren Atfthree";
    await aagToReview(page, h, name);
    if (h === 900) {
      const rv = await page.evaluate(() => {
        const r = document.querySelector<HTMLElement>('[data-aag="root"]')!;
        const box = r.querySelector<HTMLElement>('[data-pvt="box"]');
        const fit = r.querySelector<HTMLElement>('[data-aag="fit"]');
        return { box: !!box, contact: !!box?.querySelector('[data-aagc="card"]'), cl262: !!r.querySelector(".cl262-card"), scale: box ? parseFloat(box.dataset.scale ?? "0") : null,
          fitBelow: !!box && !!fit && fit.getBoundingClientRect().top >= box.getBoundingClientRect().bottom - 1,
          line: [...r.querySelectorAll("p.laq-qs")].map((p) => (p.textContent ?? "").trim()), transform: box ? getComputedStyle(box.querySelector('[data-pvt="card"]')!).transform : null };
      });
      READ.aagReview = rv;
      L.check("P4 review · the contact card in PreviewTilt, no cl262", rv.box && rv.contact && !rv.cl262, JSON.stringify(rv));
      L.check("P4 review · scale 1, turned 1.5°", rv.scale === 1 && turnOf(rv.transform) === 1.5, `${rv.scale} ${rv.transform}`);
      L.check("P4 review · Agent fit beneath", rv.fitBelow, JSON.stringify(rv));
      L.check("P4 review · This is what goes on Wren’s card.", rv.line.includes("This is what goes on Wren’s card."), JSON.stringify(rv.line));
      await shotOf(page, '[data-aag="root"]', "aag-review-1440x900");
    }
    await page.locator(AG("add")).filter({ visible: true }).first().click().catch(() => {});
    await page.locator('[data-aag="root"] [data-aag="done"]').waitFor({ timeout: 45_000 });
    await settle(page, 1800);
    const e = await readEnd(page, '[data-aag="root"]');
    READ[`aagAdded${h}`] = e;
    endChecks(L, `P4 added ${h}`, e, "contact", h);
    if (h === 900) L.check("P4 added 900 · the Scout shown", e.illo, String(e.illo));
    await shotOf(page, '[data-aag="root"]', `aag-added-1440x${h}`);
    await closeJourneys(page);
    for (const id of await agentIdsNamed(name)) await removeAgent(id);
  }
  L.done(20);
});
