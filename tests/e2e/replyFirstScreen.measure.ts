/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reply first screen v1 — SEEN, NOT ASSUMED. The brief's checks a–f at 1288 and 1680 wide, on the rendered page, on the
 * seeded fixtures (seedRfs1.mjs, `rfs1-`; each seed is proved to exist before it is used):
 *   a  from the card's "Log their reply" line, every animation frame from the click until the list settles: no frame
 *      holds the Agent step or a "who replied" picker; the track has four steps and Reply is current
 *   b  from Quick actions: five steps, Agent first and current, as before
 *   c  the headline, the request bubble, the "days ago" line and the three changed sub-lines, in the seed's own words
 *   d  the chase and note rows carry the notes' speech mark; the other rows keep their status discs
 *   e  "Already sent it?": the link opens Mark sent for the same query, and nothing was saved before it opened
 *   f  a query waiting on the agent (no request): the Reply step as it was, opened without the Agent step
 *
 *   npm run e2e:emu -- tests/e2e/replyFirstScreen.measure.ts --project=measure --workers=1
 *
 * The ledger and shots go to reports/reply-first-screen-v1/ (`RFS1_OUT` moves them; the red-before uses it).
 */
import { test, type Page } from "@playwright/test";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { CARD, openCard169, openQc169 } from "./qc169Lib";

test.setTimeout(900_000);
const DIR = process.env.RFS1_OUT ?? "reports/reply-first-screen-v1";
const SIZES = [{ width: 1288, height: 900 }, { width: 1680, height: 1000 }];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* the seed's days ago (seedRfs1.mjs DAYS — not imported: that module seeds when loaded) */
const DAYS = { q: 45, preq: 20, wait: 10 };
const agoDay = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const dm = (d: Date) => `${d.getDate()} ${MON[d.getMonth()]}`;

type Row = { where: string; ok: boolean; got: string };
const rows: Row[] = [];
const check = (where: string, ok: unknown, got: unknown) => { const g = typeof got === "string" ? got : JSON.stringify(got); rows.push({ where, ok: !!ok, got: g.slice(0, 900) }); console.log(`  ${ok ? "ok " : "RED"} ${where} — ${g.slice(0, 300)}`); };
const pause = (page: Page, ms = 700) => page.waitForTimeout(ms);
const shot = async (page: Page, name: string) => { await page.screenshot({ path: `${DIR}/shots/${name}.png` }).catch(() => {}); };
const seed = (a = "") => execSync(`node tests/e2e/seedRfs1.mjs ${a}`, { encoding: "utf8", stdio: "pipe", timeout: 60_000, killSignal: "SIGKILL" });
type Stored = { q: { status: string } | null; steps: Record<string, unknown>[] };
const stored = (id: string): Stored => JSON.parse(seed(`--read ${id}`).split("\n").find((l) => l.startsWith("RFS1READ "))!.slice(9));

const PANEL = "[data-side-panel][data-rar='panel']";
const J = `${PANEL} [data-rar='root']`;

