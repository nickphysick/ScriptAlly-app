/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV10 — Versions v10's locks on the rendered page (design-refs/versions-v10.html), over the emulator's harness account
 * with tests/e2e/vv7Emu.mjs's books (vv7-ms five versions, vv7-early two, vv7-pre day one and its example).
 *
 *   VV10-1  the manuscript card spans the first column's left edge to the last visible column's right edge (±1)
 *   VV10-2  every column's connector runs from the card's bottom edge to the column's top edge (±1), its ring centred
 *           on the card's edge; the selected column's connector is navy and no other is
 *   VV10-3  no column has a second border inside it (no box spanning the column with side borders or an inset edge)
 *   VV10-4  nothing truncated or clipped: the card's title, chips and lines, every column's name, words and date;
 *           the words-and-date line never meets the buttons; every text in a column stays inside it
 *   VV10-5  every column in the row is the same height (±1)
 *   VV10-6  every query list of a version with five or more queries shows its first five rows whole
 *   VV10-7  three changes of 60 characters each: their slips wrap, and nothing overflows the slip or the column
 *   VV10-8  "+ Add a change" opens the field with the cursor in it; after each add the slip appears and the field
 *           stays open with the cursor in it
 *   VV10-9  "and n more" shows the rest; n is the number hidden; the opening-sample rows plus "No sample recorded"
 *          then add up to the version's sent (the later sends — a partial, the full — are rows on top, as VV8-9)
 *   VV10-10 nothing clickable in the card or the columns is under 24×24
 *   VV10-11 Tab moves through a column's controls in reading order, every one reached; the query list scrolls by keyboard
 *   VV10-12 the card's words: chips, "Querying since …", "{n} queries across {n} versions", the pager (shown with five,
 *           hidden with two, absent on day one), the title opens Manuscripts; at 1024 the lines drop under the chips
 *
 * ⚠️ EXPECTED FIGURES ARE THE FIXTURE'S OWN ARITHMETIC (`vv7Emu.mjs facts`), never lib/versionsV2's.
 * ⚠️ `VV10_MUTATE=<lock>[,<lock>…]` (or ALL) applies those locks' named breaks IN THE PAGE; nothing in src/ changes. A
 *    lock green under its break is unproved. `VV10_SHOTS=1` writes the report's screenshots (reports/versions-v10/shots).
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV10.measure.ts`. Every write here is undone in the same test.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { formatQueryMaterial } from "../../src/lib/materials";

test.describe.configure({ mode: process.env.VV10_MUTATE ? "default" : "serial" });
test.setTimeout(300_000);
const DIR = "reports/versions-v10";
const MUT = process.env.VV10_MUTATE ?? "";
const LOCKS = Array.from({ length: 12 }, (_, i) => `VV10-${i + 1}`);
const MUTS = new Set(MUT === "ALL" ? LOCKS : MUT.split(",").filter(Boolean));
const M = (k: string) => MUTS.has(k);
const SHOTS = process.env.VV10_SHOTS === "1";
const VPS = [{ width: 1512, height: 982 }, { width: 1440, height: 900 }, { width: 1280, height: 800 }];
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; sent: number; changes: string[]; opening: Record<string, number>; noSample: number };
type Facts = Record<string, { inUse: string | null; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms", EARLY = "vv7-early", PRE = "vv7-pre";
const live = (b = BOOK) => F[b].versions.filter((v) => !v.archived);
const NAVY = "rgb(42, 58, 82)";
/* VV8-9's identity, restated by the same formatter: the opening samples plus "No sample recorded" are the sent; the
   later sends (a partial, the full manuscript) are rows of their own on top */
const openingLabel = (k: string) => { const [type, q] = k.split(":"); return formatQueryMaterial({ material: "Sample Pages", type: type as "pages", quantity: Number(q) }); };
const NO_SAMPLE = "No sample recorded";

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: string) { this.rows.push({ where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${MUT ? `mut-${MUT}-` : ""}${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail}`);
    console.log(`[${this.name}${MUT ? ` under ${MUT}` : ""}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect.soft(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect.soft(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`), `${this.name} is red`).toEqual([]);
  }
}

