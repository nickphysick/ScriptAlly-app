/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list tidy v2 (design-refs/contact-list-tidy-v2) — THE MEASUREMENT, on the rendered page, over the emulator's
 * 19-agent fixture account (tests/e2e/clrFixture.mjs), at window widths 1288 and 1680.
 *
 * Part A
 *   V1  the heading: background #faf8f4; every label 13.5px, weight 600; one heading reads "Response time", none
 *       "Response policy"; the "Agent" label's left edge = the first row's name's left edge (±1)
 *   V2  no row shows a policy mark or policy words — after proving the loaded list HAS agents with a policy
 *   V3  the panel: no genre field at rest, the magnifier opens it focused, Esc removes it (focus back on the magnifier);
 *       the three drop-downs present and in order; "Yes" gives exactly tidy v1's "Always reply" rows; Esc closes a list
 *       and gives its field the focus; "Not queried" on one line
 *   V3q the Queries page's filter panel, pixel for pixel, against a baseline from a build of tidy v2's base commit
 *       (`--update-snapshots` there writes it)
 * Part B
 *   V4  no remembered choice, both kinds of agent: two group headings, "Not yet queried" first, Fit never rising through
 *       the first group; a heading's sort sorts inside every group; with every agent queried, no headings and A to Z
 *   V5  the Group menu: None · Queried or not · Query status · Location with agents in two or more countries; no Location
 *       with one
 *   V6  scrolled into the second group: its heading's top = the column headings' bottom (±1); just above it is the column
 *       heading, never a row; just below that line is the group heading
 *
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/contactListTidy2.measure.ts --project=measure`.
 * ⚠️ POPULATION FIRST: every check asserts the rows it measures exist before it asserts anything about them.
 * ⚠️ V4 and V5 change the fixture (three agents removed; two moved home) and restore it in `finally` (a re-seed).
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { liftMotionSuppression, openRoute } from "./measure";
import { CLR_AGENTS, CLR_EMAIL, clrId } from "./clrFixture.mjs";

test.use({ storageState: { cookies: [], origins: [] } });

const DIR = process.env.CLT_DIR ?? "reports/contact-list-tidy-v2";
const WIDTHS = [1288, 1680];
const H = 900;

type Fx = { id: string; surname: string; country: string; rating: number | null; nrmn: boolean | null; queried: boolean };
const FX: Fx[] = CLR_AGENTS.map((r) => {
  const [, surname, , , country, rating, , , nrmn, , story] = r as [string, string, string, string, string, number | null, string[], number | null, boolean | null, string, unknown[] | null];
  return { id: clrId(surname), surname, country, rating, nrmn, queried: story != null };
});
const byId = new Map(FX.map((x) => [x.id, x]));
const NOT_QUERIED = FX.filter((x) => !x.queried);

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail: string) { this.rows.push({ where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok).slice(0, 25)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail}`);
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect.soft(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect.soft(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`), this.name).toEqual([]);
  }
}

const seed = () => { const out = execFileSync("node", ["tests/e2e/clrFixture.mjs"], { encoding: "utf8", timeout: 90_000 }); expect(out).toContain("19 agents"); return out; };
const clr = (...args: string[]) => execFileSync("node", ["tests/e2e/clrRead.mjs", ...args], { encoding: "utf8", timeout: 60_000 });

/** "flat": a remembered choice of no grouping, A to Z (Part A reads plain rows); "fresh": nothing remembered */
async function open(page: Page, width: number, view: "flat" | "fresh" = "flat") {
  await page.addInitScript((v) => {
    try {
      if (v === "fresh") localStorage.removeItem("qh.cl.view");
      else localStorage.setItem("qh.cl.view", JSON.stringify({ v: 1, group: "none", sort: "surname", reversed: false, pinned: false, view: "list", byStatus: true, group26: "none", chosen: true }));
    } catch { /* none */ }
  }, view);
  await openRoute(page, "/agents", { width, height: H });
  await expect(page.locator('[data-cl26="row"]').filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(600);
}
const fpOf = (page: Page) => page.locator(".qc153-rail.fp").filter({ visible: true }).first();
const rowIds = (page: Page) => page.locator('[data-cl26="card"] [data-cl26="row"]').filter({ visible: true }).evaluateAll((rs) => rs.map((r) => r.getAttribute("data-id")!));
/** the list as drawn: each group heading's words and count, and the rows under it, in order */
const readGroups = (page: Page) => page.evaluate(() => {
  const shown = (e: Element | null): e is HTMLElement => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5; };
  const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
  const heads = [...card.querySelectorAll<HTMLElement>('[data-cl26="group-head"]')].filter(shown);
  const secs = [...card.querySelectorAll<HTMLElement>('[data-cl26="section"]')].filter(shown).map((s) => ({
    head: (() => { const h = s.querySelector<HTMLElement>('[data-cl26="group-head"]'); return h && shown(h) ? { label: (h.querySelector("b")?.textContent ?? "").trim(), n: (h.querySelector("small")?.textContent ?? "").trim() } : null; })(),
    ids: [...s.querySelectorAll<HTMLElement>('[data-cl26="row"]')].filter(shown).map((r) => r.dataset.id!),
  }));
  const fit = card.querySelector<HTMLElement>('[data-cl26="head"][data-key="rating"]');
  return { heads: heads.length, secs, fitOn: !!fit?.classList.contains("on"), fitSort: fit?.closest("[aria-sort]")?.getAttribute("aria-sort") ?? null };
});
const surnameSorted = (ids: string[]) => [...ids].sort((a, b) => byId.get(a)!.surname.localeCompare(byId.get(b)!.surname));

test.beforeAll(() => {
  console.log(seed().trim());
  process.env.SA_E2E_EMAIL = CLR_EMAIL;
});

/* ══ Part A ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */

test("V1, V2 · the tinted heading, the Agent label on the names, Response time; no policy in any row — at 1288 and 1680", async ({ page }) => {
  test.setTimeout(240_000);
  const v1 = new Ledger("V1"), v2 = new Ledger("V2");
  const withPolicy = FX.filter((x) => x.nrmn != null).length;
  v2.check("the fixture records a policy for some agents", withPolicy >= 1, `${withPolicy} of ${FX.length}`);
  for (const w of WIDTHS) {
    await open(page, w);
    const R = await page.evaluate(() => {
      const shown = (e: Element | null): e is HTMLElement => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5; };
      const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
      const th = card.querySelector<HTMLElement>('[data-cl26="heads"]')!;
      /* the element that draws a heading's words: the parent of its first visible text node that is not an arrow */
      const firstText = (h: HTMLElement) => {
        const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
        for (let t = tw.nextNode(); t; t = tw.nextNode()) { const pe = t.parentElement!; if ((t.textContent ?? "").trim() && shown(pe) && !/[↑↓↕]/.test(t.textContent ?? "")) return t as Text; }
        return null;
      };
      const labels = [...th.querySelectorAll<HTMLElement>("[data-clr-h]")].map((h) => {
        const t = firstText(h); const el = t?.parentElement ?? h; const s = getComputedStyle(el);
        const words = [...h.querySelectorAll<HTMLElement>("*")].filter((e) => shown(e) && e.children.length === 0 && !/^[↑↓↕]$/.test((e.textContent ?? "").trim())).map((e) => (e.textContent ?? "").trim()).join(" ") || (h.textContent ?? "").trim();
        let left = null as number | null;
        if (t) { const r = document.createRange(); r.selectNodeContents(t); left = r.getBoundingClientRect().left; }
        return { k: h.dataset.clrH, size: s.fontSize, weight: s.fontWeight, family: s.fontFamily, words, left, colour: s.color };
      });
      const rows = [...card.querySelectorAll<HTMLElement>('[data-cl26="row"]')].filter(shown);
      const name = rows[0]?.querySelector<HTMLElement>('[data-cl26="name"]');
      let nameLeft = null as number | null;
      if (name) { const t = firstText(name); if (t) { const r = document.createRange(); r.selectNodeContents(t); nameLeft = r.getBoundingClientRect().left; } }
      const pol = rows.map((row) => {
        const cell = row.querySelector<HTMLElement>('[data-clr="policy"]')!;
        return { id: row.dataset.id!, text: (cell.innerText ?? "").trim(), marks: row.querySelectorAll('[data-clr="policy-mark"], .clr-pm, [data-clr="policy-line"]').length,
          words: /Always replies|No response means no/.test(row.innerText) };
      });
      const ts = getComputedStyle(th);
      return { bg: ts.backgroundColor, minH: ts.minHeight, h: th.getBoundingClientRect().height, line: `${ts.borderBottomWidth} ${ts.borderBottomStyle} ${ts.borderBottomColor}`,
        labels, nameLeft, rows: rows.length, pol, card: card.getBoundingClientRect().width };
    });
    v1.check(`${w} · population`, R.rows === 19, `${R.rows} rows`);
    v1.check(`${w} · heading background`, R.bg === "rgb(250, 248, 244)", R.bg);
    v1.check(`${w} · heading at least 40 high, a 1px #e9e0d4 line beneath`, R.minH === "40px" && R.h >= 40 && R.line === "1px solid rgb(233, 224, 212)", `${R.minH} ${R.h} ${R.line}`);
    v1.check(`${w} · five labels`, R.labels.length === 5, `${R.labels.length}`);
    for (const l of R.labels) v1.check(`${w} · ${l.k} 13.5px 600 Source Serif`, l.size === "13.5px" && l.weight === "600" && /Source Serif 4/.test(l.family), `${l.size} ${l.weight} ${l.family.split(",")[0]}`);
    const words = R.labels.map((l) => l.words);
    v1.check(`${w} · one heading reads "Response time" (or its short word), none "Response policy"`,
      R.labels.filter((l) => l.k === "policy" && (l.words === "Response time" || (R.card < 900 && l.words === "Response"))).length === 1 && !words.some((x) => /Response policy/.test(x)), JSON.stringify(words));
    const agent = R.labels.find((l) => l.k === "agent");
    v1.check(`${w} · the Agent label's left edge = the first name's left edge (±1)`, agent?.left != null && R.nameLeft != null && Math.abs(agent.left - R.nameLeft) <= 1,
      `label ${agent?.left?.toFixed(1)} name ${R.nameLeft?.toFixed(1)} (card ${R.card.toFixed(0)})`);
    v2.check(`${w} · population`, R.pol.length === 19, `${R.pol.length}`);
    for (const r of R.pol) {
      v2.check(`${w} · ${byId.get(r.id)?.surname} no policy mark or words`, r.marks === 0 && !r.words, `${r.marks} marks, words ${r.words}`);
      v2.check(`${w} · ${byId.get(r.id)?.surname} the reply time alone`, /^(Up to \d+ weeks?|\+ Add reply time)$/.test(r.text), JSON.stringify(r.text));
    }
    /* the loaded list itself has agents with a policy: the panel's own count of "Always replies: Yes" */
    const fp = fpOf(page);
    await fp.locator('[data-clq="sel:always"]').click(); await page.waitForTimeout(250);
    const yes = Number(await fp.locator('[data-clq-opt="always:yes"]').getAttribute("data-n"));
    const no = Number(await fp.locator('[data-clq-opt="always:no"]').getAttribute("data-n"));
    v2.check(`${w} · the loaded list has agents who always reply (a recorded policy)`, yes >= 1 && yes === FX.filter((x) => x.nrmn === false).length, `yes ${yes} no ${no}`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    mkdirSync(`${DIR}/shots`, { recursive: true });
    await page.mouse.move(2, 2);
    await page.screenshot({ path: `${DIR}/shots/list-flat-${w}.png` });
  }
  v1.done(2 * (5 + 5)); v2.done(1 + 2 * (2 + 38));
});