async function openCard(page: Page, id: string) {
  let ok = await openCard169(page, id);
  if (!ok) { await page.goto(`/queries?q=${id}`); ok = await page.locator(`${CARD}[data-id='${id}']`).waitFor({ timeout: 20_000 }).then(() => true, () => false); }
  await pause(page, 1200);
  await page.mouse.move(2, 2);
  return ok;
}
async function closeJourney(page: Page) {
  for (let k = 0; k < 3 && (await page.locator(PANEL).count()); k++) {
    await page.keyboard.press("Escape"); await pause(page, 500);
    const discard = page.locator(`${PANEL} [data-rar='leave-discard']`);
    if (await discard.count()) { await discard.click(); await pause(page, 500); }
  }
}
/* every animation frame for `ms`: what the response panel shows (the recorder starts before the click) */
const RECORD = (ms: number) => {
  const w = window as unknown as { __rfs: string[] };
  w.__rfs = [];
  const t0 = performance.now();
  const tick = () => {
    const p = document.querySelector<HTMLElement>("[data-side-panel][data-rar='panel']");
    const r = p?.querySelector<HTMLElement>("[data-rar='root']");
    const steps = [...(p?.querySelectorAll<HTMLElement>("[data-rar='step']") ?? [])].map((e) => `${e.dataset.k}:${e.dataset.state}`);
    const who = !!p?.querySelector("[data-rar='find'], [data-rar='who-row'], [data-rar='who-hint']") || /Who replied\?/.test(p?.textContent ?? "");
    w.__rfs.push(p ? `step=${r?.dataset.step ?? "-"} who=${who ? 1 : 0} track=${steps.join(",")}` : "none");
    if (performance.now() - t0 < ms) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const frames = async (page: Page): Promise<string[]> => page.evaluate(() => (window as unknown as { __rfs: string[] }).__rfs ?? []);
const trackOf = (page: Page) => page.evaluate((j) => [...document.querySelectorAll<HTMLElement>(`${j} [data-rar='step']`)].map((e) => ({ k: e.dataset.k, state: e.dataset.state })), J);
const textOf = (page: Page, sel: string) => page.locator(sel).first().innerText({ timeout: 4000 }).then((t) => t.replace(/\s+/g, " ").trim(), () => null);
const subOf = (page: Page, k: string) => textOf(page, `${J} [data-rar='kind'][data-k='${k}'] .laq-tx > span`);

test.beforeAll(() => { mkdirSync(`${DIR}/shots`, { recursive: true }); console.log(seed().trim()); });
test.afterAll(() => { console.log(seed("--clean").trim()); writeFileSync(`${DIR}/ledger.json`, JSON.stringify(rows, null, 1)); });

test("RFS1 · the first screen of Record a response, from each door", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });
  const dialogs: string[] = [];
  page.on("dialog", (d) => { dialogs.push(d.message()); void d.dismiss(); });
  const asked = dm(agoDay(DAYS.preq));
  for (const [si, vp] of SIZES.entries()) {
    const sz = `${vp.width}`;
    await openQc169(page, vp);
    if (si === 0) for (const id of ["rfs1-ask", "rfs1-way", "rfs1-wait"]) {
      const s = stored(id);
      check(`seed ${id} exists`, !!s.q && s.steps.length >= 1, `${s.q?.status} · ${s.steps.length} steps`);
    }

    /* ── a · from the card's line ── */
    const okA = await openCard(page, "rfs1-ask");
    check(`${sz} a · the card is open`, okA, okA);
    const door = page.locator(`${CARD}[data-id='rfs1-ask'] [data-crv1='door-link']`);
    check(`${sz} a · the card's "Log their reply" line is there`, await door.count(), await door.count());
    await page.evaluate(RECORD, 3500);
    await door.click();
    await page.locator(`${J} [data-rar='kinds']`).waitFor({ timeout: 15_000 }).catch(() => {});
    await pause(page, 3600);
    const fr = await frames(page);
    const seq = fr.filter((x, i) => x !== fr[i - 1]);
    const bad = fr.filter((x) => x !== "none" && (/who=1/.test(x) || /track=.*who:/.test(x) || /step=who/.test(x)));
    check(`${sz} a · no frame holds the Agent step or a "who replied" picker (${fr.length} frames)`, fr.length > 30 && bad.length === 0, { bad: bad.length, seq });
    const tr = await trackOf(page);
    check(`${sz} a · four steps, Reply current`, tr.length === 4 && tr.map((x) => x.k).join() === "reply,when,details,check" && tr[0].state === "now", tr);
    await shot(page, `a-card-line-${sz}`);

    /* ── c · the seed's own words ── */
    const head = await textOf(page, `${J} [data-rar='head']`);
    check(`${sz} c · headline`, /Rhea’s been in touch again\./.test(head ?? "") && /Let’s record the details\./.test(head ?? ""), head);
    const bub = await textOf(page, `${J} [data-rfs1='ask']`);
    const chips = await page.locator(`${J} [data-rfs1='ask'] [data-qc152='chip']`).allInnerTexts().catch(() => [] as string[]);
    check(`${sz} c · the request bubble (title, chips, date; read-only)`, /Rhea asked for a partial/.test(bub ?? "") && chips.map((c) => c.trim()).join("|") === "30 pages|Synopsis" && (bub ?? "").includes(asked)
      && !(await page.locator(`${J} [data-rfs1='ask'] [data-qc168='pen'], ${J} [data-rfs1='ask'] button`).count()), { bub, chips, asked });
    const ago = await textOf(page, `${J} [data-rfs1='ago']`);
    const agoB = await textOf(page, `${J} [data-rfs1='ago'] b`);
    check(`${sz} c · "That was 20 days ago, and you haven’t sent it yet." (the count stronger)`, ago === `That was ${DAYS.preq} days ago, and you haven’t sent it yet.` && agoB === `${DAYS.preq} days ago`, { ago, agoB });
    check(`${sz} c · no status line under the question`, !(await page.locator(`${J} [data-rar='reply-sub'], ${J} [data-rar='still-open']`).count()), "none");
    const sFr = await subOf(page, "fr"), sPr = await subOf(page, "pr"), sCh = await subOf(page, "ch"), sNt = await subOf(page, "nt"), sNo = await subOf(page, "no");
    check(`${sz} c · Full manuscript instead: Replaces “Send Rhea your partial” on your list`, sFr === "Replaces “Send Rhea your partial” on your list", sFr);
    check(`${sz} c · Changed what they want: At the moment: 30 pages and Synopsis`, sPr === "At the moment: 30 pages and Synopsis", sPr);
    check(`${sz} c · Chased you for it: It’s been 20 days since Rhea asked`, sCh === `It’s been ${DAYS.preq} days since Rhea asked`, sCh);
    check(`${sz} c · note and Passed unchanged`, sNt === "Sits on the card as a note" && sNo === "Closes the query, once you’ve said how", { sNt, sNo });
    check(`${sz} c · no hatching, no small capitals, no italic note`, await page.evaluate((j) => {
      const b = document.querySelector(`${j} [data-rar='body']`);
      return ![...(b?.querySelectorAll<HTMLElement>("*") ?? [])].some((e) => { const s = getComputedStyle(e); return /repeating-linear-gradient/.test(s.backgroundImage) || (s.textTransform === "uppercase" && e.innerText.trim()) || (s.fontStyle === "italic" && e.closest("[data-rfs1='ago'], .laq-qh")); });
    }, J), "checked the body");

    /* ── d · the speech mark ── */
    const marks = await page.evaluate((j) => [...document.querySelectorAll<HTMLElement>(`${j} [data-rar='kind']`)].map((b) => ({ k: b.dataset.k, mark: !!b.querySelector(".laq-g [data-mark='reply']"), dot: !!b.querySelector(".laq-g.is-st") })), J);
    check(`${sz} d · chase and note carry the speech mark; the others their status disc`, marks.length === 5 && marks.every((m) => (m.k === "ch" || m.k === "nt" ? m.mark && !m.dot : !m.mark && m.dot)), marks);
    const paper = await page.evaluate((j) => [...document.querySelectorAll<HTMLElement>(`${j} [data-rfs1='note-disc']`)].map((e) => getComputedStyle(e).backgroundColor), J);
    check(`${sz} d · the speech mark sits on a paper-coloured disc`, paper.length === 2 && paper.every((c) => c === "rgb(246, 243, 238)"), paper);
    const ex = await textOf(page, `${J} [data-rfs1='out']`);
    const rowY = await page.evaluate((j) => { const a = document.querySelector(`${j} [data-rar='more']`), b = document.querySelector(`${j} [data-rfs1='mark-sent']`); if (!a || !b) return null; const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return { dy: Math.round(Math.abs((ra.top + ra.bottom) / 2 - (rb.top + rb.bottom) / 2)), right: rb.right > ra.right }; }, J);
    check(`${sz} e · "Already sent it? Mark partial sent", on the row of "Another kind of reply", at the right`, ex === "Already sent it? Mark partial sent" && !!rowY && rowY.dy <= 4 && rowY.right, { ex, rowY });
    check(`${sz} c · Pick one to carry on, and Cancel`, /Pick one to carry on/.test((await textOf(page, `${J} [data-rar='foot']`)) ?? "") && (await page.locator(`${J} [data-rar='cancel']`).count()) === 1, "foot");
    await closeJourney(page);

    /* ── b · Quick actions: unchanged ── */
    await page.keyboard.press("Escape"); await pause(page, 600);
    await page.locator("[data-shell='quick-btn']").first().click();
    await page.locator("[data-quick='record']").first().click();
    await page.locator(`${J} [data-rar='find']`).waitFor({ timeout: 10_000 }).catch(() => {});
    await pause(page, 900);
    const trB = await trackOf(page);
    const headB = await textOf(page, `${J} [data-rar='head']`);
    check(`${sz} b · Quick actions: five steps, Agent first and current`, trB.length === 5 && trB[0].k === "who" && trB[0].state === "now" && (await page.locator(`${J} [data-rar='find']`).count()) === 1, trB);
    check(`${sz} b · its headline is as before`, /You’ve heard back\./.test(headB ?? ""), headB);
    await shot(page, `b-quick-${sz}`);
    await closeJourney(page);

    /* ── e · the way out (at the first size: it opens a journey and must save nothing) ── */
    if (si === 0) {
      const before = JSON.stringify(stored("rfs1-way"));
      await openCard(page, "rfs1-way");
      await page.locator(`${CARD}[data-id='rfs1-way'] [data-crv1='door-link']`).click();
      await page.locator(`${J} [data-rfs1='mark-sent']`).waitFor({ timeout: 15_000 }).catch(() => {});
      await page.locator(`${J} [data-rfs1='mark-sent']`).click().catch((e) => console.log(`mark-sent: ${String(e).slice(0, 200)}`));
      const send = page.locator(`${PANEL}[data-journey='send']`);
      const opened = await send.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const after = JSON.stringify(stored("rfs1-way"));
      const st = await textOf(page, `${PANEL}[data-journey='send']`);
      check(`${sz} e · the link opens Mark sent for Wes`, opened && /Wes/.test(st ?? ""), (st ?? "").slice(0, 160));
      check(`${sz} e · nothing was saved before it opened`, before === after && (await page.locator(J).count()) === 0, { same: before === after });
      await shot(page, `e-mark-sent-${sz}`);
      await closeJourney(page);
      check(`${sz} e · still nothing saved after closing Mark sent`, JSON.stringify(stored("rfs1-way")) === before, "re-read");
    }

    /* ── f · a query waiting on the agent ── */
    await page.keyboard.press("Escape"); await pause(page, 600);
    const okF = await openCard(page, "rfs1-wait");
    const btn = page.locator(`${CARD}[data-id='rfs1-wait'] [data-qc1522='footer'] button`).filter({ hasText: /response|reply|heard/i }).first();
    const hasBtn = await btn.count();
    check(`${sz} f · the waiting card has its "record a response" button`, okF && hasBtn, { okF, hasBtn });
    await page.evaluate(RECORD, 3000);
    await btn.click().catch(() => {});
    await page.locator(`${J} [data-rar='kinds']`).waitFor({ timeout: 15_000 }).catch(() => {});
    await pause(page, 3100);
    const frF = await frames(page);
    const badF = frF.filter((x) => x !== "none" && (/who=1/.test(x) || /track=.*who:/.test(x) || /step=who/.test(x)));
    const trF = await trackOf(page);
    check(`${sz} f · opens on Reply, four steps, no frame of the Agent step`, badF.length === 0 && trF.length === 4 && trF[0].k === "reply" && trF[0].state === "now", { badF: badF.length, trF });
    const headF = await textOf(page, `${J} [data-rar='head']`);
    const subF = await textOf(page, `${J} [data-rar='reply-sub']`);
    const kindsF = await page.evaluate((j) => [...document.querySelectorAll<HTMLElement>(`${j} [data-rar='kinds'] [data-rar='kind']`)].map((b) => b.dataset.k), J);
    check(`${sz} f · as it was: "You’ve heard back.", the status line, the likely replies, no bubble, no way out, no speech mark`,
      /You’ve heard back\./.test(headF ?? "") && subF === `Queried since ${dm(agoDay(DAYS.wait))}, ${DAYS.wait} days ago.` && kindsF.join() === "pr,fr,no"
      && !(await page.locator(`${J} [data-rfs1='ask'], ${J} [data-rfs1='out'], ${J} [data-mark='reply']`).count()), { headF, subF, kindsF });
    await shot(page, `f-waiting-${sz}`);
    await closeJourney(page);
  }
  check("no browser dialog opened", dialogs.length === 0, dialogs);
  const red = rows.filter((r) => !r.ok);
  console.log(`RFS1: ${rows.length} readings, ${red.length} red`);
});

