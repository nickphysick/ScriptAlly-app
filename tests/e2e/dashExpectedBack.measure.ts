/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Expected back v2 — THE LOCKS, measured on the rendered page (design-refs/dashboard-expected-back-v2.html) at 1280 × 800
 * and 1728 × 1117, on one seeded account of its own (tests/e2e/ebv2Fixture.mjs: two manuscripts, nine reply dates, all
 * three reply policies, and two queries 14 days past their date).
 *
 *   EB-1  each row's caption, exactly: the lead-in, then the bold part ("Today", "Tomorrow", "Next 6 days", "Next 2 weeks"
 *         at 14 days, "Next 3 weeks" at 18, "Was due yesterday", "Was due 10 days ago")
 *   EB-2  no "Reply due" anywhere in the card
 *   EB-3  hovering a row opens the tooltip for that row: "Name, Agency", the stage line, then the agent's policy — its
 *         title, icon and sub-line — fully inside the window and not clipped; the row tint and the cursor date line show
 *         with it
 *   EB-4  it closes on pointer leave
 *   EB-5  keyboard focus opens it; Escape closes it; blur closes it; a scroll closes it
 *   EB-6  With you: the "no reply means no" query 14 days past is the close task (Close it), the "replies to everyone" one
 *         the nudge
 *   EB-7  To-do: the same two — the close task's desk offers Close it and no nudge; the other is a nudge
 *   EB-8  the Query Centre's Next box: "Consider closing" for the first, "Nudge" for the second
 *
 * RED FIRST: run against the build dev served before the change (e701b522d, …-dhv1-tjv1) with EB_BASELINE=1: EB-1, EB-2,
 * EB-3 (no policy line), EB-5 (no focus tooltip) and EB-8 (Nudge) must fail there; EB-4, EB-6 and EB-7 pass there (With you
 * and To-do already said close). ⚠️ IT WRITES TO THE EMULATOR: one account (Auth emulator, a password made for this run),
 * its user document copied from the harness's, two manuscripts, their agents and queries; afterAll deletes every one.
 *
 * Run (through the slot): npm run e2e:emu -- tests/e2e/dashExpectedBack.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute } from "./measure";
import { EB2_EXPECT, EB2_MS, EB2_PAST, EB2_ROWS, eb2Fixture, isoAt } from "./ebv2Fixture.mjs";

const DIR = "reports/dashboard-expected-back-v2";
const SIZES = [{ width: 1280, height: 800 }, { width: 1728, height: 1117 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HARNESS_USER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
const TAG = process.env.EB_BASELINE === "1" ? "baseline" : "green";

/** the policy line each form must show (the ref's words) */
const POL = {
  no: { title: "No reply means no", icon: "✕", sub: /^If nothing comes by [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}( \d{4})?, treat it as a pass\.$/ },
  all: { title: "Replies to everyone", icon: "✓", sub: /^If nothing comes, a nudge is worth sending\.$/ },
  un: { title: "Reply policy not recorded", icon: "?", sub: null },
} as const;
type Pol = keyof typeof POL;
const nameOf = (id: string) => (EB2_ROWS as unknown as [string, string, string, string][]).find((r) => r[0] === id)!;

/* ── the account ── */
const PW = randomBytes(18).toString("base64url");
const EMAIL = `eb2-${process.pid}@scriptally.test`;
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
const fx = (uid: string) => eb2Fixture(uid, SEED_NOW) as unknown as { manuscripts: Doc[]; agents: Doc[]; queries: Doc[] };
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
    return !!root && root.querySelector('[data-d58="page"]')?.getAttribute("data-loading") === "0" && !!root.querySelector('[data-d2-card="coming-up"] [data-cu="row"]');
  }, undefined, { timeout: 45_000 });
  await page.waitForTimeout(1500);
  await page.mouse.move(2, vp.height - 2);
  await page.waitForTimeout(200);
}

const card = `.d58.d2 [data-d2-card="coming-up"]`;
/** the card's rows, their captions, and its whole text */
const rows = (page: Page) => page.evaluate((sel) => {
  const c = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
  return {
    text: c.textContent ?? "",
    rows: [...c.querySelectorAll<HTMLElement>('[data-cu="row"]')].map((r) => {
      const cap = r.querySelector<HTMLElement>('[data-cu="caption"]');
      return { id: r.dataset.id ?? "", cap: cap?.textContent ?? "", b: cap?.querySelector("b")?.textContent ?? "",
        bWeight: cap?.querySelector("b") ? getComputedStyle(cap.querySelector("b")!).fontWeight : "" };
    }),
  };
}, card);

