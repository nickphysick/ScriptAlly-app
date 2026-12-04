/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Responses v16 (design-refs/responses-v16/responses-v16.html) — the locks on the rendered page, over rs15's book
 * (seedRs15.mjs, written in beforeAll and removed in afterAll).
 *
 *   R1  the carousel is QcCard173, never QcCard154; a your-move card first; 372 wide
 *   R2  the band's background is `bandBackground(status)` for an offer, a partial asked, a full asked and an R&R (the
 *       stripes); the label is the status's words
 *   R3  the button says what the list row says (`nextCell172`) and opens its card journey; the card elsewhere opens the panel, the
 *       desk dimmed; Enter on the card opens it; the button is its own tab stop; a waiting card has words and no button
 *       (v16.1) each of the three openers — a carousel card, In their words' Open the card, a collection row — opens the
 *       standard query card with its tabs, the desk dimmed; the opener is shown selected; Esc closes it; focus returns
 *   R4  "4 need you · 7 in all", its figures Special Elite 17 in ink; no one waiting: "{m} in all"
 *   R5  Nothing back yet: QcCard173, nothing focusable, wholly inside its box, three boxes of one height
 *   R6  the collection: the heading row #eceae6, the heads in order, a count chip on each month, a seal and four steps
 *       a row, the furthest the current one
 *   R7  at 1280 How long is hidden and Got as far as shown; no sideways overflow at any width
 *   R8  the Queries list is the base's: each row's DOM, and the list's pixels at 1512 (reports/responses-v16/r8-base,
 *       captured on the base each merge left, before the lift; the pixels and the dates are compared on the day they were captured, since the fixture's
 *       dates move with the day: `RS16_BASE=1` re-captures)
 *
 *   R9  RspPanel is gone: nothing with its root's attribute on the route (each opener pressed), and no import in src/
 *   R10 the card's button opens the standard card journey (as cardJourneysDoors reads the Dashboard's), and nothing is
 *       written: leaving it closes it and focus comes back
 *   R11 ?answer={id} opens the standard card once, the URL loses it by replacement; an id that is no query opens nothing
 *   R12 the card's Next button computes the list row's styles for the same query, at rest and hovered
 *
 * ⚠️ EMULATOR ONLY (`npm run e2e:emu -- tests/e2e/rs16.measure.ts --project=measure`). `RS16_MUTATE=<lock>` (or ALL)
 *    applies that lock's named break in the page. Proofs: reports/responses-v16/mutation-proofs.txt.
 * ⚠️ EVERY POPULATION IS PROVED NON-ZERO FIRST, and every figure expected is the app's own function's, read in node.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { bandBackground } from "../../src/lib/stageColours";
import { openRoute, visiblePage } from "./measure";
import { openQc } from "./nb1Lib";

