/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Contact list tidy v2.1 (design-refs/contact-list-tidy-v2-1) — THE MEASUREMENT, on the rendered page, over the emulator's
 * 19-agent fixture account (tests/e2e/clrFixture.mjs: GB, US and IE), at window widths 1288 and 1680. For the run one GB
 * agent (Lang) has its country blanked, so Location grouping has a "No location" group; restored in `finally`.
 *
 *   W1  grouped by Queried or not, Query status and Location: nothing between the list card's top edge and the column
 *       headings (no index strip), and the headings take the card's 16px top corners
 *   W2  pressing a group heading removes its rows and sets aria-expanded="false"; pressing again (Enter) restores them;
 *       its count text is the same throughout
 *   W3  with that group folded, typing a name from it into Find shows the agent; clearing Find folds it away again
 *   W4  no element's text contains "fi fi-"; grouped by Location, "No location" is the last heading, its mark a dotted ring
 *
 * ⚠️ EMULATOR ONLY: `npm run e2e:emu -- tests/e2e/contactListTidy21.measure.ts --project=measure`.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { openRoute } from "./measure";
import { CLR_EMAIL } from "./clrFixture.mjs";

test.use({ storageState: { cookies: [], origins: [] } });

const DIR = process.env.CLT_DIR ?? "reports/contact-list-tidy-v2-1";
const WIDTHS = [1288, 1680];
const H = 900;
type G = "queried" | "status" | "location";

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

const seed = () => { const out = execFileSync("node", ["tests/e2e/clrFixture.mjs"], { encoding: "utf8", timeout: 90_000 }); expect(out).toContain("19 agents"); };
const clr = (...args: string[]) => execFileSync("node", ["tests/e2e/clrRead.mjs", ...args], { encoding: "utf8", timeout: 60_000 });

/** a remembered grouping, A to Z (`chosen`, so the opening rule never applies) */
async function open(page: Page, width: number, group: G) {
  await page.addInitScript((g) => {
    try { localStorage.setItem("qh.cl.view", JSON.stringify({ v: 1, group: "none", sort: "surname", reversed: false, pinned: false, view: "list", byStatus: true, group26: g, chosen: true })); } catch { /* none */ }
  }, group);
  await openRoute(page, "/agents", { width, height: H });
  await expect(page.locator('[data-cl26="row"]').filter({ visible: true }).first()).toBeVisible({ timeout: 30_000 });
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(500);
}
/** the drawn groups: each heading's key, words, count, aria-expanded and how many of its rows are on the page */
const groups = (page: Page) => page.evaluate(() => {
  const shown = (e: Element | null): e is HTMLElement => !!e && e.getBoundingClientRect().width > 0.5;
  const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
  return [...card.querySelectorAll<HTMLElement>('[data-cl26="section"]')].filter(shown).map((s) => {
    const h = s.querySelector<HTMLElement>('[data-cl26="group-head"]');
    return { k: s.dataset.k ?? "", label: (h?.querySelector("b")?.textContent ?? "").trim(), n: (h?.querySelector("small")?.textContent ?? "").trim(),
      expanded: h?.getAttribute("aria-expanded") ?? null, role: h?.getAttribute("role") ?? null, mark: h?.querySelector('[data-cl26="group-mark"]')?.getAttribute("data-k") ?? null,
      rows: [...s.querySelectorAll<HTMLElement>('[data-cl26="row"]')].filter(shown).map((r) => r.dataset.id!) };
  });
});
const head = (page: Page, k: string) => page.locator(`[data-cl26="card"] [data-cl26="group-head"][data-k="${k}"]`).filter({ visible: true }).first();
const find = (page: Page) => page.locator('[data-cl26="find"] input').filter({ visible: true }).first();

test.beforeAll(() => {
  seed();
  clr("Lang", "--country", "");
  process.env.SA_E2E_EMAIL = CLR_EMAIL;
});
test.afterAll(() => { clr("Lang", "--country", "GB"); });