/** the tooltip as drawn: where it is, what it says, and whether anything in it is cut */
const tip = (page: Page) => page.evaluate(() => {
  const t = [...document.querySelectorAll<HTMLElement>('[data-cu="tip"]')].find((e) => e.getBoundingClientRect().width > 0);
  if (!t) return null;
  const b = t.getBoundingClientRect(), txt = (s: string) => t.querySelector(s)?.textContent ?? null;
  const cut = [t, ...t.querySelectorAll<HTMLElement>("*")].some((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible");
  return {
    id: t.dataset.id ?? "", pol: t.dataset.pol ?? null, text: t.textContent ?? "",
    name: txt('[data-cu="tip-name"]'), agency: txt('[data-cu="tip-agency"]'), line: txt('[data-cu="tip-line"]'),
    title: txt('[data-cu="tip-pol-title"]'), icon: txt('[data-cu="tip-icon"]'), sub: txt('[data-cu="tip-pol-sub"]'),
    box: { l: b.left, t: b.top, r: b.right, b: b.bottom }, vw: window.innerWidth, vh: window.innerHeight, cut,
    position: getComputedStyle(t).position,
  };
});
const inWindow = (x: NonNullable<Awaited<ReturnType<typeof tip>>>) => x.box.l >= 0 && x.box.t >= 0 && x.box.r <= x.vw && x.box.b <= x.vh;

/** hover a row on its track, a little right of the name column, so the cursor date line draws too */
async function hoverRow(page: Page, id: string) {
  const row = page.locator(`${card} [data-cu="row"][data-id="${id}"]`).first();
  await row.scrollIntoViewIfNeeded();
  const b = (await row.boundingBox())!;
  const nw = await page.locator(`${card} [data-cu="slice"]`).first().getAttribute("data-nw");
  await page.mouse.move(b.x + Number(nw ?? 160) + 24, b.y + b.height / 2, { steps: 3 });
  await page.waitForTimeout(250);
  return page.evaluate(([sel, rid]) => {
    const c = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getBoundingClientRect().width > 0)!;
    const r = c.querySelector<HTMLElement>(`[data-cu="row"][data-id="${rid}"]`)!;
    return { tint: getComputedStyle(r).backgroundColor, cursor: !!c.querySelector('[data-cu="cursor-line"]') };
  }, [card, id] as const);
}

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => { await seed(); });
/* ⚠️ the sign-in this spec points the harness at is put back when it is done: its account is deleted, and a later spec in
   the same worker would otherwise sign in as it ("No account found with that email", dashV2 A, Expected back v2.1) */
