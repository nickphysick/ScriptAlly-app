/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169.1 (design-refs/query-card-v169-1/) — the locks, on the rendered page, over seedQc169. (The phone, P1, is
 * qc169Phone.measure.ts against the base build.)
 *   A1 no mark behind the thread · A2 no countdown (Thread lifecycle v2 L10: the reply date is the footer's alone, its icon
 *   the plain status glyph beside the wait bar) ·
 *   B1 a nudge settles the query and is in focus (thread v1), with its quote · B2 only the newest nudge is in focus · C1 the bare nib ·
 *   D1 notes ascending, opened at the newest · E1 gone quiet
 * QC1691_MUTATE=<lock> (a comma list or ALL) applies that lock's own break; the lock must go red. QC1691_ONLY=<locks>.
 * ⚠️ LAYOUT SIZES, NOT BOUNDING BOXES: the panel leans. The captures (Part F and the screens) are the "shots" case.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { openRoute } from "./measure";

const DIR = "reports/query-card-v169-1";
const MUT = (process.env.QC1691_MUTATE ?? "").split(",").filter(Boolean), ONLY = (process.env.QC1691_ONLY ?? "").split(",").filter(Boolean);
const on = (l: string) => !ONLY.length || ONLY.includes(l), mut = (l: string) => MUT.includes(l) || MUT.includes("ALL");
const VP = { width: 1440, height: 900 };
test.setTimeout(900_000);
test.beforeAll(() => { mkdirSync(`${DIR}/ledger`, { recursive: true }); mkdirSync(`${DIR}/captures`, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });
class Ledger {
  rows: { name: string; ok: boolean; got: string }[] = [];
  constructor(public id: string) {}
  check(name: string, ok: unknown, got: unknown) { const g = typeof got === "string" ? got : JSON.stringify(got); this.rows.push({ name, ok: !!ok, got: g }); console.log(`${this.id} ${ok ? "ok " : "RED"} ${name} — ${g.slice(0, 420)}`); }
  done(min: number) {
    writeFileSync(`${DIR}/ledger/${mut(this.id) ? "mutant-" : ""}${this.id}.json`, JSON.stringify(this.rows, null, 1));
    expect(this.rows.length, `${this.id}: readings`).toBeGreaterThanOrEqual(min);
    const bad = this.rows.filter((r) => !r.ok).map((r) => `${r.name} — ${r.got}`);
    if (mut(this.id)) expect(bad.length, `${this.id}: its break must turn it red`).toBeGreaterThan(0); else expect(bad).toEqual([]);
  }
}
const css = (page: Page, t: string) => page.addStyleTag({ content: t });
const start = async (page: Page, l: string, vp = VP) => { await page.addInitScript((m) => { (window as unknown as { __qc168mut?: string[] }).__qc168mut = m; }, mut(l) ? (l === "E1" ? ["169E1b"] : [`169${l}`]) : []); await openQc169(page, vp); };
const card = async (page: Page, k: string) => { expect(await openCard169(page, `q169-${k}`), k).toBe(true); await page.waitForTimeout(2800); };
const ALL = ["queried", "nudge1", "nudges", "quiet", "quiet1", "quiet2", "quietp", "partial", "psent", "full", "fsent", "offer", "told", "signed", "closed", "withdrew", "rr", "resub", "undated", "long", "nomats"];

test("A1 · no mark behind the thread", async ({ page }) => {
  test.skip(!on("A1")); const L = new Ledger("A1"); await start(page, "A1");
  for (const k of ALL) {
    await card(page, k);
    if (mut("A1")) await page.evaluate((c) => { const s = document.createElement("span"); s.className = "k169-wm"; s.textContent = "Day 28"; document.querySelector(`${c} [data-qc152='thread']`)!.append(s); }, CARD);
    const r = await page.evaluate((c) => { const th = document.querySelector<HTMLElement>(`${c} [data-qc152='thread']`)!; return { mark: document.querySelectorAll(`${c} .k169-wm, ${c} [data-k169='mark'], ${c} [data-k169='day'], ${c} .k169-arc`).length, day: /\bDay \d/.test(th.textContent ?? "") }; }, CARD);
    L.check(k, r.mark === 0 && !r.day, r);
  }
  L.done(21);
});

test("A2 · no countdown: the reply date is the footer's alone", async ({ page }) => {
  test.skip(!on("A2")); const L = new Ledger("A2"); await start(page, "A2");
  for (const k of ALL) {
    await card(page, k);
    const r = await page.evaluate((c) => { const e = document.querySelector<HTMLElement>(c)!, f = e.querySelector<HTMLElement>("[data-qc152='reply']"); return { cd: e.querySelectorAll("[data-k169='countdown'], .k169-cdn").length, said: ((e.querySelector<HTMLElement>("[data-qc152='thread']")?.textContent ?? "").match(/Reply expected/g) ?? []).length, bar: f?.querySelectorAll("[data-k169='wait']").length ?? 0, icon: f?.dataset.icon ?? null, ring: !!f?.querySelector(".qc152-fr"), foot: (f?.textContent ?? "").match(/Reply expected by/g)?.length ?? 0 }; }, CARD);
    if (k === "queried") L.check(`${k}: one wait bar, "Reply expected by" once, the status glyph beside it`, r.cd === 0 && r.said === 0 && r.bar === 1 && r.foot === 1 && r.icon === "stage" && !r.ring, r);
    else L.check(`${k}: no countdown in the thread`, r.cd === 0 && r.said === 0 && (r.bar === 0 || (r.icon === "stage" && !r.ring)), r);
  }
  for (const h of [760, 620, 560]) { await page.setViewportSize({ width: 1440, height: h }); await card(page, "queried"); L.check(`queried at ${h}: no countdown`, await page.evaluate((c) => document.querySelectorAll(`${c} [data-k169='countdown']`).length === 0, CARD), ""); }
  L.done(24);
});

const bubbles = (page: Page) => page.evaluate((c) => [...document.querySelectorAll<HTMLElement>(`${c} [data-qc152='thread'] > [data-qc152='msg']`)].map((m) => { const b = m.querySelector<HTMLElement>(":scope > .qc152-bx")!, s = getComputedStyle(b), q = m.querySelector<HTMLElement>("[data-k169='quote']"), i = m.querySelector<HTMLElement>(".k169-nqi"), qs = q ? getComputedStyle(q) : null; return { k: m.dataset.status ?? m.dataset.kind, big: m.classList.contains("k169-now"), lift: /5px 6px 0px/.test(s.boxShadow) /* Thread lifecycle v2 (L2): the live step's offset block */, rot: s.rotate, size: getComputedStyle(m.querySelector("[data-qc152='msg-title']")!).fontSize, fol: !!m.querySelector("[data-qc152='follows']"), marker: m.querySelector<HTMLElement>("[data-k169='marker']")?.dataset.dir ?? null, chips: !!m.querySelector("[data-qc152='chips']"),
  quote: q ? { t: q.querySelector(".k169-nqt")!.textContent, d: q.querySelector("[data-k169='quote-date']")?.textContent ?? null, bg: qs!.backgroundColor, bar: /3px 0px 0px 0px inset/.test(qs!.boxShadow), r: qs!.borderRadius, disc: i!.offsetWidth, one: q.offsetHeight < 44, above: q.offsetTop < m.querySelector<HTMLElement>(".qc152-bw")!.offsetTop } : null, stamp: m.querySelector("[data-qc152='msg-date']")?.textContent ?? null }; }), CARD);
test("B1 · a nudge settles the query, and is in focus with its quote", async ({ page }) => {
  test.skip(!on("B1")); const L = new Ledger("B1"); await start(page, "B1");
  await card(page, "queried");
  /* Query card thread v1 — "lifted" is now the step in focus: k169-now, tilted 1.2deg, the 19px title; Thread lifecycle v2: the offset block */
  const a = await bubbles(page); L.check("alone, the query is in focus", a.length === 1 && a[0].big && a[0].lift && a[0].rot === "1.2deg" && a[0].size === "19px", a);
  for (const k of ["nudge1", "nudgebare", "quiet1"]) {
    await card(page, k);
    const [q, n] = await bubbles(page);
    L.check(`${k}: the query is past, flat`, !q.big && !q.lift && q.rot === "none" && !q.quote, q);
    /* thread v1 (B3): no outbound marker on a thread bubble */
    L.check(`${k}: the nudge is in focus`, n.big && n.lift && n.rot === "1.2deg" && n.size === "19px" && n.marker === null && !n.fol && !n.chips, n);
    L.check(`${k}: it quotes the query`, !!n.quote && n.quote.t === (k === "nudgebare" ? "Your query" : "Your query · Query letter, synopsis, first 3 chapters") && n.quote.d === q.stamp && n.quote.bg === "rgb(248, 244, 237)" && n.quote.bar && n.quote.r === "8px" && n.quote.disc === 20 && n.quote.one && n.quote.above, n.quote ?? "none");
  }
  await card(page, "nudgerep");
  const r = await bubbles(page); L.check("a reply settles the nudge; the reply is in focus", !r[0].big && !r[1].big && !r[1].lift && !r[1].quote && !r[1].fol && r[2].k === "Partial Requested" && r[2].big && r[2].rot === "-1.2deg", r);
  L.done(11);
});
test("B2 · only the newest nudge is in focus", async ({ page }) => {
  test.skip(!on("B2")); const L = new Ledger("B2"); await start(page, "B2");
  for (const k of ["nudges", "quiet2"]) { await card(page, k); const r = await bubbles(page); L.check(k, JSON.stringify(r.map((x) => x.big && x.lift)) === "[false,false,true]" && JSON.stringify(r.map((x) => !!x.quote)) === "[false,false,true]" && r.every((x) => !x.fol), r); }
  await card(page, "long"); const b = page.locator(`${CARD} [data-qc152='fold']`); if (await b.count()) { await b.click(); await page.waitForTimeout(400); }
  const r = await bubbles(page); L.check("a long thread: the last nudge alone", r.filter((x) => x.big).length === 1 && r[r.length - 1].big && r.filter((x) => x.quote).length === 1, r.map((x) => [x.k, x.big]));
  L.done(3);
});

test("C1 · the bare nib", async ({ page }) => {
  test.skip(!on("C1")); const L = new Ledger("C1"); await start(page, "C1");
  const NIB = "M12 5.2C14.5 7.9", TR = "translate(12 11.3) scale(1.55) translate(-12 -11.3)";
  const nibs = (root: string) => page.evaluate(([root, NIB]) => [...document.querySelectorAll<SVGPathElement>(`${root} path`)].filter((p) => (p.getAttribute("d") ?? "").startsWith(NIB)).map((p) => ({ ring: !!p.ownerSVGElement!.querySelector("circle"), tr: p.getAttribute("transform"), rule: p.getAttribute("fill-rule"), w: +getComputedStyle(p.ownerSVGElement!).width.replace("px", ""), vis: p.ownerSVGElement!.getClientRects().length > 0 })), [root, NIB]);
  for (const k of ["offer", "told", "signed"]) {
    await card(page, k);
    if (mut("C1")) await page.evaluate((c) => document.querySelectorAll(`${c} svg`).forEach((s) => { if ([...s.querySelectorAll("path")].some((p) => (p.getAttribute("d") ?? "").startsWith("M12 5.2C"))) s.append(document.createElementNS("http://www.w3.org/2000/svg", "circle")); }), CARD);
    const n = await nibs(CARD);
    L.check(`${k}: no ring, the mock's transform`, n.length > 1 && n.every((x) => !x.ring && x.tr === TR), n);
    const s = await page.evaluate((c) => { const w = (q: string) => { const e = document.querySelector(`${c} ${q}`); return e ? +getComputedStyle(e).width.replace("px", "") : null; }; return { cap: w("[data-k169='capsule'] > span svg"), seal: w(".k169-offer.k169-live [data-k169='tile'] [data-qc152='glyph'] svg") /* Thread lifecycle v2: the live offer's nib in its tile */, foot: w("[data-qc152='foot-icon'] svg") }; }, CARD);
    /* Thread lifecycle v2: the offer's nib is 24 in the live offer's tile; settled (told, signed), no tile */
    L.check(`${k}: 24, ${k === "offer" ? "24" : "no tile"}, 20`, s.cap === 24 && (k === "offer" ? s.seal === 24 : s.seal === null) && s.foot === 20, s);
  }
  await card(page, "full");
  const f = await nibs(`${CARD} [data-qc164='track']`); L.check("a step not reached: the outline", f.length === 1 && !f[0].ring && f[0].rule === null && f[0].tr === TR, f);
  await page.locator(`${CARD} [data-qc149c='close']`).click(); await page.waitForTimeout(600);
  let min = 99;
  for (const [n, p] of [["the list", ""], ["Responses", "/queries/responses"], ["the Dashboard", "/dashboard"], ["the Contact list", "/agents"], ["To-do", "/todo"]] as const) { if (p) { await openRoute(page, p, VP); await page.waitForTimeout(2200); } const r = (await nibs("body")).filter((x) => x.vis); for (const x of r) min = Math.min(min, x.w); L.check(`${n}: no ring`, r.every((x) => !x.ring), `${r.length} nibs, smallest ${Math.min(99, ...r.map((x) => x.w))}`); if (n === "the Contact list" || n === "the list") await page.screenshot({ path: `${DIR}/captures/nib-${n.replace(/ /g, "-")}.png` }); }
  console.log(`smallest nib drawn on these pages: ${min}px`);
  L.done(12);
});

test("D1 · notes oldest first, opened at the newest", async ({ page }) => {
  test.skip(!on("D1")); const L = new Ledger("D1"); await start(page, "D1");
  for (const k of ["partial", "full", "offer", "rr"]) {
    await card(page, k); await page.locator(`${CARD} [data-tab='notes']`).click(); await page.waitForTimeout(500);
    if (mut("D1")) await css(page, ".k169 .nx-nl { flex-direction: column-reverse !important; }");
    const r = await page.evaluate((c) => { const ns = [...document.querySelectorAll<HTMLElement>(`${c} [data-qc158='note']`)], nc = document.querySelector<HTMLElement>(`${c} [data-qc158='compose']`)!, b = document.querySelector<HTMLElement>(`${c} [data-qc152='body']`)!; const all = [...document.querySelectorAll<HTMLElement>(`${c} .nx-nl > .nx-n`)]; const tops = all.map((n) => n.offsetTop); const last = all[all.length - 1]; const oy = (e: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = e; n && n !== b; n = n.offsetParent as HTMLElement | null) { if (n === b.offsetParent) break; y += n.offsetTop; } return y; };
      return { dates: ns.map((n) => n.querySelector(".k169-nd")?.textContent), asc: tops.every((t, i) => !i || t > tops[i - 1]), over: b.scrollHeight > b.clientHeight + 2, end: b.scrollHeight - b.clientHeight - b.scrollTop, gap: nc.getBoundingClientRect().top - last.getBoundingClientRect().bottom, oy: oy(last), n: all.length }; }, CARD);
    const ms = r.dates.map((d) => Date.parse(`${d} 2026`)); L.check(`${k}: ascending`, r.asc && ms.every((m, i) => !i || m >= ms[i - 1]), r);
    L.check(`${k}: the newest is above the box${r.over ? ", scrolled to" : ""}`, r.gap >= -8 && (!r.over || (r.end <= 2 && r.gap < 40)), r);
  }
  L.done(8);
});

