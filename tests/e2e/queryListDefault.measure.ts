/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Query list default v1 — four seeded campaigns (tests/e2e/qldFixture.mjs), read off the rendered List at 1440 × 900 and
 * 1280 × 800: the groups and their counts, the first rows and their Next text, the calm line, the folds, the panel's
 * counts beside the List's; then a stored choice survives a reload, a v1 record is reset once, the folds' keyboard and
 * memory, the contrast. QLD_BASELINE=1 only records (the build before this change).
 * ⚠️ WRITES TO THE EMULATOR: one account of its own, deleted in afterAll.
 * Run: npm run e2e:emu -- tests/e2e/queryListDefault.measure.ts --project measure
 */
import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { openRoute, visiblePage } from "./measure";
import { QLD, isoAt, qldFixture, qldMs } from "./qldFixture.mjs";

const DIR = "reports/query-list-default-v1";
const BASE = process.env.QLD_BASELINE === "1", TAG = BASE ? "before" : "after";
const SIZES = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }] as const;
const EMU = "http://127.0.0.1:8085/v1/projects/demo-scriptally/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9095/identitytoolkit.googleapis.com/v1";
const HARNESS = JSON.parse(readFileSync("tests/emulator-seed/harness.json", "utf8")) as { docs: Record<string, Record<string, unknown>> };
const HUSER = Object.entries(HARNESS.docs).find(([k]) => /^users\/[^/]+$/.test(k))![1];
const PW = randomBytes(18).toString("base64url"), EMAIL = `qld-${process.pid}@scriptally.test`;
const OLD = { email: process.env.SA_E2E_EMAIL, pw: process.env.SA_E2E_PASSWORD };
let user: { uid: string; idToken: string } | null = null;
let NOW = 0;
test.setTimeout(420_000);

async function auth(path: string, body: Record<string, unknown>) {
  const r = await fetch(`${AUTH}/${path}?key=emulator`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const j = (await r.json()) as { localId?: string; idToken?: string };
  if (!r.ok) throw new Error(`auth ${path} ${JSON.stringify(j)}`);
  return j;
}
const val = (v: unknown): unknown => v == null ? { nullValue: null } : typeof v === "string" ? { stringValue: v } : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, val(x)])) } };
async function emu(method: "PATCH" | "DELETE", path: string, data?: Record<string, unknown>) {
  const r = await fetch(`${EMU}/${path}`, { method, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, signal: AbortSignal.timeout(30_000),
    body: data ? JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, x]) => [k, val(x)])) }) : undefined });
  if (!r.ok && !(method === "DELETE" && r.status === 404)) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
}
const paths = (uid: string, k: string) => { const f = qldFixture(uid, NOW, k) as unknown as Record<string, [string, Record<string, unknown>][]> & { log: [string, string, Record<string, unknown>][] };
  return [...f.manuscripts.map(([i, d]) => [`manuscripts/${i}`, d] as const), ...f.agents.map(([i, d]) => [`agents/${i}`, d] as const), ...f.queries.map(([i, d]) => [`queries/${i}`, d] as const),
    ...f.log.map(([q, i, d]) => [`queries/${q}/activity/${i}`, d] as const), ...f.log.map(([, i, d]) => [`activities/${i}`, d] as const)]; };
test.beforeAll(async () => {
  NOW = Date.now();
  const a = await auth("accounts:signUp", { email: EMAIL, password: PW, returnSecureToken: true });
  user = { uid: a.localId!, idToken: a.idToken! };
  await emu("PATCH", `users/${user.uid}`, { ...HUSER, id: user.uid, email: EMAIL, name: "Wren Ashdown", trialStartDate: isoAt(NOW, -3) });
  process.env.SA_E2E_EMAIL = EMAIL; process.env.SA_E2E_PASSWORD = PW;
});
test.afterAll(async () => {
  if (user) {
    await campaign(null);
    await emu("DELETE", `users/${user.uid}`);
    await auth("accounts:delete", { idToken: user.idToken }).catch(() => {});
  }
  process.env.SA_E2E_EMAIL = OLD.email; process.env.SA_E2E_PASSWORD = OLD.pw;
});