const css = (page: Page, rule: string) => page.addStyleTag({ content: rule });
const ROOT = '[data-vv2="page"]';
const vis = (s: string) => `${ROOT}:visible ${s}`;
const col = (vid: string) => vis(`[data-vv8="columns-sec"] [data-vv8="col"][data-id="${vid}"]`);
const shot = async (page: Page, name: string) => { if (SHOTS && !MUT) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const toView = (page: Page, sel: string, block: "center" | "start" = "center") => page.locator(sel).first().evaluate((e, b) => e.scrollIntoView({ block: b, behavior: "instant" as ScrollBehavior }), block).then(() => page.waitForTimeout(500));
const active = (page: Page) => page.evaluate(() => { const a = document.activeElement as HTMLElement | null; return { vv8: a?.dataset.vv8 ?? null, vv10: a?.dataset.vv10 ?? null, col: a?.closest<HTMLElement>('[data-vv8="col"]')?.dataset.id ?? null }; });

async function openBook(page: Page, book: string, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), book);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  const lv = live(book);
  if (lv.length) {
    await expect(page.locator(vis('[data-vv8="columns-sec"] [data-vv8="col"]'))).toHaveCount(lv.length, { timeout: 30_000 });
    const top = [...lv].sort((a, b) => b.sent - a.sent)[0];
    await expect(page.locator(`${col(top.id)} [data-vv8="col-fig"]`)).toContainText(`of ${top.sent}`, { timeout: 30_000 });
  } else await page.locator(vis('[data-vv9="example"]')).waitFor({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}

/** Every geometry reading of one columns section (the real one, or day one's example with `ex`). */
const readSec = (page: Page, ex: boolean) => page.evaluate(({ rs, ex }) => {
  const r = [...document.querySelectorAll<HTMLElement>(rs)].find((e) => e.getBoundingClientRect().width > 0)!;
  const sec = r.querySelector<HTMLElement>(ex ? '[data-vv9="example-in"] [data-vv8="columns-sec"]' : '[data-vv8="columns-sec"]:not([data-vv9="example-in"] *)')!;
  const card = sec.querySelector<HTMLElement>('[data-vv10="ms-card"]')!;
  const box = sec.querySelector<HTMLElement>('[data-vv8="cols"]')!;
  const cb = card.getBoundingClientRect(), bb = box.getBoundingClientRect();
  const cols = [...box.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c.classList.contains("v8-col"));
  const bx = (e: Element) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  /* strict: a sub-pixel overflow already draws an ellipsis, and scrollWidth rounds it to one whole pixel */
  const clipped = (e: HTMLElement) => e.scrollWidth > e.clientWidth;
  const textLeaves = (root: Element) => [...root.querySelectorAll<HTMLElement>("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && e.getBoundingClientRect().width > 0);
  const visibleCols = cols.filter((c) => { const b = c.getBoundingClientRect(); return b.left >= bb.left - 1 && b.right <= bb.right + 1; });
  return {
    card: bx(card),
    firstLeft: visibleCols.length ? visibleCols[0].getBoundingClientRect().left : -1,
    lastRight: visibleCols.length ? Math.max(...visibleCols.map((c) => c.getBoundingClientRect().right)) : -1,
    cardTexts: [...card.querySelectorAll<HTMLElement>('[data-vv9="ms-title"], [data-vv10="ms-chip"], [data-vv10="ms-line"], [data-vv8="ws-pos"]')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ t: e.innerText, clip: clipped(e), b: bx(e) })),
    nav: (() => { const n = card.querySelector<HTMLElement>('[data-vv8="ws-nav"]'); return n ? { present: true, shown: !n.hidden && n.getBoundingClientRect().width > 0, b: bx(n) } : { present: false, shown: false, b: null }; })(),
    title: bx(card.querySelector('[data-vv9="ms-title"]')!), chipsB: card.querySelector('[data-vv10="ms-chips"]') ? bx(card.querySelector('[data-vv10="ms-chips"]')!) : null,
    side: card.querySelector('[data-vv10="ms-side"]') ? bx(card.querySelector('[data-vv10="ms-side"]')!) : null,
    chips: [...card.querySelectorAll<HTMLElement>('[data-vv10="ms-chip"]')].map((e) => e.innerText),
    lines: [...card.querySelectorAll<HTMLElement>('[data-vv10="ms-line"]')].map((e) => e.innerText),
    pos: card.querySelector<HTMLElement>('[data-vv8="ws-pos"]')?.innerText ?? "",
    cols: cols.map((c) => {
      const b = c.getBoundingClientRect();
      const be = getComputedStyle(c, "::before"), af = getComputedStyle(c, "::after");
      const vin = c.querySelector<HTMLElement>(".v8-vin");
      const vs = vin ? getComputedStyle(vin) : null;
      /* a second border: any box inside the column at least 85% of its width with a left AND right edge, or an inset edge */
      const inner = [...c.querySelectorAll<HTMLElement>("*")].filter((e) => e.getBoundingClientRect().width >= b.width * 0.85 && !e.closest(".v10-slips, .v8-addrow")).filter((e) => {
        const s = getComputedStyle(e);
        return (parseFloat(s.borderLeftWidth) > 0 && parseFloat(s.borderRightWidth) > 0) || /inset/.test(s.boxShadow) || (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 && !e.matches(":focus"));
      }).map((e) => e.className || e.tagName);
      const vq = c.querySelector<HTMLElement>('[data-vv8="who"]');
      const qrows = [...c.querySelectorAll<HTMLElement>('[data-vv8="qrow"]')];
      const name = c.querySelector<HTMLElement>('[data-vv8="col-name"]'), meta = c.querySelector<HTMLElement>('[data-vv8="col-meta"]'), acts = c.querySelector<HTMLElement>('[data-vv8="col-acts"]');
      const outside = textLeaves(c).filter((e) => !e.closest('[data-vv8="who"]')).filter((e) => { const x = e.getBoundingClientRect(); return x.left < b.left - 1 || x.right > b.right + 1 || clipped(e) && getComputedStyle(e).overflowX !== "visible"; }).map((e) => e.innerText.slice(0, 40));
      return {
        id: c.dataset.id ?? "ghost", sel: c.dataset.selected === "true", ghost: c.classList.contains("is-ghost"), b: bx(c),
        before: { top: b.top + parseFloat(be.top), bottom: b.top + parseFloat(be.top) + parseFloat(be.height), bg: be.backgroundColor, content: be.content },
        ring: { mid: b.top + parseFloat(af.top) + parseFloat(af.height) / 2, bg: af.backgroundColor },
        vinShadow: vs?.boxShadow ?? "", vinBorder: vs ? parseFloat(vs.borderLeftWidth) + parseFloat(vs.borderTopWidth) : 0, inner,
        name: name ? { clip: clipped(name), t: name.innerText } : null, meta: meta ? { clip: clipped(meta), t: meta.innerText, r: meta.getBoundingClientRect().right } : null,
        actsL: acts ? acts.getBoundingClientRect().left : null, outside,
        vq: vq ? bx(vq) : null, scrollTop: vq?.scrollTop ?? 0, qrows: qrows.map((q) => bx(q)), sel5: qrows.length,
      };
    }),
    small: ex ? [] : [...sec.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex="0"]')].filter((e) => {
      const s = getComputedStyle(e); const x = e.getBoundingClientRect();
      return s.display !== "none" && s.visibility !== "hidden" && x.width > 0 && (x.width < 24 - 0.01 || x.height < 24 - 0.01);
    }).map((e) => `${e.dataset.vv8 ?? e.dataset.vv10 ?? e.dataset.vv9 ?? e.getAttribute("aria-label") ?? e.tagName} ${e.getBoundingClientRect().width.toFixed(1)}×${e.getBoundingClientRect().height.toFixed(1)}`),
  };
}, { rs: ROOT, ex });

