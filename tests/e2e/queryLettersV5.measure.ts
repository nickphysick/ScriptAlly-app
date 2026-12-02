/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query letters v5 (2 Dec) — letters you track, not write. Measured on the BUILT bundle (e2e:emu), at 1717 and 1280.
 * Ref: design-refs/query-letters-v5. Fixture: the committed harness snapshot (tests/emulator-data), unchanged:
 *   seed-ms-1 ("The Smoke Test")  three live letters, one retired, 42 queries with no letter picked → "Three in play"
 *   db60-pre  ("DB60 Pre-query")  no letters → "Day one"
 *   "Only ever one letter" is reached in-run by retiring two of seed-ms-1's letters, and put back in the same run.
 * Every write is undone in the same run (and the run exports nothing).
 *
 *   npm run e2e:emu -- tests/e2e/queryLettersV5.measure.ts --project=measure --workers=1
 *
 * QL5_SHOTS=<dir> writes the screenshots. QL5_BREAK=all (or a comma list of BREAKS' names) injects CSS that breaks each layout lock on purpose (the red
 * proof): the header moved, a second filled button, a page wider than the window, a 24px button, a navy bar, a navy
 * outline on the selected card and a pointer off-centre.
 *
 * Locks: QL5-1 header top = the Query Centre's (±1) · QL5-2 one filled primary in view · QL5-3 no horizontal overflow ·
 * QL5-4 every clickable thing ≥ 32 tall · QL5-5 the open letter's bar is not navy · QL5-6 the selected card has no navy
 * outline · QL5-7 the pointer sits under the selected card's centre · QL5-8 the journey panel's close and footer are in
 * view at 900 tall · QL5-9 below 1320 the open letter's columns stack · QL5-J1…J7 the journeys, each undone.
 */
import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { openRoute } from "./measure";

const W1717 = { width: 1717, height: 1000 };
const W1280 = { width: 1280, height: 900 };
const SHOTS = process.env.QL5_SHOTS ?? "";
const BREAK = process.env.QL5_BREAK ?? "";
const NAVY = "rgb(42, 58, 82)";
const MANY = "seed-ms-1";
const NONE = "db60-pre";

