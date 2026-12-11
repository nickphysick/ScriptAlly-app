/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VV15 — Versions v15's checks on the rendered page (design-refs/versions-v15), over the emulator's harness account with
 * tests/e2e/vv7Emu.mjs's books (vv7-ms: five live versions, one archived). At 1288 × 860 and 1680 × 1000 (VV15-b also at
 * 1100, where the squares shrink):
 *
 *   VV15-a scrolled 800px: the slim header shown and flush at the top of the scrolling area (no gap), the list still in
 *          view under it, the open version's sand header scrolled away; back at the top the slim header hides again
 *   VV15-b no sideways scroll; no two batch stacks on a line overlap (measured after the nudge); 9px squares below 1180
 *   VV15-c "What agents have seen", every live version sent with: the rows = the different samples sent with it (its
 *          opening samples, a partial and the full sent after a request — the fixture's own counts), and the sentence's
 *          figure = its longest partial sample (pages × 250, chapters × 3,200, words as recorded)
 *   VV15-d a batch opened from the timeline opens under its own row; Escape closes it
 *   VV15-e "How it works" (with versions) is a slide-in panel: its words; the cross, a press outside and Escape close it
 *          and focus goes back to the button; the workspace stays; nothing written
 *
 * ⚠️ EXPECTED FIGURES ARE THE FIXTURE'S OWN (`vv7Emu.mjs facts`), never lib/versionsV15's.
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/versionsV15.measure.ts`. Nothing here writes.
 */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

test.describe.configure({ mode: "serial" });
test.setTimeout(420_000);
const DIR = "reports/versions-v15";
const SHOTS = process.env.VV15_SHOTS === "1";
const W1288 = { width: 1288, height: 860 }, W1680 = { width: 1680, height: 1000 }, W1100 = { width: 1100, height: 800 };
const emu = (...a: string[]): string => execFileSync("node", ["tests/e2e/vv7Emu.mjs", ...a], { encoding: "utf8" }).trim().split("\n").pop()!;
type FV = { id: string; num: number; name: string; original: boolean; archived: boolean; parentId: string | null; sent: number; replied: number; more: number; changes: string[] };
type Facts = Record<string, { inUse: string | null; versions: FV[] }>;
let F: Facts;
const BOOK = "vv7-ms";
const all = () => F[BOOK].versions.slice().sort((a, c) => a.num - c.num);
const live = () => all().filter((v) => !v.archived);

class Ledger {
  rows: { where: string; ok: boolean; detail: string }[] = [];
  constructor(public name: string) {}
  check(where: string, ok: unknown, detail = "") { this.rows.push({ where, ok: !!ok, detail }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.name}.json`, JSON.stringify(this.rows, null, 1));
    for (const r of this.rows.filter((x) => !x.ok)) console.log(`  ✗ ${this.name} · ${r.where} — ${r.detail}`);
    console.log(`[${this.name}] ${this.rows.filter((r) => r.ok).length}/${this.rows.length} green`);
    expect.soft(this.rows.length, `${this.name}: fewer readings than it claims`).toBeGreaterThanOrEqual(floor);
    expect.soft(this.rows.filter((r) => !r.ok).map((r) => `${r.where} — ${r.detail}`), `${this.name} is red`).toEqual([]);
  }
}

/* RETIRED BY MANUSCRIPT v30 (11 Dec; tests/e2e/RETIRED-manuscripts-v29.md): Batch tracking (the timeline) is hidden, and
   these three read it. VV15-a, -c, -e and -f stand. */
const RETIRED_BY_MS30 = /^VV15( screens|-b |-d )/;
test.beforeEach(({}, info) => { test.skip(RETIRED_BY_MS30.test(info.title), "retired by Manuscript v30 (RETIRED-manuscripts-v29.md)"); });