test("V3 · the panel: genre search behind the magnifier; three drop-downs; Yes = tidy v1's Always reply; Not queried on one line", async ({ page }) => {
  test.setTimeout(240_000);
  const v3 = new Ledger("V3");
  const always = FX.filter((x) => x.nrmn === false).map((x) => x.id).sort();
  for (const w of WIDTHS) {
    await open(page, w);
    const fp = fpOf(page);
    await page.mouse.move(2, 2);
    await fp.screenshot({ path: `${DIR}/shots/panel-rest-${w}.png` });
    /* the genre field */
    const field = fp.locator('[data-clq="genre-find"]');
    const ico = fp.locator('[data-clq="genre-search"]');
    await page.mouse.move(2, 2);
    v3.check(`${w} · no genre field at rest`, (await field.count()) === 0 && (await ico.getAttribute("aria-expanded")) === "false", `${await field.count()}`);
    await ico.click(); await page.waitForTimeout(300);
    await liftMotionSuppression(page);
    const opened = await fp.evaluate((el) => {
      const f = el.querySelector<HTMLElement>('[data-clq="genre-find"]'); const i = f?.querySelector("input");
      const g = el.querySelector<HTMLElement>('[data-clq="genre-search"]')!; const pills = el.querySelector<HTMLElement>(".clr-gpills")!;
      return { shown: !!f && f.getBoundingClientRect().height > 0, focused: !!i && document.activeElement === i, under: !!f && f.getBoundingClientRect().top >= pills.getBoundingClientRect().bottom - 0.5,
        expanded: g.getAttribute("aria-expanded"), tint: getComputedStyle(g).backgroundColor,
        /* the harness's motion suppression is lifted for this read (below), so the fade is the page's own */
        anim: f ? `${getComputedStyle(f).animationName} ${getComputedStyle(f).animationDuration}` : null };
    });
    v3.check(`${w} · the magnifier opens it under the pills, focused, with the open tint`, opened.shown && opened.focused && opened.under && opened.expanded === "true" && opened.tint === "rgb(238, 241, 245)" && opened.anim === "clr-fpin 0.18s", JSON.stringify(opened));
    await page.keyboard.type("hist"); await page.waitForTimeout(250);
    await fp.screenshot({ path: `${DIR}/shots/panel-genre-search-${w}.png` });
    await fp.locator('[data-clq="genre-sug"]').first().click(); await page.waitForTimeout(300);
    const kept = await fp.evaluate((el) => { const i = el.querySelector<HTMLInputElement>('[data-clq="genre-find"] input'); return { open: !!i, focused: !!i && document.activeElement === i, value: i?.value ?? null }; });
    v3.check(`${w} · a pick keeps the field open, empty and focused`, kept.open && kept.focused && kept.value === "", JSON.stringify(kept));
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    const shut = await fp.evaluate((el) => ({ field: !!el.querySelector('[data-clq="genre-find"]'), focus: (document.activeElement as HTMLElement | null)?.dataset?.clq ?? null }));
    v3.check(`${w} · Esc removes it; the focus is back on the magnifier`, !shut.field && shut.focus === "genre-search", JSON.stringify(shut));
    await ico.click(); await page.waitForTimeout(200);
    await page.locator('[data-cl26="card"]').first().click({ position: { x: 5, y: 5 } }); await page.waitForTimeout(250);
    v3.check(`${w} · blurred while empty, it closes`, (await field.count()) === 0, `${await field.count()}`);
    await fp.locator('[data-clq="clear"]').click(); await page.waitForTimeout(300);
    /* the three drop-downs */
    const sels = await fp.evaluate((el) => [...el.querySelectorAll<HTMLElement>('[data-clq^="sel:"]')].map((b) => ({ k: b.dataset.clq, title: (b.querySelector("span")?.textContent ?? "").trim(),
      value: (b.querySelector("b")?.textContent ?? "").trim(), pop: b.getAttribute("aria-haspopup"), h: b.getBoundingClientRect().height, r: getComputedStyle(b).borderTopLeftRadius })));
    v3.check(`${w} · three drop-downs, in order, Any at rest`, JSON.stringify(sels.map((s) => `${s.k}|${s.title}|${s.value}`)) === JSON.stringify(["sel:always|Always replies:|Any", "sel:prof|Profile health:|Any", "sel:loc|Location:|Any"]), JSON.stringify(sels));
    v3.check(`${w} · 40 high, radius 12, a listbox field`, sels.every((s) => Math.abs(s.h - 40) <= 0.5 && s.r === "12px" && s.pop === "listbox"), JSON.stringify(sels));
    await fp.locator('[data-clq="sel:always"]').click(); await page.waitForTimeout(250);
    const list = await fp.evaluate((el) => { const l = el.querySelector<HTMLElement>('[data-clq="selm:always"]'); const f = el.querySelector<HTMLElement>('[data-clq="sel:always"]')!;
      return l ? { under: Math.abs(l.getBoundingClientRect().top - f.getBoundingClientRect().bottom - 4) <= 1, bg: getComputedStyle(l).backgroundColor, roles: [...l.children].map((c) => `${c.getAttribute("role")}:${(c.querySelector("span")?.textContent ?? "").trim()}`), pos: getComputedStyle(l).position } : null; });
    v3.check(`${w} · its options open directly beneath it, in the panel's flow`, !!list && list.under && list.bg === "rgb(250, 247, 242)" && list.pos === "static" && JSON.stringify(list.roles) === JSON.stringify(["option:Any", "option:Yes", "option:No"]), JSON.stringify(list));
    await fp.screenshot({ path: `${DIR}/shots/panel-dropdown-open-${w}.png` });
    await fp.locator('[data-clq="sel:loc"]').click(); await page.waitForTimeout(250);
    v3.check(`${w} · one open at a time`, (await fp.locator('[data-clq="selm:always"]').count()) === 0 && (await fp.locator('[data-clq="selm:loc"]').count()) === 1, "");
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    const esc = await fp.evaluate((el) => ({ open: !!el.querySelector('[data-clq^="selm:"]'), focus: (document.activeElement as HTMLElement | null)?.dataset?.clq ?? null }));
    v3.check(`${w} · Esc closes it; the focus is back on its field`, !esc.open && esc.focus === "sel:loc", JSON.stringify(esc));
    await fp.locator('[data-clq="sel:always"]').click(); await page.waitForTimeout(250);
    await fp.locator('[data-clq-opt="always:yes"]').click(); await page.waitForTimeout(400);
    const got = (await rowIds(page)).sort();
    v3.check(`${w} · "Yes" shows exactly tidy v1's "Always reply" rows (noResponseMeansNo false)`, got.length > 0 && JSON.stringify(got) === JSON.stringify(always), `got ${got.join(",")} want ${always.join(",")}`);
    const setF = await fp.evaluate((el) => { const f = el.querySelector<HTMLElement>('[data-clq="sel:always"]')!; return { open: !!el.querySelector('[data-clq="selm:always"]'), value: (f.querySelector("b")?.textContent ?? "").trim(), ring: getComputedStyle(f).boxShadow, ink: getComputedStyle(f.querySelector("b")!).color }; });
    v3.check(`${w} · choosing closes it; set, a navy ring and the value in navy`, !setF.open && setF.value === "Yes" && /rgb\(42, 58, 82\)/.test(setF.ring) && setF.ink === "rgb(42, 58, 82)", JSON.stringify(setF));
    await fp.locator('[data-clq="sel:always"]').click(); await page.waitForTimeout(200);
    await fp.locator('[data-clq-opt="always:any"]').click(); await page.waitForTimeout(400);
    v3.check(`${w} · Any clears it`, (await rowIds(page)).length === 19, "");
    /* Not queried on one line */
    const nq = await fp.evaluate((el) => {
      const b = el.querySelector<HTMLElement>('[data-clq-opt="queried:no"]')!; const sp = b.querySelector("span")!;
      /* the label's own words: one line box (each text node's rects share one top); the count's box overlaps it */
      const tw = document.createTreeWalker(sp, NodeFilter.SHOW_TEXT); const tops = new Set<number>(); let label: DOMRect | null = null;
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        if (!(t.textContent ?? "").trim()) continue;
        const r = document.createRange(); r.selectNodeContents(t);
        for (const x of r.getClientRects()) if (x.width > 0) { tops.add(Math.round(x.top)); label = x; }
      }
      const n = b.querySelector("i")!.getBoundingClientRect();
      const same = !!label && n.top < label.bottom && n.bottom > label.top;
      return { words: (sp.textContent ?? "").trim(), lines: tops.size, countOnLine: same, h: b.getBoundingClientRect().height, cut: sp.scrollWidth > sp.clientWidth + 0.5 };
    });
    v3.check(`${w} · "Not queried" and its count on one line`, nq.words === "Not queried" && nq.lines === 1 && nq.countOnLine && Math.abs(nq.h - 36) <= 0.5 && !nq.cut, JSON.stringify(nq));
    /* no speech bubble anywhere in the panel */
    v3.check(`${w} · no speech bubble in the panel`, (await fp.locator("[data-pm], .clr-qpm, .clr-pm").count()) === 0, "");
  }
  v3.done(2 * 15);
});