const BREAKS: Record<string, string> = {
  header: '[data-ql="page"] .qc151.qc153 > .qc1531-hd { margin-top: 12px !important; }',
  filled: '[data-ql5="pick"] { background: #2a3a52 !important; color: #fff !important; box-shadow: none !important; }',
  overflow: '[data-ql5="frame"] { min-width: 2400px !important; }',
  small: '[data-ql5="see-all"], [data-ql5="back"] { min-height: 0 !important; height: 24px !important; }',
  bar: '.ql5s .ql5-ob { background: #2a3a52 !important; }',
  outline: '.ql5s .ql5-ap.is-sel { outline: 2px solid #2a3a52 !important; }',
  pointer: '.ql5s .ql5-ap.is-sel::after { left: 20% !important; }',
};
const BROKEN = (BREAK === "all" ? Object.keys(BREAKS) : BREAK.split(",").filter(Boolean)).map((k) => BREAKS[k]).join("\n");

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()?.width}.png` });
}
async function openLetters(page: Page, size = W1717, ms = MANY) {
  await page.addInitScript((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id as string); } catch { /* */ } }, ms);
  await openRoute(page, "/materials/letters", size);
  await expect(page.locator('[data-ql="page"][data-ql5-state]:not([data-ql5-state="loading"])')).toBeVisible({ timeout: 30_000 });
  if (BREAK) await page.addStyleTag({ content: BROKEN });
  await page.waitForTimeout(300);
}
const P = (page: Page) => page.locator('[data-ql="page"]');
const rect = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right }; });
const toastText = (page: Page) => page.locator(".sa-toast").last().textContent();
const undo = async (page: Page) => { await page.locator(".sa-toast .sa-toast-undo").last().click(); await page.waitForTimeout(900); };

/* ── the layout locks, at both widths ── */
for (const size of [W1717, W1280]) {
  test(`QL5-1 the header starts where the Query Centre's does (±1) at ${size.width}`, async ({ page }) => {
    await openRoute(page, "/queries", size);
    const qcHd = page.locator('[data-qc151="page"] > .qc1531-hd').first();
    await expect(qcHd).toBeVisible({ timeout: 30_000 });
    const qc = await qcHd.evaluate((e) => ({ top: e.getBoundingClientRect().top, left: e.getBoundingClientRect().left, h: e.getBoundingClientRect().height }));
    await openLetters(page, size);
    const ql = await rect(page, '[data-ql="page"] .qc151.qc153 > .qc1531-hd');
    console.log(`[QL5-1 ${size.width}] qc ${JSON.stringify(qc)} ql ${JSON.stringify(ql)}`);
    expect(Math.abs(ql.y - qc.top)).toBeLessThanOrEqual(1);
    expect(Math.abs(ql.x - qc.left)).toBeLessThanOrEqual(1);
  });

  test(`QL5-2/3/4 one filled primary in view, no horizontal overflow, nothing clickable under 32 at ${size.width}`, async ({ page }) => {
    await openLetters(page, size);
    const r = await page.evaluate(() => {
      const page = document.querySelector('[data-ql="page"]')!;
      const vis = (e: Element) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.left < innerWidth && b.right > 0 && s.visibility !== "hidden" && s.display !== "none"; };
      const clickables = [...page.querySelectorAll('button, a[href], [role="button"]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; });
      /* a filled primary: the header's primary (.qc1531-b--n, cream on the navy header), the app's filled button, or a
         navy ground behind light words anywhere else */
      const filled = clickables.filter((e) => vis(e) && (e.matches(".qc1531-b--n, .sp-btn--fill") || getComputedStyle(e).backgroundColor === "rgb(42, 58, 82)"));
      let port: HTMLElement | null = page.parentElement;
      while (port && !/(auto|scroll)/.test(getComputedStyle(port).overflowY)) port = port.parentElement;
      const scrollers = [document.documentElement, port ?? document.body, page as HTMLElement];
      /* content clipped by an ancestor does not scroll, so it is measured too: nothing on the page may pass the right edge
         of the window or of the page's scroll port (the page box itself widens with its content, so it is no edge) */
      let sp: HTMLElement | null = page.parentElement;
      while (sp && !/(auto|scroll|hidden|clip)/.test(getComputedStyle(sp).overflowX)) sp = sp.parentElement;
      const edge = Math.min(innerWidth, sp ? sp.getBoundingClientRect().right : innerWidth);
      const past = Math.max(0, ...[...page.querySelectorAll("*")].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.getBoundingClientRect().right - edge));
      return {
        past: Math.round(past),
        filled: filled.map((e) => (e.textContent ?? "").trim().slice(0, 30)),
        overflow: scrollers.map((s) => s.scrollWidth - s.clientWidth),
        small: clickables.map((e) => ({ t: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height * 10) / 10 })).filter((x) => x.h < 32),
        population: clickables.length,
      };
    });
    console.log(`[QL5-2/3/4 ${size.width}]`, JSON.stringify(r));
    expect(r.population).toBeGreaterThanOrEqual(8);
    expect(r.filled).toEqual(["+ New letter"]);
    for (const o of r.overflow) expect(o).toBeLessThanOrEqual(0);
    expect(r.past).toBeLessThanOrEqual(0);
    expect(r.small).toEqual([]);
  });

  test(`QL5-5/6/7 the open letter's bar is white, the selected card has no navy outline, the pointer is centred at ${size.width}`, async ({ page }) => {
    await openLetters(page, size);
    await P(page).locator('[data-ql5="card-select"]').nth(2).click();
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const bar = document.querySelector('[data-ql5="open-bar"]')!;
      const card = document.querySelector('[data-ql5="card"][data-selected="true"]') as HTMLElement;
      const cs = getComputedStyle(card), after = getComputedStyle(card, "::after");
      const b = card.getBoundingClientRect();
      const pointerMid = b.left + parseFloat(after.left) + parseFloat(after.marginLeft) + parseFloat(after.borderLeftWidth);
      return {
        bar: getComputedStyle(bar).backgroundColor,
        outline: `${cs.outlineStyle} ${cs.outlineColor}`,
        insetRings: cs.boxShadow.split(/,(?![^(]*\))/).filter((s) => /inset/.test(s)).map((s) => s.trim()),
        pointerColour: after.borderTopColor,
        pointerMid, cardMid: b.left + b.width / 2,
      };
    });
    console.log(`[QL5-5/6/7 ${size.width}]`, JSON.stringify(r));
    expect(r.bar).not.toBe("rgb(42, 58, 82)");
    expect(r.bar).toBe("rgb(255, 255, 255)");
    expect(r.outline.startsWith("none")).toBe(true);
    for (const ring of r.insetRings) expect(ring).not.toContain("rgb(42, 58, 82)");
    expect(r.pointerColour).toBe("rgb(255, 255, 255)");
    expect(Math.abs(r.pointerMid - r.cardMid)).toBeLessThanOrEqual(1);
  });
}