const ROOT = '[data-vv2="page"]';
const vis = (s: string) => `${ROOT}:visible ${s}`;
const tile = (id: string) => vis(`[data-vv11="tile"][data-id="${id}"]`);
const shot = async (page: Page, name: string) => { if (SHOTS) { mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); } };
const scrollTo = (page: Page, y: number) => page.evaluate((v) => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
  r.closest<HTMLElement>(".wpg-scroll")!.scrollTop = v;
}, y).then(() => page.waitForTimeout(500));
const scroller = (page: Page) => page.evaluate(() => {
  const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
  const sc = r.closest<HTMLElement>(".wpg-scroll")!;
  const b = sc.getBoundingClientRect();
  return { top: b.top, bottom: b.bottom, y: sc.scrollTop, stuck: parseFloat(getComputedStyle(r.closest(".wpg")!).getPropertyValue("--wpg-stuck-h")) || 0 };
});
const box = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; });
const txt = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ").trim());

async function openBook(page: Page, vp: { width: number; height: number }) {
  await openRoute(page, "/manuscripts/versions", vp);
  await page.evaluate((b) => localStorage.setItem("scriptally_active_manuscript_id", b), BOOK);
  await page.goto("/manuscripts/versions");
  await page.locator(`${ROOT}:visible:not([data-state="loading"])`).first().waitFor({ timeout: 60_000 });
  await expect(page.locator(vis('[data-vv11="tile"]'))).toHaveCount(live().length, { timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(800);
}

test.beforeAll(() => {
  console.log(emu("seed"));
  F = JSON.parse(emu("facts")) as Facts;
  expect(live().length, "fixture: five live versions").toBe(5);
  expect(all().filter((v) => v.archived).length, "fixture: one archived").toBe(1);
});


type FV15 = FV & { opening: Record<string, number>; partialSent: number; fullSent: number };
const v15 = (id: string) => (F[BOOK].versions as FV15[]).find((v) => v.id === id)!;
const LEN = (k: string) => { const [t, q] = k.split(":"); return t === "pages" ? +q * 250 : t === "chapters" ? +q * 3200 : +q; };
const slimIn = (page: Page) => page.locator(vis('[data-vv15="slim"] > div')).first();

test("VV15 screens", async ({ page }) => {
  test.skip(!SHOTS, "VV15_SHOTS=1 writes the report's screenshots");
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    await shot(page, `01-top-${vp.width}`);
    await page.locator(vis('[data-vv12="how"]')).click(); await page.waitForTimeout(700);
    await shot(page, `14-how-panel-${vp.width}`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
    await scrollTo(page, 800);
    await shot(page, `08-scrolled-${vp.width}`);
    await page.locator(vis('[data-box="seen"]')).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(400);
    await shot(page, `16-seen-${vp.width}`);
    await page.locator(vis('[data-vv15="timeline"]')).evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(400);
    await shot(page, `11-timeline-${vp.width}`);
    await page.locator(vis('[data-vv11="block"]')).first().click(); await page.waitForTimeout(400);
    await shot(page, `12-batch-open-${vp.width}`);
    await page.keyboard.press("Escape");
    await page.locator(vis('[data-probe="app-footer"], [data-vv15="foot"]')).first().evaluate((e) => e.scrollIntoView({ block: "end", behavior: "instant" as ScrollBehavior }), undefined, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(400);
    await shot(page, `19-foot-${vp.width}`);
  }
  await openBook(page, W1100);
  await page.locator(vis('[data-vv15="timeline"]')).evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior }));
  await page.waitForTimeout(400);
  await shot(page, "11-timeline-1100");
});

