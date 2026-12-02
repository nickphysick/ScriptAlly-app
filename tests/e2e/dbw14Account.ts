/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Desktop Birds-eye world v1.4 — the seeded account its specs share: one emulator account of its own, holding one campaign
 * of tests/e2e/qldFixture.mjs at a time ("full": 32 queries over every pile; "week": 3, brand new), deleted at the end.
 * ⚠️ EMULATOR ONLY (fixed localhost ports). It restores SA_E2E_EMAIL / SA_E2E_PASSWORD.
 */
import type { Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { openRoute } from "./measure";
import { isoAt, qldFixture, qldMs } from "./qldFixture.mjs";

const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
async function auth(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`auth ${path}: ${r.status}`);
  return (await r.json()) as { localId?: string; idToken?: string };
}
const val = (v: unknown): unknown => v == null ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, signal: AbortSignal.timeout(30_000),
    body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined });
  if (!r.ok && !(method === "DELETE" && r.status === 404)) throw new Error(`${method} ${path}: ${r.status}`);
}

export function dbw14Account() {
  const PW = randomBytes(18).toString("base64url"), EMAIL = `dbw14-${process.pid}@scriptally.test`;
  const OLD = { email: process.env.SA_E2E_EMAIL, pw: process.env.SA_E2E_PASSWORD };
  const NOW = Date.now();
  let user: { uid: string; idToken: string } | null = null, on: string | null = null;
  const paths = (k: string) => {
    const f = qldFixture(user!.uid, NOW, k) as unknown as Record<string, [string, Record<string, unknown>][]> & { log: [string, string, Record<string, unknown>][] };
    return [...f.manuscripts.map(([i, d]) => [`manuscripts/${i}`, d] as const), ...f.agents.map(([i, d]) => [`agents/${i}`, d] as const), ...f.queries.map(([i, d]) => [`queries/${i}`, d] as const),
      ...f.log.map(([q, i, d]) => [`queries/${q}/activity/${i}`, d] as const), ...f.log.map(([, i, d]) => [`activities/${i}`, d] as const)];
  };
  async function campaign(k: string | null) {
    if (k === on || !user) return;
    const each = async (c: string, m: "PATCH" | "DELETE") => { const all = paths(c); for (let i = 0; i < all.length; i += 12) await Promise.all(all.slice(i, i + 12).map(([p, d]) => emu(m, `users/${user!.uid}/${p}`, m === "PATCH" ? d : undefined))); };
    if (on) await each(on, "DELETE");
    if (k) await each(k, "PATCH");
    on = k;
  }
  return {
    async start() {
      const a = await auth("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
      user = { uid: a.localId!, idToken: a.idToken! };
      const docs = (JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> }).docs;
      const base = Object.entries(docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
      await emu("PATCH", `users/${user.uid}`, { ...base, id: user.uid, email: EMAIL, name: "Wren Ashdown", trialStartDate: isoAt(NOW, -3) });
      process.env.SA_E2E_EMAIL = EMAIL; process.env.SA_E2E_PASSWORD = PW;
    },
    async stop() {
      if (user) { await campaign(null); await emu("DELETE", `users/${user.uid}`); await auth("accounts:delete", { idToken: user.idToken }).catch(() => {}); }
      /* an unset variable is unset again, never the text "undefined" */
      if (OLD.email == null) delete process.env.SA_E2E_EMAIL; else process.env.SA_E2E_EMAIL = OLD.email;
      if (OLD.pw == null) delete process.env.SA_E2E_PASSWORD; else process.env.SA_E2E_PASSWORD = OLD.pw;
    },
    /** the Queries page on a campaign, on the List (no stored choices, no "since you last looked") */
    async list(page: Page, k: string, vp: { width: number; height: number }) {
      await campaign(k);
      await page.addInitScript(() => { try { localStorage.setItem("sa.e2e.bw-nolook", "1"); sessionStorage.setItem("qh.qc.view150", "list"); } catch { /* */ } });
      await openRoute(page, "/queries", vp);
      await page.evaluate((id) => { localStorage.setItem("scriptally_active_manuscript_id", id); for (const x of ["qh.qc.view", "qh.qc.view.v2", "dbw1.folded"]) localStorage.removeItem(x); for (const x of ["qh.qc.folds153", "qh.qc.filters"]) sessionStorage.removeItem(x); }, qldMs(k));
      await page.goto("/queries?" + Date.now());
      await page.locator("[data-qc172='row'], [data-qc153='fold']").first().waitFor({ timeout: 40_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
    },
    async birds(page: Page) {
      await page.locator('[data-qc153="bar"] button[data-v="birds"]').click();
      await page.locator('[data-dbw="sheet"][data-tw]').waitFor({ timeout: 15_000 });
      await page.waitForTimeout(1400);
      /* v1.4.2: Closed opens folded on every visit — open it, so every query has its row (the specs read them all) */
      const f = page.locator('[data-dbw="group"][data-g="closed"][data-folded="1"] [data-dbw="fold"]');
      if (await f.count()) { await f.evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(300); }
    },
  };
}