test("E1 · gone quiet", async ({ page }) => {
  test.skip(!on("E1")); const L = new Ledger("E1"); await start(page, "E1");
  const bandOf = () => page.evaluate((c) => { const s = getComputedStyle(document.querySelector(`${c} [data-qc152='band']`)!); return [s.backgroundColor, s.backgroundImage]; }, CARD);
  await card(page, "queried"); const sand = await bandOf();
  L.check("a Queried track is not dotted, and has no z's", await page.evaluate((c) => !document.querySelector(`${c} [data-k169='zz']`) && getComputedStyle(document.querySelector(`${c} .k169-l`)!).backgroundImage === "none", CARD), "");
  for (const k of ["quiet", "quiet1", "quiet2", "quietp"]) {
    await card(page, k); await page.mouse.move(2, 2); await page.waitForTimeout(500);
    const band = await bandOf();
    L.check(`${k}: the strip is flat`, band[1] === "none" && (k === "quietp" ? band[0] === "rgb(235, 176, 174)" : band[0] === sand[0]), band);
    const r = await page.evaluate((c) => { const e = document.querySelector<HTMLElement>(c)!, z = e.querySelector<HTMLElement>("[data-k169='zz']"), f = e.querySelector<HTMLElement>("[data-qc152='reply']")!; return { word: e.querySelector("[data-qc152='band-word']")?.textContent, zz: z ? getComputedStyle(z).opacity : null, sizes: z ? [...z.children].map((i) => getComputedStyle(i).fontSize) : [], joins: [...e.querySelectorAll(".k169-l")].map((l) => getComputedStyle(l).backgroundImage), marker: e.querySelector<HTMLElement>("[data-k169='capsule'] [data-k169='marker']")?.dataset.dir ?? null,
      lead: f.querySelector("[data-qc152='reply-lead']")?.textContent, sub: f.querySelector("[data-qc152='reply-sub']")?.textContent, btns: [...f.querySelectorAll("button")].map((b) => `${b.textContent}:${b.classList.contains("nv") ? "navy" : "outline"}:${b.dataset.act}`), fits: f.scrollWidth <= f.clientWidth + 1 && [...f.querySelectorAll<HTMLElement>("b, span, button")].every((x) => x.scrollWidth <= x.clientWidth + 1), events: [...e.querySelectorAll("[data-qc152='thread'] > [data-qc152='msg']")].length, cd: !!e.querySelector("[data-k169='countdown']") }; }, CARD);
    const stamps = (await bubbles(page)).map((b) => b.stamp);
    L.check(`${k}: the capsule keeps its name and marker; z's hidden at rest`, r.word === (k === "quietp" ? "Partial sent" : "Queried") && r.marker === "out" && r.zz === "0" && r.sizes.join() === "11px,13px,15px", r);
    L.check(`${k}: the joins are navy dots`, r.joins.length === 3 && r.joins.every((j) => /repeating-linear-gradient/.test(j) && /rgb\(42, 58, 82\)/.test(j)), r.joins);
    L.check(`${k}: the footer`, r.lead === "Gone quiet" && r.sub === `No reply since ${stamps[stamps.length - 1]}` && JSON.stringify(r.btns) === JSON.stringify(["Heard back? Record it:outline:resp", `${k === "quiet" || k === "quietp" ? "Nudge" : "Nudge again"}:outline:nudge`, "Close the query:navy:close"]) && r.fits && !r.cd, r);
    if (mut("E1")) await css(page, ".k169 .k169-zz { opacity: 1 !important; }");
    await page.mouse.move(1100, 500); await page.waitForTimeout(600);
    L.check(`${k}: the z's show on hover`, await page.evaluate((c) => getComputedStyle(document.querySelector(`${c} [data-k169='zz']`)!).opacity === "1", CARD), "");
  }
  await page.setViewportSize({ width: 1366, height: 768 }); await card(page, "quiet2");
  L.check("1366: the footer fits", await page.evaluate((c) => { const f = document.querySelector<HTMLElement>(`${c} [data-qc152='reply']`)!; return f.scrollWidth <= f.clientWidth + 1 && [...f.querySelectorAll<HTMLElement>("b, span, button")].every((x) => x.scrollWidth <= x.clientWidth + 1); }, CARD), "");
  await page.setViewportSize(VP); await card(page, "quiet2");
  await page.locator(`${CARD} [data-qc152='reply'] [data-act='close']`).click(); await page.waitForTimeout(1200);
  L.check("Close the query opens its journey", await page.locator("[data-cj='root'][data-kind='close']").count(), await page.locator("[data-cj='root']").getAttribute("data-kind").catch(() => "none") ?? "none");
  await openRoute(page, "/queries?q=q169-quiet2", VP); await page.waitForTimeout(2500);
  await page.locator(`${CARD} [data-qc152='reply'] [data-act='nudge']`).click(); await page.waitForTimeout(1200);
  L.check("Nudge again opens its journey", (await page.locator(`${CARD} [data-qc1522='composer'], [data-cj='root'], .qad-root.is-open`).count()) > 0, "");
  await openRoute(page, "/queries?q=q169-quiet2", VP); await page.waitForTimeout(2500);
  await page.locator(`${CARD} [data-qc168='band-more']`).click(); await page.waitForTimeout(300);
  L.check("a late reply keeps its door (the ⋯)", await page.getByText("Greg replied").count(), "");
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.mouse.move(1100, 500); await page.waitForTimeout(400);
  L.check("reduced motion: the z's do not drift", await page.evaluate((c) => [...document.querySelectorAll(`${c} .k169-zz i`)].every((i) => getComputedStyle(i).animationName === "none"), CARD), "");
  L.done(26);
});