test("VV15-a scrolled 800px: the slim header flush at the top, the list in view, the sand header gone", async ({ page }) => {
  const L = new Ledger("VV15-a");
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    L.check(`${vp.width} at rest the slim header is hidden`, (await page.locator(vis('[data-vv15="slim"]')).getAttribute("data-on")) === "false", "");
    await scrollTo(page, 800);
    const s = await scroller(page);
    const top = s.top + s.stuck;
    const sl = await slimIn(page).evaluate((e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { top: b.top, bottom: b.bottom, h: b.height, op: +cs.opacity, l: b.left, r: b.right }; });
    const on = await page.locator(vis('[data-vv15="slim"]')).getAttribute("data-on");
    const list = await box(page, vis('[data-vv14="list"]'));
    const first = await box(page, vis('[data-vv11="tile"]'));
    const hdr = await box(page, vis('[data-vv11="bar"]'));
    const t = await txt(page, vis('[data-vv15="slim"] > div'));
    L.check(`${vp.width} scrolled 800`, Math.abs(s.y - 800) <= 1, `${s.y}`);
    L.check(`${vp.width} the slim header is shown`, on === "true" && sl.op === 1, `${on} ${sl.op}`);
    L.check(`${vp.width} the slim header is flush at the top (no gap)`, Math.abs(sl.top - top) <= 1, `${sl.top} vs ${top}`);
    L.check(`${vp.width} the slim header is 52px`, Math.abs(sl.h - 52) <= 0.5, `${sl.h}`);
    L.check(`${vp.width} it reads "Versions" and "+ New version"`, t === "Versions + New version", t);
    L.check(`${vp.width} the list sits 12px under it`, Math.abs(list.top - (sl.bottom + 12)) <= 2, `${list.top} vs ${sl.bottom + 12}`);
    L.check(`${vp.width} the first list card is in view`, first.top >= sl.bottom - 1 && first.bottom < s.bottom, JSON.stringify(first));
    L.check(`${vp.width} the version's sand header has scrolled away`, hdr.bottom <= sl.bottom + 1, JSON.stringify(hdr));
    await scrollTo(page, 0);
    L.check(`${vp.width} back at the top the slim header hides`, (await page.locator(vis('[data-vv15="slim"]')).getAttribute("data-on")) === "false", "");
  }
  L.done(18);
});

test("VV15-b no sideways scroll; no stacks overlap; small squares below 1180", async ({ page }) => {
  const L = new Ledger("VV15-b");
  for (const vp of [W1680, W1288, W1100]) {
    await openBook(page, vp);
    await page.locator(vis('[data-vv15="timeline"]')).evaluate((e) => e.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior }));
    await page.waitForTimeout(500);
    const side = await page.evaluate(() => {
      const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
      const sc = r.closest<HTMLElement>(".wpg-scroll")!;
      return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, sc: sc.scrollWidth - sc.clientWidth };
    });
    L.check(`${vp.width} no sideways scroll`, side.doc <= 0 && side.sc <= 0, JSON.stringify(side));
    const lanes = await page.locator(vis('[data-vv15="timeline"] .v15-lt')).evaluateAll((ls) => ls.map((l) => {
      const ms = [...l.querySelectorAll<HTMLElement>(".v15-m")].map((m) => m.getBoundingClientRect());
      const lane = l.getBoundingClientRect();
      let hit = 0;
      for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) if (ms[i].right > ms[j].left + 0.5 && ms[j].right > ms[i].left + 0.5 && ms[i].bottom > ms[j].top && ms[j].bottom > ms[i].top) hit++;
      const out = ms.filter((m) => m.right > lane.right + 30 + 0.5).length;
      return { n: ms.length, hit, out };
    }));
    const stacks = lanes.reduce((a, x) => a + x.n, 0);
    L.check(`${vp.width} stacks drawn`, stacks > 0, `${stacks}`);
    L.check(`${vp.width} no two stacks overlap`, lanes.every((x) => x.hit === 0), JSON.stringify(lanes));
    L.check(`${vp.width} no stack leaves the card`, lanes.every((x) => x.out === 0), JSON.stringify(lanes));
    const sq = await page.locator(vis(".v15-m u")).first().evaluate((e) => e.getBoundingClientRect().width);
    L.check(`${vp.width} squares ${vp.width < 1180 ? 9 : 12}px`, Math.abs(sq - (vp.width < 1180 ? 9 : 12)) <= 0.5, `${sq}`);
  }
  L.done(15);
});

