/**
 * Asked again v1.2 — "HOW MUCH MORE", SEEN. Five cases (seedHmm.mjs, `hmm-`) at 1288 and 1680, each logged through the
 * response journey from the query's card, then read on the card's thread, the To-do list's row and the send desk:
 *   next     the next 50 pages                 → "Pages 11 to 60", "60 of about 368 pages in all"
 *   blocked  up to page 8                      → blocked, Log it off, nothing logged
 *   end      up to page 400 (past the estimate) → "That’s about the whole manuscript." and still logged (pages never convert)
 *   again    synopsis only                     → "I sent it again": the card opens on the send's correction, no new step
 *   plus     the next 20 pages + Something else → "Pages 11 to 30", "a series outline"
 *
 * Emulator only (the seed writes `hmm-` documents into the imported snapshot, which exports nothing):
 *   npm run e2e:emu -- tests/e2e/howMuchMore.measure.ts --project=measure --workers=1
 * Shots and the ledger go to HMM_OUT (default: the OS temp dir).
 */
import { test, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { openRoute } from "./measure";
import { CARD, openCard169, openQc169 } from "./qc169Lib";

test.setTimeout(900_000);
const OUT = process.env.HMM_OUT ?? `${tmpdir()}/hmm-seen`;
const SIZES = [{ width: 1288, height: 800 }, { width: 1680, height: 1000 }];
const AGENTS: Record<number, Record<string, string>> = {
  1288: { next: "Nell Arden", blocked: "Bea Lowe", end: "Cy Moss", again: "Dot Pryce", plus: "Eli Quint" },
  1680: { next: "Fay Rook", blocked: "Gus Hale", end: "Ida Penn", again: "Jo Marsh", plus: "Kit Vale" },
};
type Check = { where: string; ok: boolean; detail: string };
const rows: Check[] = [];
const check = (where: string, ok: unknown, detail: string) => { rows.push({ where, ok: !!ok, detail: detail.slice(0, 700) }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail.slice(0, 240)}`); };
const shots: string[] = [];
const shot = async (page: Page, name: string) => { const p = `${OUT}/${name}.png`; await page.screenshot({ path: p }).catch(() => {}); shots.push(p); };
const txt = (s: string) => s.replace(/\s+/g, " ").trim();
const J = '[data-rar="root"], .laq.rar';
const jText = async (page: Page) => txt(await page.locator(J).first().innerText().catch(() => ""));

/** the card's reply button opens the response journey; then the reply ("asked for more") and the day (today) */
async function startJourney(page: Page, id: string): Promise<boolean> {
  if (!(await openCard169(page, id))) return false;
  await page.waitForTimeout(1200);
  await page.locator(`${CARD}[data-id='${id}'] [data-qc152='reply-btn']`).first().click({ timeout: 10_000 }).catch(() => {});
  const kind = page.locator('[data-rar="kind"][data-k="pr"]').first();
  if (!(await kind.waitFor({ timeout: 15_000 }).then(() => true, () => false))) return false;
  await kind.click();
  await page.locator('[data-rar="when-opt"][data-k="today"]').first().click({ timeout: 10_000 }).catch(() => {});
  return page.locator('[data-hmm="control"]').first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
}
async function typeN(page: Page, n: string) {
  const f = page.locator('[data-hmm="number"]').first();
  await f.fill(n); await f.press("Enter"); await page.waitForTimeout(300);
}
/** carry on through "Have you sent it yet?" (not yet) and record */
async function logIt(page: Page): Promise<boolean> {
  await page.locator('[data-rar="asked-go"]').first().click({ timeout: 10_000 });
  await page.locator('[data-rar="opt-row"][data-g="sentQ"][data-k="no"] button').first().click({ timeout: 10_000 });
  await page.locator('[data-rar="sent-go"]').first().click({ timeout: 10_000 });
  const rec = page.locator('[data-rar="record"]').first();
  await rec.waitFor({ timeout: 10_000 });
  await rec.click();
  return page.locator('[data-rar="done-btn"]').first().waitFor({ timeout: 20_000 }).then(() => true, () => false);
}
async function closeJourney(page: Page) {
  await page.locator('[data-rar="done-btn"]').first().click({ timeout: 5_000 }).catch(() => {});
  await page.keyboard.press("Escape").catch(() => {});
  await page.waitForTimeout(600);
}
async function cardThread(page: Page, id: string, name: string) {
  await openCard169(page, id);
  await page.waitForTimeout(1500);
  const t = txt(await page.locator(`${CARD}[data-id='${id}']`).first().innerText().catch(() => ""));
  await shot(page, name);
  return t;
}
async function todoRow(page: Page, vp: { width: number; height: number }, who: string, name: string) {
  await openRoute(page, "/todo", vp);
  await page.locator('[data-tws="list"], [data-twr="unfold"]').first().waitFor({ timeout: 60_000 }).catch(() => {});
  if (!(await page.locator('[data-tws="list"]').first().isVisible().catch(() => false))) await page.locator('[data-twr="unfold"]').first().click().catch(() => {});
  await page.waitForTimeout(2000);
  const r = page.locator("[data-tws-row]").filter({ hasText: who }).first();
  const found = await r.waitFor({ state: "attached", timeout: 10_000 }).then(() => true, () => false);
  const row = found ? txt(await r.innerText().catch(() => "")) : "";
  await shot(page, `${name}-list`);
  let desk = "";
  if (found) {
    await r.scrollIntoViewIfNeeded().catch(() => {}); await r.click().catch(() => {}); await page.waitForTimeout(2000);
    desk = txt(await page.locator('[data-tws="desk"]').first().innerText().catch(() => ""));
    await shot(page, `${name}-desk`);
  }
  return { found, row, desk };
}

test("Asked again v1.2 — How much more, five cases seen", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  page.setDefaultTimeout(30_000);
  console.log(execSync("node tests/e2e/seedHmm.mjs", { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" }).trim());
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });

  for (const vp of SIZES) {
    const w = vp.width, A = AGENTS[w];
    const F = (k: string) => A[k].split(" ")[0];
    await openQc169(page, vp);

    /* 1 — the next 50 pages */
    {
      const id = `hmm-next-${w}`;
      const ok = await startJourney(page, id);
      const j = await jText(page);
      await shot(page, `${w}-next-journey`);
      check(`${w} next: the control under "${F("next")} asked for more"`, ok && j.includes(`${F("next")} asked for more`) && /How much more/i.test(j), j.slice(0, 400));
      check(`${w} next: "${F("next")} will have 60 of about 368 pages", key "pages 1 to 10" / "pages 11 to 60"`, j.includes(`${F("next")} will have 60 of about 368 pages`) && /Already sent: pages 1 to 10/.test(j) && /This request: pages 11 to 60/.test(j), j.slice(0, 600));
      check(`${w} next: logged`, ok && await logIt(page), "");
      await closeJourney(page);
      const c = await cardThread(page, id, `${w}-next-card`);
      check(`${w} next card: "${F("next")} asked for more", "Pages 11 to 60", "60 of about 368 pages in all", "Partial requested", no "More requested"`,
        c.includes(`${F("next")} asked for more`) && c.includes("Pages 11 to 60") && c.includes("60 of about 368 pages in all") && !/More requested/.test(c), c.slice(0, 700));
    }
    /* 2 — up to page 8: blocked */
    {
      const id = `hmm-blocked-${w}`;
      const ok = await startJourney(page, id);
      await page.locator('[data-hmm="mode"] [data-k="upto"]').first().click().catch(() => {});
      await typeN(page, "8");
      const j = await jText(page);
      await shot(page, `${w}-blocked-journey`);
      const go = await page.locator('[data-rar="asked-go"]').count();
      check(`${w} blocked: "${F("blocked")} already has up to page 10. Pick a later page." and Log it is off`, ok && j.includes(`${F("blocked")} already has up to page 10. Pick a later page.`) && go === 0, `${j.slice(0, 400)} | asked-go: ${go}`);
      await page.keyboard.press("Escape").catch(() => {}); await page.locator('[data-rar="leave-discard"]').first().click({ timeout: 3_000 }).catch(() => {});
      await page.waitForTimeout(600);
      const c = await cardThread(page, id, `${w}-blocked-card`);
      check(`${w} blocked card: nothing logged (no "asked for more")`, !c.includes("asked for more"), c.slice(0, 400));
    }
    /* 3 — up to page 400: past the estimate in pages, not converted, still logged */
    {
      const id = `hmm-end-${w}`;
      const ok = await startJourney(page, id);
      await page.locator('[data-hmm="mode"] [data-k="upto"]').first().click().catch(() => {});
      await typeN(page, "400");
      const j = await jText(page);
      await shot(page, `${w}-end-journey`);
      check(`${w} end: "That’s about the whole manuscript." + the full-manuscript advice, not converted`, ok && j.includes("That’s about the whole manuscript.") && j.includes(`If ${F("end")} asked for all of it, choose the full manuscript option.`), j.slice(0, 500));
      check(`${w} end: logged`, ok && await logIt(page), "");
      await closeJourney(page);
      const c = await cardThread(page, id, `${w}-end-card`);
      check(`${w} end card: a partial request for more (Partial requested), the range "Pages 11 to 400"`, c.includes(`${F("end")} asked for more`) && c.includes("Pages 11 to 400") && !/asked for your full/.test(c), c.slice(0, 600));
    }
    /* 4 — synopsis only: "I sent it again" */
    {
      const id = `hmm-again-${w}`;
      const ok = await startJourney(page, id);
      await page.locator('[data-hmm="also-open"]').first().click().catch(() => {});
      await page.locator('[data-hmm="also"][data-k="syn"]').first().click().catch(() => {});
      await typeN(page, "");
      const j = await jText(page);
      await shot(page, `${w}-again-journey`);
      check(`${w} again: "${F("again")} already has your synopsis", button "I sent it again"`, ok && j.includes(`${F("again")} already has your synopsis`) && j.includes("I sent it again"), j.slice(0, 500));
      await page.locator('[data-rar="asked-again"]').first().click({ timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(2500);
      const body = txt(await page.locator("body").innerText().catch(() => ""));
      await shot(page, `${w}-again-card`);
      check(`${w} again: the card opens on the send's correction ("I sent it again", "It didn’t arrive the first time")`, /It didn.t arrive the first time/.test(body), body.slice(0, 500));
      await page.keyboard.press("Escape").catch(() => {}); await page.waitForTimeout(500);
    }
    /* 5 — the next 20 pages and "Something else" (the page again: the correction left the card open) */
    await openQc169(page, vp);
    {
      const id = `hmm-plus-${w}`;
      const ok = await startJourney(page, id);
      await page.locator('[data-hmm="pill"][data-q="20"]').first().click().catch(() => {});
      await page.locator('[data-hmm="also-open"]').first().click().catch(() => {});
      await page.locator('[data-hmm="also"][data-k="other"]').first().click().catch(() => {});
      await page.locator('[data-hmm="other-tx"]').first().fill("a series outline").catch(() => {});
      const j = await jText(page);
      await shot(page, `${w}-plus-journey`);
      check(`${w} plus: "30 of about 368 pages", "Plus: a series outline"`, ok && j.includes(`${F("plus")} will have 30 of about 368 pages`) && /Plus: a series outline/.test(j), j.slice(0, 500));
      check(`${w} plus: logged`, ok && await logIt(page), "");
      await closeJourney(page);
      const c = await cardThread(page, id, `${w}-plus-card`);
      check(`${w} plus card: "Pages 11 to 30", "a series outline"`, c.includes("Pages 11 to 30") && /a series outline/i.test(c), c.slice(0, 600));
    }

    /* the To-do list: each logged case's row and desk; the two that logged nothing keep no send row */
    for (const k of ["next", "end", "plus", "blocked", "again"]) {
      const t = await todoRow(page, vp, A[k], `${w}-${k}-todo`);
      if (k === "next") check(`${w} To-do next: "Send ${F(k)} more", "${A[k]} · Pages 11 to 60, synopsis"? (synopsis not asked: "${A[k]} · Pages 11 to 60")`, t.found && t.row.includes(`Send ${F(k)} more`) && t.row.includes(`${A[k]} · Pages 11 to 60`), t.row);
      if (k === "next") check(`${w} desk next: "Once sent, ${F(k)} will have 60 of about 368 pages"`, t.desk.includes(`Once sent, ${F(k)} will have 60 of about 368 pages`), t.desk.slice(0, 600));
      if (k === "end") check(`${w} To-do end: "${A[k]} · Pages 11 to 400"`, t.found && t.row.includes(`${A[k]} · Pages 11 to 400`), t.row);
      if (k === "plus") check(`${w} To-do plus: "${A[k]} · Pages 11 to 30, a series outline"`, t.found && t.row.includes(`${A[k]} · Pages 11 to 30, a series outline`), t.row);
      if (k === "plus") check(`${w} desk plus: "Once sent, ${F(k)} will have 30 of about 368 pages"; the sample starts at page 11`, t.desk.includes(`Once sent, ${F(k)} will have 30 of about 368 pages`), t.desk.slice(0, 600));
      if (k === "blocked" || k === "again") check(`${w} To-do ${k}: no send row`, !t.found || !/Send .* more/.test(t.row), t.row || "(no row)");
    }
  }
  writeFileSync(`${OUT}/ledger.json`, JSON.stringify({ rows, shots }, null, 2));
  console.log(`hmm: ${rows.filter((r) => r.ok).length} of ${rows.length} checks pass; shots in ${OUT}`);
});
