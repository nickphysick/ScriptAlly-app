/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * To-do nudge or close v1 — read off the rendered page, on one seeded account of its own (tests/e2e/tnc1Fixture.mjs): the
 * ref's Daniel (a full he asked for, nudged) and Aisha (a query, close it) with the agent's policy three ways each, each on
 * a manuscript of its own.
 *   N1  1512 × 982: each desk's headline, the policy under the reply date (and its ring), the other way out, no Dismiss,
 *       Snooze; nothing cut off or scrolling. Screens 01–10 are shot here for the side-by-side (reports/…/side-by-side).
 *   N2  the switch in place: the bar, headline and steps change; the timeline and the card stay; the answers of the
 *       journey left are gone. Nothing is logged (Log it is never pressed).
 *   N3  1920 × 1080: every desk and both switches fit, nothing cut off or scrolling
 *   N4  1280 × 800: the open step's top and bottom are inside the questions column (v1.2.2's keep-in-view rule)
 *   N5  query stage + no reply means no is a close task; a full they asked for + no reply means no is a nudge task
 * ⚠️ IT WRITES TO THE EMULATOR: one account (a password made for this run), its user document copied from the harness's,
 * six manuscripts, six agents and six queries; afterAll deletes every one and puts the harness sign-in back.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/todoNudgeClose.measure.ts --project measure --workers=1
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { TNC_ROWS, isoAt, tncFixture, tncMs } from "./tnc1Fixture.mjs";

test.describe.configure({ mode: "default" });
test.setTimeout(600_000);
const DIR = process.env.SA_E2E_DIR ?? "reports/todo-nudge-close-v1";
mkdirSync(`${DIR}/shots`, { recursive: true });
const PG = '[data-tws="page"]:visible';
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HARNESS_USER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];

/* ── the account ── */
const PW = randomBytes(18).toString("base64url");
const EMAIL = `tnc1-${process.pid}@scriptally.test`;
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
const fx = (uid: string) => tncFixture(uid, SEED_NOW) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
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
test.beforeAll(async () => { await seed(); });
const ENV0 = { email: process.env.SA_E2E_EMAIL, password: process.env.SA_E2E_PASSWORD };
test.afterAll(async () => {
  await unseed();
  for (const [k, v] of [["SA_E2E_EMAIL", ENV0.email], ["SA_E2E_PASSWORD", ENV0.password]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

const ledger: { lock: string; where: string; ok: boolean; note: unknown }[] = [];
const check = (lock: string, where: string, ok: boolean, note: unknown) => {
  ledger.push({ lock, where, ok: !!ok, note });
  console.log(`${ok ? "  ✓" : "  ✗"} ${lock} · ${where} · ${typeof note === "string" ? note : JSON.stringify(note)}`);
  expect.soft(ok, `${lock} · ${where} · ${JSON.stringify(note)}`).toBe(true);
};
test.afterAll(() => { writeFileSync(`${DIR}/ledger.json`, JSON.stringify(ledger, null, 1)); });

/** the task's desk, opened: the manuscript set before the page loads (the app reads it once), then Start (its only task) */
async function openDesk(page: Page, id: string, vp: { width: number; height: number }) {
  process.env.SA_E2E_EMAIL = EMAIL;
  process.env.SA_E2E_PASSWORD = PW;
  const ms = tncMs(id);
  await page.evaluate((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* */ } }, ms).catch(() => {});
  await openRoute(page, "/todo", vp);
  await page.evaluate((m) => { try { localStorage.setItem("scriptally_active_manuscript_id", m); } catch { /* */ } }, ms);
  await page.goto("/todo");
  await expect(page.locator(`${PG} [data-twr="rail"]`)).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  /* ⚠️ THE TASK BY ITS OWN QUERY, never "the first row": the list holds every manuscript's tasks, so the first row was
     always the same one (the first run read Daniel's desk six times). "tnc-d-no" is a prefix of "tnc-d-none", so the id
     must end the match. */
  const find = () => page.evaluate((qid) => {
    const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
    const re = new RegExp(`${qid}(?![a-z-])`);
    /* a row is `data-tws-row` in the list, `data-twa-open` / `data-tsv-then` on the rail while Where to start shows */
    const keyOf = (e: Element) => e.getAttribute("data-tws-row") ?? e.getAttribute("data-twa-open") ?? e.getAttribute("data-tsv-then") ?? "";
    const el = [...root.querySelectorAll<HTMLElement>("[data-tws-row], [data-twa-open], [data-tsv-then]")].find((e) => e.getBoundingClientRect().width > 0 && re.test(keyOf(e)));
    if (!el) return false;
    el.click(); return true;
  }, id);
  /* a task the page reopens on load folds the list away: Esc goes back to Where to start, whose rail lists them */
  if (await page.locator(`${PG} [data-tws="questions"]`).isVisible().catch(() => false)) { await page.keyboard.press("Escape"); await page.waitForTimeout(800); }
  /* the list loads after the shell: wait for its rows (the skeleton has none) */
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row], [data-twa-open], [data-tsv-then]")].some((e) => e.getBoundingClientRect().width > 0), undefined, { timeout: 60_000 });
  await page.waitForTimeout(600);
  if (!(await find())) {
    await page.locator(`${PG} [data-twr="unfold"]`).click().catch(() => {});
    await page.waitForTimeout(500);
    for (const g of ["wait", "nudge", "quiet", "house", "yours"]) { const shut = page.locator(`${PG} .tjl-tray[data-tjl="${g}"][data-shut] .tws-gb`); if (await shut.count()) await shut.first().click().catch(() => {}); }
    await page.waitForTimeout(400);
    const seen = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row], [data-twa-open], [data-tsv-then]")]
      .map((e) => `${e.getAttribute("data-tws-row") ?? e.getAttribute("data-twa-open") ?? e.getAttribute("data-tsv-then")}:${e.getBoundingClientRect().width > 0 ? "shown" : "hidden"}`));
    expect(await find(), `the row for ${id} — rows: ${seen.join(", ")}`).toBe(true);
  }
  await expect(page.locator(`${PG} [data-tws="questions"]`)).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1200);
}

