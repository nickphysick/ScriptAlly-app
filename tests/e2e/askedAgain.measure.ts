/**
 * Asked again v1 — SEEN, NOT ASSUMED. The five reference cases (seedAa1.mjs, `aa1-`) at 1288 × 660 and 1512 × 860, and the
 * phone at 390 × 844: the To-do rows and their desks, the Query Centre card, the logging step; then the Dashboard, the
 * Query Centre list, the To-do overview, Responses and Analytics, read for how they name the five.
 *
 * Emulator only (the seed writes `aa1-` documents into the imported snapshot, which exports nothing; nothing here saves):
 *   npm run e2e:emu -- tests/e2e/askedAgain.measure.ts --project=measure --workers=1
 * Shots and the ledger go to AA_OUT (default: the OS temp dir — the repo is public).
 */
import { expect, test, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { openRoute } from "./measure";
import { CARD, openCard169, openQc169 } from "./qc169Lib";

test.setTimeout(600_000);
const OUT = process.env.AA_OUT ?? `${tmpdir()}/aa1-seen`;
const SIZES = [{ width: 1288, height: 660 }, { width: 1512, height: 860 }];
const PHONE = { width: 390, height: 844 };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const lab = (ago: number) => { const d = new Date(); d.setDate(d.getDate() - ago); return `${d.getDate()} ${MON[d.getMonth()]}`; };

type Check = { where: string; ok: boolean; detail: string };
const rows: Check[] = [];
const seen: Record<string, string[]> = {};
const check = (where: string, ok: unknown, detail: string) => { rows.push({ where, ok: !!ok, detail: detail.slice(0, 700) }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail.slice(0, 220)}`); };
const shots: string[] = [];
const shot = async (page: Page, name: string) => { const p = `${OUT}/${name}.png`; await page.screenshot({ path: p }).catch(() => {}); shots.push(p); };
const txt = (s: string) => s.replace(/\s+/g, " ").trim();
const deskText = (page: Page) => page.locator('[data-tws="desk"]').first().evaluate((el) => {
  const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll('[data-tws="preview"]').forEach((x) => x.remove());
  document.body.appendChild(c); const t = c.innerText; c.remove(); return t.replace(/\s+/g, " ").trim();
}).catch(() => "");

async function unfold(page: Page) {
  if (!(await page.locator('[data-tws="list"]').first().isVisible().catch(() => false))) {
    await page.locator('[data-twr="unfold"]').first().click({ timeout: 10_000 }).catch(() => {});
    await page.locator('[data-tws="list"]').first().waitFor({ timeout: 15_000 }).catch(() => {});
  }
}
async function openRow(page: Page, who: string) {
  await unfold(page);
  const r = page.locator("[data-tws-row]").filter({ hasText: who }).first();
  let found = await r.waitFor({ state: "attached", timeout: 8_000 }).then(() => true, () => false);
  if (!found) {
    /* Housekeeping starts folded and shows four rows until "Show n more" (TodoWorkspace v53 D4) */
    const head = page.locator('[data-tws-group="house"] .tws-gb').first();
    if ((await head.getAttribute("aria-expanded").catch(() => null)) === "false") await head.click({ timeout: 5_000 }).catch(() => {});
    await page.locator('[data-tws-group="house"] .tws-more, .tws-more').first().click({ timeout: 5_000 }).catch(() => {});
    found = await r.waitFor({ state: "attached", timeout: 10_000 }).then(() => true, () => false);
  }
  const text = found ? txt(await r.innerText().catch(() => "")) : "";
  if (found) { await r.scrollIntoViewIfNeeded().catch(() => {}); await r.click({ timeout: 10_000 }).catch(() => {}); await page.waitForTimeout(2000); }
  return { found, text };
}

test("Asked again v1 — the five cases, seen", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  page.setDefaultTimeout(30_000);
  console.log(execSync("node tests/e2e/seedAa1.mjs", { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" }).trim());
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });

  for (const vp of SIZES) {
    const sz = `${vp.width}x${vp.height}`;
    /* ── the To-do list and its desks ── */
    await openRoute(page, "/todo", vp);
    await page.locator('[data-tws="list"], [data-twr="unfold"]').first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(2000);
    await unfold(page);
    await shot(page, `todo-list-${sz}`);

    const mara = await openRow(page, "Mara");
    check(`${sz} To-do: Mara's row is "Send Mara more"`, /Send Mara more/.test(mara.text), mara.text);
    const md = await deskText(page);
    await shot(page, `desk-more-${sz}`);
    check(`${sz} desk (Mara): the next pages start after the 10 sent ("11 to 60", no dash), counted from ${lab(20)}`, /11 to 60/.test(md) && !/11\s*[–-]\s*60/.test(md) && md.includes(lab(20)), md.slice(0, 500));
    check(`${sz} desk (Mara): never "asked for a partial"`, !/asked for a partial/i.test(md), md.slice(0, 300));

    const greg = await openRow(page, "Greg");
    check(`${sz} To-do: Greg's row is "Send Greg more"`, /Send Greg more/.test(greg.text), greg.text);
    const gd = await deskText(page);
    await shot(page, `desk-greg-${sz}`);
    check(`${sz} desk (Greg): didn't say — "Tick what you send", no "10 pages", no "test" as asked`, /Tick what you send/.test(gd) && !/10 pages/.test(gd) && !/asked for[^.]{0,20}\btest\b/i.test(gd), gd.slice(0, 500));
    const gOn = await page.locator('[data-tws="desk"] [data-tj="tiles"] [data-tj-tile][data-on]').count().catch(() => -1);
    check(`${sz} desk (Greg): nothing ticked`, gOn === 0, `${gOn} ticked`);
    const gLog = await page.locator('[data-tws="desk"] [data-tj="sent"]').first().isDisabled().catch(() => null);
    check(`${sz} desk (Greg): "I've sent it" waits for a tick`, gLog === true, String(gLog));

    const theo = await openRow(page, "Tidy Theo"); /* the harness has another Theo (Theo Abara): match the Tidy row by its title */
    check(`${sz} To-do: Theo has "Tidy Theo’s history"`, /Tidy Theo.s history/.test(theo.text), theo.text);
    const td = await deskText(page);
    await shot(page, `desk-twice-${sz}`);
    check(`${sz} desk (Theo): the line and the two answers`, new RegExp(`Theo.s request on ${lab(12)} is recorded twice\\.`).test(td) && /Keep one/.test(td) && /They were two different requests/.test(td), td.slice(0, 500));
    await page.locator("[data-tws-row]").filter({ hasText: "Tidy Theo" }).first().screenshot({ path: `${OUT}/todo-row-twice-${sz}.png` }).then(() => shots.push(`${OUT}/todo-row-twice-${sz}.png`), () => {});
    /* nothing saved: the measurement never presses Save */

    /* ── the Query Centre's card, and the logging step ── */
    await openQc169(page, vp);
    for (const [id, want, label] of [
      ["aa1-changed", /Changed/, "a changed request is flagged Changed"],
      ["aa1-twice", /Recorded twice/, "a request recorded twice is flagged"],
      ["aa1-again", /Sent again\. First sent/, "the send carries its sent-again note"],
      ["aa1-greg", /asked for more/i, "the second request reads 'asked for more'"],
      ["aa1-more", /asked for more/i, "the second request reads 'asked for more'"],
    ] as const) {
      const ok = await openCard169(page, id);
      const card = page.locator(`${CARD}[data-id='${id}']`).first();
      await page.waitForTimeout(1500);
      const t = txt(await card.innerText().catch(() => ""));
      await shot(page, `card-${id.slice(4)}-${sz}`);
      check(`${sz} card ${id}: ${label}`, ok && want.test(t), t.slice(0, 600));
      if (id === "aa1-greg") {
        /* the card's main button on a request is the send journey: what Greg asked for is "Tick what you send" */
        await page.locator(`${CARD}[data-id='${id}'] [data-qc152='reply-btn']`).first().click({ timeout: 10_000 }).catch(() => {});
        await page.waitForTimeout(1500);
        const sj = txt(await page.locator("body").innerText().catch(() => ""));
        const jw = sj.match(/What did you send Greg.{0,300}/)?.[0] ?? "";
        check(`${sz} card send journey (Greg): "Tick what you send", nothing named as asked`, /What Greg asked for.{0,40}Tick what you send/.test(jw) && !/10 pages/.test(jw), jw || sj.slice(0, 300));
        await shot(page, `card-send-journey-greg-${sz}`);
        await page.keyboard.press("Escape"); await page.waitForTimeout(500);
        await page.locator("[data-qc1522='discard'], [data-qc1522='cancel']").first().click({ timeout: 3_000 }).catch(() => {});
      }
      await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    }
    /* ── the logging step: "Record a response" from the page header, the agent found by name, then the journey's reply
       tiles (QcRespondStages, the live query's response; nothing is saved) ── */
    const LOG = [
      { id: "aa1-greg", name: "Greg Pardew", f: "Greg", askedDays: 26 /* seedAa1 DAYS.greg.ask2 */, open: true },
      { id: "aa1-changed", name: "Cora Vance", f: "Cora", askedDays: 30 /* seedAa1 DAYS.changed.ask */, open: true },
      { id: "aa1-again", name: "Sid Agnew", f: "Sid", askedDays: 0, open: false },
    ] as const;
    for (const L of LOG) {
      await openQc169(page, vp);
      await page.locator("[data-qc151='record']").first().click({ timeout: 15_000 }).catch(() => {});
      await page.getByPlaceholder("Find the agent").first().fill(L.name).catch(() => {});
      await page.waitForTimeout(600);
      /* the journey's own first stage (QcRespondStages `who-row`); the older picker's `qcrr` row as a fallback */
      const it = page.locator(`[data-rar='who-row'][data-id='${L.id}'], [data-qcrr='row'][data-id='${L.id}']`).first();
      await it.waitFor({ timeout: 15_000 }).then(() => it.click(), () => {});
      await page.locator("[data-rar='kinds']").first().waitFor({ timeout: 15_000 }).catch(() => {});
      await page.locator("[data-rar='more']").first().click({ timeout: 3_000 }).catch(() => {});
      await page.waitForTimeout(800);
      const tiles = await page.locator("[data-rar='kind']").evaluateAll((els) => els.map((e) => `${e.getAttribute("data-k")}:${(e as HTMLElement).innerText.replace(/\s+/g, " ").trim()}`)).catch(() => [] as string[]);
      const still = txt(await page.locator("[data-rar='still-open']").first().innerText({ timeout: 2_000 }).catch(() => ""));
      const sub = txt(await page.locator("[data-rar='reply-sub']").first().innerText({ timeout: 2_000 }).catch(() => ""));
      const noPartial = !tiles.some((x) => /Asked for a partial/i.test(x));
      if (L.open) {
        check(`${sz} logging step (${L.f}): "${L.f}’s request from ${lab(L.askedDays)} is still open" and "Change what ${L.f} asked for"`,
          new RegExp(`${L.f}.s request from ${lab(L.askedDays)} is still open`).test(still) && tiles.some((x) => x.includes(`Change what ${L.f} asked for`)) && (L.f !== "Greg" || noPartial),
          `still "${still}" || sub "${sub}" || ${tiles.join(" | ")}`);
      } else {
        check(`${sz} logging step (${L.f}): a partial sent and nothing open — "Asked for more", never "Asked for a partial"`,
          tiles.some((x) => /^pr:Asked for more/.test(x)) && noPartial && !still, `still "${still}" || ${tiles.join(" | ")}`);
      }
      await shot(page, `log-step-${L.id.slice(4)}-${sz}`);
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
      await page.locator("[data-rar='leave-discard']").first().click({ timeout: 2_000 }).catch(() => {});
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    }
  }

  /* ── the five pages: how each names the five, and how often ── */
  const NAMES = ["Mara", "Sid", "Cora", "Theo", "Greg"];
  for (const [route, key] of [["/dashboard", "Dashboard"], ["/queries/all", "Query Centre list"], ["/todo", "To-do overview"], ["/queries/responses", "Responses"], ["/queries/analytics", "Analytics"]] as const) {
    await openRoute(page, route, SIZES[1]);
    await page.waitForTimeout(3500);
    const body = await page.locator("body").innerText().catch(() => "");
    const lines = body.split("\n").map(txt).filter(Boolean);
    const per: Record<string, string[]> = {};
    /* Theo by his surname, or by his Tidy title: the harness has another Theo */
    const PAT: Record<string, RegExp> = { Theo: /\bTwine\b|Tidy Theo/ };
    for (const n of NAMES) per[n] = lines.filter((l) => (PAT[n] ?? new RegExp(`\\b${n}\\b`)).test(l)).slice(0, 12);
    seen[key] = NAMES.map((n) => `${n} (${per[n].length}): ${per[n].join(" ⏐ ")}`);
    await shot(page, `page-${key.replace(/\W+/g, "-").toLowerCase()}`);
    const wrongMore = [...per.Mara, ...per.Greg].filter((l) => /asked for a partial|requested a partial|Send (Mara|Greg) your partial/i.test(l));
    check(`${key}: Mara and Greg are never "asked for a partial" (their second request is "more")`, wrongMore.length === 0, wrongMore.join(" | ") || "none");
    check(`${key}: Greg is never shown "10 pages" or "test" as asked`, ![...per.Greg].some((l) => /10 pages|asked for[^.]{0,20}\btest\b/i.test(l)), per.Greg.join(" | ") || "not named");
  }

  /* ── the phone ── */
  for (const id of ["aa1-greg", "aa1-twice", "aa1-again"]) {
    await openRoute(page, "/dashboard", SIZES[1]);
    await page.setViewportSize(PHONE);
    await page.goto("/queries/all");
    await page.locator('[data-pa4="qrow"]:visible').first().waitFor({ timeout: 30_000 }).catch(() => {});
    const r = page.locator(`[data-pa4="qrow"][data-id="${id}"]:visible`).first();
    await r.scrollIntoViewIfNeeded().catch(() => {});
    await r.click().catch(() => {});
    const sheet = page.locator('[data-pqs="sheet"]').first();
    const opened = await sheet.waitFor({ timeout: 15_000 }).then(() => true, () => false);
    await page.waitForTimeout(900);
    const t = opened ? txt(await sheet.innerText().catch(() => "")) : "";
    await shot(page, `phone-${id.slice(4)}-390`);
    const want = id === "aa1-greg" ? /asked for more/i : id === "aa1-twice" ? /Recorded twice/ : /Sent again/;
    check(`phone: ${id} opens its sheet and says ${want}`, opened && want.test(t), t.slice(0, 500));
    if (id === "aa1-greg") {
      const stl = txt(await page.locator('[data-pqs="stage"]').first().innerText({ timeout: 2_000 }).catch(() => ""));
      check(`phone: aa1-greg's sheet header names the stage by its stored stage ("Partial requested", v1.2)`, stl === "Partial requested", stl);
    }
  }
  await openRoute(page, "/dashboard", SIZES[1]);
  await page.setViewportSize(PHONE);
  await page.goto("/todo");
  await page.waitForTimeout(3500);
  await shot(page, "phone-todo-390");
  const pt = await page.locator("body").innerText().catch(() => "");
  check("phone To-do: Send Mara more · Send Greg more · Tidy Theo’s history", /Send Mara more/.test(pt) && /Send Greg more/.test(pt) && /Tidy Theo.s history/.test(pt), txt(pt).slice(0, 600));

  writeFileSync(`${OUT}/seen.json`, JSON.stringify({ shots, rows, pages: seen }, null, 1));
  console.log(`out: ${OUT}`);
  const red = rows.filter((x) => !x.ok);
  expect(red.map((x) => `${x.where} — ${x.detail}`)).toEqual([]);
});