/** the at-rest locks (1–6, 10) over one section */
function atRest(R: Awaited<ReturnType<typeof readSec>>, where: string, L: Record<string, Ledger>, listedOf: (id: string) => number, ex: boolean) {
  L[1].check(`${where}: card left = first column's left (±1)`, Math.abs(R.card.l - R.firstLeft) <= 1, `${R.card.l.toFixed(1)} vs ${R.firstLeft.toFixed(1)}`);
  L[1].check(`${where}: card right = last visible column's right (±1)`, Math.abs(R.card.r - R.lastRight) <= 1, `${R.card.r.toFixed(1)} vs ${R.lastRight.toFixed(1)}`);
  for (const c of R.cols) {
    L[2].check(`${where} ${c.id}: connector starts at the card's bottom edge (±1)`, Math.abs(c.before.top - R.card.b) <= 1, `${c.before.top.toFixed(1)} vs ${R.card.b.toFixed(1)}`);
    L[2].check(`${where} ${c.id}: connector ends at the column's top edge (±1)`, Math.abs(c.before.bottom - c.b.t) <= 1, `${c.before.bottom.toFixed(1)} vs ${c.b.t.toFixed(1)}`);
    L[2].check(`${where} ${c.id}: its ring sits on the card's edge (±1)`, Math.abs(c.ring.mid - R.card.b) <= 1, `${c.ring.mid.toFixed(1)}`);
    L[2].check(`${where} ${c.id}: ${c.sel ? "selected, navy" : "not selected, not navy"}`, c.sel ? c.before.bg === NAVY && c.ring.bg === NAVY : c.before.bg !== NAVY, `${c.before.bg} / ${c.ring.bg}`);
    if (!c.ghost) {
      L[3].check(`${where} ${c.id}: one frame — no inner card edge`, c.vinShadow === "none" && c.vinBorder === 0 && c.inner.length === 0, `${c.vinShadow} · ${c.inner.join(",")}`);
      L[4].check(`${where} ${c.id}: name, words and date whole`, c.name && !c.name.clip && c.meta && !c.meta.clip, JSON.stringify([c.name, c.meta]));
      L[4].check(`${where} ${c.id}: words and date clear of the buttons`, c.meta && c.actsL !== null && c.meta.r <= c.actsL + 0.5, `${c.meta?.r.toFixed(1)} ≤ ${c.actsL?.toFixed(1)}`);
      L[4].check(`${where} ${c.id}: every text inside the column, none clipped`, c.outside.length === 0, c.outside.join(" | "));
      const n = listedOf(c.id);
      if (n >= 5 && c.vq && !ex) L[6].check(`${where} ${c.id}: five rows whole in the list (${n} queries)`, c.qrows.length >= 5 && c.qrows[4].b <= c.vq.b + 0.5 && c.qrows[0].t >= c.vq.t - 0.5, `5th bottom ${c.qrows[4]?.b.toFixed(1)} ≤ list bottom ${c.vq.b.toFixed(1)}`);
    }
  }
  const h0 = R.cols[0]?.b.h ?? 0;
  L[5].check(`${where}: every column the same height (±1)`, R.cols.length > 1 && R.cols.every((c) => Math.abs(c.b.h - h0) <= 1), R.cols.map((c) => c.b.h.toFixed(1)).join(", "));
  for (const t of R.cardTexts) L[4].check(`${where} card "${t.t.slice(0, 30)}": whole`, !t.clip, "");
  if (R.side && R.chipsB) L[4].check(`${where} card: the lines clear of the title and chips`, R.side.l >= Math.max(R.title.r, R.chipsB.r) - 0.5 || R.side.t >= R.chipsB.b - 0.5, JSON.stringify({ side: R.side, chips: R.chipsB }));
  if (R.side && R.nav.shown && R.nav.b) L[4].check(`${where} card: the lines clear of the pager`, R.side.r <= R.nav.b.l + 0.5, `${R.side.r.toFixed(1)} ≤ ${R.nav.b.l.toFixed(1)}`);
  if (!ex) L[10].check(`${where}: nothing clickable under 24×24`, R.small.length === 0, R.small.join(" | "));
}

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts"));
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(live(EARLY).length, "fixture: two live versions").toBe(2);
  expect(live(PRE).length, "fixture: day one has no versions").toBe(0);
});

