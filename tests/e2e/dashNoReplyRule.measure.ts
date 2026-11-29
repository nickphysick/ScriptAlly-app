/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2.1 — ONE NUDGE-OR-CLOSE RULE, measured on every desktop surface at 1280 × 800 and 1728 × 1117, on one
 * seeded account of its own (tests/e2e/ebv21Fixture.mjs): six queries 14 days past their reply date — no reply means no
 * at Queried, Partial sent and Full sent; a query-level override each way; a "replies to everyone" control — each on a
 * manuscript of its own, so each leads With you (where "Log a nudge" sits). Every surface is read on that manuscript.
 *
 *   R-1  With you: a close is the close task (lead: data-kind "quiet" and Close it ALONE — no "Log a nudge"; a row: "Consider
 *        closing"); a nudge is the nudge (lead: "Log the nudge"; a row: "Nudge")
 *   R-2  To-do: the row is the close task (data-kind "quiet") or the nudge; the close desk offers Close it and no nudge
 *   R-3  the Query Centre's Next box: "Consider closing" / "Nudge"; its row button "Close it" / "Nudge"
 *   R-4  the query card's footer: Close it with NO "Nudge" link where the policy closes; the nudge where it does not
 * The phone's query sheet and To-do flow read the same builders (footer1522, wsFlows quietFlow): unit-locked in
 * src/lib/noNudgeWherePolicy.test.ts and src/lib/nudgeCloseOneRule.test.ts.
 *
 * RED FIRST against the build dev served before v2.1 (…-tjv1-ebv2, 6a2cd7874) with EB21_BASELINE=1: Partial and Full
 * sent nudged in the Query Centre and on the card, the override set to "replies" still closed on the task, the override
 * set to "no" still nudged on the task, and every policy close kept a nudge beside it.
 * ⚠️ IT WRITES TO THE EMULATOR: one account (a password made for this run), its user document copied from the harness's,
 * one manuscript, six agents and six queries; afterAll deletes every one.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/dashNoReplyRule.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { EB21_ROWS, eb21Fixture, eb21Ms, isoAt } from "./ebv21Fixture.mjs";

const DIR = "reports/dashboard-expected-back-v2-1";
const SIZES = [{ width: 1280, height: 800 }, { width: 1728, height: 1117 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HARNESS_USER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
const TAG = process.env.EB21_BASELINE === "1" ? "baseline" : "green";

/* ── the account ── */
const PW = randomBytes(18).toString("base64url");
const EMAIL = `eb21-${process.pid}@scriptally.test`;
let user: { uid: string; idToken: string } | null = null;
async function authCall(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const j = (await r.json()) as { localId?: string; idToken?: string; error?: { message: string } };
  if (!r.ok) throw new Error(`auth ${path}: ${j.error?.message ?? r.status}`);
  return j;
}
type V = { stringValue: string } | { integerValue: string } | { doubleValue: number } | { booleanValue: boolean } | { nullValue: null } | { mapValue: { fields: Record<string, V> } } | { arrayValue: { values: V[] } };
const val = (v: unknown): V => v === null || v === undefined ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } }
  : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  for (let i = 0; ; i++) {
    const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined, signal: AbortSignal.timeout(60_000) });
    if (r.ok || (method === "DELETE" && r.status === 404)) return;
    if (i >= 2) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    await new Promise((res) => setTimeout(res, 1500));
  }
}
type Doc = [string, Record<string, unknown>];
let SEED_NOW = 0;
const fx = (uid: string) => eb21Fixture(uid, SEED_NOW) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
async function seed() {
  SEED_NOW = Date.now();
  const a = await authCall("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
  user = { uid: a.localId!, idToken: a.idToken! };
  await emu("PATCH", `users/${user.uid}`, { ...HARNESS_USER, id: user.uid, email: EMAIL, name: "Wren Ashdown", trialStartDate: isoAt(Date.now(), -30) });
  const f = fx(user.uid);
  for (const [id, d] of f.manuscripts) await emu("PATCH", `users/${user.uid}/manuscripts/${id}`, d);
  for (const [id, d] of f.agents) await emu("PATCH", `users/${user.uid}/agents/${id}`, d);
  for (const [id, d] of f.queries) await emu("PATCH", `users/${user.uid}/queries/${id}`, d);
}
async function unseed() {
  if (!user) return;
  const f = fx(user.uid);
  for (const [id] of f.queries) await emu("DELETE", `users/${user.uid}/queries/${id}`);
  for (const [id] of f.agents) await emu("DELETE", `users/${user.uid}/agents/${id}`);
  for (const [id] of f.manuscripts) await emu("DELETE", `users/${user.uid}/manuscripts/${id}`);
  await emu("DELETE", `users/${user.uid}`);
  await authCall("accounts:delete", { idToken: user.idToken }).catch(() => {});
  user = null;
}

class Ledger {
  rows: { id: string; where: string; ok: boolean; note: string }[] = [];
  check(id: string, where: string, ok: boolean, note: string) { this.rows.push({ id, where, ok: !!ok, note }); console.log(`${ok ? "  ✓" : "  ✗"} ${id} · ${where} · ${note}`); }
  write(name: string) { mkdirSync(`${DIR}/ledger`, { recursive: true }); writeFileSync(`${DIR}/ledger/${name}.json`, JSON.stringify(this.rows, null, 1)); }
  reds() { return this.rows.filter((r) => !r.ok); }
}

/** the active manuscript is set before the page loads (the app reads it once) */
async function openOn(page: Page, route: string, vp: { width: number; height: number }, ms: string) {
  process.env.SA_E2E_EMAIL = EMAIL;
  process.env.SA_E2E_PASSWORD = PW;
  await page.evaluate((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); } catch { /* */ } }, ms).catch(() => {});
  await openRoute(page, route, vp);
  await page.evaluate((id) => { try { localStorage.setItem("scriptally_active_manuscript_id", id); } catch { /* */ } }, ms);
  await page.goto(route);
}
async function openDash(page: Page, vp: { width: number; height: number }, ms: string) {
  await openOn(page, "/dashboard", vp, ms);
  await page.waitForFunction(() => {
    const root = [...document.querySelectorAll<HTMLElement>(".d58.d2")].find((e) => e.getBoundingClientRect().width > 0);
    return !!root && root.querySelector('[data-d58="page"]')?.getAttribute("data-loading") === "0" && !!root.querySelector('[data-d2-card="next"] [data-d2="next-top"]');
  }, undefined, { timeout: 45_000 });
  await page.waitForTimeout(1500);
  await page.mouse.move(2, vp.height - 2);
  await page.waitForTimeout(200);
}