/** everything the locks read off the visible desk */
const read = (page: Page) => page.evaluate(() => {
  const root = [...document.querySelectorAll<HTMLElement>('[data-tws="page"]')].find((e) => e.getBoundingClientRect().height > 0)!;
  const q = root.querySelector<HTMLElement>('[data-tws="questions"]')!, qr = q.getBoundingClientRect();
  const desk = root.querySelector<HTMLElement>('[data-tws="desk"]')!, dr = desk.getBoundingClientRect();
  const foot = root.querySelector<HTMLElement>('[data-tws="footer"]');
  const pol = q.querySelector<HTMLElement>('[data-tj="policy"]');
  const node = q.querySelector<HTMLElement>('.tjt-node[data-tj-pt="due"], .tjt-node[data-tj-pt="up"]');
  const kids = [...q.querySelectorAll<HTMLElement>('[data-twn="context"], [data-twn="timeline"], [data-twn="steps"], [data-tj="alt"]')]
    .map((e) => { const r = e.getBoundingClientRect(); return { k: e.getAttribute("data-twn") ?? e.getAttribute("data-tj") ?? e.className, top: Math.round(r.top - qr.top), bottom: Math.round(qr.bottom - r.bottom) }; });
  const on = q.querySelector<HTMLElement>('[data-st="on"]');
  const onR = on?.getBoundingClientRect();
  const card = root.querySelector<HTMLElement>('[data-tws="side"]');
  return {
    kind: q.querySelector('[data-tj-kind="close"]') ? "close" : q.querySelector('[data-twn="desk"]') ? "nudge" : "other",
    title: root.querySelector('[data-tws="desk-title"]')?.textContent?.trim() ?? "",
    head: q.querySelector("h2")?.textContent?.trim() ?? "",
    sub: q.querySelector('[data-twn="context"] p')?.textContent?.trim() ?? "",
    alt: q.querySelector('[data-tj="alt"]')?.textContent?.replace(/\s+/g, " ").trim() ?? null,
    policy: pol ? { text: pol.textContent?.trim(), no: pol.hasAttribute("data-no"), colour: getComputedStyle(pol).color } : null,
    node: node ? { pt: node.getAttribute("data-tj-pt"), no: node.hasAttribute("data-tj-no"), ring: getComputedStyle(node).boxShadow.split(" inset")[0] } : null,
    timeline: !!q.querySelector('[data-twn="timeline"]'),
    tlText: q.querySelector('[data-twn="timeline"] h5')?.textContent?.trim() ?? "",
    cardShown: !!card && card.getBoundingClientRect().width > 0,
    foot: foot ? [...foot.querySelectorAll<HTMLElement>("button")].map((b) => b.getAttribute("aria-label") ?? b.textContent?.trim() ?? "") : [],
    steps: [...q.querySelectorAll<HTMLElement>("[data-tj-step]")].map((e) => e.getAttribute("data-tj-step")),
    picked: [...q.querySelectorAll<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]')].map((e) => e.getAttribute("data-tj-pick") ?? e.getAttribute("data-twn-when") ?? e.getAttribute("data-twn") ?? ""),
    fit: { qScroll: q.scrollHeight - q.clientHeight, deskBottom: Math.round(dr.bottom), vh: innerHeight, pageScroll: document.scrollingElement!.scrollHeight - innerHeight,
      footBottom: foot ? Math.round(foot.getBoundingClientRect().bottom) : null, kids },
    onStep: onR ? { top: Math.round(onR.top - qr.top), bottom: Math.round(qr.bottom - onR.bottom) } : null,
  };
});
type R = Awaited<ReturnType<typeof read>>;
const fits = (r: R) => r.fit.qScroll <= 1 && r.fit.deskBottom <= r.fit.vh && (r.fit.footBottom ?? 0) <= r.fit.vh && r.fit.kids.every((k) => k.top >= 0 && k.bottom >= 0);
const press = async (page: Page, sel: string) => { await page.locator(`${PG} [data-tws="questions"] ${sel}`).first().click(); await page.waitForTimeout(900); };
const shot = (page: Page, name: string) => page.screenshot({ path: `${DIR}/shots/${name}.png` });