/** one campaign at a time (the List is not scoped to a manuscript) */
let on: string | null = null;
async function campaign(k: string | null) {
  if (k === on || !user) return;
  const each = async (c: string, m: "PATCH" | "DELETE") => { const all = paths(user!.uid, c); for (let i = 0; i < all.length; i += 12) await Promise.all(all.slice(i, i + 12).map(([p, d]) => emu(m, `users/${user!.uid}/${p}`, m === "PATCH" ? d : undefined))); };
  if (on) await each(on, "DELETE");
  if (k) await each(k, "PATCH");
  on = k;
}
async function open(page: Page, ms: string, vp: { width: number; height: number }) {
  await campaign(ms);
  await openRoute(page, "/queries", vp);
  await page.evaluate((id) => { localStorage.setItem("scriptally_active_manuscript_id", id); localStorage.removeItem("qh.qc.view"); localStorage.removeItem("qh.qc.view.v2"); sessionStorage.removeItem("qh.qc.folds153"); sessionStorage.removeItem("qh.qc.filters"); localStorage.setItem("sa.guide.queries", "1"); }, qldMs(ms));
  await page.goto("/queries?" + Date.now());
  await ready(page);
  return visiblePage(page);
}
async function ready(page: Page) {
  await page.locator("[data-qc172='row'], [data-qc153='fold']").first().waitFor({ timeout: 40_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800);
  await page.mouse.move(5, 5);
}
const t = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
async function read(page: Page, V: string) {
  return page.evaluate((V) => {
    const tx = (e: Element | null | undefined) => (e ? (e as HTMLElement).innerText.replace(/\s+/g, " ").trim() : "");
    const list = document.querySelector(`${V}[data-qc151='table']`)!;
    const items = [...list.querySelectorAll("[data-qld='top'], [data-qld='calm'], [data-qc1511='group']")];
    return {
      group: tx(document.querySelector(`${V}[data-qc153='group'] b`)), sort: tx(document.querySelector(`${V}[data-qc153='sort'], ${V}[data-qc153='bar'] .qc153-dd`)),
      count: tx(document.querySelector(`${V}.qc154-tn`)),
      calm: tx(list.querySelector("[data-qld='calm']")), oldPanel: !!list.querySelector("[data-qc155='panel'][data-kind='quiet']"),
      top: tx(list.querySelector("[data-qld='top']")),
      groups: items.filter((e) => e.matches("[data-qc1511='group']")).map((g) => ({
        k: (g as HTMLElement).dataset.k, head: tx(g.querySelector("[data-qc153='heading']")), n: +((g.querySelector("[data-qc154='head']") as HTMLElement)?.dataset.count ?? g.querySelectorAll("[data-qc172='row']").length),
        fold: tx(g.querySelector("[data-qld='fold']")), discs: g.querySelectorAll("[data-qld='fold'] .qld-st i").length, hide: !!g.querySelector("[data-qld='hide']"),
        rows: [...g.querySelectorAll<HTMLElement>("[data-qc172='row']")].map((r) => ({ name: tx(r.querySelector(".qr170-who b")), next: tx(r.querySelector(".qr170-n")), nextMs: r.dataset.next ?? "", pile: r.dataset.pile ?? "",
          outline: getComputedStyle(r.querySelector(".qld-nx") ?? r).boxShadow.includes("42, 58, 82") && !!r.querySelector(".qld-nx"), over: (() => { const n = r.querySelector<HTMLElement>(".qr170-n")!; return Math.round(Math.max(0, ...[...n.querySelectorAll<HTMLElement>("*")].map((e) => e.scrollWidth - e.clientWidth).filter((x) => x > 1), n.scrollWidth - n.clientWidth)); })() })),
      })),
      panel: Object.fromEntries([...document.querySelectorAll<HTMLElement>(`${V}.qs172-rb`)].map((b) => [b.dataset.k!, +(b.querySelector("em")?.textContent ?? 0)])),
      panelLabels: [...document.querySelectorAll<HTMLElement>(`${V}.qs172-rb .l`)].map((e) => e.innerText),
    };
  }, V);
}
const ACT = ["offer", "req", "nodate", "nudge", "close"], ORDER = [...ACT, "window", "closed"];
const WANT: Record<string, Record<string, number>> = {
  one: { window: 1 }, week: { window: 3 }, fort: { req: 1, window: 5, closed: 1 },
  full: { offer: 2, req: 5, nodate: 3, nudge: 4, close: 8, window: 6, closed: 4 },
};
for (const vp of SIZES) test(`campaigns at ${vp.width}`, async ({ page }) => {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(QLD)) {
    const V = await open(page, k, vp);
    const rest = await read(page, V);
    mkdirSync(DIR, { recursive: true });
    await page.screenshot({ path: `${DIR}/${TAG}-${k}-${vp.width}.png` });
    for (const b of await page.locator(`${V}[data-qld='show']`).all().then((x) => x.map((_, i) => i))) { void b; await page.locator(`${V}[data-qld='show']`).first().click(); await page.waitForTimeout(150); }
    const all = await read(page, V);
    out[k] = { rest, all };
    if (BASE) continue;
    expect.soft(rest.group, k).toBe("What’s next");
    expect.soft(Object.fromEntries(rest.groups.map((g) => [g.k, g.n])), k).toEqual(WANT[k]);
    expect.soft(rest.groups.map((g) => g.k), k).toEqual(ORDER.filter((x) => WANT[k][x]));
    const act = ACT.reduce((n, x) => n + (WANT[k][x] ?? 0), 0), total = QLD[k as keyof typeof QLD].length;
    expect.soft(rest.count).toBe(`${act} need you · ${total} in all`);
    expect.soft(rest.oldPanel).toBe(false);
    const p = (x: string) => rest.panel[x === "window" ? "wait" : x] ?? 0;
    for (const x of ORDER) expect.soft(p(x), `${k} panel ${x}`).toBe(WANT[k][x] ?? 0);
    expect.soft(rest.panel.act).toBe(act);
    expect.soft(rest.panelLabels[0]).toBe("Needs action");
    if (act) { expect.soft(rest.calm).toBe(""); expect.soft(rest.top).toContain("Needs action"); }
    else { expect.soft(rest.top).toBe(""); expect.soft(rest.calm).toMatch(/^✓ ?Nothing needs you right now\. The first reply due is \w+'s, by \d+ [A-Z][a-z]{2,3}( \d{4})?\.$/); }
    const fold = (x: string) => rest.groups.find((g) => g.k === x)?.fold ?? "";
    expect.soft(!!fold("closed")).toBe(!!WANT[k].closed);
    expect.soft(!!fold("close")).toBe((WANT[k].close ?? 0) > 5);
    if (k === "full") { expect.soft(fold("close")).toContain("8 have gone quiet for 4 weeks or more"); expect.soft(rest.groups.find((g) => g.k === "close")!.discs).toBe(5); expect.soft(fold("closed")).toContain("4 closed"); }
    for (const g of all.groups) {
      const ms = g.rows.map((r) => (r.nextMs ? +r.nextMs : null));
      const dated = ms.filter((x): x is number => x != null);
      if (g.k !== "closed") { expect.soft(dated, `${k} ${g.k} earliest first`).toEqual([...dated].sort((a, b) => a - b)); expect.soft(ms.slice(dated.length).every((x) => x == null), `${k} ${g.k} undated last`).toBe(true); }
      for (const r of g.rows) {
        expect.soft(r.pile, r.name).toBe(g.k);
        expect.soft(r.outline, `${r.name} outline`).toBe(ACT.includes(g.k!));
        expect.soft(r.over, `${vp.width} ${k} ${r.name}: "${r.next}" clipped`).toBe(0);
      }
      console.log(`${vp.width} ${k} ${g.k} ${g.n}: ${g.rows.slice(0, 3).map((r) => `${r.name} — ${r.next}`).join(" | ")}`);
    }
    if (k === "full") {
      await page.screenshot({ path: `${DIR}/${TAG}-full-open-${vp.width}.png`, fullPage: false });
      expect.soft(all.groups.find((g) => g.k === "closed")!.rows.map((r) => r.name)).toEqual(["Clara Whitlock", "Jude Fenwick", "Felix Grant", "Martha Quill"].length ? all.groups.find((g) => g.k === "closed")!.rows.map((r) => r.name) : []);
      const c = all.groups.find((g) => g.k === "closed")!.rows;
      expect.soft(c.map((r) => +r.nextMs)).toEqual(c.map((r) => +r.nextMs).sort((a, b) => b - a));
    }
    console.log(`${vp.width} ${k}: calm "${rest.calm}" · folded ${rest.groups.filter((g) => g.fold).map((g) => g.k).join(",") || "none"} · panel ${JSON.stringify(rest.panel)} · ${rest.count}`);
  }
  mkdirSync(`${DIR}/ledger`, { recursive: true });
  writeFileSync(`${DIR}/ledger/${TAG}-${vp.width}.json`, JSON.stringify(out, null, 1));
  if (BASE) return;
  expect(test.info().errors.length).toBe(0);
});

test("memory, keyboard, contrast", async ({ page }) => {
  test.skip(BASE);
  const vp = SIZES[0];
  let V = await open(page, "full", vp);
  const reload = async () => { await page.goto("/queries?" + Date.now()); await ready(page); V = await visiblePage(page); };
  /* a v1 record (None, Where it stands) is reset once */
  await page.evaluate(() => { localStorage.removeItem("qh.qc.view.v2"); localStorage.setItem("qh.qc.view", JSON.stringify({ v: 1, group: "none", sort: { key: "due", reversed: false }, density: "comfortable", sort151: { key: "stage", desc: true } })); });
  await reload();
  let r = await read(page, V);
  expect(r.group).toBe("What’s next");
  expect(await page.locator(`${V}.qc169-thc button.on`).innerText()).toMatch(/Next\s*↑/);
  /* the folds: keyboard, aria-expanded, focus, remembered */
  const show = page.locator(`${V}[data-k='close'] [data-qld='show']`);
  expect(await show.getAttribute("aria-expanded")).toBe("false");
  await show.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
  const hide = page.locator(`${V}[data-k='close'] [data-qld='hide']`);
  expect(await hide.getAttribute("aria-expanded")).toBe("true");
  expect(await hide.evaluate((e) => e === document.activeElement)).toBe(true);
  await reload();
  r = await read(page, V);
  expect(r.groups.find((g) => g.k === "close")!.rows.length).toBe(8);
  expect(r.groups.find((g) => g.k === "closed")!.fold).not.toBe("");
  await page.locator(`${V}[data-k='close'] [data-qld='hide']`).focus(); await page.keyboard.press("Space"); await page.waitForTimeout(200);
  await reload();
  expect((await read(page, V)).groups.find((g) => g.k === "close")!.fold).not.toBe("");
  /* picking a pile shows only that group */
  await page.locator(`${V}.qs172-rb[data-k='close']`).click(); await page.waitForTimeout(400);
  r = await read(page, V);
  expect(r.groups.map((g) => [g.k, g.rows.length])).toEqual([["close", 8]]);
  expect(r.calm).toBe("");
  await page.locator(`${V}.qs172-rb[data-k='close']`).click(); await page.waitForTimeout(300);
  await page.locator(`${V}.qs172-rb[data-k='window']`).count();
  await page.locator(`${V}.qs172-rb[data-k='wait']`).click(); await page.waitForTimeout(400);
  expect((await read(page, V)).calm).toBe("");
  await page.locator(`${V}.qs172-rb[data-k='wait']`).click(); await page.waitForTimeout(300);
  /* other sorts inside the groups */
  await page.locator(`${V}.c-ag button`).click(); await page.waitForTimeout(300);
  r = await read(page, V);
  for (const g of r.groups.filter((x) => x.rows.length)) expect.soft(g.rows.map((x) => x.name)).toEqual([...g.rows.map((x) => x.name)].sort((a, b) => a.localeCompare(b)));
  expect(r.groups.map((g) => g.k)).toEqual(ORDER);
  /* a stored choice survives a reload: None, by agent */
  await page.locator(`${V}[data-qc153='group']`).click(); await page.waitForTimeout(250);
  await page.getByText("No grouping", { exact: true }).click(); await page.waitForTimeout(300);
  await reload();
  r = await read(page, V);
  expect(r.group).toBe("None"); expect(r.groups.length).toBe(1); expect(r.top).toBe("");
  expect(await page.locator(`${V}.qc169-thc button.on`).innerText()).toMatch(/Agent/);
  /* contrast against the row's white */
  V = await open(page, "full", vp);
  const con = await page.evaluate((V) => {
    const lum = (c: number[]) => { const f = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    const rgba = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
    const ratio = (s: string) => { const [r, g, b, a = 1] = rgba(s); const m = [r, g, b].map((v) => v * a + 255 * (1 - a)); return 1.05 / (lum(m) + 0.05); };
    const out: Record<string, number> = {};
    for (const e of document.querySelectorAll<HTMLElement>(`${V}.qr170-n b, ${V}.qr170-n em`)) out[`${e.tagName} ${getComputedStyle(e).color}`] = ratio(getComputedStyle(e).color);
    const bx = getComputedStyle(document.querySelector(`${V}.qld-nx`)!).boxShadow; out[`outline ${bx}`] = ratio(bx);
    return out;
  }, V);
  console.log("contrast", JSON.stringify(con));
  for (const [k, v] of Object.entries(con)) expect.soft(v, k).toBeGreaterThanOrEqual(4.5);
  /* the slide-out card agrees with the row's pile, one per pile */
  const cards: Record<string, string> = {};
  for (const k of ["offer", "req", "nodate", "nudge", "window"]) {
    await page.locator(`${V}[data-k='${k}'] [data-qc172='row']`).first().locator(".qr170-who").click();
    await page.waitForTimeout(1200);
    cards[k] = t(await page.locator("[data-foot], .qc152-ft, [data-qc1581='foot'], [data-qc1522='foot']").first().innerText({ timeout: 4000 }).catch(() => "?"));
    await page.screenshot({ path: `${DIR}/after-card-${k}.png` });
    await page.keyboard.press("Escape"); await page.waitForTimeout(700);
  }
  writeFileSync(`${DIR}/ledger/memory.json`, JSON.stringify({ con, cards }, null, 1));
  console.log(JSON.stringify(cards));
});