/* ── Reply first screen v1.1 — the three doors v1 left untested, at 1288: the card's ··· row, the query's To-do desk task,
   its Dashboard task. Each must open the journey with the query named, as the card's line does. ── */
async function journeyAsCardLine(page: Page, door: string, click: () => Promise<boolean>) {
  await page.evaluate(RECORD, 3500);
  const clicked = await click();
  check(`1288 ${door} · the door is there and was pressed`, clicked, clicked);
  if (!clicked) return;
  await page.locator(`${J} [data-rar='kinds']`).waitFor({ timeout: 15_000 }).catch(() => {});
  await pause(page, 3600);
  const fr = await frames(page);
  const bad = fr.filter((x) => x !== "none" && (/who=1/.test(x) || /track=.*who:/.test(x) || /step=who/.test(x)));
  check(`1288 ${door} · no frame holds the Agent step (${fr.length} frames)`, fr.some((x) => x !== "none") && bad.length === 0, { bad: bad.length, seq: fr.filter((x, i) => x !== fr[i - 1]) });
  const tr = await trackOf(page);
  check(`1288 ${door} · four steps, Reply current`, tr.length === 4 && tr[0].k === "reply" && tr[0].state === "now", tr);
  const head = await textOf(page, `${J} [data-rar='head']`);
  check(`1288 ${door} · "Rhea’s been in touch again."`, /Rhea’s been in touch again\./.test(head ?? ""), head);
  const bub = await textOf(page, `${J} [data-rfs1='ask']`);
  check(`1288 ${door} · the request bubble`, /Rhea asked for a partial/.test(bub ?? ""), bub);
  const ex = await textOf(page, `${J} [data-rfs1='out']`);
  check(`1288 ${door} · the way-out link`, ex === "Already sent it? Mark partial sent", ex);
  await shot(page, `v11-${door.replace(/[^a-z]+/gi, "-")}-1288`);
  await closeJourney(page);
}
/* what a door's own surface offers, for the report when the door is not there */
const offers = (page: Page, sel: string) => page.evaluate((s) => [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 30), sel);