const HEADS: Record<string, string> = {
  "tnc-d-every": "Daniel’s reply is overdue.", "tnc-d-no": "Daniel’s reply is overdue.", "tnc-d-none": "Daniel’s reply is overdue.",
  "tnc-a-no": "No reply from Aisha, and no reply means no.", "tnc-a-every": "Aisha’s reply is overdue.", "tnc-a-none": "No reply from Aisha yet.",
};
const POLICY: Record<string, string | null> = {
  "tnc-d-every": "They reply on pages they asked for", "tnc-d-no": "No reply means no", "tnc-d-none": null,
  "tnc-a-no": "No reply means no", "tnc-a-every": "They reply to every query", "tnc-a-none": null,
};
const SCREEN: Record<string, string> = {
  "tnc-d-every": "01-nudge-replies-to-everyone", "tnc-d-no": "02-nudge-no-reply-means-no", "tnc-d-none": "03-nudge-policy-not-saved",
  "tnc-a-no": "05-close-no-reply-means-no", "tnc-a-every": "07-close-replies-to-everyone", "tnc-a-none": "08-close-policy-not-saved",
};

test("N1, N2, N5 · every desk at 1512 × 982, both switches, the screens", async ({ page }) => {
  const vp = { width: 1512, height: 982 };
  for (const [id, , want] of TNC_ROWS as unknown as [string, boolean | null, "nudge" | "close"][]) {
    await openDesk(page, id, vp);
    const r = await read(page);
    await shot(page, SCREEN[id]);
    check("N5", id, r.kind === want, { kind: r.kind, want });
    check("N1 head", id, r.head === HEADS[id], r.head);
    check("N1 sub", id, r.sub === (want === "nudge" ? "Send a nudge, then log it below." : "Close it, or give it longer."), r.sub);
    check("N1 policy", id, (r.policy?.text ?? null) === POLICY[id] && (r.policy ? r.policy.no === (POLICY[id] === "No reply means no") : true), r.policy);
    /* the ring's own paint: rust exactly where the line is rust (the attribute alone passed while the ring stayed slate) */
    const wantNo = POLICY[id] === "No reply means no";
    check("N1 ring", id, !!r.node && r.node.no === wantNo && (r.node.ring.startsWith("rgb(122, 63, 49)") === wantNo), r.node);
    check("N1 other way", id, r.alt === (want === "nudge" ? "Or: Close it·Give it longer" : `Or: Nudge ${id.startsWith("tnc-d") ? "Daniel" : "Aisha"} instead`), r.alt);
    check("N1 footer", id, r.foot.includes("Snooze") && !r.foot.includes("Dismiss") && !r.foot.includes("Delete"), r.foot);
    check("N1 fit", id, fits(r), r.fit);
  }

  /* screen 04 — the nudge ready to log (nothing is logged) */
  await openDesk(page, "tnc-d-every", vp);
  await press(page, '[data-twn="sent"]');
  await press(page, '[data-twn-when="today"]');
  const r4 = await read(page);
  await shot(page, "04-nudge-ready-to-log");
  check("N1 ready", "tnc-d-every", r4.fit.qScroll <= 1 && fits(r4), r4.fit);

  /* screen 10 — the nudge switched to closing: the bar, the headline and the steps change; the timeline and the card stay;
     the nudge's answers are gone; Close it arrives picked */
  await press(page, '[data-tj-go="close"]');
  const r10 = await read(page);
  await shot(page, "10-nudge-switched-to-close");
  check("N2 to close", "tnc-d-every", r10.kind === "close" && r10.title === "Daniel’s gone quiet" && r10.head === "Daniel’s reply is overdue." && r10.alt === "Or: Nudge Daniel instead", r10);
  check("N2 stays", "tnc-d-every", r10.timeline && r10.cardShown === r4.cardShown && r10.picked.includes("close") && !r10.picked.includes("today"), { picked: r10.picked, card: r10.cardShown });
  check("N2 fit", "tnc-d-every → close", fits(r10), r10.fit);
  /* and back: the nudge, fresh */
  await press(page, '[data-tj-go="nudge"]');
  const rBack = await read(page);
  check("N2 back", "tnc-d-every", rBack.kind === "nudge" && rBack.title === "Nudge Daniel" && !rBack.picked.some((p) => p === "today" || p === "sent"), { kind: rBack.kind, picked: rBack.picked });
  /* Give it longer arrives picked */
  await press(page, '[data-tj-go="longer"]');
  const rLonger = await read(page);
  /* Give it longer arrives picked: its step folds to its line and "How much longer?" opens */
  check("N2 longer", "tnc-d-every", rLonger.kind === "close" && rLonger.steps.includes("longer"), { kind: rLonger.kind, steps: rLonger.steps });

  /* screen 06 — closing, give it longer */
  await openDesk(page, "tnc-a-no", vp);
  await press(page, '[data-tj-pick="wait"]');
  const r6 = await read(page);
  await shot(page, "06-close-give-it-longer");
  check("N1 longer fit", "tnc-a-no", fits(r6), r6.fit);

  /* screen 09 — closing switched to a nudge (screen 02's desk under no reply means no, via the switch) */
  await press(page, '[data-tj-go="nudge"]');
  const r9 = await read(page);
  await shot(page, "09-close-switched-to-nudge");
  check("N2 to nudge", "tnc-a-no", r9.kind === "nudge" && r9.title === "Nudge Aisha" && r9.head === "Aisha’s reply is overdue." && r9.alt === "Or: Close it·Give it longer"
    && r9.policy?.text === "No reply means no" && r9.timeline, r9);
  check("N2 fit", "tnc-a-no → nudge", fits(r9), r9.fit);
});

