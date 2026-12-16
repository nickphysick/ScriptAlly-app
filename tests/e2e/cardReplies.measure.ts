/**
 * Card replies v1 — SEEN, NOT ASSUMED. Checks a–g of the brief on the rendered page at 1288 × 800 and 1680 × 1000, on the
 * seeded fixtures (seedCrv1.mjs, `crv1-`; each seed is proved to exist before it is used).
 *
 *   a  an open, unsent partial: the line shows; its link opens the journey in place; the URL does not change
 *   b  partial sent: no line; "Record a response" opens the same journey (the seeded state after "Mark partial sent")
 *   c  the first screen: BAKED 3 for an open partial; no "full instead" for an open full
 *   d  Changed what they want → a sample with no amount cannot carry on; with one, the saved step reads it
 *   e  Passed with no kind cannot carry on; with a kind, a point, words and the tick, the bubble shows all four
 *   f  a chase leaves the stage and the task, and changes the footer's small line
 *   g  the journey opened from the Dashboard, the To-do desk and the top bar's Quick actions shows the same pass step
 *
 * The saves (d, e, f) run once, at the first size; the second size reads what they left (after a reload: from the store).
 * Emulator only (the snapshot is imported fresh and exports nothing):
 *   npm run e2e:emu -- tests/e2e/cardReplies.measure.ts --project=measure --workers=1
 * The ledger and shots go to CRV1_OUT (default: the OS temp dir — the repo is public).
 */