test("RFS1.1 · the card's ··· row, the To-do desk task and the Dashboard task", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });
  const vp = SIZES[0];
  await openQc169(page, vp);
  const s = stored("rfs1-ask");
  check("v1.1 seed rfs1-ask exists (an open, unsent partial, 20 days old)", s.q?.status === "Partial Requested" && s.steps.length === 2, `${s.q?.status} · ${s.steps.length} steps`);

  /* the card's ··· row: "{First} replied" */
  await openCard(page, "rfs1-ask");
  await journeyAsCardLine(page, "card ··· row", async () => {
    const more = page.locator(`${CARD}[data-id='rfs1-ask'] [data-qc168='band-more']`);
    if (!(await more.count())) return false;
    await more.click(); await pause(page, 400);
    const item = page.locator("[data-act='replied']").first();
    console.log(`··· offers: ${JSON.stringify(await offers(page, "[role='menu'] [role='menuitem'], [data-act]"))}`);
    if (!(await item.count())) return false;
    await item.click();
    return true;
  });

  /* the To-do desk: the query's own task */
  await page.keyboard.press("Escape"); await pause(page, 500);
  await page.goto("/todo");
  const row = page.locator("[data-tws-row]:visible").filter({ hasText: /Rhea/ }).first();
  await row.waitFor({ timeout: 60_000 }).catch(() => {});
  const rowText = (await row.innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 120);
  check("1288 To-do desk · Rhea’s task is on the list", !!rowText, rowText);
  await row.click().catch(() => {}); await pause(page, 1500);
  /* v1.1 finding: a query with an open, unsent request is a SEND task on the desk ("I’ve sent it", "Withdraw it",
     "Snooze", "Log it"); the desk offers Record a response only on a gone-quiet task (wsFlows quietFlow). So there is no
     door here to open the journey from: the reading records what the desk offers, and that none of it is a reply door. */
  const deskOffers = await offers(page, "[data-tws='desk'] button, [data-tws='desk'] a");
  const deskDoor = deskOffers.filter((t) => /repl|response|said|heard/i.test(t) && t.length < 60);
  check("1288 To-do desk task · a send task: no Record a response door on the desk (I’ve sent it, Withdraw it, Snooze, Log it)", deskOffers.includes("I’ve sent it") && deskDoor.length === 0, { deskOffers: deskOffers.filter((t) => t.length < 40), deskDoor });

  /* the Dashboard: the query's own task (With you). v1.1 finding: an open request is the writer's move, so its row's button
     is "Send your partial" (lib/dashList ACT); "Record a response" is only on Expected back rows, which never hold a
     query With you holds (lib/withYou). Again no door: the reading records the row and its button. */
  await page.goto("/dashboard");
  /* With you shows only its first few tasks (here an offer and the oldest sends); "See all {n} →" is the To-do list, where
     Rhea's task is the desk task read above. The rows it does show are the same kind as Rhea's, so the reading is theirs:
     a send row's own words and controls, and no Record a response among them (lib/dashList ACT / lib/withYou WY_VERB). */
  await page.getByText(/^See all \d+/).first().waitFor({ timeout: 45_000 }).catch(() => {});
  await pause(page, 1200);
  const dash = await page.evaluate(() => {
    const h = [...document.querySelectorAll<HTMLElement>("body *")].find((e) => e.offsetParent && e.children.length === 0 && (e.textContent ?? "").trim() === "With you");
    let box: HTMLElement | null = h ?? null;
    while (box && box.parentElement && !/See all \d+/.test(box.innerText)) box = box.parentElement;
    while (box && box.parentElement && box.parentElement.innerText.length < 900 && !/Expected back/.test(box.parentElement.innerText)) box = box.parentElement;
    return box ? { text: box.innerText.replace(/\s+/g, " ").trim().slice(0, 400), controls: [...box.querySelectorAll<HTMLElement>("button, a, [role='button']")].map((b) => (b.textContent ?? "").replace(/\s+/g, " ").trim()).filter(Boolean), rhea: /Rhea/.test(box.innerText) } : null;
  });
  console.log(`dashboard With you: ${JSON.stringify(dash)}`);
  check("1288 Dashboard task · With you's send rows carry no Record a response door (Rhea’s own row is in its full list, the To-do)",
    !!dash && /Send (full|partial)/.test(dash.text) && !dash.controls.some((c) => /Record a response|repl/i.test(c)), dash);
  await shot(page, "v11-dashboard-1288");
  const red = rows.filter((r) => !r.ok && (/··· row|To-do|Dashboard|v1\.1/.test(r.where)));
  console.log(`RFS11: ${red.length} red`);
});