test("VV15-c What agents have seen: one row per sample sent, the sentence's figure the longest partial", async ({ page }) => {
  const L = new Ledger("VV15-c");
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    for (const v of live()) {
      const f = v15(v.id);
      await page.locator(tile(v.id)).click(); await page.waitForTimeout(400);
      const rows = await page.locator(vis('[data-box="seen"] [data-vv15="seen-row"]')).evaluateAll((es) => es.map((e) => ({ t: (e.querySelector("b") as HTMLElement).innerText, w: e.getAttribute("data-words"), n: +e.querySelector("[data-n]")!.getAttribute("data-n")! })));
      if (!v.sent) {
        const none = await txt(page, vis('[data-box="seen"] [data-vv15="seen-none"]')).catch(() => "");
        L.check(`${vp.width} ${v.name}: nothing sent`, rows.length === 0 && none === `Nothing sent yet. Once ${v.name} goes out with a query, this shows how much of it agents have seen.`, none);
        continue;
      }
      const want = Object.keys(f.opening).length + (f.partialSent ? 1 : 0) + (f.fullSent ? 1 : 0);
      L.check(`${vp.width} ${v.name}: rows = different samples sent (${want})`, rows.length === want, JSON.stringify(rows));
      const lens = [...Object.keys(f.opening).map(LEN), ...(f.partialSent ? [50 * 250] : [])];
      const maxP = Math.max(...lens);
      const line = page.locator(vis('[data-box="seen"] [data-vv15="seen-line"]'));
      const got = +(await line.getAttribute("data-max") ?? 0);
      const said = await txt(page, vis('[data-box="seen"] [data-vv15="seen-line"]'));
      L.check(`${vp.width} ${v.name}: the sentence's figure = the longest partial (${maxP})`, got === maxP && said.includes(maxP.toLocaleString("en-GB")), said);
      const ws = rows.filter((r) => r.w && r.t !== "Full manuscript").map((r) => +r.w!);
      L.check(`${vp.width} ${v.name}: shortest first, the full last`, ws.every((x, i) => !i || ws[i - 1] <= x) && (!f.fullSent || rows[rows.length - 1].t === "Full manuscript"), JSON.stringify(rows));
      L.check(`${vp.width} ${v.name}: the rows' sends add up`, rows.reduce((a, r) => a + r.n, 0) === v.sent - (f as unknown as { noSample: number }).noSample + f.partialSent + f.fullSent, JSON.stringify(rows));
    }
  }
  L.done(30);
});

test("VV15-d a batch opens under its row from the timeline; Escape closes it", async ({ page }) => {
  const L = new Ledger("VV15-d");
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    const blocks = page.locator(vis('[data-vv11="block"]'));
    for (const i of [0, (await blocks.count()) - 1]) {
      const b = blocks.nth(i);
      const id = await b.getAttribute("data-id"), first = await b.getAttribute("data-first");
      await b.scrollIntoViewIfNeeded();
      await b.click(); await page.waitForTimeout(500);
      const where = await page.evaluate(([id, first]) => {
        const p = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"] [data-vv14="batch-panel"]')].find((x) => x.getBoundingClientRect().width > 0);
        const prev = p?.previousElementSibling as HTMLElement | null;
        return { open: !!p, pid: p?.dataset.id, pfirst: p?.dataset.first, under: prev?.dataset.vv11 === "batch-row" && prev.dataset.id === id, link: p?.querySelector<HTMLElement>('[data-vv14="batch-results"]')?.innerText ?? "" };
      }, [id, first]);
      L.check(`${vp.width} stack ${i}: the batch opens`, where.open && where.pid === id && where.pfirst === first, JSON.stringify(where));
      L.check(`${vp.width} stack ${i}: under its own row`, where.under, JSON.stringify(where));
      L.check(`${vp.width} stack ${i}: "See all results for …"`, /^See all results for .+/.test(where.link), where.link);
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      L.check(`${vp.width} stack ${i}: Escape closes it`, (await page.locator(vis('[data-vv14="batch-panel"]')).count()) === 0 && (await b.getAttribute("aria-expanded")) === "false", "");
    }
  }
  L.done(16);
});