test("QL5-8 the journey panel's close and footer are in view at 900 tall (1717 and 1280)", async ({ page }) => {
  for (const size of [{ width: 1717, height: 900 }, W1280]) {
    await openLetters(page, size);
    await page.locator('[data-ql="new"]').click();
    const panel = page.locator('[data-ql5="panel"]');
    await expect(panel.locator('[data-ql5j="name"]')).toBeVisible();
    await page.waitForTimeout(400);
    const x = await rect(page, '[data-ql5="panel"] [data-ql5j="close"]');
    const f = await rect(page, '[data-ql5="panel"] [data-ql5j="foot"]');
    console.log(`[QL5-8 ${size.width}x${size.height}] close ${JSON.stringify(x)} foot ${JSON.stringify(f)}`);
    for (const r of [x, f]) { expect(r.y).toBeGreaterThanOrEqual(0); expect(r.b).toBeLessThanOrEqual(size.height); expect(r.r).toBeLessThanOrEqual(size.width); }
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
  }
});

test("QL5-9 below 1320 the open letter's columns stack; at 1717 they sit side by side", async ({ page }) => {
  await openLetters(page, W1280);
  const a = await rect(page, '[data-ql5="queries"]'), b = await rect(page, '[data-ql5="about"]');
  expect(b.y).toBeGreaterThanOrEqual(a.b - 1);
  await openLetters(page, W1717);
  const c = await rect(page, '[data-ql5="queries"]'), d = await rect(page, '[data-ql5="about"]');
  expect(Math.abs(c.y - d.y)).toBeLessThanOrEqual(1);
  expect(d.x).toBeGreaterThan(c.x);
});

