/**
 * Query stage source v1 · L2 — after the repair, every surface tells one story per query.
 *
 * The emulator's harness snapshot carries the mismatches the dev account had: rj-dupe (Tobias Hark) and seed-pkgq-3
 * (Marcus Reed) stored "Full Requested" over logs that end in "Full Sent", and seed-query-11 (Iris Kwan, R&R) whose
 * request is 19 Aug in its own log and 28 Jun on the top-level feed. The spec repairs those three through the repair's
 * own plan (src/lib/recomputeRepair — what tests/e2e/recomputeAccount.mts writes), then reads the page:
 *   · the To-do list holds no "Send Tobias your full" and no "Send Marcus your full";
 *   · the Query Centre card of each says Full sent in its header and its thread ends "You sent … your full manuscript";
 *   · Iris's R&R: the list row's day chip, the desk's "Iris asked" date and its day count, and the card beside the desk
 *     ("With you since") all name 19 Aug — the LOG's day. Mutation: read sendAskMs from the top-level collection again.
 * Emulator only (the snapshot is imported fresh each run, so the repair does not outlive it):
 *   npm run e2e:emu -- tests/e2e/queryStageSource.measure.ts --project=measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { collection, deleteField, doc, getDoc, getDocs, updateDoc } from "firebase/firestore";
import { openRoute } from "./measure";
import { CARD, openCard169, openQc169 } from "./qc169Lib";
import { harnessDb } from "./harnessDocs";
import { planQueryRepair } from "../../src/lib/recomputeRepair";

test.setTimeout(600_000);
const VP = { width: 1512, height: 982 };
const OUT = process.env.QSS_OUT ?? "reports/query-stage-source/l2.json";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LOG_DAY = "19 Aug", LOG_DATE = new Date(2026, 7, 19);
const daysSince = (d: Date) => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((t.getTime() - d.getTime()) / 86_400_000); };

async function repair(ids: string[]) {
  const { db, uid } = await harnessDb();
  const out: Record<string, string> = {};
  for (const id of ids) {
    const stored = (await getDoc(doc(db, "users", uid, "queries", id))).data() ?? {};
    const log = (await getDocs(collection(db, "users", uid, "queries", id, "activity"))).docs.map((a) => ({ id: a.id, data: a.data() }));
    const p = planQueryRepair(stored, log);
    if (p.kind === "change") await updateDoc(doc(db, "users", uid, "queries", id), Object.fromEntries(Object.entries(p.patch).map(([k, v]) => [k, v ?? deleteField()])));
    out[id] = `${stored.status} → ${p.kind === "no-history" ? "(no history)" : p.derived.status}`;
  }
  return out;
}

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/* the Query Centre and a card, opened the way the current card specs open them (qc169Lib) */
async function qcCard(page: Page, id: string) {
  await openQc169(page, VP);
  const ok = await openCard169(page, id);
  const card = page.locator(`${CARD}[data-id='${id}']`).first();
  if (!ok) return { text: "(card did not open)", lastStatus: null, lastText: "" };
  await page.waitForFunction((sel) => (document.querySelector(sel)?.querySelectorAll("[data-qc152='msg']").length ?? 0) >= 3, `${CARD}[data-id='${id}']`, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return card.evaluate((el) => {
    /* the last step that sets a stage (a nudge after the send is not one) */
    const msgs = [...el.querySelectorAll<HTMLElement>("[data-qc152='msg']")].filter((m) => !m.hasAttribute("data-leaving") && !!m.getAttribute("data-status") && !m.getAttribute("data-kind"));
    const last = msgs[msgs.length - 1];
    return { text: (el as HTMLElement).innerText.replace(/\s+/g, " ").slice(0, 900), lastStatus: last?.getAttribute("data-status") ?? null, lastText: (last?.innerText ?? "").replace(/\s+/g, " ").trim() };
  });
}

test("Query stage source v1 · L2 — one story per query after the repair", async ({ page }) => {
  const rows: { where: string; ok: boolean; detail: string }[] = [];
  const check = (where: string, ok: unknown, detail: string) => { rows.push({ where, ok: !!ok, detail }); console.log(`  ${ok ? "✓" : "✗"} ${where} — ${detail}`); };
  const repaired = await repair(["rj-dupe", "seed-pkgq-3", "seed-query-11"]);
  check("the repair", repaired["rj-dupe"] === "Full Requested → Full Sent" && repaired["seed-pkgq-3"] === "Full Requested → Full Sent", JSON.stringify(repaired));
  await page.addInitScript(() => { try { localStorage.setItem("scriptally_active_manuscript_id", "seed-ms-1"); } catch { /* */ } });

  /* ── the To-do list ── */
  await openRoute(page, "/todo", VP);
  await page.locator('[data-tws="list"]').first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(2500);
  const list = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].map((r) => ({ key: r.getAttribute("data-tws-row") ?? "", text: r.innerText.replace(/\s+/g, " ").trim() })));
  check("the list was read", list.length > 3, `${list.length} rows`);
  for (const who of ["Tobias", "Marcus"]) {
    const hit = list.filter((r) => new RegExp(`Send ${who} your full`).test(r.text));
    check(`no "Send ${who} your full" task (its history ends in a send)`, hit.length === 0, hit.map((r) => r.text).join(" | ") || "none");
  }

  /* ── Iris's R&R: the row, the desk and the card beside it ── */
  const iris = list.find((r) => /Iris/.test(r.text) && /revision/i.test(r.text));
  check("Iris's R&R task is on the list", !!iris, iris?.text ?? "missing");
  const want = daysSince(LOG_DATE);
  if (iris) {
    const row = page.locator(`[data-tws-row='${iris.key}']`).first();
    const chip = clean(await row.locator(".tws-du").first().innerText().catch(() => ""));
    check(`the list row's day chip counts from ${LOG_DAY}`, new RegExp(`^${want}\\b`).test(chip), `"${chip}", want ${want}`);
    await row.click();
    /* the card beside the desk reads the query's log through its own listener: wait until the thread has the log's steps */
    await page.waitForFunction(() => {
      const d = [...document.querySelectorAll<HTMLElement>("[data-tws='desk']")].find((e) => e.getBoundingClientRect().height > 0);
      return (d?.querySelectorAll("[data-qc152='card'] [data-qc152='msg']").length ?? 0) >= 3;
    }, null, { timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(800);
    const desk = await page.evaluate(() => {
      const d = [...document.querySelectorAll<HTMLElement>("[data-tws='desk']")].find((e) => e.getBoundingClientRect().height > 0);
      const text = (d?.innerText ?? "").replace(/\s+/g, " ").trim();
      const card = d?.querySelector<HTMLElement>("[data-qc152='card']") ?? null;
      return { text: text.slice(0, 1500), card: (card?.innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 900) };
    });
    const asked = desk.text.match(/Iris asked\s*(\d{1,2} [A-Z][a-z]{2})/)?.[1] ?? null;
    check("the desk's text (for the record)", true, desk.text.slice(0, 700));
    const waiting = Number(desk.text.match(/Waiting on you for (\d+) days?/)?.[1] ?? NaN);
    check(`the desk's timeline: "Iris asked ${LOG_DAY}"`, asked === LOG_DAY, `"${asked}"`);
    check(`the desk's day count: ${want} days`, waiting === want, `${waiting}`);
    check(`the card beside the desk: "With you since ${LOG_DAY}"`, desk.card.includes(`With you since ${LOG_DAY}`), desk.card.slice(0, 200));
  }

  /* ── the Query Centre cards of the two repaired sends ── */
  for (const [id, first, sent] of [["rj-dupe", "Tobias", "21 Sep"], ["seed-pkgq-3", "Marcus", "23 Aug"]] as const) {
    const c = await qcCard(page, id);
    check(`${id} · the card's header says Full sent`, /Full sent/i.test(c.text) && !/Full requested/i.test(c.text.slice(0, 200)), c.text.slice(0, 200));
    check(`${id} · its thread ends with the send`, c.lastStatus === "Full Sent" && new RegExp(`You sent ${first} your full`).test(c.lastText), `${c.lastStatus} · "${c.lastText}"`);
    check(`${id} · "With the agent since ${sent}" (the derived send, the latest)`, c.text.includes(`With the agent since ${sent}`), (c.text.match(/With (?:you|the agent) since \d{1,2} \w{3}/) ?? ["none"])[0]);
  }

  mkdirSync(OUT.replace(/\/[^/]+$/, ""), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), months: MON.length, rows }, null, 1));
  const bad = rows.filter((r) => !r.ok);
  expect(bad, bad.map((r) => `${r.where}: ${r.detail}`).join("\n")).toEqual([]);
});