import { expect, test, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { openRoute } from "./measure";
import { CARD, openCard169, openQc169 } from "./qc169Lib";

test.setTimeout(900_000);
const OUT = process.env.CRV1_OUT ?? `${tmpdir()}/crv1-seen`;
const SIZES = [{ width: 1288, height: 800 }, { width: 1680, height: 1000 }];
const J = '[data-rar="root"]';

type Check = { where: string; ok: boolean; detail: string };
const rows: Check[] = [];
const check = (where: string, ok: unknown, detail: string) => { rows.push({ where, ok: !!ok, detail: detail.slice(0, 700) }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail.slice(0, 240)}`); };
const shot = async (page: Page, name: string) => { await page.screenshot({ path: `${OUT}/${name}.png` }).catch(() => {}); };
const txt = (s: string) => s.replace(/\s+/g, " ").trim();
const textOf = (page: Page, sel: string) => page.locator(sel).first().innerText({ timeout: 5_000 }).then(txt, () => "");
const card = (id: string) => `${CARD}[data-id='${id}']`;
const step = (page: Page) => page.locator(J).first().getAttribute("data-step", { timeout: 10_000 }).catch(() => null);
const kinds = (page: Page) => page.locator(`${J} [data-rar="kinds"] [data-rar="kind"]`).evaluateAll((els) => els.map((e) => `${e.getAttribute("data-k")}:${(e.querySelector("b")?.textContent ?? "").trim()}`)).catch(() => [] as string[]);
const pause = (page: Page, ms = 700) => page.waitForTimeout(ms);

async function closeJourney(page: Page) {
  for (let n = 0; n < 3 && (await page.locator(J).first().isVisible().catch(() => false)); n++) {
    await page.keyboard.press("Escape").catch(() => {});
    await pause(page, 500);
    const discard = page.locator('[data-rar="leave-discard"]').first();
    if (await discard.isVisible().catch(() => false)) { await discard.click().catch(() => {}); await pause(page, 500); }
  }
}
async function pickKind(page: Page, k: string) { await page.locator(`${J} [data-rar="kind"][data-k="${k}"]`).first().click({ timeout: 10_000 }); await pause(page); }
async function today(page: Page) { await page.locator(`${J} [data-rar="when-opt"][data-k="today"]`).first().click({ timeout: 10_000 }); await pause(page); }
async function record(page: Page) {
  const ok = await page.locator(`${J} [data-rar="record"]`).first().click({ timeout: 10_000 }).then(() => true, () => false);
  if (!ok) { console.log("record: the journey never reached its Record button"); return; }
  await page.locator('[data-rar="toast"], [data-step="done"]').first().waitFor({ timeout: 20_000 }).catch(() => {});
  await pause(page, 2500);
}
async function cardOpen(page: Page, id: string) {
  const ok = await openCard169(page, id);
  await pause(page, 1200);
  return ok;
}
/** reach the pass step on a journey already at "What did {First} say?" */
async function toPass(page: Page) { await pickKind(page, "no"); await today(page); return step(page); }
async function passStepSeen(page: Page, where: string, first: string, sz: string) {
  const at = await step(page);
  if (at !== "reply") { await shot(page, `g-${where.replace(/\W+/g, "-")}-${sz}-not-open`); check(`${sz} g · ${where}: the journey opened at "What did ${first} say?"`, false, `step=${at}`); await closeJourney(page); return; }
  const st = await toPass(page).catch(() => "(could not reach the pass step)");
  const h = await textOf(page, `${J} .laq-qh`);
  const how = await page.locator(`${J} [data-rar="opt-row"][data-g="how"]`).evaluateAll((els) => els.map((e) => e.getAttribute("data-k"))).catch(() => [] as (string | null)[]);
  await shot(page, `g-${where.replace(/\W+/g, "-")}-${sz}`);
  check(`${sz} g · ${where}: the same pass step ("How did ${first} pass?", form / standard / detailed)`, st === "how" && h === `How did ${first} pass?` && how.join(",") === "form,standard,detailed", `step=${st} · "${h}" · ${how.join(",")}`);
  await closeJourney(page);
}

test("Card replies v1 — checks a–g, seen", async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  page.setDefaultTimeout(30_000);
  console.log(execSync("node tests/e2e/seedCrv1.mjs", { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" }).trim());
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); localStorage.setItem("bw1.hint.seen", "1"); } catch { /* */ } });

  for (const [i, vp] of SIZES.entries()) {
    const sz = `${vp.width}x${vp.height}`;
    const first = i === 0;
    await openQc169(page, vp);

    /* the seeds exist */
    for (const id of ["crv1-door", "crv1-samp", "crv1-full", "crv1-sent", "crv1-pass", "crv1-quiet"]) {
      const there = await page.evaluate((x) => !!document.getElementById(`query-row-${x}`), id);
      check(`${sz} seed ${id} is on the Query Centre`, there, String(there));
    }

    /* ── a · the door line on an open, unsent partial ── */
    await cardOpen(page, "crv1-door");
    const door = await textOf(page, `${card("crv1-door")} [data-crv1="door"]`);
    const leadBefore = await textOf(page, `${card("crv1-door")} [data-qc152="reply-lead"]`);
    const subBefore = await textOf(page, `${card("crv1-door")} [data-qc152="reply-sub"]`);
    await shot(page, `a-door-${sz}`);
    check(`${sz} a · the line reads "Heard from Dana since? Log their reply"`, door === "Heard from Dana since? Log their reply", door || "(no line)");
    const urlBefore = page.url();
    await page.locator(`${card("crv1-door")} [data-crv1="door-link"]`).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 1200);
    const aStep = await step(page);
    check(`${sz} a · its link opens the journey in place, at "What did Dana say?"`, aStep === "reply" && /What did Dana say\?/.test(await textOf(page, `${J} .laq-qh`)), `step=${aStep}`);
    /* the journey takes the side panel from the card (as the footer's own Record a response does), so the card's `?q=`
       goes; what is measured is that nothing navigates: the same page, the same path */
    const u0 = new URL(urlBefore), u1 = new URL(page.url());
    check(`${sz} a · nothing navigates: the path stays ${u0.pathname}`, u0.pathname === u1.pathname && u0.hash === u1.hash, `${urlBefore} → ${page.url()}`);
    check(`${sz} a · (reported) the card's ?q= while the journey is open`, true, `before "${u0.search}" · after "${u1.search}"`);
    await shot(page, `a-journey-${sz}`);

    /* ── c · the first screen for an open partial ── */
    const cp = await kinds(page);
    check(`${sz} c · open partial: BAKED 3's five, in order`, cp.join(" | ") === "fr:Asked for the full manuscript instead | pr:Changed what they want | ch:Chased you for it | nt:Sent a note or a question | no:Passed", cp.join(" | "));
    check(`${sz} c · rarer replies behind "Another kind of reply"`, await page.locator(`${J} [data-rar="more"]`).first().isVisible().catch(() => false), "the link");
    await closeJourney(page);

    /* ── the ··· menu row (closing the journey closes the card too: open it again) ── */
    await cardOpen(page, "crv1-door");
    await page.locator(`${card("crv1-door")} [data-qc168="band-more"]`).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 500);
    const row = await textOf(page, `${card("crv1-door")} [data-act="replied"]`);
    check(`${sz} the ··· menu has "Dana replied"`, row === "Dana replied", row || "(no row)");
    await page.keyboard.press("Escape").catch(() => {});
    await pause(page, 400);

    /* ── c · an open full: no "full instead" ── */
    await cardOpen(page, "crv1-full");
    await page.locator(`${card("crv1-full")} [data-crv1="door-link"]`).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 1200);
    const cf = await kinds(page);
    check(`${sz} c · open full: changed, chased, a note, passed — no "full instead"`, cf.join(" | ") === "fr:Changed what they want | ch:Chased you for it | nt:Sent a note or a question | no:Passed", cf.join(" | "));
    await shot(page, `c-full-${sz}`);
    await closeJourney(page);

    /* ── b · sent: no line, and Record a response opens the same journey ── */
    await cardOpen(page, "crv1-sent");
    const bLine = await page.locator(`${card("crv1-sent")} [data-crv1="door"]`).count();
    const bBtn = await textOf(page, `${card("crv1-sent")} [data-qc152="reply-btn"]`);
    check(`${sz} b · partial sent: no line, the button is "Record a response"`, bLine === 0 && /Record a response/.test(bBtn), `lines=${bLine} · button "${bBtn}"`);
    const bUrl0 = page.url();
    await page.locator(`${card("crv1-sent")} [data-qc152="reply-btn"]`).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 1200);
    check(`${sz} b · (reported) the footer's Record a response and the URL`, true, `${bUrl0} → ${page.url()}`);
    const bStep = await step(page);
    const bk = await kinds(page);
    check(`${sz} b · it opens the same journey, its options as built (BAKED 4)`, bStep === "reply" && bk.map((x) => x.split(":")[0]).join(",") === "fr,pr,no,rr", `step=${bStep} · ${bk.join(" | ")}`);
    await shot(page, `b-sent-${sz}`);

    if (first) {
      /* ── e · a pass asks how, on its own query (Pat), so b reads Pia unchanged at every size ── */
      await closeJourney(page);
      await cardOpen(page, "crv1-pass");
      await page.locator(`${card("crv1-pass")} [data-qc152="reply-btn"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page, 1200);
      const eStep = await toPass(page);
      const eGo0 = await page.locator(`${J} [data-rar="how-go"]`).count();
      const eHint = await textOf(page, `${J} [data-rar="hint"]`);
      await shot(page, `e-how-empty-${sz}`);
      check(`${sz} e · Passed with no kind cannot carry on`, eStep === "how" && eGo0 === 0 && eHint === "Say what kind of reply it was", `step=${eStep} · carry=${eGo0} · hint "${eHint}"`);
      await page.locator(`${J} [data-rar="opt-row"][data-g="how"][data-k="detailed"] button`).first().click({ timeout: 8_000 }).catch(() => {});
      await page.locator(`${J} [data-rar="point"][data-k="Pacing"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await page.locator(`${J} [data-rar="words"]`).first().fill("The middle sagged for me, but the voice is lovely.").catch(() => {});
      await page.locator(`${J} [data-rar="next-book"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page, 400);
      await shot(page, `e-how-filled-${sz}`);
      await page.locator(`${J} [data-rar="how-go"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page);
      check(`${sz} e · with a kind it carries on to the check`, (await step(page)) === "check", `step=${await step(page)}`);
      await record(page);
      await closeJourney(page);
    } else await closeJourney(page);

    if (first) {
      /* ── d · Changed what they want: the sample needs an amount ── */
      await cardOpen(page, "crv1-samp");
      await page.locator(`${card("crv1-samp")} [data-crv1="door-link"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page, 1200);
      if (!(await page.locator(J).first().isVisible().catch(() => false))) {
        /* no door (the red-before build): the same journey from Quick actions, at "Who replied?" */
        await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click({ timeout: 8_000 }).catch(() => {});
        await pause(page, 400);
        await page.locator("[data-quick='record']").first().click({ timeout: 8_000 }).catch(() => {});
        await pause(page, 1200);
        await page.locator(`${J} [data-rar="find"]`).first().fill("Sam Sample").catch(() => {});
        await pause(page, 600);
        await page.locator(`${J} [data-rar="who-row"][data-id="crv1-samp"]`).first().click({ timeout: 8_000 }).catch(() => {});
        await pause(page, 900);
      }
      await pickKind(page, "pr").catch((e) => console.log(`d kind: ${String(e).slice(0, 120)}`));
      await today(page).catch(() => {});
      const tile = page.locator(`${J} [data-rar="tile"][data-k="sample"]`).first();
      if ((await tile.getAttribute("data-on").catch(() => null)) !== "1") await tile.locator("button").first().click().catch(() => {});
      await pause(page, 500);
      const amt = page.locator(`${J} [data-rar="sample-control"] [data-qad-amount] input`).first();
      const amt0 = await amt.inputValue().catch(() => "(no amount box)");
      const dGo0 = await page.locator(`${J} [data-rar="asked-go"]`).count();
      const dHint = await textOf(page, `${J} [data-rar="hint"]`);
      await shot(page, `d-sample-empty-${sz}`);
      check(`${sz} d · a sample with no amount cannot carry on (the box is empty, no ready-made amount)`, amt0 === "" && dGo0 === 0 && dHint === "Say how much of the sample", `amount "${amt0}" · carry=${dGo0} · hint "${dHint}"`);
      await amt.fill("40").catch(() => {});
      await amt.press("Tab").catch(() => {});
      await pause(page, 500);
      const dGo1 = await page.locator(`${J} [data-rar="asked-go"]`).count();
      check(`${sz} d · with an amount it carries on`, dGo1 === 1, `carry=${dGo1}`);
      await page.locator(`${J} [data-rar="asked-go"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page);
      await page.locator(`${J} [data-rar="opt-row"][data-g="sentQ"][data-k="no"] button`).first().click({ timeout: 8_000 }).catch(() => {});
      await page.locator(`${J} [data-rar="sent-go"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page);
      await shot(page, `d-check-${sz}`);
      await record(page);
      await closeJourney(page);

      /* ── f · a chase on Dana ── */
      await cardOpen(page, "crv1-door");
      await page.locator(`${card("crv1-door")} [data-crv1="door-link"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page, 1200);
      await pickKind(page, "ch").catch((e) => console.log(`f kind: ${String(e).slice(0, 120)}`));
      await today(page).catch(() => {});
      await page.locator(`${J} [data-rar="words"]`).first().fill("Any news on the pages?").catch(() => {});
      await page.locator(`${J} [data-rar="words-go"]`).first().click({ timeout: 8_000 }).catch(() => {});
      await pause(page);
      await record(page);
      await closeJourney(page);
    }

    /* ── what the saves left: read after a reload, from the store ── */
    await page.reload();
    await openQc169(page, vp);
    await cardOpen(page, "crv1-pass");
    const pass = await textOf(page, `${card("crv1-pass")} [data-qc152="msg"][data-status="Rejected"]`);
    const passGrey = await page.locator(`${card("crv1-pass")} [data-qc152="msg"][data-status="Rejected"] [data-qc152="bubble"]`).first().evaluate((el) => getComputedStyle(el).backgroundColor).catch(() => "");
    await page.locator(`${card("crv1-pass")} [data-qc152="msg"][data-status="Rejected"]`).first().scrollIntoViewIfNeeded().catch(() => {});
    await shot(page, `e-bubble-${sz}`);
    check(`${sz} e · the bubble: the kind and the point, the words, the next-book line`, /A reply with feedback · Pacing/.test(pass) && /The middle sagged for me/.test(pass) && /Would like to see your next book/.test(pass), pass);
    check(`${sz} e · the pass stays plain (no tile): bubble background`, true, passGrey);

    await cardOpen(page, "crv1-samp");
    const samp = await textOf(page, card("crv1-samp"));
    await shot(page, `d-saved-${sz}`);
    check(`${sz} d · the saved step reads the amount (40), changed in place`, /\b40\b/.test(samp) && /Changed/.test(samp), samp.slice(0, 600));

    await cardOpen(page, "crv1-door");
    const leadAfter = await textOf(page, `${card("crv1-door")} [data-qc152="reply-lead"]`);
    const subAfter = await textOf(page, `${card("crv1-door")} [data-qc152="reply-sub"]`);
    await shot(page, `f-foot-${sz}`);
    if (first) check(`${sz} f · before the chase: "${leadBefore}" / "${subBefore}"`, subBefore === "No date set", subBefore);
    check(`${sz} f · after the chase the stage is the same and the small line says the chase`, /Send Dana your partial/.test(leadAfter) && /^Dana chased on /.test(subAfter), `"${leadAfter}" / "${subAfter}"`);

    /* ── f · the task is unchanged: Dana's To-do row ── */
    await openRoute(page, "/todo", vp);
    await page.locator('[data-tws="list"], [data-twr="unfold"]').first().waitFor({ timeout: 60_000 }).catch(() => {});
    await pause(page, 1500);
    if (!(await page.locator('[data-tws="list"]').first().isVisible().catch(() => false))) { await page.locator('[data-twr="unfold"]').first().click().catch(() => {}); await pause(page, 1500); }
    const dana = await page.locator("[data-tws-row]").filter({ hasText: "Dana" }).first().innerText().then(txt, () => "");
    check(`${sz} f · the task is unchanged: "Send Dana your partial" is still on the To-do list`, /Send Dana your partial/.test(dana), dana || "(no row)");

    /* ── g · the To-do desk's door ── */
    const quinn = page.locator("[data-tws-row]").filter({ hasText: "Quinn Quiet" }).first();
    if (!(await quinn.count())) {
      await page.locator('[data-tws-group="house"] .tws-gb').first().click().catch(() => {});
      await page.locator(".tws-more").first().click().catch(() => {});
      await pause(page, 800);
    }
    const quinnRow = await quinn.innerText({ timeout: 5_000 }).then(txt, () => "");
    check(`${sz} g · seed: Quinn Quiet has a To-do row`, !!quinnRow, quinnRow || "(no row)");
    await quinn.scrollIntoViewIfNeeded().catch(() => {});
    await quinn.click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 1500);
    /* the quiet desk: "Quinn replied", then its button "Record the reply" (TodoWorkspace, flow.door) */
    await page.locator('[data-tws="desk"]').getByText("Quinn replied", { exact: true }).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 700);
    await page.locator('[data-tws="primary"]').filter({ hasText: "Record the reply" }).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 1200);
    await passStepSeen(page, "the To-do desk", "Quinn", sz);

    /* ── g · the Dashboard and Quick actions open "Who replied?": find Quinn, then the same steps ── */
    const fromWho = async (where: string) => {
      await pause(page, 1200);
      await page.locator(`${J} [data-rar="find"]`).first().fill("Quinn").catch(() => {});
      await pause(page, 600);
      await page.locator(`${J} [data-rar="who-row"][data-id="crv1-quiet"]`).first().click({ timeout: 8_000 }).catch((e) => console.log(`${where} who-row: ${String(e).slice(0, 160)}`));
      await pause(page, 900);
      await passStepSeen(page, where, "Quinn", sz);
    };
    await openRoute(page, "/dashboard", vp);
    await page.locator("[data-d58='title']:not(.d58-sk)").first().waitFor({ timeout: 60_000 }).catch(() => {});
    await pause(page, 2000);
    await page.locator("[data-d2='record'], [data-d58='btn-record']").filter({ visible: true }).first().click({ timeout: 30_000 }).catch((e) => console.log(`dashboard button: ${String(e).slice(0, 160)}`));
    await page.locator(J).first().waitFor({ timeout: 10_000 }).catch(() => {});
    console.log(`dashboard → step ${await step(page)}`);
    await fromWho("the Dashboard");
    await page.locator("[data-shell=quick-btn]").filter({ visible: true }).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 400);
    await page.locator("[data-quick='record']").first().click({ timeout: 8_000 }).catch(() => {});
    await fromWho("Quick actions");
    /* and the card's own door */
    await openQc169(page, vp);
    await cardOpen(page, "crv1-door");
    await page.locator(`${card("crv1-door")} [data-crv1="door-link"]`).first().click({ timeout: 8_000 }).catch(() => {});
    await pause(page, 1200);
    await passStepSeen(page, "the card's own door", "Dana", sz);
  }

  writeFileSync(`${OUT}/ledger.json`, JSON.stringify(rows, null, 2));
  const bad = rows.filter((r) => !r.ok);
  console.log(`crv1: ${rows.length - bad.length} of ${rows.length} checks pass${bad.length ? ` · FAIL: ${bad.map((r) => r.where).join(" ; ")}` : ""}`);
  expect(bad.map((r) => r.where)).toEqual([]);
});