test("W1–W4 · no strip above the headings; group headings fold; Find opens every group; flags; No location last — at 1288 and 1680", async ({ page }) => {
  test.setTimeout(300_000);
  const w1 = new Ledger("W1"), w2 = new Ledger("W2"), w3 = new Ledger("W3"), w4 = new Ledger("W4");
  mkdirSync(`${DIR}/shots`, { recursive: true });
  for (const w of WIDTHS) {
    for (const g of ["queried", "status", "location"] as G[]) {
      await open(page, w, g);
      const R = await page.evaluate(() => {
        const shown = (e: Element | null): e is HTMLElement => !!e && e.getBoundingClientRect().width > 0.5;
        const card = [...document.querySelectorAll<HTMLElement>('[data-cl26="card"]')].find(shown)!;
        const th = card.querySelector<HTMLElement>('[data-cl26="heads"]')!;
        const frame = card.querySelector<HTMLElement>('[data-cl26="frame"]')!;
        /* everything drawn above the headings inside the card */
        const above = [...card.querySelectorAll<HTMLElement>("*")].filter((e) => shown(e) && !th.contains(e) && !e.contains(th) && e.getBoundingClientRect().bottom <= th.getBoundingClientRect().top + 0.5)
          .map((e) => e.className || e.tagName);
        return { gap: th.getBoundingClientRect().top - card.getBoundingClientRect().top, frameGap: th.getBoundingClientRect().top - frame.getBoundingClientRect().top,
          firstIsHeads: frame.firstElementChild === th || frame.firstElementChild?.contains(th), index: card.querySelectorAll('[data-cl26="index"], .cl26-ix').length,
          above, radius: getComputedStyle(th).borderTopLeftRadius + " " + getComputedStyle(th).borderTopRightRadius,
          heads: card.querySelectorAll('[data-cl26="group-head"]').length };
      });
      w1.check(`${w} · ${g} · precondition: grouped`, R.heads >= 2, `${R.heads} headings`);
      w1.check(`${w} · ${g} · nothing between the card's top edge and the column headings`, R.index === 0 && R.above.length === 0 && R.firstIsHeads && Math.abs(R.frameGap) <= 1 && R.gap <= 1.5,
        JSON.stringify({ gap: R.gap, frameGap: R.frameGap, index: R.index, above: R.above.slice(0, 4) }));
      w1.check(`${w} · ${g} · the headings take the card's 16px top corners`, R.radius === "16px 16px", R.radius);
    }
    /* grouped by Location */
    await open(page, w, "location");
    let G0 = await groups(page);
    w4.check(`${w} · population: a No location group exists`, G0.some((s) => s.k === "g:-"), G0.map((s) => s.label).join(" · "));
    w4.check(`${w} · "No location" is the last heading`, G0[G0.length - 1]?.label === "No location", G0.map((s) => s.label).join(" · "));
    w4.check(`${w} · its mark is the dotted ring (no flag)`, G0[G0.length - 1]?.mark === "nloc", `${G0[G0.length - 1]?.mark}`);
    const fi = await page.evaluate(() => {
      const hits: string[] = [];
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = tw.nextNode(); t; t = tw.nextNode()) if ((t.textContent ?? "").includes("fi fi-")) hits.push((t.parentElement?.className ?? "") + ": " + (t.textContent ?? "").slice(0, 40));
      return { hits, inner: document.body.innerText.includes("fi fi-"), flags: document.querySelectorAll('[data-cl26="group-flag"]').length };
    });
    w4.check(`${w} · no element's text contains "fi fi-"`, fi.hits.length === 0 && !fi.inner, JSON.stringify(fi.hits.slice(0, 3)));
    w4.check(`${w} · the country headings draw flags`, fi.flags === G0.filter((s) => s.k !== "g:-").length, `${fi.flags} flags`);
    /* W2 — fold the home group by a press, unfold by Enter */
    const home = G0.find((s) => s.k === "g:GB")!;
    w2.check(`${w} · population: the home group has rows`, !!home && home.rows.length > 1, `${home?.rows.length}`);
    w2.check(`${w} · every heading is a button, open`, G0.every((s) => s.role === "button" && s.expanded === "true"), JSON.stringify(G0.map((s) => [s.k, s.role, s.expanded])));
    await head(page, "g:GB").click(); await page.waitForTimeout(350);
    let G1 = await groups(page);
    let gb = G1.find((s) => s.k === "g:GB")!;
    w2.check(`${w} · pressed: its rows leave the page, aria-expanded="false"`, gb.rows.length === 0 && gb.expanded === "false", `${gb.rows.length} rows, ${gb.expanded}`);
    w2.check(`${w} · pressed: the count text is unchanged`, gb.n === home.n, `${gb.n} vs ${home.n}`);
    w2.check(`${w} · pressed: the other groups are untouched`, G1.filter((s) => s.k !== "g:GB").every((s) => s.rows.length === G0.find((x) => x.k === s.k)!.rows.length), "");
    const chev = await head(page, "g:GB").locator('[data-cl26="group-chev"]').evaluate((e) => getComputedStyle(e).transform);
    w2.check(`${w} · the chevron turned (rotate -90°)`, /matrix\(0(\.0+)?(e-\d+)?, -1, 1, 0/.test(chev.replace(/6\.12323e-17/g, "0")), chev);
    await page.mouse.move(2, 2);
    await page.screenshot({ path: `${DIR}/shots/location-one-folded-${w}.png` });
    /* W3 — Find opens every group; clearing restores the fold */
    const who = "Ferris";
    await find(page).fill(who); await page.waitForTimeout(500);
    let G2 = await groups(page);
    /* a match in one group only draws ONE section, so no heading at all (tidy v2: one group alone has none): the agent's row
       is what must show; where a heading is drawn it must read open */
    w3.check(`${w} · Find "${who}": the agent from the folded group shows`, G2.some((s) => s.rows.includes("clr-ferris")) && G2.every((s) => s.expanded !== "false"), JSON.stringify(G2.map((s) => [s.k, s.expanded, s.rows.length])));
    await find(page).fill(""); await page.waitForTimeout(500);
    G2 = await groups(page);
    gb = G2.find((s) => s.k === "g:GB")!;
    w3.check(`${w} · Find cleared: the group is folded again`, gb.expanded === "false" && gb.rows.length === 0, `${gb.rows.length} rows, ${gb.expanded}`);
    /* W2 — Enter unfolds */
    await head(page, "g:GB").focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(350);
    G1 = await groups(page);
    gb = G1.find((s) => s.k === "g:GB")!;
    w2.check(`${w} · Enter: its rows are back, aria-expanded="true", count unchanged`, gb.rows.length === home.rows.length && gb.expanded === "true" && gb.n === home.n, `${gb.rows.length} rows, ${gb.expanded}, ${gb.n}`);
    const ring = await head(page, "g:GB").evaluate((e) => ({ focus: document.activeElement === e, outline: getComputedStyle(e).outlineStyle }));
    w2.check(`${w} · the focused heading shows a ring`, ring.focus && ring.outline === "solid", JSON.stringify(ring));
    await page.keyboard.press(" "); await page.waitForTimeout(350);
    gb = (await groups(page)).find((s) => s.k === "g:GB")!;
    w2.check(`${w} · Space folds it`, gb.expanded === "false" && gb.rows.length === 0, `${gb.expanded}`);
  }
  w1.done(2 * 3 * 3); w2.done(2 * 8); w3.done(2 * 2); w4.done(2 * 5);
});