async function breaks(page: Page) {
  if (M("VV10-1")) await css(page, ".vv7 .v10-ms { margin-right: 40px !important; }");
  if (M("VV10-2")) await css(page, ".vv7 .v8-col::before { height: 30px !important; } .vv7 .v8-col.is-sel::before { background: #c9c0b2 !important; }");
  if (M("VV10-3")) await css(page, ".vv7 .v8-vin { box-shadow: inset 0 0 0 1px #dfd7ca !important; }");
  if (M("VV10-4")) await css(page, ".vv7 .v8-vt-f > span:first-child { font-size: 30px !important; } .vv7 .v10-mr > span { max-width: 60px; overflow: hidden; }");
  if (M("VV10-5")) await css(page, ".vv7 .v8-col:first-child { align-self: flex-start !important; } .vv7 .v8-col:first-child .v8-vq { min-height: 0 !important; height: 40px !important; flex: none !important; }");
  if (M("VV10-6")) await css(page, ".vv7 .v8-vq { flex: none !important; height: 250px !important; min-height: 0 !important; }");
  if (M("VV10-10")) await css(page, ".vv7 .v8-sw { width: 20px !important; height: 20px !important; }");
}

/* ── at rest: three widths × five versions, two versions, day one ── */
for (const vp of VPS) {
  test(`VV10 at rest @ ${vp.width}`, async ({ page }) => {
    const L: Record<string, Ledger> = Object.fromEntries([1, 2, 3, 4, 5, 6, 10].map((k) => [k, new Ledger(`VV10-${k}-${vp.width}`)]));
    const listed = (b: string) => (id: string) => live(b).find((v) => v.id === id)?.sent ?? 0;
    for (const [book, label] of [[BOOK, "five"], [EARLY, "two"]] as const) {
      await openBook(page, book, vp);
      await breaks(page);
      await page.waitForTimeout(300);
      await toView(page, vis('[data-vv10="ms-card"]'), "start");
      /* the sticky page header covers the scroller's top: put the card's top 40px under the header's foot */
      await page.evaluate(() => {
        const card = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv10="ms-card"]')].find((e) => e.getBoundingClientRect().width > 0);
        const sc = card?.closest<HTMLElement>(".wpg-scroll");
        const head = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"] header, [data-vv2="page"] .wpg-head, [data-vv2="page"] [class*="Header"]')].find((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).position === "sticky");
        const foot = head ? head.getBoundingClientRect().bottom : 180;
        if (card && sc) sc.scrollBy(0, card.getBoundingClientRect().top - foot - 40);
      });
      await page.waitForTimeout(300);
      await shot(page, `${label}-versions-${vp.width}`);
      atRest(await readSec(page, false), `${label} @${vp.width}`, L, listed(book), false);
    }
    await openBook(page, PRE, vp);
    await breaks(page);
    await toView(page, vis('[data-vv9="example"]'), "start");
    await shot(page, `day-one-${vp.width}`);
    const X = await readSec(page, true);
    atRest(X, `day one @${vp.width}`, L, () => 0, true);
    L[5].check(`day one @${vp.width}: the example's columns are 720 tall`, X.cols.every((c) => Math.abs(c.b.h - 720) <= 1), X.cols.map((c) => c.b.h.toFixed(1)).join(", "));
    for (const [k, l] of Object.entries(L)) l.done(k === "10" ? 2 : k === "6" ? 3 : 4);
  });
}