test("VV15-e How it works: a slide-in panel; the cross, a press outside and Escape close it; focus back; ?how=1 opens it; nothing written", async ({ page }) => {
  const L = new Ledger("VV15-e");
  const writes: string[] = [];
  page.on("request", (r) => { const u = r.url(); if (r.method() !== "GET" && /Firestore\/(Write|Commit)|:commit|documents.*:(batchWrite|commit)/.test(u)) writes.push(u); });
  const panel = '[data-vv15="how-panel"]';
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    const openId = await page.locator(vis('[data-vv11="open"]')).getAttribute("data-id");
    for (const how of ["cross", "outside", "Escape"] as const) {
      await page.locator(vis('[data-vv12="how"]')).click(); await page.waitForTimeout(500);
      const p = page.locator(panel);
      const t = (await p.innerText().catch(() => "")).replace(/\s+/g, " ");
      const b = await p.boundingBox();
      L.check(`${vp.width} ${how}: the panel opens from the right`, (await p.count()) === 1 && !!b && Math.abs(b.x + b.width - vp.width) <= 10, JSON.stringify(b));
      L.check(`${vp.width} ${how}: its words`, t.includes("How versions work") && t.includes("1 Save it") && t.includes("4 See which one works") && t.includes("Read the full guide in the Help centre"), t.slice(0, 200));
      L.check(`${vp.width} ${how}: the workspace stays (no landing page, no ?how=1)`, (await page.locator(vis('[data-vv12="landing"]')).count()) === 0 && !page.url().includes("how=1"), page.url());
      if (how === "cross") await page.locator('[data-vv15="how-close"]').click();
      else if (how === "outside") await page.mouse.click(40, vp.height / 2);
      else await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
      const back = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.getAttribute("data-vv12") ?? "");
      L.check(`${vp.width} ${how}: closed, focus back on How it works`, (await page.locator(panel).count()) === 0 && back === "how", back);
    }
    L.check(`${vp.width} the open version unchanged`, (await page.locator(vis('[data-vv11="open"]')).getAttribute("data-id")) === openId, "");
  }
  /* Versions v15.1 (Nick, 9 Dec): with versions, `?how=1` opens the slide-in, not the landing page; the address drops it */
  await openBook(page, W1288);
  await page.goto("/manuscripts/versions?how=1");
  await page.locator(panel).waitFor({ timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  L.check("?how=1: the panel is open", (await page.locator(panel).count()) === 1, "");
  L.check("?how=1: no landing page, the workspace behind", (await page.locator(vis('[data-vv12="landing"]')).count()) === 0 && (await page.locator('[data-vv11="workspace"]').count()) > 0, "");
  L.check("?how=1: dropped from the address", !page.url().includes("how=1"), page.url());
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  L.check("?how=1: Escape closes it", (await page.locator(panel).count()) === 0, "");
  L.check("nothing written", writes.length === 0, writes.join(" "));
  L.done(31);
});

