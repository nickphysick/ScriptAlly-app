/**
 * Query card v169, P1 — THE PHONE IS UNCHANGED. At 390 wide, every element of every phone surface that draws a query (the
 * query sheet at each stage, an Offer's included, My queries, Birds-eye, Today, the To-do's card, Responses, the landing):
 * its tag, class and every computed style. Captured on the base build (QC169_P1=base), compared on this one.
 *
 *   QC169_P1=base  writes reports/query-card-v169/p1-base.json.gz ; otherwise compares.  QC169_MUTATE=P1 breaks it.
 */
import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { seed169 } from "./qc169Lib";
import { openRoute } from "./measure";

const OUT = process.env.QC169_P1_FILE ?? "reports/query-card-v169/p1-base.json.gz";
const BASE = process.env.QC169_P1 === "base";
const VP = { width: 390, height: 844 };
test.setTimeout(900_000);
test.beforeAll(() => { mkdirSync("reports/query-card-v169", { recursive: true }); seed169(); });
test.afterAll(() => { seed169("--clean"); });

test("P1 · the phone, element by element", async ({ page }) => {
  /* signed in at a desktop width (the harness's form), then the same session at 390 */
  await openRoute(page, "/queries", { width: 1440, height: 900 });
  await page.setViewportSize(VP);
  const go = async (path: string) => { await page.goto(path); await page.waitForTimeout(2200); };
  const out: Record<string, string[]> = {};
  const read = async (name: string) => {
    await page.waitForTimeout(1800);
    if ((process.env.QC169_MUTATE ?? "").includes("P1")) await page.addStyleTag({ content: ".qc152, [data-pqs] { letter-spacing: 1px !important; }" });
    out[name] = await page.evaluate(() => {
      document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* endless */ a.cancel(); } });
      return [...document.querySelectorAll<HTMLElement>("body *")].filter((e) => e.getClientRects().length && !e.closest("script, style, .grecaptcha-badge")).map((e) => {
        const s = getComputedStyle(e);
        const keep = ["color", "background-color", "background-image", "box-shadow", "border-top-color", "border-radius", "font", "letter-spacing", "padding", "margin", "display", "position", "opacity", "rotate", "fill", "stroke", "stroke-width"].map((k) => s.getPropertyValue(k)).join("|");
        const d = e.tagName.toLowerCase() === "path" ? e.getAttribute("d") : "";
        return `${e.tagName}.${typeof e.className === "string" ? e.className : (e.getAttribute("class") ?? "")} ${d} ${[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join("")} :: ${keep} :: ${e.offsetWidth ?? ""}x${e.offsetHeight ?? ""}`;
      });
    });
  };
  /* the phone's query card: its own sheet, each tab, at each stage (the Offer and Signed ones are what D must not touch) */
  for (const k of ["queried", "partial", "full", "offer", "closed", "rr", "signed", "nudge1", "quiet2"]) {
    await go("/queries/all");
    const row = page.locator(`[data-id='q169-${k}']:visible`).first();
    await row.scrollIntoViewIfNeeded();
    await row.click();
    await page.locator("[data-pqs='sheet']").waitFor({ timeout: 10_000 });
    await page.waitForTimeout(900);
    await read(`sheet ${k}`);
    for (const tb of ["Agent", "Materials", "Notes"]) {
      const b = page.locator("[data-pqs='sheet'] [role='tab'], [data-pqs='sheet'] [data-pqs='tab'], [data-pqs='sheet'] button").filter({ hasText: new RegExp(`^${tb}`) }).first();
      if (await b.count()) { await b.click({ force: true }).catch(() => {}); await read(`sheet ${k} ${tb}`); }
    }
  }
  for (const p of ["/queries", "/dashboard", "/todo", "/queries/responses", "/agents", "/queries/analytics"]) { await go(p); await read(p); }
  await page.goto("/"); await page.waitForTimeout(1500);
  const shape = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length]));
  console.log("P1 population", JSON.stringify(shape));
  for (const [k, n] of Object.entries(shape)) expect(n, `${k}: an empty page proves nothing`).toBeGreaterThan(30);
  expect(Object.keys(out).filter((k) => k.startsWith("sheet")).length, "the sheets, with their tabs").toBeGreaterThanOrEqual(21);
  for (const [k, v] of Object.entries(out)) if (k.startsWith("sheet")) expect(v.some((x) => /pqs-strip/.test(x)), `${k}: the sheet is open`).toBe(true);
  if (BASE) { writeFileSync(OUT, gzipSync(JSON.stringify(out))); return; }
  expect(existsSync(OUT), "no base capture").toBe(true);
  const base = JSON.parse(gunzipSync(readFileSync(OUT)).toString()) as Record<string, string[]>;
  const bad: string[] = [];
  for (const k of Object.keys(base)) {
    const a = base[k], b = out[k] ?? [];
    if (a.length !== b.length) bad.push(`${k}: ${a.length} elements, now ${b.length}`);
    let n = 0;
    for (let i = 0; i < Math.min(a.length, b.length) && n < 4; i++) if (a[i] !== b[i]) { n++; bad.push(`${k} #${i}\n  was ${a[i].slice(0, 420)}\n  now ${b[i].slice(0, 420)}`); }
  }
  if (bad.length) console.log(bad.slice(0, 24).join("\n"));
  if ((process.env.QC169_MUTATE ?? "").includes("P1")) expect(bad.length).toBeGreaterThan(0);
  else expect(bad.length, bad.slice(0, 6).join("\n")).toBe(0);
});