/* ── VV10-12 the card's words, the pager, the click, and the 1100 rule ── */
test("VV10-12 the card", async ({ page }) => {
  const vp = VPS[0];
  const L = new Ledger("VV10-12");
  await openBook(page, BOOK, vp);
  if (M("VV10-12")) await page.evaluate(() => { const l = document.querySelector<HTMLElement>('[data-vv2="page"] [data-vv10="ms-line"]:last-child'); if (l) l.textContent = "40 queries across 5 versions"; });
  const ms = JSON.parse(emu("ms", BOOK));
  const inUse = live().find((v) => v.id === F[BOOK].inUse)!;
  const words = (ms.bookVersions as { id: string; wordCount?: number }[]).find((v) => v.id === inUse.id)?.wordCount;
  const R = await readSec(page, false);
  const total = live().reduce((s, v) => s + v.sent, 0);
  L.check("chips: age category, genre, the in-use version's words", R.chips.join("|") === [ms.ageCategory, ms.genre, words ? `${words.toLocaleString("en-GB")} words` : ""].filter(Boolean).join("|"), R.chips.join("|"));
  L.check('first line "Querying since {d Mon}"', /^Querying since \d{1,2} [A-Z][a-z]{2}$/.test(R.lines[0] ?? ""), R.lines[0] ?? "");
  L.check(`second line "${total} queries across 5 versions"`, R.lines[1] === `${total} queries across 5 versions`, R.lines[1] ?? "");
  L.check("the pager shows with five, in the card", R.nav.shown && /^\d+(–\d+)? of 5$/.test(R.pos) && R.nav.b!.t >= R.card.t && R.nav.b!.b <= R.card.b, R.pos);
  L.check("no rail line", await page.locator(vis('[data-vv8="rail"]')).evaluate((e) => getComputedStyle(e, "::after").content === "none"), "");
  /* the pager is its own target: a press scrolls the columns and stays on the page */
  const sl0 = await page.locator(vis('[data-vv8="cols"]')).evaluate((e) => e.scrollLeft);
  const atEnd = await page.locator(vis('[data-vv8="ws-next"]')).isDisabled();
  await page.locator(vis(atEnd ? '[data-vv8="ws-prev"]' : '[data-vv8="ws-next"]')).click(); await page.waitForTimeout(900);
  const sl1 = await page.locator(vis('[data-vv8="cols"]')).evaluate((e) => e.scrollLeft);
  L.check("the pager scrolls the columns and leaves the page where it is", sl1 !== sl0 && page.url().includes("/manuscripts/versions"), `${sl0} → ${sl1}`);
  /* the title area opens Manuscripts; the title underlines on hover */
  await page.locator(vis('[data-vv9="ms-title"]')).hover(); await page.waitForTimeout(200);
  L.check("the title underlines on hover", await page.locator(vis('[data-vv9="ms-title"]')).evaluate((e) => getComputedStyle(e).textDecorationLine.includes("underline")), "");
  await page.locator(vis('[data-vv10="ms-open"]')).click(); await page.waitForTimeout(1200);
  L.check("a click opens Manuscripts", new URL(page.url()).pathname.replace(/\/$/, "") === "/manuscripts", page.url());
  /* two versions: no pager */
  await openBook(page, EARLY, vp);
  const T = await readSec(page, false);
  L.check("two versions: the pager is hidden", T.nav.present && !T.nav.shown, JSON.stringify(T.nav));
  L.check(`two versions: "… across 2 versions"`, / across 2 versions$/.test(T.lines[T.lines.length - 1] ?? ""), T.lines.join(" / "));
  /* day one: the example's card */
  await openBook(page, PRE, vp);
  const X = await readSec(page, true);
  L.check("day one: the example's chips", X.chips.join("|") === "Adult|Upmarket fiction|91,600 words", X.chips.join("|"));
  L.check('day one: "An example manuscript", no pager', X.lines.join("|") === "An example manuscript" && !X.nav.present, X.lines.join("|"));
  /* 1024: the lines drop under the chips, in line with the title; the pager stays right */
  await openBook(page, BOOK, { width: 1024, height: 800 });
  const N = await readSec(page, false);
  L.check("1024: the lines sit under the chips", !!N.side && !!N.chipsB && N.side.t >= N.chipsB.b - 0.5, JSON.stringify({ side: N.side, chips: N.chipsB }));
  L.check("1024: the lines start in line with the title (±1)", !!N.side && Math.abs(N.side.l - N.title.l) <= 1, `${N.side?.l.toFixed(1)} vs ${N.title.l.toFixed(1)}`);
  L.check("1024: the pager stays on the right", !N.nav.shown || (N.nav.b!.r >= N.card.r - 30 && N.nav.b!.l > N.title.r), JSON.stringify(N.nav));
  await shot(page, "five-versions-1024");
  L.done(15);
});