test("shots", async ({ page }) => {
  test.skip(!!MUT.length || !on("shots"));
  await start(page, "shots");
  const shot = async (n: string) => { const b = (await page.locator("[data-qp='panel']").first().boundingBox())!; await page.screenshot({ path: `${DIR}/captures/${n}.png`, clip: b }); };
  for (const [k, n] of [["queried", "1-queried-tracking"], ["nudge1", "2-nudged-tracking"], ["quiet1", "3-quiet-tracking"], ["partial", "4-partial-tracking"], ["offer", "5-offer-tracking"], ["closed", "6-closed-tracking"], ["nudges", "F-two-nudges"], ["nudgerep", "F-nudge-then-reply"], ["quiet", "F-quiet-never-nudged"], ["quiet2", "F-quiet-two-nudges"], ["nudgebare", "F-nudge-no-materials"], ["quietp", "F-quiet-partial-sent"], ["full", "full-tracking"]] as const) {
    await card(page, k); await page.mouse.move(2, 2); await page.waitForTimeout(400); await shot(n);
    if (k === "quiet1") { await page.mouse.move(1100, 500); await page.waitForTimeout(1500); await shot("3b-quiet-tracking-hover"); await page.mouse.move(2, 2); }
  }
  await card(page, "partial"); await page.locator(`${CARD} [data-tab='notes']`).click(); await page.mouse.move(2, 2); await page.waitForTimeout(500); await shot("4b-partial-notes-oldest-first");
  await card(page, "rr"); await page.locator(`${CARD} [data-tab='notes']`).click(); await page.mouse.move(2, 2); await page.waitForTimeout(500); await shot("notes-many");
  await page.setViewportSize({ width: 1440, height: 600 }); await card(page, "queried"); await shot("F-lone-query-little-room");
});
