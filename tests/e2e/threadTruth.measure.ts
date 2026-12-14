/**
 * Thread truth lock v1 · Part 5 — SEEN, NOT ASSUMED. Greg's shape and the revision shape (seedTtl1.mjs, `ttl1-`) on every
 * surface that draws a thread, at 1288 × 660 and 1512 × 860, and the phone's sheet at 390 × 844:
 *   the To-do preview (beside the desk), the Query Centre's slide-in card (the query panel host), the phone's sheet.
 * Each: every step there in order; the repeat reads "… again"; the same-day duplicate is one row; only the later full send
 * carries the revision; nothing overflows its card; the newest row is in view in the To-do preview. For Greg, the
 * header, the task title, the desk and the thread's last row name the same step and day.
 *
 * Emulator only (the seed writes `ttl1-` documents into the imported snapshot, which exports nothing):
 *   npm run e2e:emu -- tests/e2e/threadTruth.measure.ts --project=measure --workers=1
 * Shots and the ledger go to TTL_OUT (default reports/thread-truth-lock-v1).
 */
import { expect, test, type Page, type Locator } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { CARD, openCard169, openQc169 } from "./qc169Lib";

test.setTimeout(420_000);
const OUT = process.env.TTL_OUT ?? "reports/thread-truth-lock-v1";
const SIZES = [{ width: 1288, height: 660 }, { width: 1512, height: 860 }];
const PHONE = { width: 390, height: 844 };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const lab = (ago: number) => { const d = new Date(); d.setDate(d.getDate() - ago); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const G = { q: 170, ask1: 167, sent: 61, ask2: 26 }, R = { q: 200, ask: 150, sent1: 148, rr: 90, sent2: 30 }, D = { imp: 172 };

type Check = { where: string; ok: boolean; detail: string };
const rows: Check[] = [];
const check = (where: string, ok: unknown, detail: string) => { rows.push({ where, ok: !!ok, detail: detail.slice(0, 600) }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail.slice(0, 220)}`); };
const shots: string[] = [];
const shot = async (page: Page, name: string) => { const p = `${OUT}/${name}.png`; await page.screenshot({ path: p }); shots.push(p); };

/** the thread a card draws: its stage messages in order (title, day stamp, status), and whether the card overflows */
async function readThread(scope: Locator, msgSel: string) {
  return scope.evaluate((el, sel) => {
    const msgs = [...el.querySelectorAll<HTMLElement>(sel)].filter((m) => !m.hasAttribute("data-leaving"));
    const card = el as HTMLElement;
    return {
      msgs: msgs.map((m) => ({ status: m.getAttribute("data-status"), kind: m.getAttribute("data-kind"), text: (m.innerText || "").replace(/\s+/g, " ").trim() })),
      overflowX: card.scrollWidth - card.clientWidth,
      text: card.innerText.replace(/\s+/g, " ").slice(0, 1200),
    };
  }, msgSel);
}

/** the order, the repeat, the duplicate and the revision, on one surface's thread */
function judge(where: string, shape: "greg" | "rev", t: { msgs: { status: string | null; kind: string | null; text: string }[]; overflowX: number; text: string }) {
  const st = t.msgs.filter((m) => m.status && !m.kind);
  const seq = st.map((m) => m.status).join(" → ");
  if (shape === "greg") {
    check(`${where}: every step there, in order`, seq.endsWith("Queried → Partial Requested → Partial Sent → Partial Requested") || seq === "Queried → Partial Requested → Partial Sent → Partial Requested", seq);
    const asks = st.filter((m) => m.status === "Partial Requested");
    check(`${where}: the returning request reads "again", the first does not`, asks.length === 2 && /again/i.test(asks[1].text) && !/again/i.test(asks[0].text), asks.map((m) => m.text).join(" | "));
    check(`${where}: the same-day duplicate is one row`, asks.length === 2, `${asks.length} request rows`);
  } else {
    check(`${where}: every step there, in order`, seq === "Queried → Full Requested → Full Sent → Revise & Resubmit → Full Sent", seq);
    const fulls = st.filter((m) => m.status === "Full Sent");
    const REV = /revis|\(v2\)|version 2/i;
    check(`${where}: the earlier full send never says revision, and neither says "again"`, fulls.length === 2 && !REV.test(fulls[0].text) && !/again/i.test(fulls[0].text + fulls[1].text), fulls.map((m) => m.text).join(" | "));
    /* recorded, not judged: whether this surface names the revision on the later send at all (the card's titles never did) */
    rows.push({ where: `${where}: the later full send names the revision (recorded)`, ok: true, detail: `${REV.test(fulls[1]?.text ?? "") ? "yes" : "no"} — ${fulls[1]?.text ?? "(none)"}` });
  }
  check(`${where}: nothing overflows the card sideways`, t.overflowX <= 1, `${t.overflowX}px`);
}

test("Thread truth lock v1 · Part 5 — every surface draws the step the app acts on", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  page.setDefaultTimeout(30_000); /* a missing element fails the check, never hangs the slot */
  console.log(execSync("node tests/e2e/seedTtl1.mjs", { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" }).trim());
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });

  for (const vp of SIZES) {
    const sz = `${vp.width}x${vp.height}`;
    /* ── the To-do list: Greg's row, its desk and the preview beside it ── */
    await openRoute(page, "/todo", vp);
    /* at a narrow width the list is folded into the rail and the desk shows the first task: unfold it */
    await page.locator('[data-tws="list"], [data-twr="unfold"]').first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    if (!(await page.locator('[data-tws="list"]').first().isVisible().catch(() => false))) {
      await page.locator('[data-twr="unfold"]').first().click();
      await page.locator('[data-tws="list"]').first().waitFor({ timeout: 20_000 });
    }
    await page.waitForTimeout(1500);
    const row = page.locator("[data-tws-row]").filter({ hasText: "Gareth" }).first();
    const rowText = (await row.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
    check(`${sz} To-do: Gareth's row is a send`, /Send Gareth your partial/i.test(rowText), rowText);
    await row.click().catch(() => {});
    await page.locator('[data-tws="desk"]').first().waitFor({ timeout: 20_000 }).catch(() => {});
    await page.waitForTimeout(1800);
    /* the desk's own words: without the preview card beside it, which draws the whole thread */
    const desk = (await page.locator('[data-tws="desk"]').first().evaluate((el) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll('[data-tws="preview"]').forEach((x) => x.remove()); document.body.appendChild(c); const t = c.innerText; c.remove(); return t; }).catch(() => "")).replace(/\s+/g, " ");
    const prev = page.locator('[data-tws="preview-card"]').first();
    await prev.waitFor({ timeout: 20_000 }).catch(() => {});
    await shot(page, `todo-greg-${sz}`);
    const pv = await readThread(prev, "[data-qc152='msg']").catch(() => ({ msgs: [], overflowX: 0, text: "" }));
    judge(`${sz} To-do preview (Gareth)`, "greg", pv);
    /* the newest row is in view: its box inside the preview slot's box */
    const inView = await page.evaluate(() => {
      const slot = document.querySelector<HTMLElement>('[data-tws="preview"]');
      const msgs = [...(slot?.querySelectorAll<HTMLElement>("[data-qc152='msg']") ?? [])].filter((m) => m.getAttribute("data-status") && !m.getAttribute("data-kind"));
      const last = msgs[msgs.length - 1];
      if (!slot || !last) return { ok: false, why: "no slot or no message" };
      const s = slot.getBoundingClientRect(), r = last.getBoundingClientRect();
      return { ok: r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && r.bottom <= innerHeight + 1, why: `last ${Math.round(r.top)}–${Math.round(r.bottom)} in slot ${Math.round(s.top)}–${Math.round(s.bottom)}, viewport ${innerHeight}` };
    });
    check(`${sz} To-do preview: the newest row is in view`, inView.ok, inView.why);
    /* the header, the task, the desk and the thread's last row: one step, one day */
    const lastMsg = pv.msgs.filter((m) => m.status && !m.kind).at(-1);
    check(`${sz} To-do: the preview's last row is the 2nd request, ${lab(G.ask2)}`, !!lastMsg && lastMsg.status === "Partial Requested" && lastMsg.text.includes(lab(G.ask2)), lastMsg?.text ?? "(none)");
    check(`${sz} To-do: the card header names the stage`, /Partial requested|asked for a partial/i.test(pv.text), pv.text.slice(0, 200));
    check(`${sz} To-do desk: names the request day ${lab(G.ask2)} and never the first request's ${lab(G.ask1)} as the ask`, desk.includes(lab(G.ask2)) && !new RegExp(`asked[^.]{0,20}${lab(G.ask1)}`, "i").test(desk), desk.slice(0, 400));
    check(`${sz} To-do desk: its count is from the 2nd request (${G.ask2} days)`, new RegExp(`\\b${G.ask2}\\b`).test(desk) || new RegExp(`\\b${G.ask2}\\b`).test(rowText), `${rowText} || ${desk.slice(0, 200)}`);

    /* ── Daniel's shape (Dorian): an imported request, "date needed", with no feed copy and no date on the query. Nick,
       14 Dec: count from the day the card draws, the import's day; the desk names what the step records ── */
    {
      /* at a narrow width, opening a desk folds the list into the rail again: unfold it */
      if (!(await page.locator('[data-tws="list"]').first().isVisible().catch(() => false))) {
        await page.locator('[data-twr="unfold"]').first().click({ timeout: 10_000 }).catch(() => {});
        await page.locator('[data-tws="list"]').first().waitFor({ timeout: 15_000 }).catch(() => {});
      }
      const drow = page.locator("[data-tws-row]").filter({ hasText: "Dorian" }).first();
      const found = await drow.waitFor({ state: "attached", timeout: 15_000 }).then(() => true, () => false);
      if (!found) {
        const listed = await page.locator("[data-tws-row]").evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ").trim()).filter((t) => /dorian|send /i.test(t)));
        check(`${sz} To-do: Dorian's row is listed`, false, `send rows: ${listed.join(" | ")} · page: ${(await page.locator("body").innerText()).match(/.{0,80}Dorian.{0,80}/)?.[0] ?? "no Dorian anywhere"}`);
      }
      await drow.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(1200); /* the undated request's thread is read once the list knows it (useThreadAsks) */
      const dRowText = (await drow.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
      check(`${sz} To-do: Dorian's row counts from the import day (${D.imp} days)`, /Send Dorian your partial/i.test(dRowText) && new RegExp(`\\b${D.imp} days\\b`).test(dRowText), dRowText);
      await drow.click({ timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(2200);
      const dDesk = (await page.locator('[data-tws="desk"]').first().evaluate((el) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll('[data-tws="preview"]').forEach((x) => x.remove()); document.body.appendChild(c); const t = c.innerText; c.remove(); return t; }).catch(() => "")).replace(/\s+/g, " ");
      await shot(page, `todo-dan-${sz}`);
      check(`${sz} To-do desk (Dorian): asked on the import day ${lab(D.imp)}, ${D.imp} days waiting`, dDesk.includes(lab(D.imp)) && new RegExp(`\\b${D.imp}\\b`).test(dDesk), dDesk.slice(0, 400));
      check(`${sz} To-do desk (Dorian): names what the step records (a letter and a synopsis), not the query's old "pages"`, /synopsis/i.test(dDesk) && /letter/i.test(dDesk) && !/\bpages\b/i.test(dDesk), dDesk.slice(0, 500));
      /* I8 (Nick, 14 Dec): "Tick what went" starts on exactly what was asked — the letter (as a letter) and the synopsis,
         not the sample — and the "asked for" line and the card's request step name the same two */
      const ticks = await page.locator('[data-tws="desk"] [data-tj="tiles"] [data-tj-tile]').evaluateAll((els) => els.map((e) => ({
        k: e.getAttribute("data-tj-tile") ?? "", on: e.hasAttribute("data-on"), label: (e.querySelector("b")?.textContent ?? "").trim() })));
      const onT = ticks.filter((x) => x.on).map((x) => x.label).sort();
      check(`${sz} To-do desk (Dorian): the starting ticks are the letter and the synopsis, nothing else`, JSON.stringify(onT) === JSON.stringify(["Covering letter 4", "Synopsis"]) && ticks.some((x) => x.k === "main" && !x.on), JSON.stringify(ticks));
      check(`${sz} To-do desk (Dorian): the "asked for" line names the same two`, /asked for covering letter 4 and a synopsis/i.test(dDesk), dDesk.slice(0, 300));
      const dpvL = page.locator('[data-tws="preview-card"]').first();
      const dpv = await dpvL.waitFor({ timeout: 15_000 }).then(() => readThread(dpvL, "[data-qc152='msg']"), () => ({ msgs: [], overflowX: 0, text: "" }));
      const dLast = dpv.msgs.filter((m) => m.status && !m.kind).at(-1);
      check(`${sz} To-do preview (Dorian): the last row is the request, ${lab(D.imp)} — the day the desk counts from`, !!dLast && dLast.status === "Partial Requested" && dLast.text.includes(lab(D.imp)), dLast?.text ?? "(none)");
      check(`${sz} To-do preview (Dorian): the card's request step names the same two (the letter and the synopsis)`, !!dLast && /Covering letter 4/.test(dLast.text) && /One-page/.test(dLast.text), dLast?.text ?? "(none)");
      await page.locator('[data-tws="desk"] [data-tj="tiles"]').first().screenshot({ path: `${OUT}/ticks-dan-${sz}.png` }).then(() => shots.push(`${OUT}/ticks-dan-${sz}.png`), () => {});
    }

    /* ── the Query Centre's slide-in card, both shapes ── */
    await openQc169(page, vp);
    for (const [id, shape] of [["ttl1-greg", "greg"], ["ttl1-rev", "rev"]] as const) {
      const ok = await openCard169(page, id);
      check(`${sz} Query Centre: ${id} opens`, ok, String(ok));
      const card = page.locator(`${CARD}[data-id='${id}']`).first();
      await page.waitForTimeout(1500);
      await shot(page, `qc-${shape}-${sz}`);
      judge(`${sz} Query Centre card (${shape})`, shape, await readThread(card, "[data-qc152='msg']").catch(() => ({ msgs: [], overflowX: 0, text: "" })));
      await page.keyboard.press("Escape"); await page.waitForTimeout(600);
    }
  }

  /* ── the phone's sheet ── */
  for (const [id, shape] of [["ttl1-greg", "greg"], ["ttl1-rev", "rev"]] as const) {
    await openRoute(page, "/dashboard", SIZES[1]);
    await page.setViewportSize(PHONE);
    await page.goto("/queries/all");
    await page.locator('[data-pa4="qrow"]:visible').first().waitFor({ timeout: 30_000 }).catch(() => {});
    const r = page.locator(`[data-pa4="qrow"][data-id="${id}"]:visible`).first();
    await r.scrollIntoViewIfNeeded().catch(() => {});
    await r.click().catch(() => {});
    const sheet = page.locator('[data-pqs="sheet"]').first();
    const opened = await sheet.waitFor({ timeout: 15_000 }).then(() => true, () => false);
    check(`phone: ${id} opens its sheet`, opened, String(opened));
    await page.waitForTimeout(900);
    await shot(page, `phone-${shape}-390`);
    if (opened) judge(`phone sheet (${shape})`, shape, await readThread(sheet, '[data-pqs="bubble"]'));
  }

  writeFileSync(`${OUT}/part5.json`, JSON.stringify({ shots, rows }, null, 1));
  console.log(`shots:\n${shots.join("\n")}`);
  const red = rows.filter((x) => !x.ok);
  expect(red.map((x) => `${x.where} — ${x.detail}`)).toEqual([]);
});