type Row = [string, string, string, string, boolean, boolean | null, "close" | "nudge"];
const ROWS = EB21_ROWS as unknown as Row[];

/* not serial: a red at one size must not skip the other (a restarted worker seeds an account of its own) */
test.beforeAll(async () => { await seed(); });
/* ⚠️ the sign-in this spec points the harness at is put back when it is done: its account is deleted, and a later spec in
   the same worker would otherwise sign in as it ("No account found with that email", dashV2 A, Expected back v2.1) */
const ENV0 = { email: process.env.SA_E2E_EMAIL, password: process.env.SA_E2E_PASSWORD };
test.afterAll(async () => {
  await unseed();
  for (const [k, v] of [["SA_E2E_EMAIL", ENV0.email], ["SA_E2E_PASSWORD", ENV0.password]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

for (const vp of SIZES) {
  test(`no reply means no, every surface, at ${vp.width}×${vp.height}`, async ({ page }) => {
    test.setTimeout(900_000);
    const L = new Ledger(), at = `${vp.width}`;

    for (const [id, name, , status, , , want] of ROWS) {
      const ms = eb21Ms(id), where = `${at} · ${id} (${status}) → ${want}`;

      /* ── R-1 · With you: the query is the manuscript's only task, so it leads ── */
      await openDash(page, vp, ms);
      const wy = await page.evaluate(() => {
        const c = [...document.querySelectorAll<HTMLElement>('.d58.d2 [data-d2-card="next"]')].find((e) => e.getBoundingClientRect().width > 0)!;
        const lead = c.querySelector<HTMLElement>('[data-d2="next-top"]');
        return {
          lead: lead ? { kind: lead.dataset.kind ?? "", text: lead.textContent ?? "", buttons: [...lead.querySelectorAll('[data-d2="open-task"], [data-d2="open-task-alt"]')].map((b) => b.textContent?.trim() ?? "") } : null,
          rows: [...c.querySelectorAll<HTMLElement>('[data-d2="next-row"]')].length,
        };
      });
      const lead = wy.lead && wy.lead.text.includes(name) ? wy.lead : null;
      L.check("R-1", where, !!lead && (want === "close" ? lead.kind === "quiet" && JSON.stringify(lead.buttons) === JSON.stringify(["Close it"]) : lead.kind === "nudge" && lead.buttons.includes("Log the nudge")),
        lead ? `lead ${lead.kind} [${lead.buttons.join(", ")}] · ${wy.rows} rows under it` : `not the lead: ${wy.lead ? wy.lead.text.slice(0, 60) : "no lead"}`);
      if (id === "eb21-n-p") await page.screenshot({ path: `${DIR}/shots/${TAG}-withyou-partial-${at}.png` }).catch(() => {});

      /* ── R-2 · To-do ── */
      await openOn(page, "/todo", vp, ms);
      await expect(page.locator('[data-tws="page"]:visible [data-twr="rail"]')).toBeVisible({ timeout: 60_000 });
      await page.locator('[data-tws="page"]:visible [data-twr="unfold"]').click();
      await page.waitForFunction(() => document.querySelectorAll("[data-tws-row]").length > 0, undefined, { timeout: 30_000 });
      await page.waitForTimeout(700);
      const td = await page.evaluate((qid) => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].filter((e) => e.getBoundingClientRect().width > 0 && (e.dataset.twsRow ?? "").endsWith(qid))
        .map((e) => ({ key: e.dataset.twsRow ?? "", kind: e.dataset.kind ?? "" })), id);
      L.check("R-2", `${where} · row`, td.length === 1 && td[0].kind === (want === "close" ? "quiet" : "nudge"), JSON.stringify(td));
      if (want === "close" && td.length === 1) {
        await page.locator(`[data-tws-row="${td[0].key}"]`).first().click();
        await page.waitForTimeout(700);
        const desk = await page.evaluate(() => {
          const d = [...document.querySelectorAll<HTMLElement>('[data-tj="desk"]')].find((e) => e.getBoundingClientRect().width > 0);
          return d ? { kind: d.dataset.tjKind ?? "", choices: [...d.querySelectorAll('[data-tj="what"] [role="radio"], [data-tj="what"] button')].map((b) => b.textContent?.trim() ?? ""), text: d.textContent ?? "" } : null;
        });
        L.check("R-2", `${where} · desk`, !!desk && desk.kind === "close" && desk.text.includes("Close it") && !/\bnudge\b/i.test(desk.choices.join(" ") || desk.text),
          desk ? `${desk.kind}: [${desk.choices.map((c) => c.split(/(?<=[a-z])(?=[A-Z])/)[0]).join(" | ")}]` : "no desk");
      }

      /* ── R-3 / R-4 · the Query Centre's Next box, then the card's footer ── */
      await openOn(page, "/queries", vp, ms);
      await page.waitForFunction((qid) => !!document.querySelector(`[data-qc172="row"][data-id="${qid}"]`), id, { timeout: 45_000 }).catch(() => {});
      const nx = await page.evaluate((qid) => {
        const r = [...document.querySelectorAll<HTMLElement>(`[data-qc172="row"][data-id="${qid}"]`)].find((e) => e.getBoundingClientRect().width > 0);
        const a = r?.querySelector(".qr170-act, .qr170-wait");
        return a ? (a.textContent ?? "").replace("→", "").trim() : null;
      }, id);
      L.check("R-3", `${where} · Next box`, nx === (want === "close" ? "Consider closing" : "Nudge"), String(nx));
      const row = page.locator(`[data-qc172="row"][data-id="${id}"]:visible`).first();
      if (await row.count()) {
        await row.click();
        await page.waitForTimeout(900);
        const ft = await page.evaluate(() => {
          const f = [...document.querySelectorAll<HTMLElement>('[data-qc1522="footer"]')].find((e) => e.getBoundingClientRect().width > 0);
          if (!f) return null;
          const btn = f.querySelector('[data-qc152="reply-btn"]'), link = f.querySelector('[data-qc1522="foot-link"]');
          return { act: f.dataset.act ?? "", button: btn?.textContent?.trim() ?? null, link: link?.textContent?.trim() ?? null, replied: !!f.querySelector('[data-qc1522="foot-replied"]') };
        });
        L.check("R-4", `${where} · card footer`, !!ft && (want === "close" ? ft.act === "close" && ft.link === null && ft.replied : ft.act === "nudge" && /^Nudge/.test(ft.button ?? "")), JSON.stringify(ft));
        if (id === "eb21-n-p") await page.screenshot({ path: `${DIR}/shots/${TAG}-card-partial-${at}.png` }).catch(() => {});
      } else L.check("R-4", `${where} · card footer`, false, "row not found");
    }

    L.write(`${TAG}-${at}`);
    const reds = L.reds();
    console.log(`${TAG} ${at}: ${L.rows.length} checks, ${reds.length} red`);
    expect(reds.map((r) => `${r.id} · ${r.where} · ${r.note}`)).toEqual([]);
  });
}