const DIR = "reports/responses-v16";
const MUT = process.env.RS16_MUTATE ?? "";
const ONLY = (process.env.RS16_ONLY ?? "").split(",").filter(Boolean);
const run = (lock: string) => !ONLY.length || ONLY.includes(lock);
const muted = (lock: string) => MUT === lock || MUT === "ALL";

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: unknown = "") { this.rows.push({ where, ok: !!ok, detail: typeof detail === "string" ? detail : JSON.stringify(detail) }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${MUT ? `mut-` : ""}${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok).slice(0, 30)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail.slice(0, 400)}`);
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect(this.rows.filter((r) => !r.ok).map((r) => r.where)).toEqual([]);
  }
}

/* one named break per lock */
const obs = (body: string) => `(() => { const put = () => { ${body} }; new MutationObserver(put).observe(document.documentElement, { subtree: true, childList: true, characterData: true }); put(); })()`;
const MUTATIONS: Record<string, { css?: string; js?: string }> = {
  /* the last card moved to the front: a waiting one leads */
  R1: { js: obs(`const t = document.querySelector('[data-rsp15="track"]'); if (t && t.children.length > 3 && !t.dataset.mut) { t.dataset.mut = '1'; t.prepend(t.lastElementChild); }`) },
  /* every band flat Full requested */
  R2: { css: `[data-qc173="band"] { background: #d3deea !important; }` },
  /* the button's press never arrives */
  R3: { js: `document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('[data-qc173="act"]')) e.stopPropagation(); }, true);` },
  /* once a card has opened, nothing on the page can be given focus by code */
  R3B: { js: `const f = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (document.querySelector('[data-side-panel][data-qp="panel"]')) window.__rs16seen = 1; if (window.__rs16seen && this.closest('[data-rsp="page"]')) return; return f.call(this, o); };` },
  /* the old panel's element back on the page */
  R9: { js: obs(`if (document.querySelector('[data-rsp="page"]') && !document.querySelector('[data-rsn]')) { const d = document.createElement('div'); d.setAttribute('data-rsn', 'panel'); document.body.append(d); }`) },
  /* the button's press never arrives */
  R10: { js: `document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('[data-qc173="act"]')) e.stopPropagation(); }, true);` },
  /* replaceState refused: the parameter stays */
  R11: { js: `const rs = history.replaceState.bind(history); history.replaceState = (a, b, u) => rs(a, b, /answer=/.test(location.href) && u && !/answer=/.test(String(u)) ? location.href : u);` },
  /* the card's outline in another navy */
  R12: { css: `.qc173 .qr170-act { box-shadow: inset 0 0 0 1.5px #334763 !important; }` },
  /* one fewer waiting on the writer */
  R4: { js: obs(`const b = document.querySelector('[data-rsp15="read-on-line"] b'); if (b && !b.dataset.mut) { b.dataset.mut = '1'; b.textContent = '3'; }`) },
  /* the example at full size: it overruns its box */
  R5: { css: `.rsp15 .rsp15-ex .qc173.qc173 { transform: none !important; }` },
  /* the heading row in Queries' blush */
  R6: { css: `.rsp15 .rsp15-rch { background: #e8bdb4 !important; }` },
  /* the steps dropped in place of How long */
  R7: { css: `.rsp15 .rsp15-rcr > :nth-child(5) { display: none !important; } .rsp15 .rsp15-rcr > :nth-child(4) { display: block !important; }` },
  /* the list's nodes a pixel larger */
  R8: { css: `.qr170-sn { width: 33px !important; }` },
};

/* ⚠️ given a timeout: an in-test seed blocks Playwright's own */
const seed = (...args: string[]) => execFileSync("node", ["tests/e2e/seedRs15.mjs", ...args], { stdio: "inherit", timeout: 240_000 });
test.beforeAll(() => { test.setTimeout(300_000); seed(); });
test.afterAll(() => { test.setTimeout(300_000); seed("--clean"); });

const MS = { full: "rs15-ms-full", early: "rs15-ms-early", none: "rs15-ms-none", asks: "rs15-ms-asks" } as const;
const SZ = { width: 1512, height: 900 };
async function mutate(page: Page, lock: string, when: "init" | "page") {
  const m = muted(lock) ? MUTATIONS[lock] ?? null : null;
  if (when === "init" && m?.js) await page.addInitScript(`(() => { const run = () => { ${m.js} }; if (document.body) run(); else document.addEventListener("DOMContentLoaded", run); })()`);
  if (when === "page" && m?.css) await page.addStyleTag({ content: m.css });
}
async function open(page: Page, ms: string, size: { width: number; height: number }, lock: string) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); } catch { /* */ } }, ms);
  await mutate(page, lock, "init");
  await openRoute(page, "/queries/responses", size);
  await mutate(page, lock, "page");
  await page.locator('[data-rsp="page"][data-rsp15-state]:not([data-rsp15-state="loading"])').first().waitFor({ timeout: 20_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(900);
}
const ev = <T,>(page: Page, js: string): Promise<T> => page.evaluate(js) as Promise<T>;
const count = (page: Page, sel: string) => ev<number>(page, `document.querySelectorAll('${sel}').length`);
const text = (page: Page, sel: string) => ev<string | null>(page, `(() => { const e = document.querySelector('${sel}'); return e ? e.textContent.replace(/[ \\n]+/g, ' ').trim() : null; })()`);
const CARD = '[data-rsp15="track"] > [data-qc173="card"]';
/** the standard query card as the page shows it: its root (QueryPanelHost), its tabs, the dim, and where it came from */
const cardOpen = (page: Page) => ev<{ ids: string[]; from: string | null; tabs: string[]; dim: number; old: number; w: number; agent: string | null }>(page, `(() => { const p = [...document.querySelectorAll('[data-side-panel][data-qp="panel"]')]; const t = p[0]; const s = document.querySelector('[data-side-scrim][data-on]'); return { ids: p.map((x) => x.dataset.qpId), from: t ? t.dataset.qpFrom : null, w: t ? t.getBoundingClientRect().width : 0, tabs: t ? [...t.querySelectorAll('[role="tab"]')].filter((x) => x.getClientRects().length).map((x) => x.dataset.tab || x.textContent) : [], dim: s ? parseFloat(getComputedStyle(s).opacity) : 0, old: document.querySelectorAll('[data-rsn], .rsp5-layer').length, agent: t ? (t.querySelector('.qcv-open-nm') || {}).textContent || null : null }; })()`);
const DOORS: [string, string, string][] = [
  ["carousel card", CARD, '[data-qc173="band"]'],
  ["Open the card", '[data-rsp15="open-card"]', ""],
  ["collection row", '[data-rsp15="row"]', ""],
];
/** press an opener (the third row, the second card: not the first of anything), and say whose query it was */
async function pressDoor(page: Page, door: string, sel: string, inner: string): Promise<string | null> {
  const el = page.locator(sel).nth(door === "Open the card" ? 0 : 1);
  await el.scrollIntoViewIfNeeded();
  const id = door === "Open the card" ? await page.locator('[data-rsp15="words-note"]').getAttribute("data-id") : await el.getAttribute("data-id");
  if (inner) await el.locator(inner).click({ position: { x: 120, y: 30 } }); else await el.click();
  await page.waitForTimeout(1200);
  return id;
}
/** how the browser writes a CSS background: both sides are read through one element */
const bgOf = (page: Page, css: string) => ev<{ color: string; image: string }>(page, `(() => { const d = document.createElement('div'); d.style.background = ${JSON.stringify(css)}; document.body.append(d); const c = getComputedStyle(d); const o = { color: c.backgroundColor, image: c.backgroundImage }; d.remove(); return o; })()`);

/* the words, as the app already words them (lib/nextCell172, lib/qc153): the seed's seven, by agent */
const WANT: Record<string, { status: string; label: string; next: string; line: RegExp; button: boolean }> = {
  "Clara Beaumont": { status: "Partial Requested", label: "Partial requested", next: "Send your partial", line: /^asked 5 days ago$/, button: true },
  "Tom Ellery": { status: "Offer", label: "Offer", next: "Answer the offer", line: /^received [0-9]+ [A-Z][a-z]{2}$/, button: true },
  "Jonathan Marsh": { status: "Full Requested", label: "Full requested", next: "Send your full", line: /^asked 10 days ago$/, button: true },
  "Daniel O’Rourke": { status: "Revise & Resubmit", label: "Revise & resubmit", next: "Send your revision", line: /^asked /, button: true },
};

if (run("R1")) test("R1 · the carousel is QcCard173, your move first, 372 wide", async ({ page }) => {
  const L = new Ledger("R1");
  for (const size of [SZ, { width: 1280, height: 800 }]) {
    await open(page, MS.full, size, "R1");
    const c = await ev<{ name: string; court: string; w: number; act: boolean }[]>(page, `[...document.querySelectorAll('${CARD}')].map((x) => ({ name: x.querySelector('[data-qc173="name"]').textContent, court: x.dataset.court, w: x.getBoundingClientRect().width, act: !!x.querySelector('[data-qc173="act"]') }))`);
    L.check(`${size.width} population: 7 cards`, c.length === 7, c);
    L.check(`${size.width} no QcCard154 in the carousel`, (await count(page, '[data-rsp15="track"] [data-qc154="card"]')) === 0);
    L.check(`${size.width} the first card is a your-move one`, c.length > 0 && c[0].name === "Clara Beaumont" && c[0].court === "you" && c[0].act, c[0]);
    L.check(`${size.width} every card 372 wide`, c.length > 0 && c.every((x) => Math.abs(x.w - 372) < 0.6), c.map((x) => x.w));
    const step = await ev<number>(page, `(() => { const k = document.querySelectorAll('${CARD}'); return k[1].getBoundingClientRect().left - k[0].getBoundingClientRect().left; })()`);
    L.check(`${size.width} 14 between cards`, Math.abs(step - 386) < 0.6, step);
  }
  await page.locator('[data-rsp15="next"]').click();
  await page.waitForTimeout(900);
  const x = await ev<number>(page, `document.querySelector('[data-rsp15="track"]').scrollLeft`);
  L.check("the arrow moves one card (386)", Math.abs(x - 386) < 30, x);
  L.done(11);
});

if (run("R2")) test("R2 · the band is the status's, the label its words", async ({ page }) => {
  const L = new Ledger("R2");
  await open(page, MS.full, SZ, "R2");
  const c = await ev<{ name: string; status: string; label: string; color: string; image: string; labTop: number; frameTop: number; labH: number; labFont: string }[]>(page, `[...document.querySelectorAll('${CARD}')].map((x) => { const b = x.querySelector('[data-qc173="band"]'), l = x.querySelector('[data-qc173="label"]'), s = getComputedStyle(b), r = l.getBoundingClientRect(); return { name: x.querySelector('[data-qc173="name"]').textContent, status: x.dataset.status, label: l.textContent, color: s.backgroundColor, image: s.backgroundImage, labTop: r.top, labH: r.height, frameTop: x.querySelector('.qc173-in').getBoundingClientRect().top, labFont: getComputedStyle(l).fontFamily + ' ' + getComputedStyle(l).fontSize }; })`);
  L.check("population: 7 cards", c.length === 7, String(c.length));
  for (const [name, w] of Object.entries(WANT)) {
    const x = c.find((k) => k.name === name);
    const want = await bgOf(page, bandBackground(w.status));
    L.check(`${name}: ${w.status}`, x?.status === w.status, x);
    L.check(`${name}: the band is bandBackground(${w.status})`, x?.color === want.color && x?.image === want.image, { got: [x?.color, x?.image], want });
    L.check(`${name}: the label`, x?.label === w.label, x?.label);
  }
  const rr = c.find((k) => k.status === "Revise & Resubmit");
  L.check("R&R's band is striped, and only R&R's", /repeating-linear-gradient/.test(rr?.image ?? "") && c.filter((k) => k.status !== "Revise & Resubmit").every((k) => k.image === "none"), c.map((k) => [k.status, k.image.slice(0, 20)]));
  L.check("the label sits on the frame's top edge, 22 high, Special Elite 13", c.length > 0 && c.every((k) => Math.abs(k.labTop + 11 - k.frameTop) < 0.6 && Math.abs(k.labH - 22) < 0.6 && /Special Elite.* 13px$/.test(k.labFont)), c[0]);
  L.done(15);
});

if (run("R3")) test("R3 · the button runs the row's journey; the card opens the panel", async ({ page }) => {
  test.setTimeout(300_000);
  const L = new Ledger("R3");
  await open(page, MS.full, SZ, "R3");
  const c = await ev<{ name: string; act: string | null; wait: string | null; line: string | null; stops: number; y: boolean }[]>(page, `[...document.querySelectorAll('${CARD}')].map((x) => ({ name: x.querySelector('[data-qc173="name"]').textContent, act: x.querySelector('[data-qc173="act"]')?.firstChild.textContent ?? null, wait: x.querySelector('.qr170-wait')?.textContent ?? null, line: x.querySelector('[data-qc173="next"] em')?.textContent ?? null, stops: x.querySelector('[data-qc173="act"]')?.tabIndex ?? -1, y: x.tabIndex === 0 }))`);
  L.check("population: 7 cards", c.length === 7, c);
  for (const [name, w] of Object.entries(WANT)) {
    const x = c.find((k) => k.name === name);
    L.check(`${name}: "${w.next}"`, x?.act === w.next, x);
    L.check(`${name}: its reason`, w.line.test(x?.line ?? ""), x?.line);
    L.check(`${name}: the card and its button are tab stops`, x?.y && x?.stops === 0, x);
  }
  const waiting = c.filter((k) => !WANT[k.name]);
  L.check("population: three already have the writer's pages", waiting.length === 3, waiting);
  /* the sent ones: the date they reply by, or (past it) the row's own Nudge — never a send */
  L.check("a waiting card: plain words and no button", waiting.filter((k) => k.wait).length > 0 && waiting.filter((k) => k.wait).every((k) => k.act === null && /^(Expect reply by|Reply was due) [0-9]+ [A-Z][a-z]{2}/.test(k.wait ?? "")), waiting);
  L.check("every sent card reads its own next move", waiting.every((k) => (k.act === null) !== (k.wait === null)), waiting);
  /* ⚠️ the card may never contradict the Queries list: the same seven, read off the list's own Next cell */
  const mine = await ev<Record<string, string>>(page, `Object.fromEntries([...document.querySelectorAll('${CARD}')].map((x) => [x.dataset.id, (x.querySelector('[data-qc173="act"]')?.firstChild ?? x.querySelector('.qr170-wait')).textContent + ' | ' + (x.querySelector('[data-qc173="next"] em')?.textContent ?? '')]))`);
  await openQc(page, { width: 1512, height: 982 }, { group: "attention" });
  const V = await visiblePage(page);
  const theirs = await page.evaluate(([v, ids]) => Object.fromEntries((ids as string[]).map((id) => { const n = document.querySelector(`${v}[data-qc172='row'][data-id='${id}'] .qr170-n`); return [id, n ? `${(n.querySelector(".qr170-act")?.firstChild ?? n.querySelector("b"))?.textContent} | ${n.querySelector("em")?.textContent ?? ""}` : null]; })), [V, Object.keys(mine)] as const);
  for (const [id, words] of Object.entries(mine)) L.check(`${id}: the list row's words`, theirs[id] === words, [words, theirs[id]]);
  /* the button: the card journey of the row's mode */
  for (const [name, kind] of [["Clara Beaumont", "send"], ["Tom Ellery", "offer"]] as const) {
    await open(page, MS.full, SZ, "R3");
    await page.locator(CARD).filter({ hasText: name }).locator('[data-qc173="act"]').click();
    await page.waitForTimeout(1500);
    const got = await ev<string | null>(page, `(() => { const j = [...document.querySelectorAll('[data-cj="root"]')].find((e) => e.getBoundingClientRect().width > 1); return j ? j.dataset.kind + '|' + (j.textContent.includes(${JSON.stringify(name.split(" ")[0])}) ? 'named' : '') : null; })()`);
    L.check(`${name}: the button opens its card journey (${kind})`, !!got && got === `${kind}|named`, got);
  }
  /* the card by the keyboard */
  for (const how of ["Enter", "Space"] as const) {
    await open(page, MS.full, SZ, "R3-open");
    const el = page.locator(CARD).first();
    await el.scrollIntoViewIfNeeded();
    const id = await el.getAttribute("data-id");
    await el.focus(); await page.keyboard.press(how);
    await page.waitForTimeout(900);
    const c = await cardOpen(page);
    L.check(`${how}: the standard card, on this query`, c.ids.length === 1 && c.ids[0] === id, c);
  }
  L.done(27);
});

if (run("R3B")) test("R3B · each of the three openers opens the standard query card; selected; Esc closes it; focus returns", async ({ page }) => {
  test.setTimeout(300_000);
  const L = new Ledger("R3B");
  for (const [door, sel, inner] of DOORS) {
    await open(page, MS.full, SZ, "R3B");
    const id = await pressDoor(page, door, sel, inner);
    const c = await cardOpen(page);
    L.check(`${door}: the standard card, on this query`, !!id && c.ids.length === 1 && c.ids[0] === id && c.w > 300, c);
    L.check(`${door}: its tabs`, c.tabs.length >= 3, c.tabs);
    L.check(`${door}: the desk dimmed`, c.dim > 0.2, c.dim);
    L.check(`${door}: nothing writes ?answer=`, !/answer=/.test(page.url()), page.url());
    const sold = await ev<number>(page, `[...document.querySelectorAll('[data-rsp="page"] .is-sel[data-id="${id}"], [data-rsp="page"] .is-sel [data-id="${id}"]')].length`);
    if (door !== "Open the card") L.check(`${door}: shown selected while the card is open`, sold >= 1, sold);
    if (process.env.RS16_SHOTS === "1") { mkdirSync(`${DIR}/shots-v161`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots-v161/${door.replace(/ /g, "-").toLowerCase()}-1512.png` }); }
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1200);
    const shut = await cardOpen(page);
    L.check(`${door}: Esc closes it`, shut.ids.length === 0, shut);
    L.check(`${door}: nothing is selected`, (await count(page, '[data-rsp="page"] .is-sel')) === 0);
    const at = await ev<string>(page, `(() => { const a = document.activeElement; const r = a && a.closest('[data-rsp15="row"], [data-qc173="card"], [data-rsp15="open-card"]'); return r ? (r.dataset.rsp15 || r.dataset.qc173) + '|' + (r.dataset.id || r.closest('[data-id]')?.dataset.id) : String(a && a.tagName); })()`);
    const want = door === "carousel card" ? `card|${id}` : door === "collection row" ? `row|${id}` : `open-card|${id}`;
    L.check(`${door}: focus returns to it`, at === want, [at, want]);
  }
  /* ⚠️ a note whose query also has a carousel card: focus comes back to the note, never to that card */
  await open(page, MS.full, SZ, "R3B");
  await page.locator('[data-rsp15="words-agent"]').nth(2).click();
  await page.waitForTimeout(300);
  const id = await page.locator('[data-rsp15="words-note"]').getAttribute("data-id");
  L.check("population: that note's query has a carousel card", (await page.locator(`${CARD}[data-id="${id}"]`).count()) === 1, String(id));
  await page.locator('[data-rsp15="open-card"]').click();
  await page.waitForTimeout(1200);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);
  L.check("a note that also has a card: focus returns to the note", (await ev<string>(page, `document.activeElement?.dataset.rsp15 ?? document.activeElement?.id ?? ''`)) === "open-card", await ev<string>(page, `document.activeElement?.outerHTML.slice(0, 80) ?? ''`));
  L.done(25);
});

if (run("R9")) test("R9 · RspPanel is gone", async ({ page }) => {
  const L = new Ledger("R9");
  for (const [door, sel, inner] of DOORS) {
    await open(page, MS.full, SZ, "R9");
    await pressDoor(page, door, sel, inner);
    const c = await cardOpen(page);
    L.check(`${door}: population: a card opened`, c.ids.length === 1, c);
    L.check(`${door}: nothing of the old panel`, c.old === 0, String(c.old));
  }
  let hits = "";
  try { hits = execFileSync("git", ["grep", "-lE", "RspPanel[\"']|<RspPanel|data-rsn=|rsp5-layer", "--", "src"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch (e) { if ((e as { status?: number }).status !== 1) throw e; }
  L.check("population: the sources were read", existsSync("src/components/responses/ResponsesPage.tsx") && !existsSync("src/components/responses/RspPanel.tsx"));
  L.check("no import of it in src/", hits === "", hits);
  /* (git grep exits 1 when nothing matches) */
  L.done(8);
});

if (run("R10")) test("R10 · the card's button opens the standard card journey", async ({ page }) => {
  test.setTimeout(240_000);
  const L = new Ledger("R10");
  for (const [name, kind] of [["Clara Beaumont", "send"], ["Tom Ellery", "offer"], ["Jonathan Marsh", "send"], ["Daniel O’Rourke", "send"]] as const) {
    await open(page, MS.full, SZ, "R10");
    const card = page.locator(CARD).filter({ hasText: name });
    await card.scrollIntoViewIfNeeded();
    await card.locator('[data-qc173="act"]').click();
    await page.waitForTimeout(1500);
    const j = await ev<{ kind: string | null; host: string | null; named: boolean; drawer: number; old: number }>(page, `(() => { const r = [...document.querySelectorAll('[data-cj="root"]')].filter((e) => e.getBoundingClientRect().width > 1); return { kind: r.length === 1 ? r[0].dataset.kind : null, host: r[0]?.closest('[data-side-panel]')?.dataset.rar ?? null, named: !!r[0] && r[0].textContent.includes(${JSON.stringify(name.split(" ")[0])}), drawer: document.querySelectorAll('[data-qad-drawer]').length, old: document.querySelectorAll('[data-rsn]').length }; })()`);
    L.check(`${name}: the standard journey (${kind}), in the standard host, about this agent`, j.kind === kind && j.host === "panel" && j.named, j);
    L.check(`${name}: no drawer, no old panel`, j.drawer === 0 && j.old === 0, j);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1200);
    L.check(`${name}: Esc leaves it, with nothing said`, (await count(page, '[data-cj="root"]')) === 0);
    const at = await ev<string>(page, `document.activeElement?.closest('[data-qc173="card"]')?.dataset.id ?? String(document.activeElement?.tagName)`);
    L.check(`${name}: focus comes back to the card`, at === (await card.getAttribute("data-id")), at);
  }
  L.done(16);
});

if (run("R11")) test("R11 · an old ?answer= link opens the standard card once, and the URL loses it", async ({ page }) => {
  const L = new Ledger("R11");
  const at = async (id: string) => {
    await page.addInitScript((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* */ } }, MS.full);
    await mutate(page, "R11", "init");
    await openRoute(page, `/queries/responses?answer=${id}`, SZ);
    await page.locator('[data-rsp="page"][data-rsp15-state="full"]').first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(2500);
  };
  const id = "rs15-q-full-mei-tanaka";
  await at(id);
  const len0 = await ev<number>(page, `history.length`);
  const c = await cardOpen(page);
  L.check("the standard card, on that query", c.ids.length === 1 && c.ids[0] === id && c.tabs.length >= 3, c);
  L.check("the URL no longer carries it", /queries\/responses/.test(page.url()) && !/answer/.test(page.url()), page.url());
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1500);
  L.check("closed, it stays closed (once)", (await cardOpen(page)).ids.length === 0);
  L.check("replaced, not pushed", (await ev<number>(page, `history.length`)) === len0);
  await page.reload();
  await page.locator('[data-rsp="page"][data-rsp15-state="full"]').first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(2000);
  L.check("a reload opens nothing", (await cardOpen(page)).ids.length === 0);
  await at("no-such-query");
  L.check("an id that is no query: nothing opens, and the URL is clean", (await cardOpen(page)).ids.length === 0 && !/answer/.test(page.url()), page.url());
  L.done(6);
});

if (run("R12")) test("R12 · the card's Next button is the list row's", async ({ page }) => {
  const L = new Ledger("R12");
  const PROPS = ["backgroundColor", "boxShadow", "borderRadius", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "display", "flexDirection", "alignItems", "rowGap", "textAlign", "cursor", "fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight", "color", "maxWidth", "textWrap", "whiteSpace", "transitionDuration", "outlineStyle", "outlineWidth", "outlineColor"];
  const read = (sel: string) => ev<Record<string, string[]> | null>(page, `(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return null; const P = ${JSON.stringify(PROPS)}; const g = (e) => { const c = getComputedStyle(e); return P.map((k) => k + ': ' + c[k]); }; const em = b.parentElement.querySelector(':scope > em'); return { cls: [b.className, b.tagName], button: g(b), arrow: g(b.querySelector('span')), line: em ? g(em) : [] }; })()`);
  for (const size of [SZ, { width: 1280, height: 800 }]) {
    await open(page, MS.full, size, "R12");
    const ids = await ev<string[]>(page, `[...document.querySelectorAll('${CARD}')].filter((x) => x.querySelector('[data-qc173="act"]')).map((x) => x.dataset.id)`);
    L.check(`${size.width} population: four cards with a button`, ids.length === 4, ids);
    const mine: Record<string, unknown> = {};
    for (const id of ids) {
      const sel = `${CARD}[data-id="${id}"] [data-qc173="act"]`;
      await page.mouse.move(5, 5); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await page.waitForTimeout(200);
      const rest = await read(sel);
      await page.locator(sel).hover(); await page.waitForTimeout(250);
      const hover = await read(sel);
      await page.mouse.move(5, 5); await page.locator(sel).focus(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); await page.waitForTimeout(150);
      mine[id] = { rest, hover, focus: await read(sel) };
    }
    await openQc(page, size, { group: "attention" });
    const V = await visiblePage(page);
    for (const id of ids) {
      const sel = `${V}[data-qc172='row'][data-id='${id}'] button.qr170-act`;
      await page.mouse.move(5, 5); await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await page.waitForTimeout(200);
      const rest = await read(sel);
      await page.locator(sel).hover(); await page.waitForTimeout(250);
      const hover = await read(sel);
      await page.mouse.move(5, 5); await page.locator(sel).focus(); await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Tab"); await page.waitForTimeout(150);
      const theirs: Record<string, unknown> = { rest, hover, focus: await read(sel) };
      for (const st of ["rest", "hover", "focus"]) L.check(`${size.width} ${id}: the same styles (${st})`, !!rest && JSON.stringify((mine[id] as Record<string, unknown>)[st]) === JSON.stringify(theirs[st]), [(mine[id] as Record<string, unknown>)[st], theirs[st]]);
    }
  }
  L.done(26);
});

if (run("R4")) test("R4 · 4 need you · 7 in all", async ({ page }) => {
  const L = new Ledger("R4");
  await open(page, MS.full, SZ, "R4");
  L.check("the line", (await text(page, '[data-rsp15="read-on-line"]')) === "4 need you · 7 in all", await text(page, '[data-rsp15="read-on-line"]'));
  const f = await ev<string[]>(page, `[...document.querySelectorAll('[data-rsp15="read-on-line"] b')].map((b) => { const c = getComputedStyle(b); return c.fontFamily.split(',')[0] + ' ' + c.fontSize + ' ' + c.fontStyle + ' ' + c.color; })`);
  L.check("its figures: Special Elite 17, upright, ink", f.length === 2 && f.every((x) => x === '"Special Elite" 17px normal rgb(28, 19, 15)'), f);
  await open(page, MS.asks, SZ, "R4");
  L.check("two asked, both waiting", (await text(page, '[data-rsp15="read-on-line"]')) === "2 need you · 2 in all", await text(page, '[data-rsp15="read-on-line"]'));
  L.done(3);
});

if (run("R5")) test("R5 · Nothing back yet: the example card", async ({ page }) => {
  const L = new Ledger("R5");
  for (const size of [{ width: 1280, height: 800 }, SZ, { width: 1717, height: 960 }, { width: 1120, height: 800 }]) {
    await open(page, MS.none, size, "R5");
    const r = await ev<{ n: number; old: number; foc: number; scale: number; act: string; over: number[]; h: number[]; fth: number[]; ex: number[] } | null>(page, `(() => {
      const box = document.querySelector('[data-rsp15="feature"][data-k="requests"] .rsp15-ex'); const c = box && box.querySelector('[data-qc173="card"]'); if (!c) return null;
      const b = box.getBoundingClientRect(), k = c.getBoundingClientRect(), l = c.querySelector('[data-qc173="label"]').getBoundingClientRect(); const ex = box.querySelector('em').getBoundingClientRect();
      const all = [...document.querySelectorAll('.rsp15-ex')];
      return { n: box.querySelectorAll('[data-qc173="card"]').length, old: document.querySelectorAll('.rsp15-ex [data-qc154="card"]').length,
        foc: box.querySelectorAll('a[href], button, input, select, textarea, [tabindex], [role="button"], [contenteditable]').length, scale: k.width / c.offsetWidth, act: c.querySelector('.qr170-act').textContent.replace('→', '').trim(),
        over: [b.left - k.left, b.top - l.top, k.right - b.right, k.bottom - b.bottom], h: all.map((x) => x.getBoundingClientRect().height), fth: [...document.querySelectorAll('.rsp15-fth')].map((x) => x.getBoundingClientRect().top), ex: [ex.bottom - l.top, l.right - ex.left] }; })()`);
    L.check(`${size.width} population: the example is QcCard173, once`, r && r.n === 1 && r.old === 0, r ?? "none");
    if (!r) continue;
    L.check(`${size.width} nothing in it takes focus`, r.foc === 0, String(r.foc));
    L.check(`${size.width} at 0.8`, Math.abs(r.scale - 0.8) < 0.005, String(r.scale));
    L.check(`${size.width} wholly inside its box, label and all`, r.over.every((x) => x <= 0.5), r.over);
    L.check(`${size.width} three boxes of 304`, r.h.length === 3 && r.h.every((x) => Math.abs(x - 304) < 1.1), r.h);
    L.check(`${size.width} its next move, drawn`, r.act === "Send your partial", r.act);
    if (size.width >= 1200) L.check(`${size.width} the three headings line up`, Math.max(...r.fth) - Math.min(...r.fth) < 0.6, r.fth);
  }
  L.done(24);
});

if (run("R6")) test("R6 · the collection, built as the Queries list", async ({ page }) => {
  const L = new Ledger("R6");
  await open(page, MS.full, SZ, "R6");
  const h = await ev<{ bg: string; line: string; h: number; heads: string[]; font: string[]; arrows: string[] }>(page, `(() => { const e = document.querySelector('[data-rsp15="heads"]'), c = getComputedStyle(e), b = [...e.querySelectorAll('[data-rsp15="head"]')]; return { bg: c.backgroundColor, line: c.borderBottomColor, h: e.getBoundingClientRect().height, heads: b.map((x) => x.childNodes[0].textContent), font: b.map((x) => { const f = getComputedStyle(x); return f.fontFamily.split(',')[0] + ' ' + f.fontSize + ' ' + f.color; }), arrows: b.map((x) => getComputedStyle(x.querySelector('i')).opacity) }; })()`);
  L.check("the heading row: #eceae6", h.bg === "rgb(236, 234, 230)", h.bg);
  L.check("its line #dedbd5, at least 54 high", h.line === "rgb(222, 219, 213)" && h.h >= 53.5, [h.line, h.h]);
  L.check("the heads, in order", JSON.stringify(h.heads) === JSON.stringify(["Date", "Agent", "Answer", "How long", "Got as far as", "What they said"]), h.heads);
  L.check("Special Elite 16, ink", h.font.every((x) => x === '"Special Elite" 16px rgb(28, 19, 15)'), h.font);
  L.check("the arrow on the current one only", JSON.stringify(h.arrows) === JSON.stringify(["1", "0", "0", "0", "0", "0"]), h.arrows);
  const m = await ev<{ n: string; h: number; bg: string; font: string }[]>(page, `[...document.querySelectorAll('[data-rsp15="month"]')].map((x) => { const e = x.querySelector('[data-rsp15="month-count"]'), c = getComputedStyle(e); return { n: e.textContent, h: e.getBoundingClientRect().height, bg: c.backgroundColor, font: getComputedStyle(x.querySelector('span')).fontSize }; })`);
  L.check("population: months", m.length > 1, m);
  L.check("each month: its count chip (22 high, #f1efec), its name at 19", m.every((x) => /^[0-9]+$/.test(x.n) && Math.abs(x.h - 22) < 0.6 && x.bg === "rgb(241, 239, 236)" && x.font === "19px"), m);
  const rows = await ev<{ name: string; seal: number; steps: string[]; cur: number; word: string; badge: string; fill: string; node: number; dates: string[]; h: number; mono: number }[]>(page, `[...document.querySelectorAll('[data-rsp15="row"]')].map((r) => { const s = [...r.querySelectorAll('.qr170-sp')], k = s.findIndex((x) => x.classList.contains('is-cur')), n = s[k] && s[k].querySelector('.qr170-sn'); const seal = r.querySelector('.qr170-seal'); return { name: r.querySelector('.rsp15-who b').textContent, seal: seal ? seal.getBoundingClientRect().width : 0, mono: r.querySelectorAll('.rsp15-mono').length, steps: s.map((x) => x.className.replace('qr170-sp ', '')), cur: k, word: s[k] ? s[k].querySelector(':scope > b').textContent : '', badge: n ? n.querySelector('.qr170-arw').className : '', fill: n ? getComputedStyle(n).backgroundColor : '', node: n ? n.getBoundingClientRect().width : 0, dates: s.map((x) => x.querySelector(':scope > em').textContent), h: r.getBoundingClientRect().height }; })`);
  L.check("population: ten rows", rows.length === 10, String(rows.length));
  L.check("each: a 36px seal in place of the old mark", rows.every((r) => Math.abs(r.seal - 36) < 0.6 && r.mono === 0), rows.map((r) => r.seal));
  L.check("each: four steps, one current", rows.every((r) => r.steps.length === 4 && r.steps.filter((x) => x === "is-cur").length === 1), rows.map((r) => r.steps));
  L.check("each: the current step in the closed grey, badged as the end, 28px", rows.every((r) => r.fill === "rgb(236, 234, 230)" && /d-end/.test(r.badge) && Math.abs(r.node - 28) < 0.6), rows.map((r) => [r.fill, r.badge, r.node]));
  L.check("each: named as its step, and dated", rows.every((r) => r.word === ["Queried", "Partial", "Full", "Offer"][r.cur] && /^[0-9]+ [A-Z][a-z]{2}/.test(r.dates[r.cur])), rows.map((r) => [r.word, r.dates]));
  const by = (n: string) => rows.find((r) => r.name === n);
  L.check("Ben Okafor: as far as the full; the partial skipped, a dash", by("Ben Okafor")?.cur === 2 && by("Ben Okafor")?.steps[1] === "is-skip" && by("Ben Okafor")?.dates[1] === "–", by("Ben Okafor"));
  L.check("Rafael Costa: as far as the partial", by("Rafael Costa")?.cur === 1, by("Rafael Costa"));
  L.check("Eleanor Whitlock: the query", by("Eleanor Whitlock")?.cur === 0, by("Eleanor Whitlock"));
  L.check("rows at least 84 high", rows.every((r) => r.h >= 83.5), rows.map((r) => r.h));
  const fr = await ev<string[]>(page, `(() => { const o = document.querySelector('.rsp15-rcs'), i = document.querySelector('[data-rsp15="list"]'); const a = getComputedStyle(o), b = getComputedStyle(i); return [a.paddingTop, a.borderTopLeftRadius, b.borderTopColor, b.borderTopWidth, b.borderTopLeftRadius]; })()`);
  L.check("framed card A: 6 / 20 / #e3d5c9 1px / 13", JSON.stringify(fr) === JSON.stringify(["6px", "20px", "rgb(227, 213, 201)", "1px", "13px"]), fr);
  await page.locator('[data-rsp15="row"]').nth(2).hover();
  await page.waitForTimeout(500);
  const hov = await ev<string[]>(page, `(() => { const r = document.querySelectorAll('[data-rsp15="row"]')[2]; const e = getComputedStyle(r, '::before'); return [getComputedStyle(r).backgroundColor, e.width, e.backgroundColor, e.transform]; })()`);
  L.check("hover: #fbf9f6 and the navy edge drawn", hov[0] === "rgb(251, 249, 246)" && hov[1] === "3px" && hov[2] === "rgb(42, 58, 82)" && (hov[3] === "none" || hov[3] === "matrix(1, 0, 0, 1, 0, 0)"), hov);
  L.done(18);
});

if (run("R7")) test("R7 · below 1380 How long drops, the steps stay; no sideways overflow", async ({ page }) => {
  test.setTimeout(420_000);
  const L = new Ledger("R7");
  for (const size of [{ width: 1100, height: 800 }, { width: 1280, height: 800 }, SZ, { width: 1717, height: 960 }]) {
    await open(page, MS.full, size, "R7");
    await page.locator('[data-rsp15="show-all"]').click().catch(() => {});
    await page.waitForTimeout(300);
    const o = await ev<{ n: number; took: boolean[]; far: boolean[]; head: boolean[]; doc: number; vw: number; sc: number; scw: number; wide: string[]; cut: string[] }>(page, `(() => { const on = (e) => !!e && e.getBoundingClientRect().width > 1; const R = [...document.querySelectorAll('[data-rsp15="row"]')]; const s = [...document.querySelectorAll('.wpg-scroll')].find((x) => x.querySelector('[data-rsp="page"]')); const vw = document.documentElement.clientWidth; const list = document.querySelector('[data-rsp15="list"]').getBoundingClientRect();
      return { n: R.length, took: R.map((r) => on(r.querySelector('[data-rsp15="took"]'))), far: R.map((r) => on(r.querySelector('.qr170-steps'))), head: [on(document.querySelector('[data-rsp15="head"][data-k="took"]')), on(document.querySelector('[data-rsp15="head"][data-k="far"]'))], doc: document.documentElement.scrollWidth, vw, sc: s.scrollWidth, scw: s.clientWidth,
        wide: [...s.querySelectorAll('*')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > vw + 1 && !e.closest('[data-rsp15="track"]'); }).slice(0, 4).map((e) => e.className + ''),
        cut: [...list ? document.querySelectorAll('[data-rsp15="list"] [data-rsp15="row"] > *, [data-rsp15="head"]') : []].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > list.right + 0.5 || b.left < list.left - 0.5); }).slice(0, 4).map((e) => e.className + e.textContent.slice(0, 20)) }; })()`);
    L.check(`${size.width} population: 15 rows`, o.n === 15, String(o.n));
    const narrow = size.width < 1380;
    L.check(`${size.width} How long ${narrow ? "hidden" : "shown"}`, o.n > 0 && o.took.every((x) => x === !narrow) && o.head[0] === !narrow, [o.took[0], o.head[0]]);
    L.check(`${size.width} Got as far as shown`, o.n > 0 && o.far.every(Boolean) && o.head[1], [o.far[0], o.head[1]]);
    L.check(`${size.width} no sideways overflow`, o.doc <= o.vw + 1 && o.sc <= o.scw + 1 && o.wide.length === 0, o.wide);
    L.check(`${size.width} no cell outside the card`, o.cut.length === 0, o.cut);
    /* the empty page at the same width */
    await open(page, MS.none, size, "R7");
    const e = await ev<number[]>(page, `(() => { const s = [...document.querySelectorAll('.wpg-scroll')].find((x) => x.querySelector('[data-rsp="page"]')); return [document.documentElement.scrollWidth - document.documentElement.clientWidth, s.scrollWidth - s.clientWidth]; })()`);
    L.check(`${size.width} Nothing back yet: no sideways overflow`, e.every((x) => x <= 1), e);
  }
  /* 200% zoom at 1512 is a 756px viewport: the phone screen (ResponsesPhone, not this page's) */
  await page.setViewportSize({ width: 756, height: 450 });
  await page.goto("/queries/responses");
  await page.waitForTimeout(6000);
  const z = await ev<{ doc: number; vw: number }>(page, `({ doc: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth })`);
  L.check("200% zoom at 1512 (756): no sideways overflow", z.vw === 756 && z.doc <= z.vw + 1, z);
  L.done(25);
});

const BASE = `${DIR}/r8-base`;
/* the fixture's dates move with the day, so a DOM read on another day is compared without its dates and counts of time */
const undated = (s: string) => s.replace(/[0-9]+ (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( [0-9]{4})?/g, "DATE").replace(/[0-9]+ (days?|wks?|weeks?|months?)/g, "SPAN");
if (run("R8")) test("R8 · the Queries list is the base's: each row's DOM, and its pixels at 1512", async ({ page }) => {
  test.setTimeout(240_000);
  const L = new Ledger("R8");
  await page.addInitScript(() => localStorage.setItem("scriptally_active_manuscript_id", "rs15-ms-full"));
  await openQc(page, { width: 1512, height: 2400 }, { group: "attention" });
  await mutate(page, "R8", "page");
  const V = await visiblePage(page);
  await page.waitForTimeout(1500);
  const rows = await page.evaluate((v) => [...document.querySelectorAll(`${v}[data-qc172='row']`)].map((r) => r.outerHTML), V);
  const shot = await page.locator(`${V}.qc169-card`).first().screenshot();
  if (process.env.RS16_BASE === "1") {
    mkdirSync(BASE, { recursive: true });
    writeFileSync(`${BASE}/rows.json`, JSON.stringify({ day: new Date().toDateString(), rows }, null, 1));
    writeFileSync(`${BASE}/list-1512.png`, shot);
    return;
  }
  L.check("population: the base's capture", existsSync(`${BASE}/rows.json`) && rows.length > 20, String(rows.length));
  const base = JSON.parse(readFileSync(`${BASE}/rows.json`, "utf8")) as { day: string; rows: string[] };
  const sameDay = base.day === new Date().toDateString();
  const f = sameDay ? (s: string) => s : undated;
  L.check("the same rows", rows.length === base.rows.length, `${rows.length} vs ${base.rows.length}`);
  const bad = rows.map((r, k) => [f(r), f(base.rows[k] ?? "")]).filter(([a, b]) => a !== b);
  L.check(`each row's DOM${sameDay ? ", byte for byte" : " (dates aside)"}`, bad.length === 0, bad.slice(0, 1));
  if (sameDay) {
    const was = readFileSync(`${BASE}/list-1512.png`).toString("base64");
    const px = await page.evaluate(async ([a, b]) => {
      const load = (s: string) => new Promise<HTMLImageElement>((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = `data:image/png;base64,${s}`; });
      const [x, y] = [await load(a), await load(b)];
      if (x.width !== y.width || x.height !== y.height) return { diff: -1, n: 0, size: [x.width, x.height, y.width, y.height] };
      const d = (i: HTMLImageElement) => { const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const p = d(x), q = d(y); let diff = 0; const by: Record<string, number> = {};
      for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) { diff++; const at = k / 4, key = `${Math.floor((at % x.width) / 40) * 40},${Math.floor(Math.floor(at / x.width) / 40) * 40}`; by[key] = (by[key] ?? 0) + 1; }
      return { diff, where: Object.entries(by).slice(0, 12), n: p.length / 4, size: [x.width, x.height] };
    }, [was, shot.toString("base64")]);
    if (px.diff) writeFileSync(`${DIR}/ledger/r8-now.png`, shot);
    console.log("R8 pixels", JSON.stringify(px));
    L.check("population: pixels read", px.n > 100_000, px);
    L.check("no pixel of the list differs", px.diff === 0, px);
  } else console.log(`R8: the base was captured on ${base.day}; the pixels are not comparable today`);
  L.done(3);
});

/* ═════ the after screenshots (not a lock) ═════ */
if (run("SHOTS")) test("SHOTS · the report's screenshots", async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(`${DIR}/shots`, { recursive: true });
  for (const width of [1280, 1512]) {
    for (const [ms, name, sel] of [[MS.full, "carousel", '[data-rsp15="read-on"]'], [MS.full, "collection", '[data-rsp15="collection"]'], [MS.none, "nothing-back-yet", '[data-rsp15="features"]'], [MS.early, "early-days", '[data-rsp15="read-on"]']] as const) {
      await open(page, ms, { width, height: 2000 }, "SHOTS");
      await page.locator(sel).scrollIntoViewIfNeeded();
      await page.mouse.move(5, 5);
      await page.waitForTimeout(500);
      await page.locator(sel).screenshot({ path: `${DIR}/shots/${name}-${width}.png` });
    }
  }
});