test("V3q · the Queries page's filter panel is unchanged by this change", async ({ page }) => {
  test.setTimeout(120_000);
  await openRoute(page, "/queries", { width: 1440, height: H });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(1000);
  const panel = page.getByRole("complementary", { name: "Filter your queries" }).filter({ visible: true }).first();
  await expect(panel).toBeVisible({ timeout: 30_000 });
  await page.mouse.move(2, 2);
  await expect(panel).toHaveScreenshot("v3q-queries-panel-1440.png", { maxDiffPixels: 0 });
});

/* ══ Part B ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */

test("V4 · how the list opens: Queried or not by Fit; a heading sorts inside every group; all queried, no headings and A to Z", async ({ page }) => {
  test.setTimeout(300_000);
  const v4 = new Ledger("V4");
  v4.check("the fixture has both kinds", NOT_QUERIED.length > 0 && NOT_QUERIED.length < FX.length, `${NOT_QUERIED.length} not queried of ${FX.length}`);
  try {
    for (const w of WIDTHS) {
      await open(page, w, "fresh");
      let G = await readGroups(page);
      const rows = G.secs.flatMap((s) => s.ids);
      v4.check(`${w} · population`, rows.length === 19, `${rows.length}`);
      v4.check(`${w} · two group headings, "Not yet queried" first`, G.heads === 2 && G.secs[0]?.head?.label === "Not yet queried" && G.secs[1]?.head?.label === "Queried",
        JSON.stringify(G.secs.map((s) => s.head)));
      v4.check(`${w} · the first group is the not-queried agents`, JSON.stringify([...(G.secs[0]?.ids ?? [])].sort()) === JSON.stringify(NOT_QUERIED.map((x) => x.id).sort()), (G.secs[0]?.ids ?? []).join(","));
      v4.check(`${w} · counts`, G.secs[0]?.head?.n === `${NOT_QUERIED.length} agents` && G.secs[1]?.head?.n === `${FX.length - NOT_QUERIED.length} agents`, JSON.stringify(G.secs.map((s) => s.head?.n)));
      const fits = (G.secs[0]?.ids ?? []).map((id) => byId.get(id)!.rating ?? 0);
      v4.check(`${w} · Fit never rises through the first group`, fits.length > 1 && fits.every((f, i) => i === 0 || f <= fits[i - 1]), fits.join(","));
      const fits2 = (G.secs[1]?.ids ?? []).map((id) => byId.get(id)!.rating ?? 0);
      v4.check(`${w} · nor through the second`, fits2.every((f, i) => i === 0 || f <= fits2[i - 1]), fits2.join(","));
      v4.check(`${w} · the Fit heading shows the sort`, G.fitOn && G.fitSort === "ascending", `on ${G.fitOn} aria-sort ${G.fitSort}`);
      await page.mouse.move(2, 2);
      await page.screenshot({ path: `${DIR}/shots/list-grouped-${w}.png` });
      /* a heading's sort sorts inside every group */
      await page.locator('[data-cl26="card"] [data-cl26="head"][data-key="surname"]').filter({ visible: true }).first().click(); await page.waitForTimeout(400);
      G = await readGroups(page);
      v4.check(`${w} · sorted by Agent: still two groups, each A to Z`, G.heads === 2 && G.secs.every((s) => JSON.stringify(s.ids) === JSON.stringify(surnameSorted(s.ids))), JSON.stringify(G.secs.map((s) => s.ids)));
    }
    /* every agent queried: the three not queried removed (restored by the re-seed below) */
    for (const x of NOT_QUERIED) clr(x.surname, "--delete");
    for (const w of WIDTHS) {
      await open(page, w, "fresh");
      const G = await readGroups(page);
      const ids = G.secs.flatMap((s) => s.ids);
      v4.check(`${w} · all queried: population`, ids.length === FX.length - NOT_QUERIED.length, `${ids.length}`);
      v4.check(`${w} · all queried: no headings`, G.heads === 0, `${G.heads}`);
      v4.check(`${w} · all queried: surnames A to Z`, JSON.stringify(ids) === JSON.stringify(surnameSorted(ids)), ids.join(","));
      await page.mouse.move(2, 2);
      await page.screenshot({ path: `${DIR}/shots/list-all-queried-${w}.png` });
    }
  } finally {
    seed();
  }
  v4.done(1 + 2 * 8 + 2 * 3);
});