/* ── Versions v15.2 (Nick, 9 Dec): the pinned page header, at 300, 800 and the bottom; hidden at 0 ── */
test("VV15-f the pinned header: flush, 52px, the button inside it, nothing above it; hidden and unclickable at 0", async ({ page }) => {
  const L = new Ledger("VV15-f");
  for (const vp of [W1680, W1288]) {
    await openBook(page, vp);
    const max = await page.evaluate(() => {
      const r = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
      const sc = r.closest<HTMLElement>(".wpg-scroll")!; return sc.scrollHeight - sc.clientHeight;
    });
    /* check c, the fixture's half: the open version has a word count, so "of N" and the bar with both end labels */
    const sn = await txt(page, vis('[data-vv15="seen"]'));
    const tot = await page.locator(vis('[data-vv15="seen-bar"]')).first().getAttribute("data-total");
    L.check(`${vp.width} c: "of N" in the sentence`, !!tot && sn.includes(` of ${Number(tot).toLocaleString("en-GB")} have been seen`), `${tot} | ${sn.slice(0, 120)}`);
    L.check(`${vp.width} c: the bar with Page 1 and The end`, sn.includes("Page 1") && sn.includes(`The end · ${Number(tot).toLocaleString("en-GB")} words`), sn.slice(0, 200));
    for (const [lab, y] of [["300", 300], ["800", 800], ["bottom", max]] as const) {
      await scrollTo(page, y);
      const r = await page.evaluate(() => {
        const root = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
        const sc = root.closest<HTMLElement>(".wpg-scroll")!;
        const s = sc.getBoundingClientRect();
        const bar = root.querySelector<HTMLElement>('[data-vv15="slim"] > div')!;
        const b = bar.getBoundingClientRect();
        const btn = root.querySelector<HTMLElement>('[data-vv15="slim-new"]')!.getBoundingClientRect();
        const above = document.elementFromPoint(Math.round(s.left + s.width / 2), Math.floor(b.top) - 1);
        const edge = document.elementFromPoint(Math.round(s.left + 3), Math.round(b.top + 26));
        const mid = document.elementFromPoint(Math.round((b.left + b.right) / 2), Math.round(b.top + 26));
        const slim = root.querySelector('[data-vv15="slim"]')!;
        return { sTop: s.top, top: b.top, h: b.height, op: +getComputedStyle(bar).opacity, on: slim.getAttribute("data-on"),
          bt: btn.top, bb: btn.bottom, bh: btn.height, fs: getComputedStyle(root.querySelector('[data-vv15="slim-new"]')!).fontSize,
          aboveIsPage: !!above && root.contains(above), edgeIsBar: !!edge && slim.contains(edge), midIsBar: !!mid && slim.contains(mid), y: sc.scrollTop };
      });
      const k = `${vp.width} @${lab}`;
      L.check(`${k}: shown`, r.on === "true" && r.op === 1, `${r.on} ${r.op} y=${r.y}`);
      L.check(`${k}: the bar's top is the sheet's visible top (0px)`, Math.abs(r.top - r.sTop) < 0.5, `${r.top} vs ${r.sTop}`);
      L.check(`${k}: 52px`, Math.abs(r.h - 52) < 0.5, `${r.h}`);
      L.check(`${k}: the button 34px, 14px text, inside the bar`, Math.abs(r.bh - 34) < 0.5 && r.fs === "14px" && r.bt >= r.top - 0.5 && r.bb <= r.top + r.h + 0.5, JSON.stringify([r.bt, r.bb, r.bh, r.fs]));
      L.check(`${k}: the pixel row above the bar is not page content`, !r.aboveIsPage, "");
      L.check(`${k}: the ground reaches the sheet's edge and covers the content`, r.edgeIsBar && r.midIsBar, JSON.stringify([r.edgeIsBar, r.midIsBar]));
      if (lab === "800") await shot(page, `08-pinned-${vp.width}`);
    }
    await scrollTo(page, 0);
    const z = await page.evaluate(() => {
      const root = [...document.querySelectorAll<HTMLElement>('[data-vv2="page"]')].find((x) => x.getBoundingClientRect().width > 0)!;
      const bar = root.querySelector<HTMLElement>('[data-vv15="slim"] > div')!;
      const btn = root.querySelector<HTMLElement>('[data-vv15="slim-new"]')!;
      const b = btn.getBoundingClientRect();
      const hit = document.elementFromPoint(Math.round((b.left + b.right) / 2), Math.round((b.top + b.bottom) / 2));
      return { op: +getComputedStyle(bar).opacity, hitIsBtn: hit === btn, inert: !!btn.closest("[inert]") };
    });
    L.check(`${vp.width} @0: not visible`, z.op === 0, `${z.op}`);
    L.check(`${vp.width} @0: not clickable (inert, not hit)`, z.inert && !z.hitIsBtn, JSON.stringify(z));
  }
  L.done(44);
});
