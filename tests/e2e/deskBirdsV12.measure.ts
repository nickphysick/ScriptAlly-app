/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.2 — what is left of its locks: the phone's shared wording (V12-12). Its desktop half is retired
 * into deskBirdsV14.measure.ts (v1.4 moved the names to a column and put the List's words on the bars).
 * Run (through the slot): npm run e2e:emu -- tests/e2e/deskBirdsV12.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";

const DIR = "reports/desktop-birds-eye-world-v1-2";
const SHOTS = process.env.DBW_SHOTS === "1";
const OLD = [/No reply date yet/, /\bReply by\b/, /\bdays? past\b/, /\bwks past\b/, /\bOffer in\b/, /Waiting, reply by/, /Still to send/,
  /Waiting, no reply date(?! set)/, /No reply date given/, /A pass came in/, /A nudge might help/];

type Row = { lock: string; where: string; ok: boolean; detail: string };
class Ledger {
  rows: Row[] = [];
  data: Record<string, unknown> = {};
  constructor(public part: string) {}
  check(lock: string, where: string, ok: boolean, detail: unknown = "") { this.rows.push({ lock, where, ok: !!ok, detail: (typeof detail === "string" ? detail : JSON.stringify(detail)).slice(0, 900) }); }
  done(floor: number) {
    mkdirSync(`${DIR}/ledger`, { recursive: true });
    writeFileSync(`${DIR}/ledger/${this.part}.json`, JSON.stringify({ rows: this.rows, data: this.data }, null, 1));
    const red = this.rows.filter((r) => !r.ok);
    for (const r of red.slice(0, 40)) console.log(`  ✗ ${r.lock} · ${r.where} — ${r.detail.slice(0, 400)}`);
    console.log(`  ${this.part}: ${this.rows.length} readings, ${red.length} red`);
    expect(this.rows.length, "fewer readings than the locks need").toBeGreaterThanOrEqual(floor);
    expect(red.map((r) => `${r.lock} · ${r.where} — ${r.detail.slice(0, 400)}`)).toEqual([]);
  }
}

/* V12-12 — the phone: the same wording, at its one source */
test("phone Birds-eye wording at 390", async ({ page }) => {
  test.setTimeout(180_000);
  const L = new Ledger("phone");
  await openRoute(page, "/dashboard", { width: 1440, height: 900 });
  await page.setViewportSize({ width: 390, height: 784 });
  await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); } catch { /* */ } });
  await page.goto("/queries/all?view=birds");
  await page.locator('[data-bw="world"]').first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1600);
  const heads = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-bw="group"]')].map((g) => g.dataset.t ?? ""));
  L.data.heads = heads;
  L.check("V12-12", "phone heading \"No reply date set\"", heads.includes("No reply date set") && !heads.includes("No reply date yet"), heads);
  const levels: Record<string, string[]> = {};
  for (const t of ["Weeks", "Months", "All"]) {
    const chip = page.locator('[data-bw="level-chip"]');
    if ((await chip.count()) && (await chip.getAttribute("aria-expanded")) !== "true") { await chip.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(250); }
    await page.locator(`[data-bw="level"][data-t="${t}"]`).click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(800);
    levels[t] = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-bw="world"] .bw-bar small')].map((s) => s.textContent ?? "").filter((x) => /by /.test(x)));
    if (t === "Weeks" && SHOTS) { mkdirSync(DIR, { recursive: true }); await page.screenshot({ path: `${DIR}/phone-weeks.png` }); }
  }
  L.data.aheadByLevel = levels;
  const all = Object.values(levels).flat();
  L.check("V12-12", "phone in-bar: \"Expect reply by\" / \"Send by\", never \"Reply by\"", all.every((x) => /^(Expect reply by|Send by) /.test(x) || /^\d+ \w+$/.test(x)), all.slice(0, 10));
  const said = await page.locator('[data-bw="world"]').first().innerText();
  const old = OLD.filter((re) => re.test(said)).map(String);
  L.check("V12-12", "no old wording in the phone's Birds-eye", old.length === 0, old);
  L.done(3);
});
