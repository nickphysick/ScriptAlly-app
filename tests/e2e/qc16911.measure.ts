/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query card v169.1.1 — N1 a no-reply-means-no gone-quiet card: no Nudge, its line, Record it outlined · N2 an ordinary one:
 * "Heard back? Record it" opens Record a response · N3 a nib drawn under 16px is the solid silhouette, at 16 and over it
 * keeps the slit and hole (the svg's drawn content box, whatever size the mark was told).
 * QC16911_MUTATE=<lock|ALL>: that lock's own break, which must turn it red.
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { CARD, openCard169, openQc169, seed169 } from "./qc169Lib";
import { openRoute } from "./measure";

const DIR = "reports/query-card-v169-1-1", VP = { width: 1440, height: 900 };
const M = (process.env.QC16911_MUTATE ?? "").split(","), mut = (l: string) => M.includes(l) || M.includes("ALL");
test.setTimeout(900_000);
test.beforeAll(() => { mkdirSync(`${DIR}/captures`, { recursive: true }); mkdirSync(`${DIR}/ledger`, { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });
class Ledger {
  rows: { name: string; ok: boolean; got: string }[] = [];
  constructor(public id: string) {}
  check(name: string, ok: unknown, got: unknown) { const g = JSON.stringify(got); this.rows.push({ name, ok: !!ok, got: g }); console.log(`${this.id} ${ok ? "ok " : "RED"} ${name} — ${g.slice(0, 600)}`); }
  done(min: number) { writeFileSync(`${DIR}/ledger/${mut(this.id) ? "mutant-" : ""}${this.id}.json`, JSON.stringify(this.rows, null, 1)); expect(this.rows.length).toBeGreaterThanOrEqual(min); const bad = this.rows.filter((r) => !r.ok).map((r) => `${r.name} — ${r.got}`); if (mut(this.id)) expect(bad.length).toBeGreaterThan(0); else expect(bad).toEqual([]); }
}
const start = async (page: Page, l: string) => { await page.addInitScript((m) => { (window as unknown as { __qc168mut?: string[] }).__qc168mut = m; }, mut(l) ? [`169${l}`] : []); await openQc169(page, VP); };
const card = async (page: Page, k: string) => { expect(await openCard169(page, `q169-${k}`), k).toBe(true); await page.waitForTimeout(2800); };
const foot = (page: Page) => page.evaluate((c) => { const f = document.querySelector<HTMLElement>(`${c} [data-qc152='reply']`)!; return { lead: f.querySelector("[data-qc152='reply-lead']")?.textContent, sub: f.querySelector("[data-qc152='reply-sub']")?.textContent, btns: [...f.querySelectorAll("button")].map((b) => `${b.textContent}:${b.classList.contains("nv") ? "navy" : b.classList.contains("gh") ? "outline" : "link"}:${b.dataset.act}`), ul: [...f.querySelectorAll("button.k169-heard")].map((b) => getComputedStyle(b).textDecorationLine), fits: f.scrollWidth <= f.clientWidth + 1 && [...f.querySelectorAll<HTMLElement>("b, span, button")].every((x) => x.scrollWidth <= x.clientWidth + 1) }; }, CARD);
const shot = async (page: Page, n: string) => { if (M[0]) return; await page.mouse.move(2, 2); await page.waitForTimeout(300); const b = (await page.locator("[data-qp='panel']").first().boundingBox())!; await page.screenshot({ path: `${DIR}/captures/${n}.png`, clip: b }); };
const journey = async (page: Page) => page.locator("[data-rar='root']").waitFor({ timeout: 9000 }).then(() => true, () => false);

test("N1", async ({ page }) => {
  const L = new Ledger("N1"); await start(page, "N1");
  for (const w of [1440, 1366]) { await page.setViewportSize({ width: w, height: 900 }); await card(page, "quietnr"); const f = await foot(page); L.check(`${w}`, f.lead === "Gone quiet" && f.sub === "No reply means no from Greg" && JSON.stringify(f.btns) === JSON.stringify(["Record it:outline:resp", "Close the query:navy:close"]) && f.fits, f); await shot(page, `no-reply-means-no-${w}`); }
  if (!mut("N1")) { await page.locator(`${CARD} [data-act='resp']`).click(); L.check("Record it opens Record a response", await journey(page), ""); }
  L.done(2);
});
test("N2", async ({ page }) => {
  const L = new Ledger("N2"); await start(page, "N2");
  for (const w of [1440, 1366]) for (const k of ["quiet", "quiet1", "quiet2"]) { await page.setViewportSize({ width: w, height: 900 }); await card(page, k); const f = await foot(page); L.check(`${w} ${k}`, /^No reply since /.test(f.sub ?? "") && f.btns[0] === "Heard back? Record it:link:resp" && /^Nudge( again)?:outline:nudge$/.test(f.btns[1] ?? "") && f.btns[2] === "Close the query:navy:close" && f.ul[0] === "underline" && f.fits, f); if (k !== "quiet1") await shot(page, `ordinary-${k}-${w}`); }
  if (!mut("N2")) { await page.setViewportSize(VP); await page.locator(`${CARD} [data-k169='heard']`).click(); L.check("the link opens Record a response", await journey(page), ""); await openRoute(page, "/queries?q=q169-quiet1", VP); await page.waitForTimeout(2500); await page.locator(`${CARD} [data-qc168='band-more']`).click(); await page.locator("[data-act='replied']").click(); L.check("…as the menu item does", await journey(page), ""); }
  L.done(6);
});
test("N3", async ({ page }) => {
  const L = new Ledger("N3"); await start(page, "N3");
  const where = new Map<string, Set<number>>();
  const read = async (n: string) => {
    const r = await page.evaluate(() => [...document.querySelectorAll<SVGPathElement>("path")].filter((p) => (p.getAttribute("d") ?? "").startsWith("M12 5.2C") && p.getAttribute("fill") === "currentColor" && p.ownerSVGElement!.getClientRects().length > 0).map((p) => { const s = p.ownerSVGElement!, c = getComputedStyle(s); const w = parseFloat(c.width) - (c.boxSizing === "border-box" ? parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) : 0); const host = p.closest<HTMLElement>("[class]:not(svg):not(span[aria-hidden])"); return { w: Math.round(w * 10) / 10, cut: (p.getAttribute("d") ?? "").length > 120, at: `${host?.className?.toString().slice(0, 30)}${s.closest("[data-qc153='node'], .qr170-sn") ? " track" : ""}` }; }));
    for (const x of r) if (x.w < 16) (where.get(`${n}: ${x.at}`) ?? where.set(`${n}: ${x.at}`, new Set()).get(`${n}: ${x.at}`)!).add(x.w);
    const bad = r.filter((x) => (x.w < 16) === x.cut); L.check(`${n} (${r.length} nibs, ${r.filter((x) => x.w < 16).length} under 16)`, bad.length === 0, bad.slice(0, 6));
    if (!M[0] && r.some((x) => x.w < 16)) await page.screenshot({ path: `${DIR}/captures/nib-${n.replace(/[^a-z]+/gi, "-")}.png` });
  };
  await read("the Queries list");
  for (const k of ["offer", "told", "signed"]) { await card(page, k); await read(`card ${k} Tracking`); for (const t of ["agent", "materials", "notes"]) { await page.locator(`${CARD} [data-tab='${t}']`).click(); await page.waitForTimeout(400); await read(`card ${k} ${t}`); } }
  await page.locator(`${CARD} [data-qc149c='close']`).click(); await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Birds-eye/ }).or(page.getByRole("radio", { name: /Birds-eye/ })).or(page.getByRole("tab", { name: /Birds-eye/ })).first().click(); await page.waitForTimeout(2200); await read("Birds-eye");
  for (const [n, p] of [["Responses", "/queries/responses"], ["the Dashboard", "/dashboard"], ["the Contact list", "/agents"], ["To-do", "/todo"], ["Analytics", "/queries/analytics"], ["Manuscripts", "/manuscripts"], ["Packages", "/manuscripts/packages"]] as const) { await openRoute(page, p, VP); await page.waitForTimeout(2500); await read(n); }
  await openRoute(page, "/agents", VP); await page.waitForTimeout(1500); const row = page.locator(".aglist [data-cl26='row']", { hasText: "Ellery & Finch" }).first(); await row.scrollIntoViewIfNeeded(); await row.locator("[data-cl26='name']").click(); await page.waitForTimeout(1500); await read("the agent card");
  await openRoute(page, "/dashboard", VP); await page.waitForTimeout(800); await page.keyboard.press("Meta+k"); await page.waitForTimeout(500); await page.keyboard.type("Ellery"); await page.waitForTimeout(1500); await read("Search");
  await page.goto("/"); await page.waitForTimeout(2500); await read("the landing page");
  for (const [k, v] of where) console.log(`UNDER16 ${k} — ${[...v].join(", ")}px`);
  if (!M[0]) writeFileSync(`${DIR}/under16.json`, JSON.stringify([...where].map(([k, v]) => [k, [...v]]), null, 1));
  L.done(20);
});