test("V5 · the Group menu: None, Queried or not, Query status, and Location only with two or more countries", async ({ page }) => {
  test.setTimeout(240_000);
  const v5 = new Ledger("V5");
  const menu = async () => {
    await page.locator('[data-clq="group"]').filter({ visible: true }).first().click(); await page.waitForTimeout(300);
    const items = await page.locator('[data-cl24="group-menu"] [data-cl24="group-opt"]').evaluateAll((es) => es.map((e) => (e.querySelector("b")?.textContent ?? "").trim()));
    await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    return items;
  };
  const countries = new Set(FX.map((x) => x.country));
  v5.check("the fixture has agents in two or more countries", countries.size >= 2, [...countries].join(","));
  await open(page, 1440, "fresh");
  let items = await menu();
  v5.check("two or more countries: the four, in order", JSON.stringify(items) === JSON.stringify(["None", "Queried or not", "Query status", "Location"]), JSON.stringify(items));
  const abroad = FX.filter((x) => x.country !== "GB");
  try {
    for (const x of abroad) clr(x.surname, "--country", "GB");
    await open(page, 1440, "fresh");
    items = await menu();
    v5.check("one country: no Location", JSON.stringify(items) === JSON.stringify(["None", "Queried or not", "Query status"]), JSON.stringify(items));
  } finally {
    for (const x of abroad) clr(x.surname, "--country", x.country);
  }
  v5.done(3);
});