const ENV0 = { email: process.env.SA_E2E_EMAIL, password: process.env.SA_E2E_PASSWORD };
test.afterAll(async () => {
  await unseed();
  for (const [k, v] of [["SA_E2E_EMAIL", ENV0.email], ["SA_E2E_PASSWORD", ENV0.password]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
});

for (const vp of SIZES) {
  test(`Expected back v2 at ${vp.width}×${vp.height}`, async ({ page }) => {
    test.setTimeout(300_000);
    const L = new Ledger(), at = `${vp.width}`;
    for (const m of ["A", "B"] as const) {
      const ms = (EB2_MS as Record<string, string>)[m], want = (EB2_EXPECT as unknown as Record<string, [string, number, string, string, Pol][]>)[m];
      await openDash(page, vp, ms);
      const where = `${at} · ${m}`;
      const got = await rows(page);
      /* EB-1 · each caption exactly, the bold part the window */
      L.check("EB-1", where, got.rows.length === want.length && got.rows.every((r, i) => r.id === want[i][0] && r.cap === want[i][2] + want[i][3] && r.b === want[i][3] && Number(r.bWeight) >= 600),
        got.rows.map((r) => `${r.id}: "${r.cap}" [b "${r.b}" ${r.bWeight}]`).join(" | "));
      /* EB-2 · no "Reply due" in the card */
      L.check("EB-2", where, !/Reply due|Reply was due/.test(got.text), (got.text.match(/Reply (was )?due[^.]{0,20}/g) ?? []).join(" | ") || "none");
      /* EB-3 / EB-4 · each row's tooltip on hover, then leave */
      for (const [id, , , , pol] of want) {
        const seen = await hoverRow(page, id);
        const t = await tip(page), p = POL[pol], [, , name, agency] = nameOf(id);
        L.check("EB-3", `${where} · ${id}`, !!t && t.id === id && t.pol === pol && t.title === p.title && t.icon === p.icon
          && (p.sub ? !!t.sub && p.sub.test(t.sub) : t.sub === null) && t.name === name && t.agency === agency && /* a date in another year carries it (lib/deskBirds weekdayDay) */ /^Queried \d{1,2} [A-Z][a-z]{2}( \d{4})? · reply by [A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}( \d{4})?$/.test(t.line ?? ""),
          t ? `${t.pol} "${t.title}" ${t.icon} "${t.sub ?? ""}" · ${t.name}, ${t.agency} · ${t.line}` : "no tooltip");
        L.check("EB-3b", `${where} · ${id}`, !!t && t.position === "fixed" && inWindow(t) && !t.cut, t ? `box ${JSON.stringify(t.box)} in ${t.vw}×${t.vh} cut=${t.cut}` : "no tooltip");
        L.check("EB-3c", `${where} · ${id}`, !!t && seen.cursor && seen.tint === "rgb(250, 248, 245)", `tint ${seen.tint} cursor-line ${seen.cursor}`);
        await page.mouse.move(2, vp.height - 2);
        await page.waitForTimeout(200);
        L.check("EB-4", `${where} · ${id}`, (await tip(page)) === null, "after leave");
      }
      /* EB-3b at the window's edge: the last row, pointer at the bottom right of its track */
      {
        const id = want[want.length - 1][0];
        const row = page.locator(`${card} [data-cu="row"][data-id="${id}"]`).first();
        await row.scrollIntoViewIfNeeded();
        const b = (await row.boundingBox())!;
        await page.mouse.move(Math.min(vp.width - 3, b.x + b.width - 4), b.y + b.height - 3, { steps: 3 });
        await page.waitForTimeout(250);
        const t = await tip(page);
        L.check("EB-3b", `${where} · edge`, !!t && inWindow(t) && !t.cut, t ? `box ${JSON.stringify(t.box)} in ${t.vw}×${t.vh}` : "no tooltip");
        await page.mouse.move(2, vp.height - 2);
        await page.waitForTimeout(150);
      }
      /* EB-5 · focus opens it; Escape, blur and scroll close it */
      {
        const id = want[0][0], row = page.locator(`${card} [data-cu="row"][data-id="${id}"]`).first();
        await row.scrollIntoViewIfNeeded();
        await row.focus();
        await page.waitForTimeout(200);
        const t1 = await tip(page);
        L.check("EB-5", `${where} · focus`, !!t1 && t1.id === id && inWindow(t1), t1 ? `${t1.id} ${JSON.stringify(t1.box)}` : "no tooltip on focus");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
        L.check("EB-5", `${where} · Escape`, (await tip(page)) === null, "after Escape");
        await row.focus();
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await page.waitForTimeout(150);
        L.check("EB-5", `${where} · blur`, !!t1 && (await tip(page)) === null, "after blur");
        await hoverRow(page, id);
        const t2 = await tip(page);
        await page.mouse.wheel(0, 60);
        await page.waitForTimeout(250);
        L.check("EB-5", `${where} · scroll`, !!t2 && (await tip(page)) === null, t2 ? "open, then scrolled" : "no tooltip to scroll");
        await page.mouse.move(2, vp.height - 2);
      }
      if (vp.width === 1280) await page.screenshot({ path: `${DIR}/shots/${TAG}-${m}-1280.png` }).catch(() => {});
    }

    /* ── EB-6 · With you, on manuscript B ── */
    await openDash(page, vp, EB2_MS.B);
    const wy = await page.evaluate(() => {
      const c = [...document.querySelectorAll<HTMLElement>('.d58.d2 [data-d2-card="next"]')].find((e) => e.getBoundingClientRect().width > 0)!;
      const lead = c.querySelector<HTMLElement>('[data-d2="next-top"]');
      return {
        lead: lead ? { kind: lead.dataset.kind ?? "", text: lead.textContent ?? "", buttons: [...lead.querySelectorAll("button")].map((b) => ({ t: b.textContent?.trim() ?? "", d: b.getAttribute("data-d2") })) } : null,
        rows: [...c.querySelectorAll<HTMLElement>('[data-d2="next-row"]')].map((r) => ({ task: r.querySelector('[data-nu="row-task"]')?.textContent ?? "", who: r.querySelector('[data-nu="row-who"]')?.textContent ?? "" })),
      };
    });
    const wyOf = (name: string) => wy.lead && wy.lead.text.includes(name) ? { where: "lead", kind: wy.lead.kind, primary: wy.lead.buttons.find((b) => b.d === "open-task")?.t ?? "", alt: wy.lead.buttons.filter((b) => b.d !== "open-task").map((b) => b.t) }
      : (() => { const r = wy.rows.find((x) => x.who.includes(name)); return r ? { where: "row", kind: r.task, primary: r.task, alt: [] as string[] } : null; })();
    const closeName = nameOf(EB2_PAST.close)[2], nudgeName = nameOf(EB2_PAST.nudge)[2];
    const wc = wyOf(closeName), wn = wyOf(nudgeName);
    L.check("EB-6", `${at} · ${closeName} (no reply means no)`, !!wc && (wc.where === "lead" ? wc.kind === "quiet" && wc.primary === "Close it" : wc.primary === "Consider closing"), JSON.stringify(wc));
    L.check("EB-6", `${at} · ${nudgeName} (replies to everyone)`, !!wn && (wn.where === "lead" ? wn.kind === "nudge" : wn.primary === "Nudge"), JSON.stringify(wn));

    /* ── EB-7 · To-do ── */
    await openOn(page, "/todo", vp, EB2_MS.B);
    /* the list opens folded into its rail (To-do arrival): unfold it, as tests/e2e/todoJourneys.measure.ts does */
    await expect(page.locator('[data-tws="page"]:visible [data-twr="rail"]')).toBeVisible({ timeout: 60_000 });
    await page.locator('[data-tws="page"]:visible [data-twr="unfold"]').click();
    await page.waitForFunction(() => document.querySelectorAll("[data-tws-row]").length > 0, undefined, { timeout: 30_000 });
    await page.waitForTimeout(800);
    const tdRows = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-tws-row]")].filter((e) => e.getBoundingClientRect().width > 0)
      .map((e) => ({ key: e.dataset.twsRow ?? "", kind: e.dataset.kind ?? "", title: e.getAttribute("title") ?? "" })));
    const td = (qid: string, name: string) => tdRows.filter((r) => r.key.includes(qid) || r.title.includes(name));
    const tc = td(EB2_PAST.close, closeName), tn = td(EB2_PAST.nudge, nudgeName);
    L.check("EB-7", `${at} · ${closeName} row`, tc.length === 1 && tc[0].kind === "quiet", JSON.stringify(tc));
    L.check("EB-7", `${at} · ${nudgeName} row`, tn.length === 1 && tn[0].kind === "nudge", JSON.stringify(tn));
    if (tc.length === 1) {
      await page.locator(`[data-tws-row="${tc[0].key}"]`).first().click();
      await page.waitForTimeout(800);
      const desk = await page.evaluate(() => {
        const d = [...document.querySelectorAll<HTMLElement>('[data-tj="desk"]')].find((e) => e.getBoundingClientRect().width > 0);
        return d ? { kind: d.dataset.tjKind ?? "", text: d.textContent ?? "" } : null;
      });
      L.check("EB-7", `${at} · ${closeName} desk`, !!desk && desk.kind === "close" && desk.text.includes("Close it") && !/\bnudge\b/i.test(desk.text),
        desk ? `${desk.kind}: ${desk.text.slice(0, 160)}` : "no desk");
    }

    /* ── EB-8 · the Query Centre's Next box ── */
    await openOn(page, "/queries", vp, EB2_MS.B);
    await page.waitForFunction((ids) => ids.every((id) => !!document.querySelector(`[data-qc172="row"][data-id="${id}"]`)), [EB2_PAST.close, EB2_PAST.nudge], { timeout: 45_000 }).catch(() => {});
    const nx = await page.evaluate((ids) => ids.map((id) => {
      const r = [...document.querySelectorAll<HTMLElement>(`[data-qc172="row"][data-id="${id}"]`)].find((e) => e.getBoundingClientRect().width > 0) ?? document.querySelector<HTMLElement>(`[data-qc172="row"][data-id="${id}"]`);
      const a = r?.querySelector(".qr170-n .qr170-act, .qr170-wait");
      return { id, next: a ? (a.textContent ?? "").replace("→", "").trim() : null };
    }), [EB2_PAST.close, EB2_PAST.nudge]);
    L.check("EB-8", `${at} · ${closeName}`, nx[0].next === "Consider closing", JSON.stringify(nx[0]));
    L.check("EB-8", `${at} · ${nudgeName}`, nx[1].next === "Nudge", JSON.stringify(nx[1]));

    L.write(`${TAG}-${at}`);
    const reds = L.reds();
    console.log(`${TAG} ${at}: ${L.rows.length} checks, ${reds.length} red`);
    expect(reds.map((r) => `${r.id} · ${r.where} · ${r.note}`)).toEqual([]);
  });
}