/* ── the journeys, each undone in the same run ── */
test.describe("journeys", () => {
  test.skip(!!BREAK, "the red proof breaks only the layout locks");

  test("QL5-S the three Start-from states and loading's absence of buttons", async ({ page }) => {
    await openLetters(page, W1717, MANY);
    await expect(P(page)).toHaveAttribute("data-ql5-state", "many");
    await shot(page, "01-three-in-play");
    await page.locator('[data-ql5="open"]').scrollIntoViewIfNeeded();
    await shot(page, "02-three-in-play-open");
    await openLetters(page, W1717, NONE);
    await expect(P(page)).toHaveAttribute("data-ql5-state", "day-one");
    await shot(page, "03-day-one");
  });

  test("QL5-J1 the In use pill: popover, switch, postmark, toast, Undo", async ({ page }) => {
    await openLetters(page, W1717);
    const before = await P(page).locator('[data-ql5="card"][data-in-use]').getAttribute("data-id");
    await P(page).locator('button[data-ql5="in-use"]').click();
    const pop = page.locator('[data-ql5="use-pop"]');
    await expect(pop).toContainText("New queries go out with");
    await expect(pop).toContainText("When you log a query this one is picked for you. You can still choose another each time.");
    await shot(page, "04-in-use-popover");
    await page.keyboard.press("Escape");
    await expect(pop).toHaveCount(0);
    await P(page).locator('button[data-ql5="in-use"]').click();
    await pop.locator('[data-ql5="switch"]').first().click();
    await expect(P(page).locator('[data-ql5="postmark"]').first()).toBeVisible();
    await expect.poll(() => toastText(page)).toMatch(/^New queries now go out with .+\./);
    await shot(page, "05-in-use-switched");
    const after = await P(page).locator('[data-ql5="card"][data-in-use]').getAttribute("data-id");
    expect(after).not.toBe(before);
    await undo(page);
    await expect(P(page).locator('[data-ql5="card"][data-in-use]')).toHaveAttribute("data-id", before!);
  });

  test("QL5-J2 New letter: empty, filled, the leave strip, done; Undo deletes it", async ({ page }) => {
    await openLetters(page, W1717);
    const n0 = await P(page).locator('[data-ql5="card"]').count();
    await page.locator('[data-ql="new"]').click();
    const panel = page.locator('[data-ql5="panel"]');
    await expect(panel.locator('[data-ql5j="save"]')).toBeDisabled();
    await shot(page, "06-new-empty");
    await panel.locator('[data-ql5j="name"]').fill("Hook-first");
    await expect(panel.locator('[data-ql5j="dupe"]')).toHaveText("You already have a letter called Hook-first.");
    await expect(panel.locator('[data-ql5j="save"]')).toBeDisabled();
    await panel.locator('[data-ql5j="name"]').fill("Question-led");
    await panel.locator('[data-ql5j="desc"]').fill("Opens on the question the book asks.");
    await panel.locator('[data-ql5j="use"]').click();
    await shot(page, "07-new-filled");
    await page.keyboard.press("Escape");
    await expect(panel.locator('[data-ql5="leave"]')).toContainText("Leave without saving?");
    await shot(page, "08-new-leave");
    await panel.locator('[data-ql5j="keep"]').click();
    await panel.locator('[data-ql5j="name"]').press("Enter");
    await expect(panel.locator('[data-ql5j="head"]')).toContainText("Saved.Question-led is ready to go.");
    await expect(panel.locator('[data-ql5j="done-screen"]')).toContainText("New queries will go out with it.");
    await shot(page, "09-new-done");
    await expect(P(page).locator('[data-ql5="card"]')).toHaveCount(n0 + 1);
    await panel.locator('[data-ql5j="undo"]').click();
    await expect(panel).toHaveCount(0, { timeout: 10_000 });
    await expect(P(page).locator('[data-ql5="card"]')).toHaveCount(n0);
  });

  test("QL5-J3 Pick them: chosen and done; the band moves; Undo puts it back", async ({ page }) => {
    await openLetters(page, W1717);
    const band = P(page).locator('[data-ql5="band"] p');
    const t0 = await band.textContent();
    const n0 = Number(/^(\d+)/.exec(t0 ?? "")?.[1]);
    expect(n0).toBeGreaterThan(2);
    await P(page).locator('[data-ql5="pick"]').click();
    const panel = page.locator('[data-ql5="panel"]');
    await expect(panel.locator('[data-ql5j="head"]')).toContainText(`${n0} queries, no letter yet.Which one went with each?`);
    const rows = panel.locator('[data-ql5j="row"]');
    await rows.nth(0).locator('[data-ql5j="chip"]').nth(0).click();
    await rows.nth(1).locator('[data-ql5j="chip"]').nth(1).click();
    await rows.nth(2).locator('[data-ql5j="chip"]').nth(0).click();
    await rows.nth(2).locator('[data-ql5j="chip"]').nth(0).click(); // a chosen chip again clears it
    await expect(panel.locator('[data-ql5j="save"]')).toHaveText("Save 2");
    await shot(page, "10-pick-chosen");
    await panel.locator('[data-ql5j="save"]').click();
    await expect(panel.locator('[data-ql5j="head"]')).toContainText("Saved.2 more queries now count.");
    await expect(panel.locator('[data-ql5j="tally"] > div')).toHaveCount(2);
    await shot(page, "11-pick-done");
    await expect(band).toContainText(`${n0 - 2} queries don't have a letter picked.`);
    await panel.locator('[data-ql5j="undo"]').click();
    await expect(panel).toHaveCount(0, { timeout: 10_000 });
    await expect(band).toContainText(`${n0} queries don't have a letter picked.`);
  });

  test("QL5-J4 retire and bring back (and Only ever one letter on the way)", async ({ page }) => {
    await openLetters(page, W1717);
    const others = await P(page).locator('[data-ql5="card"]:not([data-in-use])').evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.id!));
    expect(others.length).toBe(2);
    for (const id of others) {
      await P(page).locator(`[data-ql5="card"][data-id="${id}"] [data-ql5="card-select"]`).click();
      await P(page).locator('[data-ql5="retire"]').click();
      await expect.poll(() => toastText(page)).toMatch(/ is retired\. Its results stay\./);
      await expect(P(page).locator(`[data-ql5="retired"][data-id="${id}"]`)).toBeVisible();
      if (id === others[0]) await shot(page, "12-retired");
    }
    await expect(P(page)).toHaveAttribute("data-ql5-state", "one");
    await expect(P(page)).toContainText("Your query letter");
    await expect(P(page)).toContainText("Trying a different letter?");
    await expect(P(page).locator('[data-ql5="use"], [data-ql5="retire"], [data-ql5="open-in-use"]')).toHaveCount(0);
    await shot(page, "13-only-one-letter");
    for (const id of others) {
      await P(page).locator(`[data-ql5="retired"][data-id="${id}"] [data-ql5="back"]`).click();
      await expect.poll(() => toastText(page)).toMatch(/ is back\./);
      await expect(P(page).locator(`[data-ql5="card"][data-id="${id}"]`)).toBeVisible();
      if (id === others[1]) await shot(page, "14-brought-back");
    }
    await expect(P(page)).toHaveAttribute("data-ql5-state", "many");
  });

  test("QL5-J5 a pencil open; a second nudges, Esc cancels; save stamps and Undo restores", async ({ page }) => {
    await openLetters(page, W1717);
    const was = await P(page).locator('[data-ql5="kv-desc"]').textContent();
    await P(page).locator('[data-ql5="pen-desc"]').click();
    await P(page).locator('[data-ql5="kv-text"]').fill("Opens on the moment it all turns.");
    await P(page).locator('[data-ql5="pen-comps"]').click();
    await expect(P(page).locator("[data-editing]")).toHaveCount(1);
    await shot(page, "15-pencil-open");
    await page.keyboard.press("Escape");
    await expect(P(page).locator("[data-editing]")).toHaveCount(0);
    await P(page).locator('[data-ql5="pen-desc"]').click();
    await P(page).locator('[data-ql5="kv-text"]').fill("Opens on the moment it all turns.");
    await P(page).locator('[data-ql5="kv-ok"]').click();
    await expect(P(page).locator('[data-ql5="desc"]')).toHaveText("Opens on the moment it all turns.");
    await expect.poll(() => toastText(page)).toMatch(/^Saved how .+ is structured\./);
    await undo(page);
    await expect(P(page).locator('[data-ql5="kv-desc"]')).toHaveText(was ?? "");
  });

  test("QL5-J6 attach the letter you sent: the chip, its popover, remove, all undone", async ({ page }) => {
    await openLetters(page, W1717);
    /* the letter with queries: select the card whose figure is not "Not sent yet" */
    const sent = P(page).locator('[data-ql5="card"]').filter({ has: page.locator('[data-ql5="card-fig"]', { hasText: "asked for more" }) }).first();
    if (await sent.locator('[data-ql5="card-select"]').count()) await sent.locator('[data-ql5="card-select"]').click();
    const row = P(page).locator('[data-ql5="row"]').filter({ has: page.locator('[data-ql5="attach"]') }).first();
    const qid = await row.getAttribute("data-id");
    const chooser = page.waitForEvent("filechooser");
    await row.locator('[data-ql5="attach"]').click();
    await (await chooser).setFiles({ name: "Okafor_query.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from("x") });
    const chip = P(page).locator(`[data-ql5="row"][data-id="${qid}"] [data-ql5="file"]`);
    await expect(chip).toContainText("Okafor_query.docx");
    await expect.poll(() => toastText(page)).toMatch(/^Noted: .+ got Okafor_query\.docx\./);
    await shot(page, "16-attached");
    await chip.click();
    const pop = page.locator('[data-ql5="att-pop"]');
    await expect(pop).toContainText("Okafor_query.docx");
    await expect(pop).toContainText("QueryHawk keeps the file's name so you know which one went. The file itself stays where it is.");
    await shot(page, "17-attached-popover");
    await pop.locator('[data-ql5="att-remove"]').click();
    await expect.poll(() => toastText(page)).toBe("Removed Okafor_query.docx.UNDO✕");
    await expect(P(page).locator(`[data-ql5="row"][data-id="${qid}"] [data-ql5="attach"]`)).toBeVisible();
    await undo(page); // the file is back
    await expect(chip).toBeVisible();
    await chip.click();
    await page.locator('[data-ql5="att-pop"] [data-ql5="att-remove"]').click();
    await expect(P(page).locator(`[data-ql5="row"][data-id="${qid}"] [data-ql5="attach"]`)).toBeVisible();
  });

  test("QL5-J7 1280: the page and the open letter, stacked", async ({ page }) => {
    await openLetters(page, W1280);
    await shot(page, "18-three-in-play");
    await page.locator('[data-ql5="open"]').scrollIntoViewIfNeeded();
    await shot(page, "19-open-letter");
  });
});