test("V6 · pinned: a group heading sits directly under the column headings, under them in the stacking order, no row between", async ({ page }) => {
  test.setTimeout(240_000);
  const v6 = new Ledger("V6");
  for (const w of WIDTHS) {
    await open(page, w, "fresh");
    const G = await readGroups(page);
    v6.check(`${w} · precondition: two groups`, G.heads === 2, `${G.heads}`);
    /* scroll into the second group: its heading 160px past where it would first stick */
    await page.evaluate(() => {
      const shown = (e: Element | null): e is HTMLElement => !!e && e.getBoundingClientRect().width > 0.5;
      const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
      const sc = card.closest<HTMLElement>(".wpg-scroll")!;
      const th = card.querySelector<HTMLElement>('[data-cl26="heads"]')!;
      const gh = [...card.querySelectorAll<HTMLElement>('[data-cl26="group-head"]')].filter(shown)[1];
      const thTop = parseFloat(getComputedStyle(th).top) || 0;
      const want = sc.getBoundingClientRect().top + thTop + th.offsetHeight;
      sc.scrollTop += gh.getBoundingClientRect().top - want + 160;
    });
    await page.waitForTimeout(500);
    const R = await page.evaluate(() => {
      const shown = (e: Element | null): e is HTMLElement => !!e && e.getBoundingClientRect().width > 0.5;
      const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
      const sc = card.closest<HTMLElement>(".wpg-scroll")!;
      const th = card.querySelector<HTMLElement>('[data-cl26="heads"]')!;
      const ghs = [...card.querySelectorAll<HTMLElement>('[data-cl26="group-head"]')].filter(shown);
      const gh = ghs[1], tb = th.getBoundingClientRect(), gb = gh.getBoundingClientRect();
      const x = gb.left + gb.width / 2;
      const above = document.elementFromPoint(x, gb.top - 2), below = document.elementFromPoint(x, gb.top + 2);
      const firstGone = ghs[0].getBoundingClientRect().bottom <= tb.bottom + 0.5;
      return { thTop: tb.top, thBottom: tb.bottom, stuckAt: sc.getBoundingClientRect().top + (parseFloat(getComputedStyle(th).top) || 0), ghTop: gb.top,
        aboveIsHead: !!above?.closest('[data-cl26="heads"]'), aboveRow: !!above?.closest('[data-cl26="row"]'), belowIsGroup: below?.closest('[data-cl26="group-head"]') === gh,
        zTh: getComputedStyle(th).zIndex, zGh: getComputedStyle(gh).zIndex, pos: getComputedStyle(gh).position, bg: getComputedStyle(gh).backgroundColor, firstGone,
        label: (gh.querySelector("b")?.textContent ?? "").trim() };
    });
    v6.check(`${w} · the column headings are pinned`, Math.abs(R.thTop - R.stuckAt) <= 1, `th ${R.thTop.toFixed(1)} sticky ${R.stuckAt.toFixed(1)}`);
    v6.check(`${w} · the second group's heading is pinned directly under them (±1)`, R.pos === "sticky" && Math.abs(R.ghTop - R.thBottom) <= 1, `gh ${R.ghTop.toFixed(1)} th bottom ${R.thBottom.toFixed(1)} (${R.label})`);
    v6.check(`${w} · just above it, the column heading — not a row`, R.aboveIsHead && !R.aboveRow, JSON.stringify({ head: R.aboveIsHead, row: R.aboveRow }));
    v6.check(`${w} · just below the line, the group heading (no row between)`, R.belowIsGroup, `${R.belowIsGroup}`);
    v6.check(`${w} · under the column headings in the stacking order`, Number(R.zGh) < Number(R.zTh), `gh ${R.zGh} th ${R.zTh}`);
    v6.check(`${w} · the first group's heading has been pushed away`, R.firstGone, `${R.firstGone}`);
    v6.check(`${w} · opaque slate band`, R.bg === "rgb(233, 237, 243)", R.bg);
    await page.mouse.move(2, 2);
    await page.screenshot({ path: `${DIR}/shots/group-pinned-${w}.png` });
  }
  v6.done(2 * 8);
});