/* ── VV10-7, 8, 9 the add field, long changes, the extra samples (one column, then restored) ── */
test("VV10-7, 8, 9 add a change, long slips, and n more", async ({ page }) => {
  const vp = VPS[0];
  await openBook(page, BOOK, vp);
  const v = live().filter((x) => !x.original && x.sent >= 5).sort((a, b) => b.sent - a.sent)[0];
  const L7 = new Ledger("VV10-7"), L8 = new Ledger("VV10-8"), L9 = new Ledger("VV10-9");
  const before = emu("ms", BOOK);
  if (M("VV10-7")) await css(page, ".vv7 .v10-slips > li > span { white-space: nowrap !important; overflow: hidden; }");
  if (M("VV10-8")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest('[data-vv10="add-open"]')) setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 120); }, true));
  if (M("VV10-9")) await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest('[data-vv10="sm-more"]')) setTimeout(() => document.querySelector('[data-vv2="page"] [data-vv8="sample"]:last-child')?.remove(), 200); }, true));
  /* VV10-9 first, on every column with more than three rows */
  for (const c of live()) {
    const more = page.locator(`${col(c.id)} [data-vv10="sm-more"]`);
    if (!(await more.count())) { if (c.sent) L9.check(`${c.name}: three rows or fewer, all on show`, (await page.locator(`${col(c.id)} [data-vv8="sample"]`).count()) <= 3, ""); continue; }
    const shown = await page.locator(`${col(c.id)} [data-vv8="sample"]`).count();
    const n = Number(/and (\d+) more/.exec(await more.innerText())?.[1] ?? -1);
    L9.check(`${c.name}: three rows before "and ${n} more"`, shown === 3, String(shown));
    await toView(page, `${col(c.id)} [data-vv10="sm-more"]`);
    await more.click(); await page.waitForTimeout(500);
    const rows = await page.locator(`${col(c.id)} [data-vv8="sample"]`).evaluateAll((ls) => ls.map((l) => ({ label: l.querySelector<HTMLElement>('[data-vv8="sample-label"]')!.innerText, n: Number(l.querySelector<HTMLElement>('[data-vv8="sample-n"]')!.innerText) })));
    L9.check(`${c.name}: "and ${n} more" showed ${n} more`, rows.length === 3 + n && (await more.count()) === 0, `${rows.length} rows`);
    const counted = rows.filter((r) => r.label === NO_SAMPLE || Object.keys(c.opening).some((k) => openingLabel(k) === r.label));
    L9.check(`${c.name}: opening rows + "${NO_SAMPLE}" add up to its sent (${c.sent})`, counted.reduce((s, r) => s + r.n, 0) === c.sent, JSON.stringify(rows));
  }
  /* VV10-8 the add field */
  await toView(page, `${col(v.id)} [data-vv10="add-open"]`);
  L8.check("closed at rest: no field, the link instead", (await page.locator(`${col(v.id)} [data-vv8="add-in"]`).count()) === 0 && (await page.locator(`${col(v.id)} [data-vv10="add-open"]`).innerText()) === "+ Add a change", "");
  await page.locator(`${col(v.id)} [data-vv10="add-open"]`).click(); await page.waitForTimeout(400);
  let a = await active(page);
  L8.check('"+ Add a change" opens the field with the cursor in it', a.vv8 === "add-in" && a.col === v.id, JSON.stringify(a));
  const LONG = ["Rewrote the opening so the harbour fire starts on page 1 now", "Gave the second narrator a clearer voice in early chapters..", "Cut the old wedding flashback, put it into chapter four now."];
  L7.check("the three changes are 60 characters each", LONG.every((s) => s.length === 60), LONG.map((s) => s.length).join(","));
  const n0 = await page.locator(`${col(v.id)} [data-vv8="change"]`).count();
  for (const [i, t] of LONG.entries()) {
    await page.locator(`${col(v.id)} [data-vv8="add-in"]`).fill(t);
    await page.keyboard.press("Enter"); await page.waitForTimeout(1500);
    const texts = await page.locator(`${col(v.id)} [data-vv8="change"] > span`).allInnerTexts();
    a = await active(page);
    L8.check(`add ${i + 1}: the new slip appears, last`, texts.length === n0 + i + 1 && texts[texts.length - 1] === t, texts[texts.length - 1] ?? "");
    L8.check(`add ${i + 1}: the field is still open with the cursor in it`, a.vv8 === "add-in" && a.col === v.id, JSON.stringify(a));
  }
  /* VV10-7 the long slips */
  const slips = await page.locator(`${col(v.id)} [data-vv8="change"]`).evaluateAll((ls, n) => ls.slice(-n).map((li) => {
    const c = li.closest<HTMLElement>('[data-vv8="col"]')!.getBoundingClientRect(), b = li.getBoundingClientRect(), s = li.querySelector("span")!;
    const lh = parseFloat(getComputedStyle(s).lineHeight);
    return { inCol: b.left >= c.left - 0.5 && b.right <= c.right + 0.5, inSlip: s.getBoundingClientRect().right <= b.right + 0.5, noOverflow: s.scrollWidth <= s.clientWidth + 1, lines: Math.round(s.getBoundingClientRect().height / lh) };
  }), 3);
  for (const [i, s] of slips.entries()) {
    L7.check(`slip ${i + 1}: wraps (${s.lines} lines)`, s.lines >= 2, JSON.stringify(s));
    L7.check(`slip ${i + 1}: inside its slip and the column, nothing overflowing`, s.inCol && s.inSlip && s.noOverflow, JSON.stringify(s));
  }
  /* the screenshot: this column with the add field and the extra samples open */
  await toView(page, col(v.id), "start");
  await shot(page, "column-add-and-more-1512");
  /* put it back: remove the three by their buttons, one write each */
  for (let k = 0; k < 3; k++) {
    await page.locator(`${col(v.id)} [data-vv8="change"]`).last().hover();
    await page.locator(`${col(v.id)} [data-vv8="change-rm"]`).last().click(); await page.waitForTimeout(1500);
  }
  const changesOf = (j: string) => (JSON.parse(j).bookVersions as { id: string; changes?: string[] }[]).find((x) => x.id === v.id)?.changes ?? [];
  L7.check("the run leaves the version's changes as it found them", changesOf(emu("ms", BOOK)).join("|") === changesOf(before).join("|"), changesOf(emu("ms", BOOK)).join("|"));
  L7.done(7); L8.done(8); L9.done(4);
});