test("N3 · 1920 × 1080: every desk and both switches fit", async ({ page }) => {
  const vp = { width: 1920, height: 1080 };
  for (const [id] of TNC_ROWS as unknown as [string][]) {
    await openDesk(page, id, vp);
    const r = await read(page);
    check("N3", id, fits(r), r.fit);
    await press(page, `[data-tj-go="${r.kind === "nudge" ? "close" : "nudge"}"]`);
    const s = await read(page);
    check("N3 switched", id, fits(s), s.fit);
  }
});

test("N4 · 1280 × 800: the open step is inside the questions column", async ({ page }) => {
  const vp = { width: 1280, height: 800 };
  for (const [id] of TNC_ROWS as unknown as [string][]) {
    /* opened where the list is shown (below 1459 the rail lists no rows), then the window narrowed to 1280 */
    await openDesk(page, id, { width: 1512, height: 982 });
    await page.setViewportSize(vp);
    await page.waitForTimeout(1500);
    const r = await read(page);
    await shot(page, `n4-1280-${id}`);
    check("N4", id, !!r.onStep && r.onStep.top >= 0 && r.onStep.bottom >= 0, r.onStep);
    await press(page, `[data-tj-go="${r.kind === "nudge" ? "close" : "nudge"}"]`);
    const s = await read(page);
    await shot(page, `n4-1280-${id}-switched`);
    check("N4 switched", id, !!s.onStep && s.onStep.top >= 0 && s.onStep.bottom >= 0, s.onStep);
  }
});