/* ── VV10-11 keyboard order in a column, and the list by keyboard ── */
test("VV10-11 keyboard", async ({ page }) => {
  const vp = VPS[0];
  await openBook(page, BOOK, vp);
  const L = new Ledger("VV10-11");
  const v = live().filter((x) => !x.original && x.sent >= 5).sort((a, b) => b.sent - a.sent)[0];
  if (M("VV10-11")) await page.evaluate((vid) => { const q = document.querySelector(`[data-vv2="page"] [data-vv8="col"][data-id="${vid}"] [data-vv8="who"]`); q?.removeAttribute("tabindex"); }, v.id);
  await toView(page, col(v.id), "start");
  const want = await page.locator(col(v.id)).evaluate((c) => [...c.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]')].filter((e) => !(e as HTMLButtonElement).disabled && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().width > 0).length);
  await page.locator(`${col(v.id)} [data-vv8="tile-sel"]`).focus();
  const seen: { key: string; t: number; l: number; i: number }[] = [];
  for (let k = 0; k < 120; k++) {
    const r = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement;
      const c = a.closest<HTMLElement>('[data-vv8="col"]');
      const all = c ? [...c.querySelectorAll("*")] : [];
      const b = a.getBoundingClientRect();
      /* a position in the column's own content: the page's scroll added back, and inside the query list its own scroll too */
      const inner = a.closest<HTMLElement>('[data-vv8="who"]');
      return { col: c?.dataset.id ?? null, key: a.dataset.vv8 ?? a.dataset.vv10 ?? a.tagName, t: b.top + (c?.closest(".wpg-scroll")?.scrollTop ?? 0) + (inner && inner !== a ? inner.scrollTop : 0), l: b.left, i: all.indexOf(a) };
    });
    if (r.col !== v.id) break;
    seen.push(r);
    await page.keyboard.press("Tab");
  }
  const inDom = seen.every((s, i) => !i || s.i > seen[i - 1].i);
  L.check(`Tab reaches every control in ${v.name}'s column (${want})`, seen.length === want, `${seen.length}: ${seen.map((s) => s.key).join(",")}`);
  L.check("in document order", inDom, seen.map((s) => s.i).join(","));
  L.check("and reading order (down the column; left to right along a row)", seen.every((s, i) => !i || s.t > seen[i - 1].t - 4 || (Math.abs(s.t - seen[i - 1].t) <= 4 && s.l > seen[i - 1].l)), seen.map((s) => `${s.key}@${s.t.toFixed(0)}`).join(" "));
  L.check("the query list is a Tab stop", seen.some((s) => s.key === "who"), "");
  const who = page.locator(`${col(v.id)} [data-vv8="who"]`);
  await who.focus().catch(() => {});
  const focused = await who.evaluate((e) => document.activeElement === e).catch(() => false);
  await page.keyboard.press("PageDown"); await page.waitForTimeout(500);
  const st = await who.evaluate((e) => e.scrollTop);
  L.check("the query list scrolls by keyboard", focused && st > 0, `focused ${focused}, scrollTop ${st}`);
  L.done(5);
});
